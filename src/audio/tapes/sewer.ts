import type { Song } from "@/audio/chipSong";
import { claps, glassPads, kick4, levelled, off8, siren, synthPads } from "@/audio/instruments";
import { dubA, dubA2, dubB, dubChords, melodica, rustA, rustA2, rustB, rustChords, skank } from "@/audio/songs/sewer";
import { deep, drop, melt, pipe, shift, wasted } from "@/audio/wetVoices";

/** Lo que se compuso para las cloacas y no quedó en ningún nivel. */

// ---------- Algo vive abajo ----------
const lifeA = "e5:6 c5:6 | b4:4 d5 g5:6 | e5:6 c5 a4:4 | g4:12 | e5:6 a5:6 | g5:4 e5 b4:6 | a4:4 c5 f5:6 | e5:6 d5 b4:4";
const lifeB = "c6:6 a5 f5:4 | b5:6 g5 d5:4 | c6:4 b5 a5:6 | e5:6 .:6 | a5:4 c6 f6:6 | d6:6 b5 g5:4 | g#5:6 b5 e6:4 | d6:4 b5 g#5:6";
const lifeChords = { a: "Am | Em | Fmaj7 | C | Am | Em | Dm7 | E7", b: "F | G | Am | Am | F | G | E7 | E7" };
const lifeSong: Song = {
  bpm: 88, meter: 12, gain: 0.55, order: ["i", "a", "b", "a2", "b"], loopFrom: 1, echoSteps: 4, echoFeedback: 0.42, hall: 1.8, drumVolume: 0.24, drumsAt: { b: 0, r: 1, z: 2 },
  voices: {
    lead: { wave: "triangle", volume: 0.27, env: "soft", shape: { attack: 0.05 }, vibrato: 12, echo: 0.35, hall: 0.6 },
    pipeA: { ...pipe, unit: 1, pan: -0.45, pattern: "1 . 5 . 8 . 5 . 3 . 5 ." }, pipeB: { ...pipe, volume: 0.1, octave: 5, unit: 1, at: 1, pan: 0.45, pattern: ". 5 . . 8 . . 3 . . 8 ." },
    drop: { ...drop, volume: 0.08, pan: 0.2, pattern: ".:3 5 .:5 8 . ." }, dropFar: { ...drop, volume: 0.05, octave: 7, at: 2, pan: -0.3, pattern: ".:8 1 . 5 ." },
    bass: { ...deep, env: "soft", pattern: "1:7 1:1 5:4" }, ...glassPads(0.042, 12),
  },
  drums: { b: "-...........", r: "...-....-...", z: "..-..-..-..-" },
  sections: { i: { chords: "Am | Em | Fmaj7 | E7", drums: null }, a: { chords: lifeChords.a, lead: lifeA }, a2: { chords: lifeChords.a, lead: shift(lifeA, 12) }, b: { chords: lifeChords.b, lead: lifeB } },
};
const lifeWaste = wasted(76, 12, ["a", "b"], {
  a: { chords: "Am | Em | Fmaj7 | Bbmaj7 | Am | Em | Dm7 | G#dim", lead: melt("e5:6 c5:6 | b4:4 d5 g5:6 | e5:6 c5 a4:4 | f4:12 | e5:6 a5:6 | g5:4 e5 b4:6 | a4:4 c5 f5:6 | d5:6 b4 g#4:4") },
  b: { chords: "F | F#dim | Am | Bb | F | F#dim | E7 | G#dim", lead: melt("c6:6 a5 f5:4 | c6:6 a5 f#5:4 | c6:4 b5 a5:6 | d5:6 f5:6 | a5:4 c6 f6:6 | f#6:6 c6 a5:4 | g#5:6 b5 e6:4 | d6:4 b5 g#5:6") },
});
export const below = levelled(lifeSong, 1.36, 0.67);
export const belowMelted = levelled(lifeWaste, 0.64, 0.96);

