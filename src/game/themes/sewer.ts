import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { hash, px, sidesOf, type Theme } from "@/game/themes/kit";
import { drawCable, drawTangle } from "@/game/themes/ruins";

/** Cloacas: bloques de piedra gastados por el agua, con siglos de sarro que chorrea desde los bordes. */

type G = CanvasRenderingContext2D;
const BLOCK_W = 14;
const BLOCK_H = 9;

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const { x, y, up, down, left, right, deep } = sidesOf(grid, tx, ty);
  px(g, x, y, PAL.sewDeep, TILE, TILE);
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const [gx, gy] = [x + i, y + j];
    const row = Math.floor(gy / BLOCK_H);
    const ox = gx + (row % 2) * 7;
    const [bx, by] = [ox % BLOCK_W, gy % BLOCK_H];
    // junta ancha y esquinas redondeadas: es piedra, no ladrillo
    if (bx > BLOCK_W - 2 || by > BLOCK_H - 2) continue;
    if ((bx === 0 || bx === BLOCK_W - 2) && (by === 0 || by === BLOCK_H - 2)) continue;
    const tone = hash(Math.floor(ox / BLOCK_W), row);
    const base = deep ? (tone > 0.6 ? PAL.sewDark : "#131a23") : tone > 0.55 ? PAL.sew : PAL.sewDark;
    px(g, gx, gy, by === 0 && !deep ? PAL.sewLight : hash(gx, gy) > 0.94 ? PAL.sewDeep : base);
  }
  if (!up) {
    // costra pálida, pareja arriba y despareja abajo
    px(g, x, y, PAL.lime, TILE, 1);
    for (let i = 0; i < TILE; i++) {
      const long = 1 + Math.floor(hash((x + i) >> 1, ty * 5) ** 2 * 6);
      px(g, x + i, y + 1, PAL.limeDark, 1, long);
      if (hash(x + i, ty) > 0.9) px(g, x + i, y, PAL.sewLight);
    }
  }
  if (!left) {
    px(g, x, y + (up ? 0 : 1), PAL.sewLight, 1, TILE - (up ? 0 : 1));
    if (hash(ty >> 1, tx) > 0.45) px(g, x, y, PAL.limeDark, 1 + Math.floor(hash(ty, tx) * 2), TILE);
  }
  if (!right) {
    px(g, x + TILE - 1, y + (up ? 0 : 1), PAL.sewVoid, 1, TILE - (up ? 0 : 1));
    if (hash(ty >> 1, tx + 3) > 0.6) px(g, x + TILE - 2, y, PAL.limeDark, 1, TILE);
  }
  if (!down) {
    px(g, x, y + TILE - 1, PAL.sewVoid, TILE, 1);
    // estalactitas de sarro
    for (let i = 1; i < TILE; i += 3) if (hash(x + i, ty) > 0.45) {
      const long = 1 + Math.floor(hash(ty, x + i) * 5);
      px(g, x + i, y + TILE - 1, PAL.limeDark, 2, 1);
      px(g, x + i, y + TILE, PAL.limeDark, 1, long);
      px(g, x + i, y + TILE + long, PAL.lime);
    }
  }
}

/** Reja de desagüe: se ve para abajo. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.metalLight, TILE, 1);
  px(g, x, y + 3, PAL.metalDark, TILE, 1);
  for (let i = 1; i < TILE; i += 2) px(g, x + i, y + 1, PAL.metalDark, 1, 2);
  if (hash(tx, ty) > 0.6) px(g, x + 3, y + 4, PAL.limeDark, 1, 3);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, PAL.void, 1, 4);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y, PAL.void, 1, 4);
}

export const sewer: Theme = {
  id: "sewer", light: 0, safe: false, drawSolid, drawGirder, drawSpike: drawCable, drawThorn: drawTangle,
  wild: ["grass", "mushroom", "sprout", "flower", "fern", "mushroom", "fern"],
  critters: ["mouse", "snail"], trace: null,
  grass: { cover: 0.24, height: [2, 4], tones: [PAL.moss, PAL.moss, PAL.mossLight], tip: PAL.leaf },
  litter: [PAL.limeDark, PAL.ashDark, PAL.sewLight, PAL.rust],
  hangs: "vine", floats: "moth", lamp: "lamp", spark: PAL.sparkLight,
  motes: [PAL.sewLight, PAL.ashDark, PAL.sew],
  skin: {
    mover: [PAL.lime, PAL.waterLight, PAL.water], crumble: [PAL.lime, PAL.limeDark, PAL.sewDark], spring: [PAL.rustLight, PAL.rust],
    curtain: [PAL.sewDark, PAL.sewDeep, PAL.void, PAL.emberDeep], beacon: [PAL.gold, PAL.emberDark, PAL.sewLight],
    gate: [PAL.metalLight, PAL.metal, PAL.metalDark], slick: [PAL.metalDark, PAL.metal, PAL.metalLight],
  },
};
