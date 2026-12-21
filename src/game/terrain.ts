import { T_ONEWAY, T_SOLID, T_SPIKE, T_THORN, TILE, cellAt, type Grid, type LevelDef } from "@/game/levels";
import { PAL } from "@/game/palette";

/** Hornea el terreno estático y los fondos del nivel en canvases, una sola vez por nivel. */

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const MOOD_ACCENT: Record<LevelDef["mood"], [string, string]> = {
  ember: [PAL.emberDark, PAL.ember],
  spark: [PAL.sparkDark, PAL.spark],
  moss: [PAL.moss, PAL.mossLight],
  rose: [PAL.roseDark, PAL.rose],
};

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function drawSolid(g: CanvasRenderingContext2D, grid: Grid, tx: number, ty: number, mood: LevelDef["mood"]) {
  const x = tx * TILE;
  const y = ty * TILE;
  const up = cellAt(grid, tx, ty - 1) === T_SOLID;
  const down = cellAt(grid, tx, ty + 1) === T_SOLID || ty + 1 >= grid.h;
  const left = cellAt(grid, tx - 1, ty) === T_SOLID;
  const right = cellAt(grid, tx + 1, ty) === T_SOLID;
  const deep = up && cellAt(grid, tx, ty - 2) === T_SOLID && left && right;
  px(g, x, y, deep ? PAL.stoneDark : PAL.stone, TILE, TILE);
  for (let j = 0; j < TILE; j++) {
    const gy = y + j;
    const row = Math.floor(gy / 4);
    for (let i = 0; i < TILE; i++) {
      const gx = x + i;
      const mortar = gy % 4 === 3 || (gx + (row % 2) * 4) % 8 === 7;
      if (mortar) px(g, gx, gy, deep ? PAL.deep : PAL.stoneDark);
      else if (hash(gx, gy) > 0.93) px(g, gx, gy, deep ? PAL.stone : PAL.stoneLight);
    }
  }
  if (!up) {
    px(g, x, y, PAL.stoneEdge, TILE, 1);
    px(g, x, y + 1, PAL.stoneLight, TILE, 1);
    const [dark, light] = MOOD_ACCENT[mood];
    for (let i = 0; i < TILE; i++) {
      const h = hash(x + i, y * 3);
      if (h > 0.55) px(g, x + i, y - 1, dark);
      if (h > 0.82) px(g, x + i, y - 2, light);
      if (h > 0.72 && h < 0.8) px(g, x + i, y + 2, dark);
    }
  }
  if (!left) px(g, x, y + (up ? 0 : 1), PAL.stoneLight, 1, TILE - (up ? 0 : 1));
  if (!right) px(g, x + TILE - 1, y, PAL.deep, 1, TILE);
  if (!down) {
    px(g, x, y + TILE - 1, PAL.void, TILE, 1);
    if (hash(x, y) > 0.6) px(g, x + 2 + Math.floor(hash(y, x) * 4), y + TILE, PAL.stoneDark, 1, 2);
  }
}

function drawOneway(g: CanvasRenderingContext2D, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.ash, TILE, 1);
  px(g, x, y + 1, PAL.ashDark, TILE, 2);
  px(g, x, y + 3, PAL.void, TILE, 1);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x + 1, y + 4, PAL.ashDark, 1, 3);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + 6, y + 4, PAL.ashDark, 1, 3);
  if (hash(tx, ty) > 0.5) px(g, x + 3, y + 1, PAL.stoneDark);
}

function drawSpike(g: CanvasRenderingContext2D, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (const ox of [0, 4]) {
    px(g, x + ox + 1, y + 3, PAL.rose);
    px(g, x + ox + 1, y + 4, PAL.bone);
    px(g, x + ox + 2, y + 4, PAL.ash);
    px(g, x + ox + 1, y + 5, PAL.bone);
    px(g, x + ox + 2, y + 5, PAL.ash);
    px(g, x + ox, y + 6, PAL.ash, 1, 1);
    px(g, x + ox + 1, y + 6, PAL.bone);
    px(g, x + ox + 2, y + 6, PAL.ash, 2, 1);
    px(g, x + ox, y + 7, PAL.ashDark, 4, 1);
  }
}