// ---------- Óxido ----------
const rustSong: Song = {
  bpm: 88, gain: 0.5, order: ["i", "a", "a2", "b", "c", "a2"], loopFrom: 1, swing: { unit: 1, amount: 0.16 }, echoFeedback: 0.36, hall: 1.2, drumVolume: 0.4, drumsAt: { k: 0, s: 0, h: 0, m: 0, z: 1, o: 2 },
  voices: {
    lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 8, echo: 0.4, hall: 0.25 },
    bass: { wave: "sawtooth", volume: 0.24, env: "hold", octave: 2, sub: 1, dirt: 0.2, duck: 0.35, sweep: { from: 900, to: 230, time: 0.13, q: 4 }, pattern: "1:3 1:1 . 1:1 3:1 . 5 3 1" },
    pipe: { ...pipe, unit: 1, pan: -0.4, pattern: ".:6 5 . . 8 .:4 5 ." }, drop: { ...drop, volume: 0.08, pan: 0.5, at: 1, pattern: ".:3 8 .:8 5 .:3" },
    ghost: { wave: "p12", volume: 0.035, env: "pluck", octave: 5, unit: 1, at: 2, pan: 0.3, echo: 0.6, pattern: ".:2 3 . . 5 . . 8 . . 5 . . 3 ." }, ...synthPads(0.02, { filter: 700, duck: 0.4 }),
  },
  drums: { k: "x..x......x..-..", s: "....X..-.-..X..-", h: "x.x.x.x.x.x.x.xx", m: "..............-.................", z: ".-.-.-.-.-.-.-.-", o: "......x........." },
  sections: {
    i: { chords: "F#m | F#m", open: "0.3>0.9", drums: { k: "x..x......x..-..", m: "............-..." } },
    a: { chords: rustChords.a, lead: rustA }, a2: { chords: rustChords.a, lead: rustA2 }, b: { chords: rustChords.b, lead: rustB },
    c: { chords: "F#m | G | F#m | G", lead: "c#5:2 .:14 | d5:2 .:14 | c#5:2 .:6 a4:2 .:6 | b4:2 .:6 d5:2 .:6", open: "0.35>1", drums: { m: "............x...", z: "x.xxx.xxx.xxx.xx", k: "x..............." } },
  },
};
const rustWaste = wasted(74, 16, ["a", "a2", "b"], {
  a: { chords: "F#m | F#m | D | Cdim", lead: melt("c#5:3 c#5:1 a4:4 f#4:8 | .:4 a4 c#5 f#5:4 c#5:4 | d5:3 d5:1 a4:4 f#4:4 a4:4 | f#4:6 a4 c5:8") },
  a2: { chords: "F#m | G | D | C#7", lead: melt("f#5:3 f#5:1 c#5:4 a4:8 | .:4 d5 g5 b5:4 g5:4 | a5:3 a5:1 f#5:4 d5:4 f#5:4 | g#5:6 b5 c#6:8") },
  b: { chords: "Bm | Cdim | D | C#7 | Bm | Cdim | G | C#7", lead: melt("d5:4 f#5:4 b5:6 a5 | a5:6 f#5 c5:8 | d5:4 f#5 a5 d6:8 | c#6:4 b5 g#5 c#5:8 | b5:4 d6:4 f#6:6 d6 | c6:6 a5 f#5:8 | g5:4 b5:4 d6:8 | c#6:4 g#5:4 f5:8") },
});
export const rusty = levelled(rustSong, 2.11, 0.91);
export const rustyMelted = levelled(rustWaste, 0.59, 1.03);

