import { Loader2, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { geocodePlace, type GeocodeHit } from '../../lib/geocode.ts'

export function PlaceSearch({
  onPick,
  placeholder = 'Search for a city or region',
  compact = false,
}: {
  onPick: (hit: GeocodeHit) => void
  placeholder?: string
  compact?: boolean
}) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<GeocodeHit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) return
    const controller = new AbortController()
    const id = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      geocodePlace(trimmed, controller.signal)
        .then((next) => {
          if (!controller.signal.aborted) setHits(next)
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return
          setHits([])
          setError(reason instanceof Error ? reason.message : 'Place search failed.')
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, 400)
    return () => {
      window.clearTimeout(id)
      controller.abort()
    }
  }, [query])

  return (
    <div className="relative">
      <label className="relative block">
        <MapPin size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            if (event.target.value.trim().length < 2) {
              setHits([])
              setError(null)
            }
          }}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-stone-200 bg-white pr-3 pl-9 outline-none focus:border-teal-700 ${
            compact ? 'h-9 text-sm' : 'h-10 text-sm'
          }`}
        />
      </label>
      {loading && (
        <p className="mt-1 flex items-center gap-1 text-xs text-stone-500">
          <Loader2 size={12} className="animate-spin" /> Searching…
        </p>
      )}
      {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
      {hits.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lng},${hit.placeName}`}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-50"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onPick(hit)
                  setQuery('')
                  setHits([])
                }}
              >
                {hit.placeName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
