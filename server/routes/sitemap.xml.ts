import { setResponseHeader } from 'h3'
import { getCatalog } from '../utils/catalog'

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export default defineEventHandler(async (event) => {
  const { public: { siteUrl } } = useRuntimeConfig(event)
  const base = String(siteUrl).replace(/\/$/, '')
  const { books } = await getCatalog()

  const urls: Array<{ loc: string, lastmod?: string, changefreq: string, priority: string }> = [
    { loc: `${base}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/browse`, changefreq: 'daily', priority: '0.9' },
    ...books.map((book) => ({
      loc: `${base}/book/${book.id}`,
      lastmod: book.modifiedAt?.slice(0, 10),
      changefreq: 'weekly',
      priority: '0.7',
    })),
  ]

  const body = urls.map((item) => [
    '  <url>',
    `    <loc>${escapeXml(item.loc)}</loc>`,
    item.lastmod ? `    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : '',
    `    <changefreq>${item.changefreq}</changefreq>`,
    `    <priority>${item.priority}</priority>`,
    '  </url>',
  ].filter(Boolean).join('\n')).join('\n')

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
})
