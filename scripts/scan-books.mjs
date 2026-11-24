import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const booksDir = path.resolve(process.env.BOOKS_DIR || path.join(projectRoot, '../textbook/ChinaTextbook'))
const dataDir = path.join(projectRoot, '.data')
const coversDir = path.join(dataDir, 'covers')
const outlinesDir = path.join(dataDir, 'outlines')
const force = process.argv.includes('--force')
const withCovers = !process.argv.includes('--no-covers')

const gradeOrder = {
  一年级: 1, 二年级: 2, 三年级: 3, 四年级: 4, 五年级: 5, 六年级: 6,
  七年级: 7, 八年级: 8, 九年级: 9, 高一: 10, 高二: 11, 高三: 12,
  大学: 20, 其他: 99,
}

if (!existsSync(booksDir)) {
  console.error(`教材目录不存在：${booksDir}`)
  console.error('请通过 BOOKS_DIR 环境变量指定 ChinaTextbook 的本地目录。')
  process.exit(1)
}

await Promise.all([
  mkdir(dataDir, { recursive: true }),
  mkdir(coversDir, { recursive: true }),
  mkdir(outlinesDir, { recursive: true }),
])

let previousBooks = new Map()
try {
  const previous = JSON.parse(await readFile(path.join(dataDir, 'catalog.json'), 'utf8'))
  previousBooks = new Map(previous.books.map((book) => [book.relativePath, book]))
} catch {
  // First scan.
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === '.cache' || entry.name.startsWith('.')) continue
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await collectFiles(absolutePath))
    } else if (entry.isFile() && /\.pdf(?:\.\d+)?$/i.test(entry.name)) {
      files.push(absolutePath)
    }
  }
  return files
}

function normalizePath(value) {
  return value.split(path.sep).join('/')
}

function cleanTitle(value) {
  return value
    .normalize('NFKC')
    .replace(/^(义务教育教科书|普通高中教科书)\s*[·•]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseMetadata(logicalPath) {
  const relative = normalizePath(path.relative(booksDir, logicalPath))
  const segments = relative.split('/')
  const stage = segments[0] || '其他'
  const subject = segments[1] || '其他'
  const originalTitle = path.basename(logicalPath, '.pdf').normalize('NFKC')
  const directories = segments.slice(2, -1)
  const gradeText = [...directories, originalTitle].join(' ')
  const gradeMatch = gradeText.match(/高[一二三]|[一二三四五六七八九]年级/)
  const grade = stage === '大学' ? '大学' : (gradeMatch?.[0] || '其他')
  const semester = originalTitle.match(/上册|下册|全一册/)?.[0] || '其他'
  const versionDirectory = directories.find((directory) => !/^(?:高[一二三]|[一二三四五六七八九]年级)$/.test(directory))
  const publisher = versionDirectory?.split(/[-—]/)[0] || '未标注版本'
  const stageGroup = stage.replace(/（.*）/, '')

  return {
    title: cleanTitle(originalTitle),
    originalTitle,
    stage,
    stageGroup,
    system: stageGroup === '大学' ? '高等教育' : (stage.includes('五') ? '五·四学制' : '六·三学制'),
    subject,
    grade,
    gradeOrder: gradeOrder[grade] || 99,
    semester,
    publisher,
    edition: versionDirectory || publisher,
    relativePath: relative,
  }
}

function simplifyOutline(items) {
  if (!items?.length) return []
  return items.map((item) => ({
    title: String(item.title || '未命名章节').trim(),
    items: simplifyOutline(item.items),
  }))
}

async function inspectPdf(book, coverPath, outlinePath) {
  let pdfjs
  let canvasTools
  try {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    if (withCovers) {
      canvasTools = await import('@napi-rs/canvas')
      Object.assign(globalThis, {
        DOMMatrix: canvasTools.DOMMatrix,
        ImageData: canvasTools.ImageData,
        Path2D: canvasTools.Path2D,
      })
    }
  } catch (error) {
    console.warn(`PDF 解析组件加载失败：${error.message}`)
    return { pages: 0, cover: null, hasOutline: false }
  }

  let document
  let loadingTask
  try {
    const chunks = await Promise.all(book.parts.map((part) => readFile(path.join(booksDir, part.path))))
    const data = Buffer.concat(chunks)
    loadingTask = pdfjs.getDocument({
      data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    })
    document = await loadingTask.promise
    const pages = document.numPages
    let cover = null
    let hasOutline = false

    try {
      const outline = simplifyOutline(await document.getOutline())
      hasOutline = outline.length > 0
      if (hasOutline) await writeFile(outlinePath, JSON.stringify(outline))
    } catch {
      // Some PDFs have malformed outlines; reading the document still works.
    }

    if (withCovers && canvasTools) {
      try {
        const page = await document.getPage(1)
        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(480 / baseViewport.width, 720 / baseViewport.height)
        const viewport = page.getViewport({ scale })
        const canvas = canvasTools.createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
        const context = canvas.getContext('2d')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvas, canvasContext: context, viewport }).promise
        await writeFile(coverPath, canvas.toBuffer('image/jpeg', 0.86))
        cover = `${book.id}.jpg`
        page.cleanup()
      } catch (error) {
        console.warn(`  封面生成失败：${error.message}`)
      }
    }

    return { pages, cover, hasOutline }
  } catch (error) {
    console.warn(`  PDF 解析失败：${error.message}`)
    return { pages: 0, cover: null, hasOutline: false }
  } finally {
    if (loadingTask) await loadingTask.destroy().catch(() => {})
  }
}

