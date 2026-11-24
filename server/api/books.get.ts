import { getQuery } from 'h3'
import type { BookListResponse, CatalogBook } from '../../shared/types/book'

function asString(value: unknown) {
  return Array.isArray(value) ? String(value[0] || '') : String(value || '')
}

export default defineEventHandler(async (event): Promise<BookListResponse> => {
  const { books } = await getCatalog()
  const query = getQuery(event)
  const stage = asString(query.stage)
  const subject = asString(query.subject)
  const grade = asString(query.grade)
  const semester = asString(query.semester)
  const publisher = asString(query.publisher)
  const keyword = asString(query.q).trim().toLocaleLowerCase('zh-CN')
  const ids = asString(query.ids).split(',').filter(Boolean)
  const sort = asString(query.sort) || (keyword ? 'relevance' : 'catalog')

  let result = books.filter((book) => {
    if (ids.length && !ids.includes(book.id)) return false
    if (stage && book.stage !== stage && book.stageGroup !== stage) return false
    if (subject && book.subject !== subject) return false
    if (grade && book.grade !== grade) return false
    if (semester && book.semester !== semester) return false
    if (publisher && book.publisher !== publisher) return false
    if (keyword) {
      const haystack = `${book.title} ${book.originalTitle} ${book.subject} ${book.stage} ${book.grade} ${book.publisher} ${book.edition}`.toLocaleLowerCase('zh-CN')
      if (!haystack.includes(keyword)) return false
    }
    return true
  })

  const compareCatalog = (a: CatalogBook, b: CatalogBook) => a.stageGroup.localeCompare(b.stageGroup, 'zh-CN')
    || a.gradeOrder - b.gradeOrder
    || a.subject.localeCompare(b.subject, 'zh-CN')
    || a.semester.localeCompare(b.semester, 'zh-CN')
    || a.title.localeCompare(b.title, 'zh-CN')

  result = result.sort((a, b) => {
    if (sort === 'recent') return b.modifiedAt.localeCompare(a.modifiedAt)
    if (sort === 'title') return a.title.localeCompare(b.title, 'zh-CN')
    if (sort === 'size') return b.size - a.size
    if (sort === 'relevance') {
      const aStarts = a.title.toLocaleLowerCase('zh-CN').startsWith(keyword) ? 0 : 1
      const bStarts = b.title.toLocaleLowerCase('zh-CN').startsWith(keyword) ? 0 : 1
      return aStarts - bStarts || compareCatalog(a, b)
    }
    return compareCatalog(a, b)
  })

  const total = result.length
  const pageSize = Math.min(Math.max(Number(query.limit) || 24, 1), 100)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(Math.max(Number(query.page) || 1, 1), totalPages)
  const start = (page - 1) * pageSize

  return {
    items: result.slice(start, start + pageSize).map(toPublicBook),
    total,
    page,
    pageSize,
    totalPages,
  }
})
