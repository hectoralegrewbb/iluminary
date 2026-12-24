import { T_ONEWAY, T_SOLID, T_SPIKE, T_THORN, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { PAL } from "@/game/palette";

/** Hornea la ciudad destruida (terreno y fondos) en canvases, una sola vez por nivel. */

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

const isSolid = (grid: Grid, tx: number, ty: number) => cellAt(grid, tx, ty) === T_SOLID;

/** Hormigón con grietas, parches de ladrillo y hierros oxidados en los bordes. */
function drawSolid(g: CanvasRenderingContext2D, grid: Grid, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  const up = isSolid(grid, tx, ty - 1);
  const down = isSolid(grid, tx, ty + 1) || ty + 1 >= grid.h;
  const left = isSolid(grid, tx - 1, ty);
  const right = isSolid(grid, tx + 1, ty);
  const deep = up && isSolid(grid, tx, ty - 2) && left && right;
  const brickZone = hash(Math.floor(tx / 3), Math.floor(ty / 2)) > 0.72;
  if (brickZone && !deep) {
    px(g, x, y, PAL.brick, TILE, TILE);
    for (let j = 0; j < TILE; j++) {
      const gy = y + j;
      const row = Math.floor(gy / 3);
      for (let i = 0; i < TILE; i++) {
        const gx = x + i;
        if (gy % 3 === 2 || (gx + (row % 2) * 3) % 6 === 5) px(g, gx, gy, PAL.stoneDark);
        else if (hash(gx, gy) > 0.85) px(g, gx, gy, PAL.brickLight);
      }
    }
  } else {
    px(g, x, y, deep ? PAL.stoneDark : PAL.stone, TILE, TILE);
    for (let j = 0; j < TILE; j++) {
      for (let i = 0; i < TILE; i++) {
        const gx = x + i;
        const gy = y + j;
        const n = hash(gx, gy);
        if (gx % 16 === 15 || gy % 16 === 15) px(g, gx, gy, deep ? PAL.deep : PAL.stoneDark);
        else if (n > 0.95) px(g, gx, gy, deep ? PAL.stone : PAL.stoneLight);
        else if (n < 0.04) px(g, gx, gy, deep ? PAL.night : PAL.stoneDark);
      }
    }
    if (hash(tx * 3, ty * 5) > 0.7) {
      let cx = x + Math.floor(hash(tx, ty) * 6);
      for (let j = 0; j < TILE; j++) {
        px(g, cx, y + j, PAL.deep);
        cx += hash(tx + j, ty) > 0.5 ? 1 : 0;
      }
    }
  }
  if (!up) {
    for (let i = 0; i < TILE; i++) {
      const bite = hash(x + i, y * 7) > 0.82;
      if (bite) {
        px(g, x + i, y, PAL.void);
        px(g, x + i, y + 1, PAL.stoneLight);
      } else {
        px(g, x + i, y, PAL.stoneEdge);
        px(g, x + i, y + 1, PAL.stoneLight);
      }
      const h = hash(x + i, y * 3);
      if (h > 0.86) px(g, x + i, y - 1, PAL.ashDark);
      if (h > 0.96) px(g, x + i, y - 2, PAL.ash);
    }
    if (hash(tx, ty * 11) > 0.9) {
      const rx = x + 2 + Math.floor(hash(ty, tx) * 4);
      px(g, rx, y - 4, PAL.rust, 1, 4);
      px(g, rx, y - 5, PAL.rustLight);
    }
  }
  if (!left) {
    px(g, x, y + (up ? 0 : 1), PAL.stoneLight, 1, TILE - (up ? 0 : 1));
    if (hash(tx * 5, ty) > 0.85) px(g, x - 3, y + 3, PAL.rust, 3, 1);
  }
  if (!right) {
    px(g, x + TILE - 1, y, PAL.deep, 1, TILE);
    if (hash(tx, ty * 5) > 0.85) px(g, x + TILE, y + 4, PAL.rust, 3, 1);
  }
  if (!down) {
    px(g, x, y + TILE - 1, PAL.void, TILE, 1);
    if (hash(x, y) > 0.7) px(g, x + 2 + Math.floor(hash(y, x) * 4), y + TILE, PAL.rust, 1, 2 + Math.floor(hash(x, y + 1) * 3));
  }
}

/** Viga de acero oxidada: plataforma fina. */
function drawGirder(g: CanvasRenderingContext2D, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.rustLight, TILE, 1);
  px(g, x, y + 1, PAL.rust, TILE, 2);
  px(g, x, y + 3, PAL.void, TILE, 1);
  px(g, x + 3, y + 1, PAL.emberDeep, 2, 1);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, PAL.void, 1, 4);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y, PAL.void, 1, 4);
}

