import type { Song, VoiceSpec } from "@/audio/chipSong";
import { THEMES } from "@/audio/themes";

/** Candidatas para la nave, el escape, la caida y el bosque. Solo las usa la pagina de prueba. */

const kick4 = "x...x...x...x...";
const claps = "....x.......x...";
const off8 = "..x...x...x...x.";

// ---------- instrumentos ----------
const synthPad = (degree: number, pan: number, volume: number, more: Partial<VoiceSpec> = {}): VoiceSpec => ({ wave: "sawtooth", volume, env: "pad", octave: 3, pan, gate: 1, filter: 1100, wide: 13, duck: 0.75, pattern: `${degree}:16`, ...more });
const synthPads = (volume: number, more: Partial<VoiceSpec> = {}) => ({ padA: synthPad(1, -0.35, volume, more), padB: synthPad(3, 0.05, volume, more), padC: synthPad(5, 0.35, volume, more) });
const glassPad = (degree: number, pan: number, volume: number, steps: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", octave: 4, pan, gate: 1, wide: 9, vibrato: 9, hall: 0.8, pattern: `${degree}:${steps}` });
const glassPads = (volume: number, steps: number) => ({ padA: glassPad(1, -0.5, volume, steps), padB: glassPad(3, 0.1, volume, steps), padC: glassPad(5, 0.5, volume, steps) });
/** Campana de cristal: la voz del bosque. */
const crystal: VoiceSpec = { wave: "sine", volume: 0.27, env: "bell", shape: { decay: 0.7, sustain: 0.05, release: 0.5 }, fm: { ratio: 3.5, depth: 1.5, decay: 0.16 }, echo: 0.4, hall: 0.85 };
const chipLead: VoiceSpec = { wave: "p25", volume: 0.15, env: "soft", vibrato: 8, echo: 0.35 };
const acid: VoiceSpec = { wave: "sawtooth", volume: 0.2, env: "pluck", shape: { decay: 0.16, sustain: 0.35 }, octave: 2, unit: 1, sub: 0.7, gate: 0.8 };
const heart: VoiceSpec = { wave: "triangle", volume: 0.26, env: "soft", octave: 2, pattern: "1:14 ." };

// ---------- NAVE A: Orbita ----------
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

// ---------- NAVE B: Circuito ----------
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

// ---------- NAVE C: Cielo frio ----------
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

/** Las capsulas: la misma melodia, casi quieta, con el latido de los que duermen. */
const asleep = (bpm: number, order: string[], sections: Song["sections"]): Song => ({
  bpm, gain: 0.55, order, echoFeedback: 0.5, hall: 1.7, drumVolume: 0.26, drumsAt: { k: 0, z: 2 },
  voices: {
    lead: { ...crystal, volume: 0.25, fm: { ratio: 2, depth: 1.1, decay: 0.2 } },
    hum: { wave: "p50", volume: 0.03, env: "pad", octave: 3, filter: 700, wide: 8, hall: 0.6, pattern: "5:8 3:8" },
    drip: { wave: "p12", volume: 0.03, env: "short", octave: 6, unit: 1, at: 1, pan: 0.5, echo: 0.7, pattern: ".:5 8 .:6 5 .:3" },
    bass: heart, ...glassPads(0.05, 16),
  },
  drums: { k: "x..-............", z: "........-......." },
  sections,
});
const vatsA = asleep(66, ["a", "b", "a2", "d"], { a: { chords: orbitChords.a, lead: orbitA }, a2: { chords: orbitChords.a, lead: orbitA2 }, b: { chords: orbitChords.b, lead: orbitB }, d: { chords: orbitChords.d, lead: orbitD } });
const vatsB = asleep(72, ["a", "b", "c", "a2"], { a: { chords: "Dm | Dm | Bb | C", lead: "f5:4 d5:4 f5:4 a5:4 | g5:4 f5:4 d5:8 | d5:4 bb4:4 d5:4 f5:4 | e5:4 g5:4 c5:8" }, a2: { chords: "Dm | Gm | Bb | A7", lead: "f6:4 d6:4 a5:8 | bb5:4 g5:4 d5:8 | d6:4 bb5:4 f5:8 | e5:8 c#5:8" }, b: { chords: circChords.b, lead: circB }, c: { chords: circChords.c, lead: circC } });
const vatsC = asleep(68, ["a", "a2", "b", "c"], { a: { chords: coldChords.a, lead: coldA }, a2: { chords: coldChords.a, lead: coldA2 }, b: { chords: coldChords.b, lead: coldB }, c: { chords: coldChords.c, lead: coldC } });

// ---------- ESCAPE ----------
const siren: VoiceSpec = { wave: "p50", volume: 0.05, env: "hold", octave: 5, filter: 1700, pan: 0.3, echo: 0.2, glide: 0.05 };
const old = THEMES.escape.sections;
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
    a: { chords: "Fm | Fm | Db | Eb", lead: old.a.lead as string }, a2: { chords: "Fm | Fm | Db | Eb", lead: old.a2.lead as string }, b: { chords: "Bbm | Fm | Db | C7 | Bbm | Fm | C7 | C7", lead: old.b.lead as string },
    // sube de a medio tono, con el piso que se va
    c: { chords: "Fm | Gb | Fm | Gb | Ab | A | Bb | C7", open: "0.55>1", lead: "c6 c6 . c6 . c6 ab5 c6 | db6 db6 . db6 . db6 bb5 db6 | c6 c6 . c6 . c6 f6 c6 | db6 db6 . gb6 . db6 bb5 gb5 | eb6 eb6 . eb6 . c6 eb6 ab6 | e6 e6 . e6 . c#6 e6 a6 | f6 f6 . f6 . d6 f6 bb6 | g6:4 e6:4 g6:4 bb6:4", drums: { k: "x...x...x...x...", s: "................................................................................................x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx", h: "x.x.x.x.x.x.x.x." } },
  },
};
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

