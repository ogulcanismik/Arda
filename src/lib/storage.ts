import rawLegacy from '../data/legacySix.json' with { type: 'json' }
import rawSeed from '../data/seedData.json' with { type: 'json' }
import type { Category, Dataset, FigureLocation, HistoricalFigure, RelatedPerson, Work } from '../types.ts'
import { namesMatch } from './format.ts'
import { isInfluenceLink } from './influence.ts'

const STORAGE_KEY = 'arda.figures.v1'

export const seedData: Dataset = rawSeed

export function cloneSeed(): Dataset {
  return JSON.parse(JSON.stringify(rawSeed)) as Dataset
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isCategory(value: unknown): value is Category {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    typeof value.icon === 'string' &&
    value.icon.length > 0 &&
    typeof value.color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(value.color)
  )
}

export function isLocation(value: unknown): value is FigureLocation {
  if (!isRecord(value)) return false
  if (typeof value.placeName !== 'string' || value.placeName.length === 0) return false
  if (!isFiniteNumber(value.lat) || !isFiniteNumber(value.lng)) return false
  if (value.startYear != null && !isFiniteNumber(value.startYear)) return false
  if (value.endYear != null && !isFiniteNumber(value.endYear)) return false
  return true
}

export function isWork(value: unknown): value is Work {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length === 0) return false
  if (typeof value.title !== 'string') return false
  if (value.year != null && !isFiniteNumber(value.year)) return false
  if (value.lat != null && !isFiniteNumber(value.lat)) return false
  if (value.lng != null && !isFiniteNumber(value.lng)) return false
  if ((value.lat == null) !== (value.lng == null)) return false
  if (value.inspiredLocationName != null && typeof value.inspiredLocationName !== 'string') return false
  if (value.summary != null && typeof value.summary !== 'string') return false
  if (value.wikidataId != null && (typeof value.wikidataId !== 'string' || !/^Q[1-9]\d*$/.test(value.wikidataId))) {
    return false
  }
  if (value.wikipediaTitle != null && typeof value.wikipediaTitle !== 'string') return false
  if (value.relatedPeople != null && (!Array.isArray(value.relatedPeople) || !value.relatedPeople.every(isRelatedPerson))) {
    return false
  }
  return true
}

function isRelatedPerson(value: unknown): value is RelatedPerson {
  if (!isRecord(value)) return false
  if (typeof value.name !== 'string' || value.name.length === 0) return false
  if (value.wikidataId != null && (typeof value.wikidataId !== 'string' || !/^Q[1-9]\d*$/.test(value.wikidataId))) {
    return false
  }
  return true
}

const QID = /^Q[1-9]\d*$/

export function isFigure(value: unknown): value is HistoricalFigure {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length === 0) return false
  if (typeof value.categoryId !== 'string' || value.categoryId.length === 0) return false
  if (typeof value.name !== 'string' || value.name.length === 0) return false
  if (!isFiniteNumber(value.birthYear)) return false
  if (value.deathYear != null && !isFiniteNumber(value.deathYear)) return false
  if (typeof value.bio !== 'string') return false
  if (value.imageUrl != null && typeof value.imageUrl !== 'string') return false
  if (value.wikidataId != null && (typeof value.wikidataId !== 'string' || !QID.test(value.wikidataId))) return false
  if (value.influencedBy != null && (!Array.isArray(value.influencedBy) || !value.influencedBy.every(isInfluenceLink))) {
    return false
  }
  if (value.influenced != null && (!Array.isArray(value.influenced) || !value.influenced.every(isInfluenceLink))) {
    return false
  }
  if (!Array.isArray(value.locations) || !value.locations.every(isLocation)) return false
  if (!Array.isArray(value.works) || !value.works.every(isWork)) return false
  return true
}

export function isDataset(value: unknown): value is Dataset {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.categories) || !value.categories.every(isCategory)) return false
  if (!Array.isArray(value.figures) || !value.figures.every(isFigure)) return false
  return true
}

const legacyFigures: HistoricalFigure[] = Array.isArray(rawLegacy)
  ? (rawLegacy as HistoricalFigure[])
  : ((rawLegacy as { figures?: HistoricalFigure[] }).figures ?? [])

