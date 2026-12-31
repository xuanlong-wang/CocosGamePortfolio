import { lazyPictures } from '../../src/nearby'
import { mountSound, playCue } from '../../src/sound'

lazyPictures()
mountSound()

const one = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

if (/\/games\/mobile-match3\/(?:index\.html)?$/.test(location.pathname)) {
  one('#nav .wordmark').hidden = true
  one('.back').hidden = false
}

const header = one('#nav')
const nav = all('#nav nav a')
const sections = nav.map(a => one(a.hash))
function updateMenu() {
  header.classList.toggle('scrolled', scrollY > 24)
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
  const index = end ? sections.length - 1 : sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .4).length - 1
  nav.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll', updateMenu, { passive: true })
addEventListener('resize', updateMenu)
updateMenu()

const scene = one('.hero')
scene.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || reduceMotion.matches) return
  scene.style.setProperty('--tiltX', (0.5 - e.clientX / innerWidth) * 2.8 + '%')
  scene.style.setProperty('--tiltY', (0.5 - e.clientY / innerHeight) * 2 + '%')
})
if (!reduceMotion.matches) {
  for (let i = 0; i < 16; i++) {
    const petal = document.createElement('i')
    petal.style.setProperty('--x', 53 + Math.random() * 48 + '%')
    petal.style.setProperty('--t', 10 + Math.random() * 10 + 's')
    petal.style.setProperty('--delay', -Math.random() * 18 + 's')
    one('.breeze').append(petal)
  }
}

