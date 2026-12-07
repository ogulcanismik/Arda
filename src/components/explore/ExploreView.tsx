import { useEffect, useMemo, useRef, useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { filterFigures } from '../../lib/exploreFilter.ts'
import { influenceMarkers } from '../../lib/influence.ts'
import { locationAtYear, searchPresence } from '../../lib/timeline.ts'
import type { HistoricalFigure } from '../../types.ts'
import { CategoryPills } from './CategoryPills.tsx'
import { FigureDrawer } from './FigureDrawer.tsx'
import { TraitPills } from './TraitPills.tsx'
import { MapView, type FigurePin } from './MapView.tsx'
import { TimeSlider } from './TimeSlider.tsx'

export function ExploreView({ active }: { active: boolean }) {
  const {
    figures,
    categories,
    year,
    yearMin,
    yearMax,
    enabledCategoryIds,
    traitFilter,
    selectedFigureId,
    selectedWorkId,
    flyToken,
    selectFigure,
    showCategory,
    setTraitFilter,
  } = useFigures()
  const [search, setSearch] = useState('')
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const hoverTimer = useRef<number | null>(null)

  function hoverPerson(id: string | null) {
    if (hoverTimer.current != null) window.clearTimeout(hoverTimer.current)
    if (id) {
      setHoveredId(id)
      return
    }
    hoverTimer.current = window.setTimeout(() => setHoveredId(null), 350)
  }

  const presence = useMemo(
    () =>
      searchPresence(figures, search, { min: yearMin, max: yearMax }, { categoryIds: enabledCategoryIds, traitId: traitFilter }),
    [figures, search, yearMin, yearMax, enabledCategoryIds, traitFilter],
  )

  const alive = useMemo(
    () => filterFigures(figures, { year, categoryIds: enabledCategoryIds, traitId: traitFilter, search: '' }),
    [figures, year, enabledCategoryIds, traitFilter],
  )
  const visible = useMemo(
    () => filterFigures(figures, { year, categoryIds: enabledCategoryIds, traitId: traitFilter, search }),
    [figures, year, enabledCategoryIds, traitFilter, search],
  )

  const focusId = hoveredId ?? selectedFigureId
  const focusMode: 'hover' | 'selected' | null =
    focusId == null ? null : selectedFigureId != null && (hoveredId == null || hoveredId === selectedFigureId) ? 'selected' : 'hover'

  const pins = useMemo(() => {
    const next: FigurePin[] = []
    for (const figure of visible) {
      const location = locationAtYear(figure, year)
      if (!location) continue
      next.push(toPin(figure, categories, location, figure.id === selectedFigureId, false))
    }

    const focus = figures.find((figure) => figure.id === focusId)
    const placed = new Map(next.map((pin) => [pin.id, { lat: pin.lat, lng: pin.lng }]))
    const linked = focus ? influenceMarkers(focus, figures, year, placed) : []
    const seen = new Set(next.map((pin) => pin.id))
    const addAway = (figure: HistoricalFigure, compact: boolean) => {
      if (seen.has(figure.id)) return
      const location = placeOf(figure, year)
      if (!location) return
      seen.add(figure.id)
      next.push(toPin(figure, categories, location, figure.id === selectedFigureId, compact))
    }
    if (focus) addAway(focus, false)
    for (const marker of linked) {
      const figure = figures.find((item) => item.id === marker.id)
      if (figure) addAway(figure, true)
    }
    return next
  }, [visible, year, categories, selectedFigureId, figures, focusId])

  const circles = useMemo(() => {
    const focus = figures.find((figure) => figure.id === focusId)
    if (!focus) return []
    const placed = new Map(pins.map((pin) => [pin.id, { lat: pin.lat, lng: pin.lng }]))
    return influenceMarkers(focus, figures, year, placed)
  }, [figures, focusId, pins, year])

  const selected = figures.find((figure) => figure.id === selectedFigureId) ?? null
  const selectedWork = selected?.works.find((work) => work.id === selectedWorkId) ?? null
  const workPoint =
    selectedWork?.lat != null && selectedWork.lng != null
      ? { lat: selectedWork.lat, lng: selectedWork.lng }
      : null
  const unplaced = visible.filter((figure) => locationAtYear(figure, year) == null).length

  useEffect(() => {
    if (!selectedFigureId) return
    const figure = figures.find((item) => item.id === selectedFigureId)
    if (!figure) {
      selectFigure(null)
      return
    }
    const query = search.trim().toLocaleLowerCase()
    const hiddenBySearch = query.length > 0 && !figure.name.toLocaleLowerCase().includes(query)
    const hiddenByKind = !enabledCategoryIds.includes(figure.categoryId)
    const hiddenByTrait = traitFilter !== 'all' && !(figure.traitIds ?? []).includes(traitFilter)
    if (hiddenBySearch || hiddenByKind || hiddenByTrait) selectFigure(null)
  }, [selectedFigureId, figures, search, enabledCategoryIds, traitFilter, selectFigure])

  function selectFromCircle(id: string) {
    const figure = figures.find((item) => item.id === id)
    if (!figure) return
    if (!enabledCategoryIds.includes(figure.categoryId)) showCategory(figure.categoryId)
    if (traitFilter !== 'all' && !(figure.traitIds ?? []).includes(traitFilter)) setTraitFilter('all')
    if (search.trim() && !figure.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) setSearch('')
    selectFigure(id)
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="shrink-0 space-y-2.5 border-b border-stone-200/80 bg-[#fbfaf6]/95 px-4 py-3">
        <TimeSlider aliveCount={alive.length} presence={presence} />
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name"
            aria-label="Search people by name"
            className="h-9 w-full max-w-xs rounded-full border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none placeholder:text-stone-400 focus:border-teal-700"
          />
          <p className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
            {visible.length === 1 ? '1 match' : `${visible.length} matches`}
          </p>
        </div>
        <CategoryPills />
        <TraitPills />
        {unplaced > 0 && (
          <p className="text-xs text-stone-500">
            {unplaced === 1 ? '1 figure has' : `${unplaced} figures have`} no coordinates for {year}.
          </p>
        )}
      </div>
      <div className="relative flex min-h-0 min-w-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <MapView
            pins={pins}
            circles={circles}
            focusId={focusId}
            focusMode={focusMode}
            work={workPoint}
            drawerOpen={selected != null}
            flyToken={flyToken}
            active={active}
            onSelect={selectFigure}
            onSelectCircle={selectFromCircle}
            onHover={hoverPerson}
            onLinkHover={() => hoverPerson(focusId)}
          />
          {circles.length > 0 && (
            <p className="pointer-events-none absolute bottom-8 left-3 z-[500] rounded-full bg-white/95 px-3 py-1.5 text-xs text-stone-600 shadow">
              <span className="mr-2 inline-block h-0.5 w-5 bg-teal-800 align-middle" />
              Inspired this person
              <span className="mr-2 ml-3 inline-block h-px w-5 bg-stone-500 align-middle" />
              This person inspired
            </p>
          )}
          {visible.length === 0 && (
            <p className="pointer-events-none absolute top-4 left-1/2 z-[500] -translate-x-1/2 rounded-full bg-white/95 px-3 py-1.5 text-sm text-stone-600 shadow">
              {search.trim() || enabledCategoryIds.length !== categories.length || traitFilter !== 'all'
                ? `No one matches this filter in ${year}.`
                : `No one in the library is on the map in ${year}.`}
            </p>
          )}
        </div>
        {selected && <FigureDrawer figure={selected} />}
      </div>
    </div>
  )
}

function placeOf(figure: HistoricalFigure, year: number) {
  const atYear = locationAtYear(figure, year)
  if (atYear) return atYear
  return (
    figure.locations.find((location) => Number.isFinite(location.lat) && Number.isFinite(location.lng)) ?? null
  )
}

function toPin(
  figure: HistoricalFigure,
  categories: { id: string; color: string; icon: string }[],
  location: { lat: number; lng: number },
  selected: boolean,
  compact: boolean,
): FigurePin {
  const category = categories.find((item) => item.id === figure.categoryId)
  return {
    id: figure.id,
    name: figure.name,
    lat: location.lat,
    lng: location.lng,
    color: category?.color ?? '#44403c',
    icon: category?.icon ?? 'BookOpen',
    selected,
    ...(compact ? { compact: true } : {}),
  }
}
