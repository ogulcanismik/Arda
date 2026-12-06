/**
 * Fills shell figures with the same Fetch & Add pipeline used in the app:
 * English Wikipedia summary, Wikidata places and works, then each work's own page.
 * Figures that already have a biography are left as they are. Progress is written
 * back into src/data/seedData.json after every person, so a stopped run can resume.
 */
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { draftToFigure } from '../src/lib/draft.ts'
import { fetchFigureDraft } from '../src/lib/fetchFigure.ts'
import type { FigureDraft, HistoricalFigure } from '../src/types.ts'

const DATASET_PATH = 'src/data/seedData.json'
const CONCURRENCY = 2

interface DatasetFile {
  categories: unknown[]
  figures: HistoricalFigure[]
}

function applyPipeline(figure: HistoricalFigure, draft: FigureDraft): HistoricalFigure {
  const merged: FigureDraft = {
    ...draft,
    id: figure.id,
    categoryId: figure.categoryId,
    wikidataId: figure.wikidataId,
    influencedBy: figure.influencedBy,
    influenced: figure.influenced,
    traitIds: draft.traitIds ?? figure.traitIds,
    birthYear: draft.birthYear.trim() || String(figure.birthYear),
    deathYear: draft.deathYear.trim() || (figure.deathYear == null ? '' : String(figure.deathYear)),
    bio: draft.bio.trim() || figure.bio,
    imageUrl: draft.imageUrl.trim() || figure.imageUrl || '',
    locations: draft.locations.length > 0 ? draft.locations : figure.locations,
    works: draft.works.length > 0 ? draft.works : figure.works,
  }
  const saved = draftToFigure(merged)
  if (!saved.ok) throw new Error(saved.error)
  return saved.figure
}

const dataset = JSON.parse(readFileSync(DATASET_PATH, 'utf8')) as DatasetFile
const limit = Number(process.env.FILL_LIMIT)
const targets = dataset.figures
  .filter((figure) => !figure.bio?.trim())
  .slice(0, Number.isFinite(limit) && limit > 0 ? limit : undefined)
console.log(`filling ${targets.length} of ${dataset.figures.length}`)

let cursor = 0
let filled = 0
let failed = 0

function persist() {
  const payload = `${JSON.stringify(dataset, null, 2)}\n`
  const temp = `${DATASET_PATH}.tmp`
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      writeFileSync(temp, payload)
      renameSync(temp, DATASET_PATH)
      return
    } catch (error) {
      if (attempt === 5) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400)
    }
  }
}

async function worker(workerId: number) {
  while (cursor < targets.length) {
    const index = cursor
    cursor += 1
    const figure = targets[index]
    if (!figure || figure.bio?.trim()) continue
    const started = Date.now()
    try {
      const result = await fetchFigureDraft(figure.name, figure.categoryId, undefined, {
        wikidataId: figure.wikidataId,
      })
      if (!result.draft.bio.trim() && result.draft.works.length === 0 && result.draft.locations.length === 0) {
        throw new Error(result.warning ?? 'Pipeline returned an empty person.')
      }
      const next = applyPipeline(figure, result.draft)
      const slot = dataset.figures.findIndex((item) => item.id === figure.id)
      if (slot >= 0) dataset.figures[slot] = next
      figure.bio = next.bio
      filled += 1
      persist()
      console.log(
        `[${filled + failed}/${targets.length}] ${next.name} bio ${next.bio.length} works ${next.works.length} places ${next.locations.length} ${Date.now() - started}ms`,
      )
    } catch (error) {
      failed += 1
      const message = error instanceof Error ? error.message : String(error)
      console.log(`[${filled + failed}/${targets.length}] FAIL ${figure.name}: ${message}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 1200))
    void workerId
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, (_, index) => worker(index)))
console.log(JSON.stringify({ filled, failed, remaining: dataset.figures.filter((figure) => !figure.bio?.trim()).length }))