// ---------- LA CAIDA: 7 compases de 2,9 s. La nave se parte en el cuarto tiempo y b10s se clava en el compas 4 ----------
const fallBpm = 82.76;
const ruinDrums = { b: "x.......x...X...x.......x.....x.x.....x.x...x...X...............................................................", m: "............x.........x.......x...x.......x.....x.........-.............-.......................................", z: "............xx.x.xx..............x.x..........xxxx..x...-......................................................." };
const bassFall: VoiceSpec = { wave: "sawtooth", volume: 0.12, env: "pad", shape: { attack: 0.08 }, octave: 2, sub: 1, wide: 10, filter: 420, gate: 1, pattern: "1:16" };
const caidaA: Song = {
  bpm: fallBpm, gain: 0.6, once: true, order: ["a"], echoFeedback: 0.45, hall: 1.9, drumVolume: 0.42,
  voices: {
    lead: { wave: "p25", volume: 0.15, env: "soft", vibrato: 14, echo: 0.35, hall: 0.6 }, choir: { wave: "sawtooth", volume: 0.045, env: "pad", octave: 4, wide: 15, filter: 1500, hall: 0.8, vibrato: 10, pattern: "5:16" }, choirLow: { wave: "sawtooth", volume: 0.045, env: "pad", octave: 4, wide: 12, filter: 1200, hall: 0.8, pan: -0.3, pattern: "3:16" },
    bass: bassFall, bells: { ...crystal, volume: 0.16 },
  },
  sections: { a: { chords: "Am | F | E7 | Am | Fmaj7 | C | Am", lead: "e5:4 a5:4 c6:4 >b5:4 | a5:6 g5 f5:4 c5:4 | d5:6 b4 g#4:8 | a4:12 .:4 | .:8 c5:4 e5:4 | g5:8 e5:8 | >a5:16", choir: "5:16 | 5:16 | 7:16 | 5:16 | 5:16 | 5:16 | 5:16", bass: "1:16 | 1:16 | 1:16 | 1:16 | 1:16 | 1:16 | 1:16", bells: ".:16 | .:16 | .:16 | .:16 | .:4 a5:4 e6:8 | .:4 g5:4 c6:4 e6:4 | b5 c6 e6 a6 b6:8", drums: ruinDrums } },
};
const caidaB: Song = {
  bpm: fallBpm, gain: 0.66, once: true, order: ["a"], echoFeedback: 0.5, hall: 1.9, drumVolume: 0.4,
  voices: {
    // la cajita de musica del titulo, que se va quedando sin notas
    lead: { ...crystal, volume: 0.3, fm: { ratio: 2, depth: 0.9, decay: 0.22 }, vibrato: 26 }, ghost: { wave: "p12", volume: 0.035, env: "short", echo: 0.7, pan: 0.4, dirt: 0.5 },
    bass: { ...bassFall, volume: 0.1 }, ...glassPads(0.055, 16),
  },
  sections: { a: { chords: "Dm | Bdim | G | Am | F | G | Dm", lead: "a5:6 d6 f6:4 e6? . | d6:4 . b5:4 f5? . . | b5:4 g5:4 . d5? .:4 | e5:16 | .:4 a5:4 c6:8 | b5:6 d6 g5:8 | a5:4 d6:12", ghost: ".:12 f6:1 e6:1 f6:1 .:1 | b5:1 b5:1 .:6 d6:1 d6:1 d6:1 .:5 | .:4 g6:1 g6:1 .:4 g6:1 .:5 | .:16 | .:16 | .:16 | .:16", drums: ruinDrums } },
};
const caidaC: Song = {
  bpm: fallBpm, gain: 0.56, once: true, order: ["a"], echoFeedback: 0.4, hall: 2.1, drumVolume: 0.46,
  voices: {
    // una sirena que se cae de tono y un canto sin palabras
    lead: { wave: "sine", volume: 0.2, env: "soft", vibrato: 22, glide: 0.13, echo: 0.3, hall: 0.8, wide: 5 }, siren: { wave: "sawtooth", volume: 0.045, env: "hold", dirt: 0.6, glide: 0.5, filter: 1400, pan: 0.3, echo: 0.3, hall: 0.4 },
    bass: { ...bassFall, volume: 0.14, dirt: 0.4 }, chipBell: { wave: "p12", volume: 0.05, env: "bell", echo: 0.6, pan: -0.3 }, ...glassPads(0.05, 16),
  },
  sections: { a: { chords: "Am | Am/G | F | E | Am | Dm6 | Am", lead: "a4:4 >e5:4 >c6:8 | >b5:6 >a5 >e5:8 | >c6:6 >a5 >f5:8 | >g#4:16 | .:4 >e5:4 >a5:8 | >f5:6 >b5 >a5:8 | >e5:16", siren: "e6:4 >c6:4 e6:4 >a4:4 | c6:4 >e5:4 a5:4 >c5:4 | f5:8 >f4:8 | .:16 | .:16 | .:16 | .:16", chipBell: ".:16 | .:16 | .:16 | .:16 | .:8 e6:4 c6:4 | .:4 a5:4 d6:8 | e6 a6 b6 e6:10", drums: ruinDrums } },
};

