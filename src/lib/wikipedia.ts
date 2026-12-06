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

export function wikipediaTitleFromUrl(url: string | undefined): string | null {
  if (!url) return null
  const match = /\/wiki\/([^#?]+)/.exec(url)
  if (!match?.[1]) return null
  try {
    return decodeURIComponent(match[1]).replace(/_/g, ' ')
  } catch {
    return null
  }
}

interface ParsedLink {
  ns?: number
  exists?: boolean | string
  '*'?: string
}

interface ParseResponse {
  parse?: { links?: ParsedLink[] }
}

interface LinkedPage {
  title?: string
  pageprops?: { wikibase_item?: string }
}

interface LinksQueryResponse {
  query?: {
    pages?: Record<string, LinkedPage>
    redirects?: { from?: string; to?: string }[]
  }
}

function titleKey(title: string): string {
  return title.replace(/_/g, ' ').trim().toLocaleLowerCase()
}

export async function fetchArticleLinks(
  title: string,
  signal?: AbortSignal,
): Promise<{ title: string; wikidataId?: string }[]> {
  const parseUrl = new URL('https://en.wikipedia.org/w/api.php')
  parseUrl.searchParams.set('action', 'parse')
  parseUrl.searchParams.set('format', 'json')
  parseUrl.searchParams.set('origin', '*')
  parseUrl.searchParams.set('redirects', '1')
  parseUrl.searchParams.set('page', title)
  parseUrl.searchParams.set('prop', 'links')
  const parseResponse = await fetch(parseUrl, { signal: linkSignals(signal, 12000) })
  if (!parseResponse.ok) throw new Error(`Wikipedia links failed (${parseResponse.status})`)
  const parsed = (await parseResponse.json()) as ParseResponse
  const titles = (parsed.parse?.links ?? [])
    .filter((link) => link.ns === 0 && link.exists !== false && link['*'])
    .map((link) => link['*'] as string)
    .slice(0, 30)
  if (titles.length === 0) return []

  const queryUrl = new URL('https://en.wikipedia.org/w/api.php')
  queryUrl.searchParams.set('action', 'query')
  queryUrl.searchParams.set('format', 'json')
  queryUrl.searchParams.set('origin', '*')
  queryUrl.searchParams.set('redirects', '1')
  queryUrl.searchParams.set('titles', titles.join('|'))
  queryUrl.searchParams.set('prop', 'pageprops')
  queryUrl.searchParams.set('ppprop', 'wikibase_item')
  const queryResponse = await fetch(queryUrl, { signal: linkSignals(signal, 12000) })
  if (!queryResponse.ok) throw new Error(`Wikipedia links failed (${queryResponse.status})`)
  const data = (await queryResponse.json()) as LinksQueryResponse
  const qidByTitle = new Map<string, string>()
  for (const page of Object.values(data.query?.pages ?? {})) {
    if (page.title && page.pageprops?.wikibase_item) qidByTitle.set(titleKey(page.title), page.pageprops.wikibase_item)
  }
  for (const redirect of data.query?.redirects ?? []) {
    if (!redirect.from || !redirect.to) continue
    const qid = qidByTitle.get(titleKey(redirect.to))
    if (qid) qidByTitle.set(titleKey(redirect.from), qid)
  }
  return titles.map((linkTitle) => {
    const wikidataId = qidByTitle.get(titleKey(linkTitle))
    return wikidataId ? { title: linkTitle, wikidataId } : { title: linkTitle }
  })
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
