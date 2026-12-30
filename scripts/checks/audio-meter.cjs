// Install before navigation. Monitor actual nodes without routing sound to the speakers.
module.exports = function instrument() {
  window.clips = []
  // A later DevTools evaluation may itself mark the document as activated.
  // Record actual user inputs before the first source is scheduled.
  window.inputBeforePlay = false
  for (const type of ['pointerdown','pointerup','touchend','click','keydown']) {
    addEventListener(type, event=>{
      if (event.isTrusted && !window.clips.length) window.inputBeforePlay = true
    },true)
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    start.apply(this, args)
    window.clips.push(this.loop ? 'music' : Math.round(args[1]))
    if (this.loop) {
      window.music = this
      window.position = args[1] - this.loopStart
    }
  }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (...args) {
    if (args[0] instanceof AudioDestinationNode) {
      const analyser = this.context.createAnalyser()
      connect.call(this, analyser)
      if (!window.meter) window.meter = analyser
      else {
        analyser.fftSize = 16384
        const signal = new Float32Array(analyser.fftSize)
        const scan = setInterval(() => {
          analyser.getFloatTimeDomainData(signal)
          if (signal.some(v => Math.abs(v) > .0001)) {
            window.heardEffect = true
            clearInterval(scan)
          }
        }, 50)
      }
    }
    return connect.apply(this, args)
  }
}
