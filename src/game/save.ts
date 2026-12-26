import { isEnding } from "@/game/finale/outcome";
import { TAPES } from "@/audio/tapes";
import { DISC_COUNT } from "@/game/logbook/places";

/** Progreso guardado en este navegador. */

const MAIN_KEY = "iluminary-pixel-v1";
/** La versión de prueba guarda aparte y arranca con una copia de la partida de siempre. */
const KEY = import.meta.env.VITE_SAVE_KEY || MAIN_KEY;

export type LevelRecord = { bestAttempts: number | null; bestTime: number | null; sparks: number; life: number };

export type SaveData = {
  levels: LevelRecord[];
  unlocked: number;
  mute: boolean;
  music: boolean;
  sfx: boolean;
  /** Hojas, bichos, viento: lo que suena de fondo. */
  ambient: boolean;
  shake: boolean;
  haptics: boolean;
  /** Cámara cerca o lejos. Sin elegir: cerca en pantallas táctiles. */
  near?: boolean;
  /** Apariencia elegida. */
  skin?: string;
  /** Rescató a D33. */
  freed: boolean;
  /** Carteles leídos. */
  notes: string[];
  /** Lo anotado en la bitácora (logbook/entries.ts). */
  seen: string[];
  /** Memorias encontradas, de 0 a 9. */
  discs: number[];
  /** Cintas de música encontradas: su lugar en audio/tapes. */
  tapes: number[];
  /** Finales vistos. */
  endings: string[];
};

export function loadSave(count: number): SaveData {
  const empty: SaveData = {
    levels: Array.from({ length: count }, () => ({ bestAttempts: null, bestTime: null, sparks: 0, life: 0 })),
    unlocked: 1,
    mute: false,
    music: true,
    sfx: true,
    ambient: true,
    shake: !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    haptics: true,
    freed: false,
    notes: [],
    seen: [],
    discs: [],
    tapes: [],
    endings: [],
  };
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(MAIN_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<SaveData>;
    for (let i = 0; i < count; i++) {
      const l = p.levels?.[i];
      if (!l) continue;
      empty.levels[i] = {
        bestAttempts: typeof l.bestAttempts === "number" ? l.bestAttempts : null,
        bestTime: typeof l.bestTime === "number" ? l.bestTime : null,
        sparks: typeof l.sparks === "number" ? l.sparks & 7 : 0,
        life: typeof l.life === "number" ? l.life : 0,
      };
    }
    empty.unlocked = Math.max(1, Math.min(count, Number(p.unlocked) || 1));
    // quien ya había terminado el último nivel de una versión anterior sigue en el primero nuevo
    if (empty.unlocked < count && empty.levels[empty.unlocked - 1].bestAttempts !== null) empty.unlocked++;
    empty.mute = p.mute === true;
    empty.music = p.music !== false && !empty.mute;
    empty.sfx = p.sfx !== false && !empty.mute;
    empty.mute = false;
    empty.ambient = p.ambient !== false;
    empty.shake = p.shake !== false && empty.shake;
    empty.haptics = p.haptics !== false;
    if (typeof p.near === "boolean") empty.near = p.near;
    if (typeof p.skin === "string") empty.skin = p.skin;
    const words = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : []);
    empty.freed = p.freed === true;
    empty.notes = words(p.notes);
    empty.seen = words(p.seen);
    const picks = (v: unknown, count: number) => (Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < count))] : []);
    empty.discs = picks(p.discs, DISC_COUNT);
    empty.tapes = picks(p.tapes, TAPES.length);
    empty.endings = words(p.endings).filter(isEnding);
    return empty;
  } catch {
    return empty;
  }
}

export function storeSave(data: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* modo privado o sin espacio: el juego sigue sin guardar */
  }
}

export function countBits(n: number) {
  return (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
}
