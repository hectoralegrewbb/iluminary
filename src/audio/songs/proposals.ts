import type { Song, VoiceSpec } from "@/audio/chipSong";
import { bass, glow, musicBox, sparkle } from "@/audio/classicVoices";
import { crystal, glassPads, heart, synthPads } from "@/audio/instruments";

/**
 * Avenida, Edificios y Cima, elegidos por Hector (dic 2026). Qué nivel lleva cada uno: `LEVEL_SOUNDS`, en
 * campaign.ts. `ramal`, `pisos` y `tapa` suenan también en memorias.
 */

export type Proposal = { id: string; chapter: string; name: string; text: string; song: Song };

/** Bandoneón de juguete: dos lengüetas apenas desafinadas. */
const reed: VoiceSpec = { wave: "p25", volume: 0.12, env: "soft", shape: { attack: 0.03 }, vibrato: 7, wide: 10, filter: 3000, echo: 0.22, hall: 0.25 };
const pizz: VoiceSpec = { wave: "triangle", volume: 0.3, env: "pluck", shape: { decay: 0.14, sustain: 0.1 }, echo: 0.3, hall: 0.3 };
const keys = (degree: number, pan: number, line: string): VoiceSpec => ({ wave: "p50", volume: 0.042, env: "pluck", octave: 4, pan, filter: 1700, echo: 0.2, pattern: line.replaceAll("x", String(degree)) });

