<script setup lang="ts">
import { BookOpen, LoaderCircle, Search } from '@lucide/vue'
import { useEventListener, watchDebounced } from '@vueuse/core'
import type { BookListResponse, PublicBook } from '~~/shared/types/book'

const open = ref(false)
const query = ref('')
const results = ref<PublicBook[]>([])
const loading = ref(false)
const inputRef = ref<{ $el: HTMLElement } | null>(null)

useEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  }
})

watch(open, (value) => {
  if (value) nextTick(() => inputRef.value?.$el?.focus())
  else query.value = ''
})

watchDebounced(query, async (value) => {
  const keyword = value.trim()
  if (!keyword) {
    results.value = []
    return
  }
  loading.value = true
  try {
    const response = await $fetch<BookListResponse>('/api/books', { query: { q: keyword, limit: 8 } })
    results.value = response.items
  } finally {
    loading.value = false
  }
}, { debounce: 220 })
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger as-child>
      <Button variant="outline" class="h-9 gap-2 border-border/70 bg-card/60 px-3 text-muted-foreground shadow-none sm:w-48 sm:justify-start lg:w-64">
        <Search class="size-4" />
        <span class="hidden sm:inline">搜索教材…</span>
        <kbd class="ml-auto hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] lg:inline">Ctrl K</kbd>
      </Button>
    </DialogTrigger>
    <DialogContent class="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl">
      <DialogHeader class="sr-only">
        <DialogTitle>搜索教材</DialogTitle>
        <DialogDescription>按书名、学科、年级或出版社搜索</DialogDescription>
      </DialogHeader>
      <div class="flex items-center border-b px-4">
        <Search class="size-5 shrink-0 text-muted-foreground" />
        <Input
          ref="inputRef"
          v-model="query"
          placeholder="搜索书名、学科、年级或出版社…"
          class="h-14 border-0 bg-transparent px-3 text-base shadow-none focus-visible:ring-0"
        />
        <LoaderCircle v-if="loading" class="size-4 animate-spin text-muted-foreground" />
      </div>
      <div class="max-h-[55vh] min-h-44 overflow-y-auto p-2">
        <div v-if="!query.trim()" class="flex min-h-40 flex-col items-center justify-center text-center">
          <BookOpen class="mb-3 size-7 text-muted-foreground/50" />
          <p class="text-sm text-muted-foreground">输入关键词，查找馆内的教材</p>
          <p class="mt-1 text-xs text-muted-foreground/70">例如：高等数学、化学、沪教版</p>
        </div>
        <div v-else-if="!loading && !results.length" class="flex min-h-40 items-center justify-center text-sm text-muted-foreground">
          没有找到相关教材，试试其他关键词
        </div>
        <NuxtLink
          v-for="book in results"
          :key="book.id"
          :to="`/book/${book.id}`"
          class="flex gap-3 rounded-md p-2 transition-colors hover:bg-accent"
          @click="open = false"
        >
          <BookCover :book="book" class="w-11" />
          <div class="min-w-0 flex-1 py-0.5">
            <p class="line-clamp-1 font-display text-sm font-semibold">{{ book.title }}</p>
            <p class="mt-1 text-xs text-muted-foreground">{{ book.stage }} · {{ book.subject }} · {{ book.publisher }}</p>
          </div>
        </NuxtLink>
      </div>
      <div class="border-t bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
        搜索仅覆盖教材信息，不解析 PDF 正文
      </div>
    </DialogContent>
  </Dialog>
</template>
