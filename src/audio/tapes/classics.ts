import type { Song, VoiceSpec, WaveName } from "@/audio/chipSong";

/**
 * Las melodías de la primera tanda (22 de diciembre) que no quedaron en el juego. Están como se
 * escribieron: grados de una escala, un número por corchea y -1 para el silencio.
 */
type Draft = {
  bpm: number; root: number; scale: number[];
  /** Grado de cada acorde, uno por compás. */
  chords: number[]; bass: number[]; arp: number[]; lead: number[][];
  leadWave: WaveName; arpWave: WaveName; drums?: boolean; pad: number;
  /** Octavas que sube la melodía. */
  up?: number;
};

const dorian = [0, 2, 3, 5, 7, 9, 10];
const aeolian = [0, 2, 3, 5, 7, 8, 10];
const phrygian = [0, 1, 3, 5, 7, 8, 10];
const lydian = [0, 2, 4, 6, 7, 9, 11];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];
const ionian = [0, 2, 4, 5, 7, 9, 11];
const names = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];

const midiOf = (d: Draft, degree: number, octave: number) => {
  const size = d.scale.length;
  return d.root + d.scale[((degree % size) + size) % size] + 12 * (Math.floor(degree / size) + octave);
};
const nameOf = (midi: number) => `${names[midi % 12]}${Math.floor(midi / 12) - 1}`;

/** Una fila de corcheas a texto de partitura: cada nota dura hasta la siguiente. */
function line(row: number[], pitch: (n: number) => number): string {
  const out: string[] = [];
  for (let i = 0; i < row.length; ) {
    let end = i + 1;
    while (end < row.length && row[end] === -1) end++;
    out.push(`${row[i] === -1 ? "." : nameOf(pitch(row[i]))}:${(end - i) * 2}`);
    i = end;
  }
  return out.join(" ");
}

/** Terceras de la escala sobre el grado: con eso alcanza para saber si es mayor, menor o disminuido. */
function chordName(d: Draft, degree: number) {
  const [root, third, fifth] = [0, 2, 4].map((k) => midiOf(d, degree + k, 0));
  const kind = fifth - root === 6 ? "dim" : third - root === 3 ? "m" : "";
  return names[root % 12].toUpperCase() + kind;
}

