import type { RelatedPerson, Work } from '../types.ts'
import { geocodePlace } from './geocode.ts'
import { namesMatch } from './format.ts'
import { parseWktPoint, yearFromBinding } from './parsers.ts'
import { filterHumanIds, queryWorkPages, type SparqlBinding } from './wikidata.ts'
import { fetchArticleLinks, fetchSummary, searchWikipedia, wikipediaTitleFromUrl } from './wikipedia.ts'

const ENRICH_CAP = 8
const GEOCODE_CAP = 4
const RELATED_CAP = 5

export interface WorkContext {
  wikipediaTitle?: string
  year?: number
  inspiredLocationName?: string
  lat?: number
  lng?: number
  people: RelatedPerson[]
}

export interface WorkPageFacts {
  wikipediaTitle?: string
  summary?: string
  year?: number
  inspiredLocationName?: string
  lat?: number
  lng?: number
  relatedPeople: RelatedPerson[]
}

export function buildWorkContexts(rows: SparqlBinding[]): Map<string, WorkContext> {
  const contexts = new Map<string, WorkContext>()
  for (const row of rows) {
    const id = row.work?.value.split('/').pop() ?? ''
    if (!/^Q\d+$/.test(id)) continue
    const current = contexts.get(id) ?? { people: [] }
    const article = wikipediaTitleFromUrl(row.article?.value)
    if (article && !current.wikipediaTitle) current.wikipediaTitle = article
    const year = yearFromBinding(row.inception?.value)
    if (year != null) current.year = current.year == null ? year : Math.min(current.year, year)
    const place = row.placeLabel?.value
    const placeName = place && !/^Q\d+$/.test(place) ? place : undefined
    const coord = parseWktPoint(row.coord?.value)
    if (coord && current.lat == null) {
      current.lat = coord.lat
      current.lng = coord.lng
      if (placeName) current.inspiredLocationName = placeName
    } else if (placeName && !current.inspiredLocationName) {
      current.inspiredLocationName = placeName
    }
    const personId = row.person?.value.split('/').pop()
    const personName = row.personLabel?.value
    if (
      personId &&
      /^Q\d+$/.test(personId) &&
      personName &&
      !/^Q\d+$/.test(personName) &&
      !current.people.some((person) => person.wikidataId === personId)
    ) {
      current.people.push({ name: personName, wikidataId: personId })
    }
    contexts.set(id, current)
  }
  return contexts
}

export function pickRelatedPeople(
  ordered: RelatedPerson[],
  humanIds: Set<string>,
  selfQid: string | undefined,
  selfName: string,
  limit = RELATED_CAP,
): RelatedPerson[] {
  const seen = new Set<string>()
  const picked: RelatedPerson[] = []
  for (const person of ordered) {
    if (!person.wikidataId || !humanIds.has(person.wikidataId)) continue
    if (person.wikidataId === selfQid || namesMatch(person.name, selfName)) continue
    if (seen.has(person.wikidataId)) continue
    seen.add(person.wikidataId)
    picked.push(person)
    if (picked.length >= limit) break
  }
  return picked
}

export function applyWorkFacts(work: Work, facts: WorkPageFacts): Work {
  const summary = work.summary?.trim() ? work.summary : facts.summary?.trim()
  const placeName = work.inspiredLocationName?.trim() || facts.inspiredLocationName
  return {
    ...work,
    ...(facts.wikipediaTitle ? { title: facts.wikipediaTitle, wikipediaTitle: facts.wikipediaTitle } : {}),
    ...(work.year == null && facts.year != null ? { year: facts.year } : {}),
    ...(placeName ? { inspiredLocationName: placeName } : {}),
    ...(work.lat == null && facts.lat != null ? { lat: facts.lat } : {}),
    ...(work.lng == null && facts.lng != null ? { lng: facts.lng } : {}),
    ...(summary ? { summary } : {}),
    ...(facts.relatedPeople.length > 0 ? { relatedPeople: facts.relatedPeople } : {}),
  }
}

function shorten(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= 320) return clean
  return `${clean.slice(0, 319).trimEnd()}…`
}

