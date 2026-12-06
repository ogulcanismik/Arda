import type { HistoricalFigure } from '../types.ts'
import { isAlive } from './timeline.ts'

export interface ExploreFilters {
  year: number
  categoryId: string
  search: string
}

export function matchesExploreFilters(figure: HistoricalFigure, filters: ExploreFilters): boolean {
  if (!isAlive(figure, filters.year)) return false
  if (filters.categoryId !== 'all' && figure.categoryId !== filters.categoryId) return false
  const query = filters.search.trim().toLocaleLowerCase()
  if (!query) return true
  return figure.name.toLocaleLowerCase().includes(query)
}

export function filterFigures(figures: HistoricalFigure[], filters: ExploreFilters): HistoricalFigure[] {
  return figures.filter((figure) => matchesExploreFilters(figure, filters))
}
