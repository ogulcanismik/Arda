import { Map, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { formatLifespan } from '../../lib/format.ts'
import { getCategoryIcon } from '../../lib/icons.tsx'
import type { HistoricalFigure } from '../../types.ts'

export function FigureList({ onEdit }: { onEdit: (figure: HistoricalFigure) => void }) {
  const { categories, figures, deleteFigure, viewOnMap } = useFigures()
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const known = new Set(categories.map((category) => category.id))
  const groups = [
    ...categories.map((category) => ({
      category,
      items: figures
        .filter((figure) => figure.categoryId === category.id)
        .sort((a, b) => a.birthYear - b.birthYear),
    })),
    {
      category: null,
      items: figures
        .filter((figure) => !known.has(figure.categoryId))
        .sort((a, b) => a.birthYear - b.birthYear),
    },
  ].filter((group) => group.items.length > 0)

  if (figures.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 px-4 py-10 text-center text-sm text-stone-500">
        The library is empty. Fetch a figure above, or reset to the seed list.
      </p>
    )
  }

  return (
    <div className="space-y-8">
      {groups.map((group) => {
        const Icon = group.category ? getCategoryIcon(group.category.icon) : null
        return (
          <section key={group.category?.id ?? 'uncategorized'}>
            <h2 className="flex items-center gap-2 font-serif text-2xl text-stone-900">
              {Icon && group.category && <Icon size={18} color={group.category.color} />}
              {group.category?.name ?? 'Uncategorized'}
              <span className="text-sm font-sans text-stone-400">{group.items.length}</span>
            </h2>
            <div className="mt-3 grid gap-3">
              {group.items.map((figure) => (
                <article key={figure.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-xl text-stone-900">{figure.name}</h3>
                      <p className="text-sm text-stone-500">{formatLifespan(figure.birthYear, figure.deathYear)}</p>
                    </div>
                    <p className="text-xs text-stone-400">
                      {figure.locations.length} places · {figure.works.length} works
                    </p>
                  </div>
                  {figure.bio && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-stone-600">{figure.bio}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => viewOnMap(figure.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-teal-800 px-3 py-1.5 text-sm text-[#fffaf3]"
                    >
                      <Map size={14} /> View on map
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(figure)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1.5 text-sm text-stone-700"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    {pendingDelete === figure.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            deleteFigure(figure.id)
                            setPendingDelete(null)
                          }}
                          className="rounded-full bg-rose-700 px-3 py-1.5 text-sm text-white"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(null)}
                          className="rounded-full px-3 py-1.5 text-sm text-stone-500"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(figure.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1.5 text-sm text-stone-700"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
