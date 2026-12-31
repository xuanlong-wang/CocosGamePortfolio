import { blockSkipper } from './projects'
import { lazyPictures } from './nearby'
import { mountSound, playCue } from './sound'

lazyPictures()
mountSound()
const header = document.querySelector('header')!
const updateHeader = () => header.classList.toggle('scrolled', scrollY > 32)
window.addEventListener('scroll', updateHeader, { passive: true })
updateHeader()

const play = document.querySelector<HTMLAnchorElement>('.play')!
play.href = blockSkipper.demoUrl

const posters = [...document.querySelectorAll<HTMLImageElement>('.posters img')]
const viewer = document.querySelector('dialog')!
const image = viewer.querySelector('img')!
const [previous, next] = viewer.querySelectorAll('div button')
let current = 0

function showPoster(index: number) {
  if (viewer.open) playCue('filter')
  current = (index + posters.length) % posters.length
  const poster = posters[current]
  image.src = new URL('../../images/block-skipper/'+poster.dataset.full!, document.baseURI).href
  image.alt = poster.alt
  viewer.querySelector('span')!.textContent = (current + 1) + ' / ' + posters.length
}

posters.forEach((poster, i) => {
  poster.style.setProperty('--index', String(i))
  poster.parentElement!.onclick = () => {
    showPoster(i)
    viewer.showModal()
  }
})
viewer.querySelector<HTMLButtonElement>('.close')!.onclick = () => viewer.close()
viewer.onclick = e => { if (e.target === viewer) viewer.close() }
previous.addEventListener('click', () => showPoster(current - 1))
next.addEventListener('click', () => showPoster(current + 1))
viewer.onkeydown = e => {
  if (e.key === 'ArrowLeft') showPoster(current - 1)
  if (e.key === 'ArrowRight') showPoster(current + 1)
}
let startX = 0
image.onpointerdown = e => {
  startX = e.clientX
  image.setPointerCapture(e.pointerId)
}
image.onpointerup = e => {
  const delta = e.clientX - startX
  if (Math.abs(delta) > 48) showPoster(current + Math.sign(-delta))
}
image.draggable = false

const slider = document.querySelector<HTMLInputElement>('.compare input')!
slider.oninput = () => slider.parentElement!.style.setProperty('--split', slider.value + '%')

// Reproduce the last tutorial layout in the supplied Board.swift, not a player save.
const board = document.querySelector<HTMLElement>('.board')!
const place = document.querySelector<HTMLButtonElement>('#place')!
const outcome = document.querySelector<HTMLElement>('#outcome')!
const rows = [
  '...3......', '...3......', '...3......', '...2......', '...2......',
  '111.004433', '...0......', '...4......', '...4......', '...4......',
]
const cells = [...rows.join('')].map((value, index) => {
  const cell = document.createElement('i')
  if (value !== '.') cell.dataset.tile = value
  if (index === 53) cell.className = 'target'
  board.append(cell)
  return cell
})
place.onclick = () => {
  const filled = board.classList.toggle('filled')
  playCue(filled ? 'blocks' : 'close')
  place.textContent = filled ? '重置示例' : '放入方块'
  // Both lines must be evaluated before changing any tile.
  const hits = new Set<number>()
  for (let i = 0; i < 10; i++) {
    hits.add(50 + i)
    hits.add(10 * i + 3)
  }
  for (const i of hits) cells[i].classList.toggle('hit', filled)
  outcome.textContent = filled ? '命中 ' + hits.size + ' 格 · 落子 1 分 + 消线 20 分' : '横竖交点还差一格'
}
