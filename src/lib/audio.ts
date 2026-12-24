// Web Audio API synthesized SE/BGM — no external files.
class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  bgmVolume = 0.5;
  seVolume = 0.8;
  muted = false;
  mode: "normal" | "rush" | "pinch" | "title" | "kakuhen" = "title";

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      this.ctx = null;
    }
  }
  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    when = 0,
    slide = 0,
  ): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide)
      o.frequency.exponentialRampToValueAtTime(
        Math.max(30, freq + slide),
        t + dur,
      );
    g.gain.setValueAtTime(vol * this.seVolume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  click(): void {
    this.tone(880, 0.06, "square", 0.08);
  }
  reelStart(): void {
    this.tone(220, 0.3, "sawtooth", 0.05, 0, 300);
  }
  reelStop(): void {
    this.tone(180, 0.09, "square", 0.12);
    this.tone(90, 0.12, "sine", 0.15, 0.02);
  }
  reach(): void {
    this.tone(660, 0.15, "square", 0.1);
    this.tone(880, 0.15, "square", 0.1, 0.16);
  }
  win(): void {
    [523, 659, 784].forEach((f, i) =>
      this.tone(f, 0.18, "square", 0.1, i * 0.09),
    );
  }
  bigWin(): void {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
      this.tone(f, 0.25, "square", 0.12, i * 0.1),
    );
  }
  jackpot(): void {
    [392, 523, 659, 784, 1046, 784, 1046, 1318, 1568, 2093].forEach((f, i) =>
      this.tone(f, 0.3, "square", 0.13, i * 0.11),
    );
  }
  coin(): void {
    this.tone(1568, 0.08, "square", 0.09);
    this.tone(2093, 0.2, "square", 0.09, 0.07);
  }
  trouble(): void {
    this.tone(220, 0.3, "sawtooth", 0.1, 0, -120);
  }
  heartbeat(): void {
    this.tone(55, 0.15, "sine", 0.3);
    this.tone(50, 0.12, "sine", 0.25, 0.25);
  }
  levelup(): void {
    [440, 554, 659, 880].forEach((f, i) =>
      this.tone(f, 0.16, "triangle", 0.12, i * 0.08),
    );
  }
  rush(): void {
    [330, 415, 494, 659, 830, 988].forEach((f, i) =>
      this.tone(f, 0.2, "sawtooth", 0.08, i * 0.07),
    );
  }
  kakuhen(): void {
    // 人生確変 entry jingle: bright rising arpeggio + sparkle tail
    [523, 659, 784, 1046, 1318, 1568, 2093, 2637].forEach((f, i) =>
      this.tone(f, 0.28, "square", 0.11, i * 0.08),
    );
    [1568, 2093, 2637, 3136].forEach((f, i) =>
      this.tone(f, 0.3, "triangle", 0.09, 0.7 + i * 0.09),
    );
  }
  modeEnd(): void {
    [784, 659, 523, 392].forEach((f, i) =>
      this.tone(f, 0.22, "triangle", 0.1, i * 0.11),
    );
  }
  rareEvent(): void {
    [880, 1174, 1568].forEach((f, i) =>
      this.tone(f, 0.16, "triangle", 0.11, i * 0.07),
    );
  }
  ultraEvent(): void {
    [659, 880, 1174, 1568, 2093, 1568, 2093].forEach((f, i) =>
      this.tone(f, 0.22, "square", 0.1, i * 0.08),
    );
  }
  startBgm(mode: AudioEngine["mode"]): void {
    const changed = this.mode !== mode;
    this.mode = mode;
    this.init();
    if (this.bgmTimer && !changed) return;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    const scales: Record<string, number[]> = {
      title: [262, 330, 392, 330],
      normal: [262, 294, 330, 392, 330, 294],
      rush: [392, 494, 587, 784, 587, 494],
      kakuhen: [523, 659, 784, 1046, 784, 988, 1174, 1046],
      pinch: [196, 185, 196, 220],
    };
    this.bgmTimer = setInterval(
      () => {
        if (!this.ctx || this.muted || this.bgmVolume <= 0) return;
        const scale = scales[this.mode] ?? scales.normal;
        const f = scale[this.bgmStep % scale.length];
        this.bgmStep++;
        // use bgmVolume via se path: emulate with low vol tone
        const prev = this.seVolume;
        this.seVolume = this.bgmVolume * 0.35;
        this.tone(f, 0.35, "triangle", 0.5);
        this.seVolume = prev;
      },
      this.mode === "rush" || this.mode === "kakuhen" ? 200 : 420,
    );
  }
  stopBgm(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
export const audio = new AudioEngine();
