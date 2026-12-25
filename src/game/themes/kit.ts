import type { KindOf } from "@/game/elements";
import { T_SOLID, cellAt, type Grid, type ThemeId } from "@/game/levelTypes";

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

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Cielo en bandas con tramado, de arriba hacia abajo. */
export function bands(g: G, w: number, h: number, colors: string[]) {
  for (let y = 0; y < h; y++) {
    const k = (y / h) * (colors.length - 1);
    const i = Math.min(colors.length - 2, Math.floor(k));
    px(g, 0, y, colors[i], w, 1);
    g.fillStyle = colors[i + 1];
    for (let x = 0; x < w; x++) if (k - i > BAYER[(y & 3) * 4 + (x & 3)] / 16) g.fillRect(x, y, 1, 1);
  }
}
