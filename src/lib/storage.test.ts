import { describe, expect, it } from 'vitest'
import { cloneSeed, isDataset, loadDataset, saveDataset } from './storage.ts'

class MemoryStorage implements Storage {
  private map = new Map<string, string>()

  get length(): number {
    return this.map.size
  }

  clear(): void {
    this.map.clear()
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null
  }

  removeItem(key: string): void {
    this.map.delete(key)
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
}

describe('storage', () => {
  it('accepts the seed and rejects a broken figure', () => {
    const seed = cloneSeed()
    expect(isDataset(seed)).toBe(true)
    expect(seed.figures.length).toBeGreaterThanOrEqual(6)
    expect(isDataset({ categories: seed.categories, figures: [{ id: 'x' }] })).toBe(false)
  })

  it('loads the seed when storage is empty or corrupt, and round-trips a save', () => {
    const empty = new MemoryStorage()
    const loaded = loadDataset(empty)
    expect(loaded.figures.map((figure) => figure.name)).toContain('Vincent van Gogh')

    const corrupt = new MemoryStorage()
    corrupt.setItem('arda.figures.v1', '{not json')
    expect(loadDataset(corrupt).categories[0]?.id).toBe('author')

    const invalid = new MemoryStorage()
    invalid.setItem('arda.figures.v1', JSON.stringify({ categories: [], figures: [{ name: 'nope' }] }))
    expect(loadDataset(invalid).figures.length).toBe(loaded.figures.length)

    const saved = new MemoryStorage()
    const custom = cloneSeed()
    custom.figures = custom.figures.slice(0, 1)
    saveDataset(custom, saved)
    const merged = loadDataset(saved)
    expect(merged.figures.length).toBeGreaterThan(100)
    expect(merged.figures.some((figure) => figure.id === custom.figures[0]?.id)).toBe(true)
  })
})
