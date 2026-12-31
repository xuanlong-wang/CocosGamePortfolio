import musicUrl from './audio/afterglow.mp3'
import effectsUrl from './audio/interface.mp3'

// The approved mix has 250 ms handles on either side of a 64-second phrase.
// The effects share one download, one second per cue with 50 ms outer handles.
const loopLength = 64
const cues = ['nav', 'glass', 'orbit', 'filter', 'open', 'close', 'cards', 'arrow', 'blocks', 'wood', 'tactics'] as const
export type Cue = typeof cues[number]
export interface Levels { muted: boolean, music: number, effects: number }

async function loadBytes(url: string, priority: RequestPriority) {
  const response = await fetch(url, { priority })
  if (!response.ok) throw new Error('Audio unavailable')
  return response.arrayBuffer()
}

// Decode the entrance assets without opening an output device. The same
// promises are used by the live context, even on a very fast first click.
const buffers = new Map<string, Promise<AudioBuffer>>()
function decode(url:string, decoder:BaseAudioContext, priority:RequestPriority = 'auto') {
  const cached=buffers.get(url)
  if (cached) return cached
  const task=loadBytes(url, priority).then(data=>decoder.decodeAudioData(data))
  buffers.set(url, task)
  task.catch(()=>buffers.delete(url))
  return task
}

export function prepareEntrance(levels: Levels) {
  if (levels.muted || !window.OfflineAudioContext) return
  if ((!levels.effects || buffers.has(effectsUrl)) && (!levels.music || buffers.has(musicUrl))) return
  try {
    const decoder=new OfflineAudioContext(2, 128, 48000)
    if (levels.effects) void decode(effectsUrl,decoder,'low')
    if (levels.music) void decode(musicUrl,decoder,'low')
  } catch { /* A live context can still load both files on entry. */ }
}

export class SoundEngine {
  private ctx = new AudioContext()
  private music = this.ctx.createGain()
  private effects = this.ctx.createGain()
  private loop?: AudioBufferSourceNode
  private track?: AudioBuffer
  private bank?: AudioBuffer
  private loadingMusic = false
  private loadingEffects = false
  private effectsEnabled = false
  private requested?: Cue
  private musicLevel = 0
  private started = 0
  private cursor = 0
  private latest = -Infinity
  private voices = new Set<AudioBufferSourceNode>()
  private suspendTimer?: number
  private active = false

  constructor(private update: () => void, private opening: boolean) {
    this.music.gain.value = this.effects.gain.value = 0
    this.music.connect(this.ctx.destination)
    this.effects.connect(this.ctx.destination)
    this.ctx.onstatechange = () => {
      this.startReadyAudio()
      update()
    }
  }

  get playing() { return this.active && this.ctx.state === 'running' }
  get position() {
    if (!this.loop) return this.cursor
    return (this.cursor + this.ctx.currentTime - this.started) % loopLength
  }

  seek(seconds: number) {
    this.cursor = seconds
    if (this.loop) {
      const { buffer } = this.loop
      this.loop.stop()
      if (buffer) this.startLoop(buffer)
    }
  }

  private startLoop(buffer: AudioBuffer) {
    const node = this.ctx.createBufferSource()
    node.buffer = buffer
    node.loop = true
    node.loopStart = (buffer.duration - loopLength) / 2
    node.loopEnd = node.loopStart + loopLength
    node.connect(this.music)
    this.started = this.ctx.currentTime
    this.music.gain.setValueAtTime(0, this.started)
    if (this.active) this.music.gain.setTargetAtTime(this.musicLevel, this.started, .055)
    node.start(this.started, node.loopStart + this.cursor)
    this.loop = node
  }

  // Try on entry, then synchronously retry inside a trusted gesture if the
  // browser keeps this context suspended. Never wait on downloads to resume.
  enable(levels: Levels, forAction: boolean, deferLoad = false) {
    clearTimeout(this.suspendTimer)
    this.active = true
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(this.update)
    const now = this.ctx.currentTime
    this.musicLevel = .86 * levels.music / 100
    this.effectsEnabled = levels.effects > 0
    if (forAction || !this.effectsEnabled) this.opening = false
    if (!this.effectsEnabled) this.requested = undefined
    this.music.gain.setTargetAtTime(this.musicLevel, now, .045)
    this.effects.gain.setTargetAtTime(.86 * levels.effects / 70, now, .012)
    if (!deferLoad) this.load(levels)
    this.startReadyAudio()
  }

  load(levels: Levels) {
    if (levels.effects && !this.bank && !this.loadingEffects) {
      this.loadingEffects = true
      decode(effectsUrl,this.ctx).then(buffer => {
        this.bank = buffer
        this.startReadyAudio()
      }).catch(() => { this.opening = false })
        .finally(() => { this.loadingEffects = false })
    }
    if (levels.music && !this.track && !this.loadingMusic) {
      this.loadingMusic = true
      // A deep link can autoplay without input. Give that transfer less
      // priority than the game hero or the actual PDF on a fresh visit.
      const priority = navigator.userActivation?.isActive ? 'auto' : 'low'
      decode(musicUrl,this.ctx,priority).then(buffer => {
        if (buffer.duration < loopLength) throw new Error('Incomplete loop')
        this.track = buffer
        this.startReadyAudio()
      }).catch(() => { /* A later gesture can retry without interrupting the page. */ })
        .finally(() => { this.loadingMusic = false })
    }
  }

  // Decoding and permission can finish in either order. Keep one loop and
  // one entry chime, and prefer a real interaction to any pending chime.
  private startReadyAudio() {
    if (!this.playing || document.hidden) return
    if (this.track && this.musicLevel && !this.loop) this.startLoop(this.track)
    if (!this.bank || !this.effectsEnabled) return
    if (this.requested) {
      const name = this.requested
      this.requested = undefined
      if (performance.now() - this.latest <= 300) this.playEffect(this.bank, name)
    } else if (this.opening) {
      this.opening = false
      this.playEffect(this.bank, 'glass', true)
    }
  }

  pause() {
    this.active = false
    this.opening = false
    this.requested = undefined
    this.latest = -Infinity
    for (const voice of this.voices) voice.stop()
    this.voices.clear()
    this.music.gain.setTargetAtTime(0, this.ctx.currentTime, .012)
    clearTimeout(this.suspendTimer)
    this.suspendTimer = window.setTimeout(() => {
      if (!this.active) void this.ctx.suspend().catch(() => {})
    }, 75)
  }

  resetEntrance() {
    this.pause()
    this.loop?.stop()
    this.loop = undefined
    this.cursor = 0
  }

  armChime() { this.opening = true }

  cue(name: Cue) {
    const time = performance.now()
    if (time - this.latest < 60 || !this.active || !this.effectsEnabled || document.hidden) return
    this.opening = false
    this.latest = time
    this.requested = name
    this.startReadyAudio()
  }

  private playEffect(buffer: AudioBuffer, name: Cue, soft = false) {
    const voice = this.ctx.createBufferSource()
    voice.buffer = buffer
    if (soft) {
      const gain = this.ctx.createGain()
      gain.gain.value = .45
      voice.connect(gain).connect(this.effects)
    } else voice.connect(this.effects)
    if (this.voices.size >= 3) {
      const oldest = this.voices.values().next().value!
      oldest.stop()
      this.voices.delete(oldest)
    }
    this.voices.add(voice)
    voice.onended = () => this.voices.delete(voice)
    const offset = (buffer.duration - cues.length) / 2 + cues.indexOf(name)
    voice.start(0, Math.max(0, offset - .005), .99)
  }
}
