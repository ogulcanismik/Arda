import type { FigureDraft, FigureLocation, HistoricalFigure, InfluenceLink, Work } from '../types.ts'
import { isInfluenceLink } from './influence.ts'
import { normalizeTraitIds } from './traits.ts'

export function figureToDraft(figure: HistoricalFigure): FigureDraft {
  return {
    id: figure.id,
    categoryId: figure.categoryId,
    name: figure.name,
    birthYear: String(figure.birthYear),
    deathYear: figure.deathYear == null ? '' : String(figure.deathYear),
    bio: figure.bio,
    imageUrl: figure.imageUrl ?? '',
    ...(figure.wikidataId ? { wikidataId: figure.wikidataId } : {}),
    ...(figure.influencedBy?.length ? { influencedBy: figure.influencedBy.map((link) => ({ ...link })) } : {}),
    ...(figure.influenced?.length ? { influenced: figure.influenced.map((link) => ({ ...link })) } : {}),
    traitIds: [...(figure.traitIds ?? [])],
    locations: figure.locations.map((location) => ({ ...location })),
    works: figure.works.map((work) => ({ ...work })),
  }
}

function cleanInfluence(links: InfluenceLink[] | undefined): InfluenceLink[] | undefined {
  if (!links?.length) return undefined
  const cleaned = links
    .filter((link) => isInfluenceLink(link))
    .map((link) =>
      link.wikidataId ? { name: link.name.trim(), wikidataId: link.wikidataId } : { name: link.name.trim() },
    )
  return cleaned.length > 0 ? cleaned : undefined
}

export function emptyWork(): Work {
  return { id: crypto.randomUUID(), title: '' }
}

function wholeNumber(value: string): number | null {
  const trimmed = value.trim()
  if (!/^-?\d+$/.test(trimmed)) return null
  return Number(trimmed)
}

export function draftToFigure(
  draft: FigureDraft,
): { ok: true; figure: HistoricalFigure } | { ok: false; error: string } {
  const name = draft.name.trim()
  if (!name) return { ok: false, error: 'Name is required.' }
  if (!draft.categoryId) return { ok: false, error: 'Choose a category.' }

  const birthYear = wholeNumber(draft.birthYear)
  if (birthYear == null) return { ok: false, error: 'Birth year must be a whole number.' }

  let deathYear: number | null = null
  if (draft.deathYear.trim() !== '') {
    deathYear = wholeNumber(draft.deathYear)
    if (deathYear == null) {
      return { ok: false, error: 'Death year must be a whole number, or left empty if unknown.' }
    }
    if (deathYear < birthYear) return { ok: false, error: 'Death year is earlier than the birth year.' }
  }

  const locations: FigureLocation[] = []
  for (const location of draft.locations) {
    const placeName = location.placeName.trim()
    if (!placeName) return { ok: false, error: 'Every place needs a name, or remove the empty row.' }
    if (!Number.isFinite(location.lat) || !Number.isFinite(location.lng)) {
      return { ok: false, error: `“${placeName}” needs coordinates.` }
    }
    if (location.startYear != null && !Number.isInteger(location.startYear)) {
      return { ok: false, error: `“${placeName}” has an invalid start year.` }
    }
    if (location.endYear != null && !Number.isInteger(location.endYear)) {
      return { ok: false, error: `“${placeName}” has an invalid end year.` }
    }
    if (
      location.startYear != null &&
      location.endYear != null &&
      location.endYear < location.startYear
    ) {
      return { ok: false, error: `“${placeName}” ends before it starts.` }
    }
    locations.push({
      placeName,
      lat: location.lat,
      lng: location.lng,
      ...(location.startYear != null ? { startYear: location.startYear } : {}),
      ...(location.endYear != null ? { endYear: location.endYear } : {}),
    })
  }

  const works: Work[] = []
  for (const work of draft.works) {
    const title = work.title.trim()
    if (!title) return { ok: false, error: 'Every work needs a title, or remove the empty row.' }
    if (work.year != null && !Number.isInteger(work.year)) {
      return { ok: false, error: `“${title}” has an invalid year.` }
    }
    const hasLat = work.lat != null && Number.isFinite(work.lat)
    const hasLng = work.lng != null && Number.isFinite(work.lng)
    if (hasLat !== hasLng) return { ok: false, error: `“${title}” needs both latitude and longitude.` }
    works.push({
      id: work.id || crypto.randomUUID(),
      title,
      ...(work.year != null ? { year: work.year } : {}),
      ...(work.inspiredLocationName?.trim()
        ? { inspiredLocationName: work.inspiredLocationName.trim() }
        : {}),
      ...(hasLat && hasLng ? { lat: work.lat, lng: work.lng } : {}),
      ...(work.summary?.trim() ? { summary: work.summary.trim() } : {}),
      ...(work.wikidataId ? { wikidataId: work.wikidataId } : {}),
      ...(work.wikipediaTitle?.trim() ? { wikipediaTitle: work.wikipediaTitle.trim() } : {}),
      ...(work.relatedPeople?.length
        ? {
            relatedPeople: work.relatedPeople
              .filter((person) => person.name.trim())
              .map((person) => ({
                name: person.name.trim(),
                ...(person.wikidataId ? { wikidataId: person.wikidataId } : {}),
              })),
          }
        : {}),
    })
  }

  const imageUrl = draft.imageUrl.trim()
  const wikidataId = draft.wikidataId && /^Q[1-9]\d*$/.test(draft.wikidataId) ? draft.wikidataId : undefined
  const influencedBy = cleanInfluence(draft.influencedBy)
  const influenced = cleanInfluence(draft.influenced)
  const traitIds = normalizeTraitIds(draft.traitIds) ?? []
  return {
    ok: true,
    figure: {
      id: draft.id || crypto.randomUUID(),
      categoryId: draft.categoryId,
      name,
      birthYear,
      deathYear,
      bio: draft.bio.trim(),
      ...(imageUrl ? { imageUrl } : {}),
      ...(wikidataId ? { wikidataId } : {}),
      ...(influencedBy ? { influencedBy } : {}),
      ...(influenced ? { influenced } : {}),
      traitIds,
      locations,
      works,
    },
  }
}
