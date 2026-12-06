import { describe, expect, it } from 'vitest'
import { filterFigures } from './exploreFilter.ts'
import { traitIdsFromStatements, traitsInLibrary } from './traits.ts'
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

describe('trait ids', () => {
  it('keeps a direct movement and rolls a narrower item up to its parent trait', () => {
    expect(
      traitIdsFromStatements([
        { direct: 'Q40415', parents: ['Q878985'] },
        { direct: 'Q546182', parents: ['Q7252'] },
      ]),
    ).toEqual(['impressionism', 'feminism'])
  })

  it('filters the map to people who carry the selected trait', () => {
    const figures = [
      person({ id: 'woolf', name: 'Woolf', traitIds: ['feminism', 'modernism'], birthYear: 1882, deathYear: 1941 }),
      person({ id: 'other', name: 'Other', traitIds: ['modernism'], birthYear: 1880, deathYear: 1940 }),
    ]
    expect(
      filterFigures(figures, { year: 1920, categoryIds: ['author'], traitId: 'feminism', search: '' }).map((item) => item.id),
    ).toEqual(['woolf'])
    expect(traitsInLibrary(['author'], figures).map((trait) => trait.id)).toEqual(['modernism', 'feminism'])
  })
})
