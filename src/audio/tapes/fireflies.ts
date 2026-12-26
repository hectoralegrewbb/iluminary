import type { Song } from "@/audio/chipSong";
import { glassPads, crystal, heart, levelled, toSky } from "@/audio/instruments";

/** Luciernagas: celesta en seis por ocho. */

const flyA = "e5:4 a5 b5 c6:4 | a5:4 g5 e5:6 | f5:4 a5 b5 d6:4 | b5:4 g#5 f5 e5:4";
const flyA2 = "e6:6 c6:6 | c6:4 a5 f#5:6 | e5:4 a5 c6:6 | b5:8 g#5:4";
const flyB = "g5:4 c6 e6:6 | eb6:4 c6 ab5:6 | e6:4 g6 e6 c6:4 | eb6:4 ab6:8 | d6:4 c6 ab5:6 | g5:4 e5 g5:6 | f#5:4 a5 d6:6 | b5:4 g#5:8";
const flyC = ".:12 | .:6 e6:6 | .:12 | .:6 c6:6 | .:12 | .:6 b5:6 | .:12 | f6:4 d6 b5 g#5:4";
const flyChords = { a: "Am | Fmaj7 | Dm6 | E7b9", a2: "Am | F#m7b5 | Fmaj7 | E", b: "C | Ab | C | Ab | Fm6 | C | D7 | E7", c: "Am | Am | Fmaj7 | Fmaj7 | Dm6 | Dm6 | E7 | E7b9" };
const bosqueA: Song = {
  bpm: 76, meter: 12, gain: 0.55, order: ["a", "a2", "b", "a", "a2", "c"], echoFeedback: 0.46, hall: 1.8, drumVolume: 0.18, drumsAt: { r: 1, h: 2 },
  voices: {
    lead: crystal, arp: { wave: "triangle", volume: 0.12, env: "bell", octave: 4, pan: -0.35, echo: 0.35, hall: 0.4, pattern: "1 5 8 10 8 5" },
    answer: { wave: "sine", volume: 0.07, env: "soft", octave: 5, at: 1, pan: 0.4, vibrato: 14, hall: 0.8, pattern: ".:6 5:6" }, dust: { ...crystal, volume: 0.05, octave: 6, unit: 1, at: 2, pan: 0.5, pattern: ".:3 8 .:2 5 .:3 10 ." },
    bass: { ...heart, pattern: "1:10 ." }, ...glassPads(0.05, 12),
  },
  drums: { r: "....-.....-.", h: "..-.....-..." },
  sections: { a: { chords: flyChords.a, lead: flyA }, a2: { chords: flyChords.a2, lead: flyA2 }, b: { chords: flyChords.b, lead: flyB }, c: { chords: flyChords.c, lead: flyC } },
};

export const fireflies = levelled(bosqueA, 1.0, 0.85);

const cieloA = toSky(bosqueA, 104, ["a", "a2", "b", "c", "a2", "b"], "1 1 5 1 1 8", "1 5 8 5 10 5 8 5 1 5 8 5");
export const firefliesUp = levelled(cieloA, 1.1, 0.98);
