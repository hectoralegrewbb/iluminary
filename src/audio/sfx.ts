import { tone, noise, vary } from "@/audio/synth";

/**
 * Efectos del juego, todos sintetizados en estilo 8 bits: onda cuadrada y triangular, ruido filtrado
 * y un poco de eco para que la ciudad a oscuras suene grande. Cada efecto varía apenas en cada uso.
 */
export const sfx = {
  jump(double: boolean) {
    if (double) {
      tone(vary(523), 0.16, { type: "triangle", gain: 0.1, slide: 300, echo: 0.25 });
      tone(vary(1046), 0.1, { type: "square", gain: 0.025, slide: 200, at: 0.03, filter: 3000 });
      noise(0.08, { gain: 0.03, freq: 3000, type: "highpass" });
    } else {
      tone(vary(220), 0.09, { type: "square", gain: 0.035, slide: 170, filter: 1800 });
      tone(vary(392), 0.13, { type: "triangle", gain: 0.08, slide: 220 });
    }
  },
  walljump() {
    noise(0.05, { gain: 0.08, freq: 900, type: "bandpass", q: 1.2 });
    tone(vary(330), 0.12, { type: "triangle", gain: 0.07, slide: 260, echo: 0.15 });
  },
  land(hard: boolean) {
    noise(hard ? 0.12 : 0.07, { gain: hard ? 0.2 : 0.12, freq: hard ? 260 : 420, type: "lowpass", brown: true });
    tone(hard ? 70 : 95, hard ? 0.14 : 0.08, { type: "sine", gain: hard ? 0.16 : 0.07, slide: -25 });
    if (hard) noise(0.05, { gain: 0.04, freq: 1800, at: 0.01, echo: 0.3 });
  },
  step() {
    noise(0.03, { gain: 0.03 + Math.random() * 0.02, freq: vary(700, 200), type: "bandpass", q: 1.5 });
  },
  slide() {
    noise(0.06, { gain: 0.025, freq: vary(2400, 150), type: "bandpass", q: 2 });
  },
  dash() {
    noise(0.22, { gain: 0.14, freq: 600, sweep: 3200, type: "bandpass", q: 0.9, echo: 0.35 });
    tone(140, 0.2, { type: "square", gain: 0.05, slide: 600, filter: 2500 });
    tone(vary(880), 0.18, { type: "triangle", gain: 0.04, slide: -300, at: 0.04, echo: 0.3 });
  },
  die() {
    tone(392, 0.12, { type: "square", gain: 0.05, slide: -120, filter: 2200 });
    tone(294, 0.14, { type: "square", gain: 0.05, slide: -120, at: 0.1, filter: 1800 });
    tone(196, 0.45, { type: "triangle", gain: 0.09, slide: -110, at: 0.2, echo: 0.4 });
    noise(0.35, { gain: 0.08, freq: 400, sweep: -300, type: "lowpass", at: 0.05, brown: true });
  },
  respawn() {
    [392, 523, 659].forEach((f, i) => tone(f, 0.16, { type: "triangle", gain: 0.045, at: i * 0.05, echo: 0.3 }));
  },
  check() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: i % 2 ? "square" : "triangle", gain: 0.045, at: i * 0.07, filter: 3500, echo: 0.4 }));
  },
  win() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((f, i) => tone(f, 0.24, { type: "square", gain: 0.045, at: i * 0.09, filter: 3000, echo: 0.35 }));
    [262, 330, 392].forEach((f) => tone(f, 0.9, { type: "triangle", gain: 0.05, at: 0.27, attack: 0.05 }));
  },
  portal() {
    tone(vary(880, 60), 0.09, { type: "sine", gain: 0.022, slide: 40, echo: 0.4 });
  },
  collect(n: number) {
    const base = [659, 784, 988][Math.min(2, n)];
    tone(base, 0.07, { type: "square", gain: 0.04, filter: 4000 });
    tone(base * 1.5, 0.2, { type: "triangle", gain: 0.06, at: 0.06, echo: 0.45 });
    tone(base * 2, 0.14, { type: "sine", gain: 0.025, at: 0.12, echo: 0.45 });
  },
  crystal() {
    tone(vary(1568, 80), 0.3, { type: "triangle", gain: 0.03, echo: 0.5 });
    tone(vary(2093, 80), 0.2, { type: "sine", gain: 0.015, at: 0.03, echo: 0.5 });
  },
  low() {
    tone(110, 0.18, { type: "square", gain: 0.035, filter: 600 });
    tone(98, 0.22, { type: "sine", gain: 0.08, at: 0.16 });
  },
  ui() {
    tone(660, 0.04, { type: "square", gain: 0.025, filter: 3000 });
  },
  confirm() {
    tone(523, 0.06, { type: "square", gain: 0.03, filter: 3000 });
    tone(784, 0.1, { type: "square", gain: 0.03, at: 0.05, filter: 3000, echo: 0.2 });
  },
  bloom() {
    const notes = [587.3, 659.3, 784, 880, 1046.5, 1174.7];
    tone(notes[Math.floor(Math.random() * notes.length)], 0.5, { type: "triangle", gain: 0.03, attack: 0.02, echo: 0.5 });
  },
  spring() {
    tone(150, 0.26, { type: "square", gain: 0.05, slide: 760, filter: 2600 });
    tone(vary(300), 0.22, { type: "triangle", gain: 0.06, slide: 900, vibrato: 0.04 });
    noise(0.04, { gain: 0.06, freq: 1500, type: "bandpass", q: 3 });
  },
  orb() {
    tone(988, 0.08, { type: "triangle", gain: 0.06 });
    tone(1319, 0.16, { type: "triangle", gain: 0.05, at: 0.05, echo: 0.4 });
    tone(1976, 0.24, { type: "sine", gain: 0.025, at: 0.1, echo: 0.5 });
    noise(0.08, { gain: 0.04, freq: 4000 });
  },
  crumble(fall: boolean) {
    if (fall) {
      noise(0.3, { gain: 0.18, freq: 500, sweep: -350, type: "lowpass", brown: true, echo: 0.2 });
      tone(65, 0.25, { type: "sine", gain: 0.1, slide: -20 });
      for (let i = 0; i < 3; i++) noise(0.03, { gain: 0.05, freq: vary(1400, 300), type: "bandpass", q: 4, at: 0.08 + i * 0.07 });
    } else {
      for (let i = 0; i < 3; i++) noise(0.025, { gain: 0.04, freq: vary(900, 300), type: "bandpass", q: 3, at: i * 0.05 });
    }
  },
  crumbleBack() {
    noise(0.12, { gain: 0.04, freq: 700, type: "bandpass", q: 2 });
    tone(220, 0.08, { type: "triangle", gain: 0.03, slide: 60 });
  },
  curtain() {
    noise(0.4, { gain: 0.08, freq: 2500, sweep: -1800, type: "bandpass", q: 0.8, echo: 0.3 });
    tone(196, 0.3, { type: "sine", gain: 0.04, slide: 200 });
  },
  chapter() {
    [196, 294, 392, 587].forEach((f, i) => tone(f, 1.1 - i * 0.15, { type: "triangle", gain: 0.05, at: i * 0.18, attack: 0.04, echo: 0.55 }));
  },
};

export type SfxName = keyof typeof sfx;
