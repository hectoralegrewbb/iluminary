import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { NEON, PAL } from "@/game/palette";
import { hash, isSolid, px, type Theme } from "@/game/themes/kit";

/** Etapa 3: el bosque que creció sin sol. Raíces, musgo que brilla y troncos enormes. */

type G = CanvasRenderingContext2D;
const VIOLET: [string, string] = [PAL.violetDark, PAL.violet];

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  const up = isSolid(grid, tx, ty - 1);
  const down = isSolid(grid, tx, ty + 1) || ty + 1 >= grid.h;
  const left = isSolid(grid, tx - 1, ty);
  const right = isSolid(grid, tx + 1, ty);
  const deep = up && isSolid(grid, tx, ty - 2) && left && right;
  px(g, x, y, deep ? PAL.barkDeep : PAL.barkDark, TILE, TILE);
  for (let j = 0; j < TILE; j++) {
    for (let i = 0; i < TILE; i++) {
      const gx = x + i;
      const gy = y + j;
      // vetas de raíz que cruzan de casilla en casilla
      const vein = Math.sin(gx * 0.21 + Math.sin(gy * 0.16) * 2.4) + Math.sin(gy * 0.33 + gx * 0.05);
      if (vein > 1.62) px(g, gx, gy, deep ? PAL.barkDark : PAL.bark);
      else if (vein < -1.7) px(g, gx, gy, PAL.barkVoid);
      else if (hash(gx, gy) > 0.975) px(g, gx, gy, deep ? PAL.barkDark : PAL.barkLight);
    }
  }
  if (deep && hash(tx * 3, ty * 7) > 0.95) px(g, x + 3, y + 3, PAL.mossGlowDark, 2, 1);
  if (!up) {
    for (let i = 0; i < TILE; i++) {
      const h = hash(x + i, y);
      const tuft = h > 0.55 ? 1 + Math.floor(h * 3) : 0;
      px(g, x + i, y, PAL.mossGlowDark, 1, 2);
      px(g, x + i, y + 2, PAL.barkLight, 1, h > 0.4 ? 2 : 1);
      if (tuft) px(g, x + i, y - tuft, PAL.mossGlowDark, 1, tuft);
      if (h > 0.9) px(g, x + i, y - tuft - 1, PAL.mossGlow);
    }
  }
  if (!left) px(g, x, y + 1, PAL.barkLight, 1, TILE - 1);
  if (!right) px(g, x + TILE - 1, y + 1, PAL.barkVoid, 1, TILE - 1);
  if (!down) {
    px(g, x, y + TILE - 1, PAL.barkVoid, TILE, 1);
    if (hash(x, y) > 0.45) px(g, x + Math.floor(hash(y, x) * 7), y + TILE, PAL.bark, 1, 2 + Math.floor(hash(x, y + 1) * 7));
  }
}

/** Rama finita. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let i = 0; i < TILE; i++) {
    const thick = 2 + Math.round(Math.sin((x + i) * 0.4) * 0.6);
    px(g, x + i, y, PAL.mossGlowDark);
    px(g, x + i, y + 1, PAL.barkLight, 1, thick - 1);
    px(g, x + i, y + thick, PAL.barkVoid);
  }
  if (hash(tx, ty) > 0.5) px(g, x + 3, y + 3, PAL.mossGlowDark, 1, 3);
  if (hash(tx, ty) > 0.8) px(g, x + 3, y + 6, PAL.mossGlow);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y - 1, PAL.mossGlow, 1, 2);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y - 1, PAL.mossGlow, 1, 2);
}

/** Espinas de punta violeta. */
function drawSpike(g: G, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y + 7, PAL.barkDark, TILE, 1);
  for (const [o, h] of [[1, 5], [4, 4], [6, 5]] as const) {
    px(g, x + o, y + TILE - h, VIOLET[0], 1, h);
    px(g, x + o, y + TILE - h, VIOLET[1], 1, 2);
    px(g, x + o - 1, y + 6, VIOLET[0], 1, 2);
  }
}

/** Zarza enredada. */
function drawThorn(g: G, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < TILE; i++) {
      const wy = y + 1 + k * 3 + Math.round(Math.sin((x + i) * (0.5 + k * 0.2) + k * 2 + ty) * 1.6);
      px(g, x + i, wy, k === 1 ? PAL.barkLight : VIOLET[0]);
      if ((x + i + k * 3) % 5 === 0) px(g, x + i, wy - 1, VIOLET[1]);
    }
  }
}