const pad = (pan: number, volume: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", pan, gate: 1, filter: 1400 });

/** Tres vueltas: la melodía, la misma una octava arriba y, al final, solo bajo y arpegio. */
function fromDraft(d: Draft, lead: number, gain: number): Song {
  const bars = d.lead.length;
  const perBar = (fn: (chord: number, bar: number) => string) => Array.from({ length: bars }, (_, b) => fn(d.chords[b % d.chords.length], b)).join(" | ");
  const section = {
    chords: perBar((c) => chordName(d, c)),
    bass: perBar((c) => line(d.bass, (n) => midiOf(d, c + n, -1))),
    arp: perBar((c) => line(d.arp, (n) => midiOf(d, c + n, 0))),
    ...Object.fromEntries([0, 2, 4].map((k, i) => [`pad${i}`, perBar((c) => `${nameOf(midiOf(d, c + k, 0))}:16`)])),
  };
  const melody = (octave: number) => perBar((_, b) => line(d.lead[b], (n) => midiOf(d, n, octave)));
  const music = d.leadWave === "triangle";
  return {
    bpm: d.bpm, gain, mix: { lead }, order: ["a", "a2", "b"], echoFeedback: 0.4, drumVolume: 0.26,
    voices: {
      lead: { wave: d.leadWave, volume: music ? 0.3 : 0.16, env: music ? "bell" : "hold", shape: music ? { decay: 0.55, sustain: 0.16 } : undefined, vibrato: 8, echo: 0.4 },
      arp: { wave: d.arpWave, volume: d.arpWave === "triangle" ? 0.13 : 0.05, env: "pluck", pan: -0.25, echo: 0.15, filter: 2400 },
      bass: { wave: "triangle", volume: 0.25, env: "hold", gate: 0.85 },
      pad0: pad(-0.4, d.pad), pad1: pad(0, d.pad), pad2: pad(0.4, d.pad),
    },
    drums: d.drums ? { k: "x.......x.......", s: "....x.......x...", h: "..-...-...-...-." } : undefined,
    sections: { a: { ...section, lead: melody(d.up ?? 0), drums: null }, a2: { ...section, lead: melody((d.up ?? 0) + 1) }, b: section },
  };
}

export const sleepingCity = fromDraft({
  bpm: 58, root: 45, scale: dorian, chords: [0, 3, 0, 4], leadWave: "triangle", arpWave: "triangle", pad: 0.08, up: 1,
  bass: [0, -1, -1, -1, -1, -1, -1, -1], arp: [0, 2, 4, 7, 9, 7, 4, 2],
  lead: [[-1, -1, -1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, 9, -1, -1, -1], [8, -1, -1, -1, -1, -1, -1, -1]],
}, 1.2, 1);

export const question = fromDraft({
  bpm: 76, root: 50, scale: dorian, chords: [0, 3, 5, 4], leadWave: "triangle", arpWave: "triangle", pad: 0.05, up: 1,
  bass: [0, -1, -1, -1, 4, -1, -1, -1], arp: [0, 2, 4, 7, 4, 2, 4, 2],
  lead: [[4, -1, 3, -1, 2, -1, -1, -1], [3, -1, 5, -1, 7, -1, -1, -1], [9, -1, 7, -1, 5, 6, 7, -1], [8, -1, -1, -1, 6, -1, 4, -1]],
}, 1, 0.73);

export const emptyAvenue = fromDraft({
  bpm: 100, root: 45, scale: aeolian, chords: [0, 5, 2, 6], leadWave: "p50", arpWave: "triangle", drums: true, pad: 0.03,
  bass: [0, -1, 0, 7, -1, 0, 4, -1], arp: [0, 4, 7, 4, 0, 4, 7, 9],
  lead: [[7, -1, 7, 8, 9, -1, 8, 7], [5, -1, -1, 4, 5, -1, 7, -1], [9, -1, 11, -1, 13, 11, 9, -1], [8, -1, 6, -1, -1, -1, -1, -1]],
}, 1, 0.77);

export const lastTrain = fromDraft({
  bpm: 88, root: 40, scale: phrygian, chords: [0, 1, 0, 6], leadWave: "p50", arpWave: "sawtooth", drums: true, pad: 0.045,
  bass: [0, 0, -1, 0, 1, -1, 0, -1], arp: [0, -1, 4, -1, 7, -1, 4, -1],
  lead: [[-1, -1, 7, -1, 9, -1, 7, -1], [8, -1, -1, -1, 5, -1, -1, -1], [-1, -1, 7, 8, 9, -1, 8, 7], [6, -1, -1, -1, -1, -1, -1, -1]],
}, 0.95, 0.94);

export const nightGlass = fromDraft({
  bpm: 82, root: 53, scale: lydian, chords: [0, 1, 5, 4], leadWave: "triangle", arpWave: "p50", pad: 0.045, up: 1,
  bass: [0, -1, -1, 4, -1, -1, 7, -1], arp: [7, 9, 11, 14, 11, 9, 7, 4],
  lead: [[4, -1, 5, -1, 7, -1, -1, 6], [5, -1, -1, -1, 3, -1, -1, -1], [9, -1, 7, -1, 5, -1, 6, -1], [4, -1, -1, -1, -1, -1, -1, -1]],
}, 1, 0.73);

export const upward = fromDraft({
  bpm: 112, root: 48, scale: mixolydian, chords: [0, 6, 3, 4], leadWave: "p50", arpWave: "triangle", drums: true, pad: 0.035,
  bass: [0, 0, 7, 0, 0, 7, 0, 4], arp: [0, 2, 4, 7, 9, 7, 4, 2],
  lead: [[7, -1, 9, -1, 11, -1, 9, 7], [13, -1, -1, 8, 10, -1, 13, -1], [14, -1, 12, -1, 10, 12, 14, -1], [11, -1, -1, -1, 13, -1, 15, -1]],
}, 1.05, 0.69);

export const slowSun = fromDraft({
  bpm: 70, root: 55, scale: ionian, chords: [0, 4, 5, 3], leadWave: "triangle", arpWave: "triangle", pad: 0.06,
  bass: [0, -1, -1, 4, -1, -1, 7, -1], arp: [0, 2, 4, 7, 9, 7, 4, 2],
  lead: [[4, -1, 5, -1, 7, -1, -1, -1], [8, -1, 6, -1, 4, -1, -1, -1], [5, -1, 7, -1, 9, 11, 9, -1], [7, -1, -1, -1, -1, -1, -1, -1]],
}, 1.05, 0.73);
