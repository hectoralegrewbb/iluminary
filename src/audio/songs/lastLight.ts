import type { Song } from "@/audio/chipSong";
import { crystal, glassPads, heart, levelled } from "@/audio/instruments";

/**
 * La última luz: suena una vez, a la medida de finale/acts.ts. Un compás son cuatro segundos.
 *   1-2 llega · 3-4 da su luz · 5 no alcanza · 6-7 la última · 8 se apaga todo · 9-12 se abre el cielo · 13 la luz baja · 14-16 amanece
 * El llamado de todo el juego, una nota que cae una tercera, acá por fin sube.
 */
const lastLightSong: Song = {
  bpm: 60, gain: 0.55, once: true, order: ["arrives", "gives", "short", "last", "dark", "opens", "down", "dawn"], echoFeedback: 0.42, hall: 2.1, drumVolume: 0.34, drumsAt: 0,
  voices: {
    lead: { wave: "triangle", volume: 0.3, env: "bell", shape: { decay: 0.7, sustain: 0.22, release: 0.5 }, vibrato: 8, echo: 0.45, hall: 0.5 },
    glow: { ...crystal, volume: 0.1, octave: 5, pan: 0.35 },
    harp: { wave: "triangle", volume: 0.11, env: "bell", octave: 4, unit: 1, pan: -0.3, echo: 0.3, hall: 0.4 },
    strA: { wave: "sawtooth", volume: 0.032, env: "pad", octave: 3, wide: 12, filter: 1500, hall: 0.5, pan: -0.4 }, strB: { wave: "sawtooth", volume: 0.032, env: "pad", octave: 4, wide: 12, filter: 1700, hall: 0.5, pan: 0.4 }, strC: { wave: "sawtooth", volume: 0.03, env: "pad", octave: 4, wide: 12, filter: 1600, hall: 0.5 },
    brave: { wave: "p25", volume: 0.07, env: "soft", octave: 4, vibrato: 9, echo: 0.3, hall: 0.3, pan: 0.15 },
    bass: { ...heart, volume: 0.28, pattern: undefined }, ...glassPads(0.05, 16),
  },
  sections: {
    arrives: { chords: "Dm | F", lead: ".:4 d5:6 b4:6 | .:4 c5:6 a4:6", padB: ".:16 | 3:16", bass: ".:16 | 1:14 ." },
    gives: { chords: "Bb | C", lead: "d5:4 f5:4 bb5:8 | c5:4 e5:4 g5:8", harp: "1 3 5 8 5 3 5 8 10 8 5 3 5 8 10 12", bass: "1:14 .", glow: ".:8 5:4 8:4", strA: "1:16", drums: { k: "x..-............" } },
    short: { chords: "Gm", lead: "d5:6 bb4:10", bass: "1:14 .", drums: { k: "x..-....x..-...." } },
    last: { chords: "Dm Bb | Gm A7", lead: "f5:4 a5:4 d6:4 c6 bb5 | bb5:4 d6:4 c#6:4 e6:4", harp: "1 5 8 10 8 5 1 5 1 5 8 10 8 5 1 5", strA: "1:8 1:8", strB: "5:8 5:8", strC: "3:8 3:8", bass: "1:7 .:1 1:7 .:1", glow: "8:4 5:4 8:4 10:4", drums: { k: "x..-..x.x..-..x.", t: "........................x.x.x.xx" } },
    // el silencio también está escrito
    dark: { chords: "D5", lead: "d6:2 .:14", padA: null, padB: null, padC: null, drums: { k: "x...........x..-" } },
    opens: { chords: "G | D | Em | C", lead: "b5:4 d6:4 g6:8 | f#6:4 d6:4 a6:8 | g6:4 e6:4 b6:8 | g6:6 f#6 e6:8", harp: "1 5 8 10 12 10 8 5 1 5 8 10 12 10 8 5", brave: "5:8 8:8 | 5:8 10:8 | 5:8 8:8 | 5:8 8:8", strA: "1:16", strB: "5:16", strC: "3:16", bass: "1:6 1 5:4 8:4", glow: "8:4 12:4 10:4 8:4", drums: { b: "X...............", k: "x.......x.......", t: "............x.xx", h: "x.x.x.x.x.x.x.x." } },
    down: { chords: "G D/F#", lead: "d6:4 b5:4 a5:4 f#5:4", harp: "1 5 8 10 8 5 1 5 8 10 12 10 8 5 1 5", strA: "1:16", strB: "5:16", strC: "3:16", bass: "1:8 5:8", glow: ".:8 8:4 10:4" },
    // el llamado, dado vuelta: ahora sube
    dawn: { chords: "Em | C | G", lead: ".:4 b4:6 d5:6 | .:4 c5:6 e5:6 | d5:4 g5:4 b5:8", strA: "1:16", strC: "3:16", bass: "1:14 .", glow: ".:12 8:4", harp: "1:2 5:2 8:2 10:2 12:2 10:2 8:2 5:2" },
  },
};
export const lastLight = levelled(lastLightSong, 1, 1);
