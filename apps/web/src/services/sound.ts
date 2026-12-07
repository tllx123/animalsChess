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

  /** 在指定延迟时刻合成清脆的卡片碎裂噪声冲击 */
  private playShatterBurst(delay = 0, gainPeak = 0.14) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const duration = 0.22;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime + delay);

    const gain = ctx.createGain();
    const startAt = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startAt);
    source.stop(startAt + duration);
  }

  /** 3D 对决己方战败音效：起手对撞 -> 裂纹预兆 -> 0.72s 卡片炸裂 -> 低沉失利下行旋律 */
  public playBattleDefeat() {
    this.playTone(210, 0.1, 'sawtooth', 0.08, 0);
    this.playShatterBurst(0.56, 0.09);
    this.playShatterBurst(0.72, 0.2);
    const notes = [415, 349, 277, 196];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.36 : 0.15, 'sawtooth', 0.075, 0.76 + idx * 0.1);
      this.playTone(n * 0.5, idx === notes.length - 1 ? 0.38 : 0.15, 'triangle', 0.07, 0.76 + idx * 0.1);
    });
  }

  /** 3D 对决胜利/旁观凯旋音效：起手交锋 -> 0.72s 碎敌瞬间 -> 昂扬上行胜利旋律 */
  public playBattleVictory() {
    this.playTone(520, 0.08, 'triangle', 0.075, 0);
    this.playShatterBurst(0.56, 0.07);
    this.playShatterBurst(0.72, 0.15);
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) =>
      this.playTone(n, idx === notes.length - 1 ? 0.32 : 0.16, 'triangle', 0.095, 0.76 + idx * 0.08)
    );
  }

  /** 悬赏通缉令登场音效：短促警戒号角 -> 0.34s 盖章冲击 -> 清亮赏金双音 */
  public playBountyWanted() {
    this.playTone(392, 0.11, 'sawtooth', 0.06, 0);
    this.playTone(523, 0.14, 'triangle', 0.085, 0.12);
    this.playTone(145, 0.18, 'triangle', 0.11, 0.34);
    this.playShatterBurst(0.34, 0.08);
    this.playTone(987, 0.1, 'sine', 0.075, 0.48);
    this.playTone(1318, 0.24, 'sine', 0.085, 0.58);
  }
}

export const soundService = new SoundService();
