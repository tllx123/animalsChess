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

  /** 平滑包络音色（带起音淡入与可选滑音/低通，避免直角起音造成的突兀爆音与刺耳高频） */
  private playSmoothTone(opts: {
    startFreq: number;
    endFreq?: number;
    duration: number;
    type?: OscillatorType;
    gainPeak?: number;
    delay?: number;
    attack?: number;
    lowpassHz?: number;
  }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const {
      startFreq,
      endFreq,
      duration,
      type = 'triangle',
      gainPeak = 0.065,
      delay = 0,
      attack = 0.018,
      lowpassHz,
    } = opts;
    const startAt = ctx.currentTime + delay;
    const endAt = startAt + duration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startAt);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), endAt);
    }

    const safeAttack = Math.min(attack, duration * 0.45);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(gainPeak, startAt + safeAttack);
    gain.gain.exponentialRampToValueAtTime(0.0008, endAt);

    if (lowpassHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowpassHz, startAt);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(endAt + 0.01);
  }

  /** 合体技【联合突袭】专属音效：温润蓄力号鸣 -> 柔和疾风破空 -> 沉稳鼓点 -> 昂扬战歌四连音（无高频尖啸爆音） */
  public playUltimateAssault() {
    // 0.00s ~ 0.36s：柔和低通蓄力上扬（带淡入，取代刺耳电锯音）
    this.playSmoothTone({
      startFreq: 130.81,
      endFreq: 261.63,
      duration: 0.36,
      type: 'triangle',
      gainPeak: 0.055,
      delay: 0,
      attack: 0.06,
      lowpassHz: 700,
    });

    // 0.36s：温润的疾风俯冲破空感（中低频滑音，去掉 1480Hz 高频锯齿尖啸与高频白噪炸裂）
    this.playSmoothTone({
      startFreq: 440,
      endFreq: 165,
      duration: 0.18,
      type: 'triangle',
      gainPeak: 0.06,
      delay: 0.36,
      attack: 0.02,
      lowpassHz: 1100,
    });

    // 0.48s：单颗沉稳圆润战鼓低音（下潜纯正弦，有力量不轰头）
    this.playSmoothTone({
      startFreq: 135,
      endFreq: 62,
      duration: 0.24,
      type: 'sine',
      gainPeak: 0.085,
      delay: 0.48,
      attack: 0.014,
    });

    // 0.62s ~ 1.15s：昂扬战歌上行四连音（与防线/分红音量齐平）
    const fanfare = [
      { freq: 392.0, dur: 0.12, delay: 0.62, peak: 0.055 },
      { freq: 523.25, dur: 0.12, delay: 0.74, peak: 0.062 },
      { freq: 659.25, dur: 0.14, delay: 0.86, peak: 0.068 },
      { freq: 783.99, dur: 0.36, delay: 1.0, peak: 0.075 },
    ];
    fanfare.forEach((n) => {
      this.playSmoothTone({
        startFreq: n.freq,
        duration: n.dur,
        type: 'triangle',
        gainPeak: n.peak,
        delay: n.delay,
        attack: 0.015,
        lowpassHz: 2400,
      });
    });
  }

  /** 合体技【绝对防线】专属音效：水晶清脆上行琶音 -> 0.34s 穹顶护盾合拢共鸣 -> 0.58s 圣洁 Maj9 晶体回响 */
  public playUltimateAegis() {
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    arp.forEach((n, idx) => {
      this.playTone(n, 0.26, 'sine', 0.072, idx * 0.065);
    });
    // 0.34s 双失谐 triangle 低频护盾穹顶合拢共鸣
    this.playTone(130.8, 0.55, 'triangle', 0.11, 0.34);
    this.playTone(132.4, 0.55, 'triangle', 0.09, 0.34);
    this.playTone(261.6, 0.48, 'sine', 0.08, 0.36);
    // 0.58s 圣洁 Maj9 晶体长音（C5-E5-G5-B5-D6）
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.72, 'sine', 0.055, 0.58 + idx * 0.02);
    });
  }

  /** 合体技【领地分红】专属音效：华丽黄金竖琴上行琶音 -> 瀑布式密集金币连响 -> 1.1s 大三和弦凯旋收尾 */
  public playUltimateDividend() {
    const harp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    harp.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.068, idx * 0.045);
    });
    // 0.28s ~ 1.05s 瀑布式金币叮当连响
    const coins = [1318, 1568, 1760, 1480, 1975, 1661, 2093, 1760, 2349, 1975];
    coins.forEach((n, idx) => {
      this.playTone(n, 0.12, 'sine', 0.062, 0.28 + idx * 0.075);
    });
    // 1.1s 辉煌大三和弦凯旋收尾
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n) => {
      this.playTone(n, 0.45, 'triangle', 0.072, 1.1);
    });
  }
}

export const soundService = new SoundService();
