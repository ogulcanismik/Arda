export function formatLifespan(birthYear: number, deathYear: number | null): string {
  return deathYear == null ? `${birthYear} – present` : `${birthYear} – ${deathYear}`
}

export function formatYearSpan(start?: number, end?: number): string {
  if (start != null && end != null) return start === end ? String(start) : `${start}–${end}`
  if (start != null) return `${start}–`
  if (end != null) return `–${end}`
  return ''
}

export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

export function namesMatch(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}
