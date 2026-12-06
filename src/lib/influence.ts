import type { HistoricalFigure, InfluenceLink } from '../types.ts'
import { locationAtYear } from './timeline.ts'

export const INFLUENCE_CAP = 12

const QID = /^Q[1-9]\d*$/

export function isInfluenceLink(value: unknown): value is InfluenceLink {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const link = value as Record<string, unknown>
  if (typeof link.name !== 'string' || link.name.length === 0) return false
  if (link.wikidataId == null) return true
  return typeof link.wikidataId === 'string' && QID.test(link.wikidataId)
}

/** Undefined when the field is absent. Null when the value is not a list of links. */
export function readInfluenceLinks(value: unknown): InfluenceLink[] | null | undefined {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || !value.every(isInfluenceLink)) return null
  return value
}

export interface InfluenceMarker {
  id: string
  name: string
  lat: number
  lng: number
  role: 'inspiredBy' | 'inspired'
}

export interface PlacedPoint {
  lat: number
  lng: number
}

function pointFor(
  figure: HistoricalFigure,
  year: number,
  placed: ReadonlyMap<string, PlacedPoint>,
): PlacedPoint | null {
  const pin = placed.get(figure.id)
  if (pin) return pin
  const atYear = locationAtYear(figure, year)
  if (atYear) return { lat: atYear.lat, lng: atYear.lng }
  const primary = figure.locations.find((location) => Number.isFinite(location.lat) && Number.isFinite(location.lng))
  return primary ? { lat: primary.lat, lng: primary.lng } : null
}

function resolveLink(
  link: InfluenceLink,
  byQid: ReadonlyMap<string, HistoricalFigure>,
  byName: ReadonlyMap<string, HistoricalFigure>,
): HistoricalFigure | undefined {
  const byId = link.wikidataId ? byQid.get(link.wikidataId) : undefined
  return byId ?? byName.get(link.name.trim().toLocaleLowerCase())
}

/**
 * Circles for one person: large markers for people who inspired them, small markers
 * for people they inspired. Only people present in `figures` with a coordinate are drawn.
 */
export function influenceMarkers(
  focus: HistoricalFigure,
  figures: HistoricalFigure[],
  year: number,
  placed: ReadonlyMap<string, PlacedPoint> = new Map(),
): InfluenceMarker[] {
  const byQid = new Map<string, HistoricalFigure>()
  const byName = new Map<string, HistoricalFigure>()
  for (const figure of figures) {
    if (figure.wikidataId && !byQid.has(figure.wikidataId)) byQid.set(figure.wikidataId, figure)
    const name = figure.name.trim().toLocaleLowerCase()
    if (!byName.has(name)) byName.set(name, figure)
  }

  const markers: InfluenceMarker[] = []
  const seen = new Set<string>()

  const add = (links: InfluenceLink[] | undefined, role: InfluenceMarker['role']) => {
    for (const link of (links ?? []).slice(0, INFLUENCE_CAP)) {
      const figure = resolveLink(link, byQid, byName)
      if (!figure || figure.id === focus.id || seen.has(figure.id)) continue
      const point = pointFor(figure, year, placed)
      if (!point) continue
      seen.add(figure.id)
      markers.push({ id: figure.id, name: figure.name, lat: point.lat, lng: point.lng, role })
    }
  }

  add(focus.influencedBy, 'inspiredBy')
  add(focus.influenced, 'inspired')
  return markers
}
