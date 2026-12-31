import { zombieCleanup } from './projects'
import { lazyPictures } from './nearby'
import { mountSound, playCue } from './sound'

mountSound()

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!

get<HTMLAnchorElement>('.primary').href = zombieCleanup.demoUrl

if (import.meta.env.MODE === 'portable') {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.prints a[download]')) {
    link.addEventListener('click', event => {
      event.preventDefault()
      const file = document.createElement('script')
      file.src = link.href + '.js'
      file.dataset.filename = link.download
      file.onload = () => file.remove()
      file.onerror = () => { file.remove(); location.href = link.href }
      document.head.append(file)
    })
  }
}

const menu = get('#links')
const menuKey = get('#menuKey')
function toggleMenu(visible: boolean) {
  menuKey.setAttribute('aria-expanded', String(visible))
  menuKey.setAttribute('aria-label', visible ? '关闭导航' : '打开导航')
  menuKey.querySelector('use')!.setAttribute('href', visible ? '#close' : '#menu')
  menu.classList.toggle('visible', visible)
}
menuKey.addEventListener('click', () => toggleMenu(!menu.classList.contains('visible')))
document.addEventListener('click', event => {
  if (menu.classList.contains('visible') && !menuKey.contains(event.target as Node)) toggleMenu(false)
})

const links = [...menu.querySelectorAll('a')]
const sections = links.map(link => get(link.hash))
function highlight() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
  const current = atEnd ? sections.length - 1 : sections.reduce((last, section, index) =>
    section.getBoundingClientRect().top <= innerHeight * .3 ? index : last, 0)
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', highlight, { passive: true })
window.addEventListener('resize', highlight)
highlight()

const shots = [
  ['fire', '空中支援'], ['siege', '旧城突围'], ['camp', '建造选址'], ['squads', '自由编队'],
  ['snow', '雪镇护送'], ['bridge', '过桥掩护'], ['blast', '旧城爆破'], ['map', '战术地图'],
  ['blood', '血月守城'], ['base', '幸存者基地'],
]
// Page-relative paths work both from a Pages subdirectory and from a local file.
const shotsURL = '../../images/zombie-cleanup/shots/'
const rail = get('#rail')
const frames = shots.map(([id, caption]) => {
  const item = document.createElement('button')
  item.className = 'frame'
  item.dataset.shot = id
  item.innerHTML = '<img width="360" height="640" alt=""><span></span><i><svg><use href="#expand"/></svg></i>'
  item.querySelector('img')!.dataset.src = shotsURL + id + '-sm.webp'
  item.querySelector('span')!.textContent = caption
  rail.append(item)
  return item
})

lazyPictures()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function pageBy(direction: number) {
  playCue('tactics')
  const end = rail.scrollWidth - rail.clientWidth
  const step = frames[1].offsetLeft - frames[0].offsetLeft
  const count = Math.max(1, Math.round(rail.clientWidth / step))
  let left = rail.scrollLeft + direction * count * step
  if (direction < 0 && rail.scrollLeft < 3) left = end
  if (direction > 0 && rail.scrollLeft >= end - 3) left = 0
  rail.scrollTo({ left, behavior: reduced.matches ? 'auto' : 'smooth' })
}
get('#screens .prev').addEventListener('click', () => pageBy(-1))
get('#screens .next').addEventListener('click', () => pageBy(1))

const photo = get<HTMLDialogElement>('#photo')
const detail = get<HTMLImageElement>('#detail')
let index = 0
function show(next: number) {
  playCue('tactics')
  index = (next + shots.length) % shots.length
  const [id, title] = shots[index]
  detail.src = shotsURL + id + '.webp'
  detail.alt = '僵尸清除计划实机画面 · ' + title
  get('#photo b').textContent = title
  get('#photo small').textContent = (index + 1) + ' / ' + shots.length
  if (!photo.open) photo.showModal()
}
for (const item of document.querySelectorAll<HTMLButtonElement>('[data-shot]')) {
  const position = shots.findIndex(([id]) => id === item.dataset.shot)
  item.addEventListener('click', () => show(position))
}
get('#photo .prev').addEventListener('click', () => show(index - 1))
get('#photo .next').addEventListener('click', () => show(index + 1))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('visible')) {
    toggleMenu(false)
    menuKey.focus()
  }
  if (!photo.open) return
  if (event.key === 'ArrowLeft') show(index - 1)
  if (event.key === 'ArrowRight') show(index + 1)
})
let start: Touch | null
photo.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })
photo.addEventListener('touchend', event => {
  if (!start) return
  const end = event.changedTouches[0]
  const dx = end.clientX - start.clientX
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
    show(index - Math.sign(dx))
  }
  start = null
})

const replay = get<HTMLDialogElement>('#replay')
const film = get<HTMLVideoElement>('#replay video')
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-dialog]')) {
  const dialog = get<HTMLDialogElement>('#' + button.dataset.dialog)
  button.addEventListener('click', () => {
    dialog.showModal()
    if (dialog === replay) {
      film.src = film.dataset.src!
      film.play().catch(() => { film.controls = true })
    }
  })
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('button.close')!.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}
replay.addEventListener('close', () => {
  film.pause()
  film.removeAttribute('src')
  film.load()
})
