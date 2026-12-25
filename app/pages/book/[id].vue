<script setup lang="ts">
import { ArrowLeft, BookOpen, ChevronRight, Download, Heart, ListTree, Play, ScrollText } from '@lucide/vue'
import type { BookListResponse, BookOutlineItem, PublicBook } from '~~/shared/types/book'

const route = useRoute()
const id = String(route.params.id)
const { data: book, error } = await useFetch<PublicBook>(`/api/books/${id}`)
if (error.value) {
  throw createError({ statusCode: error.value.statusCode || 404, statusMessage: '未找到这本教材', fatal: true })
}
const { data: outline } = await useFetch<BookOutlineItem[]>(`/api/books/${id}/outline`)
const { data: relatedData } = await useFetch<BookListResponse>('/api/books', {
  query: { subject: book.value?.subject, limit: 7 },
})
const { favorites, progress, toggleFavorite } = useLibrary()

const favorite = computed(() => favorites.value.includes(id))
const savedProgress = computed(() => progress.value[id])
const related = computed(() => relatedData.value?.items.filter((item) => item.id !== id).slice(0, 4) || [])
const flatOutline = computed(() => {
  const result: Array<{ title: string, level: number }> = []
  const visit = (items: BookOutlineItem[], level: number) => items.forEach((item) => {
    result.push({ title: item.title, level })
    if (level < 2) visit(item.items, level + 1)
  })
  visit(outline.value || [], 0)
  return result
})
const readLink = computed(() => `/read/${id}${savedProgress.value?.page ? `?page=${savedProgress.value.page}` : ''}`)

const config = useRuntimeConfig()
const siteUrl = String(config.public.siteUrl).replace(/\/$/, '')
const bookUrl = computed(() => `${siteUrl}/book/${id}`)
const coverUrl = computed(() => {
  const cover = book.value?.coverUrl
  if (!cover) return undefined
  return /^https?:\/\//.test(cover) ? cover : `${siteUrl}${cover.startsWith('/') ? '' : '/'}${cover}`
})
const ogImage = computed(() => coverUrl.value || `${siteUrl}/og-default.jpg`)
const publisherLabel = computed(() => {
  const publisher = book.value?.publisher
  return publisher && publisher !== '未标注版本' ? publisher : ''
})
const editionLabel = computed(() => {
  const edition = book.value?.edition
  return edition && edition !== '未标注版本' && edition !== book.value?.publisher ? edition : ''
})
const seoTitle = computed(() => {
  const current = book.value
  if (!current) return '教材详情 · 教材文库'
  return `${current.title}${publisherLabel.value ? `（${publisherLabel.value}）` : ''}在线阅读 · 教材文库`
})
const seoDescription = computed(() => {
  const current = book.value
  if (!current) return '教材详情'
  const detail = [publisherLabel.value, editionLabel.value, `${current.grade}${current.semester}`].filter(Boolean).join('，')
  const pages = current.pages ? `共 ${current.pages} 页，` : ''
  return `${current.stage}${current.subject}《${current.title}》，${detail}，${pages}支持在线免费阅读与 PDF 下载。`
})
useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogType: 'book',
  ogUrl: bookUrl,
  ogImage,
  ogImageAlt: `${book.value?.title || '教材'}封面`,
  twitterCard: 'summary_large_image',
})
useHead({
  link: [{ rel: 'canonical', href: bookUrl.value }],
  script: book.value ? [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: book.value.title,
        alternateName: book.value.originalTitle,
        inLanguage: 'zh-CN',
        bookFormat: 'https://schema.org/EBook',
        bookEdition: editionLabel.value || publisherLabel.value || undefined,
        numberOfPages: book.value.pages || undefined,
        image: ogImage.value,
        url: bookUrl.value,
        description: seoDescription.value,
        educationalLevel: `${book.value.stage}${book.value.grade}`,
        dateModified: book.value.modifiedAt || undefined,
        publisher: publisherLabel.value
          ? { '@type': 'Organization', name: publisherLabel.value }
          : undefined,
        isAccessibleForFree: true,
        potentialAction: {
          '@type': 'ReadAction',
          target: `${siteUrl}/read/${id}`,
        },
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: '浏览教材', item: `${siteUrl}/browse` },
          { '@type': 'ListItem', position: 3, name: book.value.title, item: bookUrl.value },
        ],
      }),
    },
  ] : [],
})
</script>

