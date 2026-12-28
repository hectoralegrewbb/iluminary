import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import { PAL } from "@/game/palette";
import { hash, px, sidesOf, type Theme } from "@/game/themes/kit";
import { drawCable, drawTangle } from "@/game/themes/ruins";

/** Edificios por dentro: parquet, empapelado que se despega y, detrás, los listones de la pared. */

type G = CanvasRenderingContext2D;

function drawSolid(g: G, grid: Grid, tx: number, ty: number) {
  const { x, y, up, down, left, right, deep } = sidesOf(grid, tx, ty);
  px(g, x, y, deep ? PAL.roomDeep : PAL.roomDark, TILE, TILE);
  // listones de yeso con las parantes detrás
  for (let j = 0; j < TILE; j++) {
    const gy = y + j;
    for (let i = 0; i < TILE; i++) {
      const gx = x + i;
      if (gx % 32 < 3) px(g, gx, gy, deep ? PAL.roomDark : PAL.woodDark);
      else if (gy % 4 === 3) px(g, gx, gy, PAL.roomVoid);
      else if (hash(gx >> 2, gy) > 0.93) px(g, gx, gy, deep ? PAL.roomDark : PAL.room);
    }
  }
  if (up && !deep) {
    // empapelado a rayas con una florcita; por partes se cayó
    for (let i = 0; i < TILE; i++) for (let j = 0; j < TILE; j++) {
      const [gx, gy] = [x + i, y + j];
      if (hash(gx >> 3, gy >> 3) + hash(gx >> 1, gy >> 2) * 0.35 > 1.02) continue;
      px(g, gx, gy, gx % 6 < 3 ? PAL.room : "#4d2a2e");
      if (gx % 12 === 7 && (gy + (Math.floor(gx / 12) % 2) * 5) % 10 === 3) px(g, gx, gy, PAL.paper);
      else if (gx % 12 === 7 && (gy + (Math.floor(gx / 12) % 2) * 5) % 10 === 5) px(g, gx, gy, PAL.roomLight);
    }
  }
  if (!up) {
    // parquet: tablas de largo distinto, y el zócalo debajo
    px(g, x, y, PAL.woodLight, TILE, 1);
    px(g, x, y + 1, PAL.wood, TILE, 2);
    for (let i = 0; i < TILE; i++) {
      const gx = x + i;
      if ((gx + Math.floor(hash(ty, 3) * 9)) % 11 === 0) px(g, gx, y, PAL.woodDark, 1, 2);
      if ((gx + 5) % 9 === 0) px(g, gx, y + 2, PAL.woodDark);
    }
    if (hash(tx, ty * 5) > 0.87) {
      px(g, x + 1, y, PAL.roomVoid, 5, 2);
      px(g, x + 6, y - 1, PAL.wood, 2, 1);
    }
    px(g, x, y + 3, PAL.woodDark, TILE, 1);
    px(g, x, y + 4, PAL.roomVoid, TILE, 1);
    // vigas del entrepiso
    if (tx % 2 === 0) px(g, x + 1, y + 5, PAL.woodDark, 5, 3);
  }
  if (!left) px(g, x, y + (up ? 0 : 1), PAL.roomLight, 1, TILE - (up ? 0 : 1));
  if (!right) px(g, x + TILE - 1, y + (up ? 0 : 1), PAL.roomVoid, 1, TILE - (up ? 0 : 1));
  if (!down) {
    // cielorraso de placas: algunas ya no están
    const plate = hash(tx >> 1, ty * 9);
    px(g, x, y + TILE - 2, plate > 0.3 ? PAL.paper : PAL.roomVoid, TILE, 1);
    px(g, x, y + TILE - 1, plate > 0.3 ? "#7d6f5c" : PAL.void, TILE, 1);
    if (tx % 2) px(g, x + TILE - 1, y + TILE - 2, PAL.metalDark, 1, 2);
    if (plate <= 0.3 && hash(x, y) > 0.4) for (let j = 0; j < 7; j++) px(g, x + 3 + Math.round(Math.sin(j * 0.7)), y + TILE + j, PAL.ashDark);
  }
}

/** Estante de madera con sus escuadras. */
function drawGirder(g: G, tx: number, ty: number, grid: Grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  px(g, x, y, PAL.woodLight, TILE, 1);
  px(g, x, y + 1, PAL.wood, TILE, 1);
  px(g, x, y + 2, PAL.woodDark, TILE, 1);
  if (tx % 2 === 0) {
    px(g, x + 3, y + 3, PAL.metalDark, 1, 3);
    px(g, x + 4, y + 3, PAL.metalDark, 2, 1);
    px(g, x + 4, y + 4, PAL.metalDark);
  }
  if (cellAt(grid, tx - 1, ty) !== T_ONEWAY) px(g, x, y, PAL.void, 1, 3);
  if (cellAt(grid, tx + 1, ty) !== T_ONEWAY) px(g, x + TILE - 1, y, PAL.void, 1, 3);
}

export const office: Theme = {
  id: "office", light: 0, safe: false, drawSolid, drawGirder, drawSpike: drawCable, drawThorn: drawTangle,
  // de macetas olvidadas: helechos y enredaderas
  wild: ["fern", "grass", "sprout", "flower", "fern", "mushroom", "fern"],
  critters: ["mouse", "snail"], trace: null,
  grass: { cover: 0.2, height: [2, 4], tones: [PAL.moss, PAL.moss, PAL.mossLight], tip: PAL.leaf },
  litter: [PAL.paper, PAL.ash, PAL.woodDark, PAL.paper],
  hangs: "vine", floats: "moth", lamp: "lamp", spark: PAL.sparkLight,
  motes: [PAL.roomLight, PAL.ashDark, PAL.room],
  skin: {
    mover: [PAL.woodLight, PAL.metal, PAL.metalDark], crumble: [PAL.paper, PAL.wood, PAL.woodDark], spring: [PAL.rustLight, PAL.rust],
    curtain: [PAL.roomDark, PAL.roomDeep, PAL.void, PAL.emberDeep], beacon: [PAL.gold, PAL.emberDark, PAL.roomLight],
    gate: [PAL.woodLight, PAL.wood, PAL.woodDark], slick: [PAL.metalDark, PAL.metal, PAL.metalLight],
  },
};
