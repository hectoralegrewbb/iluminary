import { dot, rand, type Frame } from "@/game/decor/kit";
import { repaintedCanvas } from "@/game/keptCanvas";
import { T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { MIDS } from "@/game/places/mids";
import { hash } from "@/game/themes/kit";

/**
 * Lo que sostiene las plataformas: columnas, cables, propulsores, paredes del fondo, troncos y ramas.
 * Se dibuja detrás de todo y se mueve con el nivel. Sale solo de las casillas, así que también aparece
 * en los niveles del editor. Va en tonos muy bajos para que nadie intente pisarlo.
 */

type G = CanvasRenderingContext2D;
type Under = { x0: number; x1: number; y: number; gap: number; oneway: boolean };
export type Jet = { x: number; y: number; w: number };

/** Partes de abajo de cada plataforma y cuánto aire tienen hasta lo próximo. */
export function undersides(grid: Grid): Under[] {
  const out: Under[] = [];
  const body = (x: number, y: number) => [T_SOLID, T_ONEWAY].includes(cellAt(grid, x, y));
  for (let y = 1; y < grid.h; y++) {
    for (let x = 1; x < grid.w - 1; x++) {
      if (!body(x, y) || body(x, y + 1)) continue;
      const kind = cellAt(grid, x, y);
      let end = x;
      while (end + 1 < grid.w - 1 && cellAt(grid, end + 1, y) === kind && !body(end + 1, y + 1)) end++;
      const mid = (x + end) >> 1;
      let gap = 0;
      while (y + 1 + gap < grid.h && !body(mid, y + 1 + gap)) gap++;
      if (y + 1 + gap >= grid.h) gap = 999;
      out.push({ x0: x, x1: end, y, gap, oneway: kind === T_ONEWAY });
      x = end;
    }
  }
  return out;
}

/** Casillas de aire que están adentro de algo: con techo y piso cerca. */
export function indoors(grid: Grid): Uint8Array {
  const mask = new Uint8Array(grid.w * grid.h);
  for (let x = 0; x < grid.w; x++) {
    let top = -1;
    for (let y = 0; y < grid.h; y++) {
      if (cellAt(grid, x, y) !== T_SOLID) continue;
      if (top >= 0 && y - top > 1 && y - top < 26) for (let k = top + 1; k < y; k++) mask[k * grid.w + x] = 1;
      top = y;
    }
  }
  return mask;
}

/** Pared del fondo de un lugar cerrado. */
export function wall(g: G, grid: Grid, mask: Uint8Array, seed: number, paint: (x: number, y: number, tx: number, ty: number, seed: number) => void) {
  for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) if (mask[ty * grid.w + tx]) paint(tx * TILE, ty * TILE, tx, ty, seed);
  // borde deshilachado contra el afuera
  g.fillStyle = "#04050c";
  for (let ty = 0; ty < grid.h; ty++) {
    for (let tx = 1; tx < grid.w - 1; tx++) {
      if (!mask[ty * grid.w + tx]) continue;
      if (!mask[ty * grid.w + tx - 1] && cellAt(grid, tx - 1, ty) !== T_SOLID) g.fillRect(tx * TILE, ty * TILE, 2, TILE);
      if (!mask[ty * grid.w + tx + 1] && cellAt(grid, tx + 1, ty) !== T_SOLID) g.fillRect(tx * TILE + 6, ty * TILE, 2, TILE);
    }
  }
}

const STEEL = "#0b0f22";
const STEEL_EDGE = "#1a2142";

function lattice(g: G, x: number, y0: number, y1: number, w: number) {
  dot(g, x, y0, STEEL, 3, y1 - y0);
  dot(g, x + w - 3, y0, STEEL, 3, y1 - y0);
  dot(g, x, y0, STEEL_EDGE, 1, y1 - y0);
  for (let y = y0; y < y1; y += 2) {
    const k = (y - y0) % ((w - 4) * 2);
    dot(g, x + 1 + (k < w - 4 ? k : (w - 4) * 2 - k), y, STEEL, 2, 2);
  }
  for (let y = y0 + 20; y < y1; y += 48) {
    dot(g, x - 3, y, STEEL, w + 6, 5);
    dot(g, x - 3, y, STEEL_EDGE, w + 6, 1);
  }
}

