// Only the body moves. Hand its fractional offset to the native scroll area
// whenever a reader takes over, so touch, wheel and keyboard stay native.
export function mountReleaseScroll(viewport:HTMLElement, table:HTMLTableElement, toggle:HTMLButtonElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const speed = 17 // CSS pixels per second, about three seconds per row
  let playing = !reduced.matches
  let visible = false, hovered = false, touching = false, focused = false
  let frame:number | undefined
  let idle:number | undefined
  let previous = 0, offset = 0
  const heights = new Map<HTMLTableRowElement,number>()

  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
    viewport.removeAttribute('data-running')
    previous = 0
    if (offset) {
      table.tBodies[0].style.transform = ''
      viewport.scrollTop += offset
      offset = 0
    }
  }

  function tick(now:number) {
    const body = table.tBodies[0]
    if (!previous) {
      offset = Math.max(0,viewport.scrollTop)
      viewport.scrollTop = 0
    } else {
      offset += Math.min(now - previous,100) * speed / 1000
    }
    previous = now
    // Recycle only fully hidden rows. Keep the remainder at every seam.
    let height = heights.get(body.rows[0])
    while (height && offset >= height) {
      offset -= height
      body.append(body.rows[0])
      height = heights.get(body.rows[0])
    }
    body.style.transform = 'translate3d(0,' + (-offset) + 'px,0)'
    frame = requestAnimationFrame(tick)
  }

  function schedule() {
    if (!playing || !visible || toggle.hidden || document.hidden || hovered || touching || focused || idle !== undefined) {
      stop()
    } else if (frame === undefined) {
      viewport.setAttribute('data-running','')
      frame = requestAnimationFrame(tick)
    }
  }
  function setPlaying(value:boolean) {
    playing = value
    toggle.dataset.playing = String(playing)
    toggle.querySelector('span')!.textContent = playing ? '暂停滚动' : '继续滚动'
    schedule()
  }
  function measure() {
    heights.clear()
    for (const row of table.tBodies[0].rows) heights.set(row,row.getBoundingClientRect().height)
    viewport.style.setProperty('--head-height',table.tHead!.offsetHeight+'px')
    const spare = viewport.scrollHeight - viewport.clientHeight
    // A full extra row is needed to fill the lower edge during a loop.
    toggle.hidden = spare < 1 || spare + .5 < Math.max(0,...heights.values())
    if (spare > 0) viewport.tabIndex = 0
    else viewport.removeAttribute('tabindex')
    schedule()
  }
  function settle() {
    clearTimeout(idle)
    idle = window.setTimeout(()=>{idle=undefined; schedule()},2500)
    schedule()
  }
  viewport.addEventListener('pointerenter',e=>{
    if (e.pointerType==='mouse') {hovered=true; schedule()}
  })
  viewport.addEventListener('pointerleave',e=>{
    if (e.pointerType==='mouse') {hovered=false; schedule()}
  })
  viewport.addEventListener('focus',()=>{ focused=viewport.matches(':focus-visible'); schedule() })
  viewport.addEventListener('blur',()=>{ focused=false; schedule() })
  viewport.addEventListener('wheel',settle,{passive:true})
  viewport.addEventListener('touchstart',()=>{ touching=true; schedule() },{passive:true})
  const touchEnd = () => {touching=false; settle()}
  viewport.addEventListener('touchend',touchEnd,{passive:true})
  viewport.addEventListener('touchcancel',touchEnd,{passive:true})
  viewport.addEventListener('scroll',()=>{if (idle !== undefined) settle()},{passive:true})
  toggle.addEventListener('click',()=>{
    clearTimeout(idle)
    idle=undefined
    setPlaying(!playing)
  })
  reduced.addEventListener('change',()=>setPlaying(!reduced.matches))
  document.addEventListener('visibilitychange',schedule)
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting
    schedule()
  }).observe(viewport)
  const observer = new ResizeObserver(measure)
  observer.observe(viewport)
  observer.observe(table)
  setPlaying(playing)
  return { stop, measure }
}
