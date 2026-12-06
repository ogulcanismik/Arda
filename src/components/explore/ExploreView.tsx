import { useEffect, useMemo } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { isAlive, locationAtYear } from '../../lib/timeline.ts'
import { CategoryPills } from './CategoryPills.tsx'
import { FigureDrawer } from './FigureDrawer.tsx'
import { MapView, type FigurePin } from './MapView.tsx'
import { TimeSlider } from './TimeSlider.tsx'

export function ExploreView({ active }: { active: boolean }) {
  const { figures, categories, year, categoryFilter, selectedFigureId, selectedWorkId, flyToken, selectFigure } =
    useFigures()

  const visible = useMemo(
    () =>
      figures.filter(
        (figure) =>
          isAlive(figure, year) && (categoryFilter === 'all' || figure.categoryId === categoryFilter),
      ),
    [figures, year, categoryFilter],
  )

  const pins = useMemo(() => {
    const next: FigurePin[] = []
    for (const figure of visible) {
      const location = locationAtYear(figure, year)
      if (!location) continue
      const category = categories.find((item) => item.id === figure.categoryId)
      next.push({
        id: figure.id,
        name: figure.name,
        lat: location.lat,
        lng: location.lng,
        color: category?.color ?? '#44403c',
        icon: category?.icon ?? 'BookOpen',
        selected: figure.id === selectedFigureId,
      })
    }
    return next
  }, [visible, year, categories, selectedFigureId])

  const selected = figures.find((figure) => figure.id === selectedFigureId) ?? null
  const selectedWork = selected?.works.find((work) => work.id === selectedWorkId) ?? null
  const workPoint =
    selectedWork?.lat != null && selectedWork.lng != null
      ? { lat: selectedWork.lat, lng: selectedWork.lng }
      : null
  const unplaced = visible.length - pins.length

  useEffect(() => {
    if (!selectedFigureId) return
    const figure = figures.find((item) => item.id === selectedFigureId)
    const hidden =
      !figure ||
      !isAlive(figure, year) ||
      (categoryFilter !== 'all' && figure.categoryId !== categoryFilter)
    if (hidden) selectFigure(null)
  }, [selectedFigureId, figures, year, categoryFilter, selectFigure])

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="shrink-0 space-y-2.5 border-b border-stone-200/80 bg-[#fbfaf6]/95 px-4 py-3">
        <TimeSlider aliveCount={visible.length} />
        <CategoryPills />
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
            work={workPoint}
            drawerOpen={selected != null}
            flyToken={flyToken}
            active={active}
            onSelect={selectFigure}
          />
          {pins.length === 0 && (
            <p className="pointer-events-none absolute top-4 left-1/2 z-[500] -translate-x-1/2 rounded-full bg-white/95 px-3 py-1.5 text-sm text-stone-600 shadow">
              No one in the library is on the map in {year}.
            </p>
          )}
        </div>
        {selected && <FigureDrawer figure={selected} />}
      </div>
    </div>
  )
}