// Keep a direct image link for browsers that do not support modal dialogs.
const lightbox = one('#lightbox')
const gallery = all('.prints a')
let active = 0
function showImage(index) {
  if (lightbox.open) playCue('filter')
  active = (index + gallery.length) % gallery.length
  const link = gallery[active]
  const picture = one('#lightbox img')
  picture.src = link.href
  picture.alt = link.querySelector('img').alt
  one('.lightbox-bar span').textContent = link.querySelector('figcaption').textContent
}
all('[data-art]').forEach(link => link.addEventListener('click', event => {
  if (!lightbox.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  showImage(gallery.findIndex(a => a.dataset.art === link.dataset.art))
  lightbox.showModal()
}))
one('.close').onclick = () => lightbox.close()
lightbox.onclick = event => { if (event.target === lightbox) lightbox.close() }
one('.lightbox-bar button:first-child').onclick = () => showImage(active - 1)
one('.lightbox-bar button:last-child').onclick = () => showImage(active + 1)
lightbox.onkeydown = e => {
  if (e.key === 'ArrowLeft') showImage(active - 1)
  if (e.key === 'ArrowRight') showImage(active + 1)
}

// One self-contained illustration of level 1. Coordinates run from tail to tip.
// Only the 7 × 8 board's occupied points matter for these six right-angle paths.
const shapes = [
  ['左上方直箭头', [[0,3],[0,0]]],
  ['上方中间折箭头', [[2,3],[3,3],[3,0]]],
  ['右上方向左的箭头', [[6,2],[4,2]]],
  ['左下方直箭头', [[0,4],[0,7]]],
  ['下方中间折箭头', [[2,6],[2,4],[3,4],[3,7]]],
  ['右下方折箭头', [[5,4],[5,5],[4,5],[4,6],[6,6]]],
]
const board = one('#arrows')
const result = one('#result')
const status = one('#status')
const hint = one('#hint')
const unit = n => 20 + n * 40
const point = ([x, y]) => unit(x) + ',' + unit(y)
let pieces, hearts, busy, animation
function createPiece([name, points], index) {
  const [x, y] = points.at(-1)
  const [px, py] = points.at(-2)
  const dx = Math.sign(x - px), dy = Math.sign(y - py)
  const line = 'M' + points.map(point).join('L')
  const finish = point([x + dx * 9, y + dy * 9])
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  group.setAttribute('role', 'button')
  group.setAttribute('tabindex', '0')
  group.setAttribute('aria-label', name)
  group.style.color = index % 2 ? '#f34f40' : '#00554b'
  group.innerHTML = '<path class="line" d="' + line + 'L' + finish + '"/><circle r="5"/>' +
    '<path class="head" d="M7 0 -6 -7 -6 7 Z"/><path class="hit" d="' + line + '"/>'
  board.append(group)
  const track = group.querySelector('.line')
  const tail = group.querySelector('circle')
  const tip = group.querySelector('.head')
  const length = group.querySelector('.hit').getTotalLength()
  track.style.strokeDasharray = length + ' 900'
  function move(distance) {
    const start = track.getPointAtLength(distance)
    const end = track.getPointAtLength(length + distance)
    track.style.strokeDashoffset = -distance
    tail.setAttribute('cx', start.x)
    tail.setAttribute('cy', start.y)
    tip.setAttribute('transform', 'translate(' + end.x + ' ' + end.y + ') rotate(' + Math.atan2(dy, dx) * 180 / Math.PI + ')')
  }
  move(0)
  const piece = { group, points, move, x, y, dx, dy, length }
  group.onclick = () => choose(piece)
  group.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(piece)
    }
  }
  return piece
}
function blocked(piece) {
  const { x, y, dx, dy } = piece
  for (let cx = x + dx, cy = y + dy; cx >= 0 && cy >= 0 && cx < 7 && cy < 8; cx += dx, cy += dy) {
    for (const other of pieces) {
      if (other === piece) continue
      for (let i = 1; i < other.points.length; i++) {
        const [ax, ay] = other.points[i - 1]
        const [bx, by] = other.points[i]
        if ((cx - ax) * (cx - bx) <= 0 && (cy - ay) * (cy - by) <= 0) return true
      }
    }
  }
  return false
}
function updateBoard() {
  one('#count').textContent = shapes.length - pieces.length + ' / ' + shapes.length
  one('#hearts').setAttribute('aria-label', '剩余 ' + hearts + ' 颗心')
  all('#hearts i').forEach((el, i) => el.classList.toggle('lost', i >= hearts))
  if (!hearts || !pieces.length) {
    result.hidden = false
    one('#result strong').textContent = hearts ? '全部飞出！' : '再想想顺序'
    status.textContent = hearts ? '第一关的出口都找到了。' : '爱心用完了，重新试试吧。'
    one('#board').setAttribute('inert', '')
    one('#result button').focus({ preventScroll: true })
  }
  hint.disabled = busy || !result.hidden
}
function clearHint() { board.querySelector('.hint')?.classList.remove('hint') }
function choose(piece) {
  if (busy || !result.hidden || !pieces.includes(piece)) return
  clearHint()
  const stopped = blocked(piece)
  playCue(stopped ? 'filter' : 'arrow')
  busy = hint.disabled = true
  if (stopped) piece.group.classList.add('blocked')
  const start = performance.now()
  function step(now) {
    const t = reduceMotion.matches ? 1 : Math.min(1, (now - start) / (stopped ? 360 : 540))
    piece.move(stopped ? 13 * Math.sin(Math.PI * t) : (piece.length + 320) * t * t)
    if (t < 1) { animation = requestAnimationFrame(step); return }
    if (stopped) {
      piece.group.classList.remove('blocked')
      hearts--
      status.textContent = '前方有阻挡，先让竖着的箭头离场。'
    } else {
      const focused = document.activeElement === piece.group
      piece.group.remove()
      pieces = pieces.filter(item => item !== piece)
      status.textContent = '顺利飞出！还剩 ' + pieces.length + ' 支。'
      if (focused) pieces[0]?.group.focus({ preventScroll: true })
    }
    busy = false
    updateBoard()
  }
  animation = requestAnimationFrame(step)
}
function startDemo() {
  cancelAnimationFrame(animation)
  board.replaceChildren()
  pieces = shapes.map(createPiece)
  hearts = 3
  busy = false
  result.hidden = true
  one('#board').removeAttribute('inert')
  status.textContent = '点选箭头，试试第一步。'
  updateBoard()
}
hint.onclick = () => {
  clearHint()
  const choice = pieces.find(piece => !blocked(piece))
  if (choice) {
    choice.group.classList.add('hint')
    status.textContent = '金色箭头的前方已经畅通。'
  }
}
all('[data-restart]').forEach(button => { button.onclick = startDemo })
startDemo()
