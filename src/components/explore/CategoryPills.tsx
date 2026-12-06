import { getCategoryIcon } from '../../lib/icons.tsx'
import { useFigures } from '../../context/FiguresContext.tsx'

export function CategoryPills() {
  const { categories, categoryFilter, setCategoryFilter } = useFigures()
  const options = [{ id: 'all', name: 'All', color: '#0f766e', icon: '' }, ...categories]

  return (
    <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Categories">
      {options.map((option) => {
        const active = categoryFilter === option.id
        const Icon = option.icon ? getCategoryIcon(option.icon) : null
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => setCategoryFilter(option.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
              active
                ? 'border-stone-800 bg-stone-800 text-[#fffaf3]'
                : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
            }`}
          >
            {Icon ? (
              <Icon size={14} color={active ? '#fffaf3' : option.color} />
            ) : (
              <span className="h-2 w-2 rounded-full" style={{ background: option.color }} />
            )}
            {option.name}
          </button>
        )
      })}
    </div>
  )
}
