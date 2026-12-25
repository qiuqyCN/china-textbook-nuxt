<script setup lang="ts">
import { ArrowRight, ArrowUpRight, BookOpenText, Bookmark, ExternalLink, GraduationCap, Library, MousePointer2, School, Search, Smartphone } from '@lucide/vue'
import type { BookListResponse, LibraryMeta } from '~~/shared/types/book'

const { data: meta } = await useFetch<LibraryMeta>('/api/meta')
const { data: latest } = await useFetch<BookListResponse>('/api/books', {
  query: { limit: 8, sort: 'recent', excludeSystem: '五·四学制' },
})
const { history, hydrated } = useLibrary()

const stages = [
  { name: '小学', note: '启蒙求知，打好基础', icon: BookOpenText, index: '01' },
  { name: '初中', note: '循序渐进，拓展视野', icon: School, index: '02' },
  { name: '高中', note: '深入研习，融会贯通', icon: Library, index: '03' },
  { name: '大学', note: '专业探索，自由求知', icon: GraduationCap, index: '04' },
  { name: '小学（五•四学制）', note: '五·四学制小学教材', icon: BookOpenText, index: '05' },
  { name: '初中（五•四学制）', note: '五·四学制初中教材', icon: School, index: '06' },
]
const featured = computed(() => latest.value?.items.slice(0, 3) || [])
const continueReading = computed(() => hydrated.value ? history.value[0] : null)
const stageCount = (name: string) => meta.value?.stages.find((stage) => stage.name === name)?.count || 0

const siteUrl = String(useRuntimeConfig().public.siteUrl).replace(/\/$/, '')
const homeUrl = `${siteUrl}/`
const ogImage = `${siteUrl}/og-default.jpg`
const seoTitle = computed(() => meta.value
  ? `教材文库 · ${meta.value.totalBooks} 册中文教材在线阅读与下载`
  : '教材文库 · 中文教材数字馆')
const seoDescription = computed(() => {
  const totalBooks = meta.value?.totalBooks || 0
  const totalPages = (meta.value?.totalPages || 0).toLocaleString()
  return totalBooks
    ? `系统整理小学、初中、高中与大学中文教材，馆藏 ${totalBooks} 册、${totalPages} 页，按学段、学科、年级与版本分类，支持在线阅读与 PDF 下载。`
    : '系统整理小学、初中、高中与大学中文教材，支持在线阅读和本地下载。'
})
useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogUrl: homeUrl,
  ogType: 'website',
  ogImage,
  ogImageAlt: '教材文库 · 中文教材数字馆',
  twitterCard: 'summary_large_image',
})
useHead({
  link: [{ rel: 'canonical', href: homeUrl }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: '教材文库',
      alternateName: '中文教材数字馆',
      url: homeUrl,
      inLanguage: 'zh-CN',
      description: seoDescription.value,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${siteUrl}/browse?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    }),
  }],
})
</script>

