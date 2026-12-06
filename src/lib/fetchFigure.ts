import type { FigureDraft } from '../types.ts'
import { enrichWorks } from './enrichWorks.ts'
import { DisambiguationError, fetchSummary, searchWikipedia } from './wikipedia.ts'
import { fetchWikidataPerson } from './wikidata.ts'

export interface FetchDraftResult {
  draft: FigureDraft
  warning?: string
  occupations: string[]
}

export async function fetchFigureDraft(
  query: string,
  categoryId: string,
  signal?: AbortSignal,
): Promise<FetchDraftResult> {
  const trimmed = query.trim()
  if (!trimmed) throw new Error('Enter a name.')

  let titles: string[] = []
  try {
    titles = await searchWikipedia(trimmed, signal)
  } catch (error) {
    if (signal?.aborted) throw error
    titles = []
  }

  const exact = titles.find((title) => title.toLocaleLowerCase() === trimmed.toLocaleLowerCase())
  const title = exact ?? titles[0] ?? trimmed
  const summary = await fetchSummary(title, signal)
  if (summary.type === 'disambiguation') throw new DisambiguationError(summary.title)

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
  if (!summary.wikibaseItem) {
    return {
      draft,
      occupations,
      warning: 'This Wikipedia page has no Wikidata item. Add years and places yourself.',
    }
  }

  try {
    const structured = await fetchWikidataPerson(summary.wikibaseItem, signal)
    if (structured.birthYear != null) draft.birthYear = String(structured.birthYear)
    if (structured.deathYear != null) draft.deathYear = String(structured.deathYear)
    draft.locations = structured.locations
    const occupationLabels = [...structured.occupations, ...occupations]
    try {
      draft.works = await enrichWorks(
        structured.works,
        { qid: summary.wikibaseItem, name: draft.name },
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
