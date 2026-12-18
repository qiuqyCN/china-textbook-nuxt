<script setup lang="ts">
import { BookMarked, BookOpen, Clock3, Heart, Trash2 } from '@lucide/vue'
import type { BookListResponse, PublicBook } from '~~/shared/types/book'

const { favorites, history, progress, hydrated, clearHistory } = useLibrary()
const tab = ref<'favorites' | 'history'>('favorites')
const books = ref<PublicBook[]>([])
const loading = ref(false)
const requestedIds = computed(() => tab.value === 'favorites' ? favorites.value : history.value.map((item) => item.bookId))

async function loadBooks() {
  if (!hydrated.value || !requestedIds.value.length) {
    books.value = []
    return
  }
  loading.value = true
  try {
    const response = await $fetch<BookListResponse>('/api/books', {
      query: { ids: requestedIds.value.join(','), limit: 100 },
    })
    const byId = new Map(response.items.map((book) => [book.id, book]))
    books.value = requestedIds.value.map((bookId) => byId.get(bookId)).filter((book): book is PublicBook => Boolean(book))
  } finally {
    loading.value = false
  }
}
watch([hydrated, tab, requestedIds], loadBooks, { immediate: true })

useSeoMeta({
  title: '我的书架 · 教材文库',
  description: '本地收藏的教材与阅读记录。',
  robots: 'noindex, nofollow',
})
</script>

<template>
  <div class="mx-auto min-h-[70vh] max-w-[1360px] px-5 py-12 sm:px-6 lg:px-10">
    <p class="mb-2 text-xs tracking-[0.24em] text-primary">PERSONAL SHELF</p>
    <h1 class="font-display text-4xl font-bold">我的书架</h1>
    <p class="mt-3 text-sm text-muted-foreground">无需账号，收藏与阅读记录仅保存在当前浏览器。</p>

    <div class="mt-9 flex items-center gap-1 border-b border-border/70">
      <button :class="['flex items-center gap-2 border-b-2 px-4 py-3 text-sm transition-colors', tab === 'favorites' ? 'border-primary font-medium text-primary' : 'border-transparent text-muted-foreground']" @click="tab = 'favorites'">
        <Heart class="size-4" />我的收藏<span class="text-xs opacity-60">{{ favorites.length }}</span>
      </button>
      <button :class="['flex items-center gap-2 border-b-2 px-4 py-3 text-sm transition-colors', tab === 'history' ? 'border-primary font-medium text-primary' : 'border-transparent text-muted-foreground']" @click="tab = 'history'">
        <Clock3 class="size-4" />阅读记录<span class="text-xs opacity-60">{{ history.length }}</span>
      </button>
      <Button v-if="tab === 'history' && history.length" variant="ghost" size="sm" class="ml-auto text-muted-foreground" @click="clearHistory"><Trash2 class="mr-1.5 size-3.5" />清空记录</Button>
    </div>

    <div v-if="!hydrated || loading" class="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
      <Skeleton v-for="index in 4" :key="index" class="aspect-[0.64] w-full" />
    </div>
    <div v-else-if="!books.length" class="flex min-h-[360px] flex-col items-center justify-center text-center">
      <BookMarked class="size-11 text-muted-foreground/35" stroke-width="1.2" />
      <h2 class="mt-5 font-display text-xl font-semibold">{{ tab === 'favorites' ? '书架还空着' : '还没有阅读记录' }}</h2>
      <p class="mt-2 text-sm text-muted-foreground">{{ tab === 'favorites' ? '看到喜欢的教材，点击收藏就会出现在这里。' : '打开一本教材开始阅读，页码会自动为你保留。' }}</p>
      <Button as-child class="mt-6"><NuxtLink to="/browse">去书库看看</NuxtLink></Button>
    </div>
    <div v-else-if="tab === 'favorites'" class="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      <BookCard v-for="book in books" :key="book.id" :book="book" show-favorite />
    </div>
    <div v-else class="mt-8 grid gap-4 lg:grid-cols-2">
      <div v-for="book in books" :key="book.id" class="relative">
        <BookCard :book="book" horizontal />
        <div class="absolute bottom-4 right-4 flex items-center gap-3">
          <span class="hidden text-[11px] text-muted-foreground sm:inline">{{ progress[book.id]?.page || 1 }} / {{ book.pages }} 页</span>
          <Button as-child size="sm" variant="outline" class="h-8 bg-card"><NuxtLink :to="`/read/${book.id}?page=${progress[book.id]?.page || 1}`"><BookOpen class="mr-1.5 size-3.5" />继续阅读</NuxtLink></Button>
        </div>
      </div>
    </div>
  </div>
</template>