<template>
  <div>
    <section class="relative overflow-hidden border-b border-border/60">
      <div class="pointer-events-none absolute right-[7%] top-20 hidden vertical-text font-display text-sm tracking-[0.5em] text-primary/25 xl:block">
        立身以立学为先 · 立学以读书为本
      </div>
      <div class="mx-auto grid max-w-[1440px] items-center gap-12 px-6 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-24">
        <div class="relative z-10">
          <div class="mb-7 flex items-center gap-3 text-xs font-medium tracking-[0.25em] text-primary">
            <span class="h-px w-9 bg-primary" />开放 · 免费 · 系统整理
          </div>
          <h1 class="max-w-2xl font-display text-[2.8rem] font-bold leading-[1.22] tracking-tight sm:text-6xl lg:text-[4.25rem]">
            一座安静的<br><span class="text-primary">中文教材馆</span>
          </h1>
          <p class="mt-7 max-w-lg text-[15px] leading-8 text-muted-foreground sm:text-base">
            从小学课堂到大学专业，把散落的教材重新归档。无需注册，不受打扰，找到那一册，便开始阅读。
          </p>
          <div class="mt-9 flex flex-wrap gap-3">
            <Button as-child size="lg" class="h-12 rounded-[4px] px-6">
              <NuxtLink to="/browse">进入书库<ArrowRight class="ml-2 size-4" /></NuxtLink>
            </Button>
            <Button as-child size="lg" variant="outline" class="h-12 rounded-[4px] bg-card/60 px-6">
              <a href="https://pan.quark.cn/s/ada996a9c190" target="_blank" rel="noreferrer">下载全部教材<ExternalLink class="ml-2 size-4" /></a>
            </Button>
            <Button v-if="continueReading" as-child size="lg" variant="outline" class="h-12 rounded-[4px] bg-card/60 px-6">
              <NuxtLink :to="`/read/${continueReading.bookId}?page=${continueReading.page}`">
                继续阅读 · 第 {{ continueReading.page }} 页
              </NuxtLink>
            </Button>
          </div>
          <dl class="mt-12 flex max-w-lg divide-x divide-border border-y border-border/70 py-5">
            <div class="flex-1 pr-5">
              <dt class="text-xs text-muted-foreground">馆藏教材</dt>
              <dd class="mt-1 font-display text-2xl font-semibold">{{ meta?.totalBooks || 0 }}<span class="ml-1 text-xs font-normal text-muted-foreground">册</span></dd>
            </div>
            <div class="flex-1 px-5">
              <dt class="text-xs text-muted-foreground">收录页数</dt>
              <dd class="mt-1 font-display text-2xl font-semibold">{{ (meta?.totalPages || 0).toLocaleString() }}<span class="ml-1 text-xs font-normal text-muted-foreground">页</span></dd>
            </div>
            <div class="flex-1 pl-5">
              <dt class="text-xs text-muted-foreground">本地资源</dt>
              <dd class="mt-1 font-display text-2xl font-semibold">{{ formatBytes(meta?.totalSize || 0) }}</dd>
            </div>
          </dl>
        </div>

        <div class="relative mx-auto w-full max-w-xl lg:mx-0">
          <div class="absolute -inset-5 rotate-1 rounded-[4px] border border-primary/15 bg-secondary/35" />
          <div class="relative border border-border/70 bg-card/65 p-6 shadow-[0_24px_70px_-40px_rgba(45,30,15,0.5)] sm:p-9">
            <div class="mb-7 flex items-center justify-between border-b border-border/70 pb-4">
              <div>
                <p class="text-[10px] tracking-[0.25em] text-muted-foreground">COLLECTION SELECTION</p>
                <p class="mt-1 font-display text-lg font-semibold">馆藏撷英</p>
              </div>
              <span class="flex size-9 items-center justify-center rounded-[3px] bg-primary font-display text-sm text-primary-foreground">藏</span>
            </div>
            <div class="grid grid-cols-3 items-start gap-3 sm:gap-5">
              <BookCover
                v-for="(book, index) in featured"
                :key="book.id"
                :book="book"
                eager
                :class="['book-shadow transition-transform duration-500 hover:-translate-y-2', index === 1 && 'translate-y-6']"
              />
            </div>
            <p class="mb-1 mt-10 text-center text-xs tracking-[0.18em] text-muted-foreground">真实教材封面 · 本地自动生成</p>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
      <div class="mb-9 flex items-end justify-between">
        <div>
          <p class="mb-2 text-xs tracking-[0.24em] text-primary">BROWSE BY STAGE</p>
          <h2 class="font-display text-3xl font-bold">按学段查阅</h2>
        </div>
        <NuxtLink to="/browse" class="hidden items-center gap-2 text-sm text-muted-foreground hover:text-primary sm:flex">全部教材<ArrowUpRight class="size-4" /></NuxtLink>
      </div>
      <div class="grid gap-px overflow-hidden border border-border/70 bg-border/70 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="stage in stages"
          :key="stage.name"
          :to="{ path: '/browse', query: { stage: stage.name } }"
          class="group relative bg-card/75 p-6 transition-colors hover:bg-card"
        >
          <div class="flex items-start justify-between">
            <component :is="stage.icon" class="size-6 text-primary/80" stroke-width="1.5" />
            <span class="font-display text-xs italic text-muted-foreground/50">{{ stage.index }}</span>
          </div>
          <h3 class="mt-7 font-display text-xl font-semibold group-hover:text-primary">{{ stage.name }}</h3>
          <p class="mt-2 text-xs text-muted-foreground">{{ stage.note }}</p>
          <div class="mt-6 flex items-center justify-between border-t border-border/60 pt-4 text-xs">
            <span :class="stageCount(stage.name) ? 'text-muted-foreground' : 'text-muted-foreground/50'">
              {{ stageCount(stage.name) ? `${stageCount(stage.name)} 册馆藏` : '等待收录' }}
            </span>
            <ArrowUpRight class="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
        </NuxtLink>
      </div>
    </section>

    <section class="border-y border-border/60 bg-card/30">
      <div class="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
        <div class="mb-9 flex items-end justify-between">
          <div>
            <p class="mb-2 text-xs tracking-[0.24em] text-primary">RECENTLY ARCHIVED</p>
            <h2 class="font-display text-3xl font-bold">新近入藏</h2>
          </div>
          <NuxtLink to="/browse" class="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">查看全部<ArrowRight class="size-4" /></NuxtLink>
        </div>
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
          <BookCard v-for="book in latest?.items.slice(0, 8)" :key="book.id" :book="book" show-favorite />
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-[1440px] px-6 py-16 lg:px-10 lg:py-20">
      <div class="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
        <div>
          <p class="mb-2 text-xs tracking-[0.24em] text-primary">READING EXPERIENCE</p>
          <h2 class="font-display text-3xl font-bold leading-snug">不只是妥善存放，<br>更要方便阅读。</h2>
          <p class="mt-5 text-sm leading-7 text-muted-foreground">一座真正属于读者的书库，应当让查找与阅读同样简单。</p>
        </div>
        <div class="grid gap-8 sm:grid-cols-3">
          <div class="border-t-2 border-primary/50 pt-5">
            <Search class="size-5 text-primary" stroke-width="1.5" />
            <h3 class="mt-4 font-display font-semibold">多维检索</h3>
            <p class="mt-2 text-xs leading-6 text-muted-foreground">按学段、学科、年级与版本快速筛选，关键词随时触达。</p>
          </div>
          <div class="border-t-2 border-primary/50 pt-5">
            <Bookmark class="size-5 text-primary" stroke-width="1.5" />
            <h3 class="mt-4 font-display font-semibold">进度留痕</h3>
            <p class="mt-2 text-xs leading-6 text-muted-foreground">自动记住阅读页码，收藏与历史只保留在你的浏览器。</p>
          </div>
          <div class="border-t-2 border-primary/50 pt-5">
            <Smartphone class="size-5 text-primary" stroke-width="1.5" />
            <h3 class="mt-4 font-display font-semibold">随处可读</h3>
            <p class="mt-2 text-xs leading-6 text-muted-foreground">桌面与移动端自适应，支持目录、缩放、全屏和连续滚动。</p>
          </div>
        </div>
      </div>
      <div class="mt-14 flex flex-wrap items-center gap-2 border-t border-border/70 pt-7">
        <MousePointer2 class="mr-2 size-4 text-primary" />
        <span class="mr-3 text-xs text-muted-foreground">热门学科</span>
        <NuxtLink
          v-for="subject in meta?.subjects.slice(0, 8)"
          :key="subject.name"
          :to="{ path: '/browse', query: { subject: subject.name } }"
          class="rounded-full border border-border/80 bg-card/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          {{ subject.name }} <span class="ml-1 opacity-60">{{ subject.count }}</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
