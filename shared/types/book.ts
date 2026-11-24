export interface CatalogPart {
  path: string
  size: number
}

export interface CatalogBook {
  id: string
  title: string
  originalTitle: string
  stage: string
  stageGroup: string
  system: string
  subject: string
  grade: string
  gradeOrder: number
  semester: string
  publisher: string
  edition: string
  relativePath: string
  parts: CatalogPart[]
  size: number
  pages: number
  modifiedAt: string
  cover: string | null
  hasOutline: boolean
}

export interface PublicBook extends Omit<CatalogBook, 'parts' | 'relativePath' | 'cover'> {
  split: boolean
  coverUrl: string | null
  fileUrl: string
  downloadUrl: string
}

export interface CatalogData {
  version: 1
  generatedAt: string
  books: CatalogBook[]
}

export interface BookFilters {
  stage: string
  subject: string
  grade: string
  semester: string
  publisher: string
}

export interface BookListResponse {
  items: PublicBook[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface FacetItem {
  name: string
  count: number
}

export interface LibraryMeta {
  generatedAt: string
  totalBooks: number
  totalSize: number
  totalPages: number
  stages: FacetItem[]
  subjects: FacetItem[]
  publishers: FacetItem[]
  grades: FacetItem[]
}

export interface BookOutlineItem {
  title: string
  items: BookOutlineItem[]
}

export interface ReaderOutlineEntry {
  title: string
  level: number
  dest: unknown
}

export interface ReadingProgress {
  bookId: string
  page: number
  totalPages: number
  updatedAt: number
}

export interface ReadingHistoryItem extends ReadingProgress {
  title: string
}
