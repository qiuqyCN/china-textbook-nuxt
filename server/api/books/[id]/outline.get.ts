import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const book = await getCatalogBook(getRouterParam(event, 'id') || '')
  if (!book.hasOutline) return []
  try {
    const { dataDir } = useRuntimeConfig()
    return JSON.parse(await readFile(resolve(process.cwd(), dataDir, 'outlines', `${book.id}.json`), 'utf8'))
  } catch {
    return []
  }
})
