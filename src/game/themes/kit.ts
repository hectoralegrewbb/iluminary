import type { KindOf } from "@/game/elements";
import { keptCanvas } from "@/game/keptCanvas";
import { TILE, T_SOLID, cellAt, type Grid, type ThemeId } from "@/game/levelTypes";

/** Lo que define el aspecto de una etapa, y las herramientas de dibujo que comparten los temas. */

type G = CanvasRenderingContext2D;

/** Pasto: qué parte del piso cubre, alto en píxeles y colores. */
export type Grass = { cover: number; height: [number, number]; tones: string[]; tip: string };

export type Theme = {
  id: ThemeId;
  /** Claridad del lugar sin la luz del robot, 0 a 1. */
  light: number;
  /** El robot no se queda sin luz al estar quieto. */
  safe: boolean;
  drawSolid: (g: G, grid: Grid, tx: number, ty: number) => void;
  drawGirder: (g: G, tx: number, ty: number, grid: Grid) => void;
  drawSpike: (g: G, tx: number, ty: number) => void;
  drawThorn: (g: G, tx: number, ty: number) => void;
  /** Lo que crece solo. Vacío: no crece nada. */
  wild: KindOf<"plant">[];
  critters: KindOf<"plant">[];
  /** Vida artificial que aparece sola. */
  machines?: { floor: KindOf<"bot">[]; walker: KindOf<"bot">; hang: KindOf<"bot">[]; air: KindOf<"bot"> };
  /** Lo que corre por adentro del piso. */
  trace: "circuit" | "root" | null;
  grass: Grass | null;
  /** Colores de lo que hay suelto por el piso. */
  litter: string[];
  hangs: KindOf<"plant"> | null;
  floats: KindOf<"plant"> | null;
  /** Forma del punto de control. */
  lamp: "lamp" | "battery" | "bloom";
  /** Chispa que delata lo que lastima. */
  spark: string;
  motes: [string, string, string];
  /** Colores de los elementos que cambian de aspecto, del más claro al más oscuro. */
  skin: {
    mover: [string, string, string];
    crumble: [string, string, string];
    spring: [string, string];
    curtain: [string, string, string, string];
    beacon: [string, string, string];
    gate: [string, string, string];
    /** Pared lisa: fondo, brillo y destello. */
    slick: [string, string, string];
  };
};

export function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function px(g: G, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

export const isSolid = (grid: Grid, tx: number, ty: number) => cellAt(grid, tx, ty) === T_SOLID;

/** Qué tiene alrededor un bloque. `deep`: está adentro, no se lo ve de costado ni desde arriba. */
export function sidesOf(grid: Grid, tx: number, ty: number) {
  const up = isSolid(grid, tx, ty - 1);
  const left = isSolid(grid, tx - 1, ty);
  const right = isSolid(grid, tx + 1, ty);
  return { x: tx * TILE, y: ty * TILE, up, left, right, down: isSolid(grid, tx, ty + 1) || ty + 1 >= grid.h, deep: up && isSolid(grid, tx, ty - 2) && left && right };
}

/** ¿Es parte de la tapa? Lo que baja macizo desde el borde de arriba del nivel, si no llega hasta el piso. */
export function isLid(grid: Grid, tx: number, ty: number) {
  if (tx < 1 || tx > grid.w - 2) return false;
  for (let y = 0; y < ty; y++) if (!isSolid(grid, tx, y)) return false;
  for (let y = ty + 1; y < grid.h; y++) if (!isSolid(grid, tx, y)) return true;
  return false;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const strips = new Map<string, HTMLCanvasElement>();
const MAX_STRIPS = 24;

/**
 * Tramado de alto `h`. El dibujo se repite cada cuatro columnas, así que se pinta una sola tira y el
 * resto es un patrón: cuesta lo mismo para cualquier ancho.
 */
export function dither(g: G, w: number, h: number, key: string, bandAt: (y: number) => { from: string; to: string; mix: number }) {
  const id = `${h}:${key}`;
  let strip = strips.get(id);
  if (!strip) {
    strip = keptCanvas();
    strip.width = 4;
    strip.height = Math.max(1, h);
    const s = strip.getContext("2d")!;
    for (let y = 0; y < h; y++) {
      const { from, to, mix } = bandAt(y);
      px(s, 0, y, from, 4, 1);
      for (let x = 0; x < 4; x++) if (mix > BAYER[(y & 3) * 4 + x] / 16) px(s, x, y, to);
    }
    if (strips.size >= MAX_STRIPS) strips.delete(strips.keys().next().value!);
    strips.set(id, strip);
  }
  g.fillStyle = g.createPattern(strip, "repeat")!;
  g.fillRect(0, 0, w, h);
}

/** Cielo en bandas con tramado, de arriba hacia abajo. `spread` muestra solo la primera parte de los colores. */
export function bands(g: G, w: number, h: number, colors: string[], spread = 1) {
  dither(g, w, h, `${colors.join()}:${spread}`, (y) => {
    const k = (y / h) * (colors.length - 1) * spread;
    const i = Math.min(colors.length - 2, Math.floor(k));
    return { from: colors[i], to: colors[i + 1], mix: k - i };
  });
}
