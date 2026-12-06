import { X } from 'lucide-react'
import { useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { formatLifespan, formatYearSpan, initials, namesMatch } from '../../lib/format.ts'
import { getCategoryIcon } from '../../lib/icons.tsx'
import { traitById } from '../../lib/traits.ts'
import { locationAtYear } from '../../lib/timeline.ts'
import type { HistoricalFigure, InfluenceLink } from '../../types.ts'
import { RelatedPeople } from '../RelatedPeople.tsx'
import { PlaceSearch } from '../manage/PlaceSearch.tsx'

function InfluenceNames({ title, links }: { title: string; links?: InfluenceLink[] }) {
  const { figures, selectFigure } = useFigures()
  if (!links?.length) return null
  return (
    <section className="mt-5">
      <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-stone-700">
        {links.map((link, index) => {
          const match =
            (link.wikidataId ? figures.find((item) => item.wikidataId === link.wikidataId) : undefined) ??
            figures.find((item) => namesMatch(item.name, link.name))
          return (
            <span key={link.wikidataId ?? link.name}>
              {index > 0 ? ', ' : null}
              {match ? (
                <button
                  type="button"
                  onClick={() => selectFigure(match.id)}
                  className="text-teal-800 underline decoration-teal-800/40 underline-offset-2 hover:text-teal-950"
                >
                  {link.name}
                </button>
              ) : (
                link.name
              )}
            </span>
          )
        })}
      </p>
    </section>
  )
}

export function FigureDrawer({ figure }: { figure: HistoricalFigure }) {
  const { categories, year, selectedWorkId, toggleWork, selectWork, selectFigure, updateFigure } = useFigures()
  const [imageFailed, setImageFailed] = useState(false)
  const category = categories.find((item) => item.id === figure.categoryId)
  const Icon = getCategoryIcon(category?.icon ?? 'BookOpen')
  const color = category?.color ?? '#44403c'
  const here = locationAtYear(figure, year)

  function setWorkPlace(workId: string, placeName: string, lat: number, lng: number) {
    updateFigure({
      ...figure,
      works: figure.works.map((work) =>
        work.id === workId ? { ...work, inspiredLocationName: placeName, lat, lng } : work,
      ),
    })
    selectWork(figure.id, workId)
  }

  return (
    <aside className="fixed inset-x-0 bottom-0 z-30 flex h-[65vh] w-full flex-col rounded-t-2xl border border-stone-200 bg-[#fbfaf6] shadow-2xl md:static md:h-full md:w-[30vw] md:min-w-[320px] md:rounded-none md:border-y-0 md:border-r-0 md:shadow-[-12px_0_30px_rgba(28,25,23,0.06)]">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-stone-200 px-4 py-3">
        <span />
        <span className="h-1.5 w-10 rounded-full bg-stone-300 md:hidden" />
        <button
          type="button"
          aria-label="Close details"
          onClick={() => selectFigure(null)}
          className="grid h-9 w-9 place-items-center justify-self-end rounded-full text-stone-500 hover:bg-stone-100"
        >
          <X size={18} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="flex gap-4">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl" style={{ background: color }}>
            <span className="grid h-full place-items-center font-serif text-3xl text-[#fffaf3]">
              {initials(figure.name)}
            </span>
            {figure.imageUrl && !imageFailed && (
              <img
                src={figure.imageUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setImageFailed(true)}
              />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-2xl leading-tight text-stone-900">{figure.name}</h2>
            <p className="mt-1 text-sm text-stone-500">{formatLifespan(figure.birthYear, figure.deathYear)}</p>
            {category && (
              <p
                className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium text-white"
                style={{ background: color }}
              >
                <Icon size={12} />
                {category.name}
              </p>
            )}
            {(figure.traitIds?.length ?? 0) > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {figure.traitIds?.map((id) => {
                  const trait = traitById(id)
                  if (!trait) return null
                  return (
                    <span key={id} className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                      {trait.name}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <section className="mt-5">
          <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Lived</h3>
          {figure.locations.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500">No residences recorded.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {figure.locations.map((location, index) => {
                const active = here === location
                return (
                  <li key={`${location.placeName}-${index}`} className="flex items-baseline justify-between gap-3">
                    <span className={active ? 'font-medium text-teal-800' : 'text-stone-800'}>
                      {location.placeName}
                    </span>
                    <span className="shrink-0 text-stone-400 tabular-nums">
                      {formatYearSpan(location.startYear, location.endYear)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          {!here && (
            <p className="mt-2 text-sm text-stone-500">No residence on record for {year}.</p>
          )}
        </section>

        {figure.bio && (
          <section className="mt-5">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Biography</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-700">{figure.bio}</p>
          </section>
        )}

        <InfluenceNames title="Inspired by" links={figure.influencedBy} />
        <InfluenceNames title="Inspired" links={figure.influenced} />

        <section className="mt-5">
          <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Notable works</h3>
          {figure.works.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500">No works recorded.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {figure.works.map((work) => {
                const selected = selectedWorkId === work.id
                const placed = work.lat != null && work.lng != null
                return (
                  <li key={work.id}>
                    <button
                      type="button"
                      onClick={() => toggleWork(figure.id, work.id)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                        selected ? 'border-teal-700 bg-teal-50' : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-stone-900">{work.title}</span>
                        {work.year != null && <span className="text-xs text-stone-400 tabular-nums">{work.year}</span>}
                      </span>
                      {work.inspiredLocationName && (
                        <span className="mt-1 block text-xs text-stone-500">{work.inspiredLocationName}</span>
                      )}
                      {work.summary && <span className="mt-1 block text-xs leading-relaxed text-stone-500">{work.summary}</span>}
                    </button>
                    <RelatedPeople people={work.relatedPeople} fallbackCategoryId={figure.categoryId} />
                    {selected && !placed && (
                      <div className="mt-2 px-1">
                        <p className="mb-1 text-xs text-stone-500">This work has no setting yet.</p>
                        <PlaceSearch
                          compact
                          placeholder="Search for the setting"
                          onPick={(hit) => setWorkPlace(work.id, hit.placeName, hit.lat, hit.lng)}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </aside>
  )
}
