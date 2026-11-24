<script setup lang="ts">
import { BookOpen } from '@lucide/vue'
import type { PublicBook } from '~~/shared/types/book'

const props = withDefaults(defineProps<{
  book: Pick<PublicBook, 'title' | 'subject' | 'coverUrl'>
  eager?: boolean
}>(), { eager: false })

const failed = ref(false)
const source = computed(() => failed.value ? null : props.book.coverUrl)
</script>

<template>
  <div class="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-[3px] bg-secondary">
    <img
      v-if="source"
      :src="source"
      :alt="`${book.title}封面`"
      :loading="eager ? 'eager' : 'lazy'"
      class="size-full object-cover object-top"
      @error="failed = true"
    >
    <div v-else :class="['flex size-full flex-col justify-between p-[9%]', subjectTone(book.subject)]">
      <div class="flex items-center justify-between border-b border-current/25 pb-2 text-[10px] tracking-[0.2em] opacity-80">
        <span>教材文库</span>
        <BookOpen class="size-3.5" />
      </div>
      <p class="font-display text-lg font-bold leading-snug">{{ book.title }}</p>
      <div class="h-px w-8 bg-current/60" />
    </div>
    <div class="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-black/10" />
  </div>
</template>
