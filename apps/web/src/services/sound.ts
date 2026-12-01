// 基于 Web Audio API 的轻量合成桌游音效器（零外部资源依赖）

class SoundService {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playDice() {
    this.playTone(320, 0.06, 'triangle', 0.07, 0);
    this.playTone(480, 0.06, 'triangle', 0.07, 0.06);
    this.playTone(620, 0.09, 'triangle', 0.08, 0.12);
  }

  public playSpinTick(step = 0) {
    const freq = 580 + (step % 8) * 55;
    this.playTone(freq, 0.045, 'triangle', 0.06, 0);
  }

  public playCoin() {
    this.playTone(987, 0.09, 'sine', 0.08, 0);
    this.playTone(1318, 0.2, 'sine', 0.09, 0.08);
  }

  public playAlert() {
    this.playTone(260, 0.14, 'sawtooth', 0.05, 0);
    this.playTone(210, 0.2, 'sawtooth', 0.05, 0.14);
  }

  public playLoseCoins() {
    this.playTone(640, 0.09, 'triangle', 0.09, 0);
    this.playTone(460, 0.1, 'triangle', 0.09, 0.09);
    this.playTone(320, 0.14, 'sawtooth', 0.07, 0.18);
    this.playTone(220, 0.24, 'sawtooth', 0.06, 0.28);
  }

  public playStar() {
    this.playTone(523, 0.1, 'sine', 0.08, 0);
    this.playTone(659, 0.1, 'sine', 0.08, 0.08);
    this.playTone(784, 0.12, 'sine', 0.08, 0.16);
    this.playTone(1046, 0.25, 'sine', 0.1, 0.24);
  }

  public playWin() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => this.playTone(n, 0.22, 'triangle', 0.09, idx * 0.1));
  }
}

export const soundService = new SoundService();
