import type { Song } from "@/audio/chipSong";
import { crystal, levelled, siren, synthPads } from "@/audio/instruments";

/** El guardián: pasos de gigante en el bajo y, por encima, la melodía del bosque corriendo por su vida. */

const run = {
  a: "e5:4 g5 b5:4 g5 | a5:4 f#5 d5:4 f#5 | e5:4 b5 g5:4 e5 | f#5:6 d5:6 | eb5:4 g5 c6:4 g5 | bb5:4 f5 d5:4 f5 | eb5:4 c6 g5:4 eb5 | f5 g5 a5 b5 c6 d6",
  a2: "b5:4 e6 g6:4 e6 | f#6:4 d6 a5:4 d6 | b5:4 g6 e6:4 b5 | d6:6 a5:6 | c6:4 eb6 g6:4 eb6 | f6:4 d6 bb5:4 d6 | c6:4 g5 eb6:4 c6 | d6 c6 b5 d6 f6 g6",
  b: "b5:4 g5 e5:4 g5 | g5:4 b5 e6:4 b5 | c6:4 a5 e5:4 a5 | d#5 f#5 b5 d#6 b5 f#5 | g6:4 e6 b5:4 e6 | d6:4 b5 g5:4 b5 | a5:4 c6 e6:4 c6 | d#6:6 f#6:6",
};
const chords = { a: "Cmaj7 | D/C | Cmaj7 | D/C | Abmaj7 | Bb/Ab | Abmaj7 | G7", b: "Em | Cmaj7 | Am7 | B7 | Em | G | F#m7b5 | B7" };

const giantSong: Song = {
  bpm: 138, meter: 12, gain: 0.5, order: ["i", "a", "b", "a2", "c", "b"], loopFrom: 1, echoFeedback: 0.28, hall: 1, drumVolume: 0.5, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 8, echo: 0.24, hall: 0.2, wide: 5 },
    horn: { wave: "sawtooth", volume: 0.07, env: "soft", octave: 3, wide: 9, filter: 1300, hall: 0.4, pan: -0.2, pattern: "1:6 5:6" },
    step: { wave: "sawtooth", volume: 0.24, env: "pluck", shape: { decay: 0.2, sustain: 0.35 }, octave: 2, sub: 1, dirt: 0.3, duck: 0.3, sweep: { from: 1200, to: 240, time: 0.12, q: 4 }, pattern: "1:3 1:1 5 1:3 8:1 5" },
    bells: { ...crystal, volume: 0.07, octave: 5, unit: 1, at: 1, pan: 0.4, hall: 0.4, pattern: "8 . 5 . 3 . 8 . 5 . 3 ." },
    alarm: { ...siren, volume: 0.032, octave: 4, at: 2, pattern: ">1:6 >5:6" }, ...synthPads(0.022, { duck: 0.5, pattern: undefined }),
  },
  drums: { b: "X.....X.....", k: "x.....x..x..", s: "...X.....X.-", h: "x.x.x.x.x.x.", t: ".........x.x" },
  sections: {
    i: { chords: "Em | Em", open: "0.25>0.9", lead: null, drums: { b: "X.....X.....", h: "..-..-..-..-" } },
    a: { chords: chords.a, lead: run.a }, a2: { chords: chords.a, lead: run.a2 }, b: { chords: chords.b, lead: run.b },
    // se detiene un momento: solo los pasos, cada vez más cerca
    c: { chords: "Em | F | Em | F | G | Ab | A | B7", open: "0.35>1", lead: "b5:3 b5:3 b5:6 | c6:3 c6:3 c6:6 | b5:3 b5:3 e6:6 | c6:3 c6:3 f6:6 | d6:3 g6:3 d6:6 | eb6:3 ab6:3 eb6:6 | e6:3 a6:3 e6:6 | f#6:6~ b6:6~".replace(/ab6/g, "g#6"), drums: { b: "X.....X.....X.....X.....X.....X.....X.....X.....X..X..X..X..X..X..X..X..X.X.X.X.X.X.XXXXXXXXXXXX".slice(0, 96), h: "x.x.x.x.x.x." } },
  },
};
// los colchones siguen el compás de 6
for (const [id, degree] of [["padA", 1], ["padB", 3], ["padC", 5]] as const) giantSong.voices[id].pattern = `${degree}:12`;

export const giant = levelled(giantSong, 1.95, 0.73);
