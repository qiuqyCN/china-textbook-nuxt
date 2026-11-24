import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['shadcn-nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: [
    '~/assets/css/tailwind.css',
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: '教材文库 · 中文教材数字馆',
      meta: [
        { name: 'description', content: '系统整理小学、初中、高中与大学中文教材，支持在线阅读和本地下载。' },
        { name: 'theme-color', content: '#f4f0e7' },
      ],
    },
  },
  runtimeConfig: {
    booksDir: process.env.BOOKS_DIR || resolve(process.cwd(), '../textbook/ChinaTextbook'),
    dataDir: resolve(process.cwd(), '.data'),
  },
  vite: {
    plugins: [
      tailwindcss(),
    ],
  },
  shadcn: {
    /**
     * Prefix for all the imported component.
     * @default "Ui"
     */
    prefix: '',
    /**
     * Directory that the component lives in.
     * Will respect the Nuxt aliases.
     * @link https://nuxt.com/docs/api/nuxt-config#alias
     * @default "@/components/ui"
     */
    componentDir: '@/components/ui'
  }
})
