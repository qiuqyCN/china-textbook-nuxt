<script setup lang="ts">
import { Moon, Sun } from '@lucide/vue'
import { useDark, useToggle } from '@vueuse/core'

const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'textbook-theme',
})
const toggle = useToggle(isDark)
</script>

<template>
  <Button variant="ghost" size="icon" aria-label="切换明暗主题" @click="toggle()">
    <Moon v-if="isDark" class="size-[18px]" />
    <Sun v-else class="size-[18px]" />
  </Button>
</template>
