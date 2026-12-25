<template>
  <NuxtLink to="/" class="group inline-flex items-center gap-3" aria-label="教材文库首页">
    <svg
      viewBox="0 0 48 48"
      class="size-10 shrink-0 transition-transform duration-200 group-hover:-rotate-3"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="48" height="48" rx="8" fill="var(--primary)" />
      <path d="M23.3 15.4 C19.4 12.2 14.6 11.6 10.4 12.9 L10.4 31.7 C14.6 30.4 19.4 31 23.3 34.2 Z" fill="var(--primary-foreground)" />
      <path d="M24.7 15.4 C28.6 12.2 33.4 11.6 37.6 12.9 L37.6 31.7 C33.4 30.4 28.6 31 24.7 34.2 Z" fill="var(--primary-foreground)" />
      <path
        d="M14.6 20.2H20.2M14.6 24.4H20.2M14.6 28.6H20.2M27.6 25.8H33.2M27.6 29.8H33.2"
        stroke="var(--primary)"
        stroke-opacity="0.2"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      <path d="M26.5 11.4H30.3V23.8L28.4 21.6L26.5 23.8Z" fill="#DFA94F" />
    </svg>
    <span class="flex flex-col">
      <span class="font-display text-xl font-bold tracking-[0.16em]">教材文库</span>
      <span class="text-[8px] font-medium tracking-[0.23em] text-muted-foreground">TEXTBOOK ARCHIVE</span>
    </span>
  </NuxtLink>
</template>
