import { twigspanAnts } from './projects'
import { lazyPictures } from './nearby'
import { mountSound, playCue } from './sound'

lazyPictures()
mountSound()

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const all = (selector: string) => [...document.querySelectorAll<HTMLButtonElement>(selector)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const assets = '../../images/twigspan-ants/'
get<HTMLAnchorElement>('.play').href = twigspanAnts.demoUrl

const nav = [...document.querySelectorAll<HTMLAnchorElement>('nav a')]
const sections = nav.map(a => get(a.hash))
function highlight() {
  const active = sections.reduce((n, section, i) =>
    section.getBoundingClientRect().top <= innerHeight * .35 ? i : n, 0)
  nav.forEach((a, i) => {
    if (i === active) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', highlight, { passive: true })
window.addEventListener('resize', highlight)
highlight()

const worldNotes = [
  '先用直木板穿过长满雏菊的浅滩，再试着用一小块木板补上最后的缺口。',
  '蘑菇帽下藏着不同的颜色。给能清理外层的小队留一个空位，里面的方块才有出路。',
  '溪水在这里分了岔。先看看手里有哪些木板，再决定从哪条支流过河。',
  '搬走水里的苹果、南瓜和梨。旋转弯角木板，绕开河道中的大石头。',
  '夜幕下的小岛上还有伙伴在等你。最后一关要把桥分成三路，才能接回所有伙伴。',
]
const worlds = all('.atlas button')
const atlas = get('.atlas')
let currentWorld = 0
function showWorld(index: number, center = false) {
  if (center && index !== currentWorld) playCue('wood')
  currentWorld = (index + worlds.length) % worlds.length
  worlds.forEach((b, i) => b.setAttribute('aria-pressed', String(i === currentWorld)))
  get('.browse p').textContent = worldNotes[currentWorld]
  if (center && atlas.scrollWidth > atlas.clientWidth) {
    const button = worlds[currentWorld]
    const offset = button.getBoundingClientRect().left - atlas.getBoundingClientRect().left
    atlas.scrollBy({ left: offset - (atlas.clientWidth - button.clientWidth) / 2, behavior: reduced.matches ? 'instant' : 'smooth' })
  }
}
worlds.forEach((button, i) => button.addEventListener('click', () => showWorld(i, true)))
all('.browse button').forEach((button, i) =>
  button.addEventListener('click', () => showWorld(currentWorld + (i ? 1 : -1), true)))
let settle = 0
atlas.addEventListener('scroll', () => {
  clearTimeout(settle)
  settle = window.setTimeout(() => {
    const center = atlas.getBoundingClientRect().left + atlas.clientWidth / 2
    const distances = worlds.map(b => Math.abs(b.getBoundingClientRect().left + b.clientWidth / 2 - center))
    showWorld(distances.indexOf(Math.min(...distances)))
  }, 120)
}, { passive: true })
showWorld(0)

const viewer = get<HTMLDialogElement>('dialog')
const video = get<HTMLVideoElement>('dialog video')
const picture = get<HTMLImageElement>('dialog img')
const shots = all('.shot')
const screenshots = shots.map(button => {
  const img = button.querySelector('img')!
  return [assets + img.dataset.full!, img.alt]
})
const posters = [
  ['01-Match-the-Colors.png', '匹配颜色'],
  ['02-Choose-Your-Crew.png', '选择小队'],
  ['03-Build-the-Bridge.png', '铺设木桥'],
  ['04-Rescue-the-Colony.png', '营救伙伴'],
  ['05-Explore-30-Levels.png', '探索三十关'],
].map(([filename, title]) => [assets + filename, title])

let album = screenshots
let current = 0
function display(index: number) {
  if (viewer.open) playCue('filter')
  current = (index + album.length) % album.length
  const [src, text] = album[current]
  picture.src = src
  picture.alt = text
  get('dialog .controls span').textContent =
    (album === screenshots ? '游戏截图' : text) + ' · ' + (current + 1) + ' / ' + album.length
}
function openPhotos(items: string[][], index: number) {
  album = items
  display(index)
  picture.hidden = get('dialog .controls').hidden = false
  video.hidden = true
  viewer.showModal()
}
shots.forEach((button, i) => button.addEventListener('click', () => openPhotos(screenshots, i)))
get('#art').addEventListener('click', () => openPhotos(posters, 0))
get('#watch').addEventListener('click', () => {
  picture.hidden = get('dialog .controls').hidden = true
  video.hidden = false
  if (!video.src) video.src = assets + 'gameplay.mp4'
  video.currentTime = 0
  viewer.showModal()
  void video.play().catch(() => { /* Native controls remain available if playback requires another gesture. */ })
})
all('dialog .controls button').forEach((button, i) =>
  button.addEventListener('click', () => display(current + (i ? 1 : -1))))
viewer.addEventListener('keydown', e => {
  if (picture.hidden) return
  if (e.key === 'ArrowLeft') display(current - 1)
  if (e.key === 'ArrowRight') display(current + 1)
})
let startX = 0
picture.addEventListener('touchstart', e => { startX = e.touches[0].clientX }, { passive: true })
picture.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX
  if (!e.touches.length && Math.abs(dx) > 50) display(current - Math.sign(dx))
})
get('.close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close() })
viewer.addEventListener('close', () => { video.pause() })

// Use the native carrier's trip timings on an illustrative stretch of river.
const distance = 235
const outbound = distance / 117.5
const pickup = outbound + .28
const duration = pickup + distance / 107.5
const worker = get('.worker')
const cargo = get('.cargo')
const status = get('output span')
const clock = get('output span:last-child')
const speed = get('#speed')
const start = get('#start')
let rate = 1
let elapsed = 0
let previous = 0
let frame = 0
function renderTrip() {
  const lifted = elapsed >= outbound
  const finished = elapsed >= duration
  const fraction = lifted ? Math.min(1, (duration - elapsed) / (duration - pickup)) : elapsed / outbound
  worker.style.left = (reduced.matches && !finished ? Number(lifted) : fraction) * 100 + '%'
  worker.classList.toggle('loaded', lifted && !finished)
  cargo.hidden = lifted
  const phase = finished ? '搬运完成' : !lifted ? '空手出发' : elapsed < pickup ? '取走方块' : '负重返回'
  if (status.textContent !== phase) status.textContent = phase
  clock.textContent = ' · 模拟时间 ' + elapsed.toFixed(2) + ' 秒'
}
function advance(now: number) {
  const from = elapsed
  elapsed = Math.min(duration, elapsed + Math.max(0, Math.min(100, now - previous)) * rate / 1000)
  if (from < outbound && elapsed >= outbound) playCue('wood')
  if (from < duration && elapsed >= duration) playCue('wood')
  previous = now
  renderTrip()
  if (elapsed < duration) frame = requestAnimationFrame(advance)
  else start.textContent = '再跑一次'
}
start.addEventListener('click', () => {
  playCue('nav')
  cancelAnimationFrame(frame)
  elapsed = 0
  previous = performance.now()
  start.textContent = '重新出发'
  renderTrip()
  frame = requestAnimationFrame(advance)
})
speed.addEventListener('click', () => {
  rate = rate === 1 ? 2 : 1
  speed.textContent = rate + '×'
  speed.setAttribute('aria-pressed', String(rate === 2))
})
