<script setup lang="ts">
import { ListTree } from '@lucide/vue'
import type { ReaderOutlineEntry } from '~~/shared/types/book'

defineProps<{ items: ReaderOutlineEntry[]; loading?: boolean }>()
const emit = defineEmits<{ select: [item: ReaderOutlineEntry] }>()
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="flex h-14 shrink-0 items-center gap-2 border-b border-white/10 px-4 text-sm text-white/75">
      <ListTree class="size-4" />章节目录
    </div>
    <div class="reader-scroll min-h-0 flex-1 overflow-y-auto p-3">
      <p v-if="loading && !items.length" class="px-3 py-10 text-center text-xs leading-6 text-white/40">目录加载中…</p>
      <p v-else-if="!items.length" class="px-3 py-10 text-center text-xs leading-6 text-white/40">本书没有章节书签<br>可使用顶部页码直接跳转</p>
      <button
        v-for="(item, index) in items"
        :key="`${item.title}-${index}`"
        class="block w-full rounded px-3 py-2.5 text-left text-xs leading-5 text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        :style="{ paddingLeft: `${12 + item.level * 14}px` }"
        @click="emit('select', item)"
      >
        {{ item.title }}
      </button>
    </div>
  </div>
</template>
