import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { namesMatch } from '../lib/format.ts'
import { cloneSeed, loadDataset, saveDataset } from '../lib/storage.ts'
import { bestYearForFigure, busiestYear, calendarYear, yearBounds } from '../lib/timeline.ts'
import { traitAppliesToCategory } from '../lib/traits.ts'
import type { Category, Dataset, FigureDraft, HistoricalFigure, TabId } from '../types.ts'

interface FiguresContextValue {
  categories: Category[]
  figures: HistoricalFigure[]
  tab: TabId
  year: number
  yearMin: number
  yearMax: number
  enabledCategoryIds: string[]
  traitFilter: string
  selectedFigureId: string | null
  selectedWorkId: string | null
  flyToken: number
  setTab: (tab: TabId) => void
  setYear: (year: number) => void
  stepYear: (delta: number) => void
  toggleCategory: (id: string) => void
  showCategory: (id: string) => void
  setTraitFilter: (id: string) => void
  selectFigure: (id: string | null) => void
  selectWork: (figureId: string, workId: string) => void
  toggleWork: (figureId: string, workId: string) => void
  addCategory: (input: { name: string; color: string; icon: string }) => Category
  addFigure: (figure: HistoricalFigure) => void
  updateFigure: (figure: HistoricalFigure) => void
  deleteFigure: (id: string) => void
  replaceDataset: (data: Dataset) => void
  resetSeed: () => void
  viewOnMap: (id: string, known?: HistoricalFigure) => void
  findByName: (name: string) => HistoricalFigure | undefined
  reviewRequest: { draft: FigureDraft; warning?: string } | null
  requestReview: (draft: FigureDraft, warning?: string) => void
  clearReviewRequest: () => void
  draftOpen: boolean
  setDraftOpen: (open: boolean) => void
}

const FiguresContext = createContext<FiguresContextValue | null>(null)

function readTab(): TabId {
  return window.location.hash === '#manage' ? 'manage' : 'explore'
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return base || 'category'
}

