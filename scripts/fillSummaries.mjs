/**
 * Fast pass: English Wikipedia lead and portrait only.
 * Leaves years, places, works, and influence links already on each person.
 * People who already have a biography are skipped.
 */
import { readFileSync, renameSync, writeFileSync } from 'node:fs'

const DATASET_PATH = 'src/data/seedData.json'
const USER_AGENT = 'Arda/1.0 (educational historical map)'

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function titleKey(title) {
  return title.replace(/_/g, ' ').trim().toLocaleLowerCase()
}

function shorten(text) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= 600) return clean
  const cut = clean.slice(0, 600)
  const sentence = cut.lastIndexOf('. ')
  return sentence > 240 ? cut.slice(0, sentence + 1) : `${cut.trimEnd()}…`
}

async function getJson(url, attempts = 6) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    })
    if (response.status !== 429 && response.status !== 502 && response.status !== 503) {
      if (!response.ok) throw new Error(`HTTP ${response.status} ${url}`)
      return response.json()
    }
    const retryAfter = Number(response.headers.get('retry-after'))
    const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 8000 * (attempt + 1)
    console.log(`  slow down ${response.status}, waiting ${Math.round(wait / 1000)}s`)
    await sleep(Math.min(wait, 90000))
  }
  throw new Error(`Gave up after ${attempts} tries`)
}

async function sitelinks(qids) {
  const url = new URL('https://www.wikidata.org/w/api.php')
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qids.join('|'))
  url.searchParams.set('props', 'sitelinks')
  url.searchParams.set('sitefilter', 'enwiki')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  const data = await getJson(url)
  const titles = new Map()
  for (const qid of qids) {
    const title = data.entities?.[qid]?.sitelinks?.enwiki?.title
    if (title) titles.set(qid, title)
  }
  return titles
}

async function leads(titles) {
  const url = new URL('https://en.wikipedia.org/w/api.php')
  url.searchParams.set('action', 'query')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  url.searchParams.set('redirects', '1')
  url.searchParams.set('prop', 'extracts|pageimages')
  url.searchParams.set('exintro', '1')
  url.searchParams.set('explaintext', '1')
  url.searchParams.set('piprop', 'thumbnail')
  url.searchParams.set('pithumbsize', '330')
  url.searchParams.set('titles', titles.join('|'))
  const data = await getJson(url)
  const byKey = new Map()
  for (const page of Object.values(data.query?.pages ?? {})) {
    if (!page.title || page.missing != null) continue
    const image = page.thumbnail?.source
    byKey.set(titleKey(page.title), {
      bio: typeof page.extract === 'string' ? shorten(page.extract) : '',
      imageUrl: typeof image === 'string' && image.startsWith('https://') ? image : undefined,
    })
  }
  for (const redirect of data.query?.redirects ?? []) {
    if (!redirect.from || !redirect.to) continue
    const lead = byKey.get(titleKey(redirect.to))
    if (lead) byKey.set(titleKey(redirect.from), lead)
  }
  for (const normalized of data.query?.normalized ?? []) {
    if (!normalized.from || !normalized.to) continue
    const lead = byKey.get(titleKey(normalized.to))
    if (lead) byKey.set(titleKey(normalized.from), lead)
  }
  return byKey
}

function chunks(items, size) {
  const groups = []
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size))
  return groups
}

function persist(dataset) {
  const payload = `${JSON.stringify(dataset, null, 2)}\n`
  const temp = `${DATASET_PATH}.tmp`
  writeFileSync(temp, payload)
  renameSync(temp, DATASET_PATH)
}

const dataset = JSON.parse(readFileSync(DATASET_PATH, 'utf8'))
const targets = dataset.figures.filter((figure) => !figure.bio?.trim() && /^Q[1-9]\d*$/.test(figure.wikidataId ?? ''))
console.log(`summaries for ${targets.length} of ${dataset.figures.length}`)

const titleByQid = new Map()
let linkBatches = 0
for (const group of chunks(targets.map((figure) => figure.wikidataId), 50)) {
  linkBatches += 1
  const found = await sitelinks(group)
  for (const [qid, title] of found) titleByQid.set(qid, title)
  console.log(`  sitelinks ${linkBatches} matched ${found.size}/${group.length}`)
  await sleep(300)
}

const uniqueTitles = [...new Set(titleByQid.values())]
const leadByTitle = new Map()
let leadBatches = 0
for (const group of chunks(uniqueTitles, 20)) {
  const safe = group.filter((title) => !title.includes('|'))
  const awkward = group.filter((title) => title.includes('|'))
  leadBatches += 1
  const found = await leads(safe)
  for (const title of safe) {
    const lead = found.get(titleKey(title))
    if (lead) leadByTitle.set(title, lead)
  }
  for (const title of awkward) {
    const single = await leads([title])
    const lead = single.get(titleKey(title))
    if (lead) leadByTitle.set(title, lead)
    await sleep(200)
  }
  console.log(`  leads ${leadBatches} ${leadByTitle.size}/${uniqueTitles.length}`)
  await sleep(400)
}

let filled = 0
let missing = 0
for (const figure of targets) {
  const title = titleByQid.get(figure.wikidataId)
  const lead = title ? leadByTitle.get(title) : undefined
  if (!lead?.bio) {
    missing += 1
    continue
  }
  figure.bio = lead.bio
  if (lead.imageUrl && !figure.imageUrl) figure.imageUrl = lead.imageUrl
  filled += 1
}
persist(dataset)
const empty = dataset.figures.filter((figure) => !figure.bio?.trim()).length
console.log(JSON.stringify({ filled, missing, empty, total: dataset.figures.length }))
