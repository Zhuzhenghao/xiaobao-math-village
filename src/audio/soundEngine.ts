/**
 * WebAudio multi-track synthesizer:
 * - Soft, cheerful pastoral marimba/kalimba BGM loop (toggleable)
 * - Crisp tactile SFX for buttons, coins, watering, celebrations, gentle wrong-answer chime
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundOn = true;
  private bgmOn = true;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;

  // Pentatonic cheerful village melody (C major pentatonic)
  private readonly melody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 659.25, 523.25, 0,
    783.99, 880.0, 783.99, 659.25,
    587.33, 523.25, 440.0, 0,
  ];
  private readonly bass = [
    261.63, 0, 196.0, 0,
    220.0, 0, 196.0, 0,
    261.63, 0, 220.0, 0,
    196.0, 0, 261.63, 0,
  ];

  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensure();
    if (this.soundOn && this.bgmOn) {
      this.startBgm();
    }
  }

  setSoundOn(on: boolean): void {
    this.soundOn = on;
    if (!on) this.stopBgm();
    else if (this.bgmOn) this.startBgm();
  }

  setBgmOn(on: boolean): void {
    this.bgmOn = on;
    if (on && this.soundOn) this.startBgm();
    else this.stopBgm();
  }

  startBgm(): void {
    if (!this.soundOn || !this.bgmOn || this.bgmTimer) return;
    const ctx = this.ensure();
    if (!ctx) return;

    this.bgmTimer = setInterval(() => {
      if (!this.soundOn || !this.bgmOn || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % this.melody.length;
      const m = this.melody[idx];
      const b = this.bass[idx];
      if (m > 0) this.tone(m, 0, 0.32, 'sine', 0.018);
      if (b > 0) this.tone(b, 0, 0.42, 'triangle', 0.014);
      this.bgmStep += 1;
    }, 460);
  }

  stopBgm(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private tone(freq: number, startOffset: number, dur: number, type: OscillatorType, peakGain: number): void {
    if (!this.soundOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peakGain, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch {
      /* ignore */
    }
  }

  tap(): void {
    this.tone(640, 0, 0.06, 'triangle', 0.05);
  }

  pop(): void {
    this.tone(880, 0, 0.075, 'sine', 0.055);
  }

  /**
   * Ascending C-major musical scale for tactile counting (Multimodal Isomorphism):
   * each tap rises in pitch so 4-year-olds hear the quantity growing.
   */
  scalePop(step: number): void {
    const scale = [
      523.25, // C5 (Do)
      587.33, // D5 (Re)
      659.25, // E5 (Mi)
      698.46, // F5 (Fa)
      783.99, // G5 (Sol)
      880.0,  // A5 (La)
      987.77, // B5 (Ti)
      1046.5, // C6 (Do)
      1174.66, // D6
      1318.51, // E6
    ];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(step) - 1));
    this.tone(scale[idx], 0, 0.14, 'triangle', 0.075);
  }

  /** Gentle comedic boing for playful feedback & bouncing ball (no harsh buzzer). */
  playfulBoing(): void {
    this.tone(360, 0, 0.09, 'sine', 0.06);
    this.tone(520, 0.07, 0.14, 'triangle', 0.065);
  }

  /** Cheerful bubbly sound for drinking milk / eating snacks in Xiaobao's Home. */
  gulp(): void {
    this.tone(420, 0, 0.07, 'sine', 0.06);
    this.tone(580, 0.06, 0.08, 'sine', 0.06);
    this.tone(740, 0.13, 0.1, 'triangle', 0.06);
  }

  coin(): void {
    this.tone(1318.5, 0, 0.12, 'sine', 0.065);
    this.tone(1760, 0.07, 0.18, 'sine', 0.065);
  }

  correct(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, i * 0.085, 0.22, 'triangle', 0.075);
    });
  }

  wrong(): void {
    this.tone(330, 0, 0.18, 'sine', 0.06);
    this.tone(262, 0.14, 0.26, 'sine', 0.06);
  }

  water(): void {
    this.tone(520, 0, 0.12, 'sine', 0.055);
    this.tone(660, 0.11, 0.12, 'sine', 0.055);
    this.tone(784, 0.22, 0.18, 'sine', 0.055);
  }

  win(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, i * 0.095, 0.26, 'triangle', 0.08);
    });
  }

  robotBeep(): void {
    this.tone(740, 0, 0.07, 'square', 0.025);
    this.tone(988, 0.09, 0.11, 'square', 0.025);
  }
}
