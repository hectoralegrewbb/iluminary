/** Progreso guardado en este navegador. */

const KEY = "iluminary-pixel-v1";

export type LevelRecord = { bestAttempts: number | null; bestTime: number | null; sparks: number; life: number };

export type SaveData = {
  levels: LevelRecord[];
  unlocked: number;
  mute: boolean;
  music: boolean;
  sfx: boolean;
  shake: boolean;
  haptics: boolean;
  /** Cámara cerca o lejos. Sin elegir: cerca en pantallas táctiles. */
  near?: boolean;
  /** Apariencia elegida. */
  skin?: string;
};

export function loadSave(count: number): SaveData {
  const empty: SaveData = {
    levels: Array.from({ length: count }, () => ({ bestAttempts: null, bestTime: null, sparks: 0, life: 0 })),
    unlocked: 1,
    mute: false,
    music: true,
    sfx: true,
    shake: !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    haptics: true,
  };
  try {
    const raw = localStorage.getItem(KEY);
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
    empty.shake = p.shake !== false && empty.shake;
    empty.haptics = p.haptics !== false;
    if (typeof p.near === "boolean") empty.near = p.near;
    if (typeof p.skin === "string") empty.skin = p.skin;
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
