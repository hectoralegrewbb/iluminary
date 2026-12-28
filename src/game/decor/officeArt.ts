import { box, disc, forge, type Metal } from "@/game/decor/forge";
import { rand } from "@/game/decor/kit";
import { corrode, px, shots } from "@/game/decor/wear";
import { PAL } from "@/game/palette";

/** Lo que quedó en las oficinas y los departamentos. */

const WOOD: Metal = [PAL.woodLight, PAL.wood, PAL.woodDark];
const PUTTY: Metal = ["#e0d3b4", "#b5a688", "#74684f"];
const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roomDark];

const desk = () => forge(40, 27, (g) => {
  // monitor de tubo, teclado y una taza
  box(g, 7, 1, 16, 13, PUTTY, 0.03);
  px(g, 9, 3, PAL.void, 11, 8);
  px(g, 10, 4, "#12251f", 9, 6);
  px(g, 12, 13, "#74684f", 6, 2);
  px(g, 25, 12, "#b5a688", 9, 2);
  for (let i = 0; i < 4; i++) px(g, 26 + i * 2, 12, "#74684f");
  px(g, 3, 11, PAL.paint, 3, 4);
  box(g, 0, 14, 40, 4, WOOD, 0.04);
  box(g, 2, 17, 13, 10, WOOD, 0.05);
  for (const y of [19, 23]) px(g, 6, y, PAL.void, 5, 1);
  px(g, 35, 18, PAL.void, 4, 9);
  px(g, 36, 18, PAL.wood, 2, 9);
  // el cajón de abajo, afuera y vacío
  px(g, 1, 21, PAL.void, 5, 5);
  px(g, 2, 22, PAL.woodLight, 3, 1);
});

/** Ficheros: alguien los vació apurado. */
const files = () => forge(32, 34, (g) => {
  for (const [i, x] of [1, 16].entries()) {
    const top = i ? 8 : 1;
    box(g, x, top, 15, 34 - top, PUTTY, 0.05);
    for (let y = top + 2; y < 30; y += 8) {
      const out = rand(x + y) > 0.55;
      box(g, out ? x - 1 : x + 1, y, out ? 15 : 13, 7, PUTTY, 0);
      px(g, x + 5, y + 3, PAL.void, 5, 1);
      px(g, x + 5, y + 2, PAL.paper, 5, 1);
      if (out) for (let k = 0; k < 6; k++) px(g, x + 1 + k * 2, y - 1 - Math.floor(rand(k + y) * 3), PAL.paper, 1, 3);
    }
    corrode(g, x + 1, top + 2, 13, 30 - top, 3, x * 7);
  }
});

const copier = () => forge(30, 25, (g) => {
  // la tapa quedó abierta
  for (let i = 0; i < 20; i++) px(g, 2 + i, 7 - Math.floor(i * 0.34), PAL.void, 2, 3);
  for (let i = 0; i < 19; i++) px(g, 3 + i, 7 - Math.floor(i * 0.34), "#b5a688", 1, 1);
  box(g, 1, 9, 27, 14, PUTTY, 0.05);
  px(g, 3, 9, PAL.sparkDark, 18, 1);
  px(g, 22, 11, PAL.void, 5, 4);
  px(g, 23, 12, PAL.roseDark, 1, 1);
  px(g, 4, 15, PAL.void, 16, 1);
  px(g, 4, 19, PAL.void, 16, 1);
  // la última copia, a medio salir
  px(g, 0, 16, PAL.paper, 7, 2);
  for (const x of [4, 23]) disc(g, x, 23, 1, IRON);
  shots(g, [[25, 19]]);
});

const cooler = () => forge(13, 29, (g) => {
  px(g, 3, 0, PAL.void, 7, 12);
  px(g, 4, 1, "#33566b", 5, 10);
  px(g, 4, 1, "#7fa9bd", 1, 9);
  px(g, 4, 8, "#1b3947", 5, 3);
  box(g, 1, 12, 11, 17, PUTTY, 0.06);
  px(g, 3, 15, PAL.void, 7, 5);
  px(g, 4, 15, PAL.paint, 1, 2);
  px(g, 7, 15, PAL.spark, 1, 2);
});

/** El ascensor, con las puertas trabadas. Adentro no hay cabina. */
const lift = () => forge(38, 42, (g) => {
  box(g, 0, 0, 38, 42, [PAL.woodLight, PAL.woodDark, PAL.roomDark], 0.05);
  px(g, 4, 8, PAL.void, 30, 34);
  for (let j = 8; j < 42; j += 5) px(g, 18, j, "#1d1418", 2, 3);
  box(g, 4, 8, 9, 34, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.05);
  box(g, 27, 8, 7, 34, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.09);
  // el indicador de pisos
  px(g, 11, 2, PAL.void, 16, 5);
  for (let k = 0; k < 5; k++) px(g, 13 + k * 3, 4, k === 3 ? PAL.gold : PAL.goldDark, 1, 1);
  px(g, 35, 22, PAL.gold, 1, 2);
});

/** La planta de la oficina. Se estiró buscando una ventana y se quedó sin color. */
const potplant = () => forge(34, 42, (g) => {
  for (let k = 0; k < 6; k++) {
    const side = k % 2 ? 1 : -1;
    const long = 12 + k * 3.2;
    for (let i = 0; i < long; i++) {
      const v = i / long;
      const x = 17 + side * Math.sin(v * 2.1) * (5 + k * 1.9);
      const y = 32 - v * (12 + k * 3.4) + (v > 0.7 ? (v - 0.7) * 26 : 0);
      px(g, x, y, i % 3 ? "#8f8a79" : "#5f594e");
      if (i > 5 && i % 4 === 0) {
        const s = i % 8 ? 1 : -1;
        px(g, x + s, y - 1, "#c6bfa6", 2, 1);
        px(g, x + s * 2, y, "#9c957f", 2, 2);
        px(g, x + s * 3, y + 2, "#5f594e", 1, 1);
      }
    }
  }
  box(g, 11, 31, 13, 11, [PAL.rustLight, PAL.brickLight, PAL.brick], 0.04);
  px(g, 10, 30, PAL.void, 15, 3);
  px(g, 11, 31, PAL.rustLight, 13, 1);
  px(g, 20, 34, PAL.void, 1, 5);
});

export const OFFICE_MAKERS = { desk, files, copier, cooler, lift, potplant };
