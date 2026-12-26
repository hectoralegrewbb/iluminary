import type { Song } from "@/audio/chipSong";
import { kick4, claps, off8, synthPads, chipLead, acid, siren, asleep, levelled } from "@/audio/instruments";

/** La nave, elegida por Hector (dic 2026): Circuito para la ciudad aerea y las capsulas, Estampida para el escape. */

const circA = "f5 . d5 . f5:4 a5:4 | g5:4 f5:4 d5:8 | d5 . bb4 . d5:4 f5:4 | e5:4 g5:4 c5:8";
const circA2 = "f6 . d6 . f6:4 a5:4 | bb5:4 a5:4 f5:8 | d6 . bb5 . d6:4 f6:4 | e6:4 g6:4 c6:8";
const circB = "bb5:6 a5 g5:8 | a5:6 g5 f5:8 | d5:4 f5:4 bb5:8 | a5:4 c#6:4 e6:8 | d6:6 c6 bb5:8 | a5:4 d6:4 f6:8 | f6:4 d6:4 bb5:8 | c#6:4 e6:4 a5:8";
const circC = ".:4 a5:4 .:4 d6:4 | c6:8 a5:8 | g5:4 e5:4 c5:8 | d5:4 g5:4 b5:8";
const circChords = { a: "Dm | Dm | Bb | C", b: "Gm | Dm | Bb | A7 | Gm | Dm | Bb | A7", c: "Dm | F | C | G" };
const naveB: Song = {
  bpm: 124, gain: 0.5, order: ["i", "a", "a2", "b", "c", "a2", "b"], loopFrom: 1, echoFeedback: 0.45, hall: 1.2, drumVolume: 0.38, drumsAt: { K: 0, p: 0, h: 0, z: 1, o: 2 },
  voices: {
    lead: { ...chipLead, volume: 0.17, env: "hold", echo: 0.45 },
    bass: { ...acid, volume: 0.25, sweep: { from: 2300, to: 210, time: 0.075, q: 11 }, duck: 0.45, pattern: "1 . 1 8 . 1 . 5 1 . 8 . 1 3 5 8" },
    blip: { wave: "p50", volume: 0.045, env: "short", octave: 5, unit: 1, pan: 0.45, echo: 0.5, pattern: "8 . . 12 . . 8 . . 10 . . 5 . 8 ." },
    harm: { wave: "p25", volume: 0.05, env: "pluck", octave: 4, at: 1, pan: -0.4, echo: 0.3, pattern: ". 3 . 5 . 3 . 5" },
    sparkle: { wave: "p12", volume: 0.03, env: "bell", octave: 6, at: 2, pan: -0.2, echo: 0.6, pattern: ".:10 5 8 ." }, ...synthPads(0.027, { filter: 800 }),
  },
  drums: { K: kick4, p: claps, h: off8, z: "x.xx.xx.x.xx.xxx", o: "......x.......x." },
  sections: {
    i: { chords: circChords.a, open: "0.25>0.9", drums: { K: kick4, z: "x.xx.xx.x.xx.xxx" } },
    a: { chords: circChords.a, lead: circA },
    a2: { chords: circChords.a, lead: circA2 },
    b: { chords: circChords.b, lead: circB },
    c: { chords: circChords.c, lead: circC, open: "0.4>1", drums: { h: off8, z: "x.xx.xx.x.xx.xxx", p: "................................................x...x...x.x.xxxx" } },
  },
};

export const ciudad = levelled(naveB, 1.5, 1.16);

const vatsB = asleep(72, ["a", "b", "c", "a2"], { a: { chords: "Dm | Dm | Bb | C", lead: "f5:4 d5:4 f5:4 a5:4 | g5:4 f5:4 d5:8 | d5:4 bb4:4 d5:4 f5:4 | e5:4 g5:4 c5:8" }, a2: { chords: "Dm | Gm | Bb | A7", lead: "f6:4 d6:4 a5:8 | bb5:4 g5:4 d5:8 | d6:4 bb5:4 f5:8 | e5:8 c#5:8" }, b: { chords: circChords.b, lead: circB }, c: { chords: circChords.c, lead: circC } });
export const capsulas = levelled(vatsB, 1.07, 0.86);

// Escape: techno duro, semicorcheas sin aire y sirenas que se deslizan.
const escapeB: Song = {
  bpm: 158, gain: 0.48, order: ["a", "a2", "b", "c", "a2", "b"], echoFeedback: 0.3, hall: 0.9, drumVolume: 0.44, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.16, env: "hold", echo: 0.25, wide: 5 },
    bass: { ...acid, volume: 0.24, dirt: 0.2, sweep: { from: 2600, to: 260, time: 0.06, q: 9 }, duck: 0.4, pattern: ". 1 1 1 . 1 1 8 . 1 1 1 . 1 8 5" },
    stab: { wave: "sawtooth", volume: 0.06, env: "pluck", octave: 4, wide: 16, pan: -0.25, duck: 0.4, hall: 0.3, pattern: "1 . . 1 . . 1 ." }, stabHigh: { wave: "sawtooth", volume: 0.05, env: "pluck", octave: 4, wide: 16, pan: 0.25, duck: 0.4, hall: 0.3, pattern: "5 . . 5 . . 5 ." },
    alarm: { ...siren, volume: 0.035, pattern: ">8:8 >5:8" },
  },
  drums: { K: "X...X...X...X...", p: claps, h: off8, z: "xxxxxxxxxxxxxxxx", s: "...............-" },
  sections: {
    a: { chords: "Dm | Dm | Bb | A7", lead: "d6 a5 f5 a5 d6 a5 e6 f6 | f6 d6 a5 d6 f6:4 e6 d6 | bb5 d6 f6 d6 bb5 d6 g6 f6 | e6 c#6 a5 c#6 e6:4 g6:4" },
    a2: { chords: "Dm | F | Bb | A7", lead: "f6 d6 a5 d6 f6 d6 g6 a6 | a6 f6 c6 f6 a6:4 g6 f6 | f6 d6 bb5 d6 f6 d6 bb6 a6 | g6 e6 c#6 e6 a6:4 e6:4" },
    b: { chords: "Gm | Dm | Eb | A7 | Gm | Dm | Eb | A7", lead: "bb5:4 d6:4 g6:6 f6 | f6 e6 d6:4 a5:8 | g5:4 bb5:4 eb6:8 | e6:4 c#6:4 a5:8 | g6:4 d6:4 bb5:4 d6:4 | a6:6 f6 d6:8 | bb5:4 eb6:4 g6:8 | a6:4 g6:4 e6:4 c#6:4" },
    c: { chords: "Dm | Eb | Dm | Eb | F | Gb | G | A7", open: "0.35>1", lead: ">a5:8 >d6:8 | >bb5:8 >eb6:8 | >a5:8 >f6:8 | >bb5:8 >g6:8 | >c6:4 >f6:4 >a6:8 | >db6:4 >gb6:4 >bb6:8 | >d6:4 >g6:4 >b6:8 | a6:8~ a6:8~", drums: { z: "xxxxxxxxxxxxxxxx", K: "................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx" } },
  },
};
export const escape = levelled(escapeB, 1.93, 0.77);
