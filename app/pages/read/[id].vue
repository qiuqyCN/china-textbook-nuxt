<script setup lang="ts">
import { ArrowLeft, Download, Expand, LoaderCircle, Minus, PanelLeft, Plus, RotateCw } from '@lucide/vue'
import { useEventListener, watchDebounced } from '@vueuse/core'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import type { PublicBook, ReaderOutlineEntry } from '~~/shared/types/book'

interface PdfJsOutlineItem {
  title: string
  dest: unknown
  items?: PdfJsOutlineItem[]
}

definePageMeta({ layout: 'reader' })

const route = useRoute()
const id = String(route.params.id)
const { data: book, error: bookError } = await useFetch<PublicBook>(`/api/books/${id}`)
if (bookError.value) throw createError({ statusCode: 404, statusMessage: '未找到这本教材', fatal: true })

const readerRoot = ref<HTMLElement | null>(null)
const scrollContainer = ref<HTMLElement | null>(null)
const pagesContainer = ref<HTMLElement | null>(null)
const pdf = shallowRef<PDFDocumentProxy | null>(null)
const loadingTask = shallowRef<PDFDocumentLoadingTask | null>(null)
const loading = ref(true)
const loadError = ref('')
const loadedBytes = ref(0)
const totalBytes = ref(book.value?.size || 0)
const numPages = ref(0)
const initialPage = Math.max(1, Number(route.query.page) || 1)
const currentPage = ref(initialPage)
const pageJump = ref(initialPage)
const zoom = ref(1)
const viewerWidth = ref(900)
const initialRatio = ref(1.414)
const sidebarOpen = ref(true)
const mobileOutline = ref(false)
const outline = ref<ReaderOutlineEntry[]>([])
const outlineLoading = ref(false)
const { saveProgress } = useLibrary()
let resizeObserver: ResizeObserver | null = null
let resizeFrame = 0
let scrollFrame = 0

const pageWidth = computed(() => Math.min(Math.max(280, viewerWidth.value - 48), 1050))
const loadPercent = computed(() => totalBytes.value ? Math.min(100, Math.round(loadedBytes.value / totalBytes.value * 100)) : 0)
const readingPercent = computed(() => numPages.value ? currentPage.value / numPages.value * 100 : 0)

function flattenOutline(items: PdfJsOutlineItem[], level = 0): ReaderOutlineEntry[] {
  return items.flatMap((item) => [
    { title: item.title, level, dest: item.dest },
    ...(level < 3 ? flattenOutline(item.items || [], level + 1) : []),
  ])
}

async function loadOutline(document: PDFDocumentProxy) {
  outlineLoading.value = true
  try {
    outline.value = flattenOutline((await document.getOutline() || []) as PdfJsOutlineItem[])
  } catch {
    outline.value = []
  } finally {
    outlineLoading.value = false
  }
}

function prefetchPage(pageNumber: number) {
  const document = pdf.value
  if (!document || pageNumber < 1 || pageNumber > document.numPages) return
  document.getPage(pageNumber).catch(() => {})
}

async function loadPdf() {
  if (!book.value) return
  loading.value = true
  loadError.value = ''
  outline.value = []
  outlineLoading.value = false
  try {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const task = pdfjs.getDocument({
      url: book.value.fileUrl,
      rangeChunkSize: 65536,
      disableAutoFetch: true,
      useSystemFonts: true,
    })
    loadingTask.value = task
    task.onProgress = ({ loaded, total }: { loaded: number, total: number }) => {
      loadedBytes.value = loaded
      if (total) totalBytes.value = total
    }
    const document = await task.promise
    pdf.value = document
    numPages.value = document.numPages
    currentPage.value = Math.min(initialPage, document.numPages)
    pageJump.value = currentPage.value
    try {
      const firstPage = await document.getPage(1)
      const viewport = firstPage.getViewport({ scale: 1 })
      initialRatio.value = viewport.height / viewport.width
    } catch {
      // Fall back to the default page ratio so rendering can still start.
    }
    saveProgress(book.value, currentPage.value, document.numPages)
    loading.value = false
    await nextTick()
    scrollToPage(currentPage.value, 'auto')
    prefetchPage(currentPage.value + 1)
    loadOutline(document)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'PDF 文件读取失败'
    loading.value = false
  }
}

