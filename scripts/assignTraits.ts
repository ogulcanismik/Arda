/**
 * Writes src/data/traitAssignments.json from Wikidata movements, ideologies, genres,
 * and dictator roles. Does not touch seedData.json.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { TRAITS, roleQids, traitIdsFromStatements, type TraitStatement } from '../src/lib/traits.ts'

const OUT = 'src/data/traitAssignments.json'
const QLEVER = 'https://qlever.cs.uni-freiburg.de/api/wikidata'
const WDQS = 'https://query.wikidata.org/sparql'
const USER_AGENT = 'Arda/1.0 (educational historical map)'
const CHUNK = 70

const PREFIX = `
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
`

interface Binding {
  [key: string]: { value: string } | undefined
}

function qidOf(uri: string | undefined): string | null {
  const id = uri?.split('/').pop() ?? ''
  return /^Q[1-9]\d*$/.test(id) ? id : null
}

async function sparql(query: string): Promise<Binding[]> {
  const body = `${PREFIX}\n${query}`
  let lastStatus = 0
  for (const endpoint of [QLEVER, WDQS]) {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const headers: Record<string, string> = {
        Accept: 'application/sparql-results+json',
        'User-Agent': USER_AGENT,
      }
      let response: Response
      if (endpoint === QLEVER) {
        headers['Content-Type'] = 'application/sparql-query'
        response = await fetch(endpoint, { method: 'POST', headers, body })
      } else {
        headers['Content-Type'] = 'application/x-www-form-urlencoded'
        response = await fetch(endpoint, { method: 'POST', headers, body: new URLSearchParams({ query: body }) })
      }
      lastStatus = response.status
      if (response.status === 429 || response.status === 502 || response.status === 503) {
        await new Promise((resolve) => setTimeout(resolve, 8000 * (attempt + 1)))
        continue
      }
      if (!response.ok) break
      const data = (await response.json()) as { results?: { bindings?: Binding[] } }
      return data.results?.bindings ?? []
    }
  }
  throw new Error(`SPARQL failed (${lastStatus})`)
}

async function verifyLabels(): Promise<void> {
  const items = TRAITS.flatMap((trait) => trait.qids)
  const values = items.map((item) => `wd:${item.id}`).join(' ')
  const rows = await sparql(`
SELECT ?id ?label WHERE {
  VALUES ?id { ${values} }
  ?id rdfs:label ?label .
  FILTER(LANG(?label) = "en")
}`)
  const labels = new Map<string, string>()
  for (const row of rows) {
    const id = qidOf(row.id?.value)
    if (id && row.label?.value) labels.set(id, row.label.value)
  }
  const bad: string[] = []
  for (const item of items) {
    const actual = labels.get(item.id)
    if (!actual || !actual.toLocaleLowerCase().includes(item.label.toLocaleLowerCase())) {
      bad.push(`${item.id} expected "${item.label}" got "${actual ?? 'MISSING'}"`)
    }
  }
  if (bad.length > 0) {
    console.error(bad.join('\n'))
    throw new Error(`${bad.length} trait items do not match their English labels`)
  }
  console.log(`verified ${items.length} trait items`)
}

function group(rows: Binding[], into: Map<string, TraitStatement[]>) {
  const parents = new Map<string, Map<string, Set<string>>>()
  for (const row of rows) {
    const person = qidOf(row.person?.value)
    const direct = qidOf(row.direct?.value)
    if (!person || !direct) continue
    const byDirect = parents.get(person) ?? new Map<string, Set<string>>()
    const bucket = byDirect.get(direct) ?? new Set<string>()
    const parent = qidOf(row.parent?.value)
    if (parent) bucket.add(parent)
    byDirect.set(direct, bucket)
    parents.set(person, byDirect)
  }
  for (const [person, byDirect] of parents) {
    const statements = into.get(person) ?? []
    for (const [direct, values] of byDirect) statements.push({ direct, parents: [...values] })
    into.set(person, statements)
  }
}

const dataset = JSON.parse(readFileSync('src/data/seedData.json', 'utf8')) as {
  figures: { wikidataId?: string }[]
}
const people = [...new Set(dataset.figures.map((figure) => figure.wikidataId).filter((id): id is string => /^Q[1-9]\d*$/.test(id ?? '')))]
console.log(`assigning traits for ${people.length} people`)

await verifyLabels()

const statements = new Map<string, TraitStatement[]>()
const roles = roleQids()
for (let index = 0; index < people.length; index += CHUNK) {
  const chunk = people.slice(index, index + CHUNK)
  const values = chunk.map((id) => `wd:${id}`).join(' ')
  const movement = await sparql(`
SELECT ?person ?direct ?parent WHERE {
  VALUES ?person { ${values} }
  {
    ?person wdt:P135|wdt:P1142|wdt:P136 ?direct .
    OPTIONAL { ?direct wdt:P279 ?parent }
  } UNION {
    ?person wdt:P106|wdt:P101 ?direct .
    ?direct wdt:P279 ?parent .
  }
}`)
  group(movement, statements)
  if (roles.length > 0) {
    const roleValues = roles.map((id) => `wd:${id}`).join(' ')
    const roleRows = await sparql(`
SELECT ?person ?direct ?parent WHERE {
  VALUES ?person { ${values} }
  VALUES ?role { ${roleValues} }
  ?person wdt:P106|wdt:P39 ?direct .
  ?direct wdt:P279? ?role .
  OPTIONAL { ?direct wdt:P279 ?parent }
}`)
    group(roleRows, statements)
  }
  console.log(`chunk ${Math.min(index + CHUNK, people.length)} / ${people.length}`)
}

const assignments: Record<string, string[]> = {}
const counts = new Map<string, number>()
for (const person of people) {
  const ids = traitIdsFromStatements(statements.get(person) ?? [])
  if (ids.length === 0) continue
  assignments[person] = ids
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1)
}

const ordered = Object.fromEntries(Object.entries(assignments).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })))
writeFileSync(OUT, `${JSON.stringify(ordered, null, 2)}\n`)
const summary = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => `${id} ${count}`)
console.log(`tagged ${Object.keys(ordered).length} people`)
console.log(summary.join('\n'))
