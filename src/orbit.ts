import { gsap } from 'gsap'
import { playCue } from './sound'

type Slot = [number, number, number, number] // centre x/y (%), width (cqw), yaw (deg)
const mod = (n: number, length: number) => (n % length + length) % length

// Match the front, side and rear positions on both aspect ratios. Interpolate
// between them during a drag instead of redrawing or cloning the cards.
function positions(count: number, narrow: boolean): Slot[] {
  const front: Slot = narrow ? [50,73,39,0] : [50,70,19,0]
  const right: Slot = narrow ? [84,43,26,-18] : [74,53,14.5,-18]
  const left: Slot = [100 - right[0], right[1], right[2], 18]
  if (count === 2) return narrow ? [[25,58,39,0],[74,44,32,-18]] : [[36,54,19,0],[65,46,14.5,-18]]
  if (count === 3) return [front,right,left]
  if (count === 4) return [front,right,narrow ? [50,13,20,0] : [50,19,9.3,0],left]
  // Spread larger collections around the sides of the ellipse. A single
  // straight back row would shrink the far icons to only a few pixels.
  if (count >= 7) {
    const sides: Slot[] = narrow
      ? [[82.5,66,22,-18],[89,42,16.5,-23]]
      : [[72,64,14.5,-18],[86,48,10.8,-23]]
    const wideArc = narrow && count >= 11
    if (wideArc) sides.push([88,22,12,-16])
    const remaining = count - 1 - sides.length * 2
    const half = Math.min(wideArc ? 27.5 : 33, (remaining - 1) * (narrow ? 13 : 12))
    const size = Math.min(wideArc ? 11.5 : narrow ? 16 : 10, half * 1.78 / (remaining - 1))
    const arc: Slot[] = Array.from({length:remaining}, (_,i) => {
      const offset = half * (1 - 2*i/(remaining - 1))
      const t = offset / 33
      return [50 + offset, (wideArc ? 9 : 16) + t*t*(wideArc ? 2 : 5), size, -t*14]
    })
    return [front, ...sides, ...arc, ...sides.reverse().map(([x,y,w,a]):Slot=>[100-x,y,w,-a])]
  }
  const back: Slot[] = []
  const span = narrow ? 64 : 40
  for (let i = 0; i < count - 3; i++) {
    const step = span / (count - 3)
    back.push([50 + span/2 - (i+.5)*step, narrow ? 15 : 21, Math.min(narrow ? 21 : 10.5, step*.8), 0])
  }
  return [front,right,...back,left]
}

export function createOrbit(stage: HTMLElement, onSelect: (index:number) => void) {
  let cards: HTMLElement[] = []
  let layout: Slot[] = []
  let grid = false
  let chosen = 0
  const turn = { position: 0 }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let drag: { id:number, x:number, y:number, start:number, last:number, lastTime:number, speed:number, unit:number, moved:boolean } | undefined

  function draw() {
    const count = cards.length
    if (count < 2 || grid) return
    cards.forEach((card, i) => {
      const rank = mod(i - turn.position, count)
      const k = Math.floor(rank)
      const start = layout[k], end = layout[(k+1)%count]
      const [x,y,size,angle] = start.map((p,j) => p + (end[j]-p)*(rank-k))
      const arc = count === 2 ? Math.sin(rank*Math.PI) : 0
      Object.assign(card.style, {
        left: x+'%', top: (y + arc*25)+'%', width: size+'cqw',
        transform: `translate(-50%,-50%) perspective(55cqw) rotateY(${angle}deg)`,
        zIndex: String(Math.round(y + arc*25)),
        filter: `brightness(${Math.min(1,.61+y*.008)})`,
      })
    })
  }
  function resize() {
    layout = positions(cards.length, stage.clientWidth <= 620)
    draw()
  }
  new ResizeObserver(resize).observe(stage)

  function settle(index: number) {
    if (cards.length < 2) return
    const next = mod(index,cards.length)
    if (!grid && next !== chosen) playCue('orbit')
    chosen = next
    onSelect(chosen)
    gsap.killTweensOf(turn)
    if (grid || reduced.matches) {
      turn.position = chosen
      draw()
    } else {
      gsap.to(turn, { position:index, duration:.56, ease:'power3.out', onUpdate:draw,
        onComplete:()=>{ turn.position=chosen; draw() } })
    }
  }
  function move(amount:number) {
    if (drag || cards.length<2) return
    const current = chosen + Math.round((turn.position - chosen)/cards.length)*cards.length
    settle(current + amount)
  }
  function select(index:number) {
    const delta = mod(index-chosen,cards.length)
    move(delta>cards.length/2 ? delta-cards.length : delta)
  }
  stage.addEventListener('pointerdown',e=>{
    if (grid || cards.length<2 || e.button!==0 || !e.isPrimary) return
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, start:turn.position, last:e.clientX,
      lastTime:e.timeStamp, speed:0, unit:Math.max(88,stage.clientWidth*.225), moved:false }
  })
  stage.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return
    const dx = e.clientX - drag.x
    if (!drag.moved) {
      const dy = Math.abs(e.clientY-drag.y)
      if (Math.max(Math.abs(dx),dy)<6) return
      if (Math.abs(dx)<=dy) { drag=undefined; return }
      gsap.killTweensOf(turn)
      drag.moved=true
      drag.start=turn.position
      stage.classList.add('is-dragging')
      stage.setPointerCapture(e.pointerId)
    }
    const elapsed = Math.max(8, e.timeStamp - drag.lastTime)
    drag.speed = (drag.last-e.clientX)/elapsed/drag.unit
    drag.last=e.clientX
    drag.lastTime=e.timeStamp
    turn.position=drag.start-dx/drag.unit
    draw()
  })
  function finish(e: PointerEvent) {
    if (!drag || drag.id!==e.pointerId) return
    const last = drag
    drag=undefined
    if (!last.moved) return
    stage.classList.remove('is-dragging')
    const drift = e.type==='pointerup' && e.timeStamp-last.lastTime<90 && !reduced.matches
      ? gsap.utils.clamp(-1.2,1.2,last.speed*90) : 0
    settle(Math.round(turn.position+drift))
  }
  // Touch starts with implicit capture on the card. Moving capture to the
  // stage also fires a bubbling loss on that child, while the swipe continues.
  stage.addEventListener('lostpointercapture',event=>{
    if (event.target===stage) finish(event)
  })
  window.addEventListener('pointerup',finish)
  window.addEventListener('pointercancel',finish)
  stage.addEventListener('dragstart',e=>e.preventDefault())

  function reset(index:number, asGrid:boolean) {
    drag=undefined
    gsap.killTweensOf(turn)
    stage.classList.remove('is-dragging')
    cards=Array.from(stage.querySelectorAll('button'))
    chosen=turn.position=Math.max(0,index)
    grid=asGrid
    stage.classList.toggle('wx-grid',grid)
    stage.dataset.total=String(cards.length)
    resize()
  }
  return { move, select, reset }
}
