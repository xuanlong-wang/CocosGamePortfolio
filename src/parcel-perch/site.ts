import { lazyPictures } from '../nearby'
import { mountSound, playCue } from '../sound'
import { parcelAd, parcelPerch } from '../projects'

lazyPictures()
mountSound()
const get = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!
const root = import.meta.env.MODE === 'portable' ? '../../index.html' : import.meta.env.BASE_URL
const initialAd = location.hash === '#try'
for (const link of document.querySelectorAll<HTMLAnchorElement>('.back,.back-works')) {
  link.href = root + '?work=' + (initialAd ? parcelAd.id : parcelPerch.id) + '#works'
}
const menu = get<HTMLButtonElement>('#menuKey')
const nav = get('nav')
function menuState(open:boolean) {
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
}
menu.onclick = () => {
  const open = !nav.classList.contains('open')
  menuState(open)
  if (open) nav.querySelector('a')!.focus({preventScroll:true})
}
document.addEventListener('click',event => {
  if (!menu.contains(event.target as Node)) menuState(false)
})
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    menuState(false)
    menu.focus({preventScroll:true})
  }
})
document.addEventListener('focusin',event => {
  if (!nav.contains(event.target as Node) && event.target !== menu) menuState(false)
})
matchMedia('(max-width:720px)').addEventListener('change',()=>menuState(false))

// The short playable is a separate Web link. Show its own in-game frames.
const shots = parcelAd.scenes.slice(0,3)
const still = get<HTMLImageElement>('#ad-shot')
const folder = new URL('../../images/playable-parcel-perch/',document.baseURI)
const prints = [...document.querySelectorAll<HTMLAnchorElement>('.print')]
const dialog = get<HTMLDialogElement>('dialog')
const poster = get<HTMLImageElement>('#poster-image')
let posterIndex = 0, shotIndex = 0

function showPoster(index:number) {
  posterIndex = (index + prints.length) % prints.length
  const link = prints[posterIndex]
  poster.src = link.href
  poster.alt = link.querySelector('img')!.alt + '海报'
  get('#poster-label').textContent = (posterIndex+1) + ' / ' + prints.length + '　' + link.querySelector('img')!.alt
  if (!dialog.open) dialog.showModal()
  else playCue('filter')
}
function turn(by:number) {
  if (dialog.open) return showPoster(posterIndex+by)
  shotIndex = (shotIndex + by + shots.length) % shots.length
  const [name,image,alt] = shots[shotIndex]
  still.src = new URL(image+'.webp',folder).href
  still.alt = alt
  get('figcaption').textContent = '0' + (shotIndex+1) + ' / 03　' + name
  playCue('filter')
}
prints.forEach((link,index) => {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    playCue('open')
    showPoster(index)
  }
})
for (const arrow of document.querySelectorAll<HTMLButtonElement>('[data-step]')) {
  arrow.onclick = () => turn(Number(arrow.dataset.step))
}
get('.close').onclick = () => dialog.close()
dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close() })
document.addEventListener('keydown',event => {
  if (!dialog.open && !(event.target as Element).closest('.ad-preview')) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  turn(event.key === 'ArrowLeft' ? -1 : 1)
})
