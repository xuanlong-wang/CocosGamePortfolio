import { blockIsle } from './projects'
import { lazyPictures, loadPicture, whenNear } from './nearby'
import { mountSound, playCue } from './sound'

lazyPictures()
mountSound()

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
get<HTMLAnchorElement>('.play').href = blockIsle.demoUrl

const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a')]
const sections = links.map(a => get(a.hash))
function markSection() {
  const current = sections.reduce((last, section, index) =>
    section.getBoundingClientRect().top < innerHeight * .35 ? index : last, 0)
  links.forEach((a, i) => {
    if (i === current) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', markSection, { passive: true })
window.addEventListener('resize', markSection)
markSection()

function toggle(group: string, choose: (index: number) => void) {
  const options = document.querySelectorAll<HTMLButtonElement>(group + ' button')
  options.forEach((option, index) => {
    option.addEventListener('click', () => {
      if (option.getAttribute('aria-pressed') !== 'true') playCue('cards')
      options.forEach(el => el.setAttribute('aria-pressed', String(el === option)))
      choose(index)
    })
  })
}

const albums = [
  [
    ['flight-1.webp', '第 30 关的航线图'],
    ['flight-2.webp', '五列起始牌局'],
    ['flight-3.webp', '绕飞风车岛'],
    ['flight-4.webp', '投递结算'],
  ],
  [
    ['01-cards.png', '接龙找信'],
    ['02-routes.png', '选择航线'],
    ['03-suits.png', '匹配花色'],
    ['04-delivery.png', '信件送达'],
    ['05-album.png', '收集邮票'],
  ],
]

const photos = get('#photos')
const viewer = get<HTMLDialogElement>('dialog')
const image = get<HTMLImageElement>('dialog img')
const counter = get('#gallery .pager span')
const caption = get('dialog .pager span')
let entries: HTMLAnchorElement[] = []
let selected = 0

function zoom(next: number) {
  if (viewer.open) playCue('cards')
  selected = (next + entries.length) % entries.length
  const item = entries[selected]
  image.src = item.href
  image.alt = item.querySelector('img')!.alt
  caption.textContent = image.alt + ' · ' + (selected + 1) + ' / ' + entries.length
}

function stripLayout() {
  const step = entries[1].offsetLeft - entries[0].offsetLeft
  const index = Math.round(photos.scrollLeft / step)
  const last = Math.round((photos.scrollWidth - photos.clientWidth) / step)
  return { step, index, last }
}
function showPosition() {
  const { index, last } = stripLayout()
  counter.textContent = (index + 1) + ' / ' + (last + 1)
}
function moveStrip(delta: number) {
  const { step, index, last } = stripLayout()
  const target = (index + delta + last + 1) % (last + 1)
  if (target !== index) playCue('cards')
  photos.scrollTo({ left: step * target, behavior: reduced.matches ? 'instant' : 'smooth' })
}
function loadAlbum(album: number) {
  entries = albums[album].map(([filename, title], index) => {
    const link = document.createElement('a')
    const thumb = document.createElement('img')
    link.className = 'photo'
    link.setAttribute('aria-label', '放大查看' + title)
    link.href = '../../images/block-isle/' + filename
    thumb.decoding = 'async'
    thumb.dataset.src = link.href.replace(/\.(?:png|webp)$/, '-small.webp')
    thumb.alt = title
    thumb.width = album === 0 ? 1080 : 1206
    thumb.height = album === 0 ? 1920 : 2622
    link.append(thumb, title)
    link.addEventListener('click', e => {
      if (!viewer.showModal || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      e.preventDefault()
      zoom(index)
      viewer.showModal()
    })
    return link
  })
  photos.replaceChildren(...entries)
  whenNear(photos, () => {
    photos.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(loadPicture)
  })
  photos.scrollLeft = 0
  showPosition()
}
toggle('#gallery .toggles', loadAlbum)
loadAlbum(0)
photos.addEventListener('scroll', showPosition, { passive: true })
window.addEventListener('resize', showPosition)
document.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
  button.addEventListener('click', () => {
    const delta = Number(button.dataset.step)
    if (viewer.open) zoom(selected + delta)
    else moveStrip(delta)
  })
})
get('.close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close() })
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') zoom(selected - 1)
  if (e.key === 'ArrowRight') zoom(selected + 1)
})
let swipeStart = 0
image.addEventListener('touchstart', e => { swipeStart = e.touches[0].clientX }, { passive: true })
image.addEventListener('touchend', e => {
  const distance = e.changedTouches[0].clientX - swipeStart
  if (Math.abs(distance) > 55 && !e.touches.length) zoom(selected - Math.sign(distance))
})

// Flight 30 has two paths from the dock via the post office to the lighthouse.
const map = get('.map')
const aircraft = get('.aircraft')
const result = get('.result')
function showFlight(index: number, animate = true) {
  const detour = index === 1
  map.classList.toggle('detour', detour)
  result.innerHTML = detour
    ? '<strong aria-label="黑桃、梅花、方块">♠ → ♣ → <em>♦</em></strong>经过风车岛和邮局，消耗 3 滴燃油，获得邮票。'
    : '<strong aria-label="红桃、方块"><em>♥</em> → <em>♦</em></strong>途经邮局，消耗 2 滴燃油，剩余 1 滴。'
  if (!animate || reduced.matches) return
  const path = [
    { left: '5%', top: '46%', transform: 'rotate(-12deg)' },
    ...(detour ? [{ left: '22%', top: '7%', transform: 'rotate(6deg)' }] : []),
    { left: '49%', top: '46%', transform: 'rotate(-6deg)' },
    { left: '72%', top: '15%', transform: 'rotate(-12deg)' },
  ]
  aircraft.getAnimations().forEach(a => a.cancel())
  aircraft.animate(path, { duration: detour ? 2050 : 1450, easing: 'ease-in-out', fill: 'forwards' })
}
toggle('.experiment .toggles', showFlight)
showFlight(0, false)
