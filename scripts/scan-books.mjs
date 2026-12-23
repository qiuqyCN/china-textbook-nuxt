import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  process.loadEnvFile(path.join(projectRoot, '.env'))
} catch {
  // No .env file; rely on shell environment variables.
}
const booksDir = path.resolve(process.env.NUXT_BOOKS_DIR || process.env.BOOKS_DIR || 'I:\\textbook\\ChinaTextbook')
const dataDir = path.resolve(projectRoot, process.env.NUXT_DATA_DIR || '.data')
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
  console.error('请通过 NUXT_BOOKS_DIR（或 BOOKS_DIR）环境变量指定 ChinaTextbook 的本地目录。')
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

const ignoredDirectories = new Set(['学数学最重要的刷习题在这里'])

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === '.cache' || entry.name.startsWith('.')) continue
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue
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

function detectStage(segment) {
  const s = segment || ''
  if (/小学|全套小学/.test(s)) return '小学'
  if (/初中|初级中学|七年纪|八年级|九年级/.test(s)) return '初中'
  if (/高中|高级中学|高一|高二|高三/.test(s)) return '高中'
  if (/大学|高等教育|高等数学|概率论/.test(s)) return '大学'
  return s || '其他'
}

function cleanSubject(segment) {
  return (segment || '')
    .replace(/^\d+\s*/, '')       // 去掉编号前缀，如 "01小学语文" → "小学语文"
    .replace(/^全套/, '')          // "全套小学教材" 类
    .replace(/教材$/, '')
    .replace(/电子课本$/, '')
    .trim() || '其他'
}

