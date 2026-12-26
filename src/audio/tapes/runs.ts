import type { Song } from "@/audio/chipSong";
import { kick4, synthPads, siren, levelled } from "@/audio/instruments";
import { firstEscape } from "@/audio/tapes/firstTrip";

/** Dos huidas que no fueron: Alarma, drum and bass, y Sin piso, chiptune al galope. */

const escapeA: Song = {
  bpm: 172, gain: 0.5, order: ["a", "a2", "b", "c", "a2", "b"], echoFeedback: 0.28, hall: 0.8, drumVolume: 0.42, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.18, env: "hold", vibrato: 8, echo: 0.2, wide: 5 },
    arp: { wave: "p12", volume: 0.05, env: "pluck", octave: 4, unit: 1, pan: -0.35, duck: 0.4, pattern: "1 5 8 5 1 5 8 5 1 5 8 5 3 5 8 5" },
    bass: { wave: "sawtooth", volume: 0.2, env: "hold", octave: 2, wide: 19, sub: 0.9, dirt: 0.25, duck: 0.5, sweep: { from: 950, to: 260, time: 0.28, q: 3 }, pattern: "1:6 1:4 1:2 8:2 1:2" },
    alarm: { ...siren, pattern: ">8:4 >5:4 >8:4 >5:4" }, ...synthPads(0.02),
  },
  drums: { k: "x.........x.....", s: "....X..-.-..X..-", h: "x.x.x.x.x.x.x.x.", z: "..x...x.x...x.xx" },
  sections: {
    a: { chords: "Fm | Fm | Db | Eb", lead: firstEscape.a }, a2: { chords: "Fm | Fm | Db | Eb", lead: firstEscape.a2 }, b: { chords: "Bbm | Fm | Db | C7 | Bbm | Fm | C7 | C7", lead: firstEscape.b },
    // sube de a medio tono, con el piso que se va
    c: { chords: "Fm | Gb | Fm | Gb | Ab | A | Bb | C7", open: "0.55>1", lead: "c6 c6 . c6 . c6 ab5 c6 | db6 db6 . db6 . db6 bb5 db6 | c6 c6 . c6 . c6 f6 c6 | db6 db6 . gb6 . db6 bb5 gb5 | eb6 eb6 . eb6 . c6 eb6 ab6 | e6 e6 . e6 . c#6 e6 a6 | f6 f6 . f6 . d6 f6 bb6 | g6:4 e6:4 g6:4 bb6:4", drums: { k: "x...x...x...x...", s: "................................................................................................x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx", h: "x.x.x.x.x.x.x.x." } },
  },
};
export const alarm = levelled(escapeA, 1.51, 0.93);

const escapeC: Song = {
  bpm: 180, gain: 0.5, order: ["a", "a2", "b", "a2", "c", "b"], echoFeedback: 0.22, drumVolume: 0.4, drumsAt: 0,
  voices: {
    lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 7, echo: 0.18 }, second: { wave: "p12", volume: 0.06, env: "hold", octave: 5, pan: 0.35, pattern: "5:4 3:4 5:4 8:4" },
    arp: { wave: "p50", volume: 0.045, env: "short", octave: 4, unit: 1, pan: -0.35, pattern: "1 3 5 8 5 3 1 3 5 8 10 8 5 3 5 8" },
    bass: { wave: "triangle", volume: 0.3, env: "pluck", octave: 2, sub: 0.3, pattern: "1 1:1 1:1 5 1:1 1:1 8 1:1 1:1 5 1:1 1:1" }, ...synthPads(0.018, { duck: 0 }),
  },
  drums: { k: "x..x..x.x..x..x.", s: "....X.......X.xx", h: "x.x.x.x.x.x.x.x.", o: "..............x." },
  sections: {
    a: { chords: "Bm | G | D | A", lead: "b5 f#5 b5 d6 f#6:4 d6:4 | g6:4 d6:4 b5:4 d6:4 | f#6:6 e6 d6:4 a5:4 | e6:4 c#6:4 a5 c#6 e6 a6" },
    a2: { chords: "Bm | G | D | F#7", lead: "f#6 d6 f#6 b6 f#6:4 d6:4 | b5 d6 g6 d6 b6:4 g6:4 | a6:6 g6 f#6:4 d6:4 | c#6 e6 f#6 a#6 f#6:4 e6:4" },
    b: { chords: "Em | F#7 | Bm | Bm | G | A | F#7 | F#7", lead: "g6:6 f#6 e6:4 b5:4 | a#5:4 c#6:4 e6:4 f#6:4 | d6:4 f#6:4 b6:8 | f#6:4 d6:4 b5:8 | b6:6 a6 g6:4 d6:4 | c#6:4 e6:4 a6:8 | a#6:4 f#6:4 c#6:4 e6:4 | f#6:8~ a#6:8~" },
    c: { chords: "Bm | C | Bm | C | C#dim | D | E | F#7", lead: "b5 b5 b5 . b5 b5 d6 f#6 | c6 c6 c6 . c6 c6 e6 g6 | b5 b5 b5 . b5 d6 f#6 b6 | c6 c6 c6 . c6 e6 g6 c6 | c#6 c#6 e6 e6 g6:4 e6:4 | d6 d6 f#6 f#6 a6:4 f#6:4 | e6 e6 g#6 g#6 b6:4 g#6:4 | f#6:8~ a#6:8~", drums: { k: kick4, h: "x.x.x.x.x.x.x.x.", s: "................................................................x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx" } },
  },
};

export const noFloor = levelled(escapeC, 1.55, 1.11);
