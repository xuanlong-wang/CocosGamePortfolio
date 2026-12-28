import musicUrl from './audio/afterglow.mp3'
import effectsUrl from './audio/interface.mp3'

// The approved mix has 250 ms handles on either side of a 64-second phrase.
// The effects share one download, one second per cue with 50 ms outer handles.
const loopLength = 64
const cues = ['nav', 'glass', 'orbit', 'filter', 'open', 'close', 'cards', 'arrow', 'blocks', 'wood', 'tactics'] as const
export type Cue = typeof cues[number]
export interface Levels { muted: boolean, music: number, effects: number }

async function loadBytes(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Audio unavailable')
  return response.arrayBuffer()
}

// Warm just the small effects bank. The first gesture still owns the audio
// context and the music request, even if navigation happens immediately.
let pending: Promise<ArrayBuffer | undefined> | undefined
export function prepareEffects() {
  pending ??= loadBytes(effectsUrl).catch(() => { pending = undefined; return undefined })
}

export class SoundEngine {
  private ctx = new AudioContext()
  private music = this.ctx.createGain()
  private effects = this.ctx.createGain()
  private loop?: AudioBufferSourceNode
  private bank?: Promise<AudioBuffer | undefined>
  private loading = false
  private musicLevel = 0
  private started = 0
  private cursor = 0
  private latest = -Infinity
  private voices = new Set<AudioBufferSourceNode>()
  private suspendTimer?: number
  private active = false

  constructor(private update: () => void) {
    this.music.gain.value = this.effects.gain.value = 0
    this.music.connect(this.ctx.destination)
    this.effects.connect(this.ctx.destination)
    this.ctx.onstatechange = update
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

  // Resume synchronously inside the gesture. Never wait for downloads first.
  enable(levels: Levels) {
    clearTimeout(this.suspendTimer)
    this.active = true
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(this.update)
    const now = this.ctx.currentTime
    this.musicLevel = .86 * levels.music / 100
    this.music.gain.setTargetAtTime(this.musicLevel, now, .045)
    this.effects.gain.setTargetAtTime(.86 * levels.effects / 70, now, .012)
    this.load(levels)
  }

  load(levels: Levels) {
    if (levels.effects && !this.bank) {
      const bytes = pending ?? loadBytes(effectsUrl)
      pending = undefined
      this.bank = bytes.then(data => {
        if (!data) throw new Error('Effects unavailable')
        return this.ctx.decodeAudioData(data)
      }).catch(() => { this.bank = undefined; return undefined })
    }
    if (levels.music && !this.loop && !this.loading) {
      this.loading = true
      loadBytes(musicUrl).then(data => this.ctx.decodeAudioData(data)).then(buffer => {
        if (buffer.duration < loopLength) throw new Error('Incomplete loop')
        this.startLoop(buffer)
      }).catch(() => { /* A later gesture can retry without interrupting the page. */ })
        .finally(() => { this.loading = false })
    }
  }

  pause() {
    this.active = false
    this.latest = -Infinity
    for (const voice of this.voices) voice.stop()
    this.voices.clear()
    this.music.gain.setTargetAtTime(0, this.ctx.currentTime, .012)
    clearTimeout(this.suspendTimer)
    this.suspendTimer = window.setTimeout(() => {
      if (!this.active) void this.ctx.suspend().catch(() => {})
    }, 75)
  }

  async cue(name: Cue) {
    const time = performance.now()
    if (time - this.latest < 60 || !this.bank) return
    this.latest = time
    const buffer = await this.bank
    // Drop stale gestures on a slow connection. A swipe settles only once.
    if (!buffer || time !== this.latest || !this.active || document.hidden || performance.now() - time > 300) return
    const voice = this.ctx.createBufferSource()
    voice.buffer = buffer
    voice.connect(this.effects)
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
