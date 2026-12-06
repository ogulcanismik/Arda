const USER_AGENT = 'Arda/1.0 (educational historical map)'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Retries when Wikipedia or Wikidata asks us to slow down. Each attempt gets its own timeout. */
export async function fetchWithBackoff(
  url: string | URL,
  init: RequestInit = {},
  options?: { timeoutMs?: number; attempts?: number; signal?: AbortSignal },
): Promise<Response> {
  const attempts = options?.attempts ?? 6
  let last: Response | null = null
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const timeout = AbortSignal.timeout(options?.timeoutMs ?? 20000)
    const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout
    const headers = new Headers(init.headers)
    if (!headers.has('User-Agent')) headers.set('User-Agent', USER_AGENT)
    const response = await fetch(url, { ...init, headers, signal })
    if (response.status !== 429 && response.status !== 502 && response.status !== 503) return response
    last = response
    const retryAfter = Number(response.headers.get('retry-after'))
    const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 10000 * (attempt + 1)
    await sleep(Math.min(wait, 90000))
  }
  if (!last) throw new Error('Request failed before a response.')
  return last
}
