import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    port: 3001,
    host: '0.0.0.0',   // 可选：允许局域网其他设备访问
  },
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
        { name: 'keywords', content: '中小学教材,电子课本,人教版教材,义务教育教科书,高中教材,大学教材,教材在线阅读,PDF教材下载' },
        { name: 'robots', content: 'index, follow' },
        { name: 'theme-color', content: '#f4f0e7' },
        { property: 'og:site_name', content: '教材文库' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'zh_CN' },
        { name: 'twitter:card', content: 'summary' },
      ],
    },
  },
  runtimeConfig: {
    booksDir: process.env.BOOKS_DIR || 'I:\\textbook\\ChinaTextbook',
    dataDir: resolve(process.cwd(), '.data'),
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://china-textbook.qiuyun.dev',
    },
  },
  vite: {
    plugins: [
      tailwindcss(),
    ],
    server: {
      allowedHosts: ['china-textbook.qiuyun.dev'],
    },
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
