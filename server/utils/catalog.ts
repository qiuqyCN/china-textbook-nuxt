import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createError } from 'h3'
import type { CatalogBook, CatalogData, PublicBook } from '../../shared/types/book'

let cache: { mtimeMs: number; data: CatalogData } | null = null

export async function getCatalog(): Promise<CatalogData> {
  const { dataDir } = useRuntimeConfig()
  const catalogPath = resolve(process.cwd(), dataDir, 'catalog.json')
  try {
    const fileStat = await stat(catalogPath)
    if (cache && cache.mtimeMs === fileStat.mtimeMs) return cache.data
    const data = JSON.parse(await readFile(catalogPath, 'utf8')) as CatalogData
    cache = { mtimeMs: fileStat.mtimeMs, data }
    return data
  } catch {
    throw createError({
      statusCode: 503,
      statusMessage: '教材索引尚未生成，请先运行 pnpm scan。',
    })
  }
}

export async function getCatalogBook(id: string): Promise<CatalogBook> {
  const { books } = await getCatalog()
  const book = books.find((item) => item.id === id)
  if (!book) throw createError({ statusCode: 404, statusMessage: '未找到这本教材。' })
  return book
}

export function toPublicBook(book: CatalogBook): PublicBook {
  const { parts, relativePath, cover, ...metadata } = book
  return {
    ...metadata,
    split: parts.length > 1,
    coverUrl: cover ? `/api/covers/${book.id}` : null,
    fileUrl: `/api/files/${book.id}`,
    downloadUrl: `/api/files/${book.id}?download=1`,
  }
}

export function facet(values: string[]) {
  const counts = new Map<string, number>()
  values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1))
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
}
