import { traitById, traitsForCategory } from '../../lib/traits.ts'

export function TraitPicker({
  categoryId,
  traitIds,
  onChange,
}: {
  categoryId: string
  traitIds: string[] | undefined
  onChange: (traitIds: string[]) => void
}) {
  const selected = traitIds ?? []
  const offered = traitsForCategory(categoryId)
  const extras = selected
    .filter((id) => !offered.some((trait) => trait.id === id))
    .map((id) => traitById(id))
    .filter((trait) => trait != null)
  const options = [...offered, ...extras]
  if (options.length === 0) return null

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  return (
    <div>
      <p className="text-xs font-medium text-stone-500">Traits</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {options.map((trait) => {
          const active = selected.includes(trait.id)
          return (
            <button
              key={trait.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(trait.id)}
              className={`rounded-full border px-3 py-1 text-sm ${
                active ? 'border-teal-800 bg-teal-800 text-[#fffaf3]' : 'border-stone-200 text-stone-600'
              }`}
            >
              {trait.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
