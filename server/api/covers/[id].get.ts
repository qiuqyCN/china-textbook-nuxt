import { createReadStream } from 'node:fs'
import { resolve } from 'node:path'
import { createError, getRouterParam, sendStream, setResponseHeader } from 'h3'

export default defineEventHandler(async (event) => {
  const book = await getCatalogBook(getRouterParam(event, 'id') || '')
  if (!book.cover) throw createError({ statusCode: 404, statusMessage: '暂无封面。' })
  const { dataDir } = useRuntimeConfig()
  setResponseHeader(event, 'Content-Type', 'image/jpeg')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=604800')
  return sendStream(event, createReadStream(resolve(process.cwd(), dataDir, 'covers', book.cover)))
})
