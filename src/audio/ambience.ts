import { getEngine, type Engine } from "@/audio/engine";
import { tone, noise, vary } from "@/audio/synth";

/**
 * Ambiente de cada zona, hecho por código: una o dos capas de ruido que respiran y sucesos sueltos
 * (gotas, chispas, metal, pájaros) que aparecen de a ratos. Cambiar de zona funde una en la otra.
 */
export type Zone = "city" | "avenue" | "subway" | "greenhouse" | "ascent" | "sky" | "lab" | "forest" | "collapse" | "dawn" | "sewer" | "silence";

type Bed = { brown?: boolean; type: BiquadFilterType; freq: number; q?: number; gain: number; lfo?: number; lfoDepth?: number; sweep?: number };
type Event = { every: [number, number]; play: () => void };
type ZoneDef = { beds: Bed[]; events: Event[] };

const drip = () => {
  const f = vary(1800, 300);
  tone(f, 0.08, { type: "sine", gain: 0.05, slide: -f * 0.5, bus: "amb", echo: 0.7 });
};
const creak = () => tone(vary(140, 200), 0.9, { type: "sawtooth", gain: 0.012, slide: vary(-40, 300), filter: 700, bus: "amb", echo: 0.5, attack: 0.2 });
const cricket = () => {
  const f = vary(4200, 120);
  for (let i = 0; i < 3; i++) tone(f, 0.035, { type: "sine", gain: 0.008, at: i * 0.06, bus: "amb" });
};
const spark = () => {
  for (let i = 0; i < 4; i++) noise(0.018, { gain: 0.03, freq: vary(5000, 300), type: "bandpass", q: 5, at: i * 0.035 + Math.random() * 0.02, bus: "amb" });
  tone(vary(120, 50), 0.2, { type: "p50", gain: 0.006, filter: 400, bus: "amb" });
};
const clank = () => {
  const f = vary(420, 300);
  tone(f, 0.6, { type: "triangle", gain: 0.02, bus: "amb", echo: 0.6 });
  tone(f * 2.76, 0.4, { type: "sine", gain: 0.008, bus: "amb", echo: 0.6 });
};
const train = () => noise(7, { gain: 0.09, freq: 90, sweep: 160, type: "lowpass", brown: true, attack: 2.5, bus: "amb", echo: 0.2 });
const glass = () => {
  const f = [1568, 1760, 2093, 2349, 2637][Math.floor(Math.random() * 5)];
  tone(f, 1.4, { type: "sine", gain: 0.035, attack: 0.01, bus: "amb", echo: 0.6 });
};
const leaves = () => noise(0.7, { gain: 0.07, freq: vary(3000, 300), type: "bandpass", q: 0.8, attack: 0.25, bus: "amb" });
const bird = () => {
  const f = vary(2400, 300);
  tone(f, 0.09, { type: "sine", gain: 0.035, slide: 900, bus: "amb", echo: 0.3 });
  tone(f * 1.2, 0.12, { type: "sine", gain: 0.03, slide: -700, at: 0.12, bus: "amb", echo: 0.3 });
};
const whistle = () => tone(vary(700, 400), 2.2, { type: "sine", gain: 0.012, slide: vary(300, 400), attack: 0.8, bus: "amb", vibrato: 0.01 });
const gust = () => noise(2.5, { gain: 0.06, freq: 500, sweep: 900, type: "bandpass", q: 0.6, attack: 1, bus: "amb" });

const ping = () => {
  const f = [880, 1175, 1319, 1760][Math.floor(Math.random() * 4)];
  tone(f, 0.12, { type: "sine", gain: 0.014, bus: "amb", echo: 0.7 });
  tone(f * 1.5, 0.1, { type: "sine", gain: 0.009, at: 0.14, bus: "amb", echo: 0.7 });
};
const bubble = () => {
  for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) {
    const f = vary(320, 700);
    tone(f, 0.07, { type: "sine", gain: 0.03, slide: f * 0.9, at: i * 0.09 + Math.random() * 0.05, bus: "amb", echo: 0.4 });
  }
};
const chirp = () => {
  const f = vary(1500, 500);
  tone(f, 0.16, { type: "sine", gain: 0.02, slide: vary(400, 200), bus: "amb", echo: 0.6 });
  tone(f * 1.33, 0.22, { type: "sine", gain: 0.014, slide: -200, at: 0.2, bus: "amb", echo: 0.6 });
};
const boom = () => noise(1.6, { gain: 0.14, freq: 160, sweep: -110, type: "lowpass", brown: true, bus: "amb", echo: 0.3 });

