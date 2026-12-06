import type { FigureDraft } from '../types.ts'
import { fetchWithBackoff } from './http.ts'
import { enrichWorks } from './enrichWorks.ts'
import { DisambiguationError, fetchSummary, searchWikipedia } from './wikipedia.ts'
import { traitIdsFromStatements } from './traits.ts'
import { fetchTraitStatements, fetchWikidataPerson } from './wikidata.ts'

export interface FetchDraftResult {
  draft: FigureDraft
  warning?: string
  occupations: string[]
}

async function englishTitle(qid: string, signal?: AbortSignal): Promise<string | null> {
  const url = new URL('https://www.wikidata.org/w/api.php')
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qid)
  url.searchParams.set('props', 'sitelinks')
  url.searchParams.set('sitefilter', 'enwiki')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  const response = await fetchWithBackoff(
    url,
    { headers: { Accept: 'application/json' } },
    { timeoutMs: 15000, signal },
  )
  if (!response.ok) return null
  const data = (await response.json()) as {
    entities?: Record<string, { sitelinks?: { enwiki?: { title?: string } } }>
  }
  const title = data.entities?.[qid]?.sitelinks?.enwiki?.title
  return title?.trim() ? title : null
}

export async function fetchFigureDraft(
  query: string,
  categoryId: string,
  signal?: AbortSignal,
  options?: { wikidataId?: string },
): Promise<FetchDraftResult> {
  const trimmed = query.trim()
  if (!trimmed) throw new Error('Enter a name.')
  const knownQid = options?.wikidataId && /^Q[1-9]\d*$/.test(options.wikidataId) ? options.wikidataId : undefined

  let title = knownQid ? await englishTitle(knownQid, signal) : null
  if (!title) {
    let titles: string[] = []
    try {
      titles = await searchWikipedia(trimmed, signal)
    } catch (error) {
      if (signal?.aborted) throw error
      titles = []
    }
    const exact = titles.find((item) => item.toLocaleLowerCase() === trimmed.toLocaleLowerCase())
    title = exact ?? titles[0] ?? trimmed
  }
  const summary = await fetchSummary(title, signal)
  if (summary.type === 'disambiguation') throw new DisambiguationError(summary.title)
  if (knownQid && summary.wikibaseItem && summary.wikibaseItem !== knownQid) {
    throw new Error(`Wikipedia page “${summary.title}” is not ${trimmed}.`)
  }

  const draft: FigureDraft = {
    id: crypto.randomUUID(),
    categoryId,
    name: summary.title || title,
    birthYear: '',
    deathYear: '',
    bio: summary.extract,
    imageUrl: summary.imageUrl ?? '',
    locations: [],
    works: [],
  }

  const occupations = summary.description ? [summary.description] : []
  const qid = knownQid ?? summary.wikibaseItem
  if (!qid) {
    return {
      draft,
      occupations,
      warning: 'This Wikipedia page has no Wikidata item. Add years and places yourself.',
    }
  }

  try {
    const structured = await fetchWikidataPerson(qid, signal)
    try {
      draft.traitIds = traitIdsFromStatements(await fetchTraitStatements(qid, signal))
    } catch (error) {
      if (signal?.aborted) throw error
      draft.traitIds = []
    }
    if (structured.birthYear != null) draft.birthYear = String(structured.birthYear)
    if (structured.deathYear != null) draft.deathYear = String(structured.deathYear)
    draft.locations = structured.locations
    const occupationLabels = [...structured.occupations, ...occupations]
    try {
      draft.works = await enrichWorks(
        structured.works,
        { qid, name: draft.name },
        signal,
      )
    } catch (error) {
      if (signal?.aborted) throw error
      draft.works = structured.works
      return {
        draft,
        occupations: occupationLabels,
        warning: 'The person was loaded, but their works could not be checked on Wikipedia.',
      }
    }
    return {
      draft,
      occupations: occupationLabels,
      warning:
        structured.birthYear == null
          ? 'Wikidata did not include a birth year. Check the dates before saving.'
          : undefined,
    }
  } catch (error) {
    if (signal?.aborted) throw error
    const message = error instanceof Error ? error.message : 'Wikidata request failed.'
    return {
      draft,
      occupations,
      warning: `Biography was loaded, but structured data could not (${message}).`,
    }
  }
}
