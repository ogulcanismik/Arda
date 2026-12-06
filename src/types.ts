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

/** A person in this dataset. influencedBy: they inspired this figure. influenced: this figure inspired them. */
export interface InfluenceLink {
  name: string
  /** Set when the person is known in Wikidata. A link can still be followed by name. */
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
  wikidataId?: string
  influencedBy?: InfluenceLink[]
  influenced?: InfluenceLink[]
  /** Movements, schools, ideologies, or roles such as Impressionism or feminism. */
  traitIds?: string[]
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
  wikidataId?: string
  influencedBy?: InfluenceLink[]
  influenced?: InfluenceLink[]
  traitIds?: string[]
  locations: FigureLocation[]
  works: Work[]
}

export type TabId = 'explore' | 'manage'