function drawBack(g: G, w: number, h: number, seed: number, layer: "far" | "near") {
  if (layer === "far") {
    px(g, 0, 0, PAL.barkVoid, w, h);
    for (let x = -20; x < w; x += 30 + Math.floor(hash(x, seed) * 34)) {
      const tw = 10 + Math.floor(hash(x + 3, seed) * 22);
      const tone = hash(x, 5) > 0.5 ? PAL.barkDeep : "#0c2126";
      for (let y = 0; y < h; y++) {
        const flare = Math.max(0, y - h + 34) * 0.45 + Math.max(0, 46 - y) * 0.3;
        px(g, Math.round(x + Math.sin(y * 0.03 + x) * 2 - flare), y, tone, Math.round(tw + flare * 2), 1);
      }
      // hongos en repisa y vetas de luz en la corteza
      for (let y = 40; y < h - 20; y += 26 + Math.floor(hash(x, y) * 30)) {
        const n = NEON[hash(y, x) > 0.5 ? "life" : "spark"];
        const side = hash(x + y, 2) > 0.5;
        px(g, side ? x + tw - 1 : x - 5, y, n[1], 7, 1);
        px(g, side ? x + tw : x - 4, y - 1, n[0], 5, 1);
        px(g, side ? x + tw + 1 : x - 3, y + 1, n[0], 3, 2);
        if (hash(y, 8) > 0.6) for (let i = 0; i < 7; i++) px(g, x + 3 + Math.round(Math.sin(i) * 1.5), y + 8 + i, PAL.mossGlowDark);
      }
    }
    for (let i = 0; i < w / 5; i++) px(g, Math.floor(hash(i, seed + 7) * w), Math.floor(hash(seed + 7, i) * h), [PAL.mossGlowDark, VIOLET[0], NEON.spark[0]][i % 3]);
    return;
  }
  // copas y lianas
  for (let x = 0; x < w; x += 2) {
    const d = 12 + Math.floor(hash(Math.floor(x / 10), seed) * 22) + Math.round(Math.sin(x * 0.08) * 6);
    px(g, x, 0, "#08161a", 2, d);
    if (hash(x, seed) > 0.8) px(g, x, d, PAL.barkDark, 2, 2);
  }
  for (let x = 6; x < w; x += 22 + Math.floor(hash(x, seed + 1) * 40)) {
    const len = 30 + Math.floor(hash(seed, x) * 90);
    for (let y = 0; y < len; y++) px(g, Math.round(x + Math.sin(y * 0.06 + x) * 3), 14 + y, PAL.barkDark);
    if (hash(x, 3) > 0.4) px(g, Math.round(x + Math.sin(len * 0.06 + x) * 3) - 1, 14 + len, hash(x, 4) > 0.5 ? VIOLET[0] : PAL.mossGlowDark, 3, 3);
  }
  for (let x = 0; x < w; x += 3) {
    const fh = Math.floor(hash(x, seed + 4) * 16) + Math.round(Math.sin(x * 0.1) * 5) + 8;
    px(g, x, h - fh, "#08161a", 3, fh);
    if (hash(x, 9) > 0.93) px(g, x + 1, h - fh - 2, PAL.mossGlowDark, 1, 2);
  }
}

export const forest: Theme = {
  id: "forest",
  light: 0.3,
  safe: false,
  drawSolid,
  drawGirder,
  drawSpike,
  drawThorn,
  drawBack,
  wild: ["bell", "coral", "lure", "bell", "coral", "mushroom", "fern"],
  critters: ["snail", "mouse"],
  hangs: "vine",
  floats: "jelly",
  lamp: "bloom",
  spark: PAL.violet,
  motes: [PAL.mossGlow, PAL.violet, PAL.barkLight],
  skin: {
    mover: [PAL.mossGlow, PAL.mossGlowDark, PAL.barkDark],
    crumble: [NEON.life[2], PAL.barkLight, PAL.barkDark],
    spring: [NEON.rose[2], NEON.rose[1]],
    curtain: [PAL.violetDark, PAL.barkDeep, PAL.barkVoid, PAL.violet],
    beacon: [PAL.mossGlow, PAL.mossGlowDark, PAL.barkLight],
    gate: [PAL.barkLight, PAL.bark, PAL.barkDark],
  },
};
