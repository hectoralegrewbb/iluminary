import { bass, glow, musicBox, sparkle } from "@/audio/classicVoices";
import type { Song, VoiceSpec } from "@/audio/chipSong";
import { glassPads, heart, levelled } from "@/audio/instruments";

/**
 * La música de las memorias. Las tres guardan la misma vuelta de tres notas que suben, una, dos, tres:
 * es la nena contando. En Apagón asoma al final; en Solo ida pasa como un tren; en La valija es el tema.
 */

const strings = (degree: number, pan: number, steps: number): VoiceSpec => ({ wave: "sawtooth", volume: 0.03, env: "pad", octave: 3, pan, gate: 1, filter: 1100, wide: 11, hall: 0.5, pattern: `${degree}:${steps}` });

/** La última ventana: un corazón, un reloj y una sirena que no se decide. */
export const apagon: Song = levelled({
  bpm: 72, gain: 0.6, order: ["a", "b", "a", "c"], echoFeedback: 0.45, hall: 1.4, drumVolume: 0.2,
  voices: {
    lead: { wave: "triangle", volume: 0.26, env: "soft", vibrato: 9, echo: 0.4, hall: 0.4 },
    far: { wave: "sine", volume: 0.035, env: "pad", glide: 0.9, hall: 0.8, pan: 0.4, pattern: "8:8 >12:8" },
    clock: { wave: "p12", volume: 0.022, env: "short", octave: 6, unit: 2, pan: -0.4, echo: 0.3, pattern: "1 . 5 . 1 . 5 ." },
    bass: { ...heart, pattern: "1:3 1:9 5:4" }, strA: strings(1, -0.4, 16), strB: strings(3, 0.1, 16), strC: strings(5, 0.45, 16),
  },
  drums: { k: "x..-........-...", h: "....-.......-..." },
  sections: {
    a: { chords: "Am | F | Dm | E7", lead: ".:8 a4:4 c5:4 | c5:6 b4 a4:8 | .:4 f4:4 a4:4 d5:4 | b4:6 g#4 e4:8" },
    b: { chords: "F | C | Dm | E7 | F | C | E7 | Am", lead: "a4:4 c5:4 f5:6 e5 | e5:4 c5:4 g4:8 | f4:4 a4:4 d5:6 c5 | b4:12 .:4 | a4:4 c5:4 f5:4 g5:4 | g5:6 e5 c5:8 | b4:4 d5:4 g#4:8 | a4:14 ." },
    c: { chords: "F | C | Dm | E7", lead: "c5:4 d5:4 e5:8 | .:16 | c5:4 d5:4 e5:8 | .:16", drums: { k: "x..............." } },
  },
}, 1, 1);

/** Vecinos: la vuelta de Apagón con las luces prendidas. Suena cuando la portera vuelve a prender el edificio. */
export const vecinos: Song = levelled({
  bpm: 84, gain: 0.62, order: ["a", "b", "a", "b2"], echoFeedback: 0.36, hall: 1.1, drumVolume: 0.16,
  voices: {
    lead: { wave: "triangle", volume: 0.25, env: "soft", vibrato: 8, echo: 0.3, hall: 0.35 },
    bell: { ...musicBox, volume: 0.09, octave: 5, pan: 0.35, hall: 0.4, pattern: ".:6 5:2 .:6 3:2" },
    left: { wave: "p25", volume: 0.045, env: "pluck", octave: 4, pan: -0.3, filter: 2200, unit: 2, pattern: "1 5 8 5 3 5 8 5" },
    bass: { ...bass, env: "pluck", volume: 0.24, pattern: "1:6 1:2 5:8" }, strA: strings(1, -0.4, 16), strB: strings(3, 0.1, 16), strC: strings(5, 0.45, 16),
  },
  drums: { k: "x.......x.......", r: "....x.......x...", h: "..-...-...-...-." },
  sections: {
    a: { chords: "C | G | Am | F", lead: "c5:4 d5:4 e5:8 | d5:6 b4 g4:8 | c5:4 d5:4 e5:4 a5:4 | g5:6 f5 c5:8" },
    b: { chords: "F | G | Em | Am | F | G | C | C", lead: "a5:6 g5 f5:4 c5:4 | b4:4 d5:4 g5:8 | g5:6 f#5 e5:4 b4:4 | c5:12 .:4 | a4:4 c5:4 f5:6 e5 | d5:4 e5:4 d5:4 b4:4 | c5:14 . | .:16" },
    b2: { from: "b", lead: "a5:6 g5 f5:4 c5:4 | b4:4 d5:4 g5:8 | b5:6 a5 g5:4 e5:4 | a5:12 .:4 | f5:4 a5:4 c6:6 a5 | g5:4 f5:4 e5:4 d5:4 | c5:14 . | .:16" },
  },
}, 1, 1);

