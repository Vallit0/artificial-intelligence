/**
 * Efectos de sonido del Wrapped, sintetizados con Web Audio (sin archivos).
 *
 * Todo pasa por un AudioContext único que se crea en el primer gesto del
 * usuario. `setEnabled(false)` silencia todo (va atado al botón de mute de la
 * página). Cada efecto es corto y suave para no competir con la música.
 */

type Wave = OscillatorType;

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;

  setEnabled(v: boolean) {
    this.enabled = v;
    if (this.master) this.master.gain.setTargetAtTime(v ? 0.6 : 0, this.now(), 0.02);
  }

  /** Crea/reanuda el contexto. Llamar dentro de un gesto del usuario. */
  unlock() {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.6 : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  private now() { return this.ctx?.currentTime ?? 0; }

  private ready(): this is { ctx: AudioContext; master: GainNode } {
    if (!this.ctx || !this.master) this.unlock();
    return !!this.ctx && !!this.master && this.enabled;
  }

  /** Nota simple con envolvente y deslizamiento opcional de tono. */
  private tone(freq: number, dur: number, opts: { type?: Wave; gain?: number; to?: number; at?: number; attack?: number } = {}) {
    if (!this.ready()) return;
    const { ctx, master } = this as unknown as { ctx: AudioContext; master: GainNode };
    const t0 = ctx.currentTime + (opts.at ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    const peak = opts.gain ?? 0.25;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (opts.attack ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Ruido filtrado (viento, aplauso, confeti). */
  private noise(dur: number, opts: { from?: number; to?: number; gain?: number; at?: number; q?: number; type?: BiquadFilterType } = {}) {
    if (!this.ready()) return;
    const { ctx, master } = this as unknown as { ctx: AudioContext; master: GainNode };
    const t0 = ctx.currentTime + (opts.at ?? 0);
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = opts.type ?? "bandpass";
    f.Q.value = opts.q ?? 0.8;
    f.frequency.setValueAtTime(opts.from ?? 400, t0);
    f.frequency.exponentialRampToValueAtTime(opts.to ?? 3000, t0 + dur);
    const g = ctx.createGain();
    const peak = opts.gain ?? 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.05, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  /* ---------- efectos ---------- */

  /** Toque ligero (botones, cambiar opción). */
  tick() { this.tone(900, 0.06, { type: "triangle", gain: 0.12, to: 600 }); }

  /** Pop de burbuja (nueva frase, revelar). */
  pop() { this.tone(420, 0.12, { type: "sine", gain: 0.3, to: 900 }); this.noise(0.05, { from: 2000, to: 4000, gain: 0.05 }); }

  /** Deslizamiento entre pantallas. */
  swipe() { this.noise(0.22, { from: 300, to: 1800, gain: 0.07, q: 0.6 }); }

  /** Revelar: pop + destello ascendente. */
  reveal() {
    this.pop();
    [880, 1175, 1568, 2093].forEach((f, i) => this.tone(f, 0.28, { type: "sine", gain: 0.12, at: 0.08 + i * 0.07 }));
  }

  /** Respuesta correcta. */
  success() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.32, { type: "triangle", gain: 0.18, at: i * 0.09 })); }

  /** Respuesta incorrecta (suave, sin castigo). */
  fail() { this.tone(330, 0.25, { type: "triangle", gain: 0.16, to: 262 }); this.tone(262, 0.3, { type: "triangle", gain: 0.12, at: 0.18, to: 220 }); }

  /** Fanfarria corta (campeona, podio). */
  fanfare() {
    const seq = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.38], [1319, 0.52]];
    seq.forEach(([f, at]) => this.tone(f, 0.45, { type: "sawtooth", gain: 0.07, at }));
    seq.forEach(([f, at]) => this.tone(f, 0.45, { type: "triangle", gain: 0.14, at }));
    this.noise(0.9, { from: 1200, to: 6000, gain: 0.05, at: 0.5 });
  }

  /** Aplauso: ráfaga de palmadas aleatorias. */
  applause(n = 14) {
    for (let i = 0; i < n; i++) {
      const at = Math.random() * 0.55;
      this.noise(0.045, { from: 900 + Math.random() * 1200, to: 500, gain: 0.12 + Math.random() * 0.08, at, q: 1.2 });
    }
  }

  /** Confeti / cañón de fiesta. */
  party() {
    this.noise(0.35, { from: 200, to: 5000, gain: 0.22, q: 0.5 });
    [1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.25, { type: "sine", gain: 0.1, at: 0.1 + i * 0.06 }));
  }

  /** Obturador de cámara: clic seco + pequeño pop. */
  shutter() {
    this.noise(0.04, { from: 3000, to: 1200, gain: 0.35, q: 1.5, type: "bandpass" });
    this.noise(0.09, { from: 900, to: 300, gain: 0.18, at: 0.05, q: 1 });
    this.tone(1200, 0.08, { type: "square", gain: 0.05, at: 0.02, to: 500 });
  }

  /** Fluido inicial: viento ascendente + acorde cálido. */
  liquid() {
    this.noise(1.1, { from: 120, to: 2400, gain: 0.16, q: 0.7 });
    [262, 330, 392, 523].forEach((f, i) => this.tone(f, 1.4, { type: "sine", gain: 0.08, at: 0.35 + i * 0.05, attack: 0.25 }));
    this.tone(1047, 0.6, { type: "triangle", gain: 0.1, at: 0.9 });
  }
}

export const sfx = new Sfx();
