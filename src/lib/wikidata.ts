import { fetchWithBackoff } from './http.ts'
import { parseWktPoint, yearFromBinding } from './parsers.ts'
import { roleQids } from './traits.ts'
import type { TraitStatement } from './traits.ts'
import type { FigureLocation, Work } from '../types.ts'

export interface SparqlValue {
  type: string
  value: string
}

export type SparqlBinding = Record<string, SparqlValue | undefined>

export interface StructuredPerson {
  birthYear: number | null
  deathYear: number | null
  locations: FigureLocation[]
  occupations: string[]
  works: Work[]
}

interface PlaceAcc {
  placeName: string
  lat?: number
  lng?: number
  startYear?: number
  endYear?: number
  role: string
}

interface WorkAcc {
  id: string
  wikidataId?: string
  title: string
  year?: number
  inspiredLocationName?: string
  lat?: number
  lng?: number
}

const ROLE_RANK: Record<string, number> = {
  residence: 0,
  work: 1,
  birth: 2,
  death: 3,
}

const PLACE_CAP = 12
const WORK_CAP = 15

function qidOf(uri: string | undefined): string | null {
  if (!uri) return null
  const id = uri.split('/').pop() ?? ''
  return /^Q\d+$/.test(id) ? id : null
}

function usableLabel(label: string | undefined): string | null {
  if (!label || /^Q\d+$/.test(label)) return null
  return label
}

function mergeYear(current: number | undefined, next: number | null, mode: 'min' | 'max'): number | undefined {
  if (next == null) return current
  if (current == null) return next
  return mode === 'min' ? Math.min(current, next) : Math.max(current, next)
}

export function buildStructuredPerson(
  placeRows: SparqlBinding[],
  workRows: SparqlBinding[],
): StructuredPerson {
  let birthYear: number | null = null
  let deathYear: number | null = null
  const occupations = new Set<string>()
  const places = new Map<string, PlaceAcc>()

  for (const row of placeRows) {
    const birth = yearFromBinding(row.birth?.value)
    const death = yearFromBinding(row.death?.value)
    if (birth != null) birthYear = birthYear == null ? birth : Math.min(birthYear, birth)
    if (death != null) deathYear = deathYear == null ? death : Math.max(deathYear, death)
    const occupation = usableLabel(row.occupationLabel?.value)
    if (occupation) occupations.add(occupation)

    const placeId = qidOf(row.place?.value)
    const placeName = usableLabel(row.placeLabel?.value)
    if (!placeId || !placeName) continue
    const coord = parseWktPoint(row.coord?.value)
    const start = yearFromBinding(row.start?.value)
    const end = yearFromBinding(row.end?.value)
    const role = row.role?.value ?? 'residence'
    const prev = places.get(placeId)
    if (!prev) {
      places.set(placeId, {
        placeName,
        lat: coord?.lat,
        lng: coord?.lng,
        startYear: start ?? undefined,
        endYear: end ?? undefined,
        role,
      })
      continue
    }
    if (coord && prev.lat == null) {
      prev.lat = coord.lat
      prev.lng = coord.lng
    }
    prev.startYear = mergeYear(prev.startYear, start, 'min')
    prev.endYear = mergeYear(prev.endYear, end, 'max')
    if ((ROLE_RANK[role] ?? 9) < (ROLE_RANK[prev.role] ?? 9)) prev.role = role
  }

  const locations = [...places.values()]
    .filter((place): place is PlaceAcc & { lat: number; lng: number } => place.lat != null && place.lng != null)
    .map((place) => {
      let startYear = place.startYear
      let endYear = place.endYear
      if (startYear != null && endYear != null && endYear < startYear) {
        const swap = startYear
        startYear = endYear
        endYear = swap
      }
      return { ...place, startYear, endYear }
    })
    .sort((a, b) => {
      const aRanged = a.startYear != null || a.endYear != null ? 0 : 1
      const bRanged = b.startYear != null || b.endYear != null ? 0 : 1
      if (aRanged !== bRanged) return aRanged - bRanged
      return (ROLE_RANK[a.role] ?? 9) - (ROLE_RANK[b.role] ?? 9)
    })
    .slice(0, PLACE_CAP)
    .map((place) => ({
      placeName: place.placeName,
      lat: place.lat,
      lng: place.lng,
      ...(place.startYear != null ? { startYear: place.startYear } : {}),
      ...(place.endYear != null ? { endYear: place.endYear } : {}),
    }))

  const works = new Map<string, WorkAcc>()
  for (const row of workRows) {
    const workId = qidOf(row.work?.value)
    const title = usableLabel(row.workLabel?.value)
    if (!workId || !title) continue
    const year = yearFromBinding(row.inception?.value)
    const coord = parseWktPoint(row.settingCoord?.value)
    const setting = usableLabel(row.settingLabel?.value)
    const prev = works.get(workId)
    if (!prev) {
      works.set(workId, {
        id: `work-${workId}`,
        wikidataId: workId,
        title,
        year: year ?? undefined,
        inspiredLocationName: setting ?? undefined,
        lat: coord?.lat,
        lng: coord?.lng,
      })
      continue
    }
    if (year != null) prev.year = prev.year == null ? year : Math.min(prev.year, year)
    if (coord && prev.lat == null) {
      prev.lat = coord.lat
      prev.lng = coord.lng
      if (setting) prev.inspiredLocationName = setting
    } else if (!prev.inspiredLocationName && setting) {
      prev.inspiredLocationName = setting
    }
  }

  const workList: Work[] = [...works.values()]
    .sort((a, b) => {
      const aCoord = a.lat != null ? 1 : 0
      const bCoord = b.lat != null ? 1 : 0
      if (aCoord !== bCoord) return bCoord - aCoord
      return (a.year ?? 9999) - (b.year ?? 9999)
    })
    .slice(0, WORK_CAP)
    .map((work) => ({
      id: work.id,
      title: work.title,
      ...(work.wikidataId ? { wikidataId: work.wikidataId } : {}),
      ...(work.year != null ? { year: work.year } : {}),
      ...(work.inspiredLocationName ? { inspiredLocationName: work.inspiredLocationName } : {}),
      ...(work.lat != null && work.lng != null ? { lat: work.lat, lng: work.lng } : {}),
    }))

  return { birthYear, deathYear, locations, occupations: [...occupations], works: workList }
}

