import type { Song } from "@/audio/chipSong";
import { bass, glow, musicBox, pads, sparkle } from "@/audio/classicVoices";
import { acid, chipLead, claps, heart, kick4, off8, siren, synthPads } from "@/audio/instruments";

/** Candidatos para las tres piezas que faltan, dos por cada una. No están en el juego: se elige con `npm run escucha`. */

export type Candidate = { id: string; group: string; name: string; text: string; song: Song };

// El cierre de Escombros usa la melodía de Avenida, que es la que suena en todo el capítulo.
const calleA = "a4 c5:4 a4:4 e4:6 | f#4:4 a4:4 d5:4 c5:4 | a4 c5:4 e5:4 c5 a4:4 | b4:6 g4:10";
const calleB = "f#4 a4 d5:4 c5:4 a4:4 | f#5:4 e5:4 d5:4 c5 a4 | c5 e5 a5:4 g5:4 e5:4 | d5:4 c5:4 a4:4 .:4";

const bocaDeSubte: Song = {
  bpm: 118, gain: 0.72, order: ["a", "b", "a", "down", "deep"], echoFeedback: 0.45, hall: 1, drumVolume: 0.32, drumsAt: { K: 0, h: 0, s: 0, r: 1, o: 2 }, swing: { unit: 2, amount: 0.12 },
  voices: {
    lead: { wave: "p25", volume: 0.2, env: "hold", vibrato: 8, echo: 0.35, hall: 0.2 }, harm: { ...glow, volume: 0.07, pattern: "3:8 5:8" },
    pulse: { wave: "p25", volume: 0.09, env: "pluck", octave: 3, filter: 800, pattern: "1 1 1 1 1 1 8 1" }, bass: { ...bass, volume: 0.28, duck: 0.4, pattern: "1 1 . 1 5 1 . 8" },
    sparkle: { ...sparkle, pattern: ".:10 5 8 ." }, ...synthPads(0.014, { duck: 0.5, filter: 900 }),
  },
  drums: { K: kick4, h: off8, s: "....x.......x...", r: "...-......-...-.", o: "..............x." },
  sections: {
    a: { chords: "Am | D | Am | Em", lead: calleA },
    b: { chords: "D | D | Am | Am", lead: calleB },
    down: { chords: "Am | D | Am | Em", lead: calleA, open: "1>0.3", drums: { K: kick4, h: off8 } },
    deep: { chords: "Em | Em | F | Em", lead: ".:8 e4:8 | .:8 g4:4 e4:4 | .:8 c4:8 | b3:12 .:4", open: "0.3>0.5", drums: { K: "x.......x......." } },
  },
};

const ultimoEscalon: Song = {
  bpm: 88, gain: 0.64, order: ["a", "b", "c", "a"], echoFeedback: 0.5, hall: 1.6, drumVolume: 0.27, drumsAt: { k: 0, r: 0, s: 1, h: 1 },
  voices: {
    lead: { ...musicBox, volume: 0.3, echo: 0.5, hall: 0.35 }, harm: { ...glow, volume: 0.06, pattern: ".:8 5:8" }, sparkle: { ...sparkle, octave: 5, pattern: ".:12 5:4" },
    pulse: { wave: "p25", volume: 0.1, env: "pluck", octave: 3, filter: 700, pattern: "1 1 1 1 1 1 3 1" }, bass: { ...bass, env: "pluck", volume: 0.3, shape: { sustain: 0.3 }, pattern: "1 1 1 1 1 1 3 1" }, ...pads(0.05),
  },
  drums: { k: "x.......x.x.....", r: "x.x.....x.x.....", s: "............x...", h: "..-...-...-...-." },
  sections: {
    a: { chords: "Am | D | Am | Em", lead: calleA },
    b: { chords: "D | D | Am | Am", lead: calleB },
    c: { chords: "Em | F | Em | Em", lead: ".:8 b4:4 c5:4 | a4:12 .:4 | .:8 g4:4 e4:4 | b3:12 .:4", drums: { k: "x.......x......." } },
  },
};