function scrollToPage(pageNumber: number, behavior: ScrollBehavior = 'smooth') {
  const container = scrollContainer.value
  const page = Math.min(Math.max(1, pageNumber), numPages.value || 1)
  const element = pagesContainer.value?.querySelector(`[data-page="${page}"]`)
  if (!container || !element) return
  const top = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 24
  container.scrollTo({ top, behavior })
  currentPage.value = page
}

function onScroll() {
  if (scrollFrame) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0
    const container = scrollContainer.value
    const pages = pagesContainer.value?.children
    if (!container || !pages?.length) return
    const anchor = container.getBoundingClientRect().top + 100
    for (const element of pages) {
      if (element.getBoundingClientRect().top > anchor) break
      currentPage.value = Number((element as HTMLElement).dataset.page) || 1
    }
  })
}

async function openDestination(item: ReaderOutlineEntry) {
  const document = pdf.value
  if (!document) return
  try {
    let destination = item.dest
    if (typeof destination === 'string') destination = await document.getDestination(destination)
    if (Array.isArray(destination) && destination[0]) {
      const pageIndex = await document.getPageIndex(destination[0] as never)
      scrollToPage(pageIndex + 1)
      mobileOutline.value = false
    }
  } catch {
    // Broken PDF destinations should not interrupt reading.
  }
}

async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await readerRoot.value?.requestFullscreen()
}

function updateZoom(amount: number) {
  zoom.value = Math.min(2, Math.max(0.6, Math.round((zoom.value + amount) * 10) / 10))
}

function toggleOutline() {
  if (window.matchMedia('(min-width: 768px)').matches) sidebarOpen.value = !sidebarOpen.value
  else mobileOutline.value = true
}

watch(currentPage, (value) => { pageJump.value = value })
watchDebounced(currentPage, (value) => {
  if (book.value && numPages.value) saveProgress(book.value, value, numPages.value)
  prefetchPage(value + 1)
}, { debounce: 500 })

useEventListener('keydown', (event) => {
  if ((event.target as HTMLElement)?.matches('input, textarea')) return
  if (event.key === 'ArrowRight' || event.key === 'PageDown') scrollToPage(currentPage.value + 1)
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') scrollToPage(currentPage.value - 1)
  if (event.key === '+' || event.key === '=') updateZoom(0.1)
  if (event.key === '-') updateZoom(-0.1)
})

onMounted(() => {
  if (scrollContainer.value) {
    viewerWidth.value = scrollContainer.value.clientWidth
    resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (!width) return
      if (resizeFrame) cancelAnimationFrame(resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        viewerWidth.value = width
        resizeFrame = 0
      })
    })
    resizeObserver.observe(scrollContainer.value)
  }
  loadPdf()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
  if (scrollFrame) cancelAnimationFrame(scrollFrame)
  loadingTask.value?.destroy()
})

useSeoMeta({
  title: computed(() => `阅读 ${book.value?.title || ''} · 教材文库`),
  description: computed(() => {
    const current = book.value
    if (!current) return '在线阅读教材'
    const publisher = current.publisher && current.publisher !== '未标注版本' ? `${current.publisher}，` : ''
    return `在线阅读《${current.title}》，${publisher}${current.grade}${current.semester}。`
  }),
  robots: 'noindex, nofollow',
})
</script>

