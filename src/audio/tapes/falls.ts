import type { Song } from "@/audio/chipSong";
import { glassPads, crystal, levelled } from "@/audio/instruments";
import { bassFall, fallBpm, ruinDrums } from "@/audio/songs/fall";

/** Otras dos caidas: Requiem y Cajita rota. */

const caidaA: Song = {
  bpm: fallBpm, gain: 0.6, once: true, order: ["a"], echoFeedback: 0.45, hall: 1.9, drumVolume: 0.42,
  voices: {
    lead: { wave: "p25", volume: 0.15, env: "soft", vibrato: 14, echo: 0.35, hall: 0.6 }, choir: { wave: "sawtooth", volume: 0.045, env: "pad", octave: 4, wide: 15, filter: 1500, hall: 0.8, vibrato: 10, pattern: "5:16" }, choirLow: { wave: "sawtooth", volume: 0.045, env: "pad", octave: 4, wide: 12, filter: 1200, hall: 0.8, pan: -0.3, pattern: "3:16" },
    bass: bassFall, bells: { ...crystal, volume: 0.16 },
  },
  sections: { a: { chords: "Am | F | E7 | Am | Fmaj7 | C | Am", lead: "e5:4 a5:4 c6:4 >b5:4 | a5:6 g5 f5:4 c5:4 | d5:6 b4 g#4:8 | a4:12 .:4 | .:8 c5:4 e5:4 | g5:8 e5:8 | >a5:16", choir: "5:16 | 5:16 | 7:16 | 5:16 | 5:16 | 5:16 | 5:16", bass: "1:16 | 1:16 | 1:16 | 1:16 | 1:16 | 1:16 | 1:16", bells: ".:16 | .:16 | .:16 | .:16 | .:4 a5:4 e6:8 | .:4 g5:4 c6:4 e6:4 | b5 c6 e6 a6 b6:8", drums: ruinDrums } },
};
export const requiem = levelled(caidaA, 1.74, 1.02);

const caidaB: Song = {
  bpm: fallBpm, gain: 0.66, once: true, order: ["a"], echoFeedback: 0.5, hall: 1.9, drumVolume: 0.4,
  voices: {
    // la cajita de musica del titulo, que se va quedando sin notas
    lead: { ...crystal, volume: 0.3, fm: { ratio: 2, depth: 0.9, decay: 0.22 }, vibrato: 26 }, ghost: { wave: "p12", volume: 0.035, env: "short", echo: 0.7, pan: 0.4, dirt: 0.5 },
    bass: { ...bassFall, volume: 0.1 }, ...glassPads(0.055, 16),
  },
  sections: { a: { chords: "Dm | Bdim | G | Am | F | G | Dm", lead: "a5:6 d6 f6:4 e6? . | d6:4 . b5:4 f5? . . | b5:4 g5:4 . d5? .:4 | e5:16 | .:4 a5:4 c6:8 | b5:6 d6 g5:8 | a5:4 d6:12", ghost: ".:12 f6:1 e6:1 f6:1 .:1 | b5:1 b5:1 .:6 d6:1 d6:1 d6:1 .:5 | .:4 g6:1 g6:1 .:4 g6:1 .:5 | .:16 | .:16 | .:16 | .:16", drums: ruinDrums } },
};
export const brokenBox = levelled(caidaB, 0.88, 0.9);
