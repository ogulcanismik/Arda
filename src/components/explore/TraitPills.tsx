import { traitsInLibrary } from '../../lib/traits.ts'
import { useFigures } from '../../context/FiguresContext.tsx'

export function TraitPills() {
  const { figures, enabledCategoryIds, traitFilter, setTraitFilter } = useFigures()
  const traits = traitsInLibrary(enabledCategoryIds, figures)
  if (traits.length === 0) return null

  const options = [{ id: 'all', name: 'All traits' }, ...traits.map((trait) => ({ id: trait.id, name: trait.name }))]

  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-xs font-medium tracking-wide text-stone-400 uppercase">Traits</span>
      <div className="flex min-w-0 gap-1.5 overflow-x-auto" role="toolbar" aria-label="Traits">
        {options.map((option) => {
          const active = traitFilter === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTraitFilter(option.id)}
              className={`shrink-0 rounded-full border px-3 py-1 text-sm transition ${
                active
                  ? 'border-teal-800 bg-teal-800 text-[#fffaf3]'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
              }`}
            >
              {option.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