function cityMid(g: G, def: LevelDef, grid: Grid, jets: Jet[]) {
  const H = grid.h * TILE;
  const seed = def.id * 17;
  wall(g, grid, indoors(grid), seed, (x, y, tx, ty) => {
    // paneles de 6 x 5 con juntas, rejillas y ventanas que dejan ver el fondo
    const px = Math.floor(tx / 6), py = Math.floor(ty / 5);
    const v = hash(px + seed, py);
    const ix = tx % 6, iy = ty % 5;
    if (v > 0.8 && ix > 0 && ix < 5 && iy > 0 && iy < 4) {
      if (ix === 1) dot(g, x, y, STEEL_EDGE, 1, TILE);
      if (iy === 1) dot(g, x, y, STEEL_EDGE, TILE, 1);
      return;
    }
    dot(g, x, y, v > 0.5 ? "#0b0f22" : "#0d1228", TILE, TILE);
    if (ix === 0) dot(g, x, y, "#060818", 1, TILE);
    if (iy === 0) dot(g, x, y, "#060818", TILE, 1);
    if (ix === 0 && iy === 0) dot(g, x + 2, y + 2, STEEL_EDGE);
    if (v < 0.14 && ix > 0 && ix < 5 && iy > 0 && iy < 4) for (let k = 1; k < 8; k += 3) dot(g, x, y + k, "#060818", TILE, 1);
    if (v > 0.3 && v < 0.42 && iy === 2) {
      dot(g, x, y + 1, "#060818", TILE, 5);
      dot(g, x, y + 2, STEEL_EDGE, TILE, 1);
    }
    if (v > 0.6 && v < 0.68 && ix === 2 && iy > 0) {
      const n = NEON[(["spark", "rose", "life", "gold"] as const)[Math.floor(hash(px, py + 3) * 4)]];
      if (hash(tx, ty) > 0.4) dot(g, x + 3, y + 2, n[0], 2, 3);
    }
  });
  const list = undersides(grid).filter((u) => !u.oneway && u.gap > 5 && u.x1 - u.x0 >= 2);
  for (const u of list) {
    const x0 = u.x0 * TILE, x1 = (u.x1 + 1) * TILE, y = (u.y + 1) * TILE;
    const w = x1 - x0;
    const v = hash(u.x0 + seed, u.y);
    if (u.gap === 999 && v < 0.62) {
      const n = Math.max(1, Math.round(w / 90));
      for (let i = 0; i < n; i++) {
        const cx = x0 + (w * (i + 0.5)) / n;
        jets.push({ x: Math.round(cx), y, w: Math.min(12, Math.round(w / 3)) });
        dot(g, cx - 9, y, STEEL, 18, 3);
        dot(g, cx - 6, y + 3, STEEL, 12, 3);
      }
    } else lattice(g, Math.round((x0 + x1) / 2 - 8), y, u.gap === 999 ? H : y + u.gap * TILE, 16);
    // tripas que cuelgan
    for (let k = 0; k < w / 26; k++) {
      const cx = x0 + 6 + hash(k, u.x0) * (w - 12);
      const len = 5 + hash(u.x0, k) * 22;
      for (let j = 0; j < len; j++) dot(g, cx + Math.sin(j * 0.2 + k) * 1.5, y + j, STEEL_EDGE);
      if (hash(k, 9) > 0.5) dot(g, cx - 1, y + len, NEON.spark[0], 3, 2);
    }
  }
  // cables de una plataforma a la siguiente
  const tops = [...list].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i + 1 < tops.length; i++) {
    const a = tops[i];
    const b = tops.slice(i + 1).find((c) => c.x0 > a.x1);
    if (!b || b.x0 - a.x1 > 22 || Math.abs(a.y - b.y) > 14) continue;
    const ax = (a.x1 + 1) * TILE, ay = a.y * TILE + 4, bx = b.x0 * TILE, by = b.y * TILE + 4;
    for (let c = 0; c < 2; c++) {
      for (let k = 0; k <= bx - ax; k++) {
        const u = k / Math.max(1, bx - ax);
        dot(g, ax + k, ay + (by - ay) * u + Math.sin(u * Math.PI) * (18 + c * 11), c ? STEEL : STEEL_EDGE, 1, c ? 2 : 1);
      }
    }
  }
}

