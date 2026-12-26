import type { Song } from "@/audio/chipSong";
import { glassPads, crystal, heart, levelled, toSky } from "@/audio/instruments";

/** El que no duerme: un canto que se desliza entre acordes que no van juntos. */

const wakeA = "b4:4 >e5:4 >g5:8 | >eb5:8 >c5:8 | >b4:4 >g5:4 >b5:8 | >a#5:6 >f#5 >c#5:8";
const wakeA2 = "e5:4 >b5:4 >e6:8 | >eb6:8 >c6:8 | >b5:4 >e6:4 >g6:8 | >f#6:6 >e6 >c#6:8";
const wakeB = "c5:4 >e5:4 >a5:8 | >ab5:8 >f5:4 >c5:4 | e5:4 >g5:4 >c6:8 | >b5:8 >g#5:8 | c6:6 >b5 >a5:8 | >ab5:4 >c6:4 >f5:8 | d5:4 >f5:4 >b5:8 | >a5:4 >f#5:4 >d#5:8";
const wakeChords = { a: "Em | Cm | Em | F#7", b: "Am | Fm | C | E7 | Am | Fm | Dm6 | B7" };
const bosqueC: Song = {
  bpm: 72, gain: 0.55, order: ["a", "a2", "b", "a2", "b"], echoFeedback: 0.5, hall: 2.0, drumVolume: 0.2, drumsAt: { k: 1, r: 0, z: 2 },
  voices: {
    lead: { wave: "sine", volume: 0.23, env: "soft", vibrato: 24, glide: 0.09, echo: 0.3, hall: 0.8 },
    pizz: { wave: "triangle", volume: 0.17, env: "pluck", octave: 3, unit: 1, pan: -0.3, echo: 0.4, hall: 0.3, pattern: "1 . . 5 . . 8 . 10 . . 8 . 5 . ." },
    glass: { ...crystal, volume: 0.09, octave: 5, unit: 1, pan: 0.4, fm: { ratio: 5.3, depth: 1.8, decay: 0.1 }, pattern: ". . . . 8 . . . . . . 5 . . 3 ." },
    whisper: { wave: "sawtooth", volume: 0.022, env: "pad", octave: 4, at: 1, wide: 18, filter: 900, hall: 0.9, pattern: "5:16" }, bass: { ...heart, pattern: "1:12 5:4" }, ...glassPads(0.048, 16),
  },
  drums: { k: "x.........-.....", r: "......-.......-.", z: "...-......-....." },
  sections: { a: { chords: wakeChords.a, lead: wakeA }, a2: { chords: wakeChords.a, lead: wakeA2 }, b: { chords: wakeChords.b, lead: wakeB } },
};

export const sleepless = levelled(bosqueC, 1.0, 0.85);

const cieloC = toSky(bosqueC, 100, ["a", "a2", "b", "a2", "b"], "1 1 1 5 1 1 8 5", "1 5 8 5 1 5 8 5 3 5 8 5 10 8 5 3");
export const sleeplessUp = levelled(cieloC, 1.06, 1.04);
