import { Loader2, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { fetchFigureDraft } from '../../lib/fetchFigure.ts'
import { COLOR_SWATCHES, ICON_OPTIONS, getCategoryIcon } from '../../lib/icons.tsx'
import { searchWikipedia } from '../../lib/wikipedia.ts'
import type { FigureDraft, HistoricalFigure } from '../../types.ts'

export function FigureForm({
  onDraft,
  onEditExisting,
}: {
  onDraft: (draft: FigureDraft, warning?: string) => void
  onEditExisting: (figure: HistoricalFigure) => void
}) {
  const { categories, addCategory, findByName } = useFigures()
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[0])
  const [newIcon, setNewIcon] = useState(ICON_OPTIONS[0].name)
  const [name, setName] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!categories.some((category) => category.id === categoryId)) {
      setCategoryId(categories[0]?.id ?? '')
    }
  }, [categories, categoryId])

  useEffect(() => {
    const trimmed = name.trim()
    if (trimmed.length < 2) return
    const controller = new AbortController()
    const id = window.setTimeout(() => {
      searchWikipedia(trimmed, controller.signal)
        .then((titles) => {
          if (!controller.signal.aborted) setSuggestions(titles)
        })
        .catch(() => {
          if (!controller.signal.aborted) setSuggestions([])
        })
    }, 300)
    return () => {
      window.clearTimeout(id)
      controller.abort()
    }
  }, [name])

  function createCategory() {
    const label = newName.trim()
    if (!label) {
      setError('Give the new category a name.')
      return
    }
    const category = addCategory({ name: label, color: newColor, icon: newIcon })
    setCategoryId(category.id)
    setCreating(false)
    setNewName('')
    setError(null)
  }

  async function fetchAndAdd() {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a name.')
      return
    }
    if (!categoryId) {
      setError('Create a category first.')
      return
    }
    const existing = findByName(trimmed)
    if (existing) {
      onEditExisting(existing)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFigureDraft(trimmed, categoryId)
      const already = findByName(result.draft.name)
      if (already) {
        onEditExisting(already)
        setName('')
        setSuggestions([])
        return
      }
      onDraft(result.draft, result.warning)
      setName('')
      setSuggestions([])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not fetch that person.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="font-serif text-xl text-stone-900">Add a figure</h2>
      <p className="mt-1 text-sm text-stone-500">
        Pick a category, then fetch a biography, dates, and places from Wikipedia and Wikidata.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {categories.map((category) => {
          const Icon = getCategoryIcon(category.icon)
          const active = category.id === categoryId && !creating
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategoryId(category.id)
                setCreating(false)
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${
                active ? 'border-stone-800 bg-stone-800 text-[#fffaf3]' : 'border-stone-200 text-stone-600'
              }`}
            >
              <Icon size={14} color={active ? '#fffaf3' : category.color} />
              {category.name}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setCreating((value) => !value)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-3 py-1 text-sm text-stone-600"
        >
          <Plus size={14} /> New category
        </button>
      </div>

      {creating && (
        <div className="mt-3 rounded-xl bg-stone-50 p-3">
          <label className="block text-xs font-medium text-stone-500">
            Category name
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm"
            />
          </label>
          <p className="mt-3 text-xs font-medium text-stone-500">Color</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                onClick={() => setNewColor(color)}
                className={`h-7 w-7 rounded-full ${newColor === color ? 'ring-2 ring-stone-800 ring-offset-2' : ''}`}
                style={{ background: color }}
              />
            ))}
          </div>
          <p className="mt-3 text-xs font-medium text-stone-500">Icon</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {ICON_OPTIONS.map((option) => {
              const Icon = option.icon
              const active = newIcon === option.name
              return (
                <button
                  key={option.name}
                  type="button"
                  aria-label={option.name}
                  onClick={() => setNewIcon(option.name)}
                  className={`grid h-8 w-8 place-items-center rounded-lg ${active ? 'bg-stone-800 text-white' : 'bg-white text-stone-600'}`}
                >
                  <Icon size={16} />
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={createCategory}
            className="mt-3 rounded-full bg-teal-800 px-3 py-1.5 text-sm font-medium text-[#fffaf3]"
          >
            Save category
          </button>
        </div>
      )}

      <div className="relative mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (event.target.value.trim().length < 2) setSuggestions([])
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void fetchAndAdd()
              }
            }}
            placeholder="Name, for example Fyodor Dostoevsky"
            aria-label="Person name"
            className="h-11 w-full rounded-xl border border-stone-200 px-3 text-sm outline-none focus:border-teal-700"
          />
          {suggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
              {suggestions.map((title) => (
                <li key={title}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-stone-50"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setName(title)
                      setSuggestions([])
                    }}
                  >
                    {title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={() => void fetchAndAdd()}
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 text-sm font-medium text-[#fffaf3] hover:bg-teal-900 disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          Fetch & Add
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}
    </section>
  )
}
