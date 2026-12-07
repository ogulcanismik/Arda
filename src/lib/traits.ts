export interface TraitQid {
  id: string
  /** Case-insensitive check against the English Wikidata label. A mismatch is ignored. */
  label: string
}

export interface TraitDefinition {
  id: string
  name: string
  categoryIds: string[]
  /** movement: art movement, political ideology, or genre. role: occupation or position held. */
  via: 'movement' | 'role'
  qids: TraitQid[]
}

export interface TraitStatement {
  direct: string
  parents: string[]
}

const painters = ['painter']
const authors = ['author']
const philosophers = ['philosopher']
const composers = ['composer']
const leaders = ['leader']
const musicians = ['musician', 'performer']

export const TRAITS: TraitDefinition[] = [
  { id: 'renaissance', name: 'Renaissance', categoryIds: [...painters, ...authors, ...composers], via: 'movement', qids: [
    { id: 'Q4692', label: 'Renaissance' },
    { id: 'Q1404472', label: 'Italian Renaissance' },
  ]},
  { id: 'mannerism', name: 'Mannerism', categoryIds: painters, via: 'movement', qids: [{ id: 'Q131808', label: 'Mannerism' }] },
  { id: 'baroque', name: 'Baroque', categoryIds: [...painters, ...composers, ...authors], via: 'movement', qids: [{ id: 'Q37853', label: 'Baroque' }] },
  { id: 'rococo', name: 'Rococo', categoryIds: painters, via: 'movement', qids: [{ id: 'Q122960', label: 'Rococo' }] },
  { id: 'neoclassicism', name: 'Neoclassicism', categoryIds: [...painters, ...composers], via: 'movement', qids: [{ id: 'Q14378', label: 'Neoclassicism' }] },
  { id: 'romanticism', name: 'Romanticism', categoryIds: [...painters, ...authors, ...composers, ...philosophers], via: 'movement', qids: [{ id: 'Q37068', label: 'Romanticism' }] },
  { id: 'realism', name: 'Realism', categoryIds: [...painters, ...authors], via: 'movement', qids: [
    { id: 'Q10857409', label: 'realism' },
    { id: 'Q667661', label: 'literary realism' },
  ]},
  { id: 'impressionism', name: 'Impressionism', categoryIds: [...painters, ...composers], via: 'movement', qids: [{ id: 'Q40415', label: 'Impressionism' }] },
  { id: 'post-impressionism', name: 'Post-Impressionism', categoryIds: painters, via: 'movement', qids: [{ id: 'Q166713', label: 'Post-Impressionism' }] },
  { id: 'symbolism', name: 'Symbolism', categoryIds: [...painters, ...authors], via: 'movement', qids: [{ id: 'Q164800', label: 'Symbolism' }] },
  { id: 'art-nouveau', name: 'Art Nouveau', categoryIds: painters, via: 'movement', qids: [{ id: 'Q34636', label: 'Art Nouveau' }] },
  { id: 'fauvism', name: 'Fauvism', categoryIds: painters, via: 'movement', qids: [{ id: 'Q166593', label: 'Fauvism' }] },
  { id: 'expressionism', name: 'Expressionism', categoryIds: [...painters, ...authors], via: 'movement', qids: [{ id: 'Q80113', label: 'Expressionism' }] },
  { id: 'cubism', name: 'Cubism', categoryIds: painters, via: 'movement', qids: [{ id: 'Q42934', label: 'Cubism' }] },
  { id: 'futurism', name: 'Futurism', categoryIds: [...painters, ...authors], via: 'movement', qids: [{ id: 'Q131221', label: 'Futurism' }] },
  { id: 'dada', name: 'Dada', categoryIds: [...painters, ...authors], via: 'movement', qids: [{ id: 'Q6034', label: 'Dada' }] },
  { id: 'surrealism', name: 'Surrealism', categoryIds: [...painters, ...authors], via: 'movement', qids: [{ id: 'Q39427', label: 'Surrealism' }] },
  { id: 'abstract-expressionism', name: 'Abstract expressionism', categoryIds: painters, via: 'movement', qids: [{ id: 'Q177725', label: 'abstract expressionism' }] },
  { id: 'pop-art', name: 'Pop art', categoryIds: painters, via: 'movement', qids: [{ id: 'Q134147', label: 'pop art' }] },
  { id: 'minimalism', name: 'Minimalism', categoryIds: [...painters, ...composers], via: 'movement', qids: [{ id: 'Q6865348', label: 'minimalism' }] },
  { id: 'art-deco', name: 'Art Deco', categoryIds: painters, via: 'movement', qids: [{ id: 'Q173782', label: 'Art Deco' }] },
  { id: 'contemporary-art', name: 'Contemporary art', categoryIds: painters, via: 'movement', qids: [{ id: 'Q186030', label: 'contemporary art' }] },
  { id: 'conceptual-art', name: 'Conceptual art', categoryIds: painters, via: 'movement', qids: [{ id: 'Q203209', label: 'conceptual art' }] },
  { id: 'pre-raphaelite', name: 'Pre-Raphaelite', categoryIds: painters, via: 'movement', qids: [{ id: 'Q184814', label: 'Pre-Raphaelite' }] },
  { id: 'modernism', name: 'Modernism', categoryIds: [...authors, ...painters, ...composers], via: 'movement', qids: [{ id: 'Q878985', label: 'modernism' }] },
  { id: 'postmodernism', name: 'Postmodernism', categoryIds: [...authors, ...philosophers, ...painters], via: 'movement', qids: [{ id: 'Q47783', label: 'postmodernism' }] },
  { id: 'magical-realism', name: 'Magical realism', categoryIds: authors, via: 'movement', qids: [{ id: 'Q147516', label: 'magic realism' }] },
  { id: 'beat-generation', name: 'Beat Generation', categoryIds: authors, via: 'movement', qids: [{ id: 'Q213457', label: 'Beat Generation' }] },
  { id: 'harlem-renaissance', name: 'Harlem Renaissance', categoryIds: [...authors, ...painters], via: 'movement', qids: [{ id: 'Q829895', label: 'Harlem Renaissance' }] },
  { id: 'naturalism', name: 'Naturalism', categoryIds: authors, via: 'movement', qids: [{ id: 'Q55996', label: 'naturalism' }] },
  { id: 'transcendentalism', name: 'Transcendentalism', categoryIds: [...authors, ...philosophers], via: 'movement', qids: [{ id: 'Q331563', label: 'transcendentalism' }] },
  { id: 'feminism', name: 'Feminism', categoryIds: [...authors, ...philosophers, ...painters, 'scholar', ...leaders, 'performer'], via: 'movement', qids: [
    { id: 'Q7252', label: 'feminism' },
    { id: 'Q3517986', label: 'first-wave feminism' },
    { id: 'Q1977453', label: 'second-wave feminism' },
    { id: 'Q2914319', label: 'third-wave feminism' },
  ]},
  { id: 'existentialism', name: 'Existentialism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q38066', label: 'existentialism' }] },
  { id: 'phenomenology', name: 'Phenomenology', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q179235', label: 'phenomenology' }] },
  { id: 'stoicism', name: 'Stoicism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q48235', label: 'Stoicism' }] },
  { id: 'empiricism', name: 'Empiricism', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [{ id: 'Q83368', label: 'empiricism' }] },
  { id: 'rationalism', name: 'Rationalism', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [{ id: 'Q483024', label: 'rationalism' }] },
  { id: 'idealism', name: 'Idealism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q33442', label: 'idealism' }] },
  { id: 'materialism', name: 'Materialism', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [
    { id: 'Q7081', label: 'materialism' },
    { id: 'Q181207', label: 'dialectical materialism' },
    { id: 'Q190004', label: 'historical materialism' },
  ]},
  { id: 'marxism', name: 'Marxism', categoryIds: [...philosophers, ...leaders, ...authors, 'scholar'], via: 'movement', qids: [{ id: 'Q7264', label: 'Marxism' }] },
  { id: 'analytic-philosophy', name: 'Analytic philosophy', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q183216', label: 'analytic philosophy' }] },
  { id: 'positivism', name: 'Positivism', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [
    { id: 'Q131015', label: 'positivism' },
    { id: 'Q193627', label: 'logical positivism' },
  ]},
  { id: 'utilitarianism', name: 'Utilitarianism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q160590', label: 'utilitarianism' }] },
  { id: 'pragmatism', name: 'Pragmatism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q126692', label: 'pragmatism' }] },
  { id: 'nihilism', name: 'Nihilism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q80968', label: 'nihilism' }] },
  { id: 'platonism', name: 'Platonism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q193589', label: 'Platonism' }] },
  { id: 'aristotelianism', name: 'Aristotelianism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q263307', label: 'aristotelianism' }] },
  { id: 'confucianism', name: 'Confucianism', categoryIds: [...philosophers, 'scholar'], via: 'movement', qids: [{ id: 'Q9581', label: 'Confucianism' }] },
  { id: 'scholasticism', name: 'Scholasticism', categoryIds: [...philosophers, 'scholar'], via: 'movement', qids: [{ id: 'Q41679', label: 'scholasticism' }] },
  { id: 'epicureanism', name: 'Epicureanism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q179541', label: 'Epicureanism' }] },
  { id: 'kantianism', name: 'Kantianism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q1724007', label: 'Kantianism' }] },
  { id: 'hegelianism', name: 'Hegelianism', categoryIds: philosophers, via: 'movement', qids: [{ id: 'Q906313', label: 'Hegelianism' }] },
  { id: 'absurdism', name: 'Absurdism', categoryIds: [...philosophers, ...authors, ...composers], via: 'movement', qids: [
    { id: 'Q333625', label: 'absurdism' },
    { id: 'Q10505360', label: 'absurdism' },
  ]},
  { id: 'critical-theory', name: 'Frankfurt School', categoryIds: [...philosophers, 'scholar'], via: 'movement', qids: [{ id: 'Q151843', label: 'Frankfurt School' }] },
  { id: 'enlightenment', name: 'Enlightenment', categoryIds: [...philosophers, ...authors, ...composers, 'scientist', ...leaders], via: 'movement', qids: [{ id: 'Q12539', label: 'Enlightenment' }] },
  { id: 'structuralism', name: 'Structuralism', categoryIds: [...philosophers, 'scholar'], via: 'movement', qids: [{ id: 'Q2236965', label: 'structuralism' }] },
  { id: 'psychoanalysis', name: 'Psychoanalysis', categoryIds: [...philosophers, ...painters, ...authors, 'scientist', 'scholar'], via: 'movement', qids: [{ id: 'Q41630', label: 'psychoanalysis' }] },
  { id: 'dictator', name: 'Dictator', categoryIds: leaders, via: 'role', qids: [
    { id: 'Q183318', label: 'dictator' },
    { id: 'Q132656217', label: 'dictator' },
  ]},
  { id: 'fascism', name: 'Fascism', categoryIds: [...leaders, ...authors, ...composers], via: 'movement', qids: [
    { id: 'Q6223', label: 'fascism' },
    { id: 'Q7310', label: 'Nazism' },
  ]},
  { id: 'communism', name: 'Communism', categoryIds: [...leaders, ...philosophers, ...authors, ...painters, ...composers], via: 'movement', qids: [{ id: 'Q6186', label: 'communism' }] },
  { id: 'socialism', name: 'Socialism', categoryIds: [...leaders, ...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q7272', label: 'socialism' }] },
  { id: 'liberalism', name: 'Liberalism', categoryIds: [...leaders, ...philosophers], via: 'movement', qids: [{ id: 'Q6216', label: 'liberalism' }] },
  { id: 'conservatism', name: 'Conservatism', categoryIds: leaders, via: 'movement', qids: [{ id: 'Q7169', label: 'conservatism' }] },
  { id: 'anarchism', name: 'Anarchism', categoryIds: [...leaders, ...philosophers, ...authors], via: 'movement', qids: [{ id: 'Q6199', label: 'anarchism' }] },
  { id: 'nationalism', name: 'Nationalism', categoryIds: leaders, via: 'movement', qids: [{ id: 'Q6235', label: 'nationalism' }] },
  { id: 'classical-period', name: 'Classical period', categoryIds: composers, via: 'movement', qids: [{ id: 'Q17723', label: 'Classical period' }] },
  { id: 'serialism', name: 'Serialism', categoryIds: composers, via: 'movement', qids: [{ id: 'Q507246', label: 'serialism' }] },
  { id: 'jazz', name: 'Jazz', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q8341', label: 'jazz' }] },
  { id: 'blues', name: 'Blues', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q9759', label: 'blues' }] },
  { id: 'rock', name: 'Rock', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q11399', label: 'rock music' }] },
  { id: 'hip-hop', name: 'Hip hop', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q11401', label: 'hip-hop' }] },
  { id: 'opera', name: 'Opera', categoryIds: [...composers, 'performer'], via: 'movement', qids: [{ id: 'Q1344', label: 'opera' }] },
  { id: 'folk', name: 'Folk', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q43343', label: 'folk music' }] },
  { id: 'electronic', name: 'Electronic', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q9778', label: 'electronic music' }] },
  { id: 'pop', name: 'Pop', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q37073', label: 'pop music' }] },
  { id: 'punk', name: 'Punk', categoryIds: [...musicians, ...composers], via: 'movement', qids: [{ id: 'Q7260376', label: 'punk' }] },
  { id: 'french-new-wave', name: 'French New Wave', categoryIds: ['performer'], via: 'movement', qids: [{ id: 'Q193541', label: 'French New Wave' }] },
  { id: 'neorealism', name: 'Neorealism', categoryIds: ['performer'], via: 'movement', qids: [{ id: 'Q167776', label: 'Italian neorealism' }] },
  { id: 'classical-antiquity', name: 'Classical antiquity', categoryIds: [...authors, ...philosophers, ...painters, 'scientist'], via: 'movement', qids: [] },
  { id: 'elizabethan', name: 'Elizabethan', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'gothic', name: 'Gothic', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'science-fiction', name: 'Science fiction', categoryIds: [...authors, ...painters], via: 'movement', qids: [{ id: 'Q24925', label: 'science fiction' }] },
  { id: 'fantasy', name: 'Fantasy', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'dystopia', name: 'Dystopia', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'detective-fiction', name: 'Detective fiction', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'childrens-literature', name: "Children's literature", categoryIds: authors, via: 'movement', qids: [] },
  { id: 'postcolonial', name: 'Postcolonial', categoryIds: [...authors, ...philosophers], via: 'movement', qids: [] },
  { id: 'negritude', name: 'Négritude', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'persian-classical', name: 'Classical Persian', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'tang-poetry', name: 'Tang poetry', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'holocaust-literature', name: 'Holocaust literature', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'pointillism', name: 'Pointillism', categoryIds: painters, via: 'movement', qids: [] },
  { id: 'pacifism', name: 'Pacifism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [] },
  { id: 'skepticism', name: 'Skepticism', categoryIds: [...philosophers, ...authors], via: 'movement', qids: [] },
  { id: 'physics', name: 'Physics', categoryIds: ['scientist', ...philosophers], via: 'movement', qids: [{ id: 'Q413', label: 'physics' }] },
  { id: 'chemistry', name: 'Chemistry', categoryIds: ['scientist'], via: 'movement', qids: [{ id: 'Q2329', label: 'chemistry' }] },
  { id: 'mathematics', name: 'Mathematics', categoryIds: ['scientist', ...philosophers], via: 'movement', qids: [{ id: 'Q395', label: 'mathematics' }] },
  { id: 'astronomy', name: 'Astronomy', categoryIds: ['scientist', ...philosophers], via: 'movement', qids: [{ id: 'Q333', label: 'astronomy' }] },
  { id: 'biology', name: 'Biology', categoryIds: ['scientist'], via: 'movement', qids: [{ id: 'Q420', label: 'biology' }] },
  { id: 'medicine', name: 'Medicine', categoryIds: ['scientist', ...philosophers], via: 'movement', qids: [{ id: 'Q11190', label: 'medicine' }] },
  { id: 'computer-science', name: 'Computer science', categoryIds: ['scientist', ...philosophers], via: 'movement', qids: [{ id: 'Q21198', label: 'computer science' }] },
  { id: 'geology', name: 'Geology', categoryIds: ['scientist'], via: 'movement', qids: [] },
  { id: 'reggae', name: 'Reggae', categoryIds: [...musicians, ...composers], via: 'movement', qids: [] },
  { id: 'soul', name: 'Soul', categoryIds: [...musicians, ...composers], via: 'movement', qids: [] },
  { id: 'country', name: 'Country', categoryIds: [...musicians, ...composers], via: 'movement', qids: [] },
  { id: 'medieval', name: 'Medieval', categoryIds: [...authors, ...painters, ...composers, ...philosophers], via: 'movement', qids: [] },
  { id: 'classicism', name: 'Classicism', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'victorian', name: 'Victorian', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'aestheticism', name: 'Aestheticism', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'heian', name: 'Heian', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'chinese-classical', name: 'Classical Chinese', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'song-poetry', name: 'Song poetry', categoryIds: [...authors, ...painters], via: 'movement', qids: [] },
  { id: 'haiku', name: 'Haiku', categoryIds: authors, via: 'movement', qids: [] },
  { id: 'indian-classical', name: 'Indian classical', categoryIds: [...composers, ...musicians], via: 'movement', qids: [] },
  { id: 'vitalism', name: 'Vitalism', categoryIds: philosophers, via: 'movement', qids: [] },
  { id: 'reformation', name: 'Reformation', categoryIds: philosophers, via: 'movement', qids: [] },
  { id: 'islamic-philosophy', name: 'Islamic philosophy', categoryIds: philosophers, via: 'movement', qids: [] },
  { id: 'psychology', name: 'Psychology', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [] },
  { id: 'anthropology', name: 'Anthropology', categoryIds: [...philosophers, 'scientist'], via: 'movement', qids: [] },
  { id: 'geography', name: 'Geography', categoryIds: ['scientist'], via: 'movement', qids: [] },
]

const byId = new Map(TRAITS.map((trait) => [trait.id, trait]))

const traitsByQid = new Map<string, string[]>()
for (const trait of TRAITS) {
  for (const item of trait.qids) {
    const list = traitsByQid.get(item.id) ?? []
    list.push(trait.id)
    traitsByQid.set(item.id, list)
  }
}

export function traitById(id: string): TraitDefinition | undefined {
  return byId.get(id)
}

export function traitAppliesToCategory(traitId: string, categoryId: string): boolean {
  const trait = byId.get(traitId)
  return trait != null && trait.categoryIds.includes(categoryId)
}

export function traitsForCategory(categoryId: string): TraitDefinition[] {
  if (categoryId === 'all') return TRAITS
  return TRAITS.filter((trait) => trait.categoryIds.includes(categoryId))
}

export function normalizeTraitIds(ids: string[] | undefined | null): string[] | undefined {
  if (!ids?.length) return undefined
  const known = new Set(ids.filter((id) => byId.has(id)))
  const ordered = TRAITS.map((trait) => trait.id).filter((id) => known.has(id))
  return ordered.length > 0 ? ordered : undefined
}

/** Direct catalog matches win. Otherwise a parent item can roll a narrower movement up. */
export function traitIdsFromStatements(statements: TraitStatement[]): string[] {
  const matched = new Set<string>()
  for (const statement of statements) {
    const direct = traitsByQid.get(statement.direct) ?? []
    if (direct.length > 0) {
      for (const id of direct) matched.add(id)
      continue
    }
    for (const parent of statement.parents) {
      for (const id of traitsByQid.get(parent) ?? []) matched.add(id)
    }
  }
  return TRAITS.map((trait) => trait.id).filter((id) => matched.has(id))
}

export function traitsInLibrary(
  categoryIds: readonly string[],
  figures: { categoryId: string; traitIds?: string[] }[],
): TraitDefinition[] {
  const allowed = new Set(categoryIds)
  const used = new Set<string>()
  for (const figure of figures) {
    if (!allowed.has(figure.categoryId)) continue
    for (const id of figure.traitIds ?? []) used.add(id)
  }
  return TRAITS.filter(
    (trait) => used.has(trait.id) && trait.categoryIds.some((id) => allowed.has(id)),
  )
}

export function roleQids(): string[] {
  return TRAITS.filter((trait) => trait.via === 'role').flatMap((trait) => trait.qids.map((item) => item.id))
}
