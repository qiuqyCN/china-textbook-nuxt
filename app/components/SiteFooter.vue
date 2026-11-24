<script setup lang="ts">
import { ExternalLink, LibraryBig } from '@lucide/vue'
</script>

<template>
  <footer class="mt-24 border-t border-border/70 bg-card/35">
    <div class="mx-auto grid max-w-[1440px] gap-8 px-6 py-10 sm:grid-cols-[1fr_auto] lg:px-10">
      <div>
        <div class="flex items-center gap-2 font-display text-lg font-semibold"><LibraryBig class="size-5 text-primary" />教材文库</div>
        <p class="mt-3 max-w-xl text-xs leading-6 text-muted-foreground">
          教材资源整理自 ChinaTextbook 开源项目，版权归原出版方所有。本站仅供个人学习与交流使用，请勿用于商业用途。
        </p>
      </div>
      <div class="flex flex-col items-start gap-3 text-xs text-muted-foreground sm:items-end">
        <a href="https://github.com/TapXWorld/ChinaTextbook" target="_blank" rel="noreferrer" class="inline-flex items-center gap-2 hover:text-primary">
          <ExternalLink class="size-4" />资源来源仓库
        </a>
        <span>本地书库 · 无需注册 · 打开即读</span>
      </div>
    </div>
  </footer>
</template>