// ---------- BOSQUE A: Luciernagas (6/8) ----------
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

// ---------- BOSQUE B: Raices que cantan (3/4, lidio y cambios de luz) ----------
const rootA = "e5:6 g5 b5:4 | a5:6 f#5 d5:4 | e5:4 b5:4 g5:4 | f#5:12 | eb5:6 g5 c6:4 | bb5:6 f5 d5:4 | eb5:4 c6:4 g5:4 | f5:4 c5:4 d5:4";
const rootA2 = "b5:6 e6 g6:4 | f#6:6 d6 a5:4 | b5:4 g6:4 e6:4 | d6:12 | c6:6 eb6 g6:4 | f6:6 d6 bb5:4 | c6:4 g5:4 eb6:4 | d6:4 c6:4 g5:4";
const rootB = "b5:6 g5 e5:4 | g5:4 b5:4 e6:4 | c6:6 a5 e5:4 | d#5:4 f#5:4 b5:4 | g6:6 e6 b5:4 | d6:4 b5:4 g5:4 | a5:4 c6:4 e6:4 | d#6:4 c6:4 a5:4";
const rootChords = { a: "Cmaj7 | D/C | Cmaj7 | D/C | Abmaj7 | Bb/Ab | Abmaj7 | G7sus4", b: "Em | Cmaj7 | Am7 | B7 | Em | G | F#m7b5 | B7b9" };
const bosqueB: Song = {
  bpm: 92, meter: 12, gain: 0.55, order: ["a", "b", "a2", "b"], echoFeedback: 0.44, hall: 1.7, drumVolume: 0.16, drumsAt: { r: 1, h: 2 },
  voices: {
    lead: { wave: "sine", volume: 0.24, env: "soft", shape: { attack: 0.05, sustain: 0.6 }, vibrato: 12, echo: 0.35, hall: 0.8 },
    harp: { wave: "triangle", volume: 0.13, env: "bell", octave: 4, unit: 1, pan: -0.3, echo: 0.3, hall: 0.4, pattern: "1 3 5 7 8 10 12 10 8 7 5 3" },
    twin: { ...crystal, volume: 0.09, octave: 6, at: 1, pan: 0.4, pattern: ".:4 5 .:2 3 ." }, dust: { ...crystal, volume: 0.04, octave: 6, unit: 1, at: 2, pan: -0.5, pattern: ". 7 .:3 5 .:4 8 ." },
    bass: { ...heart, pattern: "1:8 5:4" }, ...glassPads(0.045, 12),
  },
  drums: { r: "....-...-...", h: "..-...-...-." },
  sections: { a: { chords: rootChords.a, lead: rootA }, a2: { chords: rootChords.a, lead: rootA2 }, b: { chords: rootChords.b, lead: rootB } },
};

