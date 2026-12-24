import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Capítulo 9, Destapar el cielo: Copas (una torre entre ramas), Ciénaga (hojas que se hunden),
 * Andamios (el examen, alrededor de lo que quedó a medio hacer) y El cielo (tres bulbos y la máquina).
 */

const ANCHO = 30;
/** Troncos que cierran la torre de Copas. */
const trunks = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(ANCHO - 2, 0, ANCHO - 1, h - 1);
};

export const ROOMS10: Record<string, Chunk> = {
  // ----- Copas: torre, de abajo hacia arriba -----
  copaRaiz: sketch(ANCHO, 28, (p) => {
    trunks(p, 28);
    p.fill(2, 26, ANCHO - 3, 27);
    p.mark("P", 5, 26);
    p.on("spring", 24, 26);
    p.row(4, 9, 20, "=");
    p.row(17, 23, 15, "=");
    p.row(5, 11, 11, "=");
    p.on("spring", 7, 11);
    p.row(14, 20, 4, "=");
    p.fill(12, 16, 13, 18, "%");
    p.on("glowtree", 14, 26, { h: 14, tint: "spark" });
    p.at("jelly", 24, 9);
    p.fly(25, 10);
  }),
  copaCristal: sketch(ANCHO, 30, (p) => {
    trunks(p, 30);
    p.fill(2, 28, 11, 29);
    p.fill(20, 28, ANCHO - 3, 29);
    p.row(12, 19, 28, "=");
    p.mark("F", 7, 28);
    p.row(16, 19, 23, "L");
    p.row(7, 10, 18, "L");
    p.fill(20, 17, 22, 18, "%");
    p.row(16, 20, 13, "L");
    p.row(5, 9, 9, "=");
    p.row(17, 21, 5, "=");
    p.on("bell", 24, 28);
    p.at("jelly", 13, 14);
    p.fly(24, 9);
  }),
  copaViento: sketch(ANCHO, 30, (p) => {
    trunks(p, 30);
    p.fill(2, 28, 15, 29);
    p.fill(22, 28, ANCHO - 3, 29);
    p.row(16, 21, 28, "=");
    p.mark("F", 10, 28);
    p.fill(23, 14, 26, 27, "~");
    p.fill(23, 20, 24, 20, "%");
    p.row(13, 18, 14, "=");
    p.fill(2, 7, 27, 10, ">");
    p.row(4, 8, 10, "C");
    p.row(4, 7, 5, "=");
    p.at("jelly", 8, 20);
    p.on("lure", 4, 28);
    p.fly(5, 19);
  }),
  copaNido: sketch(ANCHO, 24, (p) => {
    trunks(p, 24);
    p.fill(0, 0, ANCHO - 1, 1);
    p.fill(2, 22, 3, 23);
    p.fill(10, 22, ANCHO - 3, 23);
    p.row(4, 9, 22, "=");
    p.mark("F", 14, 22);
    p.at("orb", 23, 15);
    p.row(12, 15, 16, "C");
    p.slab(3, 9, 11, 1);
    p.on("sentinel", 7, 11, { amp: 3 });
    p.slab(16, 27, 9, 1);
    p.mark("G", 24, 9);
    p.fly(5, 6);
  }),

  // ----- Ciénaga -----
  cienagaHojas: sketch(70, 16, (p) => {
    p.ground(0, 6, 12);
    p.pit(7, 62, 15);
    p.row(12, 14, 12, "C");
    p.row(21, 23, 10, "C");
    p.row(30, 32, 12, "C");
    p.fill(26, 3, 27, 6, "%");
    p.ground(39, 42, 11);
    p.row(49, 51, 10, "C");
    p.fill(54, 9, 55, 11, "%");
    p.row(57, 58, 8, "C");
    p.ground(63, 69, 9);
    p.on("coral", 3, 12);
    p.on("bell", 41, 11);
    p.at("spores", 6, 4, { w: 54, h: 9, tint: "spark" });
    p.fly(46, 5);
  }),
  cienagaGotas: sketch(72, 19, (p) => {
    p.ground(0, 5, 14);
    p.pit(6, 63, 18);
    p.at("orb", 14, 10);
    p.at("orb", 23, 7);
    p.row(31, 33, 12, "C");
    p.fill(37, 9, 38, 12, "%");
    p.ground(43, 47, 13);
    p.on("sentinel", 46, 13, { amp: 3 });
    p.at("orb", 55, 9);
    p.ground(64, 71, 10);
    p.at("jelly", 40, 5);
    p.fly(23, 4);
  }),
  cienagaTronco: sketch(64, 20, (p) => {
    p.ground(0, 5, 14);
    p.pit(6, 55, 18);
    p.at("mover", 14, 13, { w: 5, axis: "x", amp: 5, period: 5 });
    p.fill(22, 0, 23, 9);
    p.fill(22, 10, 23, 12, "%");
    p.row(27, 29, 14, "C");
    p.on("spring", 36, 16);
    p.ground(35, 37, 16);
    p.row(42, 46, 8, "L");
    p.ground(56, 63, 9);
    p.on("glowtree", 33, 17, { h: 14, tint: "life" });
    p.fly(36, 5);
  }),

  // ----- Andamios -----
  andamioCarga: sketch(72, 22, (p) => {
    p.ground(0, 6, 17);
    p.pit(7, 63, 21);
    p.at("mover", 13, 15, { w: 4, axis: "y", amp: 4, period: 4 });
    p.fill(18, 0, 19, 7);
    p.row(22, 25, 11, "=");
    p.fill(26, 5, 45, 9, "<");
    p.row(33, 36, 11, "C");
    p.row(44, 47, 9, "=");
    p.fill(50, 5, 51, 12, "%");
    p.at("orb", 53, 15);
    p.ground(64, 71, 12);
    p.on("mural", 68, 12, { variant: 2 });
    p.fly(35, 6);
  }),
  andamioBulbo: sketch(66, 30, (p) => {
    p.ground(0, 12, 18);
    p.ground(13, 29, 27);
    p.fill(16, 22, 29, 23);
    p.fill(16, 24, 16, 26, "H");
    p.on("sentinel", 51, 18, { amp: 4 });
    p.on("switch", 28, 27, { channel: 4 });
    p.ground(30, 65, 18);
    p.row(17, 21, 17, "C");
    p.on("spring", 33, 18);
    p.row(38, 41, 9, "L");
    p.slab(46, 49, 6, 1);
    p.on("switch", 48, 6, { channel: 4 });
    p.fill(56, 0, 59, 11);
    p.on("gate", 57, 18, { w: 2, h: 6, channel: 4 });
    p.fly(24, 25);
  }),
  andamioRedes: sketch(70, 20, (p) => {
    p.ground(0, 5, 15);
    p.pit(6, 61, 19);
    p.slab(10, 18, 14);
    p.on("sentinel", 15, 14, { amp: 4 });
    p.row(24, 26, 12, "C");
    p.fill(30, 7, 31, 10, "%");
    p.row(34, 36, 11, "C");
    p.slab(42, 49, 9);
    p.on("sentinel", 46, 9, { amp: 3 });
    p.at("orb", 56, 6);
    p.ground(62, 69, 8);
    p.fly(31, 5);
  }),
  andamioMuro: sketch(46, 34, (p) => {
    p.ground(0, 9, 30);
    p.pit(10, 33, 32);
    p.fill(12, 6, 13, 25);
    p.fill(14, 14, 14, 17, "%");
    p.fill(20, 12, 21, 31);
    p.fill(19, 20, 19, 22, "%");
    p.fill(14, 9, 14, 9);
    p.row(24, 27, 14, "L");
    p.fill(28, 0, 29, 5);
    p.fill(28, 6, 29, 11, "H");
    p.ground(34, 45, 9);
    p.on("radio", 38, 9);
    p.on("backpack", 41, 9);
    p.fly(17, 9);
  }),

  // ----- El cielo -----
  cieloSendero: sketch(60, 18, (p) => {
    p.ground(0, 9, 14);
    p.pit(10, 16, 17);
    p.ground(17, 34, 13);
    p.pit(35, 43, 16);
    p.ground(44, 59, 11);
    p.on("mural", 24, 13, { variant: 3 });
    p.on("sentinel", 31, 13, { amp: 6 });
    p.on("campfire", 50, 11);
    p.on("tent", 54, 11);
    p.fly(39, 6);
  }),
  cieloMaquina: sketch(104, 40, (p) => {
    p.ground(0, 103, 28);
    // abajo: la cámara de los dormidos
    p.fill(13, 28, 15, 34, ".");
    p.fill(16, 30, 42, 34, ".");
    p.fill(26, 34, 29, 34, "^");
    p.on("sentinel", 22, 35, { amp: 4 });
    p.on("switch", 40, 35);
    // en el medio: lo que quedó del andamio
    p.on("machine", 52, 28);
    p.row(38, 42, 22, "=");
    p.at("mover", 34, 17, { w: 4, axis: "y", amp: 3, period: 4 });
    p.row(40, 43, 11, "C");
    p.slab(49, 55, 9, 1);
    p.on("switch", 52, 9);
    // a la derecha: entre las copas
    p.on("spring", 66, 28);
    p.row(70, 73, 19, "L");
    p.at("orb", 80, 13);
    p.slab(70, 74, 8, 1);
    p.on("switch", 71, 8);
    p.fill(92, 0, 95, 21);
    p.on("gate", 93, 28, { w: 2, h: 6 });
    p.at("spores", 0, 6, { w: 60, h: 20 });
    p.at("spores", 46, 6, { w: 46, h: 20, tint: "gold" });
    p.on("glowtree", 20, 28, { h: 14, tint: "spark" });
    p.on("glowtree", 82, 28, { h: 16, tint: "rose" });
    p.fly(60, 6);
    p.fly(34, 32);
  }),
};