function drawThorn(g: CanvasRenderingContext2D, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y + 1, PAL.void, TILE, 6);
  for (let i = 0; i < TILE; i++) {
    const wave = Math.round(Math.sin((x + i) * 0.9) * 1.5);
    px(g, x + i, y + 4 + wave, PAL.roseDark);
    px(g, x + i, y + 3 - wave, PAL.emberDeep);
  }
  for (let k = 0; k < 4; k++) {
    const hx = x + Math.floor(hash(tx * 7 + k, ty) * 8);
    const hy = y + Math.floor(hash(ty * 5 + k, tx) * 8);
    px(g, hx, hy, k % 2 ? PAL.rose : PAL.bone);
  }
}

export function bakeTiles(def: LevelDef, grid: Grid): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = def.w * TILE;
  c.height = def.h * TILE;
  const g = c.getContext("2d")!;
  for (let ty = 0; ty < grid.h; ty++) {
    for (let tx = 0; tx < grid.w; tx++) {
      const cell = cellAt(grid, tx, ty);
      if (cell === T_SOLID) drawSolid(g, grid, tx, ty, def.mood);
    }
  }
  for (let ty = 0; ty < grid.h; ty++) {
    for (let tx = 0; tx < grid.w; tx++) {
      const cell = cellAt(grid, tx, ty);
      if (cell === T_ONEWAY) drawOneway(g, tx, ty, grid);
      else if (cell === T_SPIKE) drawSpike(g, tx, ty);
      else if (cell === T_THORN) drawThorn(g, tx, ty);
    }
  }
  return c;
}

/** Ruinas de fondo. `factor` es el parallax: el canvas mide lo necesario para cubrir el nivel. */
export function bakeBackground(
  def: LevelDef,
  pxW: number,
  pxH: number,
  factor: number,
  layer: "far" | "near",
): HTMLCanvasElement {
  const view = 480;
  const w = Math.ceil(pxW * factor + view);
  const h = Math.ceil(pxH * factor + 300);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const [dark, light] = MOOD_ACCENT[def.mood];
  const seed = def.id * 101 + (layer === "far" ? 0 : 7);
  if (layer === "far") {
    for (let x = 0; x < w; x += 40 + Math.floor(hash(x, seed) * 30)) {
      const ph = 60 + Math.floor(hash(seed, x) * (h * 0.6));
      const pw = 10 + Math.floor(hash(x + 3, seed) * 14);
      const top = h - ph;
      px(g, x, top, PAL.night, pw, ph);
      px(g, x, top, PAL.deep, pw, 2);
      px(g, x - 2, top + 2, PAL.deep, pw + 4, 2);
      for (let wy = top + 10; wy < h - 10; wy += 14) {
        if (hash(x, wy + seed) > 0.7) px(g, x + Math.floor(pw / 2) - 1, wy, dark, 2, 3);
      }
      if (hash(x, seed + 9) > 0.55) {
        const aw = 26;
        for (let i = 0; i < aw; i++) {
          const ay = Math.round(Math.sqrt(Math.max(0, 1 - ((i - aw / 2) / (aw / 2)) ** 2)) * 8);
          px(g, x + pw + i, top + 10 - ay, PAL.night, 1, 3);
        }
      }
    }
  } else {
    for (let x = 0; x < w; x += 70 + Math.floor(hash(x, seed) * 60)) {
      const len = 20 + Math.floor(hash(seed, x) * 70);
      for (let y = 0; y < len; y += 3) {
        px(g, x, y, PAL.stoneDark, 2, 2);
        px(g, x + 1, y + 2, PAL.deep, 1, 1);
      }
      px(g, x - 1, len, light, 4, 2);
      px(g, x - 2, len + 2, dark, 6, 2);
    }
    for (let x = 0; x < w; x += 6) {
      const gh = Math.floor(hash(x, seed + 4) * 6);
      px(g, x, h - gh, PAL.night, 6, gh);
    }
  }
  return c;
}
