import { TAPES } from "@/audio/tapes";
import { dot, type Frame } from "@/game/decor/kit";
import { TILE, type LevelDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** Las cintas de música que hay por el mundo. No suenan: brillan apenas, desde los rincones. */

export type TapeSpot = { n: number; x: number; y: number; /** Ya la tiene, de ahora o de antes. */ taken: boolean };

const GRAB = 11;
/** Color de la etiqueta de cada una, para reconocerlas de lejos. */
const LABELS = [PAL.emberLight, PAL.gold, PAL.mossGlow, PAL.sparkLight, PAL.violet, PAL.hullEdge, PAL.ember, PAL.leaf, PAL.ash, PAL.firefly, PAL.mossLight, PAL.emberHot, PAL.waterLight, PAL.rustLight, PAL.spark];

export const createTapes = (def: LevelDef, had: number[]): TapeSpot[] =>
  (def.props ?? []).flatMap((p) => {
    const n = p.variant ?? 0;
    return p.kind === "tape" && TAPES[n] ? [{ n, x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2, taken: had.includes(n) }] : [];
  });

/** Devuelve las que acaba de agarrar. */
export function stepTapes(list: TapeSpot[], hero: { x: number; y: number }): TapeSpot[] {
  return list.filter((t) => {
    if (t.taken || Math.hypot(t.x - hero.x, t.y - hero.y) >= GRAB) return false;
    return (t.taken = true);
  });
}

/** Un casete: carcasa, etiqueta de color y los dos carretes, que giran si está sonando. */
export function drawTape(g: CanvasRenderingContext2D, x: number, y: number, n: number, turn = 0) {
  dot(g, x - 7, y - 5, PAL.void, 15, 11);
  dot(g, x - 6, y - 4, PAL.metalDark, 13, 9);
  dot(g, x - 6, y - 4, PAL.metalLight, 13, 1);
  dot(g, x - 5, y - 3, LABELS[n % LABELS.length], 11, 2);
  dot(g, x - 5, y - 1, PAL.bone, 11, 4);
  dot(g, x - 4, y, PAL.void, 9, 2);
  const spin = Math.floor(turn) % 2;
  for (const s of [-3, 3]) {
    dot(g, x + s - (spin ? 0 : 1), y, PAL.bone, spin ? 1 : 2, 1);
    dot(g, x + s - (spin ? 1 : 0), y + 1, PAL.bone, spin ? 2 : 1, 1);
  }
  dot(g, x - 3, y + 4, PAL.stoneDark, 7, 1);
}

export function drawTapes(f: Frame, list: TapeSpot[]) {
  for (const t of list) {
    if (t.taken) continue;
    const y = Math.round(t.y - f.camY + Math.sin(f.t * 1.7 + t.n) * 1.5);
    drawTape(f.g, Math.round(t.x - f.camX), y, t.n);
    // un reflejo que la cruza cada tanto
    const shine = Math.floor(((f.t + t.n) % 3) * 26);
    if (shine < 12) dot(f.g, Math.round(t.x - f.camX) - 6 + shine, y - 4, PAL.bone, 1, 5);
  }
}

export const tapeLights = (list: TapeSpot[], t: number): Light[] => list.flatMap((s) => (s.taken ? [] : [{ x: s.x, y: s.y, r: 17 + Math.sin(t * 1.7 + s.n) * 2, a: 0.6, tint: "gold" as const }]));
