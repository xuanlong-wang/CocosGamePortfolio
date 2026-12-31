import { projects } from './projects'
import { playCue } from './sound'
import { loadPicture, whenNear } from './nearby'

// Prefer a landscape illustration. Newly added games can use their existing icon.
const artwork: Record<string, string> = {
  'zombie-cleanup': 'card.webp',
  'block-isle': 'card.webp',
  'block-skipper': 'card.webp',
  'twigspan-ants': 'card.webp',
  'starpatch-pier': 'card.webp',
  'parcel-perch': 'card.webp',
  'playable-parcel-perch': 'kitten.webp',
  'curly-yarn': 'card.webp',
}

export function mountResumeCarousel() {
  const section = document.querySelector<HTMLElement>('.resume-selected')!
  const viewport = section.querySelector<HTMLElement>('.resume-games')!
  const track = section.querySelector<HTMLElement>('.game-track')!
  const controls = section.querySelector<HTMLElement>('.game-controls')!
  const toggle = section.querySelector<HTMLButtonElement>('#games-toggle')!
  const portable = import.meta.env.MODE === 'portable'
  const base = portable ? '../' : import.meta.env.BASE_URL
  section.querySelector<HTMLAnchorElement>('.resume-all')!.href = base + (portable ? 'index.html' : '') + '#works'

  const ordered = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
  for (const game of ordered) {
    const art = artwork[game.id] ?? (game.format === '试玩广告' ? 'card.webp' : undefined)
    const link = document.createElement('a')
    link.dataset.game = game.id
    if (game.format === '试玩广告') link.setAttribute('aria-label', game.title + ' · 试玩广告')
    link.href = portable ? '../' + game.href : game.href
    link.draggable = false
    link.innerHTML = `
      <span class="game-art"><img alt="" draggable="false"></span>
      <span class="game-title"><span></span>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>
      </span>`
    const image = link.querySelector('img')!
    image.fetchPriority = 'low'
    image.dataset.src = art ? base + 'images/' + game.id + '/' + art
      : (portable ? '../' : '') + game.icon
    link.querySelector('.game-title span')!.textContent = game.title
    track.append(link)
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !reduced.matches
  let inView = false
  let nearby = false
  const speed = 36 // CSS pixels per second
  let stride = 0
  let offset = 0 // Fraction of one card and its gap, preserved across resizes.
  let frame: number | undefined
  let lastTime = 0
  let step: { direction: 1 | -1, start: number, progress: number } | undefined
  let gesture: { id: number, x: number, y: number } | undefined
  let suppressClick = false
  let keyboardFocus = false
  let count = 0

  function updateLinks() {
    // The next card is already partly exposed while the first is leaving.
    // Keep that link clickable, but don't tab to it until it enters the row.
    track.querySelectorAll('a').forEach((card, i) => {
      card.inert = i > count
      card.tabIndex = i < count ? 0 : -1
      // The track recycles its nodes. Keep the previous card and the next
      // two ready for swipes, without preloading every landscape illustration.
      if (nearby && (i <= count + 1 || i === track.childElementCount - 1)) {
        loadPicture(card.querySelector('img')!)
      }
    })
  }

  function advance(amount: number) {
    offset += amount
    // Move only fully clipped cards. Preserve the remainder so crossing a
    // boundary never consumes a frame or resets the velocity.
    if (offset >= 1 || offset < 0) {
      while (offset >= 1) {
        track.append(track.firstElementChild!)
        offset -= 1
      }
      while (offset < 0) {
        track.prepend(track.lastElementChild!)
        offset += 1
      }
      updateLinks()
    }
    track.style.transform = `translate3d(${-offset * stride}px,0,0)`
  }

  function tick(now: number) {
    frame = undefined
    if (step) {
      const t = Math.min(1, Math.max(0, (now - step.start) / 420))
      const progress = 1 - (1 - t) ** 3
      advance((progress - step.progress) * step.direction)
      step.progress = progress
      if (t === 1) step = undefined
    } else if (lastTime) {
      advance(Math.min(now - lastTime, 100) * speed / (1000 * stride))
    }
    lastTime = now
    schedule()
  }

  function schedule() {
    const active = step || (playing && !keyboardFocus && !gesture)
    if (!active || !inView || document.hidden || controls.hidden || !stride) {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      lastTime = 0
    } else if (frame === undefined) {
      frame = requestAnimationFrame(tick)
    }
  }

  function setPlaying(value: boolean) {
    playing = value
    toggle.dataset.playing = String(value)
    toggle.title = value ? '暂停轮播' : '播放轮播'
    toggle.setAttribute('aria-label', toggle.title)
    schedule()
  }

  function resize() {
    count = Number(getComputedStyle(viewport).getPropertyValue('--cards'))
    controls.hidden = track.childElementCount <= count
    if (!controls.hidden) {
      stride = track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left
    } else {
      offset = stride = 0
      step = undefined
    }
    updateLinks()
    advance(0)
    schedule()
  }

  function move(direction: 1 | -1) {
    if (controls.hidden) return
    playCue('orbit')
    if (step) {
      advance((1 - step.progress) * step.direction)
      step = undefined
    }
    if (reduced.matches || keyboardFocus) {
      const focusCard = keyboardFocus
      advance(direction)
      if (focusCard) track.querySelector('a')!.focus({preventScroll:true})
    } else {
      step = {direction, start:performance.now(), progress:0}
    }
    schedule()
  }

  section.querySelector('#games-prev')!.addEventListener('click', () => move(-1))
  section.querySelector('#games-next')!.addEventListener('click', () => move(1))
  toggle.addEventListener('click', () => setPlaying(!playing))
  section.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    move(e.key === 'ArrowLeft' ? -1 : 1)
  })

  viewport.addEventListener('focusin', e => {
    keyboardFocus = (e.target as HTMLElement).matches(':focus-visible')
    if (keyboardFocus) {
      // Give keyboard users a complete, stationary row of links.
      step = undefined
      advance(-offset)
      schedule()
    }
  })
  viewport.addEventListener('focusout', () => {
    keyboardFocus = false
    schedule()
  })
  viewport.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY}
    suppressClick = false
    schedule()
  })
  window.addEventListener('pointercancel', e => {
    if (gesture?.id !== e.pointerId) return
    gesture = undefined
    schedule()
  })
  window.addEventListener('pointerup', e => {
    if (gesture?.id !== e.pointerId) return
    const dx = e.clientX - gesture.x
    const dy = e.clientY - gesture.y
    gesture = undefined
    suppressClick = Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)
    if (suppressClick) move(dx < 0 ? 1 : -1)
    else schedule()
  })
  viewport.addEventListener('click', e => {
    if (suppressClick && e.detail) e.preventDefault()
    suppressClick = false
  })

  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', () => setPlaying(!reduced.matches))
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    schedule()
  }).observe(viewport)
  new ResizeObserver(resize).observe(viewport)
  whenNear(viewport, () => {
    nearby = true
    updateLinks()
  })
  setPlaying(playing)
  resize()
}
