import type { WaveName } from "@/audio/chipSong";
import { getEngine, setWave } from "@/audio/engine";

let softness = 1;
/** Todo lo que toque `fn` sale a este volumen, de 0 a 1. */
export function softly(volume: number, fn: () => void) {
  softness = volume;
  fn();
  softness = 1;
}

/** Piezas chicas de síntesis: un tono con envolvente y un golpe de ruido filtrado. */

export type ToneOpts = {
  type?: WaveName;
  gain?: number;
  slide?: number;
  attack?: number;
  at?: number;
  echo?: number;
  bus?: "sfx" | "music" | "amb";
  vibrato?: number;
  filter?: number;
};

export function tone(freq: number, dur: number, o: ToneOpts = {}) {
  const e = getEngine();
  if (!e) return;
  const { ctx } = e;
  const t = ctx.currentTime + (o.at ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  setWave(e, osc, o.type ?? "p50");
  osc.frequency.setValueAtTime(Math.max(30, freq), t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + o.slide), t + dur);
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 6;
    lg.gain.value = freq * o.vibrato;
    lfo.connect(lg);
    lg.connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
  }
  const peak = Math.max(0.0002, (o.gain ?? 0.06) * softness);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (o.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let last: AudioNode = osc;
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = o.filter;
    osc.connect(f);
    last = f;
  }
  last.connect(g);
  g.connect(e[o.bus ?? "sfx"]);
  if (o.echo) {
    const s = ctx.createGain();
    s.gain.value = o.echo;
    g.connect(s);
    s.connect(e.space);
  }
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

export type NoiseOpts = {
  gain?: number;
  type?: BiquadFilterType;
  freq?: number;
  sweep?: number;
  q?: number;
  at?: number;
  attack?: number;
  echo?: number;
  bus?: "sfx" | "music" | "amb";
  brown?: boolean;
  crunch?: boolean;
};

export function noise(dur: number, o: NoiseOpts = {}) {
  const e = getEngine();
  if (!e) return;
  const { ctx } = e;
  const t = ctx.currentTime + (o.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = o.brown ? e.noiseBrown : o.crunch ? e.noiseCrunch : e.noiseWhite;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? "highpass";
  f.frequency.setValueAtTime(o.freq ?? 300, t);
  if (o.sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, (o.freq ?? 300) + o.sweep), t + dur);
  f.Q.value = o.q ?? 0.7;
  const g = ctx.createGain();
  const peak = Math.max(0.0002, (o.gain ?? 0.08) * softness);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (o.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(e[o.bus ?? "sfx"]);
  if (o.echo) {
    const s = ctx.createGain();
    s.gain.value = o.echo;
    g.connect(s);
    s.connect(e.space);
  }
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.03);
}

/** Variación chica de altura para que los sonidos repetidos no suenen idénticos. */
export function vary(f: number, cents = 40) {
  return f * Math.pow(2, ((Math.random() * 2 - 1) * cents) / 1200);
}

let chordSource: () => number[] | null = () => null;

/** La música avisa qué acorde suena; sin música se usa re menor, el tono de la ciudad. */
export function setChordSource(fn: () => number[] | null) {
  chordSource = fn;
}

/** Nota i del acorde que suena, subiendo desde la octava pedida. */
export function chordTone(i: number, octave: number) {
  const tones = (chordSource() ?? [2, 5, 9]).slice(0, 3);
  let midi = tones[0];
  const rising = tones.map((t) => {
    while (t < midi) t += 12;
    midi = t;
    return t;
  });
  const n = rising.length;
  return 440 * Math.pow(2, (12 * (octave + 1 + Math.floor(i / n)) + rising[i % n] - 69) / 12);
}