// ---------- Dos crecidas ----------
const rushDub: Song = {
  bpm: 146, gain: 0.5, order: ["a", "a2", "b", "c", "a2", "b"], echoSteps: 3, echoFeedback: 0.42, hall: 1, drumVolume: 0.44, drumsAt: 0,
  voices: {
    lead: { ...melodica, env: "hold", echo: 0.35, hall: 0.2, wide: 5 }, skankA: { ...skank(3, 0.3), echo: 0.25 }, skankB: { ...skank(8, -0.2), echo: 0.25 },
    run: { ...pipe, volume: 0.08, unit: 1, octave: 5, pan: -0.4, at: 1, echo: 0.2, hall: 0.2, pattern: "1 5 8 5 1 5 8 5 3 5 8 5 3 5 8 5" },
    drop: { ...drop, volume: 0.07, pan: 0.45, at: 2, pattern: "8 . . 5 . . 8 . . 5 . . 8 . 5 ." }, alarm: { ...siren, volume: 0.03, octave: 4, echo: 0.4, pattern: ">1:8 >5:8" },
    bass: { ...deep, duck: 0.35, sub: 0.6, dirt: 0.12, pattern: "1 1:1 1:1 5 1 8 1:1 1:1 5 3" },
  },
  drums: { k: kick4, c: claps, h: off8, r: "...x..x....x..x.", z: "xxxxxxxxxxxxxxxx" },
  sections: {
    a: { chords: dubChords.a, lead: dubA }, a2: { chords: dubChords.a, lead: dubA2 }, b: { chords: dubChords.b, lead: dubB },
    c: { chords: "Gm | Ab | Gm | Ab | Bb | B | C | D7", open: "0.35>1", skankA: null, lead: "d5:4 .:4 d5 g5 bb5:4 | eb5:4 .:4 eb5 g#5 c6:4 | d5:4 .:4 d5 g5 bb5:4 | eb5:4 .:4 eb5 g#5 c6:4 | f5:4 bb5:4 d6:8 | f#5:4 b5:4 eb6:8 | g5:4 c6:4 e6:8 | a5:8~ d6:8~", drums: { k: "................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx", h: off8, z: "xxxxxxxxxxxxxxxx" } },
  },
};
export const current = levelled(rushDub, 2.26, 0.66);

const riseLead = "d5 f5 a5 d6 a5 f5 a5:4 | bb5:4 f5 d5 f5:4 bb5:4 | c6:4 g5 e5 g5:4 c6:4 | d6:6 a5 f5:8";
const riseSong: Song = {
  bpm: 152, gain: 0.5, order: ["r0", "r1", "r2", "b", "r0", "r1", "r2", "c"], echoFeedback: 0.28, hall: 1, drumVolume: 0.42, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 7, echo: 0.25, wide: 4 }, second: { wave: "p12", volume: 0.055, env: "hold", octave: 5, pan: 0.35, at: 1, pattern: "5:4 3:4 5:4 8:4" },
    climb: { wave: "triangle", volume: 0.12, env: "pluck", octave: 4, unit: 1, pan: -0.35, echo: 0.2, pattern: "1 3 5 8 3 5 8 10 5 8 10 12 8 10 12 15" }, drop: { ...drop, volume: 0.07, at: 2, pan: 0.5, pattern: "5 . . 8 . . 5 . . 8 . . 5 . . ." },
    bass: { ...deep, sub: 0.35, duck: 0.35, pattern: "1 1 1 1 5 5 8 8" }, ...synthPads(0.022),
  },
  drums: { k: "x...x...x...x.x.", s: "....x.......x..-", h: "x.x.x.x.x.x.x.x.", t: "..............xx" },
  sections: {
    r0: { chords: "Dm | Bb | C | Dm", lead: riseLead }, r1: { chords: "Em | C | D | Em", lead: shift(riseLead, 2) }, r2: { chords: "F#m | D | E | F#m", lead: shift(riseLead, 4) },
    b: { chords: "Gm | Dm | Eb | A7 | Gm | Dm | Eb | A7", lead: "bb5:6 a5 g5:4 d5:4 | f5:4 a5:4 d6:8 | eb6:6 d6 bb5:4 g5:4 | a5:4 c#6:4 e6:8 | d6:6 bb5 g5:4 bb5:4 | a5:4 d6:4 f6:8 | g6:6 eb6 bb5:4 eb6:4 | e6:4 c#6:4 a5:8" },
    c: { chords: "G#m | A | Bb | A7", open: "0.4>1", lead: "g#5:4 b5:4 eb6:8 | a5:4 c#6:4 e6:8 | bb5:4 d6:4 f6:8 | e6:8~ a6:8~", drums: { k: "x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx", h: "x.x.x.x.x.x.x.x." } },
  },
};
export const rising = levelled(riseSong, 1.41, 1.02);
