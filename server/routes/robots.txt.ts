import { setResponseHeader } from 'h3'

export default defineEventHandler((event) => {
  const { public: { siteUrl } } = useRuntimeConfig(event)
  const base = String(siteUrl).replace(/\/$/, '')
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /api/covers/',
    'Disallow: /api/files/',
    'Disallow: /api/books',
    'Disallow: /api/meta',
    'Disallow: /read/',
    'Disallow: /shelf',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
})