/** Solo ida: un vals sobre rieles. */
export const soloIda: Song = levelled({
  bpm: 126, meter: 12, gain: 1.05, order: ["a", "b", "a", "b2"], echoFeedback: 0.35, hall: 1, drumVolume: 0.24,
  voices: {
    lead: { wave: "p25", volume: 0.13, env: "soft", vibrato: 10, wide: 8, echo: 0.3, hall: 0.25, filter: 3600 },
    under: { ...glow, at: 0, volume: 0.045, pattern: ".:4 5:4 3:4" },
    oomA: { wave: "p50", volume: 0.05, env: "pluck", octave: 4, pan: -0.3, filter: 1900, pattern: ".:4 3 . 3 ." }, oomB: { wave: "p50", volume: 0.05, env: "pluck", octave: 4, pan: 0.3, filter: 1900, pattern: ".:4 5 . 5 ." },
    bass: { ...bass, env: "pluck", volume: 0.27, pattern: "1:4 .:8" },
  },
  drums: { k: "x...........", r: "....x...x...", h: "-.-.-.-.-.-." },
  sections: {
    a: { chords: "Dm | Gm | C7 | F | Bb | Gm | A7 | Dm", lead: "d5:4 f5:4 a5:4 | g5:8 d5:4 | e5:4 g5:4 bb5:4 | a5:10 . | f5:4 bb5:4 a5:4 | g5:8 f5:4 | e5:4 c#5:4 e5:4 | d5:10 ." },
    b: { chords: "Bb | C | Am | Dm | Gm | A7 | Dm | A7", lead: "d5:4 e5:4 f5:4 | e5:8 c5:4 | c5:4 d5:4 e5:4 | d5:8 a4:4 | g4:4 a4:4 bb4:4 | a4:4 c#5:4 e5:4 | f5:4 e5:4 d5:4 | c#5:8 .:4" },
    b2: { from: "b", lead: "d5:4 e5:4 f5:4 | g5:8 e5:4 | c5:4 d5:4 e5:4 | f5:8 d5:4 | bb4:4 c5:4 d5:4 | c#5:4 e5:4 g5:4 | f5:8 e5:4 | a4:8 .:4" },
  },
}, 1, 1);

/** La valija: una canción de cuna que alguien tararea para no apurarse. */
export const valija: Song = levelled({
  bpm: 76, meter: 12, gain: 0.67, order: ["a", "a2", "b", "a"], echoFeedback: 0.42, hall: 1.5,
  voices: {
    lead: { ...musicBox, volume: 0.27, hall: 0.4 }, hum: { wave: "sine", volume: 0.07, env: "soft", octave: 4, vibrato: 14, hall: 0.5, pan: -0.2, pattern: "3:6 5:6" },
    arp: { wave: "triangle", volume: 0.1, env: "pluck", octave: 3, pan: 0.25, echo: 0.2, pattern: "1 5 8 10 8 5" }, glint: { ...sparkle, at: 0, volume: 0.02, pattern: ".:8 8 5" },
    bass: { ...heart, volume: 0.2, pattern: "1:10 ." }, ...glassPads(0.025, 12),
  },
  sections: {
    a: { chords: "F | Dm | Bb | C7", lead: "f5 g5 a5 c6:6 | a5:4 f5 d5:6 | d5 f5 g5 bb5:6 | g5:4 e5 c5:6" },
    a2: { chords: "F | Dm | Bb | C7", lead: "f5 g5 a5 f6:6 | d6:4 c6 a5:6 | bb5 a5 g5 d5:6 | e5:4 g5 c5:6" },
    b: { chords: "Gm | C | Am | Dm | Bb | Bbm | F | C7", lead: "bb5:4 a5 g5:6 | g5:4 f5 e5:6 | c5 e5 a5 g5:6 | f5:10 . | d5 f5 bb5 a5:4 g5 | f5:4 db5 bb4:6 | a4:4 c5 f5:6 | e5:4 g5 c5:6" },
  },
}, 1, 1);


/** Nada: en la memoria del pianista la música la pone quien juega. */
export const silencio: Song = { bpm: 60, gain: 0.01, order: ["a"], voices: { lead: { wave: "sine", volume: 0.001, env: "soft" } }, sections: { a: { chords: "C", lead: ".:16" } } };

