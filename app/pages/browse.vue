<script setup lang="ts">
import { BookX, ChevronLeft, ChevronRight, LayoutGrid, ListFilter, Rows3, Search } from '@lucide/vue'
import { watchDebounced } from '@vueuse/core'
import type { BookFilters, BookListResponse, LibraryMeta } from '~~/shared/types/book'

const route = useRoute()
const router = useRouter()
const defaultFilters = (): BookFilters => ({ stage: 'all', subject: 'all', grade: 'all', semester: 'all', publisher: 'all' })
const filters = ref<BookFilters>({ ...defaultFilters() })
const keyword = ref('')
const sort = ref('catalog')
const page = ref(1)
const view = ref<'grid' | 'list'>('grid')
const filterOpen = ref(false)

function readRoute() {
  const query = route.query
  const nextFilters: BookFilters = {
    stage: String(query.stage || 'all'),
    subject: String(query.subject || 'all'),
    grade: String(query.grade || 'all'),
    semester: String(query.semester || 'all'),
    publisher: String(query.publisher || 'all'),
  }
  if (Object.keys(nextFilters).some((key) => filters.value[key as keyof BookFilters] !== nextFilters[key as keyof BookFilters])) {
    filters.value = nextFilters
  }
  const nextKeyword = String(query.q || '')
  if (keyword.value !== nextKeyword) keyword.value = nextKeyword
  const nextSort = String(query.sort || 'catalog')
  if (sort.value !== nextSort) sort.value = nextSort
  const nextPage = Math.max(1, Number(query.page) || 1)
  if (page.value !== nextPage) page.value = nextPage
}
readRoute()

const requestQuery = computed(() => ({
  ...Object.fromEntries(Object.entries(filters.value).filter(([, value]) => value !== 'all')),
  q: keyword.value.trim() || undefined,
  sort: sort.value,
  page: page.value,
  limit: 24,
}))
const { data: meta } = await useFetch<LibraryMeta>('/api/meta')
const { data, pending, error } = await useFetch<BookListResponse>('/api/books', {
  query: requestQuery,
  watch: [requestQuery],
})

function syncRoute() {
  router.replace({ query: Object.fromEntries(Object.entries(requestQuery.value).filter(([, value]) => value !== undefined && value !== 1)) })
}
watch(filters, () => { page.value = 1; syncRoute() }, { deep: true })
watch(sort, () => { page.value = 1; syncRoute() })
watch(page, syncRoute)
watch(() => route.query, readRoute)
watchDebounced(keyword, () => { page.value = 1; syncRoute() }, { debounce: 280 })

const activeCount = computed(() => Object.values(filters.value).filter((value) => value !== 'all').length)
const paginationPages = computed(() => {
  const total = data.value?.totalPages || 1
  const current = data.value?.page || 1
  const pages = new Set([1, total, current - 1, current, current + 1])
  return [...pages].filter((value) => value > 0 && value <= total).sort((a, b) => a - b)
})

const siteUrl = String(useRuntimeConfig().public.siteUrl).replace(/\/$/, '')
const browseUrl = `${siteUrl}/browse`
const ogImage = `${siteUrl}/og-default.jpg`
const filterSummary = computed(() => {
  const current = filters.value
  const parts = [
    current.stage !== 'all' ? current.stage : '',
    current.subject !== 'all' ? current.subject : '',
    current.grade !== 'all' ? current.grade : '',
    current.semester !== 'all' ? current.semester : '',
    current.publisher !== 'all' ? current.publisher : '',
  ].filter(Boolean)
  const query = keyword.value.trim()
  if (query) parts.unshift(`“${query}”`)
  return parts.join(' ')
})
const hasQuery = computed(() => Boolean(filterSummary.value) || sort.value !== 'catalog' || page.value > 1)
const seoTitle = computed(() => hasQuery.value
  ? `${filterSummary.value || '筛选结果'} · 浏览教材 · 教材文库`
  : `浏览教材 · 共 ${data.value?.total ?? meta.value?.totalBooks ?? 0} 册中文教材 · 教材文库`)
const seoDescription = computed(() => hasQuery.value
  ? `在教材文库中查找 ${filterSummary.value || '筛选条件'}，共 ${data.value?.total ?? 0} 册相关中文教材，支持在线阅读与 PDF 下载。`
  : `按学段、学科、年级、册次和版本筛选中文教材，共收录 ${meta.value?.totalBooks ?? data.value?.total ?? 0} 册，支持在线阅读与 PDF 下载。`)
useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  robots: computed(() => hasQuery.value ? 'noindex, follow' : 'index, follow'),
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogUrl: browseUrl,
  ogType: 'website',
  ogImage,
  ogImageAlt: '教材文库 · 浏览教材',
  twitterCard: 'summary_large_image',
})
const structuredData = computed(() => {
  const items = data.value?.items || []
  const graphs: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: `${siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: '浏览教材', item: browseUrl },
      ],
    },
  ]
  if (items.length) {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: seoTitle.value,
      numberOfItems: items.length,
      itemListElement: items.map((book, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${siteUrl}/book/${book.id}`,
        name: book.title,
      })),
    })
  }
  return graphs
})
useHead({
  link: [{ rel: 'canonical', href: browseUrl }],
  script: computed(() => structuredData.value.map((graph) => ({
    type: 'application/ld+json',
    innerHTML: JSON.stringify(graph),
  }))),
})
</script>

