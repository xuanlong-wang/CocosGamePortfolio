import { starpatchPier } from './projects'
import { lazyPictures } from './nearby'
import { mountSound, playCue } from './sound'

lazyPictures()
mountSound()
const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
get<HTMLAnchorElement>('.play-now').href = starpatchPier.demoUrl

const header = get('header')
const nav = get('nav')
const menu = get<HTMLButtonElement>('#menuKey')
const links = [...nav.querySelectorAll<HTMLAnchorElement>('#navlinks a')]
const sections = links.map(link => get(link.hash))
function highlight() {
  header.classList.toggle('scrolled', scrollY > 25)
  const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 3
  const index = last ? sections.length - 1 : sections.filter(s => s.getBoundingClientRect().top <= innerHeight * .35).length - 1
  links.forEach((link,i) => {
    if (i === index) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', highlight, {passive: true})
window.addEventListener('resize', highlight)
highlight()
const navOpen = () => menu.getAttribute('aria-expanded') === 'true'
function closeMenu() { menu.setAttribute('aria-expanded', 'false') }
menu.hidden = false
document.documentElement.classList.add('enhanced')
menu.onclick = () => menu.setAttribute('aria-expanded', String(!navOpen()))
document.addEventListener('click', event => {
  if (event.target instanceof Element && !event.target.closest('#menuKey')) closeMenu()
})
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget as Node)) closeMenu()
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navOpen()) { closeMenu(); menu.focus() }
})

const tabs = [...document.querySelectorAll<HTMLButtonElement>('.albums button')]
const albums = tabs.map(button => document.getElementById(button.getAttribute('aria-controls')!)!)
const viewer = get<HTMLDialogElement>('#viewer')
const privacy = get<HTMLDialogElement>('#privacy')
const picture = get<HTMLImageElement>('#viewer img')
const video = get<HTMLVideoElement>('video')
const caption = get('#caption')
const previous = get('[data-prev]')
const next = get('[data-next]')
const watch = get<HTMLAnchorElement>('#watch')
let photos: HTMLAnchorElement[] = []
let current = 0
function display(index: number) {
  current = (index + photos.length) % photos.length
  const link = photos[current]
  picture.alt = link.querySelector('img')!.alt
  picture.src = link.href
  caption.textContent = link.textContent!.trim() + ' · ' + (current + 1) + ' / ' + photos.length
  if (viewer.open) playCue('filter')
}

function openViewer(isVideo: boolean) {
  previous.hidden = next.hidden = picture.hidden = isVideo
  video.hidden = !isVideo
  viewer.showModal()
}

// Preserve modifier-click to open the original media in a new tab.
const preview = (event: MouseEvent) => !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0
albums.forEach((album, i) => {
  tabs[i].onclick = () => {
    if (!album.hidden) return
    playCue('filter')
    albums.forEach((item,j) => {
      item.hidden = i !== j
      tabs[j].setAttribute('aria-pressed', String(i === j))
    })
    album.scrollLeft = 0
  }
  const entries = [...album.querySelectorAll<HTMLAnchorElement>('a')]
  entries.forEach((entry,index) => {
    entry.onclick = event => {
      if (!preview(event)) return
      event.preventDefault()
      photos = entries
      display(index)
      openViewer(false)
    }
  })
})
watch.onclick = event => {
  if (!preview(event)) return
  event.preventDefault()
  caption.textContent = '第 1 关 · 夕阳码头'
  video.src = watch.href
  openViewer(true)
  void video.play().catch(() => { /* Native controls remain available. */ })
}
viewer.onclose = () => {
  if (!video.hasAttribute('src')) return
  video.pause()
  video.removeAttribute('src')
  video.load()
}
get('[data-dialog="privacy"]').onclick = () => privacy.showModal()
for (const dialog of [viewer, privacy]) {
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
  dialog.onclick = event => { if (event.target === dialog) dialog.close() }
}
previous.onclick = () => display(current - 1)
next.onclick = () => display(current + 1)
viewer.onkeydown = event => {
  if (picture.hidden) return
  if (event.key === 'ArrowRight') display(current + 1)
  if (event.key === 'ArrowLeft') display(current - 1)
}
let touch: Touch | undefined
picture.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : undefined
}, {passive:true})
picture.addEventListener('touchend', event => {
  if (!touch || event.touches.length) return
  const dx = event.changedTouches[0].clientX - touch.clientX
  const dy = event.changedTouches[0].clientY - touch.clientY
  if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.3)) display(current + (dx < 0 ? 1 : -1))
  touch = undefined
}, {passive:true})
