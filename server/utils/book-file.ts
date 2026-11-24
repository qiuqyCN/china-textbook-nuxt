import { createReadStream } from 'node:fs'
import { resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { createError, getHeader, getMethod, getQuery, sendStream, setResponseHeader, setResponseStatus } from 'h3'
import type { H3Event } from 'h3'
import type { CatalogBook } from '../../shared/types/book'

function safeBookPath(partPath: string) {
  const { booksDir } = useRuntimeConfig()
  const root = resolve(booksDir)
  const absolutePath = resolve(root, partPath)
  if (absolutePath !== root && !absolutePath.startsWith(`${root}${sep}`)) {
    throw createError({ statusCode: 403, statusMessage: '无效的文件路径。' })
  }
  return absolutePath
}

function parseRange(value: string | undefined, size: number) {
  if (!value) return null
  const match = value.match(/^bytes=(\d*)-(\d*)$/)
  if (!match || (!match[1] && !match[2])) return false
  let start: number
  let end: number
  if (!match[1]) {
    const suffixLength = Number(match[2])
    start = Math.max(0, size - suffixLength)
    end = size - 1
  } else {
    start = Number(match[1])
    end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= size) return false
  return { start, end }
}

async function* streamPartRanges(book: CatalogBook, start: number, end: number) {
  let globalOffset = 0
  for (const part of book.parts) {
    const partStart = globalOffset
    const partEnd = globalOffset + part.size - 1
    const from = Math.max(start, partStart)
    const to = Math.min(end, partEnd)
    if (from <= to) {
      const stream = createReadStream(safeBookPath(part.path), {
        start: from - partStart,
        end: to - partStart,
      })
      for await (const chunk of stream) yield chunk
    }
    globalOffset += part.size
    if (globalOffset > end) break
  }
}

export async function serveBookFile(event: H3Event, book: CatalogBook) {
  const query = getQuery(event)
  const disposition = query.download === '1' ? 'attachment' : 'inline'
  const encodedName = encodeURIComponent(`${book.originalTitle}.pdf`)
  setResponseHeader(event, 'Content-Type', 'application/pdf')
  setResponseHeader(event, 'Accept-Ranges', 'bytes')
  setResponseHeader(event, 'Content-Disposition', `${disposition}; filename="textbook.pdf"; filename*=UTF-8''${encodedName}`)
  setResponseHeader(event, 'Cache-Control', 'private, max-age=3600')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  const range = parseRange(getHeader(event, 'range'), book.size)
  if (range === false) {
    setResponseStatus(event, 416)
    setResponseHeader(event, 'Content-Range', `bytes */${book.size}`)
    return null
  }

  const start = range?.start ?? 0
  const end = range?.end ?? book.size - 1
  const contentLength = end - start + 1
  setResponseHeader(event, 'Content-Length', contentLength)
  if (range) {
    setResponseStatus(event, 206)
    setResponseHeader(event, 'Content-Range', `bytes ${start}-${end}/${book.size}`)
  }
  if (getMethod(event) === 'HEAD') return null

  if (book.parts.length === 1) {
    return sendStream(event, createReadStream(safeBookPath(book.parts[0]!.path), { start, end }))
  }
  return sendStream(event, Readable.from(streamPartRanges(book, start, end)))
}
