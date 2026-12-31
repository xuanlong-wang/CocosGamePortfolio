import './sound.css'
import { SoundEngine, prepareEntrance, type Cue, type Levels } from './sound-engine'
export type { Cue } from './sound-engine'

const settingsKey = 'portfolio.sound.v1'
const cursorKey = 'portfolio.afterglow'
const defaults: Levels = { muted: false, music: 44, effects: 70 }

function readLevels(): Levels {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || 'null')
    if (typeof saved?.muted === 'boolean' && [saved.music, saved.effects].every(
      v => Number.isInteger(v) && v >= 0 && v <= 100,
    )) return saved
  } catch { /* Local files and private browsing may disable storage. */ }
  return { ...defaults }
}

let levels = readLevels()
let waiting = document.documentElement.dataset.entry === 'waiting'
let opening = !levels.muted && levels.effects > 0
let engine: SoundEngine | undefined
let recording: HTMLVideoElement | undefined
let pendingPosition: number | undefined
let refresh = () => {}

function activate(forAction = false, deferLoad = false) {
  if (waiting || document.hidden || levels.muted || !(levels.music || levels.effects)) return
  if (!engine) {
    try { engine = new SoundEngine(() => refresh(), opening && pendingPosition === undefined) }
    catch { return } // Audio support is optional. Navigation always works.
  }
  if (pendingPosition !== undefined) {
    engine.seek(pendingPosition)
    pendingPosition = undefined
  }
  // An audible gameplay recording temporarily takes the music channel.
  // Keep the user's volume and the background track's playhead intact.
  const audible = recording && !recording.paused && !recording.muted && recording.volume > 0
  engine.enable(audible ? { ...levels, music: 0 } : levels, forAction, deferLoad)
}

// Called synchronously by the entrance button, touch or Enter key. An
// ordinary internal navigation keeps the existing cursor handoff instead.
export function setEntrySound(hold:boolean) {
  if (waiting===hold) return
  waiting=hold
  pendingPosition=undefined
  opening=!levels.muted && levels.effects>0
  if (hold) {
    engine?.resetEntrance()
  } else {
    if(opening) engine?.armChime()
    activate()
  }
  refresh()
}

export function playCue(name: Cue) {
  if (waiting || levels.muted || !levels.effects || document.hidden) return
  if (!engine?.playing) activate(true)
  engine?.cue(name)
}

// Each channel keeps its own volume. Muting the site never overwrites either.
const speaker = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="aud-on" d="M16 8q4 4 0 8m3-11q6 7 0 14"/><path class="aud-off" d="m16 9 6 6m0-6-6 6"/></svg>'
function channel(id: string, title: string) {
  return `<div class="aud-channel">
    <label for="aud-${id}">${title}</label><span></span>
    <button type="button">${speaker}</button>
    <input id="aud-${id}" type="range" min="0" max="100" step="1">
  </div>`
}

