import type { Song } from "@/audio/chipSong";
import { claps, synthPads, crystal, acid, asleep, levelled } from "@/audio/instruments";

/** Cielo frio: electronica de ritmo quebrado y campanas. */

const coldA = "b4:6 f#5 d5:8 | d5:6 g5 b5:8 | a5:6 f#5 d5:8 | e5:4 c#5:4 a4:8";
const coldA2 = "f#5:6 b5 d6:8 | b5:6 d6 g5:8 | a5:4 d6:4 f#6:8 | e6:6 c#6 a5:8";
const coldB = "g5:4 b5:4 d6:8 | c#6:6 b5 a5:8 | a5:4 c#6:4 f#5:8 | b5:12 .:4 | g5:4 b5:4 g6:8 | e6:6 d6 c#6:8 | d6:4 a5:4 f#5:8 | a#5:4 c#6:4 f#6:8";
const coldC = ".:8 g5:4 b5:4 | d6:12 b5:4 | f#5:8 b5:8 | c#6:4 e6:4 a5:8 | e6:6 d6 b5:8 | g5:4 b5:4 d6:8 | e6:4 c#6:4 a5:8 | c#6:4 a#5:4 f#5:8";
const coldChords = { a: "Bm | G | D | A", b: "G | A | F#m | Bm | G | A | D | F#7", c: "Em | G | Bm | A | Em | G | A | F#7" };
const naveC: Song = {
  bpm: 100, gain: 0.5, order: ["a", "a2", "b", "c", "a2", "b"], echoFeedback: 0.48, hall: 1.3, drumVolume: 0.34, drumsAt: { k: 0, p: 0, h: 0, z: 1, o: 2 },
  voices: {
    lead: { wave: "sawtooth", volume: 0.085, env: "soft", wide: 11, vibrato: 7, filter: 3400, echo: 0.35, hall: 0.4 },
    bell: { ...crystal, volume: 0.1, octave: 5, unit: 1, pan: -0.3, pattern: "1 . 5 . 8 . . 10 . 8 . . 5 . 3 ." },
    chip: { wave: "p12", volume: 0.04, env: "pluck", octave: 5, unit: 1, at: 1, pan: 0.4, echo: 0.5, pattern: ". . . 8 . . 5 . . . 8 . . 10 . ." },
    bass: { ...acid, unit: 2, volume: 0.24, sweep: { from: 700, to: 150, time: 0.16, q: 3 }, duck: 0.6, pattern: "1:6 1 .:2 5 1 8" }, ...synthPads(0.036, { filter: 1300 }),
  },
  drums: { k: "x..x......x..x..", p: claps, h: "-.x.-.x.-.xx-.x.", z: "......x.x......x", o: "..............x." },
  sections: {
    a: { chords: coldChords.a, lead: coldA, open: "0.45>1", drums: { k: "x.........x.....", h: "-.x.-.x.-.xx-.x." } },
    a2: { chords: coldChords.a, lead: coldA2 },
    b: { chords: coldChords.b, lead: coldB },
    c: { chords: coldChords.c, lead: coldC, bass: "1:14 .", drums: { h: "-...-...-.x.-...", z: "......x.x......x" } },
  },
};

export const coldSky = levelled(naveC, 1.91, 1.32);

const vatsC = asleep(68, ["a", "a2", "b", "c"], { a: { chords: coldChords.a, lead: coldA }, a2: { chords: coldChords.a, lead: coldA2 }, b: { chords: coldChords.b, lead: coldB }, c: { chords: coldChords.c, lead: coldC } });

export const coldSkyAsleep = levelled(vatsC, 1.32, 0.88);
