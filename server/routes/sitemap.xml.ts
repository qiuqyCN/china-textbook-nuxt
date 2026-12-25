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
  const { books, generatedAt } = await getCatalog()
  const catalogDate = generatedAt?.slice(0, 10)

  const urls: Array<{
    loc: string
    lastmod?: string
    changefreq: string
    priority: string
    images?: Array<{ loc: string, title: string }>
  }> = [
    { loc: `${base}/`, lastmod: catalogDate, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/browse`, lastmod: catalogDate, changefreq: 'daily', priority: '0.9' },
    ...books.map((book) => ({
      loc: `${base}/book/${book.id}`,
      lastmod: book.modifiedAt?.slice(0, 10),
      changefreq: 'weekly',
      priority: '0.7',
      images: book.cover
        ? [{ loc: `${base}/api/covers/${encodeURIComponent(book.id)}`, title: book.title }]
        : undefined,
    })),
  ]

  const body = urls.map((item) => [
    '  <url>',
    `    <loc>${escapeXml(item.loc)}</loc>`,
    item.lastmod ? `    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : '',
    `    <changefreq>${item.changefreq}</changefreq>`,
    `    <priority>${item.priority}</priority>`,
    ...(item.images || []).map((image) => [
      '    <image:image>',
      `      <image:loc>${escapeXml(image.loc)}</image:loc>`,
      `      <image:title>${escapeXml(image.title)}</image:title>`,
      '    </image:image>',
    ].join('\n')),
    '  </url>',
  ].filter(Boolean).join('\n')).join('\n')

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`
})
