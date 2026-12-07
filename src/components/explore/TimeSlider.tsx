import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFigures } from '../../context/FiguresContext.tsx'
import type { YearSpan } from '../../lib/timeline.ts'

const THUMB = 16

export function TimeSlider({ aliveCount, presence }: { aliveCount: number; presence: YearSpan[] }) {
  const { year, yearMin, yearMax, setYear, stepYear } = useFigures()
  const span = Math.max(yearMax - yearMin, 1)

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
      <div className="relative h-6 min-w-0 flex-1 basis-0">
        <div className="pointer-events-none absolute top-1/2 right-2 left-2 h-1 -translate-y-1/2 rounded-full bg-stone-300" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {presence.map((mark) => {
            const start = (Math.min(Math.max(mark.start, yearMin), yearMax) - yearMin) / span
            const end = (Math.min(Math.max(mark.end, yearMin), yearMax) - yearMin) / span
            const names = mark.names.length > 3 ? `${mark.names.slice(0, 3).join(', ')} and ${mark.names.length - 3} more` : mark.names.join(', ')
            const years = mark.start === mark.end ? String(mark.start) : `${mark.start}–${mark.end}`
            return (
              <span
                key={`${mark.start}-${mark.end}-${names}`}
                title={`${names}, ${years}`}
                className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-teal-700"
                style={{
                  left: `calc(${start * 100}% - ${start * THUMB}px)`,
                  width: `calc(${(end - start) * 100}% - ${(end - start) * THUMB}px + ${THUMB}px)`,
                }}
              />
            )
          })}
        </div>
        <input
          className="year-slider relative z-10 block w-full"
          type="range"
          min={yearMin}
          max={yearMax}
          value={year}
          aria-label="Year"
          aria-valuetext={presence.length > 0 ? `${year}. Matching people are marked on the slider.` : String(year)}
          onChange={(event) => setYear(Number(event.target.value))}
        />
      </div>
      <p className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
        {aliveCount} alive
      </p>
    </div>
  )
}