// ---------- BOSQUE C: El que no duerme (menores que no se conocen) ----------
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

/** Destapar el cielo: la misma melodia del bosque, que ahora camina hacia algo. */
const toSky = (from: Song, bpm: number, order: string[], bassLine: string, run: string): Song => {
  const steps = from.meter ?? 16;
  const wide = steps === 12;
  return {
    bpm, meter: steps, gain: 0.52, order, echoFeedback: 0.4, hall: 1.3, drumVolume: 0.32, drumsAt: { k: 0, t: 0, r: 0, h: 1, o: 2 },
    voices: {
      lead: { ...from.voices.lead, volume: (from.voices.lead.volume ?? 0.2) * 0.85 }, brave: { wave: "p25", volume: 0.055, env: "soft", octave: 4, vibrato: 8, echo: 0.3, pan: 0.2, pattern: wide ? "5:6 8:6" : "5:8 8:8" },
      run: { wave: "triangle", volume: 0.13, env: "pluck", octave: 4, unit: 1, pan: -0.3, echo: 0.25, hall: 0.25, pattern: run }, glass: { ...crystal, volume: 0.07, octave: 6, at: 1, pan: 0.45, pattern: wide ? ".:4 8 .:4 5" : ".:6 8 .:6 5" },
      bass: { wave: "triangle", volume: 0.27, env: "hold", octave: 2, sub: 0.3, duck: 0.3, pattern: bassLine }, strA: { wave: "sawtooth", volume: 0.03, env: "pad", octave: 3, wide: 12, filter: 1500, hall: 0.4, pan: -0.4, pattern: `1:${steps}` }, strB: { wave: "sawtooth", volume: 0.03, env: "pad", octave: 4, wide: 12, filter: 1700, hall: 0.4, pan: 0.4, pattern: `5:${steps}` }, strC: { wave: "sawtooth", volume: 0.028, env: "pad", octave: 4, wide: 12, filter: 1500, hall: 0.4, pattern: `3:${steps}` },
    },
    drums: wide ? { k: "x.....x.....", t: "....-...x.xx", r: "..x..x..x..x", h: "x.x.x.x.x.x.", o: "..........x." } : { k: "x.....x.x.......", t: "...-......x...xx", r: "..x...x...x...x.", h: "x.x.x.x.x.x.x.x.", o: "..............x." },
    sections: Object.fromEntries(Object.entries(from.sections).map(([id, s]) => [id, { ...s, ...(id === order[0] ? { open: "0.5>1" } : {}) }])),
  };
};
const cieloA = toSky(bosqueA, 104, ["a", "a2", "b", "c", "a2", "b"], "1 1 5 1 1 8", "1 5 8 5 10 5 8 5 1 5 8 5");
const cieloB = toSky(bosqueB, 126, ["a", "b", "a2", "b", "a"], "1 1 5 1 8 5", "1 5 8 5 3 5 8 5 10 8 5 3");
const cieloC = toSky(bosqueC, 100, ["a", "a2", "b", "a2", "b"], "1 1 1 5 1 1 8 5", "1 5 8 5 1 5 8 5 3 5 8 5 10 8 5 3");

/** Volumen de cada tema y de su melodia, medidos para que suenen parejos con el resto del juego. */
const LEVELS: Record<string, [lead: number, gain: number]> = { naveA0: [1.02, 1.24], naveA1: [1.2, 1.06], naveB0: [1.5, 1.16], naveB1: [1.07, 0.86], naveC0: [1.91, 1.32], naveC1: [1.32, 0.88], escapeA0: [1.51, 0.93], escapeB0: [1.93, 0.77], escapeC0: [1.55, 1.11], caidaA0: [1.74, 1.02], caidaB0: [0.88, 0.9], caidaC0: [1.02, 0.87], bosqueA0: [1.0, 0.85], bosqueA1: [1.1, 0.98], bosqueB0: [1.0, 0.81], bosqueB1: [1.06, 0.91], bosqueC0: [1.0, 0.85], bosqueC1: [1.06, 1.04] };

