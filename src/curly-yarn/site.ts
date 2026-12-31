import { curlyYarn, curlyYarnAd } from '../projects'
import { lazyPictures } from '../nearby'
import { mountSound, playCue } from '../sound'
import captions from './lily-pad.zh.vtt?raw'

const get = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!
const video = get<HTMLVideoElement>('video')
const sample = get<HTMLImageElement>('#sample')
const adFrame = get<HTMLImageElement>('#ad-shot')
const art = new URL('../../images/curly-yarn/', document.baseURI)
const adArt = new URL('../../images/playable-curly-yarn/', document.baseURI)
lazyPictures()
mountSound(video)

// Remember which card opened this page, even when the visitor browses other sections.
const home = import.meta.env.MODE === 'portable' ? '../../index.html' : import.meta.env.BASE_URL
const origin = location.hash === '#try' ? curlyYarnAd : curlyYarn
for (const link of document.querySelectorAll<HTMLAnchorElement>('.back')) {
  link.href = home + '?work=' + origin.id + '#works'
}

const menu = get('#menu')
const toggle = get<HTMLButtonElement>('#menuKey')
function menuState(open:boolean) {
  toggle.setAttribute('aria-expanded',String(open))
  menu.classList.toggle('open',open)
}
toggle.onclick = event => {
  const open = !menu.classList.contains('open')
  menuState(open)
  if (open && event.detail===0) menu.querySelector('a')!.focus({ preventScroll:true })
}
for (const type of ['click','focusin']) {
  document.addEventListener(type,e=>{
    const target = e.target as Node
    if (!toggle.contains(target) && (type==='click' || !menu.contains(target))) menuState(false)
  })
}
document.addEventListener('keydown', e=>{
  if (e.key==='Escape' && menu.classList.contains('open')) {
    menuState(false)
    toggle.focus({preventScroll:true})
  }
})
matchMedia('(max-width: 980px)').addEventListener('change',()=>menuState(false))

// Buttons, swipes and arrow keys all move through the same sequence.
function gallery(root:HTMLElement, image:HTMLImageElement, buttons:HTMLButtonElement[], render:(i:number)=>void) {
  let index = 0
  function select(i:number) {
    index = (i + buttons.length) % buttons.length
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(index===k)))
    render(index)
    playCue('filter')
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i))
  const step = (delta:number)=>select(index + delta)
  root.addEventListener('keydown', e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLVideoElement) return
    if (e.key==='ArrowRight') step(1)
    else if (e.key==='ArrowLeft') step(-1)
    else if (e.key==='Home') select(0)
    else if (e.key==='End') select(buttons.length-1)
    else return
    e.preventDefault()
    if (buttons.includes(e.target as HTMLButtonElement)) buttons[index].focus({preventScroll:true})
  })
  swipe(image,step)
  return step
}
function swipe(image:HTMLImageElement, step:(n:number)=>void) {
  let start:PointerEvent|undefined
  image.draggable=false
  image.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return
    start=e
    image.setPointerCapture(e.pointerId)
  }
  image.onpointercancel=()=>{start=undefined}
  image.onpointerup=e=>{
    if (!start || e.pointerId!==start.pointerId) return
    const dx=e.clientX-start.clientX, dy=e.clientY-start.clientY
    start=undefined
    if (Math.abs(dx)>36 && Math.abs(dx)>1.35*Math.abs(dy)) step(dx<0?1:-1)
  }
}

const patches = [...document.querySelectorAll<HTMLButtonElement>('.pick')]
const turn = gallery(get('#pictures'),sample,patches,index=>{
  const {name,level,shot,tip}=patches[index].dataset
  sample.src=new URL('play-'+shot+'.webp',art).href
  sample.alt='第 '+level+' 关，'+name
  get('#stage').textContent='第 '+level+' 关 · '+name
  get('#tip').textContent=tip!
})
get('.prev').onclick=()=>turn(-1)
get('.next').onclick=()=>turn(1)

const steps = curlyYarnAd.scenes.map(([name],i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.setAttribute('aria-pressed',String(i===0))
  button.setAttribute('aria-controls','ad-shot ad-desc')
  get('.steps').append(button)
  return button
})
function showAd(i:number) {
  const [,path,alt,description]=curlyYarnAd.scenes[i]
  adFrame.src=new URL(path+'.webp',adArt).href
  adFrame.alt=alt
  get('#ad-desc').textContent=description
}
get('#ad-desc').textContent=curlyYarnAd.scenes[0][3]
gallery(get('#try'),adFrame,steps,showAd)

const viewer=get<HTMLDialogElement>('#viewer')
const close=get<HTMLButtonElement>('.close')
const caption=get('#viewer-title')
const prints=[...document.querySelectorAll<HTMLButtonElement>('.print')]
const poster=get<HTMLImageElement>('#poster-image')
const navigation=get('.viewer-nav')
let active=0
let opener:HTMLElement
function openViewer(button:HTMLElement, film:boolean) {
  opener=button
  video.hidden=!film
  poster.hidden=navigation.hidden=film
  viewer.showModal()
  close.focus({preventScroll:true})
}
function displayPoster(i:number) {
  active=(i+prints.length)%prints.length
  caption.textContent=prints[active].querySelector('img')!.alt
  poster.src=new URL('poster-'+(active+1)+'.webp',art).href
  poster.alt=caption.textContent+'宣传海报'
  get('#poster-count').textContent=(active+1)+' / '+prints.length
}
prints.forEach((b,i)=>{
  b.onclick=()=>{
    displayPoster(i)
    openViewer(b,false)
    playCue('open')
  }
})
function flip(delta:number) {
  displayPoster(active+delta)
  playCue('filter')
}
swipe(poster,flip)
for (const button of navigation.querySelectorAll<HTMLButtonElement>('[data-step]')) {
  button.onclick=()=>flip(Number(button.dataset.step))
}
viewer.onkeydown=e=>{
  if (poster.hidden || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
  e.preventDefault()
  flip(e.key==='ArrowLeft'?-1:1)
}

const watch=get<HTMLButtonElement>('#watch')
// A same-document caption URL also works in the offline file:// preview.
video.querySelector('track')!.src='data:text/vtt;charset=utf-8,'+encodeURIComponent(captions)
watch.onclick=()=>{
  caption.textContent='第 5 关 · 荷叶'
  video.src=new URL('lily-pad.mp4',art).href
  video.muted=true
  openViewer(watch,true)
  void video.play().catch(()=>{ /* Browser playback controls remain available. */ })
}
close.onclick=()=>viewer.close()
viewer.onclick=e=>{
  if (e.target!==viewer) return
  const rect=viewer.getBoundingClientRect()
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) viewer.close()
}
viewer.onclose=()=>{
  if (video.hasAttribute('src')) {
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  opener.focus({preventScroll:true})
}
document.addEventListener('visibilitychange',()=>{ if (document.hidden) video.pause() })
window.addEventListener('pagehide',()=>{if(viewer.open) viewer.close()})