/** Los sucesos sueltos se reparten: con tres o cuatro por zona, seguidos cansan. */
const SPARSE = 2.2;
/** Donde el estruendo es la escena. */
const BUSY: Zone[] = ["collapse", "dawn"];

const ZONES: Record<Zone, ZoneDef> = {
  city: {
    beds: [{ brown: true, type: "lowpass", freq: 260, gain: 0.25, lfo: 0.07, lfoDepth: 0.4 }],
    events: [{ every: [2, 6], play: cricket }, { every: [6, 14], play: drip }, { every: [12, 25], play: creak }],
  },
  avenue: {
    beds: [
      { brown: true, type: "bandpass", freq: 420, q: 0.6, gain: 0.22, lfo: 0.11, lfoDepth: 0.55 },
      { type: "bandpass", freq: 100, q: 12, gain: 0.05 },
    ],
    events: [{ every: [5, 12], play: spark }, { every: [8, 18], play: clank }, { every: [7, 15], play: gust }],
  },
  subway: {
    beds: [
      { brown: true, type: "lowpass", freq: 120, gain: 0.3, lfo: 0.04, lfoDepth: 0.3 },
      { type: "bandpass", freq: 120, q: 18, gain: 0.03 },
    ],
    events: [{ every: [1.5, 5], play: drip }, { every: [30, 55], play: train }, { every: [10, 20], play: spark }],
  },
  sewer: {
    beds: [{ brown: true, type: "lowpass", freq: 130, gain: 0.26, lfo: 0.05, lfoDepth: 0.3 }, { type: "bandpass", freq: 480, q: 0.7, gain: 0.016, lfo: 0.09, lfoDepth: 0.6 }],
    // pocas: la música de las cloacas ya trae sus propias gotas
    events: [{ every: [8, 18], play: drip }, { every: [16, 32], play: clank }],
  },
  greenhouse: {
    beds: [{ type: "bandpass", freq: 2600, q: 0.5, gain: 0.07, lfo: 0.09, lfoDepth: 0.6 }, { brown: true, type: "lowpass", freq: 300, gain: 0.12 }],
    events: [{ every: [2.5, 7], play: glass }, { every: [4, 9], play: leaves }, { every: [3, 8], play: cricket }, { every: [5, 11], play: drip }],
  },
  ascent: {
    beds: [
      { brown: true, type: "bandpass", freq: 380, q: 0.7, gain: 0.32, lfo: 0.13, lfoDepth: 0.7, sweep: 250 },
      { type: "bandpass", freq: 1400, q: 2, gain: 0.02, lfo: 0.21, lfoDepth: 0.8 },
    ],
    events: [{ every: [5, 10], play: whistle }, { every: [4, 9], play: gust }],
  },
  sky: {
    beds: [
      { brown: true, type: "lowpass", freq: 170, gain: 0.26, lfo: 0.05, lfoDepth: 0.25 },
      { type: "bandpass", freq: 220, q: 22, gain: 0.03 },
      { type: "bandpass", freq: 1200, q: 0.6, gain: 0.03, lfo: 0.1, lfoDepth: 0.7 },
    ],
    events: [{ every: [5, 12], play: ping }, { every: [9, 18], play: gust }],
  },
  lab: {
    beds: [{ brown: true, type: "lowpass", freq: 140, gain: 0.28, lfo: 0.06, lfoDepth: 0.35 }, { type: "bandpass", freq: 165, q: 20, gain: 0.03 }],
    events: [{ every: [1.5, 4.5], play: bubble }, { every: [8, 18], play: ping }, { every: [14, 26], play: creak }],
  },
  forest: {
    beds: [{ type: "bandpass", freq: 2200, q: 0.5, gain: 0.05, lfo: 0.07, lfoDepth: 0.7 }, { brown: true, type: "lowpass", freq: 320, gain: 0.14 }],
    events: [{ every: [2, 6], play: chirp }, { every: [3, 8], play: cricket }, { every: [4, 9], play: leaves }, { every: [5, 11], play: glass }],
  },
  collapse: {
    beds: [{ brown: true, type: "lowpass", freq: 210, gain: 0.5, lfo: 0.6, lfoDepth: 0.5 }],
    events: [{ every: [0.5, 1.6], play: boom }, { every: [1, 3], play: spark }, { every: [1.5, 4], play: clank }],
  },
  dawn: {
    beds: [{ type: "bandpass", freq: 1800, q: 0.4, gain: 0.06, lfo: 0.05, lfoDepth: 0.5 }, { brown: true, type: "lowpass", freq: 350, gain: 0.12 }],
    events: [{ every: [1.2, 3.5], play: bird }, { every: [4, 8], play: leaves }],
  },
  silence: { beds: [], events: [] },
};

