<script setup lang="ts">
import { Heart } from '@lucide/vue'
import type { PublicBook } from '~~/shared/types/book'

const props = withDefaults(defineProps<{
  book: PublicBook
  horizontal?: boolean
  showFavorite?: boolean
}>(), { horizontal: false, showFavorite: false })

const { favorites, toggleFavorite } = useLibrary()
const favorite = computed(() => favorites.value.includes(props.book.id))
</script>

<template>
  <Card :class="horizontal ? 'group relative flex-row gap-4 border-border/80 bg-card/80 p-3 transition-colors hover:border-primary/50' : 'group relative h-full flex-col gap-0 border-border/80 bg-card/80 p-3 transition-all hover:-translate-y-1 hover:border-primary/50'">
    <NuxtLink :to="`/book/${book.id}`" :class="horizontal ? 'flex min-w-0 flex-1 gap-4' : 'block'">
      <BookCover :book="book" :class="horizontal ? 'w-20 sm:w-24' : 'book-shadow'" />
      <div :class="horizontal ? 'min-w-0 flex-1 py-1' : 'px-1 pb-1 pt-4'">
        <div class="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" class="rounded-[3px] px-1.5 font-normal">{{ book.subject }}</Badge>
          <span class="text-[11px] text-muted-foreground">{{ book.publisher }}</span>
        </div>
        <h3 class="line-clamp-2 font-display text-[15px] font-semibold leading-relaxed group-hover:text-primary">
          {{ book.title }}
        </h3>
        <p class="mt-2 text-xs text-muted-foreground">{{ bookLocation(book) }}</p>
        <p v-if="book.pages" class="mt-1 text-[11px] text-muted-foreground/75">{{ book.pages }} 页 · {{ formatBytes(book.size) }}</p>
      </div>
    </NuxtLink>
    <Button
      v-if="showFavorite"
      variant="ghost"
      size="icon"
      class="absolute right-4 top-4 z-10 size-8 bg-card/85 backdrop-blur-sm"
      :aria-label="favorite ? '取消收藏' : '收藏教材'"
      @click="toggleFavorite(book.id)"
    >
      <Heart :class="['size-4', favorite && 'fill-primary text-primary']" />
    </Button>
  </Card>
</template>