export function FiguresProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadDataset(), [])
  const [categories, setCategories] = useState<Category[]>(initial.categories)
  const [figures, setFigures] = useState<HistoricalFigure[]>(initial.figures)
  const [tab, setTabState] = useState<TabId>(readTab)
  const [hiddenCategoryIds, setHiddenCategoryIds] = useState<string[]>([])
  const [traitFilter, setTraitFilter] = useState('all')
  const [selectedFigureId, setSelectedFigureId] = useState<string | null>(null)
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null)
  const [flyToken, setFlyToken] = useState(0)
  const [reviewRequest, setReviewRequest] = useState<{ draft: FigureDraft; warning?: string } | null>(null)
  const [draftOpen, setDraftOpen] = useState(false)

  const bounds = useMemo(() => yearBounds(figures, calendarYear()), [figures])
  const [year, setYearState] = useState(() => busiestYear(initial.figures, bounds.min, bounds.max))

  const hydrated = useRef(false)
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true
      return
    }
    const id = window.setTimeout(() => saveDataset({ categories, figures }), 200)
    return () => window.clearTimeout(id)
  }, [categories, figures])

  useEffect(() => {
    setYearState((current) => Math.min(bounds.max, Math.max(bounds.min, current)))
  }, [bounds.min, bounds.max])

  useEffect(() => {
    const sync = () => setTabState(readTab())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const setTab = useCallback((next: TabId) => {
    setTabState(next)
    const hash = next === 'manage' ? '#manage' : '#explore'
    if (window.location.hash !== hash) window.location.hash = hash
  }, [])

  const requestReview = useCallback(
    (draft: FigureDraft, warning?: string) => {
      setReviewRequest({ draft, warning })
      setTab('manage')
    },
    [setTab],
  )

  const clearReviewRequest = useCallback(() => setReviewRequest(null), [])

  const enabledCategoryIds = useMemo(
    () => categories.map((category) => category.id).filter((id) => !hiddenCategoryIds.includes(id)),
    [categories, hiddenCategoryIds],
  )

  const toggleCategory = useCallback(
    (id: string) => {
      setHiddenCategoryIds((current) => {
        const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
        setTraitFilter((trait) => {
          if (trait === 'all') return trait
          const applies = categories.some(
            (category) => !next.includes(category.id) && traitAppliesToCategory(trait, category.id),
          )
          return applies ? trait : 'all'
        })
        return next
      })
    },
    [categories],
  )

  const showCategory = useCallback((id: string) => {
    setHiddenCategoryIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : current))
  }, [])

  const setYear = useCallback(
    (value: number) => {
      setYearState(Math.min(bounds.max, Math.max(bounds.min, value)))
    },
    [bounds.max, bounds.min],
  )

  const stepYear = useCallback(
    (delta: number) => {
      setYearState((current) => Math.min(bounds.max, Math.max(bounds.min, current + delta)))
    },
    [bounds.max, bounds.min],
  )

  const selectFigure = useCallback((id: string | null) => {
    setSelectedFigureId(id)
    setSelectedWorkId(null)
    if (id) setFlyToken((token) => token + 1)
  }, [])

  const selectWork = useCallback((figureId: string, workId: string) => {
    setSelectedFigureId(figureId)
    setSelectedWorkId(workId)
    setFlyToken((token) => token + 1)
  }, [])

  const toggleWork = useCallback((figureId: string, workId: string) => {
    setSelectedFigureId(figureId)
    setSelectedWorkId((current) => (current === workId ? null : workId))
    setFlyToken((token) => token + 1)
  }, [])

  const addCategory = useCallback(
    (input: { name: string; color: string; icon: string }) => {
      const base = slugify(input.name)
      let id = base
      let n = 2
      while (categories.some((category) => category.id === id)) {
        id = `${base}-${n}`
        n += 1
      }
      const category: Category = {
        id,
        name: input.name.trim(),
        color: input.color,
        icon: input.icon,
      }
      setCategories((current) => [...current, category])
      return category
    },
    [categories],
  )

  const addFigure = useCallback((figure: HistoricalFigure) => {
    setFigures((current) => [...current, figure])
  }, [])

  const updateFigure = useCallback((figure: HistoricalFigure) => {
    setFigures((current) => current.map((item) => (item.id === figure.id ? figure : item)))
  }, [])

  const deleteFigure = useCallback((id: string) => {
    setFigures((current) => current.filter((figure) => figure.id !== id))
    setSelectedFigureId((current) => (current === id ? null : current))
    setSelectedWorkId(null)
  }, [])

  const applyDataset = useCallback((data: Dataset) => {
    setCategories(data.categories)
    setFigures(data.figures)
    const nextBounds = yearBounds(data.figures, calendarYear())
    setYearState(busiestYear(data.figures, nextBounds.min, nextBounds.max))
    setSelectedFigureId(null)
    setSelectedWorkId(null)
    setHiddenCategoryIds([])
    setTraitFilter('all')
  }, [])

  const replaceDataset = useCallback(
    (data: Dataset) => {
      applyDataset(data)
    },
    [applyDataset],
  )

  const resetSeed = useCallback(() => {
    applyDataset(cloneSeed())
  }, [applyDataset])

  const viewOnMap = useCallback(
    (id: string, known?: HistoricalFigure) => {
      const figure = figures.find((item) => item.id === id) ?? (known?.id === id ? known : undefined)
      if (!figure) return
      showCategory(figure.categoryId)
      setTraitFilter((current) =>
        current !== 'all' && !(figure.traitIds ?? []).includes(current) ? 'all' : current,
      )
      setYear(bestYearForFigure(figure, calendarYear()))
      setSelectedFigureId(id)
      setSelectedWorkId(null)
      setFlyToken((token) => token + 1)
      setTab('explore')
    },
    [figures, setTab, setYear, showCategory],
  )

  const findByName = useCallback(
    (name: string) => figures.find((figure) => namesMatch(figure.name, name)),
    [figures],
  )

  const value: FiguresContextValue = {
    categories,
    figures,
    tab,
    year,
    yearMin: bounds.min,
    yearMax: bounds.max,
    enabledCategoryIds,
    traitFilter,
    selectedFigureId,
    selectedWorkId,
    flyToken,
    setTab,
    setYear,
    stepYear,
    toggleCategory,
    showCategory,
    setTraitFilter,
    selectFigure,
    selectWork,
    toggleWork,
    addCategory,
    addFigure,
    updateFigure,
    deleteFigure,
    replaceDataset,
    resetSeed,
    viewOnMap,
    findByName,
    reviewRequest,
    requestReview,
    clearReviewRequest,
    draftOpen,
    setDraftOpen,
  }

  return <FiguresContext.Provider value={value}>{children}</FiguresContext.Provider>
}

export function useFigures(): FiguresContextValue {
  const value = useContext(FiguresContext)
  if (!value) throw new Error('useFigures must be used within FiguresProvider')
  return value
}
