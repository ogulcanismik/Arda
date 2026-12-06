import { useState } from 'react'
import { useFigures } from '../context/FiguresContext.tsx'
import { suggestCategoryId } from '../lib/categories.ts'
import { draftToFigure } from '../lib/draft.ts'
import { fetchFigureDraft } from '../lib/fetchFigure.ts'
import type { RelatedPerson } from '../types.ts'

export function RelatedPeople({
  people,
  fallbackCategoryId,
}: {
  people?: RelatedPerson[]
  fallbackCategoryId: string
}) {
  const { categories, findByName, addFigure, viewOnMap, requestReview, draftOpen } = useFigures()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  if (!people?.length) return null

  async function openPerson(person: RelatedPerson) {
    const existing = findByName(person.name)
    if (existing) {
      viewOnMap(existing.id)
      return
    }
    setPending(person.name)
    setError(null)
    try {
      const result = await fetchFigureDraft(person.name, fallbackCategoryId)
      const already = findByName(result.draft.name)
      if (already) {
        viewOnMap(already.id)
        return
      }
      result.draft.categoryId = suggestCategoryId(result.occupations, categories, fallbackCategoryId)
      const saved = draftToFigure(result.draft)
      if (!saved.ok) {
        if (draftOpen) {
          setError(`Save the person you are reviewing before adding ${person.name}.`)
          return
        }
        requestReview(result.draft, saved.error)
        return
      }
      addFigure(saved.figure)
      viewOnMap(saved.figure.id, saved.figure)
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not open that person.')
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="mt-2 text-xs leading-relaxed text-stone-500">
      <span>Mentioned </span>
      {people.map((person, index) => {
        const known = findByName(person.name)
        return (
          <span key={person.wikidataId ?? person.name}>
            {index > 0 ? ', ' : null}
            <button
              type="button"
              disabled={pending !== null}
              title={known ? `Show ${person.name}` : `Add ${person.name} and show them on the map`}
              onClick={() => void openPerson(person)}
              className="text-teal-800 underline decoration-teal-800/40 underline-offset-2 hover:text-teal-950 disabled:opacity-60"
            >
              {pending === person.name ? `Adding ${person.name}…` : person.name}
            </button>
          </span>
        )
      })}
      {error && <p className="mt-1 text-rose-700">{error}</p>}
    </div>
  )
}
