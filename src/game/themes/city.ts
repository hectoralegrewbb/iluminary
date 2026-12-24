import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { NEON, PAL, type Tint } from "@/game/palette";
import { bands, hash, isSolid, px, type Theme } from "@/game/themes/kit";

/** Etapa 2: la ciudad aérea. Casco liso, juntas rectas y tiras de neón. Todo limpio, nada vivo. */

type G = CanvasRenderingContext2D;
const TINTS: Tint[] = ["spark", "rose", "life", "gold", "ember"];

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  const up = isSolid(grid, tx, ty - 1);
  const down = isSolid(grid, tx, ty + 1) || ty + 1 >= grid.h;
  const left = isSolid(grid, tx - 1, ty);
  const right = isSolid(grid, tx + 1, ty);
  const deep = up && isSolid(grid, tx, ty - 2) && left && right;
  // placas de 4 x 2 casillas, corridas fila por medio
  const row = Math.floor(ty / 2);
  const shift = (row % 2) * 2;
  const plate = hash(Math.floor((tx + shift) / 4), row);
  px(g, x, y, deep ? PAL.hullDeep : plate > 0.6 ? PAL.hull : PAL.hullDark, TILE, TILE);
  const seam = deep ? PAL.hullVoid : PAL.hullDeep;
  if ((tx + shift) % 4 === 0) px(g, x, y, seam, 1, TILE);
  if (ty % 2 === 0) px(g, x, y, seam, TILE, 1);
  if (!deep && (tx + shift) % 4 === 0 && ty % 2 === 0) px(g, x + 2, y + 2, PAL.hullLight);
  if (!deep && (tx + shift) % 4 === 3 && ty % 2 === 1) px(g, x + 5, y + 5, PAL.hullLight);
  if (plate > 0.86 && !deep) for (let i = 1; i < 4; i++) px(g, x + 1, y + i * 2, PAL.hullVoid, 6, 1);
  if (deep && hash(Math.floor(tx / 5), Math.floor(ty / 7)) > 0.72 && tx % 5 === 2) {
    // conducto: una vena de luz por adentro del casco
    px(g, x + 3, y, PAL.hullVoid, 3, TILE);
    px(g, x + 4, y + (ty % 2) * 3, NEON[TINTS[Math.floor(hash(tx, 3) * 5)]][1], 1, 3);
  }
  if (!up) {
    px(g, x, y, PAL.hullEdge, TILE, 1);
    px(g, x, y + 1, PAL.hullLight, TILE, 1);
    const run = Math.floor(tx / 9);
    if (hash(run, ty) > 0.35 && tx % 9 !== 0) {
      const n = NEON[TINTS[Math.floor(hash(run, ty + 5) * 5)]];
      px(g, x, y + 3, n[1], TILE, 1);
      if (hash(tx, ty) > 0.5) px(g, x + 2, y + 3, n[2], 3, 1);
    }
  }
  if (!left) px(g, x, y, PAL.hullLight, 1, TILE);
  if (!right) px(g, x + TILE - 1, y, PAL.hullVoid, 1, TILE);
  if (!down) {
    px(g, x, y + TILE - 2, PAL.hullDeep, TILE, 1);
    px(g, x, y + TILE - 1, PAL.hullVoid, TILE, 1);
    if (tx % 6 === 1) px(g, x + 2, y + TILE - 1, NEON.spark[2], 4, 1);
  }
}

/** Pasarela de rejilla con borde encendido. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.hullEdge, TILE, 1);
  px(g, x, y + 1, PAL.hullDark, TILE, 2);
  for (let i = 0; i < TILE; i += 2) px(g, x + i, y + 1, PAL.hullLight, 1, 2);
  px(g, x, y + 3, PAL.hullVoid, TILE, 1);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, NEON.gold[2], 2, 3);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 2, y, NEON.gold[2], 2, 3);
}

/** Bobinas de descarga en el piso. */
function drawSpike(g: G, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y + 7, PAL.hullVoid, TILE, 1);
  for (const o of [1, 5]) {
    px(g, x + o - 1, y + 6, PAL.hullDark, 4, 1);
    px(g, x + o, y + 4, PAL.hullLight, 2, 2);
    px(g, x + o, y + 3, NEON.rose[2], 2, 1);
  }
}

/** Haz de cables con corriente. */
function drawThorn(g: G, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < TILE; i++) px(g, x + i, y + 1 + k * 3 + Math.round(Math.sin((x + i) * 0.5 + k * 2) * 1.2), k === 1 ? NEON.rose[0] : PAL.hullVoid, 1, 2);
  }
  for (let k = 0; k < 3; k++) px(g, x + Math.floor(hash(tx * 7 + k, ty) * 8), y + Math.floor(hash(ty * 5 + k, tx) * 8), NEON.rose[k ? 1 : 2]);
}

