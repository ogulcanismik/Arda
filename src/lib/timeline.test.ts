import { describe, expect, it } from 'vitest'
import type { HistoricalFigure } from '../types.ts'
import {
  bestYearForFigure,
  busiestYear,
  isAlive,
  locationAtYear,
  offsetCoincidentPoints,
  searchPresence,
  yearBounds,
} from './timeline.ts'

function figure(partial: Partial<HistoricalFigure> & Pick<HistoricalFigure, 'id' | 'birthYear' | 'deathYear'>): HistoricalFigure {
  return {
    categoryId: 'author',
    name: partial.id,
    bio: '',
    locations: [],
    works: [],
    ...partial,
  }
}

describe('timeline', () => {
  const subject = figure({
    id: 'a',
    birthYear: 1850,
    deathYear: 1890,
    locations: [
      { placeName: 'Birth town', lat: 1, lng: 2 },
      { placeName: 'Capital', startYear: 1870, endYear: 1880, lat: 10, lng: 20 },
      { placeName: 'Coast', startYear: 1880, endYear: 1890, lat: 11, lng: 21 },
    ],
  })

  it('treats a null death year as still living', () => {
    const living = figure({ id: 'live', birthYear: 1980, deathYear: null })
    expect(isAlive(living, 2026)).toBe(true)
    expect(isAlive(subject, 1849)).toBe(false)
    expect(isAlive(subject, 1890)).toBe(true)
    expect(isAlive(subject, 1891)).toBe(false)
  })

  it('picks the residence with the latest start year, then a timeless place', () => {
    expect(locationAtYear(subject, 1880)?.placeName).toBe('Coast')
    expect(locationAtYear(subject, 1860)?.placeName).toBe('Birth town')
    const dated = figure({
      id: 'dated',
      birthYear: 1800,
      deathYear: 1900,
      locations: [
        { placeName: 'Early', startYear: 1800, endYear: 1810, lat: 1, lng: 1 },
        { placeName: 'Late', startYear: 1850, endYear: 1860, lat: 2, lng: 2 },
      ],
    })
    expect(locationAtYear(dated, 1830)).toBeNull()
  })

  it('chooses the earliest year when the most figures are alive', () => {
    const figures = [
      figure({ id: 'early', birthYear: 1800, deathYear: 1820 }),
      figure({ id: 'late', birthYear: 1810, deathYear: 1830 }),
    ]
    expect(busiestYear(figures, 1800, 1830)).toBe(1810)
    expect(yearBounds(figures, 2026)).toEqual({ min: 1800, max: 2026 })
    expect(yearBounds([], 2026)).toEqual({ min: 1500, max: 2026 })
  })

  it('opens a figure on a year that has a residence', () => {
    expect(bestYearForFigure(subject, 2026)).toBe(1870)
  })

  it('marks the years a searched person can be found', () => {
    const dated = figure({
      id: 'dated',
      name: 'Dated Person',
      birthYear: 1800,
      deathYear: 1900,
      locations: [
        { placeName: 'Early', startYear: 1800, endYear: 1810, lat: 1, lng: 1 },
        { placeName: 'Late', startYear: 1850, endYear: 1860, lat: 2, lng: 2 },
      ],
    })
    const nowhere = figure({ id: 'nowhere', name: 'Dated Ghost', birthYear: 1800, deathYear: 1900 })
    expect(searchPresence([subject, dated, nowhere], 'dated', { min: 1700, max: 2000 }, { categoryIds: ['author'] })).toEqual([
      { start: 1800, end: 1810, names: ['Dated Person'] },
      { start: 1850, end: 1860, names: ['Dated Person'] },
    ])
    expect(searchPresence([subject], 'a', { min: 1800, max: 1900 }, { categoryIds: ['author'] })).toEqual([
      { start: 1850, end: 1890, names: ['a'] },
    ])
    expect(searchPresence([subject], '', { min: 1800, max: 1900 }, { categoryIds: ['author'] })).toEqual([])
  })

  it('spreads pins that share a coordinate', () => {
    const shifted = offsetCoincidentPoints([
      { id: 'a', lat: 48.8566, lng: 2.3522 },
      { id: 'b', lat: 48.8566, lng: 2.3522 },
    ])
    expect(shifted).toHaveLength(2)
    expect(shifted[0]?.lng).not.toBe(shifted[1]?.lng)
  })
})
