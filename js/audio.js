/* ==========================================================================
   Audio Engine (Web Audio API — zero external assets needed)
   Subtle clinical / architectural soundscape & tactile UI effects
   ========================================================================== */

class HospitalAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastStepAt = 0;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    const nowMs = performance.now();
    if (nowMs - this.lastStepAt < 280) return;
    this.lastStepAt = nowMs;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = 115 + Math.random() * 28;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  interact() {
    this.tone(540, 0.08, 'sine', 0.06);
    this.tone(720, 0.1, 'sine', 0.05, 0.05);
  }

  doorOpen() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Soft pneumatic hospital sliding door whoosh + chime
    const bufferSize = ctx.sampleRate * 0.35;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(980, ctx.currentTime + 0.25);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.34);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    this.tone(660, 0.14, 'sine', 0.05, 0.06);
  }

  doorLocked() {
    this.tone(185, 0.11, 'square', 0.045);
    this.tone(145, 0.16, 'square', 0.04, 0.09);
  }

  keycard() {
    this.tone(523.25, 0.11, 'sine', 0.075, 0);
    this.tone(659.25, 0.12, 'sine', 0.075, 0.08);
    this.tone(783.99, 0.18, 'sine', 0.08, 0.16);
  }

  puzzleSuccess() {
    this.tone(440, 0.12, 'sine', 0.07, 0);
    this.tone(554.37, 0.12, 'sine', 0.07, 0.09);
    this.tone(659.25, 0.15, 'sine', 0.075, 0.18);
    this.tone(880, 0.28, 'sine', 0.08, 0.28);
  }

  error() {
    this.tone(220, 0.14, 'sawtooth', 0.045, 0);
    this.tone(175, 0.18, 'sawtooth', 0.045, 0.1);
  }

  keypad(idx = 0) {
    const freqs = [697, 740, 770, 810, 852, 890, 941, 980, 1020, 620];
    this.tone(freqs[idx % freqs.length], 0.065, 'sine', 0.05);
  }

  padNote(padIdx) {
    const notes = [392.0, 493.88, 587.33, 739.99];
    this.tone(notes[padIdx % notes.length], 0.24, 'triangle', 0.09);
  }

  npcTalk() {
    this.tone(480, 0.08, 'sine', 0.055, 0);
    this.tone(620, 0.09, 'sine', 0.05, 0.06);
  }

  babble() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const f0 = 620 + Math.random() * 140;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.38, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, now + 0.19);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  victory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => this.tone(f, 0.65, 'sine', 0.08, i * 0.11));
  }
}

window.hospitalAudio = new HospitalAudio();
