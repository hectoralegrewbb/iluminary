import type { Song, VoiceSpec } from "@/audio/chipSong";
import { glassPads, levelled } from "@/audio/instruments";

/** La caida al bosque: Senal perdida. Siete compases de 2,9 s, medidos contra crash/crash.ts: la nave se parte en el cuarto tiempo y b10s se clava en el compas 4. */

export const fallBpm = 82.76;
export const ruinDrums = { b: "x.......x...X...x.......x.....x.x.....x.x...x...X...............................................................", m: "............x.........x.......x...x.......x.....x.........-.............-.......................................", z: "............xx.x.xx..............x.x..........xxxx..x...-......................................................." };
export const bassFall: VoiceSpec = { wave: "sawtooth", volume: 0.12, env: "pad", shape: { attack: 0.08 }, octave: 2, sub: 1, wide: 10, filter: 420, gate: 1, pattern: "1:16" };

const caidaC: Song = {
  bpm: fallBpm, gain: 0.56, once: true, order: ["a"], echoFeedback: 0.4, hall: 2.1, drumVolume: 0.46,
  voices: {
    // una sirena que se cae de tono y un canto sin palabras
    lead: { wave: "sine", volume: 0.2, env: "soft", vibrato: 22, glide: 0.13, echo: 0.3, hall: 0.8, wide: 5 }, siren: { wave: "sawtooth", volume: 0.045, env: "hold", dirt: 0.6, glide: 0.5, filter: 1400, pan: 0.3, echo: 0.3, hall: 0.4 },
    bass: { ...bassFall, volume: 0.14, dirt: 0.4 }, chipBell: { wave: "p12", volume: 0.05, env: "bell", echo: 0.6, pan: -0.3 }, ...glassPads(0.05, 16),
  },
  sections: { a: { chords: "Am | Am/G | F | E | Am | Dm6 | Am", lead: "a4:4 >e5:4 >c6:8 | >b5:6 >a5 >e5:8 | >c6:6 >a5 >f5:8 | >g#4:16 | .:4 >e5:4 >a5:8 | >f5:6 >b5 >a5:8 | >e5:16", siren: "e6:4 >c6:4 e6:4 >a4:4 | c6:4 >e5:4 a5:4 >c5:4 | f5:8 >f4:8 | .:16 | .:16 | .:16 | .:16", chipBell: ".:16 | .:16 | .:16 | .:16 | .:8 e6:4 c6:4 | .:4 a5:4 d6:8 | e6 a6 b6 e6:10", drums: ruinDrums } },
};

export const caida = levelled(caidaC, 1.02, 0.87);
