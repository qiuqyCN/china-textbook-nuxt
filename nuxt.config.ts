import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

const devPort = Number(process.env.DEV_PORT) || 3001
const devHost = process.env.DEV_HOST || '0.0.0.0'
const devtoolsEnabled = process.env.DEVTOOLS_ENABLED !== 'false'
const allowedHosts = (process.env.DEV_ALLOWED_HOSTS || 'textbook.qiuyun.dev')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer: {
    port: devPort,
    host: devHost,   // 可选：允许局域网其他设备访问
  },
  modules: ['shadcn-nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: devtoolsEnabled },
  css: [
    '~/assets/css/tailwind.css',
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: '教材文库 · 中文教材数字馆',
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '256x256', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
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
    booksDir: process.env.NUXT_BOOKS_DIR || process.env.BOOKS_DIR || 'I:\\textbook\\ChinaTextbook',
    dataDir: resolve(process.cwd(), process.env.NUXT_DATA_DIR || '.data'),
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://textbook.qiuyun.dev',
      umamiScriptUrl: process.env.NUXT_PUBLIC_UMAMI_SCRIPT_URL || '',
      umamiWebsiteId: process.env.NUXT_PUBLIC_UMAMI_WEBSITE_ID || '',
    },
  },
  vite: {
    plugins: [
      tailwindcss(),
    ],
    server: {
      allowedHosts,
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