export type Slot = "nave" | "escape" | "caida" | "bosque";
export type Take = { label: string; song: Song };
export type Option = { id: string; name: string; note: string; takes: Take[] };
export const OPTIONS: Record<Slot, Option[]> = {
  nave: [
    { id: "A", name: "Órbita", note: "Synthwave. Es la melodía que ya suena hoy, ahora con bajo de sintetizador, bombo en negras y acordes que respiran con el golpe.", takes: [{ label: "Ciudad aérea", song: naveA }, { label: "Cápsulas", song: vatsA }] },
    { id: "B", name: "Circuito", note: "Techno con bajo ácido. Hipnótica y fría, con una melodía chiptune que pregunta y contesta. La más máquina de las tres.", takes: [{ label: "Ciudad aérea", song: naveB }, { label: "Cápsulas", song: vatsB }] },
    { id: "C", name: "Cielo frío", note: "Electrónica con ritmo quebrado y campanas de cristal. Más emotiva: la ciudad es linda, pero no hay nadie.", takes: [{ label: "Ciudad aérea", song: naveC }, { label: "Cápsulas", song: vatsC }] },
  ],
  escape: [
    { id: "A", name: "Alarma", note: "Drum and bass sobre la melodía del escape de hoy. Suena la alarma de la nave y hay un tramo que sube de a medio tono.", takes: [{ label: "Escape", song: escapeA }] },
    { id: "B", name: "Estampida", note: "Techno duro. Semicorcheas sin aire, sirenas que se deslizan y un corte antes de volver a caer.", takes: [{ label: "Escape", song: escapeB }] },
    { id: "C", name: "Sin piso", note: "Chiptune al galope, la más rápida. Clásica de consola, con el piso rompiéndose atrás.", takes: [{ label: "Escape", song: escapeC }] },
  ],
  caida: [
    { id: "A", name: "Réquiem", note: "Un lamento chiptune con coro sintético. Los estruendos entran cuando la nave se parte. Termina con la primera campana del bosque.", takes: [{ label: "La caída", song: caidaA }] },
    { id: "B", name: "Cajita rota", note: "La melodía del título en una cajita de música que se desafina y pierde notas en el derrumbe.", takes: [{ label: "La caída", song: caidaB }] },
    { id: "C", name: "Señal perdida", note: "Una sirena saturada que se cae de tono y, encima, un canto sin palabras. La más oscura.", takes: [{ label: "La caída", song: caidaC }] },
  ],
  bosque: [
    { id: "A", name: "Luciérnagas", note: "Celesta en seis por ocho. Mágica, de cuento, con acordes que cambian de color cuando no lo esperás.", takes: [{ label: "Bosque adentro", song: bosqueA }, { label: "Destapar el cielo", song: cieloA }] },
    { id: "B", name: "Raíces que cantan", note: "Vals flotante con arpa y una voz de aire. Pasa de una luz a otra: la más luminosa, con asombro.", takes: [{ label: "Bosque adentro", song: bosqueB }, { label: "Destapar el cielo", song: cieloB }] },
    { id: "C", name: "El que no duerme", note: "Un canto que se desliza entre acordes que no van juntos. La más misteriosa: algo te mira desde los árboles.", takes: [{ label: "Bosque adentro", song: bosqueC }, { label: "Destapar el cielo", song: cieloC }] },
  ],
};
/** Lo que suena hoy, para comparar. */
export const TODAY: Record<Slot, Take[]> = {
  nave: [{ label: "Ciudad aérea", song: THEMES.ciudad }, { label: "Cápsulas", song: THEMES.capsulas }],
  escape: [{ label: "Escape", song: THEMES.escape }],
  caida: [{ label: "La caída (hoy suena el tema del título)", song: THEMES.titulo }],
  bosque: [{ label: "Los dos capítulos", song: THEMES.bosque }],
};

for (const [slot, list] of Object.entries(OPTIONS)) {
  for (const option of list) option.takes.forEach((take, i) => {
    const [lead, gain] = LEVELS[`${slot}${option.id}${i}`] ?? [1, 1];
    take.song.mix = { ...take.song.mix, lead };
    take.song.gain = (take.song.gain ?? 1) * gain;
  });
}
