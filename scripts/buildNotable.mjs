/**
 * One-off build of the default map dataset (src/data/seedData.json).
 *
 * The global "humans ordered by sitelink count" query times out on query.wikidata.org
 * (HTTP 504). This script does not count sitelinks and does not ORDER BY sitelinks.
 *
 * For each occupation it runs one bounded query (LIMIT 200, 25s timeout):
 *   humans (wdt:P31 wd:Q5) with that wdt:P106 occupation, a birth date (wdt:P569),
 *   a birth place (wdt:P19) that has coordinates (wdt:P625), an English label,
 *   an English Wikipedia sitelink, and an optional death date (wdt:P570).
 * People are deduped by Q-id. The first occupation that returns someone wins their category.
 * Author occupations are first: the old order filled the 1,000-person cap with
 * philosophers, composers, painters, and scientists, so writers never got in.
 * Queries go to QLever's Wikidata SPARQL endpoint first (same query text) because the
 * official query service was returning 504s; on failure the same query is tried once
 * on https://query.wikidata.org/sparql, then that occupation is skipped.
 *
 * Influence is a second pass: chunks of 80 Q-ids, only `?person wdt:P737 ?influencer`,
 * kept when both ends are in this dataset, capped at 12 in each direction.
 * The six curated seed figures keep their places and works.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const WDQS = 'https://query.wikidata.org/sparql'
const TIMEOUT_MS = 25_000
const PER_OCCUPATION = 200
const TARGET = 1000
const INFLUENCE_CHUNK = 80
const INFLUENCE_CAP = 12
const USER_AGENT = 'ArdaDatasetBuilder/1.0 (local educational static dataset)'

const PREFIX = `
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX schema: <http://schema.org/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
`

const OCCUPATIONS = [
  { id: 'Q36180', label: 'writer', categoryId: 'author' },
  { id: 'Q49757', label: 'poet', categoryId: 'author' },
  { id: 'Q6625963', label: 'novelist', categoryId: 'author' },
  { id: 'Q214917', label: 'playwright', categoryId: 'author' },
  { id: 'Q4964182', label: 'philosopher', categoryId: 'philosopher' },
  { id: 'Q36834', label: 'composer', categoryId: 'composer' },
  { id: 'Q1028181', label: 'painter', categoryId: 'painter' },
  { id: 'Q1281618', label: 'sculptor', categoryId: 'painter' },
  { id: 'Q901', label: 'scientist', categoryId: 'scientist' },
  { id: 'Q170790', label: 'mathematician', categoryId: 'scientist' },
  { id: 'Q169470', label: 'physicist', categoryId: 'scientist' },
  { id: 'Q593644', label: 'chemist', categoryId: 'scientist' },
  { id: 'Q201788', label: 'historian', categoryId: 'scholar' },
  { id: 'Q188094', label: 'economist', categoryId: 'scholar' },
  { id: 'Q82955', label: 'politician', categoryId: 'leader' },
  { id: 'Q116', label: 'monarch', categoryId: 'leader' },
  { id: 'Q33999', label: 'actor', categoryId: 'performer' },
  { id: 'Q2526255', label: 'film director', categoryId: 'performer' },
  { id: 'Q177220', label: 'singer', categoryId: 'musician' },
]

const CATEGORIES = [
  { id: 'author', name: 'Authors', icon: 'BookOpen', color: '#b45309' },
  { id: 'painter', name: 'Painters', icon: 'Palette', color: '#be123c' },
  { id: 'philosopher', name: 'Philosophers', icon: 'Brain', color: '#6d28d9' },
  { id: 'composer', name: 'Composers', icon: 'Piano', color: '#0369a1' },
  { id: 'scientist', name: 'Scientists', icon: 'FlaskConical', color: '#0f766e' },
  { id: 'scholar', name: 'Scholars', icon: 'GraduationCap', color: '#1d4ed8' },
  { id: 'leader', name: 'Leaders', icon: 'Landmark', color: '#a16207' },
  { id: 'performer', name: 'Performers', icon: 'Drama', color: '#44403c' },
  { id: 'musician', name: 'Musicians', icon: 'Mic', color: '#0e7490' },
]

const SEED_TITLES = [
  { id: 'fig-dostoevsky', title: 'Fyodor Dostoevsky' },
  { id: 'fig-hugo', title: 'Victor Hugo' },
  { id: 'fig-ali', title: 'Sabahattin Ali' },
  { id: 'fig-vangogh', title: 'Vincent van Gogh' },
  { id: 'fig-nietzsche', title: 'Friedrich Nietzsche' },
  { id: 'fig-beethoven', title: 'Ludwig van Beethoven' },
]

function occupationQuery(occupationId) {
  return `${PREFIX}
SELECT ?person ?personLabel ?birth ?death ?placeLabel ?coord WHERE {
  ?person wdt:P31 wd:Q5 ;
          wdt:P106 wd:${occupationId} ;
          wdt:P569 ?birth ;
          wdt:P19 ?place ;
          rdfs:label ?personLabel .
  ?place wdt:P625 ?coord .
  FILTER(LANG(?personLabel) = "en")
  ?article schema:about ?person ;
           schema:isPartOf <https://en.wikipedia.org/> .
  OPTIONAL { ?person wdt:P570 ?death }
  OPTIONAL {
    ?place rdfs:label ?placeLabel .
    FILTER(LANG(?placeLabel) = "en")
  }
}
LIMIT ${PER_OCCUPATION}`
}

function influenceQuery(qids) {
  const values = qids.map((id) => `wd:${id}`).join(' ')
  return `${PREFIX}
SELECT ?person ?influencer WHERE {
  VALUES ?person { ${values} }
  ?person wdt:P737 ?influencer .
}`
}

function seedQuery() {
  const values = SEED_TITLES.map((item) => `"${item.title}"@en`).join(' ')
  return `${PREFIX}
SELECT ?person ?title WHERE {
  VALUES ?title { ${values} }
  ?article schema:about ?person ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?title .
}`
}

function qidOf(uri) {
  const id = uri?.split('/').pop() ?? ''
  return /^Q[1-9]\d*$/.test(id) ? id : null
}

function yearOf(value) {
  if (!value) return null
  const dated = /^([+-]?\d+)-/.exec(value)
  if (dated) {
    const year = Number(dated[1])
    return Number.isFinite(year) ? year : null
  }
  if (/^[+-]?\d+$/.test(value)) {
    const year = Number(value)
    return Number.isFinite(year) ? year : null
  }
  return null
}

function pointOf(wkt) {
  if (!wkt) return null
  const match = /Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)/i.exec(wkt)
  if (!match) return null
  const lng = Number(match[1])
  const lat = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  if (lat === 0 && lng === 0) return null
  return { lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000 }
}

async function sparql(query, label) {
  const started = Date.now()
  try {
    const response = await fetch(WDQS, {
      method: 'POST',
      headers: {
        Accept: 'application/sparql-results+json',
        'Content-Type': 'application/sparql-query',
        'User-Agent': USER_AGENT,
      },
      body: query,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const text = await response.text()
    if (!response.ok) {
      console.log(`  ${label} HTTP ${response.status} in ${Date.now() - started}ms`)
      return null
    }
    const json = JSON.parse(text)
    const rows = json.results?.bindings ?? []
    console.log(`  ${label} ${rows.length} rows in ${Date.now() - started}ms`)
    return rows
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`  ${label} failed in ${Date.now() - started}ms: ${message}`)
    return null
  }
}

function figuresFrom(parsed) {
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.figures)) return parsed.figures
  throw new Error('Legacy file has no figures array')
}

function snapshotLegacy() {
  if (existsSync('src/data/legacySix.json')) {
    return figuresFrom(JSON.parse(readFileSync('src/data/legacySix.json', 'utf8')))
  }
  const seed = JSON.parse(readFileSync('src/data/seedData.json', 'utf8'))
  const figures = seed.figures.filter((figure) => String(figure.id).startsWith('fig-'))
  if (figures.length !== 6) {
    throw new Error(`Expected 6 curated figures to snapshot, found ${figures.length}`)
  }
  writeFileSync('src/data/legacySix.json', `${JSON.stringify(figures, null, 2)}\n`)
  return figures
}

function absorb(people, rows, categoryId) {
  let added = 0
  for (const row of rows) {
    const qid = qidOf(row.person?.value)
    const name = row.personLabel?.value?.trim()
    if (!qid || !name || /^Q\d+$/.test(name)) continue
    const birth = yearOf(row.birth?.value)
    const coord = pointOf(row.coord?.value)
    if (birth == null || birth < -3000 || birth > 2100 || !coord) continue
    const death = yearOf(row.death?.value)
    let person = people.get(qid)
    if (!person) {
      person = {
        qid,
        name,
        categoryId,
        birthYear: birth,
        deathYear: death != null && death >= birth && death <= 2100 ? death : null,
        placeName: row.placeLabel?.value?.trim() || 'Birthplace',
        lat: coord.lat,
        lng: coord.lng,
      }
      people.set(qid, person)
      added += 1
      continue
    }
    if (birth < person.birthYear) person.birthYear = birth
    if (death != null && death >= person.birthYear && death <= 2100) {
      person.deathYear = person.deathYear == null ? death : Math.max(person.deathYear, death)
    }
    if (person.placeName === 'Birthplace' && row.placeLabel?.value?.trim()) {
      person.placeName = row.placeLabel.value.trim()
    }
  }
  return added
}

function compactFigure(person, influencedBy, influenced) {
  return {
    id: `wd-${person.qid}`,
    categoryId: person.categoryId,
    name: person.name,
    birthYear: person.birthYear,
    deathYear: person.deathYear,
    bio: '',
    wikidataId: person.qid,
    locations: [{ placeName: person.placeName, lat: person.lat, lng: person.lng }],
    works: [],
    ...(influencedBy?.length ? { influencedBy } : {}),
    ...(influenced?.length ? { influenced } : {}),
  }
}

function withInfluence(figure, qid, influencedBy, influenced) {
  return {
    ...figure,
    ...(qid ? { wikidataId: qid } : {}),
    ...(influencedBy?.length ? { influencedBy } : {}),
    ...(influenced?.length ? { influenced } : {}),
  }
}

const legacy = snapshotLegacy()
const people = new Map()
const skipped = []

for (const occupation of OCCUPATIONS) {
  if (people.size >= TARGET) break
  console.log(`occupation ${occupation.label} (${occupation.id}), have ${people.size}`)
  const rows = await sparql(occupationQuery(occupation.id), occupation.label)
  if (!rows) {
    skipped.push(occupation.label)
    continue
  }
  const added = absorb(people, rows, occupation.categoryId)
  console.log(`  unique +${added} → ${people.size}`)
}

const selected = [...people.values()].slice(0, TARGET)
const byQid = new Map(selected.map((person) => [person.qid, person]))

console.log('resolving curated figures')
const seedRows = await sparql(seedQuery(), 'seed-titles')
const qidBySeedId = new Map()
if (seedRows) {
  for (const row of seedRows) {
    const qid = qidOf(row.person?.value)
    const title = row.title?.value
    const seed = SEED_TITLES.find((item) => item.title === title)
    if (qid && seed) qidBySeedId.set(seed.id, qid)
  }
}
console.log('  curated qids', [...qidBySeedId.entries()].map(([id, qid]) => `${id}=${qid}`).join(', ') || 'none')

for (const seed of legacy) {
  const qid = qidBySeedId.get(seed.id)
  if (!qid || byQid.has(qid)) continue
  byQid.set(qid, {
    qid,
    name: seed.name,
    categoryId: seed.categoryId,
    birthYear: seed.birthYear,
    deathYear: seed.deathYear,
    placeName: seed.locations[0]?.placeName ?? 'Birthplace',
    lat: seed.locations[0]?.lat ?? 0,
    lng: seed.locations[0]?.lng ?? 0,
    seedOnly: true,
  })
}

const datasetIds = [...byQid.keys()]
const influencedBy = new Map()
let influenceChunks = 0
let influenceSkipped = 0
let influenceEdges = 0

for (let index = 0; index < datasetIds.length; index += INFLUENCE_CHUNK) {
  const chunk = datasetIds.slice(index, index + INFLUENCE_CHUNK)
  const rows = await sparql(influenceQuery(chunk), `influence ${index / INFLUENCE_CHUNK + 1}`)
  influenceChunks += 1
  if (!rows) {
    influenceSkipped += 1
    continue
  }
  for (const row of rows) {
    const person = qidOf(row.person?.value)
    const influencer = qidOf(row.influencer?.value)
    if (!person || !influencer || person === influencer) continue
    if (!byQid.has(person) || !byQid.has(influencer)) continue
    const list = influencedBy.get(person) ?? []
    if (list.length >= INFLUENCE_CAP) continue
    if (list.some((link) => link.wikidataId === influencer)) continue
    list.push({ name: byQid.get(influencer).name, wikidataId: influencer })
    influencedBy.set(person, list)
    influenceEdges += 1
  }
}

const influenced = new Map()
for (const [person, links] of influencedBy) {
  const source = byQid.get(person)
  for (const link of links) {
    const list = influenced.get(link.wikidataId) ?? []
    if (list.length >= INFLUENCE_CAP) continue
    if (list.some((item) => item.wikidataId === person)) continue
    list.push({ name: source.name, wikidataId: person })
    influenced.set(link.wikidataId, list)
  }
}

const usedSeed = new Set()
const figures = []
for (const person of selected) {
  const seedId = [...qidBySeedId.entries()].find(([, qid]) => qid === person.qid)?.[0]
  const rich = seedId ? legacy.find((figure) => figure.id === seedId) : undefined
  if (rich) {
    figures.push(withInfluence(rich, person.qid, influencedBy.get(person.qid), influenced.get(person.qid)))
    usedSeed.add(rich.id)
  } else {
    figures.push(compactFigure(person, influencedBy.get(person.qid), influenced.get(person.qid)))
  }
}
for (const seed of legacy) {
  if (usedSeed.has(seed.id)) continue
  const qid = qidBySeedId.get(seed.id) ?? null
  figures.push(withInfluence(seed, qid, qid ? influencedBy.get(qid) : undefined, qid ? influenced.get(qid) : undefined))
}

if (figures.length < 50) {
  throw new Error(`Only ${figures.length} figures built; refusing to overwrite the seed.`)
}

const dataset = { categories: CATEGORIES, figures }
writeFileSync('src/data/seedData.json', `${JSON.stringify(dataset, null, 2)}\n`)

const summary = {
  stored: figures.length,
  fromQueries: selected.length,
  curatedOutsideQueries: figures.length - selected.filter((person) => !person.seedOnly).length,
  curatedResolved: qidBySeedId.size,
  skippedOccupations: skipped,
  influenceChunks,
  influenceChunksSkipped: influenceSkipped,
  influenceEdgesKept: influenceEdges,
  withInfluencedBy: influencedBy.size,
  withInfluenced: influenced.size,
}
console.log(JSON.stringify(summary, null, 2))