async function mapPool<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next
      next += 1
      await task(items[index] as T)
    }
  })
  await Promise.all(workers)
}

export async function enrichWorks(
  works: Work[],
  self: { qid?: string; name: string },
  signal?: AbortSignal,
): Promise<Work[]> {
  const targets = works
    .filter((work) => work.wikidataId != null && /^Q[1-9]\d*$/.test(work.wikidataId))
    .slice(0, ENRICH_CAP)
  if (targets.length === 0) return works

  let contexts = new Map<string, WorkContext>()
  try {
    const rows = await queryWorkPages(
      targets.map((work) => work.wikidataId as string),
      signal,
    )
    contexts = buildWorkContexts(rows)
  } catch (error) {
    if (signal?.aborted) throw error
  }

  const pages = new Map<string, { title?: string; summary?: string; links: RelatedPerson[] }>()
  await mapPool(targets, 3, async (work) => {
    const qid = work.wikidataId as string
    const context = contexts.get(qid)
    const fromSitelink = Boolean(context?.wikipediaTitle)
    let title = context?.wikipediaTitle
    if (!title) {
      try {
        const hits = await searchWikipedia(work.title, signal)
        title = hits[0]
      } catch (error) {
        if (signal?.aborted) throw error
      }
    }
    if (!title) {
      pages.set(qid, { links: [] })
      return
    }
    try {
      const summary = await fetchSummary(title, signal)
      const wrongItem = summary.wikibaseItem != null && summary.wikibaseItem !== qid
      const unconfirmedSearch = !fromSitelink && summary.wikibaseItem !== qid
      if (summary.type === 'disambiguation' || wrongItem || unconfirmedSearch) {
        pages.set(qid, { links: [] })
        return
      }
      const links = await fetchArticleLinks(summary.title, signal).catch((error: unknown) => {
        if (signal?.aborted) throw error
        return []
      })
      pages.set(qid, {
        title: summary.title,
        summary: shorten(summary.extract),
        links: links.flatMap((link) =>
          link.wikidataId ? [{ name: link.title, wikidataId: link.wikidataId }] : [],
        ),
      })
    } catch (error) {
      if (signal?.aborted) throw error
      pages.set(qid, { links: [] })
    }
  })

  const candidateIds = [...pages.values()].flatMap((page) =>
    page.links.flatMap((person) => (person.wikidataId ? [person.wikidataId] : [])),
  )
  const humans = new Set<string>()
  if (candidateIds.length > 0) {
    try {
      for (const id of await filterHumanIds(candidateIds, signal)) humans.add(id)
    } catch (error) {
      if (signal?.aborted) throw error
    }
  }
  for (const context of contexts.values()) {
    for (const person of context.people) {
      if (person.wikidataId) humans.add(person.wikidataId)
    }
  }

  let geocodes = 0
  const enriched = new Map<string, Work>()
  for (const work of targets) {
    const qid = work.wikidataId as string
    const context = contexts.get(qid)
    const page = pages.get(qid)
    let facts: WorkPageFacts = {
      wikipediaTitle: page?.title ?? context?.wikipediaTitle,
      summary: page?.summary,
      year: context?.year,
      inspiredLocationName: context?.inspiredLocationName,
      lat: context?.lat,
      lng: context?.lng,
      relatedPeople: pickRelatedPeople(
        [...(page?.links ?? []), ...(context?.people ?? [])],
        humans,
        self.qid,
        self.name,
      ),
    }
    const place = work.inspiredLocationName || facts.inspiredLocationName
    const missingCoords = work.lat == null && facts.lat == null
    if (place && missingCoords && geocodes < GEOCODE_CAP) {
      geocodes += 1
      try {
        const hits = await geocodePlace(place, signal)
        const hit = hits[0]
        if (hit) facts = { ...facts, lat: hit.lat, lng: hit.lng, inspiredLocationName: place }
      } catch (error) {
        if (signal?.aborted) throw error
      }
    }
    enriched.set(work.id, applyWorkFacts(work, facts))
  }

  return works.map((work) => enriched.get(work.id) ?? work)
}
