import { fetchWithBackoff } from './http.ts'

export interface GeocodeHit {
  placeName: string
  lat: number
  lng: number
}

interface NominatimHit {
  display_name?: string
  lat?: string
  lon?: string
}

let queue: Promise<void> = Promise.resolve()
let lastRequest = 0

export function geocodePlace(query: string, signal?: AbortSignal): Promise<GeocodeHit[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return Promise.resolve([])

  const run = async (): Promise<GeocodeHit[]> => {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequest))
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    lastRequest = Date.now()
    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('q', trimmed)
    url.searchParams.set('limit', '5')
    const response = await fetchWithBackoff(
      url,
      { headers: { 'Accept-Language': 'en' } },
      { timeoutMs: 12000, signal },
    )
    if (!response.ok) throw new Error(`Place search failed (${response.status})`)
    const data = (await response.json()) as NominatimHit[]
    return data.flatMap((hit) => {
      const lat = Number(hit.lat)
      const lng = Number(hit.lon)
      if (!hit.display_name || !Number.isFinite(lat) || !Number.isFinite(lng)) return []
      return [{ placeName: hit.display_name, lat, lng }]
    })
  }

  const next = queue.then(run, run)
  queue = next.then(
    () => undefined,
    () => undefined,
  )
  return next
}