function placesQuery(qid: string): string {
  return `
SELECT ?birth ?death ?place ?placeLabel ?coord ?start ?end ?role ?occupationLabel WHERE {
  BIND(wd:${qid} AS ?person)
  OPTIONAL { ?person wdt:P569 ?birth }
  OPTIONAL { ?person wdt:P570 ?death }
  OPTIONAL { ?person wdt:P106 ?occupation }
  OPTIONAL {
    {
      ?person p:P551 ?statement .
      ?statement ps:P551 ?place .
      BIND("residence" AS ?role)
      OPTIONAL { ?statement pq:P580 ?start }
      OPTIONAL { ?statement pq:P582 ?end }
    } UNION {
      ?person p:P19 ?statement .
      ?statement ps:P19 ?place .
      BIND("birth" AS ?role)
    } UNION {
      ?person p:P20 ?statement .
      ?statement ps:P20 ?place .
      BIND("death" AS ?role)
    } UNION {
      ?person p:P937 ?statement .
      ?statement ps:P937 ?place .
      BIND("work" AS ?role)
      OPTIONAL { ?statement pq:P580 ?start }
      OPTIONAL { ?statement pq:P582 ?end }
    }
    OPTIONAL { ?place wdt:P625 ?coord }
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`
}

function worksQuery(qid: string): string {
  return `
SELECT ?work ?workLabel ?inception ?setting ?settingLabel ?settingCoord WHERE {
  BIND(wd:${qid} AS ?person)
  ?person wdt:P800 ?work .
  OPTIONAL { ?work wdt:P577 ?inception }
  OPTIONAL {
    ?work wdt:P840 ?setting .
    OPTIONAL { ?setting wdt:P625 ?settingCoord }
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 400`
}

interface SparqlResponse {
  results?: { bindings?: SparqlBinding[] }
}

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const timeout = AbortSignal.timeout(ms)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

async function runSparql(query: string, signal?: AbortSignal): Promise<SparqlBinding[]> {
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('origin', '*')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', query)
  const response = await fetchWithBackoff(
    url,
    { headers: { Accept: 'application/sparql-results+json' } },
    { timeoutMs: 25000, signal },
  )
  if (!response.ok) throw new Error(`Wikidata failed (${response.status})`)
  const data = (await response.json()) as SparqlResponse
  return data.results?.bindings ?? []
}

