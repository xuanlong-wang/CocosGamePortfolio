import './common.css'
import './resume.css'
import { mountHeader } from './header'
import { mountResumeCarousel } from './resume-carousel'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'

const viewport = document.querySelector<HTMLElement>('#pdf-page')!
const reader = document.querySelector<HTMLElement>('.resume-viewer')!
const notice = document.querySelector<HTMLElement>('.resume-notice')!
const message = document.querySelector<HTMLElement>('#pdf-status')!
const download = document.querySelector<HTMLAnchorElement>('.resume-download')!
const original = document.querySelector<HTMLAnchorElement>('.resume-original')!
const pageNumber = document.querySelector<HTMLElement>('#page-number')!
const retry = document.querySelector<HTMLButtonElement>('#pdf-retry')!
const previous = document.querySelector<HTMLButtonElement>('#page-prev')!
const next = document.querySelector<HTMLButtonElement>('#page-next')!
const smaller = document.querySelector<HTMLButtonElement>('#zoom-out')!
const larger = document.querySelector<HTMLButtonElement>('#zoom-in')!
const reset = document.querySelector<HTMLButtonElement>('#zoom-reset')!
const whole = document.querySelector<HTMLButtonElement>('#fit-page')!

const steps = [50, 75, 100, 125, 150, 175, 200, 250, 300]
// file:// cannot fetch a sibling file. The portable build embeds the same PDF
// for rendering and download. "打开原件" still points to the original file.
if (import.meta.env.MODE === 'portable') download.href = import.meta.env.PORTABLE_RESUME
let zoom = 100
let fitPage = false
let current = 1
let pdf: PDFDocumentProxy | undefined
let rendering: RenderTask | undefined
let latest = 0

// The system scrollbar can be hidden on macOS. Indicate how much of the
// paper remains below the fold without drawing anything over the document.
function updatePosition() {
  const { clientHeight, scrollHeight, scrollTop } = viewport
  const ratio = clientHeight / Math.max(1, scrollHeight)
  const overflow = scrollHeight - clientHeight
  reader.style.setProperty('--page-visible', (overflow > 1 ? clientHeight * ratio : 0) + 'px')
  reader.style.setProperty('--page-offset', Math.min(overflow, Math.max(0, scrollTop)) * ratio + 'px')
}

function updateControls() {
  previous.disabled = !pdf || current === 1
  next.disabled = !pdf || current === pdf.numPages
  smaller.disabled = !pdf || zoom <= steps[0]
  larger.disabled = !pdf || zoom >= steps[steps.length - 1]
  reset.disabled = !pdf
  whole.disabled = !pdf
  whole.setAttribute('aria-pressed', String(fitPage))
  whole.title = fitPage ? '恢复适合宽度' : '整页显示'
  reset.textContent = zoom + '%'
  pageNumber.textContent = pdf ? current + '  /  ' + pdf.numPages : ''
}

function unavailable() {
  void pdf?.destroy()
  pdf = undefined
  updateControls()
  viewport.replaceChildren()
  updatePosition()
  viewport.setAttribute('aria-busy', 'false')
  message.textContent = download.hidden
    ? '简历文件暂时无法访问，请查看在线简历。'
    : '当前浏览器无法预览，请打开原件或下载 PDF。'
  retry.hidden = notice.hidden = false
}

async function renderPage(newPage = false) {
  if (!pdf || !viewport.clientWidth || !viewport.clientHeight) return
  const request = ++latest
  rendering?.cancel()
  viewport.setAttribute('aria-busy', 'true')
  updateControls()
  try {
    const page = await pdf.getPage(current)
    if (request !== latest) return
    const natural = page.getViewport({ scale: 1 })
    // At 100% the paper fills the reading column. A full page can be smaller
    // on a wide display, so keep its scale in sync with the viewport.
    const byWidth = viewport.clientWidth / natural.width
    const scale = fitPage
      ? Math.min(byWidth, viewport.clientHeight / natural.height)
      : byWidth * zoom / 100
    if (fitPage) {
      zoom = Math.round(scale / byWidth * 100)
      updateControls()
    }
    const width = Math.floor(natural.width * scale)
    const height = Math.floor(natural.height * scale)
    // Cap the backing store so zooming on high-density screens stays within mobile canvas limits.
    const density = Math.min(Math.max(1.5, window.devicePixelRatio), 4096 / Math.max(width, height))
    const scaled = page.getViewport({ scale: scale * density })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(scaled.width)
    canvas.height = Math.ceil(scaled.height)
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', '个人简历，第 ' + current + ' 页')

    // Swap only complete renders. A previous zoom or resize can finish out of order.
    rendering = page.render({ canvas, viewport: scaled })
    await rendering.promise
    if (request !== latest) return
    rendering = undefined
    const oldHeight = viewport.firstElementChild?.clientHeight ?? 0
    const oldWidth = viewport.firstElementChild?.clientWidth ?? 0
    const x = newPage || !oldWidth ? 0 : viewport.scrollLeft / oldWidth
    const y = newPage || !oldHeight ? 0 : viewport.scrollTop / oldHeight
    viewport.replaceChildren(canvas)
    viewport.scrollTo(x * width, y * height)
    updatePosition()
    viewport.setAttribute('aria-busy', 'false')
    notice.hidden = true
  } catch {
    if (request === latest) unavailable()
  }
}

async function loadResume() {
  notice.hidden = false
  retry.hidden = true
  viewport.setAttribute('aria-busy', 'true')
  message.textContent = '正在加载简历…'
  try {
    // Start the reader in parallel with the document and give the actual
    // résumé priority over decorative images, especially on phone connections.
    const [response, pdfjs] = await Promise.all([
      fetch(download.href, { priority:'high' }), import('pdfjs-dist')
    ])
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      download.hidden = original.hidden = true
      unavailable()
      return
    }
    download.hidden = original.hidden = false
    const data = await response.arrayBuffer()
    if (import.meta.env.MODE === 'portable') {
      const { default: InlineWorker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?worker&inline')
      pdfjs.GlobalWorkerOptions.workerPort ??= new InlineWorker()
    } else {
      const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
    }
    pdf = await pdfjs.getDocument({ data }).promise
    current = 1
    zoom = 100
    fitPage = false
    await renderPage(true)
  } catch {
    unavailable()
  }
}

function changePage(step: number) {
  if (!pdf || current + step < 1 || current + step > pdf.numPages) return
  current += step
  void renderPage(true)
}

function changeZoom(percent: number) {
  if (percent === zoom && !fitPage) return
  fitPage = false
  zoom = percent
  void renderPage()
}

previous.onclick = () => changePage(-1)
next.onclick = () => changePage(1)
smaller.onclick = () => changeZoom(steps.filter(value => value < zoom).pop() ?? zoom)
larger.onclick = () => changeZoom(steps.find(value => value > zoom) ?? zoom)
reset.onclick = () => changeZoom(100)
whole.onclick = () => {
  fitPage = !fitPage
  zoom = 100
  void renderPage(true)
  if (fitPage && document.documentElement.scrollHeight > innerHeight) {
    reader.scrollIntoView({ block:'start' })
  }
}
retry.onclick = loadResume
viewport.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || zoom > 100) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    changePage(event.key === 'ArrowLeft' ? -1 : 1)
  }
})
viewport.addEventListener('scroll', updatePosition, { passive:true })
new ResizeObserver(() => void renderPage()).observe(viewport)
// Mount all controls now. On a direct visit, reserve the initial bandwidth
// for the first PDF page (or the fallback notice if it cannot be rendered).
mountHeader('resume', loadResume())
mountResumeCarousel()