export const semaforo: Song = {
  bpm: 104, gain: 0.82, order: ["a", "a2", "b", "a2", "c"], echoFeedback: 0.32, hall: 0.8, drumVolume: 0.27, drumsAt: { k: 0, h: 0, r: 0, s: 1, o: 2 },
  voices: {
    lead: reed, under: { ...reed, volume: 0.05, octave: 4, at: 1, pan: 0.3, pattern: "3:6 5:6 3:4" },
    chopA: keys(3, -0.3, ".:3 x:1 . x:1 .:3 x:1 . x:1 ."), chopB: keys(5, 0.3, ".:3 x:1 . x:1 .:3 x:1 . x:1 ."),
    spark: { ...sparkle, pattern: ".:12 5 8" }, bass: { ...bass, volume: 0.29, env: "pluck", shape: { sustain: 0.45 }, pattern: "1:3 5:3 8 1:3 5:3 3" },
  },
  drums: { k: "x.....x...x.....", r: "...-..-....-..-.", h: "..-...-...-...-.", s: "............x...", o: "..............x." },
  sections: {
    a: { chords: "Am | Dm | E7 | Am", lead: "e5:3 d#5:1 e5 c5 a4:6 . | f5:3 e5:1 d5 a4 f4:6 . | e5:3 d5:1 b4 g#4 b4:4 d5:4 | c5:6 b4 a4:6 ." },
    a2: { chords: "Am | Dm | E7 | Am", lead: "a5:3 g#5:1 a5 e5 c5:6 . | a5:3 g5:1 f5 d5 a4:6 . | g#5:3 f5:1 e5 d5 b4:4 e5:4 | a5:8 .:8" },
    b: { chords: "F | G | C | E7 | F | Dm | E7 | Am", lead: "a4:4 c5:4 f5:6 e5 | d5:4 b4:4 g4:8 | e5:4 g5:4 c6:6 b5 | b5:4 g#5:4 e5:8 | c5:4 f5:4 a5:6 g5 | f5:4 d5:4 a4:8 | b4:4 d5:4 g#5:4 b5:4 | a5:12 .:4" },
    c: { chords: "Am | Dm | E7 | Am", lead: null, under: "e5:3 d#5:1 e5 .:10 | .:16 | b4:3 a#4:1 b4 .:10 | .:16" },
  },
};
export const ramal: Song = {
  bpm: 84, gain: 0.6, order: ["a", "a2", "b", "a"], swing: { unit: 1, amount: 0.16 }, echoFeedback: 0.45, hall: 1.4, drumVolume: 0.3, drumsAt: { k: 0, s: 0, h: 0, r: 1, o: 2 },
  voices: {
    lead: { wave: "triangle", volume: 0.27, env: "soft", vibrato: 9, echo: 0.45, hall: 0.4 }, glowy: { ...glow, volume: 0.05, pattern: "7:8 5:8" },
    keyA: keys(3, -0.35, "x:3 .:5 .:2 x:2 .:4"), keyB: keys(7, 0.35, "x:3 .:5 .:2 x:2 .:4"), keyC: keys(5, 0, "x:3 .:5 .:2 x:2 .:4"),
    spark: { ...sparkle, pattern: ".:6 8 .:6 5" }, bass: { ...bass, volume: 0.29, pattern: "1:6 1 .:2 5:4 8" }, ...synthPads(0.012, { duck: 0.4, filter: 800 }),
  },
  drums: { k: "x.......x.x.....", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", r: "..............--", o: "..............x." },
  sections: {
    a: { chords: "Cm7 | Fm7 | Bb7 | Ebmaj7", lead: "g5:6 eb5 .:4 d5 eb5 | c5:8 .:4 ab4:4 | f5:6 d5 .:4 c5 d5 | bb4:10 .:6" },
    a2: { chords: "Cm7 | Fm7 | Bb7 | Ebmaj7", lead: "g5:4 bb5:4 c6:6 bb5 | ab5:8 .:4 f5:4 | d5 f5 ab5:4 g5:4 f5:4 | g5:10 .:6" },
    b: { chords: "Abmaj7 | Gm7 | Fm7 | Bb7 | Abmaj7 | G7 | Cm9 | Cm9", lead: "c5:4 eb5:4 g5:6 f5 | f5:4 d5:4 bb4:8 | ab4:4 c5:4 eb5:4 f5:4 | d5:12 .:4 | c5:4 eb5:4 ab5:6 g5 | f5:4 d5:4 b4:8 | c5:4 d5 eb5 g5:8 | .:16" },
  },
};
export const pisos: Song = {
  bpm: 98, gain: 0.85, order: ["a", "a2", "b", "a", "c"], echoFeedback: 0.36, hall: 1, drumVolume: 0.24, drumsAt: { r: 0, k: 0, h: 1, o: 2 },
  voices: {
    lead: pizz, answer: { ...musicBox, volume: 0.1, at: 1, pan: 0.35, octave: 5, pattern: ".:12 5 3" }, tuba: { ...bass, env: "pluck", volume: 0.3, shape: { sustain: 0.25 }, pattern: "1 .:4 5 1 .:4 5" },
    dustA: { ...glassPads(0.022, 16).padA }, dustB: { ...glassPads(0.022, 16).padB }, tick: { wave: "p12", volume: 0.018, env: "short", octave: 6, unit: 1, pan: -0.45, at: 2, pattern: "1 . 1 . . 1 . 1 . 1 . 1 . . 1 ." },
  },
  // la máquina de escribir y su campanita
  drums: { k: "x.......x.......", r: "x.x..x.x.x.x..x.", h: "....-.......-...", o: "...............x" },
  sections: {
    a: { chords: "Em | C | Am | B7", lead: "e5 . g5 . b5 a5 g5 . | e5 . g5 . c6:4 b5:4 | a5 . c6 . a5 g5 e5 . | f#5:4 d#5:4 b4:8" },
    a2: { chords: "Em | C | Am | B7", lead: "b5 . e6 . d6 b5 g5 . | c6 . b5 . g5:4 e5:4 | a5 . c6 . e6 c6 a5 . | b5:4 a5:4 f#5:8" },
    b: { chords: "G | D | Em | C | Am | Em | F#m7b5 | B7", lead: "b5:4 d6:4 g5:6 a5 | a5:4 f#5:4 d5:8 | e5:4 g5:4 b5:6 a5 | g5:12 .:4 | c6:4 b5:4 a5:4 e5:4 | g5:6 f#5 e5:8 | a5:4 c6:4 e5:4 a5:4 | b5:6 a5 f#5:4 d#5:4" },
    c: { chords: "Em | C | Am | B7", lead: "e5 .:14 | .:16 | a5 .:14 | .:8 b4:8", answer: ".:4 b5 g5 .:8 | .:4 g5 e5 .:8 | .:4 c6 a5 .:8 | .:16" },
  },
};
export const cuartoB: Song = {
  bpm: 72, meter: 12, gain: 0.7, order: ["a", "a2", "b", "a"], echoFeedback: 0.44, hall: 1.6, drumVolume: 0.18, drumsAt: { h: 1, r: 2 },
  voices: {
    lead: { ...musicBox, volume: 0.26, hall: 0.45 }, hum: { wave: "sine", volume: 0.07, env: "soft", octave: 4, vibrato: 14, hall: 0.5, at: 1, pan: -0.25, pattern: "3:6 5:6" },
    arp: { wave: "triangle", volume: 0.11, env: "pluck", octave: 3, pan: 0.25, echo: 0.2, pattern: "1 5 8 10 8 5" }, glint: { ...sparkle, pattern: ".:8 8 5" }, bass: { ...heart, volume: 0.22, pattern: "1:10 ." }, ...glassPads(0.03, 12),
  },
  drums: { h: "......-.....", r: "....-.....-." },
  sections: {
    a: { chords: "Dm | Bb | Gm | A7", lead: "d5 e5 f5 a5:6 | f5:4 d5 bb4:6 | bb4 d5 e5 g5:6 | e5:4 c#5 a4:6" },
    a2: { chords: "Dm | Bb | Gm | A7", lead: "d5 e5 f5 d6:6 | bb5:4 a5 f5:6 | g5 a5 bb5 d5:6 | e5:4 g5 c#5:6" },
    b: { chords: "F | C | Gm | Dm | Bb | Gm | A7 | Dm", lead: "a5:4 g5 f5:6 | g5:4 e5 c5:6 | bb4 d5 g5 f5:6 | d5:10 . | f5:4 bb5 a5:6 | g5:4 f5 d5:6 | c#5 e5 g5 a5:6 | d5:10 ." },
  },
};
export const antena: Song = {
  bpm: 122, gain: 0.7, order: ["a", "a2", "b", "a2", "c"], echoFeedback: 0.4, hall: 1.1, drumVolume: 0.3, drumsAt: { k: 0, h: 0, s: 1, r: 1, o: 2 },
  voices: {
    lead: { wave: "p25", volume: 0.14, env: "soft", vibrato: 8, wide: 7, echo: 0.4, hall: 0.3 }, signal: { ...crystal, volume: 0.06, octave: 5, unit: 1, at: 1, pan: 0.45, pattern: "8 . 8 . 8 .:3 8 .:7" },
    run: { wave: "triangle", volume: 0.13, env: "pluck", octave: 4, unit: 1, pan: -0.3, echo: 0.3, pattern: "1 5 8 5 3 5 8 5 1 5 8 5 3 5 8 5" }, bass: { ...bass, volume: 0.27, duck: 0.3, pattern: "1:3 1:3 5 1:3 1:3 8" }, ...synthPads(0.016, { duck: 0.6, filter: 1300 }),
  },
  drums: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", r: "-.---.---.---.--", o: "..............x." },
  sections: {
    a: { chords: "Em | A | C | D", lead: "b4:6 e5:6 g5:4 | a5:6 e5:6 c#5:4 | g5:6 e5:6 c5:4 | d5:4 f#5:4 a5:4 b5:4", drums: { k: "x.......x.......", h: "..-...-...-...-." } },
    a2: { chords: "Em | A | C | D", lead: "e5:6 g5:6 b5:4 | c#6:6 a5:6 e5:4 | c6:6 g5:6 e5:4 | f#5:4 a5:4 d6:8" },
    b: { chords: "G | D | Em | A | C | D | Em | Em", lead: "b5:6 d6:6 b5:4 | a5:6 f#5:6 d5:4 | g5:4 b5:4 e6:6 d6 | c#6:8 a5:8 | c6:6 g5:6 e5:4 | d6:6 a5:6 f#5:4 | e5:4 g5:4 b5:8 | e6:12 .:4" },
    c: { chords: "Em | A | C | D", lead: ".:16 | .:8 e5:8 | .:16 | .:8 f#5:4 a5:4", drums: { h: "..-...-...-...-." } },
  },
};
export const tapa: Song = {
  bpm: 66, gain: 0.62, order: ["a", "b", "a", "b2"], echoFeedback: 0.52, hall: 2.2, drumVolume: 0.2, drumsAt: { k: 0, t: 1, z: 1 },
  voices: {
    lead: { ...crystal, volume: 0.24 }, high: { wave: "sine", volume: 0.045, env: "pad", octave: 5, vibrato: 12, hall: 0.8, at: 1, pan: 0.4, pattern: "5:16" }, dust: { ...sparkle, pattern: ".:4 8 .:4 5 .:4" },
    bass: { ...heart, sub: 0.3, volume: 0.28, pattern: "1:12 5:4" }, ...glassPads(0.05, 16), ...{ wide1: { ...synthPads(0.014, { duck: 0, filter: 700, hall: 0.6 }).padA } },
  },
  drums: { k: "x.........-.....", t: "............-...", z: "........-......." },
  sections: {
    a: { chords: "Cmaj7 | Am7 | Fmaj7 | Gsus4", lead: ".:4 e5:4 g5:8 | .:4 c5:4 b4:8 | .:4 a4:4 e5:8 | d5:14 ." },
    b: { chords: "Am7 | Em7 | Fmaj7 | C | Dm7 | Am7 | Fmaj7 | G", lead: "c5:4 e5:4 a5:8 | g5:6 e5 b4:8 | a4:4 c5:4 f5:4 e5:4 | g5:12 .:4 | f5:6 e5 d5:8 | e5:4 c5:4 a4:8 | a4:4 c5:4 e5:4 a5:4 | b5:6 a5 g5:8" },
    b2: { chords: "Fmaj7 | C | Dm7 | Am7 | Fmaj7 | Em7 | Dm7 | Gsus4", lead: "a5:4 c6:4 e6:8 | d6:6 c6 g5:8 | f5:4 a5:4 d6:4 c6:4 | c6:4 a5:4 e5:8 | a5:4 g5:4 e5:4 c5:4 | b4:4 e5:4 g5:8 | f5:4 e5:4 d5:4 a4:4 | d5:14 ." },
  },
};

export const PROPOSALS: Proposal[] = [
  { id: "avenida-a", chapter: "Avenida", name: "Semáforo en rojo", text: "Milonga chiptune, con un bandoneón de juguete. Camina esquivando cosas.", song: semaforo },
  { id: "avenida-b", chapter: "Avenida", name: "Ramal nocturno", text: "Lento y con swing: el 10 de madrugada, con la ventanilla empañada.", song: ramal },
  { id: "edificios-a", chapter: "Edificios en ruinas", name: "Piso por piso", text: "Pizzicatos y una máquina de escribir que sigue sola. Curioso, un poco cómico.", song: pisos },
  { id: "edificios-b", chapter: "Edificios en ruinas", name: "Cuarto B", text: "Vals triste. Es la canción de la valija, pero después de que se fueron.", song: cuartoB },
  { id: "cima-a", chapter: "Cima de los edificios", name: "Antena", text: "Empuja para arriba. Una señal se repite y nadie contesta.", song: antena },
  { id: "cima-b", chapter: "Cima de los edificios", name: "Tapa del cielo", text: "Muy abierto y casi quieto: viento, vidrio y altura.", song: tapa },
];
