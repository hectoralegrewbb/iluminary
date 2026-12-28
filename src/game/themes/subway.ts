import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { hash, px, sidesOf, type Theme } from "@/game/themes/kit";
import { drawCable, drawTangle } from "@/game/themes/ruins";

/** Subterráneo: andenes con línea amarilla, paredes de azulejo que se fueron cayendo y hormigón petróleo atrás. */

type G = CanvasRenderingContext2D;

/** Azulejo de 4 x 3 trabado. Donde falta, asoma el revoque. */
function glazed(g: G, x: number, y: number) {
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const [gx, gy] = [x + i, y + j];
    const row = Math.floor(gy / 3);
    const col = Math.floor((gx + (row % 2) * 2) / 4);
    const gone = hash(col >> 1, row >> 1) > 0.7;
    const joint = gy % 3 === 2 || (gx + (row % 2) * 2) % 4 === 3;
    // una guarda corre a lo largo de toda la estación
    const band = Math.floor(gy / 3) % 14 === 5;
    if (gone) px(g, gx, gy, hash(gx, gy) > 0.8 ? PAL.tile : PAL.tileDark);
    else if (joint) px(g, gx, gy, PAL.tileDark);
    else px(g, gx, gy, band ? PAL.stripe : hash(col, row) > 0.78 ? PAL.glaze : PAL.glazeDark);
  }
}

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const { x, y, up, down, left, right, deep } = sidesOf(grid, tx, ty);
  px(g, x, y, deep ? PAL.tileDeep : PAL.tileDark, TILE, TILE);
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const [gx, gy] = [x + i, y + j];
    // dovelas de hormigón: paños anchos con tornillos
    if (gy % 24 === 23 || gx % 40 === 39) px(g, gx, gy, PAL.tileVoid);
    else if (gy % 24 === 3 && (gx % 40 === 4 || gx % 40 === 34)) px(g, gx, gy, deep ? PAL.tile : PAL.tileLight);
    else if (hash(gx, gy) > 0.97) px(g, gx, gy, deep ? PAL.tileDark : PAL.tile);
  }
  if (!deep && up && (!left || !right)) glazed(g, x, y);
  if (!up) {
    // borde de andén: losa clara, línea amarilla con relieve y el frente
    px(g, x, y, PAL.tileEdge, TILE, 1);
    px(g, x, y + 1, PAL.tileLight, TILE, 1);
    for (let i = 0; i < TILE; i++) {
      const worn = hash((x + i) >> 1, ty * 3) > 0.84;
      px(g, x + i, y + 2, worn ? PAL.tile : (x + i) % 2 ? PAL.line : PAL.lineDark);
      px(g, x + i, y + 3, worn ? PAL.tileDark : PAL.lineDark);
    }
    px(g, x, y + 4, PAL.tileVoid, TILE, 1);
    if (hash(tx, ty * 7) > 0.88) px(g, x + 2, y, PAL.tileVoid, 3, 2);
  }
  if (!left) px(g, x, y + (up ? 0 : 1), up ? PAL.glaze : PAL.tileLight, 1, TILE - (up ? 0 : 1));
  if (!right) px(g, x + TILE - 1, y + (up ? 0 : 1), PAL.tileVoid, 1, TILE - (up ? 0 : 1));
  if (!down) {
    px(g, x, y + TILE - 1, PAL.tileVoid, TILE, 1);
    // caño de luz contra el techo
    if (up) px(g, x, y + TILE - 3, PAL.tileLight, TILE, 1);
    if (hash(x, y) > 0.8) px(g, x + 3, y + TILE, PAL.metalDark, 1, 2 + Math.floor(hash(y, x) * 4));
  }
}

/** Un riel con sus durmientes. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.metalLight, TILE, 1);
  px(g, x, y + 1, PAL.metal, TILE, 1);
  px(g, x, y + 2, PAL.metalDark, TILE, 1);
  px(g, x + 2, y + 3, PAL.woodDark, 4, 2);
  px(g, x + 2, y + 3, PAL.rust, 4, 1);
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, PAL.void, 1, 3);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y, PAL.void, 1, 3);
}

export const subway: Theme = {
  id: "subway", light: 0, safe: false, drawSolid, drawGirder, drawSpike: drawCable, drawThorn: drawTangle,
  // sin tierra: acá prende sobre todo lo que da su propia luz
  wild: ["mushroom", "grass", "sprout", "mushroom", "fern", "mushroom", "flower"],
  critters: ["mouse", "snail"], trace: null,
  grass: { cover: 0.12, height: [1, 3], tones: [PAL.moss, PAL.moss, PAL.mossLight], tip: PAL.leaf },
  litter: [PAL.glazeDark, PAL.ashDark, PAL.lineDark, PAL.metalDark],
  hangs: "vine", floats: "moth", lamp: "lamp", spark: PAL.sparkLight,
  motes: [PAL.tileLight, PAL.ashDark, PAL.tile],
  skin: {
    mover: [PAL.line, PAL.stripe, PAL.tile], crumble: [PAL.glaze, PAL.glazeDark, PAL.tileDark], spring: [PAL.rustLight, PAL.rust],
    curtain: [PAL.tileDark, PAL.tileDeep, PAL.void, PAL.emberDeep], beacon: [PAL.gold, PAL.emberDark, PAL.tileEdge],
    gate: [PAL.metalLight, PAL.metal, PAL.metalDark], slick: [PAL.metalDark, PAL.metal, PAL.metalLight],
  },
};