function parseMetadata(logicalPath) {
  const relative = normalizePath(path.relative(booksDir, logicalPath))
  const segments = relative.split('/')
  const originalTitle = path.basename(logicalPath, '.pdf').normalize('NFKC')

  // 检测 stage：可能在第一级，也可能需要遍历所有段
  let stage = '其他'
  for (const segment of segments) {
    const detected = detectStage(segment)
    if (detected !== '其他') { stage = detected; break }
  }
  // 兜底：如果文件名里有年级，说明是基础教育
  if (stage === '其他' && /[一二三四五六七八九]年级/.test(originalTitle)) {
    stage = '小学'
  }

  // subject：从文件名和目录中提取
  const subjectHints = ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理', '体育', '音乐', '美术', '书法', '信息技术', '科学', '道德与法治']
  let subject = '其他'
  for (const hint of subjectHints) {
    if (originalTitle.includes(hint)) { subject = hint; break }
  }
  if (subject === '其他') {
    for (const segment of segments) {
      const cleaned = cleanSubject(segment)
      if (cleaned && cleaned !== segment && !/[一二三四五六七八九]年级|高[一二三]/.test(cleaned)) {
        // 跳过 stage / 版本段，只保留学科段
        if (detectStage(segment) === '其他') {
          subject = cleaned
          break
        }
      }
    }
    // 最后兜底：取第一个非 stage、非版本的目录段
    if (subject === '其他') {
      for (const segment of segments) {
        if (detectStage(segment) === '其他' && !/人民|北京|冀教|苏教|北师大|沪教|青岛|西南|大连|外研|译林|人教|教科|沪|鲁|辽|晋|桂|川|闽|湘|粤|浙|安徽/iu.test(segment)) {
          subject = cleanSubject(segment)
          break
        }
      }
    }
  }

  const directories = segments.slice(1, -1)
  const gradeText = [...directories, originalTitle].join(' ')
  const gradeMatch = gradeText.match(/高[一二三]|[一二三四五六七八九]年级/)
  const grade = stage === '大学' ? '大学' : (gradeMatch?.[0] || '其他')
  const semester = originalTitle.match(/上册|下册|全一册/)?.[0] || '其他'

  // publisher：取最后一个目录段中最像版本的
  const publishers = ['人教版', '冀教版', '苏教版', '北师大版', '北京版', '沪教版', '青岛版', '西南大学版', '译林版', '外研版', '湘教版', '湘少版', '粤教版', '粤人版', '闽教版', '川教版', '教科版', '接力版', '辽师大版', '重大版', '陕旅版', '鲁科版']
  let publisher = '未标注版本'
  let versionDirectory = ''
  for (let i = segments.length - 2; i >= 0; i--) {
    const seg = segments[i]
    if (publishers.some((p) => seg.includes(p))) {
      publisher = seg.split(/[-—]/)[0]
      versionDirectory = seg
      break
    }
  }
  // 再从文件名里搜一次
  if (publisher === '未标注版本') {
    const fileMatch = originalTitle.match(/【(.+?)】/)
    if (fileMatch) publisher = fileMatch[1].split(/[-—]/)[0]
  }

  const isFiveFour = /五[•·・\- ]?四|五四/.test(relative) || /五[•·・\- ]?四|五四/.test(originalTitle)
  const stageGroup = stage
  const displayStage = isFiveFour && (stage === '小学' || stage === '初中') ? `${stage}（五•四学制）` : stage

  return {
    title: cleanTitle(originalTitle),
    originalTitle,
    stage: displayStage,
    stageGroup,
    system: stage === '大学' ? '高等教育' : (isFiveFour ? '五·四学制' : '六·三学制'),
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
        const RENDER_SCALE = 2
        const TARGET_WIDTH = 600
        const viewport = page.getViewport({ scale: RENDER_SCALE })
        const canvas = canvasTools.createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
        const context = canvas.getContext('2d')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        await page.render({ canvas, canvasContext: context, viewport }).promise
        const aspect = canvas.height / canvas.width
        const outCanvas = canvasTools.createCanvas(TARGET_WIDTH, Math.round(TARGET_WIDTH * aspect))
        const outCtx = outCanvas.getContext('2d')
        outCtx.fillStyle = '#ffffff'
        outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height)
        outCtx.imageSmoothingEnabled = true
        outCtx.imageSmoothingQuality = 'high'
        outCtx.drawImage(canvas, 0, 0, outCanvas.width, outCanvas.height)
        await writeFile(coverPath, outCanvas.toBuffer('image/jpeg', { quality: 0.95 }))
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

// 第一阶段：收集元数据和文件信息（stat 可并发）
const tasks = []
for (const [logicalPath, filesInGroup] of groups) {
  filesInGroup.sort((a, b) => a.partNumber - b.partNumber)
  const statResults = await Promise.all(filesInGroup.map((f) => stat(f.path)))
  const parts = filesInGroup.map((f, i) => ({
    path: normalizePath(path.relative(booksDir, f.path)),
    size: statResults[i].size,
    modifiedAt: statResults[i].mtime.toISOString(),
  }))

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

  tasks.push({ logicalPath, metadata, parts, size, modifiedAt, relativePath, id, coverPath, outlinePath, canReuse, previous })
}

// 第二阶段：分批并发处理 inspectPdf
const CONCURRENCY = Math.max(1, Number(process.env.SCAN_CONCURRENCY) || 8)
let pdfjs, canvasTools
async function ensurePdfDependencies() {
  if (!pdfjs) {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    if (withCovers) {
      canvasTools = await import('@napi-rs/canvas')
      Object.assign(globalThis, { DOMMatrix: canvasTools.DOMMatrix, ImageData: canvasTools.ImageData, Path2D: canvasTools.Path2D })
    }
  }
  return { pdfjs, canvasTools }
}
async function inspectOne(task) {
  if (task.canReuse) {
    reused += 1
    return {
      ...task,
      details: { pages: task.previous.pages, cover: existsSync(task.coverPath) ? task.previous.cover : null, hasOutline: existsSync(task.outlinePath) && task.previous.hasOutline },
      status: '缓存',
    }
  }
  await ensurePdfDependencies()
  const details = await inspectPdf({ id: task.id, parts: task.parts }, task.coverPath, task.outlinePath)
  return { ...task, details, status: `${details.pages || '?'} 页${details.cover ? ' · 封面' : ''}` }
}

// 分批执行
const results = []
for (let i = 0; i < tasks.length; i += CONCURRENCY) {
  const batch = tasks.slice(i, i + CONCURRENCY)
  const settled = await Promise.allSettled(batch.map((t) => inspectOne(t)))
  for (let j = 0; j < settled.length; j++) {
    const r = settled[j]
    processed += 1
    if (r.status === 'fulfilled') {
      const v = r.value
      results.push({
        id: v.id,
        ...v.metadata,
        parts: v.parts.map(({ path: partPath, size: partSize }) => ({ path: partPath, size: partSize })),
        size: v.size,
        modifiedAt: v.modifiedAt,
        ...v.details,
      })
      console.log(`[${processed}/${groups.size}] ${v.status} · ${v.metadata.originalTitle}`)
    } else {
      console.error(`[${processed}/${groups.size}] 处理失败 · ${batch[j].metadata.originalTitle}：${r.reason?.message || r.reason}`)
    }
  }
}
books.push(...results)

books.sort((a, b) => a.stageGroup.localeCompare(b.stageGroup, 'zh-CN')
  || a.subject.localeCompare(b.subject, 'zh-CN')
  || a.gradeOrder - b.gradeOrder
  || a.title.localeCompare(b.title, 'zh-CN'))

const catalog = { version: 1, generatedAt: new Date().toISOString(), books }
await writeFile(path.join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2))
console.log(`\n索引完成：${books.length} 本，复用 ${reused} 本缓存。`)
console.log(`索引文件：${path.join(dataDir, 'catalog.json')}`)