console.log(`扫描教材目录：${booksDir}`)
const files = await collectFiles(booksDir)
const groups = new Map()

for (const file of files) {
  const splitMatch = file.match(/\.pdf\.(\d+)$/i)
  const logicalPath = splitMatch ? file.slice(0, -(splitMatch[1].length + 1)) : file
  const partNumber = splitMatch ? Number(splitMatch[1]) : 0
  if (!groups.has(logicalPath)) groups.set(logicalPath, [])
  groups.get(logicalPath).push({ path: file, partNumber })
}

console.log(`发现 ${groups.size} 本教材（${files.length} 个文件），开始生成索引…`)
const books = []
let processed = 0
let reused = 0

for (const [logicalPath, filesInGroup] of groups) {
  filesInGroup.sort((a, b) => a.partNumber - b.partNumber)
  const parts = []
  for (const file of filesInGroup) {
    const fileStat = await stat(file.path)
    parts.push({
      path: normalizePath(path.relative(booksDir, file.path)),
      size: fileStat.size,
      modifiedAt: fileStat.mtime.toISOString(),
    })
  }

  const relativePath = normalizePath(path.relative(booksDir, logicalPath))
  const id = createHash('sha1').update(relativePath).digest('hex').slice(0, 12)
  const metadata = parseMetadata(logicalPath)
  const coverPath = path.join(coversDir, `${id}.jpg`)
  const outlinePath = path.join(outlinesDir, `${id}.json`)
  const modifiedAt = parts.map((part) => part.modifiedAt).sort().at(-1)
  const size = parts.reduce((total, part) => total + part.size, 0)
  const previous = previousBooks.get(relativePath)
  const canReuse = !force && previous && previous.size === size && previous.modifiedAt === modifiedAt
    && (previous.pages > 0 || previous.cover || previous.hasOutline)

  let details
  if (canReuse) {
    details = {
      pages: previous.pages,
      cover: existsSync(coverPath) ? previous.cover : null,
      hasOutline: existsSync(outlinePath) && previous.hasOutline,
    }
    reused += 1
  } else {
    details = await inspectPdf({ id, parts }, coverPath, outlinePath)
  }

  books.push({
    id,
    ...metadata,
    parts: parts.map(({ path: partPath, size: partSize }) => ({ path: partPath, size: partSize })),
    size,
    modifiedAt,
    ...details,
  })
  processed += 1
  const status = canReuse ? '缓存' : `${details.pages || '?'} 页${details.cover ? ' · 封面' : ''}`
  console.log(`[${processed}/${groups.size}] ${status} · ${metadata.originalTitle}`)
}

books.sort((a, b) => a.stageGroup.localeCompare(b.stageGroup, 'zh-CN')
  || a.subject.localeCompare(b.subject, 'zh-CN')
  || a.gradeOrder - b.gradeOrder
  || a.title.localeCompare(b.title, 'zh-CN'))

const catalog = { version: 1, generatedAt: new Date().toISOString(), books }
await writeFile(path.join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2))
console.log(`\n索引完成：${books.length} 本，复用 ${reused} 本缓存。`)
console.log(`索引文件：${path.join(dataDir, 'catalog.json')}`)
