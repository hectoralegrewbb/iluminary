import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Capítulo 7, Las cápsulas: la planta por dentro. Línea de montaje (prensas y láseres sobre cintas),
 * Ronda (guardias), Archivo (una torre de cápsulas), Núcleo (el examen) y Escape (todo se viene abajo).
 * Acá las siluetas ya no dejan dudas, aunque nadie las explique.
 */

const beam = (p: Pen, x: number, top: number, on: number, off: number, phase = 0) => {
  p.fill(x, 0, x, top - 1);
  p.at("laser", x, top, { on, off, phase });
};

const ANCHO = 30;
/** Paredes de la torre del Archivo. */
const walls = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(ANCHO - 2, 0, ANCHO - 1, h - 1);
};

export const ROOMS8: Record<string, Chunk> = {
  // ----- Línea de montaje -----
  lineaCinta: sketch(82, 17, (p) => {
    p.slab(0, 4, 14);
    p.row(5, 70, 14, ")");
    p.fill(8, 0, 68, 2);
    p.at("press", 13, 3, { w: 5, amp: 12, period: 2.1 });
    p.fill(21, 12, 22, 13, "%");
    p.fill(33, 3, 34, 7, "%");
    p.at("press", 27, 3, { w: 5, amp: 12, period: 2.1, phase: 0.5 });
    beam(p, 37, 3, 0.9, 1.1);
    p.fill(41, 11, 42, 13, "%");
    p.at("press", 47, 3, { w: 5, amp: 12, period: 1.9 });
    p.fill(56, 12, 58, 13, "%");
    p.fill(56, 0, 58, 5, "%");
    p.at("press", 63, 3, { w: 5, amp: 12, period: 1.9, phase: 0.5 });
    p.slab(71, 81, 14);
    (["shadow", "curled", "curled", "standing"] as const).forEach((inside, i) => p.on("tube", 8 + i * 16, 14, { mode: "wake", inside, tint: (["life", "gold", "spark", "ember"] as const)[i], h: 7 }));
    p.fly(37, 5);
  }),
  lineaPisos: sketch(62, 34, (p) => {
    p.slab(0, 4, 30);
    p.row(5, 36, 30, "(");
    p.at("press", 12, 21, { w: 4, amp: 10, period: 2.1 });
    p.fill(19, 27, 20, 29, "%");
    p.at("press", 25, 21, { w: 4, amp: 10, period: 2.1, phase: 0.5 });
    p.slab(37, 40, 30);
    p.slab(46, 48, 25);
    p.fill(9, 19, 42, 20);
    p.at("drone", 45, 19, { axis: "x", amp: 3, period: 2.2 });
    p.row(9, 42, 18, ")");
    p.at("press", 32, 9, { w: 4, amp: 10, period: 2 });
    p.fill(25, 15, 26, 17, "%");
    p.fill(38, 21, 40, 23, "%");
    p.at("press", 17, 9, { w: 4, amp: 10, period: 2, phase: 0.5 });
    p.slab(3, 5, 13);
    p.row(9, 34, 8, "(");
    p.at("drone", 16, 5, { axis: "y", amp: 2.5, period: 1.9 });
    p.at("drone", 27, 5, { axis: "y", amp: 2.5, period: 1.9, phase: 0.5 });
    p.slab(46, 61, 8);
    p.on("tube", 54, 8, { mode: "wake", inside: "standing", tint: "spark", h: 6 });
    p.fly(5, 6);
  }),
  lineaCorte: sketch(74, 19, (p) => {
    p.slab(0, 4, 15);
    p.row(11, 13, 14, "C");
    beam(p, 18, 2, 0.9, 1.1);
    p.row(23, 25, 13, "C");
    p.at("press", 22, 1, { w: 5, amp: 13, period: 2.3 });
    beam(p, 31, 2, 0.9, 1.1, 0.5);
    p.row(37, 41, 12, "(");
    p.fill(37, 0, 38, 6, "%");
    beam(p, 46, 2, 0.9, 1.1);
    p.row(51, 53, 10, "C");
    p.at("drone", 58, 7, { axis: "y", amp: 4, period: 2 });
    p.slab(65, 73, 9);
    p.on("tube", 69, 9, { mode: "wake", inside: "hand", tint: "life", h: 6 });
    p.fly(31, 5);
  }),

  // ----- Ronda -----
  rondaPasillo: sketch(84, 17, (p) => {
    p.slab(0, 83, 14);
    p.fill(8, 0, 74, 3);
    p.on("guard", 15, 14, { amp: 5, period: 2.6 });
    p.row(21, 25, 13, "^");
    p.at("laser", 23, 4, { on: 0.9, off: 1.1 });
    p.on("guard", 32, 14, { amp: 5, period: 2.4, phase: 0.4 });
    p.at("drone", 32, 9, { axis: "x", amp: 6, period: 2.2 });
    p.row(38, 44, 13, "^");
    p.fill(40, 4, 42, 7, "%");
    p.on("guard", 50, 14, { amp: 4, period: 2.2 });
    p.at("press", 49, 4, { w: 4, amp: 10, period: 2 });
    p.row(56, 62, 13, "^");
    p.at("laser", 59, 4, { on: 0.9, off: 1.1, phase: 0.5 });
    p.on("guard", 68, 14, { amp: 4, period: 2.2 });
    for (const [x, tint, inside] of [[11, "life", "standing"], [28, "gold", "curled"], [46, "spark", "hand"], [65, "ember", "standing"]] as const) p.on("tube", x, 14, { mode: "wake", tint, inside, h: 7 });
    p.fly(41, 9);
  }),
  rondaLlave: sketch(66, 32, (p) => {
    p.ground(0, 65, 28);
    p.on("guard", 16, 28, { amp: 9, period: 3.6 });
    p.row(27, 31, 27, "^");
    p.slab(8, 12, 22, 1);
    p.on("crawler", 10, 22, { period: 3.6 });
    p.slab(20, 28, 17, 1);
    p.on("guard", 24, 17, { amp: 4, period: 2.4 });
    p.at("drone", 16, 15, { axis: "y", amp: 4, period: 2 });
    p.slab(8, 11, 11, 1);
    p.at("press", 8, 1, { w: 4, amp: 9, period: 2 });
    p.slab(20, 24, 6, 1);
    p.on("switch", 23, 6);
    p.on("crawler", 21, 6, { period: 3 });
    p.fill(29, 5, 30, 10, "%");
    p.fill(46, 0, 49, 21);
    p.on("gate", 47, 28, { w: 2, h: 6 });
    p.on("tube", 39, 28, { mode: "wake", inside: "standing", tint: "ember", h: 9, w: 4 });
    p.on("tube", 57, 28, { mode: "wake", inside: "hand", tint: "spark", h: 9, w: 4 });
    p.fly(30, 13);
  }),
  rondaAlta: sketch(74, 21, (p) => {
    p.slab(0, 4, 17);
    p.row(13, 18, 16, "(");
    p.on("crawler", 16, 16, { period: 3.6 });
    p.fill(23, 0, 24, 8, "%");
    p.slab(29, 35, 14);
    p.on("guard", 32, 14, { amp: 3, period: 2 });
    beam(p, 40, 2, 0.9, 1.1);
    p.row(45, 47, 12, "=");
    p.at("drone", 46, 8, { axis: "x", amp: 5, period: 2.2 });
    p.fill(52, 0, 53, 5, "%");
    p.slab(57, 59, 10);
    p.on("crawler", 58, 10, { period: 2.8 });
    p.slab(67, 73, 8);
    p.on("tube", 71, 8, { mode: "wake", inside: "curled", tint: "gold", h: 6 });
    p.fly(52, 8);
  }),

  // ----- Archivo: torre, de abajo hacia arriba -----
  archivoBase: sketch(ANCHO, 30, (p) => {
    walls(p, 30);
    p.fill(2, 28, ANCHO - 3, 29);
    p.mark("P", 5, 28);
    p.on("tube", 13, 28, { mode: "wake", inside: "curled", tint: "gold", h: 6, w: 4 });
    p.slab(18, 23, 23, 1);
    p.on("crawler", 20, 23, { period: 3.8 });
    p.on("tube", 21, 23, { mode: "wake", inside: "curled", tint: "spark", h: 5 });
    p.slab(6, 10, 18, 1);
    p.fill(12, 21, 13, 23, "%");
    p.on("guard", 8, 18, { amp: 3, period: 2.2 });
    p.on("tube", 9, 18, { mode: "wake", inside: "standing", tint: "ember", h: 6 });
    p.fill(15, 14, 16, 17, "%");
    p.slab(19, 24, 12, 1);
    p.on("crawler", 22, 12, { period: 3.6, flip: true });
    p.on("tube", 22, 12, { mode: "wake", inside: "hand", tint: "life", h: 6 });
    p.row(6, 9, 7, "=");
    p.at("drone", 14, 6, { axis: "x", amp: 7, period: 2.6 });
    p.fly(25, 6);
  }),
  archivoLuz: sketch(ANCHO, 32, (p) => {
    walls(p, 32);
    p.fill(2, 30, 11, 31);
    p.fill(18, 30, ANCHO - 3, 31);
    p.row(12, 17, 30, "=");
    p.mark("F", 21, 30);
    p.on("tube", 25, 30, { mode: "wake", inside: "standing", tint: "gold", h: 7 });
    p.at("mover", 6, 23, { w: 3, axis: "y", amp: 4, period: 3.6 });
    p.at("laser", 2, 22, { dir: "right", on: 0.9, off: 1.3 });
    p.slab(17, 20, 17, 1);
    p.on("crawler", 18, 17, { period: 3 });
    p.at("laser", 2, 14, { dir: "right", on: 0.9, off: 1.3, phase: 0.5 });
    p.slab(6, 9, 11, 1);
    p.at("press", 6, 1, { w: 4, amp: 9, period: 2.1 });
    p.row(19, 21, 6, "=");
    p.at("drone", 15, 5, { axis: "y", amp: 4, period: 2 });
    p.fly(25, 12);
  }),
  archivoCae: sketch(ANCHO, 32, (p) => {
    walls(p, 32);
    p.fill(2, 30, 15, 31);
    p.fill(22, 30, ANCHO - 3, 31);
    p.row(16, 21, 30, "=");
    p.mark("F", 11, 30);
    p.on("tube", 6, 30, { mode: "wake", inside: "standing", tint: "life", h: 8 });
    p.row(4, 6, 24, "C");
    p.at("drone", 12, 22, { axis: "x", amp: 5, period: 2.4 });
    p.row(17, 19, 20, "C");
    p.fill(26, 14, 27, 22, "%");
    p.row(6, 8, 15, "C");
    p.at("drone", 14, 14, { axis: "y", amp: 4, period: 2, phase: 0.4 });
    p.slab(20, 23, 11, 1);
    p.on("crawler", 21, 11, { period: 2.8 });
    p.row(7, 9, 6, "C");
    p.at("drone", 15, 6, { axis: "x", amp: 6, period: 2.4 });
    p.fly(24, 4);
  }),
  archivoCima: sketch(ANCHO, 28, (p) => {
    walls(p, 28);
    p.fill(0, 0, ANCHO - 1, 1);
    p.fill(2, 26, 5, 27);
    p.fill(12, 26, ANCHO - 3, 27);
    p.row(6, 11, 26, "=");
    p.mark("F", 15, 26);
    p.on("tube", 21, 26, { mode: "broken", tint: "gold", h: 7 });
    p.on("tube", 25, 26, { mode: "broken", tint: "life", h: 6 });
    p.row(4, 6, 20, "=");
    p.at("laser", 2, 17, { dir: "right", on: 0.9, off: 1.2 });
    p.at("orb", 14, 15);
    p.at("drone", 12, 12, { axis: "y", amp: 4, period: 2 });
    p.fill(17, 9, 18, 12, "%");
    p.slab(21, 27, 13, 1);
    p.on("guard", 24, 13, { amp: 3, period: 2.2 });
    p.slab(4, 16, 8, 1);
    p.on("tube", 8, 8, { mode: "breaks", inside: "none", tint: "spark", h: 6, w: 4 });
    p.mark("G", 13, 8);
    p.fly(24, 6);
  }),

  // ----- Núcleo -----
  nucleoAnillo: sketch(78, 21, (p) => {
    p.slab(0, 5, 16);
    p.on("tube", 3, 16, { mode: "wake", inside: "standing", tint: "life", h: 8 });
    p.at("orb", 14, 11);
    beam(p, 19, 2, 0.8, 1.2);
    p.at("orb", 24, 8);
    p.slab(34, 40, 13);
    p.at("reactor", 37, 12, { tint: "gold" });
    p.on("guard", 37, 13, { amp: 3, period: 2 });
    beam(p, 46, 2, 0.8, 1.2, 0.5);
    p.at("orb", 50, 8);
    p.at("drone", 56, 8, { axis: "y", amp: 4, period: 2 });
    p.slab(61, 63, 12);
    p.on("crawler", 62, 12, { period: 2.8 });
    p.slab(71, 77, 10);
    p.on("tube", 75, 10, { mode: "wake", inside: "hand", tint: "ember", h: 6 });
    p.fly(37, 4);
  }),
  nucleoLlave: sketch(74, 30, (p) => {
    p.ground(0, 5, 18);
    p.ground(6, 38, 25);
    p.row(9, 34, 25, "(");
    p.fill(14, 23, 15, 24, "%");
    p.at("press", 19, 14, { w: 4, amp: 10, period: 2 });
    beam(p, 27, 14, 0.9, 1.1);
    p.fill(17, 12, 30, 13);
    p.row(35, 35, 24, "^");
    p.on("switch", 37, 25, { channel: 3 });
    p.ground(39, 73, 18);
    p.row(43, 45, 13, "=");
    p.fill(40, 3, 41, 7, "%");
    p.at("drone", 50, 11, { axis: "y", amp: 4, period: 2 });
    p.slab(34, 38, 8, 1);
    p.on("switch", 35, 8, { channel: 3 });
    p.on("crawler", 37, 8, { period: 3.2 });
    p.on("guard", 54, 18, { amp: 4, period: 2.4 });
    p.row(43, 48, 17, "^");
    p.fill(62, 0, 65, 11);
    p.on("gate", 63, 18, { w: 2, h: 6, channel: 3 });
    p.on("tube", 69, 18, { mode: "wake", inside: "standing", tint: "gold", h: 8, w: 4 });
    p.fly(24, 9);
  }),
  nucleoVacio: sketch(88, 21, (p) => {
    p.slab(0, 4, 16);
    p.row(12, 14, 14, "C");
    beam(p, 19, 2, 0.8, 1.2);
    p.at("mover", 28, 14, { w: 3, axis: "x", amp: 4, period: 3.2 });
    p.fill(27, 4, 30, 8, "%");
    beam(p, 38, 2, 0.8, 1.2, 0.5);
    p.row(43, 47, 13, "(");
    p.at("press", 43, 2, { w: 5, amp: 12, period: 2.1 });
    p.at("orb", 57, 9);
    p.at("drone", 62, 8, { axis: "y", amp: 4, period: 2 });
    p.slab(69, 71, 13);
    p.on("crawler", 70, 13, { period: 2.6 });
    p.slab(80, 87, 11);
    p.on("tube", 84, 11, { mode: "wake", inside: "standing", tint: "spark", h: 6 });
    p.fly(38, 7);
  }),
  nucleoPozo: sketch(52, 40, (p) => {
    p.ground(0, 9, 36);
    p.pit(10, 41, 38);
    p.fill(10, 0, 11, 26);
    p.row(15, 17, 32, "=");
    p.fill(22, 16, 23, 33);
    p.fill(12, 22, 12, 25, "%");
    p.fill(21, 27, 21, 29, "%");
    p.at("laser", 12, 20, { dir: "right", on: 0.9, off: 1.2 });
    p.row(13, 15, 14, "=");
    p.at("press", 13, 3, { w: 3, amp: 10, period: 2.1 });
    p.at("drone", 26, 10, { axis: "y", amp: 4, period: 2 });
    p.row(31, 33, 14, "C");
    p.fill(36, 0, 37, 5, "%");
    p.slab(42, 51, 9, 31);
    p.on("tube", 47, 9, { mode: "wake", inside: "hand", tint: "gold", h: 6 });
    p.fly(31, 9);
  }),

  // ----- Escape: cuatro corridas, cada una con su desastre -----
  // la planta se apaga: prensas que ya no paran y techo que se cae
  escapeUno: sketch(108, 18, (p) => {
    p.slab(0, 30, 14);
    p.at("debris", 15, 0, { amp: 14, period: 1.9 });
    p.at("press", 23, 2, { w: 4, amp: 12, period: 1.8 });
    p.row(31, 46, 14, ")");
    p.at("debris", 38, 0, { amp: 14, period: 1.7, phase: 0.4 });
    p.fill(43, 12, 44, 13, "%");
    p.row(55, 58, 13, "C");
    p.slab(66, 78, 11);
    p.at("press", 70, 0, { w: 4, amp: 12, period: 1.8, phase: 0.3 });
    p.row(86, 88, 10, "C");
    p.slab(97, 107, 10);
    p.at("blast", 0, 2, { w: 60, h: 10 });
    p.at("blast", 58, 1, { w: 50, h: 9 });
    for (const [x, y, tint, inside] of [[7, 14, "spark", "standing"], [19, 14, "life", "hand"], [75, 11, "gold", "standing"], [103, 10, "ember", "curled"]] as const) p.on("tube", x, y, { mode: "lit", tint, inside, h: 7 });
    p.fly(62, 6);
  }),
  // por afuera: los pisos se sueltan de a uno
  escapeDos: sketch(116, 24, (p) => {
    p.slab(0, 7, 18);
    p.row(15, 17, 17, "C");
    p.row(25, 27, 15, "C");
    p.at("debris", 31, 0, { amp: 22, period: 1.8 });
    p.on("spring", 36, 17);
    p.slab(35, 37, 17);
    p.slab(45, 55, 9);
    p.on("tube", 50, 9, { mode: "lit", tint: "ember", inside: "standing", h: 6 });
    p.at("orb", 64, 7);
    p.at("debris", 68, 0, { amp: 22, period: 1.7, phase: 0.5 });
    p.row(73, 76, 10, "C");
    p.row(83, 86, 13, "C");
    p.at("debris", 90, 0, { amp: 22, period: 1.6 });
    p.row(93, 96, 14, "C");
    p.slab(105, 115, 13);
    p.on("tube", 111, 13, { mode: "lit", tint: "life", inside: "hand", h: 7 });
    p.at("blast", 0, 2, { w: 60, h: 12 });
    p.at("blast", 58, 2, { w: 56, h: 12 });
    p.fly(64, 3);
  }),
  // hacia arriba: hay que trepar con el fuego atrás
  escapeTres: sketch(104, 40, (p) => {
    p.slab(0, 10, 36);
    p.slab(17, 20, 32);
    p.at("debris", 24, 10, { amp: 26, period: 1.8 });
    p.on("spring", 29, 33);
    p.slab(28, 30, 33);
    p.slab(38, 42, 24);
    p.row(50, 52, 20, "C");
    p.at("debris", 47, 2, { amp: 26, period: 1.7, phase: 0.4 });
    p.on("spring", 60, 21);
    p.slab(59, 61, 21);
    p.slab(69, 74, 12);
    p.fill(65, 0, 66, 4, "%");
    p.at("orb", 83, 9);
    p.at("debris", 87, 0, { amp: 22, period: 1.7 });
    p.slab(94, 103, 10);
    p.on("tube", 40, 24, { mode: "lit", tint: "gold", inside: "standing", h: 6 });
    p.on("tube", 72, 12, { mode: "lit", tint: "spark", inside: "curled", h: 6 });
    p.at("blast", 0, 6, { w: 60, h: 24 });
    p.at("blast", 50, 2, { w: 54, h: 18 });
    p.fly(60, 9);
  }),
  // el último pasillo entero sobre cintas, y el salto afuera
  escapeCuatro: sketch(138, 20, (p) => {
    p.slab(0, 5, 14);
    p.row(6, 34, 14, ")");
    p.at("press", 14, 2, { w: 4, amp: 12, period: 1.7 });
    p.fill(22, 12, 23, 13, "%");
    p.at("debris", 28, 0, { amp: 14, period: 1.5 });
    p.row(44, 58, 13, ")");
    p.fill(50, 11, 51, 12, "%");
    p.at("debris", 55, 0, { amp: 13, period: 1.5, phase: 0.5 });
    p.at("orb", 68, 9);
    p.row(76, 79, 12, "C");
    p.at("debris", 82, 0, { amp: 18, period: 1.5 });
    p.row(86, 89, 10, "C");
    p.on("spring", 97, 14);
    p.slab(96, 98, 14);
    p.at("orb", 107, 6);
    p.at("orb", 116, 7);
    p.slab(127, 137, 12);
    p.on("tube", 132, 12, { mode: "lit", tint: "spark", inside: "standing", h: 7 });
    p.at("blast", 0, 1, { w: 60, h: 11 });
    p.at("blast", 60, 1, { w: 60, h: 11 });
    p.fly(107, 3);
  }),
};