/** Torre flotante: ventanas que no son ventanas, sino hileras de cápsulas. */
function tower(g: G, x: number, y: number, w: number, h: number, seed: number) {
  px(g, x, y, PAL.hullDeep, w, h);
  px(g, x, y, PAL.hullDark, w, 1);
  px(g, x + w - 1, y, PAL.hullVoid, 1, h);
  // quilla y propulsores
  for (let i = 1; i < w / 3; i++) px(g, x + i, y + h + i - 1, PAL.hullDeep, w - i * 2, 1);
  const glow = NEON[TINTS[Math.floor(hash(seed, 9) * 5)]];
  px(g, x + Math.floor(w / 2) - 2, y + h + Math.floor(w / 3), glow[1], 4, 2);
  px(g, x + Math.floor(w / 2) - 1, y + h + Math.floor(w / 3) + 2, glow[2], 2, 5);
  for (let wy = y + 5; wy < y + h - 5; wy += 6) {
    const lit = NEON[TINTS[Math.floor(hash(seed, wy) * 5)]];
    for (let wx = x + 3; wx < x + w - 3; wx += 4) {
      const r = hash(wx, wy + seed);
      if (r > 0.3) px(g, wx, wy, r > 0.9 ? lit[2] : r > 0.6 ? lit[1] : lit[0], 2, 4);
    }
  }
}

/** Hilera de cápsulas a lo lejos. Hay miles. */
function capsuleRack(g: G, x: number, y: number, count: number, seed: number) {
  px(g, x + 4, y - 40, PAL.hullVoid, 2, count * 26 + 40);
  for (let i = 0; i < count; i++) {
    const cy = y + i * 26;
    const n = NEON[TINTS[Math.floor(hash(seed + i, x) * 5)]];
    const on = hash(x, seed + i * 3) > 0.35;
    px(g, x, cy, PAL.hullDeep, 10, 22);
    px(g, x + 1, cy + 3, on ? n[0] : PAL.hullVoid, 8, 16);
    if (!on) continue;
    g.globalAlpha = 0.35;
    px(g, x + 2, cy + 5, n[1], 1, 12);
    px(g, x + 1, cy + 5 + Math.floor(hash(i, x) * 3), n[1], 8, 1);
    px(g, x + 4, cy + 9, PAL.hullVoid, 3, 7);
    g.globalAlpha = 1;
  }
}

function drawBack(g: G, w: number, h: number, seed: number, layer: "far" | "near") {
  if (layer === "far") {
    bands(g, w, h, [PAL.hullVoid, "#0b1030", "#1b1746", "#3a2160", "#5a2c6e"]);
    for (let i = 0; i < w / 7; i++) px(g, Math.floor(hash(i, seed) * w), Math.floor(hash(seed, i) * h * 0.6), hash(i, 4) > 0.8 ? PAL.bone : PAL.hullLight);
    for (let x = 6; x < w; x += 40 + Math.floor(hash(x, seed) * 60)) {
      const tw = 18 + Math.floor(hash(x + 3, seed) * 26);
      const th = 40 + Math.floor(hash(seed, x) * 70);
      tower(g, x, Math.floor(h * 0.28 + hash(x, seed + 2) * h * 0.38), tw, th, x + seed);
    }
    // tránsito: puntitos en fila entre torres
    for (let k = 0; k < 3; k++) {
      const y = Math.floor(h * (0.35 + k * 0.17));
      for (let x = 0; x < w; x += 9) if (hash(x, k + seed) > 0.55) px(g, x, y + Math.round(Math.sin(x * 0.02 + k) * 6), NEON[k % 2 ? "gold" : "spark"][2], 2, 1);
    }
    // bruma: lo lejano no compite con lo que se pisa
    g.globalAlpha = 0.38;
    px(g, 0, 0, "#120f30", w, h);
    g.globalAlpha = 1;
    return;
  }
  for (let x = 20; x < w; x += 90 + Math.floor(hash(x, seed) * 80)) {
    const pw = 10 + Math.floor(hash(x, seed + 1) * 10);
    px(g, x, 0, PAL.hullVoid, pw, h);
    px(g, x, 0, PAL.hullDeep, 1, h);
    const n = NEON[TINTS[Math.floor(hash(x, seed + 2) * 5)]];
    for (let y = 8; y < h; y += 30) px(g, x + Math.floor(pw / 2), y, n[0], 2, 18);
    for (let y = 14; y < h; y += 60) px(g, x - 2, y, PAL.hullDeep, pw + 4, 4);
  }
  for (let x = 48; x < w; x += 58 + Math.floor(hash(x, seed + 8) * 90)) capsuleRack(g, x, Math.floor(hash(seed, x) * h * 0.5), 3 + Math.floor(hash(x, seed + 4) * 5), seed);
  for (let x = 0; x < w; x += 70 + Math.floor(hash(x, seed + 5) * 60)) {
    const span = 60;
    for (let i = 0; i <= span; i++) px(g, x + i, 16 + Math.round(Math.sin((i / span) * Math.PI) * 26), PAL.hullVoid, 1, 2);
  }
}

export const city: Theme = {
  id: "city",
  light: 0.8,
  safe: true,
  drawSolid,
  drawGirder,
  drawSpike,
  drawThorn,
  drawBack,
  wild: [],
  critters: [],
  hangs: null,
  floats: null,
  lamp: "battery",
  spark: NEON.rose[2],
  motes: [NEON.spark[1], NEON.rose[1], PAL.hullLight],
  skin: {
    mover: [PAL.hullEdge, PAL.hullLight, PAL.hullDark],
    crumble: [NEON.ember[2], PAL.hullLight, PAL.hullDark],
    spring: [NEON.life[2], NEON.life[1]],
    curtain: [NEON.spark[0], PAL.hullDeep, PAL.hullVoid, NEON.spark[1]],
    beacon: [NEON.gold[2], NEON.gold[1], PAL.hullEdge],
    gate: [NEON.ember[2], PAL.hullLight, PAL.hullDark],
  },
};