const LEGACY_CATEGORIES: Category[] = [
  { id: 'author', name: 'Authors', icon: 'BookOpen', color: '#b45309' },
  { id: 'painter', name: 'Painters', icon: 'Palette', color: '#be123c' },
  { id: 'philosopher', name: 'Philosophers', icon: 'Brain', color: '#6d28d9' },
  { id: 'composer', name: 'Composers', icon: 'Piano', color: '#0369a1' },
]

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => stable(item)).join(',')}]`
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

function figureCore(figure: HistoricalFigure) {
  return {
    id: figure.id,
    categoryId: figure.categoryId,
    name: figure.name,
    birthYear: figure.birthYear,
    deathYear: figure.deathYear ?? null,
    bio: figure.bio,
    imageUrl: figure.imageUrl ?? '',
    locations: figure.locations,
    works: figure.works,
  }
}

function sameCategory(a: Category, b: Category): boolean {
  return a.id === b.id && a.name === b.name && a.icon === b.icon && a.color.toLowerCase() === b.color.toLowerCase()
}

/** The unmodified original six-figure library, matched by id or name. */
export function isPristineLegacyLibrary(dataset: Dataset): boolean {
  if (dataset.categories.length !== LEGACY_CATEGORIES.length) return false
  if (!dataset.categories.every((category, index) => sameCategory(category, LEGACY_CATEGORIES[index]))) return false
  if (dataset.figures.length !== legacyFigures.length) return false
  const used = new Set<string>()
  for (const figure of dataset.figures) {
    const match = legacyFigures.find((item) => item.id === figure.id || namesMatch(item.name, figure.name))
    if (!match || used.has(match.id)) return false
    used.add(match.id)
    if (stable(figureCore(figure)) !== stable(figureCore(match))) return false
  }
  return used.size === legacyFigures.length
}

function mergeCategories(stored: Category[], catalog: Category[]): Category[] {
  const seen = new Set(stored.map((category) => category.id))
  return [...stored, ...catalog.filter((category) => !seen.has(category.id))]
}

function enrichFromCatalog(figure: HistoricalFigure, catalog: HistoricalFigure | undefined): HistoricalFigure {
  if (!catalog) return figure
  const influencedBy = figure.influencedBy?.length ? figure.influencedBy : catalog.influencedBy
  const influenced = figure.influenced?.length ? figure.influenced : catalog.influenced
  return {
    ...figure,
    ...(figure.wikidataId || !catalog.wikidataId ? {} : { wikidataId: catalog.wikidataId }),
    ...(influencedBy?.length ? { influencedBy } : {}),
    ...(influenced?.length ? { influenced } : {}),
  }
}

/**
 * Replace an untouched copy of the original six figures with the notable dataset.
 * Any added or edited library keeps its figures and gains catalog people that are not already present.
 */
export function reconcileDataset(stored: Dataset): Dataset {
  if (isPristineLegacyLibrary(stored)) return cloneSeed()

  const catalog = cloneSeed()
  const byQid = new Map<string, HistoricalFigure>()
  const byName = new Map<string, HistoricalFigure>()
  for (const figure of catalog.figures) {
    if (figure.wikidataId && !byQid.has(figure.wikidataId)) byQid.set(figure.wikidataId, figure)
    const name = figure.name.trim().toLocaleLowerCase()
    if (!byName.has(name)) byName.set(name, figure)
  }

  const figures = stored.figures.map((figure) =>
    enrichFromCatalog(figure, (figure.wikidataId ? byQid.get(figure.wikidataId) : undefined) ?? byName.get(figure.name.trim().toLocaleLowerCase())),
  )
  const seenQid = new Set(figures.flatMap((figure) => (figure.wikidataId ? [figure.wikidataId] : [])))
  const seenName = new Set(figures.map((figure) => figure.name.trim().toLocaleLowerCase()))
  for (const figure of catalog.figures) {
    if (figure.wikidataId && seenQid.has(figure.wikidataId)) continue
    const name = figure.name.trim().toLocaleLowerCase()
    if (seenName.has(name)) continue
    figures.push(figure)
    if (figure.wikidataId) seenQid.add(figure.wikidataId)
    seenName.add(name)
  }

  return { categories: mergeCategories(stored.categories, catalog.categories), figures }
}

export function loadDataset(storage: Storage = localStorage): Dataset {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return cloneSeed()
    const parsed: unknown = JSON.parse(raw)
    if (!isDataset(parsed)) return cloneSeed()
    return reconcileDataset(parsed)
  } catch {
    return cloneSeed()
  }
}

export function saveDataset(data: Dataset, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function downloadDataset(data: Dataset): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'arda-figures.json'
  link.click()
  URL.revokeObjectURL(url)
}
