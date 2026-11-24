import type { LibraryMeta } from '../../shared/types/book'

export default defineEventHandler(async (): Promise<LibraryMeta> => {
  const { generatedAt, books } = await getCatalog()
  return {
    generatedAt,
    totalBooks: books.length,
    totalSize: books.reduce((total, book) => total + book.size, 0),
    totalPages: books.reduce((total, book) => total + book.pages, 0),
    stages: facet(books.map((book) => book.stage)),
    subjects: facet(books.map((book) => book.subject)),
    publishers: facet(books.map((book) => book.publisher)),
    grades: facet(books.map((book) => book.grade)),
  }
})
