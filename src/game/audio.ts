export type Sfx = 'coin' | 'beep' | 'go' | 'pickup' | 'checkpoint' | 'crash' | 'scrape' | 'finish' | 'lose' | 'nearmiss' | 'nitro'

/** Tiny WebAudio synth: engine hum plus a few arcade sound effects. No audio files needed. */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private enabled = true
  private engineGain: GainNode | null = null
  private engineOsc: OscillatorNode | null = null
  private engineOsc2: OscillatorNode | null = null
  private engineFilter: BiquadFilterNode | null = null
  private windGain: GainNode | null = null
  private noise: AudioBuffer | null = null
  private engineOn = false

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.enabled ? 0.5 : 0
      this.master.connect(this.ctx.destination)
      const len = this.ctx.sampleRate
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setEnabled(on: boolean) {
    this.enabled = on
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.05)
  }

  startEngine() {
    if (!this.ctx || !this.master || this.engineOn) return
    const ctx = this.ctx
    this.engineOsc = ctx.createOscillator()
    this.engineOsc.type = 'sawtooth'
    this.engineOsc2 = ctx.createOscillator()
    this.engineOsc2.type = 'square'
    this.engineFilter = ctx.createBiquadFilter()
    this.engineFilter.type = 'lowpass'
    this.engineFilter.frequency.value = 500
    this.engineGain = ctx.createGain()
    this.engineGain.gain.value = 0
    this.engineOsc.connect(this.engineFilter)
    this.engineOsc2.connect(this.engineFilter)
    this.engineFilter.connect(this.engineGain)
    this.engineGain.connect(this.master)
    this.engineOsc.start()
    this.engineOsc2.start()

    // wind / boost noise
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 900
    band.Q.value = 0.6
    this.windGain = ctx.createGain()
    this.windGain.gain.value = 0
    src.connect(band)
    band.connect(this.windGain)
    this.windGain.connect(this.master)
    src.start()
    this.engineOn = true
  }

  stopEngine() {
    if (!this.engineOn || !this.ctx) return
    const t = this.ctx.currentTime
    this.engineGain?.gain.setTargetAtTime(0, t, 0.05)
    this.windGain?.gain.setTargetAtTime(0, t, 0.05)
  }

  /** speed01: 0..1 of top speed. */
  updateEngine(speed01: number, boosting: boolean, drifting: boolean) {
    if (!this.ctx || !this.engineOn || !this.engineOsc || !this.engineOsc2 || !this.engineFilter) return
    const t = this.ctx.currentTime
    const gears = 5
    const g = Math.min(gears - 1, Math.floor(speed01 * gears))
    const within = speed01 * gears - g
    const rpm = 0.25 + Math.min(1, within) * 0.75
    const freq = 52 + rpm * 120 + g * 10 + (boosting ? 18 : 0)
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.05)
    this.engineOsc2.frequency.setTargetAtTime(freq * 0.5, t, 0.05)
    this.engineFilter.frequency.setTargetAtTime(380 + rpm * 700 + (boosting ? 400 : 0), t, 0.08)
    this.engineGain?.gain.setTargetAtTime(0.12 + rpm * 0.1, t, 0.08)
    const wind = Math.min(1, speed01) * 0.05 + (boosting ? 0.12 : 0) + (drifting ? 0.07 : 0)
    this.windGain?.gain.setTargetAtTime(wind, t, 0.08)
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    if (!this.ctx || !this.master) return
    const t0 = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g)
    g.connect(this.master)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  private burst(dur: number, freq: number, vol: number) {
    if (!this.ctx || !this.master || !this.noise) return
    const t0 = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(f)
    f.connect(g)
    g.connect(this.master)
    src.start(t0)
    src.stop(t0 + dur + 0.05)
  }

  /** `step` raises the pitch for chained pickups. */
  sfx(name: Sfx, step = 0) {
    if (!this.ctx || !this.enabled) return
    switch (name) {
      case 'coin': {
        const f = 880 * Math.pow(1.0595, Math.min(step, 8) * 2)
        this.tone(f, 0.09, 'square', 0.1)
        this.tone(f * 1.5, 0.2, 'triangle', 0.16, undefined, 0.06)
        break
      }
      case 'beep':
        this.tone(520, 0.18, 'square', 0.18)
        break
      case 'go':
        this.tone(1040, 0.45, 'square', 0.2)
        break
      case 'pickup':
        this.tone(640, 0.14, 'triangle', 0.25, 1280)
        this.tone(960, 0.18, 'triangle', 0.2, 1700, 0.07)
        break
      case 'checkpoint':
        this.tone(660, 0.12, 'triangle', 0.25)
        this.tone(880, 0.12, 'triangle', 0.25, undefined, 0.1)
        this.tone(1320, 0.25, 'triangle', 0.25, undefined, 0.2)
        break
      case 'crash':
        this.burst(0.4, 900, 0.9)
        this.tone(110, 0.3, 'sine', 0.5, 40)
        break
      case 'scrape':
        this.burst(0.18, 2600, 0.25)
        break
      case 'nearmiss':
        this.tone(900, 0.1, 'sine', 0.12, 1500)
        break
      case 'nitro':
        this.burst(0.5, 3200, 0.35)
        this.tone(220, 0.4, 'sawtooth', 0.12, 520)
        break
      case 'finish':
        ;[523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.28, undefined, i * 0.12))
        break
      case 'lose':
        ;[440, 370, 311, 220].forEach((f, i) => this.tone(f, 0.3, 'sawtooth', 0.14, undefined, i * 0.16))
        break
    }
  }
}
