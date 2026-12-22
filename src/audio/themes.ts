/**
 * Temas chiptune de cada capítulo, pensados desde la historia del robot de luz:
 * Despertar (despierta solo en la ciudad apagada: caja de música, lento, dórico),
 * Avenida (la calle abierta con cables y chapas que todavía se mueven: pulso y bajo andando),
 * Subte (bajo tierra: frigio, ostinato grave, eco), Invernadero (la vida escondida vuelve: lidio, arpegios de vidrio),
 * Ascenso (sube hacia la superficie: mixolidio con empuje), Final (el sol: mayor y cálido).
 *
 * Temas chiptune de cada capítulo, escritos como grados de escala. Un compás = 8 corcheas.
 * -1 es silencio. Los grados pueden pasar de 7 (siguiente octava) o ser negativos.
 */
export type Theme = {
  bpm: number;
  root: number; // nota MIDI de la tónica
  scale: number[]; // semitonos desde la tónica
  chords: number[]; // grado de la fundamental por compás
  bass: number[]; // patrón de 8 corcheas, relativo al acorde (-1 silencio)
  arp: number[]; // patrón de 8 corcheas, grados sobre el acorde
  lead: number[][]; // compases de melodía
  leadWave: OscillatorType;
  arpWave: OscillatorType;
  swing?: number;
  drums?: boolean;
  /** acorde sostenido de fondo, para dar aire */
  pad?: number;
  /** octava de la melodía (0 normal, 1 caja de música) */
  leadOctave?: number;
};

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const IONIAN = [0, 2, 4, 5, 7, 9, 11];

type BaseId = "despertar" | "avenida" | "subte" | "invernadero" | "ascenso" | "titulo" | "final";
export type ThemeId = BaseId | `${BaseId}_b`;

