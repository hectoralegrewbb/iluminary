import { levelled, kick4, siren, synthPads } from "@/audio/instruments";
import type { Song, VoiceSpec } from "@/audio/chipSong";
import { bubble, deep, drop, melt, pipe, wasted } from "@/audio/wetVoices";

/** Las cloacas, elegidas por Hector (dic 2026): Cañerías para el capítulo, con su versión contaminada para Descarte, y Compuerta rota para la crecida. */

// ---------- Cañerías: dub ----------
export const dubA = "d5:6 bb4:6 .:4 | eb5:4 d5 c5 g4:8 | bb4:4 d5 g5 f5:4 d5:4 | c5:6 a4:6 .:4";
export const dubA2 = "g5:6 d5:6 .:4 | g5:4 eb5 c5 eb5:8 | d5:4 g5 bb5 g5:4 d5:4 | f5:6 c5:6 .:4";
export const dubB = "g4:4 bb4:4 eb5:6 d5 | c5:6 a4 f4:8 | bb4:4 a4 g4 d5:8 | .:8 d5 g5 bb5:4 | eb6:6 d6 bb5:8 | c6:4 a5:4 f5:4 a5:4 | f#5:6 a5 d6:8 | c6:4 a5:4 f#5:8";
const dubC = "d5:2 bb4:2 .:12 | .:16 | .:8 c5:2 a4:2 .:4 | .:16";
export const dubChords = { a: "Gm | Cm | Gm | F", b: "Eb | F | Gm | Gm | Eb | F | D7 | D7", c: "Gm | Gm | Cm | Gm" };
export const melodica: VoiceSpec = { wave: "p25", volume: 0.17, env: "soft", shape: { attack: 0.04 }, vibrato: 11, filter: 2600, echo: 0.55, hall: 0.35 };
export const skank = (degree: number, pan: number): VoiceSpec => ({ wave: "sawtooth", volume: 0.06, env: "short", shape: { decay: 0.05 }, octave: 4, filter: 1500, pan, echo: 0.4, hall: 0.25, pattern: `. ${degree} . ${degree} . ${degree} . ${degree}` });

const pipesDub: Song = {
  bpm: 78, gain: 0.55, order: ["i", "a", "a2", "b", "c", "a2"], loopFrom: 1, echoSteps: 3, echoFeedback: 0.55, hall: 1.5, drumVolume: 0.4, drumsAt: { k: 0, c: 0, h: 0, r: 1, z: 2 },
  voices: {
    lead: melodica, skankA: skank(3, 0.3), skankB: skank(8, 0.1),
    drop: { ...drop, pan: 0.45, pattern: ".:5 8 .:5 5 .:4" }, pipe: { ...pipe, volume: 0.12, pan: -0.45, at: 1, pattern: ".:12 5 8" }, bubble: { ...bubble, at: 2, pattern: ".:9 5 8 .:5" },
    bass: { ...deep, volume: 0.34, dirt: 0.12, pattern: "1:3 1:1 . 5 8 . 5 3" }, organ: { wave: "triangle", volume: 0.06, env: "pad", octave: 3, pan: -0.2, hall: 0.4, at: 1, pattern: "5:16" },
  },
  drums: { k: "........X.......", c: "........x.....-.", h: "x.-.x.-.x.-.x.--", r: "...-......x..-..", z: "..-...-...-...-." },
  sections: {
    i: { chords: dubChords.c, open: "0.3>0.85", skankA: null, skankB: null, drums: { h: "x.-.x.-.x.-.x.--" } },
    a: { chords: dubChords.a, lead: dubA }, a2: { chords: dubChords.a, lead: dubA2 }, b: { chords: dubChords.b, lead: dubB },
    c: { chords: dubChords.c, lead: dubC, drums: { k: "........X.......", c: "........x...........-.....x.....", r: "...-......x..-.." } },
  },
};
export const canerias = levelled(pipesDub, 2.48, 0.54);