<template>
  <div class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
    <section class="border-b border-border/70 py-10 sm:py-12">
      <p class="mb-2 text-xs tracking-[0.24em] text-primary">LIBRARY CATALOGUE</p>
      <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1 class="font-display text-4xl font-bold">教材总览</h1>
          <p class="mt-3 text-sm text-muted-foreground">从分类索引中，找到你需要的那一册。</p>
        </div>
        <div class="relative w-full sm:max-w-sm">
          <Search class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="keyword" placeholder="在当前书库中搜索…" class="h-11 bg-card/70 pl-10 shadow-none" />
        </div>
      </div>
    </section>

    <div class="grid gap-8 py-8 lg:grid-cols-[240px_1fr] xl:gap-12">
      <aside class="hidden lg:block">
        <div class="sticky top-24 border-r border-border/70 pr-7">
          <LibraryFilters v-model="filters" :meta="meta" />
        </div>
      </aside>

      <section>
        <div class="mb-6 flex flex-wrap items-center gap-3">
          <Sheet v-model:open="filterOpen">
            <SheetTrigger as-child>
              <Button variant="outline" class="bg-card/70 lg:hidden"><ListFilter class="mr-2 size-4" />筛选<span v-if="activeCount" class="ml-1">({{ activeCount }})</span></Button>
            </SheetTrigger>
            <SheetContent side="left" class="w-80 overflow-y-auto bg-background">
              <SheetHeader><SheetTitle>筛选教材</SheetTitle><SheetDescription class="sr-only">教材分类筛选</SheetDescription></SheetHeader>
              <div class="px-4 pb-8"><LibraryFilters v-model="filters" :meta="meta" /></div>
            </SheetContent>
          </Sheet>
          <p class="mr-auto text-sm text-muted-foreground">
            共 <span class="font-display text-lg font-semibold text-foreground">{{ data?.total || 0 }}</span> 册教材
          </p>
          <Select v-model="sort">
            <SelectTrigger class="h-9 w-32 bg-card/70 text-xs shadow-none"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="catalog">按分类排序</SelectItem>
              <SelectItem value="recent">按收录时间</SelectItem>
              <SelectItem value="title">按书名排序</SelectItem>
              <SelectItem value="size">按文件大小</SelectItem>
            </SelectContent>
          </Select>
          <div class="hidden rounded-md border bg-card/70 p-0.5 sm:flex">
            <Button variant="ghost" size="icon" :class="['size-8', view === 'grid' && 'bg-secondary']" aria-label="网格视图" @click="view = 'grid'"><LayoutGrid class="size-4" /></Button>
            <Button variant="ghost" size="icon" :class="['size-8', view === 'list' && 'bg-secondary']" aria-label="列表视图" @click="view = 'list'"><Rows3 class="size-4" /></Button>
          </div>
        </div>

        <div v-if="pending" :class="view === 'grid' ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4' : 'grid gap-3'">
          <Skeleton v-for="index in 8" :key="index" :class="view === 'grid' ? 'aspect-[0.64] w-full' : 'h-32 w-full'" />
        </div>
        <div v-else-if="error" class="border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
          书库暂时无法读取，请确认已生成教材索引后刷新。
        </div>
        <div v-else-if="!data?.items.length" class="flex min-h-[420px] flex-col items-center justify-center border border-dashed border-border bg-card/30 p-8 text-center">
          <BookX class="size-10 text-muted-foreground/40" stroke-width="1.3" />
          <h2 class="mt-5 font-display text-xl font-semibold">这一格书架暂时是空的</h2>
          <p class="mt-2 text-sm text-muted-foreground">尝试减少筛选条件，或换一个关键词。</p>
          <Button variant="outline" class="mt-6" @click="filters = defaultFilters(); keyword = ''">清除全部条件</Button>
        </div>
        <template v-else>
          <div :class="view === 'grid' ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4' : 'grid gap-3'">
            <BookCard v-for="book in data.items" :key="book.id" :book="book" :horizontal="view === 'list'" show-favorite />
          </div>
          <nav v-if="data.totalPages > 1" class="mt-10 flex items-center justify-center gap-1" aria-label="分页">
            <Button variant="outline" size="icon" class="mr-2 size-9 bg-card/70" :disabled="data.page <= 1" @click="page = data.page - 1"><ChevronLeft class="size-4" /></Button>
            <template v-for="(pageNumber, index) in paginationPages" :key="pageNumber">
              <span v-if="index > 0 && pageNumber - (paginationPages[index - 1] ?? 0) > 1" class="px-1 text-muted-foreground">…</span>
              <Button :variant="pageNumber === data.page ? 'default' : 'ghost'" size="icon" class="size-9" @click="page = pageNumber">{{ pageNumber }}</Button>
            </template>
            <Button variant="outline" size="icon" class="ml-2 size-9 bg-card/70" :disabled="data.page >= data.totalPages" @click="page = data.page + 1"><ChevronRight class="size-4" /></Button>
          </nav>
        </template>
      </section>
    </div>
  </div>
</template>