/** Bombeo: una bomba de mano, un caño largo y las tres notas que gotean. */
export const bombeo: Song = levelled({
  bpm: 92, gain: 0.72, order: ["a", "a2", "b", "a"], echoFeedback: 0.5, hall: 1.6, drumVolume: 0.2,
  voices: {
    lead: { wave: "triangle", volume: 0.22, env: "pluck", echo: 0.55, hall: 0.5 }, drip: { ...sparkle, pattern: ".:6 5 . .:2 8 ." },
    low: { wave: "p25", volume: 0.05, env: "soft", octave: 3, filter: 900, wide: 9, pattern: "1:6 .:2 1:6 .:2" }, bass: { ...bass, env: "pluck", volume: 0.27, pattern: "1:3 .:3 5:2 1:3 .:3 3:2" },
    strA: strings(1, -0.4, 16), strB: strings(3, 0.2, 16),
  },
  drums: { k: "x.....x.x.....x.", r: "....x.......x...", h: "..-...-...-...-." },
  sections: {
    a: { chords: "Gm | Gm | Eb | D7", lead: "g4:2 a4:2 bb4:4 .:8 | d5:3 c5:3 bb4:2 a4:4 g4:4 | eb5:4 d5:4 bb4:8 | a4:4 c5:4 f#4:8" },
    a2: { chords: "Gm | Bb | Cm | D7", lead: "g4:2 a4:2 bb4:4 .:8 | f5:3 d5:3 bb4:2 d5:8 | eb5:4 c5:4 g4:4 c5:4 | d5:6 c5 a4:8" },
    b: { chords: "Eb | F | Gm | Gm | Cm | D7 | Gm | D7", lead: "g5:6 f5 eb5:8 | a5:4 f5:4 c5:8 | bb4:2 c5:2 d5:4 g5:8 | f5:4 d5:4 bb4:8 | eb5:4 g5:4 c5:8 | f#5:4 a5:4 d5:8 | g5:12 .:4 | .:16" },
  },
}, 1, 1);

/** Rutina: tan prolija que da un poco de miedo. */
export const rutina: Song = levelled({
  bpm: 116, gain: 0.62, order: ["a", "a", "b", "a"], echoFeedback: 0.3, hall: 0.9,
  voices: {
    lead: { ...musicBox, volume: 0.22, hall: 0.3 }, tick: { wave: "p12", volume: 0.02, env: "short", octave: 6, unit: 2, pattern: "1 . 5 . 1 . 5 ." },
    left: { wave: "p50", volume: 0.045, env: "pluck", octave: 4, filter: 2000, pan: -0.25, pattern: ".:4 3:2 .:2 .:4 5:2 .:2" }, bass: { ...bass, env: "pluck", volume: 0.2, pattern: "1:4 .:4 5:4 .:4" },
    ...glassPads(0.02, 16),
  },
  sections: {
    a: { chords: "C | F | G | C", lead: "e5:2 g5:2 c6:4 g5:4 e5:4 | f5:2 a5:2 c6:4 a5:4 f5:4 | g5:2 b5:2 d6:4 b5:4 g5:4 | c6:8 .:8" },
    b: { chords: "Am | Em | F | G", lead: "c6:4 b5:4 a5:8 | b5:4 a5:4 g5:8 | a5:4 g5:4 f5:8 | g5:4 a5:4 b5:8" },
  },
}, 1, 1);

/** Piedra libre: la vuelta de la nena, dicha despacio y desde lejos. */
export const piedraLibre: Song = levelled({
  bpm: 66, gain: 0.66, order: ["a", "b", "a2", "b"], echoFeedback: 0.55, hall: 2,
  voices: {
    lead: { wave: "triangle", volume: 0.24, env: "soft", vibrato: 11, echo: 0.45, hall: 0.6 }, bell: { ...musicBox, volume: 0.08, octave: 5, pan: 0.4, hall: 0.6, pattern: ".:8 5:2 8:2 10:4" },
    bass: { ...heart, volume: 0.19, pattern: "1:12 5:4" }, strA: strings(1, -0.4, 16), strB: strings(3, 0.1, 16), strC: strings(5, 0.45, 16),
  },
  sections: {
    a: { chords: "F | Dm | Bb | C", lead: "f4:2 g4:2 a4:4 c5:8 | .:4 a4:4 f4:8 | d4:2 f4:2 g4:4 bb4:8 | g4:6 e4 c4:8" },
    a2: { chords: "F | Am | Bb | Bbm", lead: "f4:2 g4:2 a4:4 f5:8 | e5:6 c5 a4:8 | bb4:4 a4:4 g4:4 d5:4 | db5:8 bb4:8" },
    b: { chords: "Dm | Am | Bb | F | Gm | C | F | F", lead: "a4:4 d5:4 f5:8 | e5:6 d5 c5:8 | d5:4 c5:4 bb4:8 | a4:12 .:4 | bb4:4 d5:4 g5:8 | e5:4 g5:4 c5:8 | f5:14 . | .:16" },
  },
}, 1, 1);
