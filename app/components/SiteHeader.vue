<script setup lang="ts">
import { BookMarked, Menu } from '@lucide/vue'

const route = useRoute()
const mobileOpen = ref(false)
const navigation = [
  { label: '首页', to: '/' },
  { label: '浏览教材', to: '/browse' },
  { label: '我的书架', to: '/shelf' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
    <div class="mx-auto flex h-[72px] max-w-[1440px] items-center gap-5 px-4 sm:px-6 lg:px-10">
      <BrandLogo class="mr-auto shrink-0" />
      <nav class="hidden items-center gap-1 md:flex">
        <NuxtLink
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          :class="[
            'rounded-md px-3 py-2 text-sm transition-colors hover:text-primary',
            route.path === item.to ? 'font-medium text-primary' : 'text-muted-foreground',
          ]"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>
      <Separator orientation="vertical" class="hidden h-5 md:block" />
      <GlobalSearch />
      <ThemeToggle />
      <Button as-child variant="ghost" size="icon" class="hidden sm:inline-flex">
        <NuxtLink to="/shelf" aria-label="我的书架"><BookMarked class="size-[18px]" /></NuxtLink>
      </Button>
      <Sheet v-model:open="mobileOpen">
        <SheetTrigger as-child>
          <Button variant="ghost" size="icon" class="md:hidden" aria-label="打开导航"><Menu class="size-5" /></Button>
        </SheetTrigger>
        <SheetContent class="w-72 bg-background">
          <SheetHeader>
            <SheetTitle><BrandLogo /></SheetTitle>
            <SheetDescription class="sr-only">网站导航</SheetDescription>
          </SheetHeader>
          <nav class="grid gap-2 px-4">
            <NuxtLink
              v-for="item in navigation"
              :key="item.to"
              :to="item.to"
              class="rounded-md px-4 py-3 font-display text-lg hover:bg-accent"
              @click="mobileOpen = false"
            >
              {{ item.label }}
            </NuxtLink>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  </header>
</template>
