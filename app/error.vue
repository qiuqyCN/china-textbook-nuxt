<script setup lang="ts">
import type { NuxtError } from '#app'
import { ArrowLeft, BookOpen, Compass } from '@lucide/vue'

const props = defineProps<{ error: NuxtError }>()

const statusCode = computed(() => props.error?.statusCode || 500)
const isNotFound = computed(() => statusCode.value === 404)
const title = computed(() => isNotFound.value ? '这一页不在馆藏中' : '书库暂时无法访问')
const description = computed(() => {
  if (isNotFound.value) return '链接可能已经失效，或者这本教材已从目录中移除。'
  return '服务遇到了一点问题，请稍后再试；如果持续出现，可以返回首页重新进入。'
})

function goHome() {
  clearError({ redirect: '/' })
}

function goBrowse() {
  clearError({ redirect: '/browse' })
}

useHead({
  title: `${statusCode.value} · ${title.value} · 教材文库`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})
</script>

<template>
  <NuxtLayout>
    <section class="mx-auto flex min-h-[62vh] max-w-[1360px] flex-col items-center justify-center px-6 py-20 text-center">
      <p class="text-xs tracking-[0.24em] text-primary">{{ isNotFound ? 'NOT IN COLLECTION' : 'SERVICE UNAVAILABLE' }}</p>
      <p class="mt-5 font-display text-7xl font-bold leading-none text-primary sm:text-8xl">{{ statusCode }}</p>
      <h1 class="mt-7 font-display text-2xl font-bold sm:text-3xl">{{ title }}</h1>
      <p class="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{{ description }}</p>
      <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" class="h-11 rounded-[4px] px-5" @click="goHome">
          <ArrowLeft class="mr-2 size-4" />返回首页
        </Button>
        <Button size="lg" variant="outline" class="h-11 rounded-[4px] bg-card/60 px-5" @click="goBrowse">
          <BookOpen class="mr-2 size-4" />浏览教材
        </Button>
      </div>
      <p v-if="!isNotFound" class="mt-8 inline-flex items-center gap-2 text-xs text-muted-foreground">
        <Compass class="size-4" />可尝试刷新页面或稍后重试
      </p>
    </section>
  </NuxtLayout>
</template>