<template>
  <div v-if="book" class="mx-auto max-w-[1360px] px-5 py-8 sm:px-6 lg:px-10 lg:py-12">
    <nav class="mb-8 flex items-center gap-2 text-xs text-muted-foreground" aria-label="面包屑">
      <NuxtLink to="/" class="hover:text-primary">首页</NuxtLink><ChevronRight class="size-3" />
      <NuxtLink to="/browse" class="hover:text-primary">浏览教材</NuxtLink><ChevronRight class="size-3" />
      <span class="line-clamp-1 text-foreground">{{ book.title }}</span>
    </nav>

    <div class="grid gap-10 lg:grid-cols-12 lg:gap-8">
      <div class="mx-auto w-56 sm:w-64 lg:col-span-3 lg:mx-0 lg:w-full">
        <BookCover :book="book" eager class="book-shadow" />
        <p class="mt-5 text-center text-[11px] leading-5 text-muted-foreground">封面由教材首页自动生成<br>内容以 PDF 原文为准</p>
      </div>

      <section class="lg:col-span-6 lg:px-4">
        <div class="flex flex-wrap items-center gap-2">
          <Badge class="rounded-[3px]">{{ book.stage }}</Badge>
          <Badge variant="secondary" class="rounded-[3px]">{{ book.subject }}</Badge>
          <Badge v-if="book.split" variant="outline" class="rounded-[3px] text-muted-foreground">分卷已自动接续</Badge>
        </div>
        <h1 class="mt-5 font-display text-3xl font-bold leading-snug sm:text-4xl">{{ book.title }}</h1>
        <p class="mt-3 text-sm text-muted-foreground">{{ book.edition }}</p>

        <div class="mt-7 grid grid-cols-3 border-y border-border/70 py-5">
          <div><p class="text-xs text-muted-foreground">年级 / 层次</p><p class="mt-1.5 font-display font-semibold">{{ book.grade }}</p></div>
          <div class="border-l pl-5"><p class="text-xs text-muted-foreground">册次</p><p class="mt-1.5 font-display font-semibold">{{ book.semester }}</p></div>
          <div class="border-l pl-5"><p class="text-xs text-muted-foreground">篇幅</p><p class="mt-1.5 font-display font-semibold">{{ book.pages || '未知' }}<span v-if="book.pages" class="ml-1 text-xs font-normal">页</span></p></div>
        </div>

        <div class="mt-7 flex flex-wrap gap-3">
          <Button as-child size="lg" class="h-11 rounded-[4px] px-5">
            <NuxtLink :to="readLink"><Play class="mr-2 size-4 fill-current" />{{ savedProgress ? `继续阅读 · 第 ${savedProgress.page} 页` : '开始阅读' }}</NuxtLink>
          </Button>
          <Button as-child size="lg" variant="outline" class="h-11 rounded-[4px] bg-card/60">
            <a :href="book.downloadUrl"><Download class="mr-2 size-4" />下载 PDF</a>
          </Button>
          <Button size="lg" variant="outline" class="h-11 rounded-[4px] bg-card/60" @click="toggleFavorite(book.id)">
            <Heart :class="['mr-2 size-4', favorite && 'fill-primary text-primary']" />{{ favorite ? '已收藏' : '收藏' }}
          </Button>
        </div>

        <div class="mt-9">
          <h2 class="flex items-center gap-2 font-display text-lg font-semibold"><ScrollText class="size-4 text-primary" />教材信息</h2>
          <dl class="mt-4 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            <div class="flex justify-between gap-4 border-b border-border/50 pb-3"><dt class="text-muted-foreground">所属学段</dt><dd>{{ book.stage }}</dd></div>
            <div class="flex justify-between gap-4 border-b border-border/50 pb-3"><dt class="text-muted-foreground">学制</dt><dd>{{ book.system }}</dd></div>
            <div class="flex justify-between gap-4 border-b border-border/50 pb-3"><dt class="text-muted-foreground">版本</dt><dd>{{ book.publisher }}</dd></div>
            <div class="flex justify-between gap-4 border-b border-border/50 pb-3"><dt class="text-muted-foreground">文件大小</dt><dd>{{ formatBytes(book.size) }}</dd></div>
            <div class="col-span-full flex justify-between gap-4 border-b border-border/50 pb-3"><dt class="shrink-0 text-muted-foreground">原始书名</dt><dd class="text-right text-xs leading-5">{{ book.originalTitle }}</dd></div>
          </dl>
        </div>
      </section>

      <aside class="lg:col-span-3">
        <Card class="gap-0 border-border/70 bg-card/60 py-0">
          <CardHeader class="border-b border-border/60 px-5 py-4">
            <CardTitle class="flex items-center gap-2 font-display text-base"><ListTree class="size-4 text-primary" />章节目录</CardTitle>
            <CardDescription v-if="flatOutline.length" class="text-xs">共 {{ flatOutline.length }} 个章节书签</CardDescription>
          </CardHeader>
          <CardContent class="max-h-[430px] overflow-y-auto px-3 py-3">
            <div v-if="!flatOutline.length" class="flex min-h-48 flex-col items-center justify-center px-5 text-center">
              <BookOpen class="size-7 text-muted-foreground/35" />
              <p class="mt-3 text-xs leading-6 text-muted-foreground">本书未提供章节书签<br>可在阅读器中直接跳页</p>
            </div>
            <div v-for="(item, index) in flatOutline.slice(0, 40)" v-else :key="`${item.title}-${index}`" :style="{ paddingLeft: `${item.level * 12}px` }" class="border-b border-border/40 px-2 py-2.5 text-xs leading-5 text-muted-foreground last:border-0">
              {{ item.title }}
            </div>
            <p v-if="flatOutline.length > 40" class="p-3 text-center text-[11px] text-muted-foreground">更多章节请进入阅读器查看</p>
          </CardContent>
        </Card>
      </aside>
    </div>

    <section v-if="related.length" class="mt-20 border-t border-border/70 pt-10">
      <div class="mb-6 flex items-center justify-between">
        <h2 class="font-display text-2xl font-bold">同学科教材</h2>
        <NuxtLink :to="{ path: '/browse', query: { subject: book.subject } }" class="text-xs text-muted-foreground hover:text-primary">查看全部 →</NuxtLink>
      </div>
      <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
        <BookCard v-for="item in related" :key="item.id" :book="item" />
      </div>
    </section>

    <Button as-child variant="ghost" class="mt-10 text-muted-foreground"><NuxtLink to="/browse"><ArrowLeft class="mr-2 size-4" />返回教材总览</NuxtLink></Button>
  </div>
</template>
