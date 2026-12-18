<script setup lang="ts">
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist'
import { watchDebounced } from '@vueuse/core'

const props = defineProps<{
  pdf: PDFDocumentProxy
  pageNumber: number
  width: number
  zoom: number
  initialRatio: number
  root: HTMLElement | null
}>()

const wrapper = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const ratio = ref(props.initialRatio)
const loading = ref(true)
const failed = ref(false)
const displayWidth = computed(() => Math.max(240, props.width * props.zoom))
const displayHeight = computed(() => displayWidth.value * ratio.value)
let page: PDFPageProxy | null = null
let renderTask: RenderTask | null = null
let observer: IntersectionObserver | null = null
let renderSequence = 0
let nearViewport = false

async function renderPage() {
  if (!canvas.value || !nearViewport) return
  const sequence = ++renderSequence
  renderTask?.cancel()
  loading.value = true
  failed.value = false
  try {
    page ||= await props.pdf.getPage(props.pageNumber)
    if (sequence !== renderSequence || !nearViewport) return
    const baseViewport = page.getViewport({ scale: 1 })
    ratio.value = baseViewport.height / baseViewport.width
    const viewport = page.getViewport({ scale: displayWidth.value / baseViewport.width })
    const outputScale = Math.min(window.devicePixelRatio || 1, 2)
    const target = canvas.value
    target.style.width = `${Math.floor(viewport.width)}px`
    target.style.height = `${Math.floor(viewport.height)}px`
    target.width = Math.floor(viewport.width * outputScale)
    target.height = Math.floor(viewport.height * outputScale)
    const context = target.getContext('2d', { alpha: false })
    if (!context) return
    renderTask = page.render({
      canvas: target,
      canvasContext: context,
      viewport,
      transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
    })
    await renderTask.promise
    if (sequence === renderSequence) loading.value = false
  } catch (error) {
    if (error instanceof Error && error.name === 'RenderingCancelledException') return
    if (sequence === renderSequence) {
      failed.value = true
      loading.value = false
    }
  }
}

function releasePage() {
  renderSequence += 1
  renderTask?.cancel()
  renderTask = null
  loading.value = true
  failed.value = false
  if (canvas.value) {
    canvas.value.width = 0
    canvas.value.height = 0
    canvas.value.style.width = ''
    canvas.value.style.height = ''
  }
  page?.cleanup()
  page = null
}

onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1]
    if (!entry) return
    if (entry.isIntersecting) {
      nearViewport = true
      renderPage()
    } else {
      nearViewport = false
      releasePage()
    }
  }, { root: props.root, rootMargin: '800px 0px', threshold: 0 })
  if (wrapper.value) observer.observe(wrapper.value)
})

watchDebounced([() => props.width, () => props.zoom], () => {
  if (nearViewport) renderPage()
  else if (page) releasePage()
}, { debounce: 200 })

onBeforeUnmount(() => {
  nearViewport = false
  observer?.disconnect()
  renderTask?.cancel()
  page?.cleanup()
})
</script>

<template>
  <div
    ref="wrapper"
    :data-page="pageNumber"
    class="relative mx-auto bg-white shadow-[0_4px_24px_rgba(0,0,0,0.28)]"
    :style="{ width: `${displayWidth}px`, height: `${displayHeight}px` }"
  >
    <canvas ref="canvas" class="block max-w-none" />
    <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-[#f5f3ee] text-xs text-neutral-400">
      第 {{ pageNumber }} 页 · 加载中
    </div>
    <div v-else-if="failed" class="absolute inset-0 flex items-center justify-center bg-[#f5f3ee] text-xs text-neutral-500">
      第 {{ pageNumber }} 页加载失败
    </div>
    <span class="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-white/35">{{ pageNumber }}</span>
  </div>
</template>