export async function queryWorkPages(qids: string[], signal?: AbortSignal): Promise<SparqlBinding[]> {
  const safe = qids.filter((id) => /^Q[1-9]\d*$/.test(id))
  if (safe.length === 0) return []
  const values = safe.map((id) => `wd:${id}`).join(' ')
  const query = `
SELECT ?work ?article ?inception ?place ?placeLabel ?coord ?person ?personLabel WHERE {
  VALUES ?work { ${values} }
  OPTIONAL {
    ?article schema:about ?work .
    ?article schema:isPartOf <https://en.wikipedia.org/> .
  }
  OPTIONAL { ?work wdt:P577 ?inception }
  OPTIONAL {
    { ?work wdt:P840 ?place } UNION { ?work wdt:P276 ?place }
    OPTIONAL { ?place wdt:P625 ?coord }
  }
  OPTIONAL {
    ?work wdt:P50|wdt:P170|wdt:P86|wdt:P57|wdt:P58|wdt:P161|wdt:P175|wdt:P110|wdt:P87|wdt:P676|wdt:P98|wdt:P921|wdt:P180|wdt:P737|wdt:P941|wdt:P825|wdt:P1877 ?person .
    ?person wdt:P31 wd:Q5 .
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`
  return runSparql(query, withTimeout(signal, 25000))
}

export async function filterHumanIds(qids: string[], signal?: AbortSignal): Promise<Set<string>> {
  const unique = [...new Set(qids.filter((id) => /^Q[1-9]\d*$/.test(id)))]
  const humans = new Set<string>()
  for (let index = 0; index < unique.length; index += 80) {
    const chunk = unique.slice(index, index + 80)
    const values = chunk.map((id) => `wd:${id}`).join(' ')
    const rows = await runSparql(
      `SELECT ?person WHERE { VALUES ?person { ${values} } ?person wdt:P31 wd:Q5 . }`,
      withTimeout(signal, 20000),
    )
    for (const row of rows) {
      const id = qidOf(row.person?.value)
      if (id) humans.add(id)
    }
  }
  return humans
}

export async function fetchTraitStatements(qid: string, signal?: AbortSignal): Promise<TraitStatement[]> {
  if (!/^Q[1-9]\d*$/.test(qid)) return []
  const roles = roleQids().filter((id) => /^Q[1-9]\d*$/.test(id))
  const roleValues = roles.map((id) => `wd:${id}`).join(' ')
  const roleClause = roleValues
    ? `UNION {
    ?person wdt:P106|wdt:P39 ?direct .
    ?direct wdt:P279? ?role .
    FILTER(?role IN (${roleValues}))
  }`
    : ''
  const query = `
SELECT DISTINCT ?direct ?parent WHERE {
  BIND(wd:${qid} AS ?person)
  {
    ?person wdt:P135|wdt:P1142|wdt:P136 ?direct .
    OPTIONAL { ?direct wdt:P279 ?parent }
  } UNION {
    ?person wdt:P106|wdt:P101 ?direct .
    ?direct wdt:P279 ?parent .
  } ${roleClause}
}`
  const rows = await runSparql(query, withTimeout(signal, 20000))
  const parents = new Map<string, Set<string>>()
  for (const row of rows) {
    const direct = qidOf(row.direct?.value)
    if (!direct) continue
    const bucket = parents.get(direct) ?? new Set<string>()
    const parent = qidOf(row.parent?.value)
    if (parent) bucket.add(parent)
    parents.set(direct, bucket)
  }
  return [...parents.entries()].map(([direct, values]) => ({ direct, parents: [...values] }))
}

export async function fetchWikidataPerson(qid: string, signal?: AbortSignal): Promise<StructuredPerson> {
  if (!/^Q[1-9]\d*$/.test(qid)) throw new Error('Invalid Wikidata id')
  const timeout = AbortSignal.timeout(20000)
  const linked = signal ? AbortSignal.any([signal, timeout]) : timeout
  const [places, works] = await Promise.all([
    runSparql(placesQuery(qid), linked),
    runSparql(worksQuery(qid), linked),
  ])
  return buildStructuredPerson(places, works)
}
