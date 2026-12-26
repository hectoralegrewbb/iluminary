import type { Song } from "@/audio/chipSong";
import { glassPads, crystal, heart, levelled, toSky } from "@/audio/instruments";

/** El bosque: Raices que cantan, y la misma melodia caminando hacia el final para Destapar el cielo. */

const rootA = "e5:6 g5 b5:4 | a5:6 f#5 d5:4 | e5:4 b5:4 g5:4 | f#5:12 | eb5:6 g5 c6:4 | bb5:6 f5 d5:4 | eb5:4 c6:4 g5:4 | f5:4 c5:4 d5:4";
const rootA2 = "b5:6 e6 g6:4 | f#6:6 d6 a5:4 | b5:4 g6:4 e6:4 | d6:12 | c6:6 eb6 g6:4 | f6:6 d6 bb5:4 | c6:4 g5:4 eb6:4 | d6:4 c6:4 g5:4";
const rootB = "b5:6 g5 e5:4 | g5:4 b5:4 e6:4 | c6:6 a5 e5:4 | d#5:4 f#5:4 b5:4 | g6:6 e6 b5:4 | d6:4 b5:4 g5:4 | a5:4 c6:4 e6:4 | d#6:4 c6:4 a5:4";
const rootChords = { a: "Cmaj7 | D/C | Cmaj7 | D/C | Abmaj7 | Bb/Ab | Abmaj7 | G7sus4", b: "Em | Cmaj7 | Am7 | B7 | Em | G | F#m7b5 | B7b9" };
const bosqueB: Song = {
  bpm: 92, meter: 12, gain: 0.55, order: ["a", "b", "a2", "b"], echoFeedback: 0.44, hall: 1.7, drumVolume: 0.16, drumsAt: { r: 1, h: 2 },
  voices: {
    lead: { wave: "sine", volume: 0.24, env: "soft", shape: { attack: 0.05, sustain: 0.6 }, vibrato: 12, echo: 0.35, hall: 0.8 },
    harp: { wave: "triangle", volume: 0.13, env: "bell", octave: 4, unit: 1, pan: -0.3, echo: 0.3, hall: 0.4, pattern: "1 3 5 7 8 10 12 10 8 7 5 3" },
    twin: { ...crystal, volume: 0.09, octave: 6, at: 1, pan: 0.4, pattern: ".:4 5 .:2 3 ." }, dust: { ...crystal, volume: 0.04, octave: 6, unit: 1, at: 2, pan: -0.5, pattern: ". 7 .:3 5 .:4 8 ." },
    bass: { ...heart, pattern: "1:8 5:4" }, ...glassPads(0.045, 12),
  },
  drums: { r: "....-...-...", h: "..-...-...-." },
  sections: { a: { chords: rootChords.a, lead: rootA }, a2: { chords: rootChords.a, lead: rootA2 }, b: { chords: rootChords.b, lead: rootB } },
};
export const bosque = levelled(bosqueB, 1.0, 0.81);

const cieloB = toSky(bosqueB, 126, ["a", "b", "a2", "b", "a"], "1 1 5 1 8 5", "1 5 8 5 3 5 8 5 10 8 5 3");
export const cielo = levelled(cieloB, 1.06, 0.91);
