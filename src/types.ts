export interface Category {
  id: string
  name: string
  icon: string
  color: string
}

export interface FigureLocation {
  placeName: string
  startYear?: number
  endYear?: number
  lat: number
  lng: number
}

export interface RelatedPerson {
  name: string
  wikidataId?: string
}

export interface Work {
  id: string
  title: string
  year?: number
  inspiredLocationName?: string
  lat?: number
  lng?: number
  summary?: string
  wikidataId?: string
  wikipediaTitle?: string
  relatedPeople?: RelatedPerson[]
}

export interface HistoricalFigure {
  id: string
  categoryId: string
  name: string
  birthYear: number
  deathYear: number | null
  bio: string
  imageUrl?: string
  locations: FigureLocation[]
  works: Work[]
}

export interface Dataset {
  categories: Category[]
  figures: HistoricalFigure[]
}

export interface FigureDraft {
  id: string
  categoryId: string
  name: string
  birthYear: string
  deathYear: string
  bio: string
  imageUrl: string
  locations: FigureLocation[]
  works: Work[]
}

export type TabId = 'explore' | 'manage'
