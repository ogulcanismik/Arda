import { describe, expect, it } from 'vitest'
import { parseWktPoint, yearFromBinding } from './parsers.ts'
import { buildStructuredPerson, type SparqlBinding } from './wikidata.ts'

describe('parsers', () => {
  it('reads Wikidata points as longitude then latitude', () => {
    expect(parseWktPoint('Point(30.3351 59.9343)')).toEqual({ lng: 30.3351, lat: 59.9343 })
    expect(parseWktPoint('Point(-2.536 49.4548)')).toEqual({ lng: -2.536, lat: 49.4548 })
    expect(parseWktPoint('not a point')).toBeNull()
  })

  it('reads datetimes and bare years', () => {
    expect(yearFromBinding('1821-11-11T00:00:00Z')).toBe(1821)
    expect(yearFromBinding('-0384-01-01T00:00:00Z')).toBe(-384)
    expect(yearFromBinding('1866')).toBe(1866)
    expect(yearFromBinding(undefined)).toBeNull()
  })
})

describe('buildStructuredPerson', () => {
  it('merges places and prefers works that already have a setting', () => {
    const places: SparqlBinding[] = [
      {
        birth: { type: 'literal', value: '1821-11-11T00:00:00Z' },
        death: { type: 'literal', value: '1881-02-09T00:00:00Z' },
        place: { type: 'uri', value: 'http://www.wikidata.org/entity/Q656' },
        placeLabel: { type: 'literal', value: 'Saint Petersburg' },
        coord: { type: 'literal', value: 'Point(30.3351 59.9343)' },
        role: { type: 'literal', value: 'residence' },
        start: { type: 'literal', value: '1837-01-01T00:00:00Z' },
        end: { type: 'literal', value: '1849-01-01T00:00:00Z' },
      },
      {
        birth: { type: 'literal', value: '1821-11-11T00:00:00Z' },
        place: { type: 'uri', value: 'http://www.wikidata.org/entity/Q649' },
        placeLabel: { type: 'literal', value: 'Moscow' },
        coord: { type: 'literal', value: 'Point(37.6173 55.7558)' },
        role: { type: 'literal', value: 'birth' },
      },
    ]
    const works: SparqlBinding[] = [
      {
        work: { type: 'uri', value: 'http://www.wikidata.org/entity/Q156478' },
        workLabel: { type: 'literal', value: 'Crime and Punishment' },
        inception: { type: 'literal', value: '1866-01-01T00:00:00Z' },
        setting: { type: 'uri', value: 'http://www.wikidata.org/entity/Q656' },
        settingLabel: { type: 'literal', value: 'Saint Petersburg' },
        settingCoord: { type: 'literal', value: 'Point(30.318 59.9272)' },
      },
      ...Array.from({ length: 16 }, (_, index) => ({
        work: { type: 'uri', value: `http://www.wikidata.org/entity/Q${1000 + index}` },
        workLabel: { type: 'literal', value: `Untitled ${index}` },
        inception: { type: 'literal', value: `${1900 + index}-01-01T00:00:00Z` },
      })),
    ]

    const person = buildStructuredPerson(places, works)
    expect(person.birthYear).toBe(1821)
    expect(person.deathYear).toBe(1881)
    expect(person.locations[0]?.placeName).toBe('Saint Petersburg')
    expect(person.locations[0]?.startYear).toBe(1837)
    expect(person.locations[1]?.placeName).toBe('Moscow')
    expect(person.locations[1]?.startYear).toBeUndefined()
    expect(person.works).toHaveLength(15)
    expect(person.works[0]).toMatchObject({
      title: 'Crime and Punishment',
      year: 1866,
      lat: 59.9272,
      lng: 30.318,
    })
  })
})