export function mountSound(video?: HTMLVideoElement, contentReady?: Promise<void>) {
  if (!window.AudioContext) return
  if (video) {
    recording = video
    // Removing the src on close can cancel the queued pause event. The
    // emptied event also covers that reset and restores the music level.
    for (const event of ['playing', 'pause', 'volumechange', 'ended', 'emptied']) {
      video.addEventListener(event, () => { if (engine?.playing) activate(true) })
    }
  }
  const anchor = document.querySelector<HTMLElement>('header .site-mark, header .back')!
  const dock = document.createElement('div')
  dock.className = 'aud-dock'
  dock.innerHTML = `
    <button type="button" class="aud-power" aria-label="开启声音">
      <span class="aud-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      ${speaker}
    </button>
    <button type="button" class="aud-more" aria-expanded="false" aria-controls="aud-mixer" aria-label="声音设置" title="声音设置">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>
    </button>
    <div id="aud-mixer" role="group" aria-label="声音设置" hidden>
      <div class="aud-title">浮光 <span>Afterglow</span></div>
      ${channel('music','背景音乐')}
      ${channel('effects','交互音效')}
    </div>`
  anchor.after(dock)
  const power = dock.querySelector<HTMLButtonElement>('.aud-power')!
  const more = dock.querySelector<HTMLButtonElement>('.aud-more')!
  const panel = dock.querySelector<HTMLElement>('#aud-mixer')!
  const previous = { ...defaults }
  const channels = (['music', 'effects'] as const).map(key => {
    const slider = dock.querySelector<HTMLInputElement>('#aud-' + key)!
    const row = slider.parentElement!
    const toggle = row.querySelector('button')!
    const title = row.querySelector('label')!.textContent!
    const value = row.querySelector('span')!
    function adjust(volume: number) {
      if (volume && levels.muted) levels.muted = false
      levels[key] = volume
      save()
    }
    slider.oninput = () => adjust(slider.valueAsNumber)
    slider.onchange = () => { if (key === 'effects') playCue('filter') }
    toggle.onclick = () => {
      adjust(levels[key] ? 0 : previous[key])
      if (key === 'effects' && levels.effects) playCue('filter')
    }
    return () => {
      const volume = levels[key]
      if (volume) previous[key] = volume
      value.textContent = volume + '%'
      slider.value = String(volume)
      slider.setAttribute('aria-valuetext', value.textContent)
      slider.style.setProperty('--aud-level', value.textContent)
      toggle.title = (volume ? '静音' : '恢复') + title
      toggle.setAttribute('aria-label', toggle.title)
      toggle.setAttribute('aria-pressed', String(!volume))
    }
  })

  refresh = () => {
    const silent = levels.muted || !(levels.music || levels.effects)
    const live = !silent && !!engine?.playing
    dock.dataset.state = silent ? 'muted' : live ? 'playing' : 'ready'
    power.title = silent ? '取消静音' : live || waiting ? '静音' : '开启声音'
    power.dataset.label = silent ? '已静音' : '声音开启'
    power.setAttribute('aria-label', power.title)
    for (const update of channels) update()
  }
  // A new visit gives the first frame (or first PDF page) a head start.
  // Gestures and a track handed off from another page never wait for it.
  let painted = false
  function afterPaint() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      painted = true
      if (document.hidden || levels.muted) return
      if (waiting) prepareEntrance(levels)
      else engine?.load(levels)
    }))
  }
  if (contentReady) void contentReady.then(afterPaint, afterPaint)
  else if (document.readyState === 'complete') afterPaint()
  else window.addEventListener('load', afterPaint, {once:true})

  function apply(initial = false) {
    if (levels.muted || !(levels.music || levels.effects)) {
      opening = false
      engine?.pause()
    } else if(waiting) {
      if (painted && !document.hidden) prepareEntrance(levels)
    } else {
      // Check autoplay permission at startup. A background download must
      // never change when the browser first checks for a user gesture.
      activate(false, initial && pendingPosition === undefined)
    }
    refresh()
  }
  function save() {
    try { localStorage.setItem(settingsKey, JSON.stringify(levels)) } catch { /* Session only */ }
    apply()
  }
  power.onclick = () => {
    if (!levels.music && !levels.effects) levels = { ...previous, muted: false }
    else levels.muted = !levels.muted && (waiting || !!engine?.playing)
    save()
  }

  function placePanel() {
    if (panel.hidden) return
    const left = dock.getBoundingClientRect().left
    panel.style.left = Math.min(0, window.innerWidth - left - panel.offsetWidth - 12) + 'px'
  }
  function expand(open: boolean) {
    panel.hidden = !open
    more.setAttribute('aria-expanded', String(open))
    placePanel()
  }
  more.onclick = () => {
    if (!engine?.playing) activate()
    expand(panel.hidden)
  }
  window.addEventListener('resize', placePanel)
  // Some browsers permit sound at load, others require a user activation.
  // The dock handles its own gestures so the first press cannot enable and
  // immediately mute a previously suspended context.
  function retry(event: Event) {
    if (waiting || !event.isTrusted || engine?.playing || dock.contains(event.target as Node)) return
    // A control's own feedback replaces the chime when it unlocks audio.
    activate(event.target instanceof Element && !!event.target.closest('button, a, summary, [role="button"]'))
  }
  document.addEventListener('pointerdown', event => {
    if (!dock.contains(event.target as Node)) expand(false)
    if (event.pointerType === 'mouse') retry(event)
  }, true)
  document.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') retry(event)
  }, true)
  document.addEventListener('keydown', event => {
    if (!event.repeat && !event.metaKey && !event.altKey && !event.ctrlKey && event.key !== 'Escape') retry(event)
  }, true)
  dock.addEventListener('focusout', event => {
    if (event.relatedTarget && !dock.contains(event.relatedTarget as Node)) expand(false)
  })
  dock.addEventListener('keydown', event => {
    // Arrow keys on the sliders must not turn a gallery behind the mixer.
    event.stopPropagation()
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault()
      expand(false)
      more.focus({preventScroll:true})
    }
  })
  // Modal image/video viewers make the header inert. Keep the same controls
  // in the top layer until the viewer closes.
  const dialogs = document.querySelectorAll('dialog')
  const observer = new MutationObserver(() => {
    expand(false)
    const dialog = document.querySelector('dialog[open]')
    if (dialog) dialog.append(dock)
    else anchor.after(dock)
  })
  for (const dialog of dialogs) observer.observe(dialog, {attributes:true, attributeFilter:['open']})

  document.addEventListener('click', event => {
    const target = event.target
    if (waiting || !event.isTrusted || !(target instanceof Element) || dock.contains(target)) return
    // Snapshot toggle state before handlers replace the selected buttons.
    const action = target.closest('button, a, summary')
    if (!engine?.playing) activate(!!action)
    else engine.load(levels)
    if (!action || action.matches('[data-work], [data-turn], [disabled]')) return
    if (action.matches('header a, .home-menu, a[href^="#"], a[target="_blank"], #wx-to-example, #wx-to-android, #games-toggle, #wx-release-toggle, #vc-next')) {
      playCue('nav')
    } else if (action.matches('.wx-filter, #wx-reset, #wx-show-all, #home button[aria-pressed="false"], #speed, #hint, [data-restart]')) {
      playCue('filter')
    } else if (action.matches('#wx-explain, [data-topic="3"], #menuKey')) {
      playCue(action.getAttribute('aria-expanded') === 'true' ? 'close' : 'open')
    } else if (action.matches('[data-topic], [data-dialog], #art, #watch, .shot, .posters button, [data-art], .photo')) {
      playCue('open')
    } else if (action.matches('dialog .close')) {
      playCue('close')
    } else if (action.matches('summary')) {
      playCue(action.parentElement?.hasAttribute('open') ? 'close' : 'open')
    }
  }, true)

  // Pass the playhead between pages, without replaying the opening chime.
  window.addEventListener('pagehide', () => {
    expand(false)
    if (waiting) return
    const at = pendingPosition ?? engine?.position
    if (at === undefined) return
    try {
      sessionStorage.setItem(cursorKey, JSON.stringify({ time: Date.now(), at }))
    } catch { /* Stay usable without storage. */ }
    engine?.pause()
  })
  function restore(initial = false) {
    levels = readLevels()
    try {
      const cursor = JSON.parse(sessionStorage.getItem(cursorKey) || 'null')
      sessionStorage.removeItem(cursorKey)
      if (cursor && Date.now() - cursor.time < 30000 && Number.isFinite(cursor.at) && cursor.at >= 0 && cursor.at < 64) {
        pendingPosition = cursor.at
      }
    } catch { /* A new gesture can always start audio. */ }
    apply(initial)
  }
  // A new document can be interactive long before its images finish loading.
  // Only restored back/forward-cache documents need a second setup here.
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) engine?.pause()
    else apply()
  })
  window.addEventListener('storage', event => {
    if (event.key !== settingsKey) return
    levels = readLevels()
    apply()
  })
  restore(true)
}
