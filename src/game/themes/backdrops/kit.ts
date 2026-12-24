import type { ThemeId } from "@/game/levelTypes";
import { NEON, type Tint } from "@/game/palette";
import { hash } from "@/game/themes/kit";

/**
 * Un fondo tiene dos capas quietas, que se hornean, y una pasada viva que se dibuja encima cada cuadro.
 * Las quietas dan el lugar; la viva hace que parezca que ahí pasa algo aunque el jugador no haga nada.
 */

export type G = CanvasRenderingContext2D;
export type Layer = "far" | "near";

/** Lo que necesita la pasada viva. Las posiciones van en coordenadas de la capa lejana. */
export type Live = {
  g: G;
  /** Desplazamiento de la capa lejana y de la cercana, en píxeles. */
  far: number;
  near: number;
  /** Fila de la pantalla donde empieza la capa lejana, y su alto. */
  top: number;
  tall: number;
  w: number;
  h: number;
  t: number;
  /** Posición del robot en la pantalla. */
  hero: { x: number; y: number };
  powered: boolean;
};

export type Backdrop = {
  label: string;
  theme: ThemeId;
  paint: (g: G, w: number, h: number, seed: number, layer: Layer) => void;
  live?: (l: Live) => void;
};

export const TINTS: Tint[] = ["spark", "rose", "life", "gold", "ember"];
export const neonAt = (n: number) => NEON[TINTS[Math.floor(hash(n, 71) * TINTS.length) % TINTS.length]];

/** Reparte cosas cada tanto a lo largo de la capa: llama a `each` con las que entran en la pantalla. */
export function spread(l: Live, scroll: number, every: number, pad: number, each: (x: number, i: number) => void) {
  const from = Math.floor((scroll - pad) / every);
  const to = Math.ceil((scroll + l.w + pad) / every);
  for (let i = from; i <= to; i++) each(Math.round(i * every + hash(i, 33) * every * 0.5 - scroll), i);
}

/** Columna que se afina o se ensancha entre dos medidas, centrada en x. */
export function taper(g: G, x: number, y: number, h: number, w0: number, w1: number, color: string) {
  g.fillStyle = color;
  for (let i = 0; i < h; i++) {
    const w = Math.round(w0 + ((w1 - w0) * i) / h);
    g.fillRect(Math.round(x - w / 2), y + i, w, 1);
  }
}

export function disc(g: G, x: number, y: number, r: number, color: string, hole = 0) {
  g.fillStyle = color;
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j));
    const cut = Math.abs(j) < hole ? Math.floor(Math.sqrt(hole * hole - j * j)) : 0;
    if (!cut) g.fillRect(Math.round(x - half), Math.round(y + j), half * 2, 1);
    else {
      g.fillRect(Math.round(x - half), Math.round(y + j), half - cut, 1);
      g.fillRect(Math.round(x + cut), Math.round(y + j), half - cut, 1);
    }
  }
}

/** Cable que cuelga entre dos puntos. */
export function rope(g: G, x0: number, y0: number, x1: number, y1: number, sag: number, color: string, thick = 1) {
  g.fillStyle = color;
  const n = Math.max(1, Math.abs(Math.round(x1 - x0)));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    g.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag), 1, thick);
  }
}

/** Haz de luz con tramado, de arriba hacia abajo. */
export function shaft(g: G, x: number, y: number, h: number, w0: number, w1: number, lean: number, color: string, alpha: number) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  for (let i = 0; i < h; i += 2) {
    const k = i / h;
    const w = w0 + (w1 - w0) * k;
    g.fillRect(Math.round(x + lean * k - w / 2), Math.round(y + i), Math.round(w), 1);
  }
  g.globalAlpha = 1;
}
