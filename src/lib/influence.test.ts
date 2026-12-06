import { describe, expect, it } from 'vitest'
import { filterFigures } from './exploreFilter.ts'
import { influenceMarkers } from './influence.ts'
import type { HistoricalFigure } from '../types.ts'

function person(partial: Partial<HistoricalFigure> & Pick<HistoricalFigure, 'id' | 'name'>): HistoricalFigure {
  return {
    categoryId: 'author',
    birthYear: 1800,
    deathYear: 1900,
    bio: '',
    locations: [{ placeName: 'Paris', lat: 48.8, lng: 2.3 }],
    works: [],
    ...partial,
  }
}

const mentor = person({
  id: 'mentor',
  name: 'Mentor',
  wikidataId: 'Q1',
  locations: [{ placeName: 'Rome', lat: 41.9, lng: 12.5 }],
})
const focus = person({
  id: 'focus',
  name: 'Focus',
  wikidataId: 'Q2',
  influencedBy: [{ name: 'Mentor', wikidataId: 'Q1' }],
  influenced: [{ name: 'Student', wikidataId: 'Q3' }],
})
const student = person({
  id: 'student',
  name: 'Student',
  wikidataId: 'Q3',
  birthYear: 1850,
  deathYear: 1920,
  locations: [{ placeName: 'Berlin', lat: 52.5, lng: 13.4 }],
})

describe('influence markers', () => {
  it('draws a large-role marker for who inspired them and a small-role marker for who they inspired', () => {
    const markers = influenceMarkers(focus, [mentor, focus, student], 1860)
    expect(markers).toEqual([
      { id: 'mentor', name: 'Mentor', lat: 41.9, lng: 12.5, role: 'inspiredBy' },
      { id: 'student', name: 'Student', lat: 52.5, lng: 13.4, role: 'inspired' },
    ])
  })

  it('skips a linked person who is not alive on the map and has no coordinate', () => {
    const unplaced = person({
      id: 'ghost',
      name: 'Ghost',
      wikidataId: 'Q9',
      locations: [],
    })
    const lonely = person({
      id: 'lonely',
      name: 'Lonely',
      influencedBy: [{ name: 'Ghost', wikidataId: 'Q9' }],
    })
    expect(influenceMarkers(lonely, [lonely, unplaced], 1850)).toEqual([])
  })
})

describe('explore filter', () => {
  const figures = [mentor, focus, student]

  it('keeps people alive in the year whose name and category match', () => {
    expect(filterFigures(figures, { year: 1860, categoryId: 'author', search: 'stu' }).map((item) => item.id)).toEqual([
      'student',
    ])
    expect(filterFigures(figures, { year: 1700, categoryId: 'all', search: '' })).toEqual([])
  })
})
