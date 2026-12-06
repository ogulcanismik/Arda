/** Wikidata returns WKT as `Point(longitude latitude)`. */
export function parseWktPoint(wkt: string | undefined | null): { lat: number; lng: number } | null {
  if (!wkt) return null
  const match = /Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)/i.exec(wkt)
  if (!match) return null
  const lng = Number(match[1])
  const lat = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { lat, lng }
}

/** Accepts a Wikidata datetime (`1821-11-11T00:00:00Z`, `-0384-01-01`) or a bare year. */
export function yearFromBinding(value: string | undefined | null): number | null {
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
