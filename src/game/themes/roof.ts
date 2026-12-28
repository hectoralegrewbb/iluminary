import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { hash, px, isLid, sidesOf, type Theme } from "@/game/themes/kit";
import { drawCable, drawTangle } from "@/game/themes/ruins";

/** Cima de los edificios: cada bloque es una fachada con sus ventanas, y arriba la terraza con su parapeto. */

type G = CanvasRenderingContext2D;
/** Una ventana ocupa este módulo, en píxeles. */
const BAY_W = 16;
const BAY_H = 24;

/** La tapa que cubre el cielo, vista desde abajo: planchas, costillas y remaches. */
function drawLid(g: G, grid: Grid, tx: number, ty: number) {
  const { x, y, down, left, right } = sidesOf(grid, tx, ty);
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const [gx, gy] = [x + i, y + j];
    const [bx, by] = [gx % 48, gy % 40];
    const rib = bx < 5;
    px(g, gx, gy, by === 0 || bx === 5 ? PAL.roofVoid : by === 1 || bx === 0 ? PAL.roof : rib ? PAL.roofDark : hash(gx >> 1, gy >> 2) > 0.97 ? PAL.roofDark : PAL.roofDeep);
    if ((bx === 10 || bx === 43) && (by === 6 || by === 34)) px(g, gx, gy, PAL.roofLight);
  }
  if (!left) px(g, x, y, PAL.roof, 1, TILE);
  if (!right) px(g, x + TILE - 1, y, PAL.roofVoid, 1, TILE);
  if (!down) {
    px(g, x, y + TILE - 3, PAL.metalDark, TILE, 2);
    px(g, x, y + TILE - 3, PAL.metal, TILE, 1);
    px(g, x, y + TILE - 1, PAL.void, TILE, 1);
    // tensores cortados
    if (hash(tx, ty) > 0.82) for (let j = 0; j < 5 + hash(ty, tx) * 9; j++) px(g, x + 3 + Math.round(Math.sin(j * 0.4)), y + TILE + j, PAL.metalDark);
  }
}

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  if (isLid(grid, tx, ty)) return drawLid(g, grid, tx, ty);
  const { x, y, up, down, left, right, deep } = sidesOf(grid, tx, ty);
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const [gx, gy] = [x + i, y + j];
    const [bx, by] = [gx % BAY_W, gy % BAY_H];
    const n = hash(Math.floor(gx / BAY_W), Math.floor(gy / BAY_H));
    // solo adentro: contra el borde confundirían con un hueco
    const pane = deep && bx > 4 && bx < 12 && by > 5 && by < 18;
    if (pane) {
      const frame = bx === 5 || bx === 11 || by === 6 || by === 17 || bx === 8;
      px(g, gx, gy, frame ? PAL.roofDark : n > 0.94 ? "#5a4326" : n < 0.12 && by > 11 ? PAL.roofDark : PAL.roofVoid);
    } else if (by === 0) px(g, gx, gy, deep ? PAL.roofDark : PAL.roof);
    else if (by === 1) px(g, gx, gy, PAL.roofVoid);
    else if (by === 19 && deep && bx > 3 && bx < 13) px(g, gx, gy, PAL.roof);
    else px(g, gx, gy, hash(gx, gy) > 0.965 ? PAL.roofDark : deep ? PAL.roofDeep : PAL.roofDark);
  }
  if (!up) {
    // parapeto: tapa clara que asoma, membrana y pedregullo
    px(g, x, y, PAL.roofEdge, TILE, 1);
    px(g, x, y + 1, PAL.roofLight, TILE, 2);
    px(g, x, y + 3, PAL.roofVoid, TILE, 1);
    for (let i = 0; i < TILE; i++) {
      if ((x + i) % 17 === 0) px(g, x + i, y, PAL.roofDark, 1, 3);
      if (hash(x + i, ty) > 0.88) px(g, x + i, y - 1, PAL.roofLight);
    }
    if (hash(tx, ty * 3) > 0.85) px(g, x + 1, y + 1, PAL.rust, 4, 1 + Math.floor(hash(ty, tx) * 4));
  }
  if (!left) {
    px(g, x, y + (up ? 0 : 1), PAL.roofLight, 1, TILE - (up ? 0 : 1));
    if (!up) px(g, x - 1, y, PAL.roofEdge, 1, 2);
  }
  if (!right) {
    px(g, x + TILE - 1, y + (up ? 0 : 1), PAL.roofVoid, 1, TILE - (up ? 0 : 1));
    if (!up) px(g, x + TILE, y, PAL.roofLight, 1, 2);
  }
  // cornisas, y un desagüe que baja por el costado
  if (up && (!left || !right)) {
    if (ty % 6 === 1) {
      px(g, x - (left ? 0 : 1), y, PAL.roofLight, TILE + (left ? 0 : 1) + (right ? 0 : 1), 1);
      px(g, x, y + 1, PAL.roofVoid, TILE, 1);
    } else if (!left && hash(tx, ty >> 3) > 0.5) {
      px(g, x + 2, y, PAL.rust, 2, TILE);
      if (ty % 3 === 0) px(g, x + 1, y + 3, PAL.metalDark, 4, 1);
    }
  }
  if (!down) {
    px(g, x, y + TILE - 1, PAL.roofVoid, TILE, 1);
    if (hash(x, y) > 0.6) px(g, x + 2 + Math.floor(hash(y, x) * 4), y + TILE, PAL.rust, 1, 2 + Math.floor(hash(x, y + 1) * 5));
  }
}

/** Andamio: tablón entre dos caños. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.metalLight, TILE, 1);
  px(g, x, y + 1, PAL.wood, TILE, 1);
  px(g, x, y + 2, PAL.woodDark, TILE, 1);
  px(g, x, y + 5, PAL.metalDark, TILE, 1);
  px(g, x + (tx % 2 ? 6 : 1), y + 3, PAL.metalDark, 1, 2);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y - 1, PAL.metal, 1, 7);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y - 1, PAL.metal, 1, 7);
}

export const roof: Theme = {
  id: "roof", light: 0, safe: false, drawSolid, drawGirder, drawSpike: drawCable, drawThorn: drawTangle,
  wild: ["grass", "grass", "flower", "sprout", "flower", "grass", "mushroom"],
  critters: ["mouse", "snail"], trace: null,
  grass: { cover: 0.28, height: [2, 4], tones: [PAL.moss, PAL.moss, PAL.mossLight], tip: PAL.leaf },
  litter: [PAL.roofLight, PAL.ashDark, PAL.ash, PAL.rust],
  hangs: "vine", floats: "moth", lamp: "lamp", spark: PAL.sparkLight,
  motes: [PAL.roofLight, PAL.ash, PAL.roof],
  skin: {
    mover: [PAL.gold, PAL.rustLight, PAL.rust], crumble: [PAL.roofEdge, PAL.roofLight, PAL.roofDark], spring: [PAL.rustLight, PAL.rust],
    curtain: [PAL.roofDark, PAL.roofDeep, PAL.void, PAL.emberDeep], beacon: [PAL.gold, PAL.emberDark, PAL.roofLight],
    gate: [PAL.metalLight, PAL.metal, PAL.metalDark], slick: [PAL.metalDark, PAL.metal, PAL.metalLight],
  },
};
