import { createSculpture } from '../sculpture'
import { setEntrySound } from '../sound'

const duration = 1640

export function mountEntrance(intro:HTMLElement, header:HTMLElement, reduced:MediaQueryList, onOpen:()=>void) {
  const root = document.documentElement
  const gate = document.getElementById('entrance')!
  const button = document.getElementById('open-portfolio')!
  const replay = document.getElementById('return-entry')!
  const title = document.getElementById('intro-title')!
  const menu = header.querySelector<HTMLButtonElement>('.home-menu')!
  const behind = document.querySelectorAll<HTMLElement>(
    '#home > section:not(#intro), .introduction, .home-hints, .home-nav :is(.site-mark, nav, .home-menu)'
  )
  const copy = intro.querySelectorAll<HTMLElement>('.introduction > *, .home-hints')
  const scene = createSculpture(intro.querySelector('.sculpture')!, reduced, () => begin(false))
  let animating = false
  let frame = 0

  function lock(locked:boolean) {
    for (const element of behind) element.inert = locked
    if (locked) menu.setAttribute('aria-expanded','false')
    gate.inert = !locked || animating
  }
  function top() {
    window.scrollTo({top:0,behavior:'instant'})
  }
  function finish(keyboard:boolean) {
    cancelAnimationFrame(frame)
    animating = false
    delete root.dataset.entry
    header.classList.remove('cover')
    document.body.style.removeProperty('opacity')
    scene?.setEntry(1)
    lock(false)
    if (keyboard) title.focus({preventScroll:true})
  }
  // The camera, the button and the heading share the same timeline. A short
  // fade replaces the camera move for reduced motion and for the return trip.
  function transition(returning:boolean, keyboard:boolean) {
    animating = true
    const fade = reduced.matches || returning
    const length = returning ? (reduced.matches ? 110 : 450) : (fade ? 265 : duration)
    const start = performance.now()
    let switched = false
    root.dataset.entry = returning ? 'returning' : fade ? 'waiting' : 'opening'
    lock(true)
    if (!fade) for (const element of copy) element.classList.add('reveal-in')
    function advance(now:number) {
      const u = Math.min(1,Math.max(0,(now-start)/length))
      if (fade) {
        const t = u < .46 ? u/.46 : (1-u)/.54
        document.body.style.opacity = String(1-.94*t*t*(3-2*t))
        if (!switched && u >= .46) {
          switched = true
          root.dataset.entry = returning ? 'waiting' : 'revealing'
          header.classList.toggle('cover',returning)
          scene?.setEntry(returning ? 0 : 1)
        }
      } else {
        scene?.setEntry(u)
        if (u > .28) header.classList.remove('cover')
      }
      if (u < 1) frame = requestAnimationFrame(advance)
      else if (!returning) finish(keyboard)
      else {
        animating = false
        document.body.style.removeProperty('opacity')
        gate.inert = false
        if (keyboard) button.focus({preventScroll:true})
      }
    }
    frame = requestAnimationFrame(advance)
  }
  function begin(keyboard:boolean) {
    if (animating || root.dataset.entry !== 'waiting') return
    // Resume Web Audio in the user activation itself, before any frame or fetch.
    setEntrySound(false)
    onOpen()
    scene?.hover(false)
    top()
    transition(false,keyboard)
  }
  function reset(keyboard:boolean) {
    if (animating || root.hasAttribute('data-entry')) return
    setEntrySound(true)
    if (location.hash) history.replaceState(history.state,'',location.pathname+location.search)
    top()
    transition(true,keyboard)
  }
  button.onclick = e => begin(e.detail === 0)
  replay.onclick = e => reset(e.detail === 0)
  button.addEventListener('pointerenter',() => scene?.hover(!reduced.matches))
  button.addEventListener('pointermove',e => {
    if (reduced.matches || e.pointerType !== 'mouse') return
    const rect = button.getBoundingClientRect()
    button.style.setProperty('--mx',(e.clientX-rect.x-rect.width/2)*.062+'px')
    button.style.setProperty('--my',(e.clientY-rect.y-rect.height/2)*.084+'px')
  })
  button.addEventListener('pointerleave',() => {
    scene?.hover(false)
    button.style.removeProperty('--mx')
    button.style.removeProperty('--my')
  })
  document.addEventListener('keydown',e => {
    if (e.defaultPrevented || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
    const page = e.target === document.body || e.target === root
    if (e.key === 'Enter' && root.dataset.entry === 'waiting' && (page || e.target === button)) {
      e.preventDefault()
      begin(true)
    }
    if (e.key === 'Escape' && scrollY < 2 && (page || e.target === title) &&
        !document.querySelector('dialog[open], .home-nav [aria-expanded="true"]')) reset(true)
  })

  // Fragment links are public entry points even if one is pasted over an
  // already open tab. Don't trap them behind overflow:hidden or inert sections.
  window.addEventListener('hashchange',() => {
    if (!root.hasAttribute('data-entry') || !location.hash) return
    finish(false)
    setEntrySound(false)
    document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
  })
  if (root.dataset.entry === 'waiting') {
    header.classList.add('cover')
    lock(true)
    top()
    window.addEventListener('pageshow',() => {
      if (root.hasAttribute('data-entry')) top()
    })
  } else gate.inert = true
  return scene
}
