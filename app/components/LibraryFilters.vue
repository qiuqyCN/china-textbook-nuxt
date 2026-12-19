<script setup lang="ts">
import { RotateCcw } from '@lucide/vue'
import type { BookFilters, LibraryMeta } from '~~/shared/types/book'

const props = defineProps<{
  modelValue: BookFilters
  meta: LibraryMeta | null | undefined
}>()
const emit = defineEmits<{ 'update:modelValue': [value: BookFilters] }>()

const fields = [
  { key: 'stage', label: '学段', source: 'stages' },
  { key: 'subject', label: '学科', source: 'subjects' },
  { key: 'grade', label: '年级', source: 'grades' },
  { key: 'publisher', label: '版本 / 出版社', source: 'publishers' },
] as const

const gradeSequence = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '七年级', '八年级', '九年级', '高一', '高二', '高三', '大学', '其他']
const activeCount = computed(() => Object.values(props.modelValue).filter((value) => value !== 'all').length)

function options(source: 'stages' | 'subjects' | 'grades' | 'publishers') {
  const values = props.meta?.[source] || []
  if (source === 'grades') return [...values].sort((a, b) => gradeSequence.indexOf(a.name) - gradeSequence.indexOf(b.name))
  return values
}

function setFilter(key: keyof BookFilters, value: string) {
  emit('update:modelValue', { ...props.modelValue, [key]: value || 'all' })
}

function reset() {
  emit('update:modelValue', { stage: 'all', subject: 'all', grade: 'all', semester: 'all', publisher: 'all' })
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <h2 class="font-display text-lg font-semibold">筛选索引</h2>
      <Button v-if="activeCount" variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" @click="reset">
        <RotateCcw class="mr-1 size-3" />清除 {{ activeCount }} 项
      </Button>
    </div>
    <div v-for="field in fields" :key="field.key" class="space-y-2">
      <label class="text-xs font-medium text-muted-foreground">{{ field.label }}</label>
      <Select :model-value="modelValue[field.key]" @update:model-value="setFilter(field.key, String($event))">
        <SelectTrigger class="w-full bg-card/70 shadow-none">
          <SelectValue :placeholder="`全部${field.label}`" />
        </SelectTrigger>
        <SelectContent class="max-h-72">
          <SelectItem value="all">全部{{ field.label }}</SelectItem>
          <SelectItem v-for="option in options(field.source)" :key="option.name" :value="option.name">
            <span class="flex w-full items-center justify-between gap-4">
              {{ option.name }}{{ ' ' }}<span class="text-xs text-muted-foreground">{{ option.count }}</span>
            </span>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div class="space-y-2">
      <label class="text-xs font-medium text-muted-foreground">册次</label>
      <Select :model-value="modelValue.semester" @update:model-value="setFilter('semester', String($event))">
        <SelectTrigger class="w-full bg-card/70 shadow-none"><SelectValue placeholder="全部册次" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部册次</SelectItem>
          <SelectItem value="上册">上册</SelectItem>
          <SelectItem value="下册">下册</SelectItem>
          <SelectItem value="全一册">全一册</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
</template>
