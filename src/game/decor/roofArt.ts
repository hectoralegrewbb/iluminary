import { bar, box, disc, forge, type Metal } from "@/game/decor/forge";
import { corrode, px, shots } from "@/game/decor/wear";
import { PAL } from "@/game/palette";

/** Lo que quedó en las terrazas. */

const TIN: Metal = [PAL.roofEdge, PAL.roofLight, PAL.roof];
const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roofDark];
const PLANK: Metal = [PAL.woodLight, PAL.wood, PAL.woodDark];

/** Tanque de agua de madera, con los zunchos flojos y un agujero por donde se vació. */
const watertank = () => forge(46, 60, (g) => {
  for (const [a, b] of [[8, 4], [18, 17], [28, 29], [37, 42]]) bar(g, a, 36, b, 58, 2, IRON);
  for (const [x0, y0, x1, y1] of [[7, 42, 38, 55], [38, 42, 7, 55]]) bar(g, x0, y0, x1, y1, 1, IRON);
  box(g, 4, 11, 38, 27, PLANK, 0.05);
  for (let x = 8; x < 40; x += 4) px(g, x, 12, PAL.woodDark, 1, 25);
  for (const y of [15, 23, 32]) {
    px(g, 4, y, PAL.void, 38, 2);
    px(g, 5, y, PAL.metal, 36, 1);
  }
  for (let j = 0; j < 9; j++) {
    px(g, 4 + j * 2 - 2, 10 - j, PAL.void, 42 - j * 4, 1);
    px(g, 5 + j * 2 - 2, 10 - j, j % 3 ? PAL.roofLight : PAL.roof, 40 - j * 4, 1);
  }
  // el tablón que faltó
  px(g, 25, 26, PAL.void, 5, 10);
  px(g, 27, 36, PAL.sparkDark, 1, 5);
  corrode(g, 5, 28, 36, 9, 4, 6);
  shots(g, [[11, 19], [35, 20]]);
});

const dish = () => forge(32, 33, (g) => {
  bar(g, 16, 18, 16, 31, 2, IRON);
  px(g, 9, 31, PAL.void, 16, 2);
  for (let j = -13; j <= 13; j++) {
    const half = Math.sqrt(169 - j * j) * 0.52;
    for (let i = -half; i <= half; i++) px(g, 14 + i + j * 0.35, 14 + j * 0.86 - i * 0.35, Math.abs(i) > half - 1.4 ? PAL.void : i + j < -6 ? PAL.roofEdge : i > half * 0.3 ? PAL.roof : PAL.roofLight);
  }
  bar(g, 15, 13, 26, 5, 1, IRON);
  px(g, 25, 3, PAL.void, 4, 4);
  px(g, 26, 4, PAL.paint, 2, 2);
  shots(g, [[11, 9], [16, 19]]);
});

/** Base del extractor: la turbina gira y se dibuja aparte. */
const vent = () => forge(17, 21, (g) => {
  box(g, 3, 12, 11, 9, TIN, 0.12);
  px(g, 1, 11, PAL.void, 15, 2);
  px(g, 2, 11, PAL.roofLight, 13, 1);
});

/** Palomar: tres pisos de casillas y una rampita. */
const dovecote = () => forge(34, 38, (g) => {
  for (const x of [5, 27]) bar(g, x, 28, x, 37, 2, PLANK);
  box(g, 2, 8, 30, 22, PLANK, 0.06);
  for (let j = 0; j < 7; j++) px(g, 1 + j * 2, 8 - j, j % 2 ? PAL.brick : PAL.brickLight, 32 - j * 4, 1);
  px(g, 0, 8, PAL.void, 34, 1);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    px(g, 5 + c * 7, 11 + r * 9, PAL.void, 5, 6);
    px(g, 6 + c * 7, 10 + r * 9, PAL.void, 3, 1);
    px(g, 4 + c * 7, 17 + r * 9, PAL.woodLight, 6, 1);
    if ((r + c) % 3 === 0) px(g, 5 + c * 7, 16 + r * 9, PAL.creamDark, 4, 1);
  }
});

const chimney = () => forge(20, 32, (g) => {
  box(g, 3, 5, 14, 27, [PAL.brickLight, PAL.brick, PAL.roomDark], 0.04);
  for (let y = 9; y < 31; y += 3) for (let x = 4 + ((y / 3) % 2) * 3; x < 16; x += 6) px(g, x, y, PAL.roomDark, 1, 2);
  for (let y = 9; y < 31; y += 3) px(g, 4, y, PAL.roomDark, 12, 1);
  box(g, 1, 2, 18, 5, TIN, 0.1);
  for (const x of [5, 12]) px(g, x, 0, PAL.void, 4, 3);
  for (let i = 0; i < 9; i++) px(g, 12 - Math.floor(i / 4), 7 + i, PAL.void);
  disc(g, 6, 24, 1, [PAL.void, PAL.void, PAL.void]);
});

export const ROOF_MAKERS = { watertank, dish, vent, dovecote, chimney };
