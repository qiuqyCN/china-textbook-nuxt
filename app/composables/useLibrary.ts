import type { PublicBook, ReadingHistoryItem, ReadingProgress } from '~~/shared/types/book'

let clientInitialized = false

export function useLibrary() {
  const favorites = useState<string[]>('library-favorites', () => [])
  const history = useState<ReadingHistoryItem[]>('library-history', () => [])
  const progress = useState<Record<string, ReadingProgress>>('library-progress', () => ({}))
  const hydrated = useState('library-hydrated', () => false)

  if (import.meta.client && !clientInitialized) {
    clientInitialized = true
    const read = <T>(key: string, fallback: T): T => {
      try {
        return JSON.parse(localStorage.getItem(key) || '') as T
      } catch {
        return fallback
      }
    }
    onMounted(() => {
      favorites.value = read('textbook-favorites', [])
      history.value = read('textbook-history', [])
      progress.value = read('textbook-progress', {})
      hydrated.value = true
    })
    watch(favorites, (value) => localStorage.setItem('textbook-favorites', JSON.stringify(value)), { deep: true })
    watch(history, (value) => localStorage.setItem('textbook-history', JSON.stringify(value)), { deep: true })
    watch(progress, (value) => localStorage.setItem('textbook-progress', JSON.stringify(value)), { deep: true })
  }

  function toggleFavorite(bookId: string) {
    favorites.value = favorites.value.includes(bookId)
      ? favorites.value.filter((id) => id !== bookId)
      : [...favorites.value, bookId]
  }

  function saveProgress(book: Pick<PublicBook, 'id' | 'title'>, page: number, totalPages: number) {
    const item = { bookId: book.id, page, totalPages, updatedAt: Date.now() }
    progress.value = { ...progress.value, [book.id]: item }
    const existing = history.value.find((entry) => entry.bookId === book.id)
    history.value = [
      { ...item, title: existing?.title || book.title },
      ...history.value.filter((entry) => entry.bookId !== book.id),
    ].slice(0, 40)
  }

  function clearHistory() {
    history.value = []
  }

  return {
    favorites,
    history,
    progress,
    hydrated,
    toggleFavorite,
    saveProgress,
    clearHistory,
  }
}
