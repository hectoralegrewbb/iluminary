/**
 * Motor de audio: un AudioContext con cuatro buses (efectos, música, ambiente y un eco compartido).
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
};

const MASTER = 1;
export const LEVELS = { sfx: 2.4, music: 0.8, amb: 0.45 };

let engine: Engine | null = null;
let master: GainNode | null = null;
const listeners: ((e: Engine) => void)[] = [];

function makeNoise(ctx: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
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
    comp.threshold.value = -14;
    comp.ratio.value = 3;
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
    engine = { ctx, sfx, music, amb, space, noiseWhite: makeNoise(ctx, 2, false), noiseBrown: makeNoise(ctx, 4, true) };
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

/** Baja la música un momento (al morir, al ganar) y la devuelve sola. */
export function duckMusic(amount: number, seconds: number, musicOn: boolean) {
  if (!engine || !musicOn) return;
  const t = engine.ctx.currentTime;
  const g = engine.music.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(LEVELS.music * amount, t + 0.05);
  g.setTargetAtTime(LEVELS.music, t + seconds, 0.4);
}