const WOOD = "#07161a";
const WOOD_EDGE = "#0f2a2c";

function forestMid(g: G, def: LevelDef, grid: Grid) {
  const seed = def.id * 17;
  const H = grid.h * TILE;
  wall(g, grid, indoors(grid), seed, (x, y, tx, ty) => {
    dot(g, x, y, hash(tx >> 1, ty >> 1) > 0.5 ? "#061013" : "#071317", TILE, TILE);
    if (hash(tx, ty + seed) > 0.86) dot(g, x + 1, y + 3, WOOD_EDGE, 5, 3);
    const r = Math.sin(tx * 0.7 + ty * 0.35 + seed) + Math.sin(ty * 0.22 + tx * 0.1);
    if (Math.abs(r) < 0.16) dot(g, x + 2, y, WOOD_EDGE, 3, TILE);
    if (hash(ty, tx + seed) > 0.985) dot(g, x + 3, y + 3, PAL.mossGlowDark, 2, 1);
  });
  // cada rama sale de un tronco
  for (const u of undersides(grid)) {
    if (!u.oneway || u.gap < 3) continue;
    const mid = ((u.x0 + u.x1 + 1) / 2) * TILE;
    const side = hash(u.x0, u.y) > 0.5 ? 1 : -1;
    const tx = mid + side * ((u.x1 - u.x0 + 1) * TILE * 0.5 + 10);
    const y = u.y * TILE;
    const foot = u.gap === 999 ? H : y + (u.gap + 1) * TILE;
    for (let j = y - 50; j < foot + 10; j++) {
      const k = Math.max(0, j - foot + 40) * 0.25;
      dot(g, tx - 6 - k + Math.sin(j * 0.04 + u.x0) * 2, j, WOOD, 12 + k * 2, 1);
      dot(g, tx - 6 - k + Math.sin(j * 0.04 + u.x0) * 2, j, WOOD_EDGE, 1, 1);
    }
    for (let i = 0; i < 26; i++) dot(g, tx - (side * i * (Math.abs(tx - mid) + 20)) / 26, y + 16 - i * 0.55, WOOD, 6, 5);
    for (let i = 0; i < 40; i++) dot(g, tx + (rand(i + u.x0) - 0.5) * 56, y - 60 + (rand(i + 50 + u.x0) - 0.5) * 26, i % 5 ? WOOD : WOOD_EDGE, 7, 5);
  }
}

export function bakeMid(def: LevelDef, grid: Grid): { mid: HTMLCanvasElement | null; jets: Jet[] } {
  const theme = def.theme ?? "ruins";
  const jets: Jet[] = [];
  const mid = MIDS[theme];
  if (!mid && theme !== "city" && theme !== "forest") return { mid: null, jets };
  const c = repaintedCanvas(def.w * TILE, def.h * TILE, (g) => {
    // si se vuelve a pintar, los propulsores ya están anotados
    jets.length = 0;
    if (theme === "city") cityMid(g, def, grid, jets);
    else if (mid) mid(g, def, grid);
    else forestMid(g, def, grid);
  });
  return { mid: c, jets };
}

/** Propulsores que mantienen la plataforma en el aire. */
export function drawJets(f: Frame, jets: Jet[]) {
  for (const j of jets) {
    const x = Math.round(j.x - f.camX);
    const y = Math.round(j.y - f.camY);
    if (x < -20 || x > f.w + 20 || y < -50 || y > f.h + 10) continue;
    const len = 13 + Math.sin(f.t * 17 + j.x) * 2 + Math.sin(f.t * 3.1 + j.x) * 3;
    for (let i = 0; i < len; i++) {
      const k = i / len;
      const w = Math.max(1, Math.round(j.w * (1 - k) * 0.8));
      if ((i + Math.floor(f.t * 40)) % 4 === 0) continue;
      dot(f.g, x - w / 2, y + 6 + i, k < 0.25 ? NEON.spark[3] : k < 0.6 ? NEON.spark[1] : NEON.spark[0], w, 1);
    }
  }
}

export const jetLights = (jets: Jet[]): Light[] => jets.map((j) => ({ x: j.x, y: j.y + 9, r: 22, a: 0.45, tint: "spark" }));