type Running = { out: GainNode; stops: (() => void)[] };

function startZone(e: Engine, zone: Zone): Running {
  const def = ZONES[zone];
  const pace = BUSY.includes(zone) ? 1 : SPARSE;
  const { ctx } = e;
  const out = ctx.createGain();
  out.gain.value = 0.0001;
  out.connect(e.amb);
  out.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
  const stops: (() => void)[] = [];
  for (const b of def.beds) {
    const src = ctx.createBufferSource();
    src.buffer = b.brown ? e.noiseBrown : e.noiseWhite;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = b.type;
    f.frequency.value = b.freq;
    f.Q.value = b.q ?? 0.7;
    const g = ctx.createGain();
    g.gain.value = b.gain;
    if (b.lfo) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = b.lfo;
      lg.gain.value = b.gain * (b.lfoDepth ?? 0.5);
      lfo.connect(lg);
      lg.connect(g.gain);
      if (b.sweep) {
        const sg = ctx.createGain();
        sg.gain.value = b.sweep;
        lfo.connect(sg);
        sg.connect(f.frequency);
      }
      lfo.start();
      stops.push(() => lfo.stop());
    }
    src.connect(f);
    f.connect(g);
    g.connect(out);
    src.start(0, Math.random() * 2);
    stops.push(() => src.stop());
  }
  for (const ev of def.events) {
    let alive = true;
    const next = () => {
      if (!alive) return;
      const [a, b] = ev.every;
      window.setTimeout(() => {
        if (!alive) return;
        ev.play();
        next();
      }, (a + Math.random() * (b - a)) * 1000 * pace);
    };
    next();
    stops.push(() => (alive = false));
  }
  return { out, stops };
}

export function createAmbience() {
  let zone: Zone = "silence";
  let running: Running | null = null;
  let windBed: { g: GainNode } | null = null;
  let blowing = 0;
  let fallBed: { g: GainNode } | null = null;
  let pouring = -1;
  return {
    /** Cambia de zona con un fundido. */
    set(next: Zone) {
      if (next === zone) return;
      zone = next;
      const e = getEngine();
      if (!e) return;
      const old = running;
      if (old) {
        old.out.gain.setTargetAtTime(0.0001, e.ctx.currentTime, 0.8);
        window.setTimeout(() => {
          old.stops.forEach((s) => s());
          old.out.disconnect();
        }, 4000);
      }
      running = startZone(e, next);
    },
    /** Ráfaga cerca del jugador cuando está dentro de una corriente de aire (0 a 1). */
    wind(amount: number) {
      const e = getEngine();
      // se llama en cada cuadro: solo hay algo que hacer si el viento cambió
      if (!e || amount === blowing) return;
      blowing = amount;
      if (!windBed) {
        const src = e.ctx.createBufferSource();
        src.buffer = e.noiseWhite;
        src.loop = true;
        const f = e.ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 900;
        f.Q.value = 0.5;
        const g = e.ctx.createGain();
        g.gain.value = 0;
        src.connect(f);
        f.connect(g);
        g.connect(e.amb);
        src.start();
        windBed = { g };
      }
      windBed.g.gain.setTargetAtTime(amount * 0.18, e.ctx.currentTime, 0.25);
    },
    /** Una cascada cerca (0 a 1). Baja y pareja: es lugar, no aviso. */
    pour(amount: number) {
      const e = getEngine();
      if (!e || (!fallBed && amount <= 0) || Math.abs(amount - pouring) < 0.03) return;
      pouring = amount;
      if (!fallBed) {
        const src = e.ctx.createBufferSource();
        src.buffer = e.noiseBrown;
        src.loop = true;
        const f = e.ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 620;
        f.Q.value = 0.4;
        const g = e.ctx.createGain();
        g.gain.value = 0;
        src.connect(f);
        f.connect(g);
        g.connect(e.amb);
        src.start();
        fallBed = { g };
      }
      fallBed.g.gain.setTargetAtTime(amount * amount * 0.3, e.ctx.currentTime, 0.3);
    },
    restart() {
      const z = zone;
      zone = "silence";
      this.set(z);
    },
  };
}