// El tráiler sale del llamado (una nota larga que cae una tercera) y termina como el final: subiendo.
const seEnciende: Song = {
  bpm: 100, gain: 0.58, once: true, order: ["solo", "wake", "walk", "run", "last"], echoFeedback: 0.45, hall: 1.8, drumVolume: 0.32, drumsAt: 0,
  voices: {
    lead: { ...musicBox, volume: 0.3, hall: 0.4 }, horn: { wave: "p25", volume: 0.17, env: "soft", vibrato: 9, wide: 6, echo: 0.3 }, beat: { ...heart, volume: 0.26 },
    arp: { wave: "triangle", volume: 0.14, env: "pluck", octave: 3, pan: -0.25, echo: 0.2 }, bass: { ...bass, volume: 0.28, duck: 0.3 }, spark: { ...sparkle, at: 0 }, ...pads(0.055),
  },
  sections: {
    solo: { chords: "Dm | Bdim | G | Am", lead: ".:16 | d5:8 b4:8 | .:16 | c5:8 a4:8", beat: "1:12 5:4", padA: null, padB: null, padC: null },
    wake: { chords: "Dm | F | G | Am", lead: "a4:6 d5 f5:8 | e5:4 c5:4 a4:8 | b4:6 d5 g5:8 | e5:12 .:4", beat: "1:12 5:4", arp: "1 . 5 . 8 . 5 .", spark: ".:12 5 8" },
    walk: { chords: "Bb | C | Dm | F | Gm | Dm | Bb | A7", lead: "d5:4 f5:4 bb5:8 | a5:4 g5:4 e5:8 | f5:4 a5:4 d6:8 | c6:12 .:4 | bb5:4 a5:4 g5:8 | a5:4 f5:4 d5:8 | f5:4 d5:4 bb4:8 | e5:16", arp: "1 3 5 8 5 3 5 8", bass: "1 . 5 . 1 . 5 .", spark: ".:4 5 .:4 8 .:4", drums: { k: "x.......x.......", h: "..-...-...-...-." } },
    run: { chords: "Bb | C | Dm | F | Bb | C | A7 | A7", horn: "f5:4 bb5:4 d6:6 c6 | e6:6 c6 g5:8 | f5:4 a5:4 d6:6 e6 | f6:6 c6 a5:8 | d6:4 bb5:4 f6:8 | e6:4 g6:4 e6:8 | c#6:8 e6:8 | a6:12 .:4", arp: "1 3 5 8 10 8 5 3", bass: "1 1 1 1 5 5 8 8", spark: "8 5 8 5 8 5 8 5", drums: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", o: "..............x." } },
    // el llamado que caía, ahora sube, y queda solo
    last: { chords: "G | G | G | G", lead: "b4:8 d5:8 | b4:8 d5:8 | g5:16 | .:16", beat: "1:12 5:4 | 1:12 5:4 | 1:16 | .:16", arp: ".:16 | .:16 | 1 5 8 10 .:8 | .:16" },
  },
};

const ciudadDormida: Song = {
  bpm: 122, gain: 0.64, once: true, order: ["i", "a", "b", "stop", "b2", "end"], echoFeedback: 0.4, hall: 1.2, drumVolume: 0.36, drumsAt: 0,
  voices: {
    lead: { ...chipLead, volume: 0.18, env: "hold", echo: 0.4 }, box: { ...musicBox, volume: 0.28, hall: 0.4 },
    bass: { ...bass, volume: 0.28, duck: 0.45 }, arp: { wave: "p25", volume: 0.055, env: "pluck", octave: 4, unit: 1, pan: 0.3, echo: 0.35, filter: 2600 }, ...synthPads(0.024, { duck: 0.5, filter: 1100 }),
  },
  sections: {
    i: { chords: "Dm | Bdim | G | Am", box: "d5:8 b4:8 | .:16 | c5:8 a4:8 | .:16", open: "0.3>0.6", drums: { K: "x.......x......." } },
    a: { chords: "Dm | Bb | F | C", box: "a4:6 d5 f5:8 | d5:4 f5:4 bb5:8 | a5:6 f5 c5:8 | e5:12 .:4", bass: "1 . 1 1 . 1 5 8", arp: "1 5 8 5 3 5 8 5 1 5 8 5 3 5 8 5", open: "0.6>1", drums: { K: kick4, h: off8 } },
    b: { chords: "Dm | Bb | F | C | Gm | Dm | Bb | A7", lead: "f5:4 a5:4 d6:6 c6 | bb5:4 f5:4 d5:8 | c5:4 f5:4 a5:6 g5 | e5:4 g5:4 c6:8 | bb5:6 a5 g5:8 | f5:4 a5:4 d6:8 | f6:4 d6:4 bb5:8 | c#6:4 e6:4 a5:8", bass: "1 . 1 1 . 1 5 8", arp: "1 5 8 10 8 5 8 5 1 5 8 10 8 5 8 5", drums: { K: kick4, h: off8, p: claps, z: "x.xx.xx.x.xx.xxx" } },
    stop: { chords: "Dm | Bdim", box: "d5:8 b4:8 | .:16", padA: null, padB: null, padC: null },
    b2: { chords: "Bb | C | Dm | F | Bb | C | A7 | A7", lead: "d6:4 f6:4 bb5:8 | e6:4 g6:4 c6:8 | f6:6 e6 d6:8 | c6:4 f6:4 a6:8 | bb5:4 d6:4 f6:8 | g6:6 e6 c6:8 | c#6:4 e6:4 a6:8 | g6:4 e6:4 c#6:8", bass: "1 1 8 1 1 8 5 8", arp: "1 5 8 10 8 5 8 5 1 5 8 10 8 5 8 5", drums: { K: kick4, h: off8, p: claps, z: "xxxxxxxxxxxxxxxx", o: "..............x." } },
    end: { chords: "D | D | D", box: "a4:8 d5:8 | f#5:16 | .:16", bass: "1:16 | 1:16 | .:16", arp: ".:16" },
  },
};

// La segunda mitad de Naves: Circuito, con menos aire.
const circuitoCerrado: Song = {
  bpm: 132, gain: 0.54, order: ["i", "a", "b", "a", "c", "b"], loopFrom: 1, echoFeedback: 0.4, hall: 1, drumVolume: 0.38, drumsAt: { K: 0, h: 0, p: 1, z: 1, o: 2 },
  voices: {
    lead: { ...chipLead, volume: 0.17, env: "hold", echo: 0.4 }, bass: { ...acid, volume: 0.25, dirt: 0.12, sweep: { from: 1900, to: 190, time: 0.07, q: 12 }, duck: 0.45, pattern: "1 1 . 1 1 . 1 8 1 1 . 1 1 . 5 8" },
    blip: { wave: "p50", volume: 0.042, env: "short", octave: 5, unit: 1, pan: 0.45, echo: 0.5, pattern: "8 . 8 . . 8 . 8 . . 10 . 8 . . ." }, harm: { wave: "p25", volume: 0.05, env: "pluck", octave: 4, at: 1, pan: -0.4, echo: 0.3, pattern: ". 3 . 3 . 5 . 3" },
    alarm: { ...siren, volume: 0.02, at: 2, pattern: ".:16 | .:16 | .:16 | >5:8 >8:8" }, ...synthPads(0.024, { filter: 700 }),
  },
  drums: { K: kick4, h: off8, p: claps, z: "xxx.xxx.xxx.xxxx", o: "......x.......x." },
  sections: {
    i: { chords: "Dm | Dm | Eb | A7", open: "0.2>0.8", drums: { K: kick4, z: "xxx.xxx.xxx.xxxx" } },
    a: { chords: "Dm | Dm | Eb | A7", lead: "f5 . d5 . f5:4 a5:4 | g5:4 f5:4 d5:8 | eb5 . g5 . bb5:4 g5:4 | a5:4 e5:4 c#5:8" },
    b: { chords: "Gm | Dm | Eb | A7 | Gm | Dm | Eb | A7", lead: "bb5:6 a5 g5:8 | a5:6 g5 f5:8 | g5:4 bb5:4 eb6:8 | c#6:4 e6:4 a5:8 | d6:6 c6 bb5:8 | a5:4 d6:4 f6:8 | eb6:4 bb5:4 g5:8 | a5:4 g5:4 e5:4 c#5:4" },
    c: { chords: "Dm | Eb | Dm | Eb", lead: ".:8 a5:8 | .:8 bb5:8 | .:8 f5:4 a5:4 | bb5:8 g5:8", open: "0.3>1", drums: { h: off8, z: "xxx.xxx.xxx.xxxx" } },
  },
};

const personalNoAutorizado: Song = {
  bpm: 104, gain: 0.65, order: ["a", "b", "a2", "c"], echoFeedback: 0.5, hall: 1.8, drumVolume: 0.32, drumsAt: { k: 0, h: 0, s: 1, r: 1, z: 2 },
  voices: {
    lead: { ...chipLead, volume: 0.15, env: "soft", vibrato: 10, echo: 0.5, hall: 0.3 }, bass: { ...acid, volume: 0.22, sweep: { from: 900, to: 150, time: 0.11, q: 9 }, pattern: "1:3 1 . 1 .:6 1 . 5 1" },
    beat: { ...heart, volume: 0.24, pattern: "1:12 1:4" }, lamp: { wave: "p12", volume: 0.028, env: "bell", octave: 6, unit: 1, at: 1, pan: 0.45, echo: 0.6, pattern: ".:7 5 .:7 5" },
    ...synthPads(0.024, { filter: 620, duck: 0.2 }),
  },
  drums: { k: "x.....x.........", h: "..-...-...-...-.", s: "............x...", r: "-..-..-.-..-..-.", z: "x.x.x.x.x.x.x.x." },
  sections: {
    a: { chords: "Dm | Dm | Eb | Dm", lead: "f5:4 d5:4 .:8 | g5:4 f5:4 d5:8 | eb5:4 bb4:4 .:8 | d5:12 .:4" },
    a2: { chords: "Dm | Dm | Eb | A7", lead: "f5:4 d5:4 f5:4 a5:4 | g5:4 f5:4 d5:8 | bb5:4 g5:4 eb5:8 | e5:8 c#5:8" },
    b: { chords: "Gm | Dm | Eb | A7", lead: "bb5:6 a5 g5:8 | a5:6 g5 f5:8 | g5:6 f5 eb5:8 | c#5:4 e5:4 a5:8", open: "0.6>1" },
    c: { chords: "Dm | Eb | Dm | Eb", lead: ".:16 | .:12 g5:4 | f5:4 d5:12 | .:16", open: "1>0.6", drums: { k: "x.....x.........", h: "..-...-...-...-." } },
  },
};

export const CANDIDATES: Candidate[] = [
  { id: "cierre-a", group: "Cierre de Escombros", name: "Boca de subte", text: "Avenida con más pulso. En la bajada se va tapando y aparece el subte.", song: bocaDeSubte },
  { id: "cierre-b", group: "Cierre de Escombros", name: "Último escalón", text: "La misma melodía en cajita de música, ya caminando al paso del tren.", song: ultimoEscalon },
  { id: "trailer-a", group: "Tráiler y tienda", name: "Se enciende", text: "El llamado de b10s solo, y de a poco todo lo demás. Termina subiendo. Dura cerca de un minuto y corta.", song: seEnciende },
  { id: "trailer-b", group: "Tráiler y tienda", name: "Ciudad dormida", text: "Más rápido, para cortes de juego. Frena en seco una vez y vuelve.", song: ciudadDormida },
  { id: "naves-a", group: "Segunda parte de Naves", name: "Circuito cerrado", text: "Circuito, más apurado y con el piso corrido medio tono. La alarma espera.", song: circuitoCerrado },
  { id: "naves-b", group: "Segunda parte de Naves", name: "Personal no autorizado", text: "Circuito en puntas de pie: un latido, una luz que titila y mucho silencio.", song: personalNoAutorizado },
];
