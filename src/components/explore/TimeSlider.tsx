import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFigures } from '../../context/FiguresContext.tsx'

export function TimeSlider({ aliveCount }: { aliveCount: number }) {
  const { year, yearMin, yearMax, setYear, stepYear } = useFigures()

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label="Previous year"
          onClick={() => stepYear(-1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
        >
          <ChevronLeft size={18} />
        </button>
        <p className="w-20 text-center font-serif text-2xl tabular-nums text-stone-900" aria-live="polite">
          {year}
        </p>
        <button
          type="button"
          aria-label="Next year"
          onClick={() => stepYear(1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <input
        className="year-slider block h-6 w-full min-w-0 flex-1 basis-0"
        type="range"
        min={yearMin}
        max={yearMax}
        value={year}
        aria-label="Year"
        aria-valuetext={String(year)}
        onChange={(event) => setYear(Number(event.target.value))}
      />
      <p className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
        {aliveCount} alive
      </p>
    </div>
  )
}
