export interface WikiSummary {
  title: string
  extract: string
  description?: string
  imageUrl?: string
  wikibaseItem?: string
  type?: string
}

interface SummaryResponse {
  title?: string
  extract?: string
  description?: string
  type?: string
  wikibase_item?: string
  thumbnail?: { source?: string }
}

export class DisambiguationError extends Error {
  constructor(title: string) {
    super(`“${title}” is a disambiguation page. Choose a specific person from the suggestions.`)
    this.name = 'DisambiguationError'
  }
}

function linkSignals(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs)
  if (!signal) return timeout
  return AbortSignal.any([signal, timeout])
}

export async function searchWikipedia(query: string, signal?: AbortSignal): Promise<string[]> {
  const url = new URL('https://en.wikipedia.org/w/api.php')
  url.searchParams.set('action', 'opensearch')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  url.searchParams.set('limit', '8')
  url.searchParams.set('search', query)
  const response = await fetch(url, { signal: linkSignals(signal, 12000) })
  if (!response.ok) throw new Error(`Wikipedia search failed (${response.status})`)
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !Array.isArray(data[1])) return []
  return data[1].filter((item): item is string => typeof item === 'string')
}

export async function fetchSummary(title: string, signal?: AbortSignal): Promise<WikiSummary> {
  const slug = encodeURIComponent(title.trim().replace(/ /g, '_'))
  const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
    signal: linkSignals(signal, 12000),
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) throw new Error(`No Wikipedia page found for “${title}”.`)
  if (!response.ok) throw new Error(`Wikipedia summary failed (${response.status})`)
  const data = (await response.json()) as SummaryResponse
  const image = data.thumbnail?.source
  return {
    title: data.title ?? title,
    extract: data.extract ?? '',
    description: data.description,
    imageUrl: image?.startsWith('https://') ? image : undefined,
    wikibaseItem: data.wikibase_item,
    type: data.type,
  }
}
