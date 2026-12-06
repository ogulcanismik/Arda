import type { HistoricalFigure, InfluenceLink } from '../types.ts'

const CAP_IN = 6
const CAP_OUT = 12

function linkTo(figure: HistoricalFigure): InfluenceLink {
  return figure.wikidataId ? { name: figure.name, wikidataId: figure.wikidataId } : { name: figure.name }
}

/**
 * Adds inspiration edges from the knowledge list, keeps links already stored, and writes both directions.
 * A person is not linked to someone born after they died. Each person keeps at most six people who
 * inspired them and twelve they inspired. Links to people outside the library are left as written.
 */
export function applyKnowledgeInfluence(
  figures: HistoricalFigure[],
  knowledge: Record<string, string[]>,
): HistoricalFigure[] {
  const byName = new Map(figures.map((figure) => [figure.name.trim().toLocaleLowerCase(), figure]))

  type Edge = { sourceId: string; targetId: string; fromKnowledge: boolean }
  const edges: Edge[] = []
  const seen = new Set<string>()

  const add = (sourceName: string, targetName: string, fromKnowledge: boolean) => {
    const source = byName.get(sourceName.trim().toLocaleLowerCase())
    const target = byName.get(targetName.trim().toLocaleLowerCase())
    if (!source || !target || source.id === target.id) return
    if (target.deathYear != null && source.birthYear > target.deathYear) return
    const key = `${source.id}>${target.id}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ sourceId: source.id, targetId: target.id, fromKnowledge })
  }

  for (const figure of figures) {
    for (const link of figure.influencedBy ?? []) add(link.name, figure.name, false)
    for (const link of figure.influenced ?? []) add(figure.name, link.name, false)
  }
  for (const [target, sources] of Object.entries(knowledge)) {
    for (const source of sources) add(source, target, true)
  }

  const prefer = (list: Edge[]) => {
    const knowledgeEdges = list.filter((edge) => edge.fromKnowledge)
    const older = list.filter((edge) => !edge.fromKnowledge)
    return [...knowledgeEdges, ...older]
  }

  const byTarget = new Map<string, Edge[]>()
  for (const edge of edges) {
    const list = byTarget.get(edge.targetId) ?? []
    list.push(edge)
    byTarget.set(edge.targetId, list)
  }
  const afterIn: Edge[] = []
  for (const list of byTarget.values()) afterIn.push(...prefer(list).slice(0, CAP_IN))

  const bySource = new Map<string, Edge[]>()
  for (const edge of afterIn) {
    const list = bySource.get(edge.sourceId) ?? []
    list.push(edge)
    bySource.set(edge.sourceId, list)
  }
  const kept: Edge[] = []
  for (const list of bySource.values()) kept.push(...prefer(list).slice(0, CAP_OUT))

  const knowledgeRank = new Map<string, number>()
  for (const [target, sources] of Object.entries(knowledge)) {
    sources.forEach((source, index) => {
      knowledgeRank.set(`${target.trim().toLocaleLowerCase()}>${source.trim().toLocaleLowerCase()}`, index)
    })
  }

  const incoming = new Map<string, InfluenceLink[]>()
  const outgoing = new Map<string, InfluenceLink[]>()
  const byId = new Map(figures.map((figure) => [figure.id, figure]))
  for (const edge of kept) {
    const source = byId.get(edge.sourceId)
    const target = byId.get(edge.targetId)
    if (!source || !target) continue
    const inList = incoming.get(target.id) ?? []
    inList.push(linkTo(source))
    incoming.set(target.id, inList)
    const outList = outgoing.get(source.id) ?? []
    outList.push(linkTo(target))
    outgoing.set(source.id, outList)
  }

  const outside = (links: InfluenceLink[] | undefined) =>
    (links ?? []).filter((link) => !byName.has(link.name.trim().toLocaleLowerCase()))

  return figures.map((figure) => {
    const ranked = (incoming.get(figure.id) ?? []).sort((a, b) => {
      const rank = (name: string) =>
        knowledgeRank.get(`${figure.name.trim().toLocaleLowerCase()}>${name.trim().toLocaleLowerCase()}`) ?? 100
      return rank(a.name) - rank(b.name)
    })
    const influencedBy = [...ranked, ...outside(figure.influencedBy)].slice(0, CAP_IN)
    const influenced = [...(outgoing.get(figure.id) ?? []), ...outside(figure.influenced)].slice(0, CAP_OUT)
    const next = { ...figure }
    if (influencedBy.length > 0) next.influencedBy = influencedBy
    else delete next.influencedBy
    if (influenced.length > 0) next.influenced = influenced
    else delete next.influenced
    return next
  })
}