<template>
  <div ref="readerRoot" class="flex h-dvh flex-col bg-[#292826]">
    <header class="relative z-20 flex h-16 shrink-0 items-center gap-2 border-b border-white/10 bg-[#242321] px-3 sm:px-4">
      <Button as-child variant="ghost" size="icon" class="shrink-0 text-white/70 hover:bg-white/10 hover:text-white">
        <NuxtLink :to="`/book/${id}`" aria-label="返回教材详情"><ArrowLeft class="size-5" /></NuxtLink>
      </Button>
      <div class="mr-auto hidden min-w-0 px-2 sm:block">
        <p class="line-clamp-1 font-display text-sm text-white/85">{{ book?.title }}</p>
        <p class="mt-0.5 text-[10px] text-white/35">{{ book?.publisher }} · {{ book?.subject }}</p>
      </div>

      <div class="mx-auto flex items-center gap-1.5 sm:mx-0">
        <Input
          v-model="pageJump"
          type="number"
          :min="1"
          :max="numPages"
          class="h-8 w-16 border-white/10 bg-white/5 px-2 text-center text-xs text-white shadow-none focus-visible:ring-white/20"
          aria-label="页码"
          @keyup.enter="scrollToPage(Number(pageJump))"
        />
        <span class="shrink-0 text-xs text-white/40">/ {{ numPages || '…' }}</span>
      </div>

      <div class="mx-1 hidden h-5 w-px bg-white/10 md:block" />
      <Button variant="ghost" size="icon" class="hidden size-8 text-white/60 hover:bg-white/10 hover:text-white md:inline-flex" aria-label="缩小" @click="updateZoom(-0.1)"><Minus class="size-4" /></Button>
      <button class="hidden w-12 text-xs text-white/55 md:block" title="恢复适合宽度" @click="zoom = 1">{{ Math.round(zoom * 100) }}%</button>
      <Button variant="ghost" size="icon" class="hidden size-8 text-white/60 hover:bg-white/10 hover:text-white md:inline-flex" aria-label="放大" @click="updateZoom(0.1)"><Plus class="size-4" /></Button>
      <Button variant="ghost" size="icon" class="size-8 text-white/60 hover:bg-white/10 hover:text-white" aria-label="章节目录" @click="toggleOutline"><PanelLeft class="size-4" /></Button>
      <Button variant="ghost" size="icon" class="hidden size-8 text-white/60 hover:bg-white/10 hover:text-white sm:inline-flex" aria-label="全屏" @click="toggleFullscreen"><Expand class="size-4" /></Button>
      <Button as-child variant="ghost" size="icon" class="size-8 text-white/60 hover:bg-white/10 hover:text-white">
        <a :href="book?.downloadUrl" aria-label="下载 PDF"><Download class="size-4" /></a>
      </Button>
      <div class="absolute inset-x-0 bottom-0 h-0.5 bg-white/5"><div class="h-full bg-primary transition-[width]" :style="{ width: `${readingPercent}%` }" /></div>
    </header>

    <div class="flex min-h-0 flex-1">
      <aside v-if="sidebarOpen" class="hidden w-72 shrink-0 border-r border-white/10 bg-[#242321] md:block">
        <ReaderOutline :items="outline" :loading="outlineLoading" @select="openDestination" />
      </aside>
      <main ref="scrollContainer" class="reader-scroll relative min-w-0 flex-1 overflow-auto" @scroll="onScroll">
        <div v-if="loading" class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#292826]">
          <LoaderCircle class="size-7 animate-spin text-white/45" />
          <p class="mt-5 font-display text-lg text-white/75">正在翻开教材</p>
          <p class="mt-2 text-xs text-white/35">{{ loadPercent ? `${loadPercent}% · ` : '' }}正在解析 PDF 页面信息</p>
        </div>
        <div v-else-if="loadError" class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#292826] px-6 text-center">
          <p class="font-display text-xl text-white/80">教材暂时无法打开</p>
          <p class="mt-3 max-w-lg break-all text-xs leading-6 text-white/40">{{ loadError }}</p>
          <Button variant="outline" class="mt-6 border-white/15 bg-transparent text-white hover:bg-white/10" @click="loadPdf"><RotateCw class="mr-2 size-4" />重新加载</Button>
        </div>
        <div v-else-if="pdf" ref="pagesContainer" class="box-border min-h-full min-w-max px-6 py-6">
          <PdfPage
            v-for="pageNumber in numPages"
            :key="pageNumber"
            class="mb-12 last:mb-6"
            :pdf="pdf"
            :page-number="pageNumber"
            :width="pageWidth"
            :zoom="zoom"
            :initial-ratio="initialRatio"
            :root="scrollContainer"
          />
        </div>
      </main>
    </div>

    <Sheet v-model:open="mobileOutline">
      <SheetContent side="left" class="w-80 border-white/10 bg-[#242321] p-0 text-white md:hidden">
        <SheetHeader class="sr-only"><SheetTitle>章节目录</SheetTitle><SheetDescription>点击章节跳转</SheetDescription></SheetHeader>
        <ReaderOutline :items="outline" :loading="outlineLoading" @select="openDestination" />
      </SheetContent>
    </Sheet>
  </div>
</template>
