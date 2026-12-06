import { Download, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFigures } from '../../context/FiguresContext.tsx'
import { draftToFigure, figureToDraft } from '../../lib/draft.ts'
import { downloadDataset, isDataset } from '../../lib/storage.ts'
import type { FigureDraft, HistoricalFigure } from '../../types.ts'
import { FigureForm } from './FigureForm.tsx'
import { FigureList } from './FigureList.tsx'
import { ReviewModal } from './ReviewModal.tsx'

export function ManageView() {
  const {
    categories,
    figures,
    findByName,
    addFigure,
    updateFigure,
    replaceDataset,
    resetSeed,
    reviewRequest,
    clearReviewRequest,
    setDraftOpen,
  } = useFigures()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [draft, setDraft] = useState<FigureDraft | null>(null)
  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [warning, setWarning] = useState<string | undefined>()

  useEffect(() => {
    setDraftOpen(draft !== null)
  }, [draft, setDraftOpen])

  useEffect(() => {
    if (!reviewRequest) return
    setDraft(reviewRequest.draft)
    setMode('create')
    setWarning(reviewRequest.warning)
    setMessage(null)
    clearReviewRequest()
  }, [reviewRequest, clearReviewRequest])

  function openDraft(next: FigureDraft, nextWarning?: string, nextMode: 'create' | 'edit' = 'create') {
    setDraft(next)
    setMode(nextMode)
    setWarning(nextWarning)
    setMessage(null)
  }

  function save(next: FigureDraft): string | null {
    const result = draftToFigure(next)
    if (!result.ok) return result.error
    if (mode === 'create') {
      const existing = findByName(result.figure.name)
      if (existing && existing.id !== result.figure.id) {
        setDraft(figureToDraft(existing))
        setMode('edit')
        setWarning(`${existing.name} is already in the library. You are now editing that entry.`)
        return null
      }
      addFigure(result.figure)
    } else {
      updateFigure(result.figure)
    }
    setDraft(null)
    setMessage(`${result.figure.name} saved in this browser.`)
    return null
  }

  function onImport(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result))
        if (!isDataset(parsed)) {
          setMessage('That file is not an Arda library.')
          return
        }
        if (!window.confirm('Replace the current library with this file?')) return
        replaceDataset(parsed)
        setDraft(null)
        setMessage('Library replaced.')
      } catch {
        setMessage('That file could not be read as JSON.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className={`h-full ${draft ? 'overflow-hidden' : 'overflow-y-auto'}`}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl text-stone-900">Library</h1>
            <p className="text-sm text-stone-500">
              {figures.length} {figures.length === 1 ? 'figure' : 'figures'} stored in this browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadDataset({ categories, figures })}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm"
            >
              <Download size={14} /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm"
            >
              <Upload size={14} /> Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) onImport(file)
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!window.confirm('Replace the library with the original seed figures?')) return
                resetSeed()
                setDraft(null)
                setMessage('Seed figures restored.')
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm"
            >
              <RotateCcw size={14} /> Reset to seed
            </button>
          </div>
        </header>

        {message && <p className="rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-900">{message}</p>}

        <FigureForm
          onDraft={(next, nextWarning) => openDraft(next, nextWarning, 'create')}
          onEditExisting={(figure: HistoricalFigure) =>
            openDraft(figureToDraft(figure), `${figure.name} is already in the library.`, 'edit')
          }
        />
        <FigureList onEdit={(figure) => openDraft(figureToDraft(figure), undefined, 'edit')} />
      </div>

      {draft && (
        <ReviewModal
          draft={draft}
          mode={mode}
          warning={warning}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSave={save}
        />
      )}
    </div>
  )
}
