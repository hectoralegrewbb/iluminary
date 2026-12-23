import type { WaveName } from "@/audio/chipSong";

/**
 * Motor de audio: un AudioContext con cuatro buses (efectos, música, ambiente y un eco compartido)
 * y un limitador al final para que nunca sature.
 * Todo el sonido del juego pasa por acá; los demás módulos solo piden nodos y tiempos.
 */
type AudioCtor = typeof AudioContext;

export type Engine = {
  ctx: AudioContext;
  sfx: GainNode;
  music: GainNode;
  amb: GainNode;
  /** Envío al eco: conectá acá una copia de la señal para darle espacio. */
  space: GainNode;
  noiseWhite: AudioBuffer;
  noiseBrown: AudioBuffer;
  /** Ruido grueso de consola de 8 bits: repite cada muestra. */
  noiseCrunch: AudioBuffer;
  /** Ondas de pulso de 12, 25 y 50 %. */
  pulses: Partial<Record<WaveName, PeriodicWave>>;
};

const MASTER = 1;
export const LEVELS = { sfx: 2.4, music: 0.5, amb: 0.45 };

let engine: Engine | null = null;
let master: GainNode | null = null;
const listeners: ((e: Engine) => void)[] = [];

function makePulse(ctx: AudioContext, duty: number): PeriodicWave {
  const size = 48;
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let n = 1; n < size; n++) {
    real[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty);
    imag[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty));
  }
  return ctx.createPeriodicWave(real, imag);
}

export function setWave(e: Engine, osc: OscillatorNode, wave: WaveName) {
  const pulse = e.pulses[wave];
  if (pulse) osc.setPeriodicWave(pulse);
  else osc.type = wave as OscillatorType;
}

function makeNoise(ctx: AudioContext, seconds: number, brown: boolean, hold = 1): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  let w = 0;
  for (let i = 0; i < n; i++) {
    if (i % hold === 0) w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  // fundido corto en la unión para que el bucle no haga clic
  const f = Math.floor(ctx.sampleRate * 0.02);
  for (let i = 0; i < f; i++) {
    const k = i / f;
    d[n - 1 - i] = d[n - 1 - i] * k + d[i] * (1 - k);
  }
  return buf;
}

/** Crea el contexto en el primer gesto (los navegadores no dejan sonar antes). */
export function unlockEngine(): Engine | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!AC) return null;
  if (!engine) {
    const ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = MASTER;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 8;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    master.connect(comp);
    comp.connect(ctx.destination);
    const bus = (v: number) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(master!);
      return g;
    };
    const sfx = bus(LEVELS.sfx);
    const music = bus(LEVELS.music);
    const amb = bus(LEVELS.amb);
    // eco: dos retardos cruzados con filtro, suena a sala de piedra sin volverse barro
    const space = ctx.createGain();
    space.gain.value = 1;
    const d1 = ctx.createDelay(1);
    const d2 = ctx.createDelay(1);
    d1.delayTime.value = 0.19;
    d2.delayTime.value = 0.31;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2200;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    space.connect(d1);
    d1.connect(lp);
    lp.connect(d2);
    d2.connect(fb);
    fb.connect(d1);
    lp.connect(wet);
    d2.connect(wet);
    wet.connect(master);
    engine = { ctx, sfx, music, amb, space, noiseWhite: makeNoise(ctx, 2, false), noiseBrown: makeNoise(ctx, 4, true), noiseCrunch: makeNoise(ctx, 2, false, 4), pulses: { p12: makePulse(ctx, 0.125), p25: makePulse(ctx, 0.25), p50: makePulse(ctx, 0.5) } };
    if (location.search.includes("debugAudio")) (window as unknown as Record<string, unknown>).__iluminaryAudio = { ctx, master, sfx, music, amb };
    for (const l of listeners) l(engine);
  }
  if (engine.ctx.state === "suspended") void engine.ctx.resume();
  return engine;
}

export function getEngine() {
  return engine;
}

/** Corre fn cuando el motor exista (en el primer gesto, o ya si existe). */
export function onEngine(fn: (e: Engine) => void) {
  if (engine) fn(engine);
  else listeners.push(fn);
}

export function setBus(which: "sfx" | "music" | "amb", on: boolean) {
  if (!engine) return;
  const g = engine[which];
  g.gain.setTargetAtTime(on ? LEVELS[which] : 0, engine.ctx.currentTime, 0.08);
}