/** La misma melodía después de pasar por los tanques. */
const pipesWaste = wasted(66, 16, ["a", "a2", "b"], {
  a: { chords: "Gm | Cm | Gm | F#dim", lead: melt("d5:6 bb4:6 .:4 | eb5:4 d5 c5 g4:8 | bb4:4 d5 g5 g5:4 d5:4 | c5:6 a4:6 .:4") },
  a2: { chords: "Gm | Ab | Gm | F#dim", lead: melt("g5:6 d5:6 .:4 | ab5:4 eb5 c5 eb5:8 | d5:4 g5 bb5 g5:4 d5:4 | f#5:6 c5:6 .:4".replace(/ab/g, "g#")) },
  b: { chords: "Eb | Dbmaj7 | Gm | Ab | Eb | Db | D7 | F#dim", lead: melt("g4:4 bb4:4 eb5:6 d5 | c5:6 g#4 f4:8 | bb4:4 a4 g4 d5:8 | .:8 c5 eb5 g#5:4 | eb6:6 d6 bb5:8 | c#6:4 g#5:4 f5:4 g#5:4 | f#5:6 a5 d6:8 | c6:4 a5:4 f#5:8") },
});
export const descarte = levelled(pipesWaste, 0.65, 1.03);

// ---------- Compuerta rota: rompe el ritmo y golpea chapa ----------
export const rustA = "c#5:3 c#5:1 a4:4 f#4:8 | .:4 a4 c#5 f#5:4 c#5:4 | d5:3 d5:1 a4:4 f#4:4 a4:4 | g#4:6 b4 c#5:8";
export const rustA2 = "f#5:3 f#5:1 c#5:4 a4:8 | .:4 c#5 f#5 a5:4 f#5:4 | a5:3 a5:1 f#5:4 d5:4 f#5:4 | g#5:6 b5 c#6:8";
export const rustB = "d5:4 f#5:4 b5:6 a5 | a5:6 f#5 c#5:8 | d5:4 f#5 a5 d6:8 | c#6:4 b5 g#5 c#5:8 | b5:4 d6:4 f#6:6 e6 | c#6:6 a5 f#5:8 | g5:4 b5:4 d6:8 | c#6:4 g#5:4 f5:8";
export const rustChords = { a: "F#m | F#m | D | C#7", b: "Bm | F#m | D | C#7 | Bm | F#m | G | C#7" };
const gateSong: Song = {
  bpm: 168, gain: 0.48, order: ["a", "a2", "b", "c", "a2", "b"], echoFeedback: 0.26, hall: 0.9, drumVolume: 0.46, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 8, echo: 0.22, wide: 5 },
    bass: { wave: "sawtooth", volume: 0.22, env: "hold", octave: 2, wide: 15, sub: 1, dirt: 0.3, duck: 0.45, sweep: { from: 1100, to: 260, time: 0.2, q: 4 }, pattern: "1:3 1:3 1:2 8:1 5:1 3 5 1" },
    pipe: { ...pipe, volume: 0.13, unit: 1, octave: 4, pan: -0.4, echo: 0.15, hall: 0.3, pattern: "8 . . 8 . . 5 . 8 . . 5 . . 8 ." }, drop: { ...drop, volume: 0.065, at: 1, pan: 0.5, pattern: ". . 8 . . 5 . . 8 . . 5 . 8 . 5" },
    alarm: { ...siren, volume: 0.04, pattern: ">8:4 >5:4 >8:4 >5:4", at: 2 }, ...synthPads(0.02),
  },
  drums: { k: "x.........x.....", s: "....X..-.-..X..-", h: "x.x.x.x.x.x.x.x.", m: "..............-.................", z: "..x...x.x...x.xx" },
  sections: {
    a: { chords: rustChords.a, lead: rustA2 }, a2: { chords: rustChords.a, lead: "f#5 a5 c#6 f#6 c#6 a5 c#6:4 | f#6:4 c#6 a5 c#6:4 a5:4 | d6 a5 f#5 a5 d6 f#6 a6:4 | g#6:4 f6:4 c#6:8" }, b: { chords: rustChords.b, lead: rustB },
    c: { chords: "F#m | G | F#m | G | A | Bb | B | C#7", open: "0.4>1", lead: "c#6 c#6 . c#6 . c#6 a5 c#6 | d6 d6 . d6 . d6 b5 d6 | c#6 c#6 . c#6 . c#6 f#6 c#6 | d6 d6 . g6 . d6 b5 g5 | e6 e6 . e6 . c#6 e6 a6 | f6 f6 . f6 . d6 f6 bb6 | f#6 f#6 . f#6 . eb6 f#6 b6 | g#6:4 f6:4 g#6:4 c#6:4", drums: { k: kick4, h: "x.x.x.x.x.x.x.x.", s: "................................................................................................x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx" } },
  },
};
export const compuerta = levelled(gateSong, 1.82, 0.83);
