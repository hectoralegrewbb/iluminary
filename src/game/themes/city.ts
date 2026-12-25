import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { NEON, PAL, type Tint } from "@/game/palette";
import { hash, isSolid, px, type Theme } from "@/game/themes/kit";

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

export const city: Theme = {
  id: "city",
  light: 0.8,
  safe: true,
  drawSolid,
  drawGirder,
  drawSpike,
  drawThorn,
  wild: [],
  critters: [],
  machines: { floor: ["fiber", "port", "fiber", "fiber", "port", "fiber", "gauge", "fiber", "fiber", "phantom"], walker: "sweeper", hang: ["mender", "lens", "mender"], air: "courier" },
  trace: "circuit",
  grass: null,
  litter: [PAL.hullEdge, PAL.hullLight, NEON.gold[1], NEON.spark[1]],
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
    slick: [NEON.spark[0], NEON.spark[2], PAL.bone],
  },
};
