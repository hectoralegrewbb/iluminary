import { storage } from "@/platform";
import { LEVEL_IDS } from "@/game/campaign";
import { isEnding } from "@/game/finale/outcome";
import { TAPES, sideOf, tapeOf, type TapeSong } from "@/audio/tapes";
import { DISC_COUNT } from "@/game/logbook/places";

/** Progreso guardado en este navegador. */

const MAIN_KEY = "iluminary-pixel-v1";
/** La versión de prueba guarda aparte y arranca con una copia de la partida de siempre. */
const KEY = import.meta.env.VITE_SAVE_KEY || MAIN_KEY;
export const IS_TEST = KEY !== MAIN_KEY;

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
  /** Memorias ya vistas hasta el final. */
  memories: number[];
  /** Cintas de música encontradas: su lugar en audio/tapes. */
  tapes: number[];
  /** La canción de una cinta que dejó puesta en vez de la música de los niveles. */
  tape: TapeSong | null;
  /** Finales vistos. */
  endings: string[];
  /** Logros ganados, por id (achievements/list.ts). */
  achievements: string[];
};

/**
 * En el archivo cada nivel va por su id, así un nivel nuevo en el medio no corre lo ya jugado. Los del
 * editor, que van al final, son x0, x1... Mientras se juega son una lista en el orden de los niveles.
 */
const keyAt = (i: number) => (i < LEVEL_IDS.length ? String(LEVEL_IDS[i]) : `x${i - LEVEL_IDS.length}`);
/** `order`: con qué orden de niveles se guardó. Falta en las partidas de antes de los nueve capítulos. */
type Stored = Partial<Omit<SaveData, "levels" | "unlocked">> & { order?: number; byLevel?: Record<string, Partial<LevelRecord>>; reached?: string; levels?: Partial<LevelRecord>[]; unlocked?: number };

/** Las partidas de antes guardaban la lista pelada: el lugar era el número, y el número es el id. */
const OLD_LEVELS = 53;
const ORDER = 2;
/** Tendido y Avenida pasaron a después de las cloacas: el que iba por ahí sigue en el que cierra Escombros. */
const MOVED: Record<string, string> = { "13": "201", "14": "201" };
const oldKey = (i: number) => (i < OLD_LEVELS ? String(i + 1) : `x${i - OLD_LEVELS}`);
function readLevels(p: Stored): { at: (key: string) => Partial<LevelRecord> | undefined; reached: string } {
  const now = (key: string) => (p.order ? key : (MOVED[key] ?? key));
  if (p.byLevel) return { at: (key) => p.byLevel![key], reached: now(p.reached ?? "1") };
  const old = new Map((p.levels ?? []).map((l, i) => [oldKey(i), l]));
  return { at: (key) => old.get(key), reached: now(oldKey(Math.max(1, Number(p.unlocked) || 1) - 1)) };
}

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
    memories: [],
    tapes: [],
    tape: null,
    endings: [],
    achievements: [],
  };
  try {
    const raw = storage.get(KEY) ?? storage.get(MAIN_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Stored;
    const past = readLevels(p);
    for (let i = 0; i < count; i++) {
      const l = past.at(keyAt(i));
      if (!l) continue;
      empty.levels[i] = {
        bestAttempts: typeof l.bestAttempts === "number" ? l.bestAttempts : null,
        bestTime: typeof l.bestTime === "number" ? l.bestTime : null,
        sparks: typeof l.sparks === "number" ? l.sparks & 7 : 0,
        life: typeof l.life === "number" ? l.life : 0,
      };
    }
    const reached = Array.from({ length: count }, (_, i) => keyAt(i)).indexOf(past.reached) + 1;
    // un nivel propio que ya no está: había llegado al final
    empty.unlocked = reached || (past.reached.startsWith("x") ? count : 1);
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
    empty.memories = picks(p.memories, DISC_COUNT);
    empty.tapes = picks(p.tapes, TAPES.length);
    if (typeof p.tape === "string" && sideOf(p.tape) && empty.tapes.includes(tapeOf(p.tape))) empty.tape = p.tape;
    empty.endings = words(p.endings).filter(isEnding);
    empty.achievements = words(p.achievements);
    return empty;
  } catch {
    return empty;
  }
}

export function storeSave(data: SaveData) {
  try {
    const { levels, unlocked, ...rest } = data;
    const byLevel = Object.fromEntries(levels.flatMap((l, i) => (l.bestAttempts === null && !l.sparks && !l.life ? [] : [[keyAt(i), l]])));
    const stored: Stored = { ...rest, order: ORDER, byLevel, reached: keyAt(unlocked - 1) };
    storage.set(KEY, JSON.stringify(stored));
  } catch {
    /* modo privado o sin espacio: el juego sigue sin guardar */
  }
}
