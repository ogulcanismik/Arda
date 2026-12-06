import rawSeed from '../data/seedData.json' with { type: 'json' }
import type { Category, Dataset, FigureLocation, HistoricalFigure, RelatedPerson, Work } from '../types.ts'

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

export function isFigure(value: unknown): value is HistoricalFigure {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length === 0) return false
  if (typeof value.categoryId !== 'string' || value.categoryId.length === 0) return false
  if (typeof value.name !== 'string' || value.name.length === 0) return false
  if (!isFiniteNumber(value.birthYear)) return false
  if (value.deathYear != null && !isFiniteNumber(value.deathYear)) return false
  if (typeof value.bio !== 'string') return false
  if (value.imageUrl != null && typeof value.imageUrl !== 'string') return false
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

export function loadDataset(storage: Storage = localStorage): Dataset {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return cloneSeed()
    const parsed: unknown = JSON.parse(raw)
    if (!isDataset(parsed)) return cloneSeed()
    return parsed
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
