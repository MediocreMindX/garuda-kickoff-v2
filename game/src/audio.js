// Synthesised sound effects with the Web Audio API only: no audio files,
// no network. Every sound is built from oscillators and filtered noise.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Must be called from a user gesture at least once; headless screenshot
  // runs never call it, so the game stays silent there.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  kick() {
    this.tone(150, 0.09, 'sine', 0.5, 55);
    this.noise(0.05, 0.25, 900);
  }

  pass() {
    this.tone(340, 0.07, 'triangle', 0.25, 520);
  }

  blip() {
    this.tone(660, 0.05, 'square', 0.08);
  }

  whistle(times) {
    for (let i = 0; i < (times || 1); i++) {
      setTimeout(() => this.tone(2350, 0.28, 'square', 0.12), i * 340);
    }
  }

  goalHorn() {
    this.tone(392, 0.7, 'sawtooth', 0.22, 392);
    this.tone(523, 0.7, 'sawtooth', 0.18, 523);
    this.noise(1.4, 0.3, 900);
  }

  crowdCheer() {
    this.noise(1.2, 0.35, 700);
    this.noise(0.9, 0.2, 1600);
  }
}
