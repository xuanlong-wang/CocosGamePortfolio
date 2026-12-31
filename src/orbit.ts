import { loadPicture, whenNear } from './nearby'
import { playCue } from './sound'

const mod = (n:number, length:number) => (n % length + length) % length
const clamp = (n:number, min:number, max:number) => Math.min(max,Math.max(min,n))
const radians = Math.PI / 180
const degreesPerSecond = 46.15 / 5.4
// The centred 240° arc stays in view. Feather both ends before the index wraps.
const edge = 120, feather = 37

type Drag = {
  id:number, x:number, y:number, start:number, last:number, lastTime:number,
  speed:number, unit:number, moved:boolean
}
type Glide = { from:number, to:number, elapsed:number, duration:number }

export function createOrbit(stage:HTMLElement, onSelect:(index:number)=>void) {
  const root=stage.closest<HTMLElement>('#works')!
  const control=root.querySelector<HTMLButtonElement>('#wx-playback')!
  const title=root.querySelector<HTMLElement>('.wx-switchtitle strong')!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let cards:HTMLButtonElement[]=[]
  let phase=0, chosen=0, grid=false
  let width=0, height=0, rx=0, ry=0, cy=0, step=0, base=0
  let drag:Drag | undefined
  let glide:Glide | undefined
  let frame=0, lastTick=0, resumeAt=0, suppressClickUntil=0
  let visible=false, held=false, paused=reduced.matches, keyboard=false, pressing=false
  const ring=()=>!grid && cards.length>1
  const autoplay=()=>ring() && !paused && !held && !drag && !pressing && !keyboard

  let prepared=false

  // The current arc spans at most seven cards. Warm one extra on both
  // sides, including the wraparound, only when the centre card changes.
  function loadWindow() {
    if (!prepared || !cards.length) return
    const load=(card:HTMLButtonElement)=>card.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(loadPicture)
    if (grid || cards.length<=9) return cards.forEach(load)
    load(cards[chosen])
    for (let offset=1;offset<=4;offset++) {
      load(cards[mod(chosen+offset,cards.length)])
      load(cards[mod(chosen-offset,cards.length)])
    }
  }
  function prepare() {
    if (prepared) return
    prepared=true
    loadWindow()
  }
  // A click warms the first arc. Also cover fragment links and back/forward.
  whenNear(stage,prepare,document.documentElement.dataset.entry ? '0px' : '280px 0px')

  function updateControl() {
    control.hidden=!ring()
    const stopped=paused || held
    control.dataset.paused=String(stopped)
    control.setAttribute('aria-label',stopped?'继续作品轮播':'暂停作品轮播')
    title.setAttribute('aria-live',autoplay()?'off':'polite')
  }

  function choose(index:number) {
    if (index===chosen) return
    chosen=index
    loadWindow()
    onSelect(index)
  }

  function draw() {
    if (!ring() || !width) return
    const count=cards.length
    const compact=base>.25
    const overflow=count>6
    const near=compact ? .305 : .193
    const far=count>4 ? (compact ? .115 : .065) : (compact ? .168 : .099)
    const origin=width*base/2
    cards.forEach((card,i)=>{
      // A signed distance gives each project a single continuous path, even
      // when there are more projects than fit on one visible revolution.
      const offset=mod(i-phase+count/2,count)-count/2
      const degrees=offset*step
      const distance=Math.abs(degrees)
      if (overflow && distance>=edge+feather) {
        if (!card.hidden) card.hidden=true
        return
      }
      if (card.hidden) card.hidden=false
      const sin=Math.sin(degrees*radians), cos=Math.cos(degrees*radians)
      const depth=(cos+1)/2
      const t=overflow ? clamp((distance-edge+feather)/(2*feather),0,1) : 0
      const mist=t*t*(3-2*t)
      const x=width/2+rx*sin-origin, y=cy+ry*cos-origin
      const scale=(far+(near-far)*depth**(count>4?2.85:1.44))/base
      const yaw=-sin*(compact?22:27)
      const alpha=(1-mist)*(.81+.19*depth)
      const blur=mist*(compact?3.54:4.6)
      card.style.transform=`translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) scale(${scale.toFixed(5)}) perspective(${width*.77}px) rotateY(${yaw.toFixed(2)}deg)`
      card.style.zIndex=String(5+Math.round(depth*100))
      card.style.opacity=alpha.toFixed(3)
      card.style.filter=`brightness(${(.73+.27*depth).toFixed(3)})`+
        (blur>.025 ? ` blur(${(blur/scale).toFixed(2)}px)` : '')
      if (card.disabled!==(alpha<.36)) card.disabled=alpha<.36
    })
    choose(mod(Math.round(phase),count))
  }

  function resize() {
    if (!ring()) return
    const rect=stage.getBoundingClientRect()
    width=rect.width
    height=rect.height
    // Read the same ellipse and base card width used by the CSS track.
    const css=getComputedStyle(stage)
    const ratio=(key:string)=>parseFloat(css.getPropertyValue('--orbit-'+key))/100
    rx=width*ratio('rx')
    ry=height*ratio('ry')
    cy=height*ratio('cy')
    base=ratio('size')
    step=360/Math.min(cards.length,base>.25?6.55:7.6)
    draw()
  }

  function schedule() {
    if (!frame && visible && !document.hidden && ring() && (glide || autoplay())) {
      frame=requestAnimationFrame(tick)
    }
  }
  function tick(now:number) {
    frame=0
    const dt=lastTick ? clamp(now-lastTick,0,72) : 0
    lastTick=now
    if (glide) {
      glide.elapsed+=dt
      const t=Math.min(1,glide.elapsed/glide.duration)
      phase=glide.from+(glide.to-glide.from)*(1-(1-t)**3*(1+2*t))
      if (t===1) {
        phase=mod(glide.to,cards.length)
        glide=undefined
        resumeAt=now+1400
      }
      draw()
    } else if (autoplay() && now>=resumeAt) {
      phase=mod(phase+dt*degreesPerSecond/(1000*step),cards.length)
      draw()
    }
    schedule()
    if (!frame) lastTick=0
  }
  function visibility() {
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame)
      frame=lastTick=0
    } else schedule()
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; visibility()}).observe(stage)
  new ResizeObserver(resize).observe(stage)
  document.addEventListener('visibilitychange',visibility)
  reduced.addEventListener('change',()=>{
    paused=reduced.matches
    if (paused && glide) settle(glide.to)
    updateControl()
    schedule()
  })

  function settle(to:number) {
    const distance=Math.abs(to-phase)
    if (!ring() || !visible || reduced.matches || distance<.001) {
      glide=undefined
      phase=mod(to,cards.length)
      choose(phase)
      draw()
    } else {
      glide={from:phase,to,duration:Math.min(770,280+145*distance),elapsed:0}
    }
    lastTick=0
    resumeAt=performance.now()+1400
    schedule()
  }
  function move(delta:number) {
    if (drag || cards.length<2) return
    if (!grid) playCue('orbit')
    settle(Math.round(glide?.to ?? phase)+delta)
  }
  function select(index:number) {
    if (drag || cards.length<2) return
    if (!grid) playCue('orbit')
    const n=cards.length
    settle(index+Math.round((phase-index)/n)*n)
  }
  function hold(value:boolean) {
    if (held===value) return
    held=value
    if (held && ring() && !drag) settle(Math.round(phase))
    if (!held) resumeAt=performance.now()+350
    updateControl()
    schedule()
  }
  function togglePlayback() {
    paused=!held && !paused
    resumeAt=0
    updateControl()
    schedule()
  }

  // Freeze the current work between pointer-down and activation of its links.
  root.addEventListener('pointerdown',e=>{
    pressing=!!(e.target as Element).closest('.wx-actions')
  })
  root.addEventListener('focusin',e=>{
    const target=e.target as HTMLElement
    keyboard=target.matches(':focus-visible') && !!target.closest('[data-work],[data-turn],.wx-actions')
    updateControl()
  })
  root.addEventListener('focusout',()=>{
    keyboard=false
    updateControl()
    schedule()
  })
  stage.addEventListener('pointerdown',e=>{
    if (!ring() || e.button!==0 || !e.isPrimary || drag) return
    glide=undefined
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:phase,last:e.clientX,
      lastTime:e.timeStamp,speed:0,unit:width*(base>.25 ? .33 : .235),moved:false}
  })
  stage.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return
    const dx=e.clientX-drag.x
    if (!drag.moved) {
      const dy=Math.abs(e.clientY-drag.y)
      if (Math.max(Math.abs(dx),dy)<6) return
      if (Math.abs(dx)<=dy) {drag=undefined; schedule(); return}
      drag.moved=true
      stage.classList.add('is-dragging')
      stage.setPointerCapture(e.pointerId)
    }
    drag.speed=(drag.last-e.clientX)/Math.max(8,e.timeStamp-drag.lastTime)/drag.unit
    drag.last=e.clientX
    drag.lastTime=e.timeStamp
    phase=drag.start-dx/drag.unit
    draw()
  })
  function finish(e:PointerEvent) {
    if (pressing) {pressing=false; schedule()}
    if (!drag || drag.id!==e.pointerId) return
    const last=drag
    drag=undefined
    if (!last.moved) {schedule(); return}
    stage.classList.remove('is-dragging')
    suppressClickUntil=performance.now()+260
    const drift=e.type==='pointerup' && e.timeStamp-last.lastTime<95 && !reduced.matches
      ? clamp(last.speed*110,-1.25,1.25) : 0
    const target=Math.round(phase+drift)
    if (target!==Math.round(last.start)) playCue('orbit')
    settle(target)
  }
  // Transferring implicit touch capture from a card must not end the swipe.
  stage.addEventListener('lostpointercapture',e=>{if(e.target===stage)finish(e)})
  window.addEventListener('pointerup',finish)
  window.addEventListener('pointercancel',finish)
  stage.addEventListener('dragstart',e=>e.preventDefault())
  stage.addEventListener('click',e=>{
    if (e.detail && performance.now()<suppressClickUntil) e.stopPropagation()
  },true)

  function reset(index:number,asGrid:boolean) {
    drag=glide=undefined
    stage.classList.remove('is-dragging')
    cards=Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-work]'))
    chosen=phase=Math.max(0,index)
    grid=asGrid
    stage.classList.toggle('wx-grid',grid)
    stage.classList.toggle('is-ring',ring())
    stage.dataset.total=String(cards.length)
    stage.dataset.overflow=String(cards.length>6)
    loadWindow()
    resumeAt=lastTick=suppressClickUntil=0
    resize()
    updateControl()
    schedule()
  }
  return {move,select,reset,hold,togglePlayback,prepare}
}
