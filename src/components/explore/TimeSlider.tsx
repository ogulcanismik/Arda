import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'

export function TimeSlider({ aliveCount }: { aliveCount: number }) {
  const { year, yearMin, yearMax, playing, setPlaying, setYear, stepYear } = useFigures()

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => stepYear(1), 400)
    return () => window.clearInterval(id)
  }, [playing, stepYear])

  useEffect(() => {
    if (playing && year >= yearMax) setPlaying(false)
  }, [playing, year, yearMax, setPlaying])

  function nudge(delta: number) {
    setPlaying(false)
    stepYear(delta)
  }

  function togglePlay() {
    if (!playing && year >= yearMax) setYear(yearMin)
    setPlaying(!playing)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label="Previous year"
          onClick={() => nudge(-1)}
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
          onClick={() => nudge(1)}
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
        onPointerDown={() => setPlaying(false)}
        onChange={(event) => {
          setPlaying(false)
          setYear(Number(event.target.value))
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-pressed={playing}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-teal-800 px-3 text-sm font-medium text-[#fffaf3] hover:bg-teal-900"
      >
        {playing ? <Pause size={15} /> : <Play size={15} />}
        {playing ? 'Pause' : 'Play'}
      </button>
      <p className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
        {aliveCount} alive
      </p>
    </div>
  )
}