export const THEMES: Record<ThemeId, Theme> = {
  despertar: {
    bpm: 76, root: 50, scale: DORIAN, chords: [0, 3, 5, 4], leadWave: "triangle", arpWave: "triangle", pad: 0.05, leadOctave: 1,
    bass: [0, -1, -1, -1, 4, -1, -1, -1], arp: [0, 2, 4, 7, 4, 2, 4, 2],
    lead: [[4, -1, 3, -1, 2, -1, -1, -1], [3, -1, 5, -1, 7, -1, -1, -1], [9, -1, 7, -1, 5, 6, 7, -1], [8, -1, -1, -1, 6, -1, 4, -1]],
  },
  avenida: {
    bpm: 100, root: 45, scale: AEOLIAN, chords: [0, 5, 2, 6], leadWave: "square", arpWave: "triangle", drums: true, pad: 0.025,
    bass: [0, -1, 0, 7, -1, 0, 4, -1], arp: [0, 4, 7, 4, 0, 4, 7, 9],
    lead: [[7, -1, 7, 8, 9, -1, 8, 7], [5, -1, -1, 4, 5, -1, 7, -1], [9, -1, 11, -1, 13, 11, 9, -1], [8, -1, 6, -1, -1, -1, -1, -1]],
  },
  subte: {
    bpm: 88, root: 40, scale: PHRYGIAN, chords: [0, 1, 0, 6], leadWave: "square", arpWave: "sawtooth", drums: true, pad: 0.04,
    bass: [0, 0, -1, 0, 1, -1, 0, -1], arp: [0, -1, 4, -1, 7, -1, 4, -1],
    lead: [[-1, -1, 7, -1, 9, -1, 7, -1], [8, -1, -1, -1, 5, -1, -1, -1], [-1, -1, 7, 8, 9, -1, 8, 7], [6, -1, -1, -1, -1, -1, -1, -1]],
  },
  invernadero: {
    bpm: 82, root: 53, scale: LYDIAN, chords: [0, 1, 5, 4], leadWave: "triangle", arpWave: "square", pad: 0.04, leadOctave: 1,
    bass: [0, -1, -1, 4, -1, -1, 7, -1], arp: [7, 9, 11, 14, 11, 9, 7, 4],
    lead: [[4, -1, 5, -1, 7, -1, -1, 6], [5, -1, -1, -1, 3, -1, -1, -1], [9, -1, 7, -1, 5, -1, 6, -1], [4, -1, -1, -1, -1, -1, -1, -1]],
  },
  ascenso: {
    bpm: 112, root: 48, scale: MIXO, chords: [0, 6, 3, 4], leadWave: "square", arpWave: "triangle", drums: true, pad: 0.03,
    bass: [0, 0, 7, 0, 0, 7, 0, 4], arp: [0, 2, 4, 7, 9, 7, 4, 2],
    lead: [[7, -1, 9, -1, 11, -1, 9, 7], [13, -1, -1, 8, 10, -1, 13, -1], [14, -1, 12, -1, 10, 12, 14, -1], [11, -1, -1, -1, 13, -1, 15, -1]],
  },
  titulo: {
    bpm: 64, root: 50, scale: DORIAN, chords: [0, 5, 3, 4], leadWave: "triangle", arpWave: "triangle", pad: 0.06, leadOctave: 1,
    bass: [0, -1, -1, -1, -1, -1, -1, -1], arp: [0, -1, 4, -1, 7, -1, 4, -1],
    lead: [[-1, -1, -1, -1, -1, -1, -1, -1], [7, -1, -1, -1, 5, -1, -1, -1], [-1, -1, -1, -1, -1, -1, -1, -1], [6, -1, -1, -1, 4, -1, -1, -1]],
  },
  final: {
    bpm: 70, root: 55, scale: IONIAN, chords: [0, 4, 5, 3], leadWave: "triangle", arpWave: "triangle", pad: 0.06,
    bass: [0, -1, -1, 4, -1, -1, 7, -1], arp: [0, 2, 4, 7, 9, 7, 4, 2],
    lead: [[4, -1, 5, -1, 7, -1, -1, -1], [8, -1, 6, -1, 4, -1, -1, -1], [5, -1, 7, -1, 9, 11, 9, -1], [7, -1, -1, -1, -1, -1, -1, -1]],
  },
  // ---- Versión B de cada tema, para comparar ----
  // Despertar B: más ambiente que melodía, eólico y más lento, notas sueltas de caja de música.
  despertar_b: {
    bpm: 60, root: 50, scale: AEOLIAN, chords: [0, 5, 3, 6], leadWave: "triangle", arpWave: "triangle", pad: 0.07, leadOctave: 1,
    bass: [0, -1, -1, -1, -1, -1, -1, -1], arp: [-1, -1, 4, -1, -1, -1, 7, -1],
    lead: [[-1, -1, 4, -1, -1, -1, 2, -1], [5, -1, -1, -1, -1, -1, -1, -1], [-1, -1, 7, -1, 5, -1, -1, -1], [6, -1, -1, -1, 3, -1, -1, -1]],
  },
  // Avenida B: más urbana, con swing y bajo que camina.
  avenida_b: {
    bpm: 118, root: 45, scale: DORIAN, chords: [0, 3, 0, 4], leadWave: "square", arpWave: "square", drums: true, swing: 0.12,
    bass: [0, -1, 2, -1, 4, -1, 2, -1], arp: [-1, 4, -1, 7, -1, 4, -1, 2],
    lead: [[7, 9, -1, 7, -1, 4, -1, -1], [5, -1, 7, -1, 10, -1, 9, -1], [7, 9, -1, 11, -1, 9, 7, -1], [8, -1, -1, 6, -1, -1, -1, -1]],
  },
  // Subte B: tensión de túnel, pulso grave constante como un tren lejos, casi sin melodía.
  subte_b: {
    bpm: 72, root: 40, scale: PHRYGIAN, chords: [0, 0, 1, 0], leadWave: "triangle", arpWave: "sawtooth", drums: true, pad: 0.05,
    bass: [0, 0, 0, 0, 0, 0, 1, 0], arp: [-1, -1, -1, -1, -1, -1, -1, -1],
    lead: [[-1, -1, -1, -1, 7, -1, -1, -1], [-1, -1, -1, -1, 9, -1, 7, -1], [-1, -1, -1, -1, 5, -1, -1, -1], [4, -1, -1, -1, -1, -1, -1, -1]],
  },
  // Invernadero B: luminoso y mayor, arpegios rápidos de vidrio y melodía cantable.
  invernadero_b: {
    bpm: 94, root: 53, scale: IONIAN, chords: [0, 5, 3, 4], leadWave: "triangle", arpWave: "square", pad: 0.035, leadOctave: 1,
    bass: [0, -1, 4, -1, 0, -1, 4, -1], arp: [0, 2, 4, 7, 4, 2, 4, 7],
    lead: [[4, -1, 4, 5, 4, -1, 2, -1], [5, -1, 7, -1, 9, -1, -1, -1], [3, -1, 5, -1, 7, 8, 7, -1], [6, -1, -1, -1, 4, -1, -1, -1]],
  },
  // Ascenso B: épico en menor, más rápido, la melodía empuja hacia arriba.
  ascenso_b: {
    bpm: 128, root: 45, scale: AEOLIAN, chords: [0, 5, 6, 4], leadWave: "square", arpWave: "triangle", drums: true, pad: 0.025,
    bass: [0, 0, 0, 0, 0, 0, 7, 7], arp: [0, 4, 7, 4, 0, 4, 7, 4],
    lead: [[7, -1, -1, 9, -1, -1, 11, -1], [12, -1, -1, 9, -1, -1, 7, -1], [13, -1, -1, 11, -1, -1, 8, -1], [11, -1, 13, -1, 15, -1, 16, -1]],
  },
  // Título B: solo colchón y arpegio, como una ciudad dormida.
  titulo_b: {
    bpm: 58, root: 45, scale: DORIAN, chords: [0, 3, 0, 4], leadWave: "triangle", arpWave: "triangle", pad: 0.08, leadOctave: 1,
    bass: [0, -1, -1, -1, -1, -1, -1, -1], arp: [0, 2, 4, 7, 9, 7, 4, 2],
    lead: [[-1, -1, -1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, 9, -1, -1, -1], [8, -1, -1, -1, -1, -1, -1, -1]],
  },
  // Final B: el sol con más fiesta, mayor brillante con ritmo.
  final_b: {
    bpm: 96, root: 55, scale: IONIAN, chords: [0, 3, 4, 0], leadWave: "square", arpWave: "triangle", drums: true, pad: 0.04,
    bass: [0, -1, 4, -1, 0, 4, 7, 4], arp: [0, 2, 4, 7, 4, 2, 4, 7],
    lead: [[7, -1, 9, -1, 11, -1, 9, -1], [10, -1, 12, -1, 14, -1, 12, -1], [11, -1, 13, -1, 15, 14, 13, -1], [14, -1, -1, -1, -1, -1, -1, -1]],
  },
};

export const CHAPTER_THEMES: ThemeId[] = ["despertar", "avenida", "subte", "invernadero", "ascenso"];