/** Cable pelado en el piso: el cobre asoma y chispea (las chispas se dibujan aparte). */
function drawCable(g: CanvasRenderingContext2D, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let i = 0; i < TILE; i++) {
    const wy = y + 6 + Math.round(Math.sin((x + i) * 0.7));
    px(g, x + i, wy, PAL.void);
    px(g, x + i, wy - 1, PAL.ashDark);
  }
  for (const ox of [1, 5]) {
    px(g, x + ox, y + 3, PAL.copper, 1, 2);
    px(g, x + ox + 1, y + 2, PAL.emberLight);
    px(g, x + ox - 1, y + 5, PAL.ashDark);
  }
}

/** Maraña de cables colgando: bloque que lastima por todos lados. */
function drawTangle(g: CanvasRenderingContext2D, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < TILE; i++) {
      const wy = y + 2 + k * 2 + Math.round(Math.sin((x + i) * (0.6 + k * 0.3) + k) * 1.5);
      px(g, x + i, wy, k === 1 ? PAL.ashDark : PAL.void);
    }
  }
  for (let k = 0; k < 3; k++) px(g, x + Math.floor(hash(tx * 7 + k, ty) * 8), y + Math.floor(hash(ty * 5 + k, tx) * 8), PAL.copper);
}

export function bakeTiles(def: LevelDef, grid: Grid): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = def.w * TILE;
  c.height = def.h * TILE;
  drawTiles(c.getContext("2d")!, grid, 0, 0, grid.w, grid.h);
  return c;
}

/** Dibuja las casillas de una zona. El editor la usa para rehacer solo lo que cambió. */
export function drawTiles(g: CanvasRenderingContext2D, grid: Grid, x0: number, y0: number, x1: number, y1: number) {
  for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) if (isSolid(grid, tx, ty)) drawSolid(g, grid, tx, ty);
  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      const cell = cellAt(grid, tx, ty);
      if (cell === T_ONEWAY) drawGirder(g, tx, ty, grid);
      else if (cell === T_SPIKE) drawCable(g, tx, ty);
      else if (cell === T_THORN) drawTangle(g, tx, ty);
    }
  }
}

/** Edificios caídos al fondo y, en la capa cercana, cables colgando y el techo de escombros. */
export function bakeBackground(def: LevelDef, pxW: number, pxH: number, factor: number, layer: "far" | "near"): HTMLCanvasElement {
  const w = Math.ceil(pxW * factor + 480);
  const h = Math.ceil(pxH * factor + 300);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const seed = def.id * 101 + (layer === "far" ? 0 : 7);
  if (layer === "far") {
    for (let x = -10; x < w; x += 34 + Math.floor(hash(x, seed) * 40)) {
      const bw = 22 + Math.floor(hash(x + 3, seed) * 26);
      const bh = 50 + Math.floor(hash(seed, x) * (h * 0.55));
      const lean = Math.floor((hash(x, seed + 5) - 0.5) * 10);
      const top = h - bh;
      for (let y = top; y < h; y++) px(g, x + Math.round((lean * (h - y)) / bh), y, PAL.night, bw, 1);
      for (let i = 0; i < bw; i++) px(g, x + lean + i, top, PAL.void, 1, Math.floor(hash(x + i, seed + 2) * 8));
      for (let wy = top + 10; wy < h - 6; wy += 7) {
        const off = Math.round((lean * (h - wy)) / bh);
        for (let wx = 3; wx < bw - 3; wx += 5) {
          const r = hash(x + wx, wy + seed);
          if (r > 0.55) px(g, x + off + wx, wy, r > 0.97 ? PAL.emberDeep : PAL.deep, 2, 3);
        }
      }
    }
  } else {
    for (let x = 0; x < w; x += 2) {
      const sag = 10 + Math.floor(hash(Math.floor(x / 14), seed) * 26) + Math.round(Math.sin(x * 0.07) * 4);
      px(g, x, 0, PAL.night, 2, sag);
      px(g, x, sag, hash(x, seed) > 0.6 ? PAL.stoneDark : PAL.deep, 2, 1);
    }
    for (let x = 0; x < w; x += 50 + Math.floor(hash(x, seed) * 70)) {
      const len = 30 + Math.floor(hash(seed, x) * 80);
      const span = 20 + Math.floor(hash(x, seed + 1) * 40);
      for (let i = 0; i <= span; i++) px(g, x + i, 20 + Math.round(Math.sin((i / span) * Math.PI) * len * 0.4), PAL.deep);
      if (hash(x, seed + 3) > 0.5) {
        px(g, x + span, 24, PAL.deep, 1, len);
        px(g, x + span - 1, 24 + len, PAL.rust, 3, 2);
      }
    }
    for (let x = 0; x < w; x += 4) {
      const gh = Math.floor(hash(x, seed + 4) * 8);
      px(g, x, h - gh, PAL.night, 4, gh);
    }
  }
  return c;
}
