import { describe, expect, it } from 'vitest'
import { suggestCategoryId } from './categories.ts'
import { applyWorkFacts, buildWorkContexts, pickRelatedPeople } from './enrichWorks.ts'
import { isWork } from './storage.ts'
import type { Work } from '../types.ts'
import { wikipediaTitleFromUrl } from './wikipedia.ts'

const work: Work = {
  id: 'work-Q1',
  wikidataId: 'Q1',
  title: 'Untitled',
  inspiredLocationName: 'Paris',
}

describe('work enrichment', () => {
  it('reads a Wikipedia title from a sitelink', () => {
    expect(wikipediaTitleFromUrl('https://en.wikipedia.org/wiki/Crime_and_Punishment')).toBe('Crime and Punishment')
    expect(wikipediaTitleFromUrl('https://en.wikipedia.org/wiki/The_Idiot_(novel)')).toBe('The Idiot (novel)')
  })

  it('fills a blank summary and keeps a setting that was already named', () => {
    const next = applyWorkFacts(work, {
      wikipediaTitle: 'Crime and Punishment',
      summary: 'A novel set in Saint Petersburg.',
      year: 1866,
      inspiredLocationName: 'Saint Petersburg',
      lat: 59.93,
      lng: 30.33,
      relatedPeople: [{ name: 'Leo Tolstoy', wikidataId: 'Q7243' }],
    })
    expect(next.title).toBe('Crime and Punishment')
    expect(next.summary).toBe('A novel set in Saint Petersburg.')
    expect(next.year).toBe(1866)
    expect(next.inspiredLocationName).toBe('Paris')
    expect(next.lat).toBe(59.93)
    expect(next.relatedPeople?.[0]?.name).toBe('Leo Tolstoy')
    expect(isWork(next)).toBe(true)
  })

  it('keeps other humans mentioned on the page and drops the subject', () => {
    const humans = new Set(['Q7243', 'Q991', 'Q5'])
    const picked = pickRelatedPeople(
      [
        { name: 'Fyodor Dostoevsky', wikidataId: 'Q991' },
        { name: 'Saint Petersburg', wikidataId: 'Q656' },
        { name: 'Leo Tolstoy', wikidataId: 'Q7243' },
        { name: 'Leo Tolstoy', wikidataId: 'Q7243' },
        { name: 'Nikolai Gogol', wikidataId: 'Q5' },
      ],
      humans,
      'Q991',
      'Fyodor Dostoevsky',
    )
    expect(picked.map((person) => person.name)).toEqual(['Leo Tolstoy', 'Nikolai Gogol'])
  })

  it('reads the work page title, setting, and people from Wikidata rows', () => {
    const contexts = buildWorkContexts([
      {
        work: { type: 'uri', value: 'http://www.wikidata.org/entity/Q156478' },
        article: { type: 'uri', value: 'https://en.wikipedia.org/wiki/Crime_and_Punishment' },
        inception: { type: 'literal', value: '1866-01-01T00:00:00Z' },
        place: { type: 'uri', value: 'http://www.wikidata.org/entity/Q656' },
        placeLabel: { type: 'literal', value: 'Saint Petersburg' },
        coord: { type: 'literal', value: 'Point(30.3351 59.9343)' },
        person: { type: 'uri', value: 'http://www.wikidata.org/entity/Q7243' },
        personLabel: { type: 'literal', value: 'Leo Tolstoy' },
      },
    ])
    expect(contexts.get('Q156478')).toMatchObject({
      wikipediaTitle: 'Crime and Punishment',
      year: 1866,
      inspiredLocationName: 'Saint Petersburg',
      lat: 59.9343,
      lng: 30.3351,
      people: [{ name: 'Leo Tolstoy', wikidataId: 'Q7243' }],
    })
  })

  it('chooses a category from the person description', () => {
    const categories = [{ id: 'author' }, { id: 'painter' }, { id: 'philosopher' }, { id: 'composer' }]
    expect(suggestCategoryId(['Russian novelist'], categories, 'painter')).toBe('author')
    expect(suggestCategoryId(['Dutch painter'], categories, 'author')).toBe('painter')
    expect(suggestCategoryId(['poet', 'composer'], categories, 'author')).toBe('author')
    expect(suggestCategoryId(['Czech composer'], categories, 'painter')).toBe('composer')
    expect(suggestCategoryId(['teacher'], categories, 'author')).toBe('author')
  })
})
