import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Capítulo 9, Destapar el cielo: Copas (una torre entre ramas), Ciénaga (hojas que se hunden),
 * Andamios (el examen, alrededor de lo que quedó a medio hacer) y El cielo: tres bulbos encienden la
 * máquina, y con la máquina en marcha hay que subirla hasta la punta.
 */

const ANCHO = 30;
/** Troncos que cierran la torre de Copas. */
const trunks = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(ANCHO - 2, 0, ANCHO - 1, h - 1);
};

export const ROOMS10: Record<string, Chunk> = {
  // ----- Copas: torre, de abajo hacia arriba -----
  copaRaiz: sketch(ANCHO, 32, (p) => {
    trunks(p, 32);
    p.fill(2, 30, 9, 31);
    p.fill(10, 30, ANCHO - 3, 31);
    p.row(10, 22, 29, "^");
    p.mark("P", 5, 30);
    p.on("spring", 25, 30);
    p.row(13, 15, 25, "=");
    p.fill(18, 17, 19, 22, "%");
    p.row(23, 25, 17, "=");
    p.slab(6, 9, 13, 1);
    p.on("crawler", 7, 13, { period: 2.8 });
    p.on("spring", 14, 15);
    p.slab(13, 15, 15, 1);
    p.row(18, 21, 5, "=");
    p.fill(10, 3, 11, 8, "%");
    p.at("debris", 16, 0, { amp: 13, period: 1.8 });
    p.on("glowtree", 4, 30, { h: 14, tint: "spark" });
    p.at("jelly", 24, 11);
    p.fly(4, 8);
  }),
  copaCristal: sketch(ANCHO, 34, (p) => {
    trunks(p, 34);
    p.fill(2, 32, 11, 33);
    p.fill(20, 32, ANCHO - 3, 33);
    p.row(12, 19, 32, "=");
    p.mark("F", 7, 32);
    p.row(17, 19, 26, "L");
    p.fill(22, 20, 23, 28, "%");
    p.row(7, 9, 20, "L");
    p.at("debris", 13, 6, { amp: 24, period: 2 });
    p.fill(12, 13, 13, 19, "%");
    p.row(18, 20, 14, "L");
    p.fill(26, 8, 27, 16, "%");
    p.row(6, 8, 9, "L");
    p.row(17, 21, 5, "=");
    p.on("bell", 24, 32);
    p.at("jelly", 15, 10);
    p.fly(24, 11);
  }),
  copaViento: sketch(ANCHO, 34, (p) => {
    trunks(p, 34);
    p.fill(2, 32, 15, 33);
    p.fill(22, 32, ANCHO - 3, 33);
    p.row(16, 21, 32, "=");
    p.mark("F", 10, 32);
    p.fill(23, 18, 26, 31, "~");
    p.fill(23, 25, 24, 25, "%");
    p.fill(25, 21, 26, 21, "%");
    p.row(14, 16, 17, "=");
    p.at("debris", 20, 8, { amp: 14, period: 1.7 });
    p.fill(2, 20, 3, 24, "%");
    p.fill(2, 8, 27, 13, ">");
    p.row(5, 7, 13, "C");
    p.fill(10, 8, 11, 11, "%");
    p.row(16, 18, 7, "C");
    p.row(5, 7, 4, "=");
    p.fill(11, 3, 12, 6, "%");
    p.at("jelly", 8, 22);
    p.on("lure", 4, 32);
    p.fly(5, 19);
  }),
  copaNido: sketch(ANCHO, 28, (p) => {
    trunks(p, 28);
    p.fill(0, 0, ANCHO - 1, 1);
    p.fill(2, 26, 3, 27);
    p.fill(10, 26, ANCHO - 3, 27);
    p.row(4, 9, 26, "=");
    p.mark("F", 14, 26);
    p.on("sentinel", 22, 26, { amp: 4 });
    p.row(22, 24, 20, "C");
    p.at("orb", 13, 17);
    p.at("debris", 11, 3, { amp: 20, period: 1.9 });
    p.fill(16, 12, 17, 15, "%");
    p.slab(3, 7, 13, 1);
    p.on("sentinel", 5, 13, { amp: 2 });
    p.slab(18, 27, 9, 1);
    p.mark("G", 24, 9);
    p.fly(12, 7);
  }),

  // ----- Ciénaga -----
  cienagaHojas: sketch(80, 18, (p) => {
    p.ground(0, 5, 14);
    p.pit(6, 72, 17);
    p.row(14, 16, 13, "C");
    p.fill(20, 3, 21, 8, "%");
    p.row(25, 28, 11, "C");
    p.row(37, 39, 13, "C");
    p.fill(43, 9, 44, 14, "%");
    p.row(48, 51, 11, "C");
    p.at("debris", 55, 0, { amp: 15, period: 1.8 });
    p.row(60, 63, 12, "C");
    p.ground(73, 79, 10);
    p.on("coral", 2, 14);
    p.at("spores", 6, 5, { w: 60, h: 10, tint: "spark" });
    p.at("jelly", 32, 5);
    p.fly(43, 5);
  }),
  cienagaGotas: sketch(82, 21, (p) => {
    p.ground(0, 4, 16);
    p.pit(5, 73, 20);
    p.at("orb", 14, 11);
    p.fill(18, 12, 19, 17, "%");
    p.at("orb", 24, 8);
    p.row(32, 35, 13, "C");
    p.fill(39, 2, 40, 7, "%");
    p.ground(45, 48, 14);
    p.on("sentinel", 47, 14, { amp: 2 });
    p.at("orb", 57, 10);
    p.fill(61, 13, 62, 17, "%");
    p.at("orb", 66, 8);
    p.ground(74, 81, 11);
    p.at("jelly", 50, 5);
    p.fly(24, 4);
  }),
  cienagaTronco: sketch(80, 23, (p) => {
    p.ground(0, 4, 17);
    p.pit(5, 71, 21);
    p.at("mover", 14, 15, { w: 3, axis: "x", amp: 5, period: 4 });
    p.fill(22, 0, 23, 9);
    p.fill(22, 10, 23, 13, "%");
    p.row(29, 31, 17, "C");
    p.on("spring", 39, 19);
    p.ground(38, 40, 19);
    p.fill(43, 12, 44, 17, "%");
    p.row(47, 50, 9, "L");
    p.at("mover", 58, 11, { w: 3, axis: "y", amp: 4, period: 3 });
    p.ground(72, 79, 9);
    p.on("glowtree", 34, 20, { h: 16, tint: "life" });
    p.fly(43, 6);
  }),

  // ----- Andamios -----
  andamioCarga: sketch(80, 26, (p) => {
    p.ground(0, 5, 21);
    p.pit(6, 71, 25);
    p.at("mover", 12, 18, { w: 3, axis: "y", amp: 4, period: 3.2 });
    p.fill(18, 0, 19, 9);
    p.row(23, 25, 13, "=");
    p.at("press", 23, 2, { w: 3, amp: 11, period: 2.2 });
    p.fill(28, 6, 42, 10, "<");
    p.row(34, 37, 13, "C");
    p.at("debris", 42, 0, { amp: 24, period: 1.8 });
    p.row(46, 50, 11, "=");
    p.fill(54, 4, 55, 10, "%");
    p.at("orb", 58, 11);
    p.row(63, 65, 14, "C");
    p.ground(72, 79, 14);
    p.on("mural", 76, 14, { variant: 2 });
    p.fly(36, 7);
  }),
  andamioBulbo: sketch(80, 36, (p) => {
    p.ground(0, 10, 20);
    p.ground(11, 34, 33);
    p.fill(17, 24, 34, 27);
    p.fill(17, 28, 17, 32, "H");
    p.row(21, 25, 32, "^");
    p.on("switch", 32, 33, { channel: 4 });
    p.fill(27, 28, 27, 32, "H");
    p.ground(35, 79, 20);
    p.row(18, 20, 18, "C");
    p.row(27, 29, 16, "C");
    p.on("spring", 39, 20);
    p.row(46, 48, 10, "L");
    p.fill(43, 2, 44, 6, "%");
    p.row(43, 52, 19, "^");
    p.slab(56, 59, 6, 1);
    p.on("switch", 58, 6, { channel: 4 });
    p.at("press", 56, 0, { w: 4, amp: 5, period: 2 });
    p.on("sentinel", 60, 20, { amp: 4 });
    p.fill(68, 0, 71, 13);
    p.on("gate", 69, 20, { w: 2, h: 6, channel: 4 });
    p.fly(23, 29);
  }),
  andamioRedes: sketch(82, 24, (p) => {
    p.ground(0, 4, 19);
    p.pit(5, 71, 23);
    p.slab(13, 18, 17);
    p.on("sentinel", 16, 17, { amp: 3 });
    p.row(26, 29, 14, "C");
    p.fill(33, 6, 34, 12, "%");
    p.row(37, 40, 13, "C");
    p.at("debris", 44, 0, { amp: 22, period: 1.7 });
    p.slab(48, 53, 11);
    p.on("sentinel", 51, 11, { amp: 2 });
    p.at("orb", 61, 8);
    p.fill(66, 12, 67, 17, "%");
    p.ground(72, 81, 11);
    p.fly(33, 3);
  }),
  andamioMuro: sketch(56, 42, (p) => {
    p.ground(0, 7, 38);
    p.pit(8, 43, 40);
    p.fill(11, 8, 12, 32);
    p.fill(13, 25, 13, 28, "%");
    p.fill(13, 14, 13, 17, "%");
    p.fill(20, 14, 21, 39);
    p.fill(19, 30, 19, 33, "%");
    p.fill(19, 19, 19, 22, "%");
    p.row(26, 28, 17, "L");
    p.at("debris", 31, 2, { amp: 26, period: 1.8 });
    p.row(35, 37, 14, "C");
    p.fill(39, 0, 40, 5);
    p.fill(39, 6, 40, 13, "H");
    p.ground(44, 55, 11);
    p.on("radio", 48, 11);
    p.on("backpack", 51, 11);
    p.fly(16, 10);
  }),

  // ----- El cielo -----
  cieloSendero: sketch(76, 22, (p) => {
    p.ground(0, 7, 17);
    p.pit(8, 67, 21);
    p.row(16, 18, 14, "C");
    p.at("debris", 22, 0, { amp: 20, period: 1.8 });
    p.ground(28, 35, 15);
    p.on("mural", 32, 15, { variant: 3 });
    p.on("sentinel", 34, 15, { amp: 4 });
    p.at("orb", 44, 11);
    p.fill(48, 12, 49, 17, "%");
    p.row(54, 56, 12, "C");
    p.at("debris", 60, 0, { amp: 20, period: 1.7, phase: 0.5 });
    p.ground(68, 75, 12);
    p.on("campfire", 71, 12);
    p.fly(48, 7);
  }),
  cieloMaquina: sketch(112, 44, (p) => {
    p.ground(0, 111, 32);
    // abajo: la cámara de los dormidos
    p.fill(12, 32, 14, 40, ".");
    p.fill(15, 35, 46, 40, ".");
    p.row(24, 28, 40, "^");
    p.on("sentinel", 20, 41, { amp: 3 });
    p.fill(33, 35, 34, 40, "H");
    p.on("sentinel", 38, 41, { amp: 3 });
    p.on("switch", 44, 41);
    // en el medio: lo que quedó del andamio
    p.on("machine", 58, 32);
    p.row(40, 42, 26, "=");
    p.at("mover", 34, 19, { w: 3, axis: "y", amp: 4, period: 3.2 });
    p.fill(38, 11, 39, 16, "%");
    p.row(44, 46, 13, "C");
    p.at("press", 55, 0, { w: 5, amp: 9, period: 2.1 });
    p.slab(55, 61, 10, 1);
    p.on("switch", 60, 10);
    // a la derecha: entre las copas
    p.on("spring", 74, 32);
    p.row(79, 81, 22, "L");
    p.fill(75, 13, 76, 19, "%");
    p.at("orb", 88, 15);
    p.slab(79, 82, 9, 1);
    p.on("switch", 80, 9);
    p.fill(102, 0, 105, 25);
    p.on("gate", 103, 32, { w: 2, h: 6 });
    p.at("spores", 0, 8, { w: 60, h: 22 });
    p.at("spores", 46, 8, { w: 52, h: 22, tint: "gold" });
    p.on("glowtree", 22, 32, { h: 15, tint: "spark" });
    p.on("glowtree", 94, 32, { h: 17, tint: "rose" });
    p.fly(68, 7);
    p.fly(30, 37);
  }),
  // la máquina en marcha: aire caliente, chapas que se sueltan y la punta allá arriba
  cieloAscenso: sketch(58, 72, (p) => {
    p.ground(0, 13, 68);
    p.pit(14, 40, 70);
    p.fill(41, 6, 42, 71);
    p.ground(43, 57, 6);
    p.fill(10, 0, 11, 58);
    p.fill(17, 54, 20, 69, "~");
    p.fill(19, 60, 20, 61, "%");
    p.row(26, 28, 54, "=");
    p.at("debris", 31, 30, { amp: 30, period: 1.8 });
    p.at("mover", 34, 48, { w: 3, axis: "y", amp: 4, period: 3 });
    p.row(23, 25, 42, "C");
    p.at("debris", 20, 22, { amp: 30, period: 1.7, phase: 0.5 });
    p.fill(28, 36, 29, 41, "%");
    p.at("orb", 16, 38);
    p.row(23, 25, 32, "L");
    p.fill(33, 18, 36, 34, "~");
    p.fill(33, 26, 34, 27, "%");
    p.row(24, 26, 18, "C");
    p.at("debris", 29, 0, { amp: 22, period: 1.6 });
    p.at("orb", 17, 13);
    p.row(24, 27, 8, "=");
    p.at("orb", 34, 5);
    p.at("glow", 26, 30, { tint: "gold", r: 12, blink: true });
    p.at("glow", 26, 12, { tint: "gold", r: 12, blink: true });
    p.at("embers", 13, 68, { w: 28, h: 30 });
    p.on("antenna", 47, 6);
    p.on("radio", 45, 6);
    p.fly(14, 26);
  }),
};
