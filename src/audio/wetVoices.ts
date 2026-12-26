import type { Song, VoiceSpec } from "@/audio/chipSong";
import { glassPads } from "@/audio/instruments";

/** Los instrumentos de las cloacas: gotas afinadas, caños golpeados y un bajo que se siente más de lo que se oye. */

// ---------- instrumentos del agua ----------
/** Gota: nace grave y salta. Afinada con el acorde, con el eco del tunel. */
export const drop: VoiceSpec = { wave: "sine", volume: 0.1, env: "short", shape: { decay: 0.05, release: 0.05 }, octave: 6, unit: 1, bend: -10, echo: 0.6, hall: 0.6 };
/** Caño: metal hueco, no llega a ser campana. */
export const pipe: VoiceSpec = { wave: "sine", volume: 0.15, env: "bell", shape: { decay: 0.2, sustain: 0.03, release: 0.25 }, fm: { ratio: 2.76, depth: 1.9, decay: 0.06 }, octave: 4, echo: 0.3, hall: 0.55 };
/** Burbuja: sube y se corta. */
export const bubble: VoiceSpec = { wave: "sine", volume: 0.09, env: "short", shape: { decay: 0.06, release: 0.04 }, octave: 5, unit: 1, bend: -7, pan: -0.4, echo: 0.35, hall: 0.4 };
export const deep: VoiceSpec = { wave: "triangle", volume: 0.33, env: "hold", octave: 2, sub: 0.45, gate: 0.9 };

// ---------- herramientas ----------
const noteNames = ["c", "c#", "d", "eb", "e", "f", "f#", "g", "g#", "a", "bb", "b"];
const semis: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** La misma linea, corrida esta cantidad de semitonos. */
export const shift = (line: string, by: number) => line.replace(/([a-g])([#b]?)(\d)/g, (_, l: string, acc: string, o: string) => {
  const midi = semis[l] + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + 12 * Number(o) + by;
  return noteNames[((midi % 12) + 12) % 12] + Math.floor(midi / 12);
});
/** Todas las notas llegan deslizando: la melodia flota en algo que no es agua. */
export const melt = (line: string) => line.replace(/(^|\s)([a-g][#b]?\d)/g, "$1>$2");

const wasteLead: VoiceSpec = { wave: "sine", volume: 0.24, env: "soft", shape: { attack: 0.06 }, vibrato: 26, glide: 0.11, wide: 22, echo: 0.45, hall: 0.6 };
/** Descarte: la misma melodia despues de pasar por los tanques. */
export const wasted = (bpm: number, meter: number, order: string[], sections: Song["sections"]): Song => {
  const wide = meter === 12;
  return {
    bpm, meter, gain: 0.55, order, echoSteps: wide ? 4 : 5, echoFeedback: 0.52, hall: 2, drumVolume: 0.3, drumsAt: { k: 0, m: 0, z: 1 },
    voices: {
      lead: wasteLead,
      bubble: { ...bubble, volume: 0.1, pattern: wide ? "1 . 5 . . 8 . . 3 . . ." : "1 . 5 . . 8 . . . 3 . . 8 . . ." }, bubbleHigh: { ...bubble, octave: 6, volume: 0.06, pan: 0.5, at: 1, pattern: wide ? ".:7 5 . 8 . ." : ".:7 5 . 8 .:4 3 ." },
      drop: { ...drop, volume: 0.07, at: 2, pan: 0.2, pattern: wide ? ".:4 8 .:7" : ".:11 5 .:4" },
      bass: { wave: "sawtooth", volume: 0.2, env: "hold", octave: 2, sub: 1, glide: 0.09, sweep: { from: 130, to: 620, time: 0.22, q: 7 }, gate: 1, pattern: wide ? "1:6 >1:3 >5:3" : "1:8 >1:5 >5:3" },
      ...glassPads(0.04, meter),
    },
    drums: wide ? { k: "x.....-.....", m: "........-...", z: "..-..-..-..-" } : { k: "x.........-.....", m: "............-...", z: "..-...-...-...-." },
    sections,
  };
};
