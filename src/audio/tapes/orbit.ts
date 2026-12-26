import type { Song } from "@/audio/chipSong";
import { kick4, claps, off8, synthPads, crystal, chipLead, acid, asleep, levelled } from "@/audio/instruments";

/** Orbita: synthwave sobre la primera melodia de la ciudad. */

const orbitA = "c5:12 ab4:4 | f5:8 eb5:4 db5:4 | c5:12 ab4:4 | bb4:14 .";
const orbitA2 = "c6:12 ab5:4 | f6:8 eb6:4 db6:4 | c6:12 ab5:4 | bb5:14 .";
const orbitB = "f5:6 ab5 db6:8 | eb6:6 c6 bb5:8 | c6:4 ab5:4 f5:8 | g5:4 ab5:4 c6:8 | db6:6 c6 ab5:8 | bb5:4 g5:4 eb5:8 | c6:6 bb5 ab5:8 | g5:8 e5:8";
const orbitD = "f5:4 ab5:4 f5:8 | g5:4 bb5:4 eb6:8 | eb6:6 c6 g5:8 | ab5:12 .:4 | f5:4 ab5:4 db6:8 | eb6:6 db6 bb5:8 | c6:6 ab5 eb5:8 | e5:4 g5:4 c6:8";
const orbitChords = { a: "Fm | Db | Ab | Eb", b: "Db | Eb | Fm | Fm | Db | Eb | Ab | C7", d: "Db | Eb | Cm | Fm | Db | Eb | Ab | C" };
const naveA: Song = {
  bpm: 112, gain: 0.5, order: ["a", "a2", "b", "d", "a2", "b"], echoFeedback: 0.4, hall: 1.6, drumVolume: 0.36, drumsAt: { K: 0, p: 0, h: 0, o: 1, z: 2 },
  voices: {
    lead: { ...chipLead, volume: 0.17, wide: 6, hall: 0.25 },
    harm: { wave: "p50", volume: 0.05, env: "soft", octave: 4, at: 1, pan: 0.35, echo: 0.3, filter: 2600, pattern: "5:8 3:8" },
    arp: { wave: "p12", volume: 0.055, env: "pluck", octave: 4, unit: 1, pan: -0.3, echo: 0.35, duck: 0.4, sweep: { from: 5200, to: 900, time: 0.09, q: 2 }, pattern: "1 5 8 10 8 5 3 5 1 5 8 10 12 10 8 5" },
    bass: { ...acid, unit: 2, volume: 0.24, sweep: { from: 1100, to: 170, time: 0.1, q: 5 }, duck: 0.6, pattern: "1 1 1 8 1 1 1 8" },
    sparkle: { ...crystal, volume: 0.05, octave: 6, at: 2, pan: -0.4, pattern: ".:6 8 .:4 5 ." }, ...synthPads(0.034),
  },
  drums: { K: kick4, p: claps, h: off8, o: "..............x.", z: "x.xxx.xxx.xxx.xx" },
  sections: {
    a: { chords: orbitChords.a, lead: orbitA, open: "0.42>0.95", drums: { K: kick4, h: off8 } },
    a2: { chords: orbitChords.a, lead: orbitA2 },
    b: { chords: orbitChords.b, lead: orbitB },
    d: { chords: orbitChords.d, lead: orbitD, open: "0.5>1", bass: "1:14 .", drums: { h: "..-...-...-...-.", K: "................|................|................|................|................|................|x...x...x...x...|x.x.x.x.xxxxxxxx".replaceAll("|", "") } },
  },
};

export const orbit = levelled(naveA, 1.02, 1.24);

const vatsA = asleep(66, ["a", "b", "a2", "d"], { a: { chords: orbitChords.a, lead: orbitA }, a2: { chords: orbitChords.a, lead: orbitA2 }, b: { chords: orbitChords.b, lead: orbitB }, d: { chords: orbitChords.d, lead: orbitD } });
export const orbitAsleep = levelled(vatsA, 1.2, 1.06);
