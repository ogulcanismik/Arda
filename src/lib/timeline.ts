import type { FigureLocation, HistoricalFigure } from '../types.ts'

export interface MapPoint {
  id: string
  lat: number
  lng: number
}

export function calendarYear(): number {
  return new Date().getFullYear()
}

export function isAlive(figure: HistoricalFigure, year: number): boolean {
  return figure.birthYear <= year && (figure.deathYear == null || year <= figure.deathYear)
}

export function locationAtYear(figure: HistoricalFigure, year: number): FigureLocation | null {
  const located = figure.locations.filter(
    (location) => Number.isFinite(location.lat) && Number.isFinite(location.lng),
  )
  if (located.length === 0) return null

  const covering = located.filter((location) => {
    const ranged = location.startYear != null || location.endYear != null
    if (!ranged) return false
    const afterStart = location.startYear == null || location.startYear <= year
    const beforeEnd = location.endYear == null || year <= location.endYear
    return afterStart && beforeEnd
  })

  if (covering.length > 0) {
    return covering.reduce((best, location) => {
      const bestStart = best.startYear ?? Number.NEGATIVE_INFINITY
      const nextStart = location.startYear ?? Number.NEGATIVE_INFINITY
      return nextStart >= bestStart ? location : best
    })
  }

  const timeless = located.filter((location) => location.startYear == null && location.endYear == null)
  return timeless[0] ?? null
}

export interface YearSpan {
  start: number
  end: number
  names: string[]
}

/** Years a person can appear on the map: alive, and a place to put them. */
export function presenceSpans(figure: HistoricalFigure, maxYear: number): YearSpan[] {
  const end = figure.deathYear ?? maxYear
  if (end < figure.birthYear) return []
  const located = figure.locations.filter(
    (location) => Number.isFinite(location.lat) && Number.isFinite(location.lng),
  )
  if (located.length === 0) return []
  const names = [figure.name]
  const timeless = located.some((location) => location.startYear == null && location.endYear == null)
  if (timeless) return [{ start: figure.birthYear, end, names }]

  const spans: YearSpan[] = []
  for (const location of located) {
    const start = Math.max(figure.birthYear, location.startYear ?? figure.birthYear)
    const stop = Math.min(end, location.endYear ?? end)
    if (start <= stop) spans.push({ start, end: stop, names })
  }
  return mergeYearSpans(spans)
}

export function mergeYearSpans(spans: YearSpan[]): YearSpan[] {
  const sorted = spans
    .filter((span) => span.start <= span.end)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  const merged: YearSpan[] = []
  for (const span of sorted) {
    const last = merged.at(-1)
    if (last && span.start <= last.end + 1) {
      last.end = Math.max(last.end, span.end)
      for (const name of span.names) {
        if (!last.names.includes(name)) last.names.push(name)
      }
    } else {
      merged.push({ start: span.start, end: span.end, names: [...span.names] })
    }
  }
  return merged
}

/** Life spans of people whose names match, ignoring the slider's current year. */
export function searchPresence(
  figures: HistoricalFigure[],
  query: string,
  bounds: { min: number; max: number },
  filters: { categoryIds: readonly string[]; traitId?: string } = { categoryIds: [] },
): YearSpan[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return []
  const spans: YearSpan[] = []
  for (const figure of figures) {
    if (!figure.name.toLocaleLowerCase().includes(needle)) continue
    if (!filters.categoryIds.includes(figure.categoryId)) continue
    if (filters.traitId && filters.traitId !== 'all' && !(figure.traitIds ?? []).includes(filters.traitId)) continue
    for (const span of presenceSpans(figure, bounds.max)) {
      const start = Math.max(span.start, bounds.min)
      const end = Math.min(span.end, bounds.max)
      if (start <= end) spans.push({ start, end, names: span.names })
    }
  }
  return mergeYearSpans(spans)
}

export function yearBounds(
  figures: HistoricalFigure[],
  currentYear: number,
): { min: number; max: number } {
  if (figures.length === 0) return { min: 1500, max: currentYear }
  const min = Math.min(...figures.map((figure) => figure.birthYear))
  const maxDeath = Math.max(...figures.map((figure) => figure.deathYear ?? currentYear))
  return { min, max: Math.max(maxDeath, currentYear) }
}

export function busiestYear(figures: HistoricalFigure[], min: number, max: number): number {
  if (figures.length === 0 || max < min) return min
  const step = max - min > 4000 ? Math.ceil((max - min) / 4000) : 1
  let best = min
  let bestCount = -1
  for (let year = min; year <= max; year += step) {
    let count = 0
    for (const figure of figures) {
      if (isAlive(figure, year)) count += 1
    }
    if (count > bestCount) {
      bestCount = count
      best = year
    }
  }
  return best
}

export function lifeMidpoint(figure: HistoricalFigure, currentYear: number): number {
  const end = figure.deathYear ?? Math.max(currentYear, figure.birthYear)
  return Math.round((figure.birthYear + end) / 2)
}

export function bestYearForFigure(figure: HistoricalFigure, currentYear: number): number {
  const end = figure.deathYear ?? currentYear
  const mid = Math.min(Math.max(lifeMidpoint(figure, currentYear), figure.birthYear), end)
  if (locationAtYear(figure, mid)) return mid
  for (const location of figure.locations) {
    const candidate = location.startYear ?? location.endYear
    if (candidate == null) continue
    if (isAlive(figure, candidate) && locationAtYear(figure, candidate)) return candidate
  }
  return mid
}

export function offsetCoincidentPoints(points: MapPoint[], radius = 0.045): MapPoint[] {
  const groups = new Map<string, MapPoint[]>()
  for (const point of points) {
    const key = `${point.lat.toFixed(3)},${point.lng.toFixed(3)}`
    const list = groups.get(key)
    if (list) list.push(point)
    else groups.set(key, [point])
  }

  const shifted: MapPoint[] = []
  for (const group of groups.values()) {
    if (group.length === 1) {
      shifted.push(group[0])
      continue
    }
    group.forEach((point, index) => {
      const angle = (2 * Math.PI * index) / group.length
      shifted.push({
        id: point.id,
        lat: point.lat + Math.sin(angle) * radius,
        lng: point.lng + Math.cos(angle) * radius,
      })
    })
  }
  return shifted
}
