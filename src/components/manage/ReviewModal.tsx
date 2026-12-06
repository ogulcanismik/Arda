import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { getCategoryIcon } from '../../lib/icons.tsx'
import type { FigureDraft, FigureLocation, Work } from '../../types.ts'
import { RelatedPeople } from '../RelatedPeople.tsx'
import { PlaceSearch } from './PlaceSearch.tsx'
import { TraitPicker } from './TraitPicker.tsx'

const fieldClass =
  'h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none focus:border-teal-700'

export function ReviewModal({
  draft,
  mode,
  warning,
  onChange,
  onClose,
  onSave,
}: {
  draft: FigureDraft
  mode: 'create' | 'edit'
  warning?: string
  onChange: (draft: FigureDraft) => void
  onClose: () => void
  onSave: (draft: FigureDraft) => string | null
}) {
  const { categories } = useFigures()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function updateLocation(index: number, location: FigureLocation) {
    onChange({
      ...draft,
      locations: draft.locations.map((item, itemIndex) => (itemIndex === index ? location : item)),
    })
  }

  function updateWork(index: number, work: Work) {
    onChange({
      ...draft,
      works: draft.works.map((item, itemIndex) => (itemIndex === index ? work : item)),
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-stone-900/40 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="flex max-h-[min(90vh,860px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[#fbfaf6] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 py-4">
          <div>
            <h2 id="review-title" className="font-serif text-2xl text-stone-900">
              {mode === 'create' ? 'Review before saving' : 'Edit figure'}
            </h2>
            <p className="text-sm text-stone-500">Years, places, and works can all be corrected here.</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full text-stone-500 hover:bg-stone-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {warning && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{warning}</p>}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-stone-500 sm:col-span-2">
              Name
              <input
                className={`${fieldClass} mt-1`}
                value={draft.name}
                onChange={(event) => onChange({ ...draft, name: event.target.value })}
              />
            </label>
            <label className="block text-xs font-medium text-stone-500">
              Category
              <select
                className={`${fieldClass} mt-1`}
                value={draft.categoryId}
                onChange={(event) => onChange({ ...draft, categoryId: event.target.value })}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-stone-500">
              Portrait URL
              <input
                className={`${fieldClass} mt-1`}
                value={draft.imageUrl}
                onChange={(event) => onChange({ ...draft, imageUrl: event.target.value })}
              />
            </label>
            <label className="block text-xs font-medium text-stone-500">
              Birth year
              <input
                className={`${fieldClass} mt-1`}
                inputMode="numeric"
                value={draft.birthYear}
                onChange={(event) => onChange({ ...draft, birthYear: event.target.value })}
              />
            </label>
            <label className="block text-xs font-medium text-stone-500">
              Death year
              <input
                className={`${fieldClass} mt-1`}
                inputMode="numeric"
                placeholder="Empty if unknown"
                value={draft.deathYear}
                onChange={(event) => onChange({ ...draft, deathYear: event.target.value })}
              />
            </label>
            <label className="block text-xs font-medium text-stone-500 sm:col-span-2">
              Biography
              <textarea
                className="mt-1 min-h-24 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700"
                value={draft.bio}
                onChange={(event) => onChange({ ...draft, bio: event.target.value })}
              />
            </label>
          </div>

          <TraitPicker
            categoryId={draft.categoryId}
            traitIds={draft.traitIds}
            onChange={(traitIds) => onChange({ ...draft, traitIds })}
          />

          <section>
            <h3 className="font-serif text-lg text-stone-900">Places lived</h3>
            <div className="mt-2 space-y-3">
              {draft.locations.map((location, index) => (
                <div key={`${location.placeName}-${index}`} className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      className={fieldClass}
                      aria-label="Place name"
                      value={location.placeName}
                      onChange={(event) => updateLocation(index, { ...location, placeName: event.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        className={fieldClass}
                        aria-label="Start year"
                        placeholder="From"
                        inputMode="numeric"
                        value={location.startYear ?? ''}
                        onChange={(event) =>
                          updateLocation(index, {
                            ...location,
                            startYear: parseOptionalYear(event.target.value),
                          })
                        }
                      />
                      <input
                        className={fieldClass}
                        aria-label="End year"
                        placeholder="To"
                        inputMode="numeric"
                        value={location.endYear ?? ''}
                        onChange={(event) =>
                          updateLocation(index, {
                            ...location,
                            endYear: parseOptionalYear(event.target.value),
                          })
                        }
                      />
                    </div>
                    <input
                      className={fieldClass}
                      aria-label="Latitude"
                      type="number"
                      step="0.0001"
                      value={Number.isFinite(location.lat) ? location.lat : ''}
                      onChange={(event) =>
                        updateLocation(index, { ...location, lat: Number(event.target.value) })
                      }
                    />
                    <input
                      className={fieldClass}
                      aria-label="Longitude"
                      type="number"
                      step="0.0001"
                      value={Number.isFinite(location.lng) ? location.lng : ''}
                      onChange={(event) =>
                        updateLocation(index, { ...location, lng: Number(event.target.value) })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="mt-2 text-xs text-rose-700"
                    onClick={() =>
                      onChange({ ...draft, locations: draft.locations.filter((_, itemIndex) => itemIndex !== index) })
                    }
                  >
                    Remove place
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <PlaceSearch
                placeholder="Search for a city to add"
                onPick={(hit) =>
                  onChange({
                    ...draft,
                    locations: [...draft.locations, { placeName: hit.placeName, lat: hit.lat, lng: hit.lng }],
                  })
                }
              />
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-lg text-stone-900">Works</h3>
              <button
                type="button"
                className="text-sm text-teal-800"
                onClick={() =>
                  onChange({
                    ...draft,
                    works: [...draft.works, { id: crypto.randomUUID(), title: '' }],
                  })
                }
              >
                Add work
              </button>
            </div>
            <div className="mt-2 space-y-3">
              {draft.works.map((work, index) => (
                <div key={work.id} className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      className={fieldClass}
                      aria-label="Work title"
                      placeholder="Title"
                      value={work.title}
                      onChange={(event) => updateWork(index, { ...work, title: event.target.value })}
                    />
                    <input
                      className={fieldClass}
                      aria-label="Work year"
                      placeholder="Year"
                      inputMode="numeric"
                      value={work.year ?? ''}
                      onChange={(event) => updateWork(index, { ...work, year: parseOptionalYear(event.target.value) })}
                    />
                    <input
                      className={`${fieldClass} sm:col-span-2`}
                      aria-label="Setting"
                      placeholder="Setting or inspiration"
                      value={work.inspiredLocationName ?? ''}
                      onChange={(event) => updateWork(index, { ...work, inspiredLocationName: event.target.value })}
                    />
                    <input
                      className={fieldClass}
                      aria-label="Setting latitude"
                      type="number"
                      step="0.0001"
                      placeholder="Latitude"
                      value={work.lat ?? ''}
                      onChange={(event) =>
                        updateWork(index, {
                          ...work,
                          lat: event.target.value === '' ? undefined : Number(event.target.value),
                        })
                      }
                    />
                    <input
                      className={fieldClass}
                      aria-label="Setting longitude"
                      type="number"
                      step="0.0001"
                      placeholder="Longitude"
                      value={work.lng ?? ''}
                      onChange={(event) =>
                        updateWork(index, {
                          ...work,
                          lng: event.target.value === '' ? undefined : Number(event.target.value),
                        })
                      }
                    />
                    <textarea
                      className="min-h-16 rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-teal-700 sm:col-span-2"
                      placeholder="Short note"
                      value={work.summary ?? ''}
                      onChange={(event) => updateWork(index, { ...work, summary: event.target.value })}
                    />
                  </div>
                  <div className="mt-2">
                    <PlaceSearch
                      compact
                      placeholder="Search for this work’s setting"
                      onPick={(hit) =>
                        updateWork(index, {
                          ...work,
                          inspiredLocationName: hit.placeName,
                          lat: hit.lat,
                          lng: hit.lng,
                        })
                      }
                    />
                  </div>
                  <RelatedPeople people={work.relatedPeople} fallbackCategoryId={draft.categoryId} />
                  <button
                    type="button"
                    className="mt-2 text-xs text-rose-700"
                    onClick={() => onChange({ ...draft, works: draft.works.filter((item) => item.id !== work.id) })}
                  >
                    Remove work
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-5 py-3">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            {categories.find((category) => category.id === draft.categoryId) && (
              <CategoryHint categoryId={draft.categoryId} />
            )}
          </div>
          <div className="flex items-center gap-2">
            {error && <p className="max-w-xs text-sm text-rose-700">{error}</p>}
            <button type="button" onClick={onClose} className="rounded-full px-3 py-2 text-sm text-stone-600">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const message = onSave(draft)
                setError(message)
              }}
              className="rounded-full bg-teal-800 px-4 py-2 text-sm font-medium text-[#fffaf3]"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CategoryHint({ categoryId }: { categoryId: string }) {
  const { categories } = useFigures()
  const category = categories.find((item) => item.id === categoryId)
  if (!category) return null
  const Icon = getCategoryIcon(category.icon)
  return (
    <span className="inline-flex items-center gap-1">
      <Icon size={12} color={category.color} />
      {category.name}
    </span>
  )
}

function parseOptionalYear(value: string): number | undefined {
  if (value.trim() === '') return undefined
  if (!/^-?\d+$/.test(value.trim())) return undefined
  return Number(value.trim())
}
