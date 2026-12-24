import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Capítulo 7, Las cápsulas: la planta por dentro. Línea de montaje (cintas y láseres), Ronda (guardias),
 * Archivo (una torre de cápsulas), Núcleo (el examen) y Escape (todo se viene abajo).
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
  lineaCinta: sketch(72, 15, (p) => {
    p.slab(0, 5, 12);
    p.row(6, 61, 12, ")");
    p.slab(62, 71, 12);
    beam(p, 18, 3, 1, 1.6);
    beam(p, 30, 3, 1, 1.6, 0.5);
    beam(p, 42, 3, 1.2, 1.4, 0.2);
    beam(p, 54, 3, 1.2, 1.4, 0.7);
    (["none", "shadow", "curled", "curled", "standing"] as const).forEach((inside, i) => p.on("tube", 12 + i * 12, 12, { mode: i ? "wake" : "lit", inside, tint: (["spark", "life", "gold", "rose", "ember"] as const)[i], h: 7 }));
    p.on("arm", 24, 12);
    p.on("arm", 48, 12, { flip: true });
    p.fly(36, 5);
  }),
  lineaPisos: sketch(50, 24, (p) => {
    p.slab(0, 5, 20);
    p.row(9, 32, 20, "(");
    p.at("drone", 20, 17, { axis: "y", amp: 2.5, period: 2.4 });
    p.slab(33, 38, 20);
    p.slab(41, 43, 16);
    p.row(12, 35, 12, "(");
    p.at("drone", 24, 9, { axis: "y", amp: 2.5, period: 2.4, phase: 0.5 });
    p.on("tube", 45, 6, { mode: "wake", inside: "standing", tint: "spark", h: 5 });
    p.slab(5, 8, 10);
    p.row(12, 32, 6, ")");
    p.slab(40, 49, 6);
    p.fly(6, 6);
  }),
  lineaCorte: sketch(62, 17, (p) => {
    p.slab(0, 5, 13);
    p.row(6, 14, 13, ")");
    beam(p, 18, 2, 0.9, 1.6);
    p.row(22, 26, 12, "C");
    beam(p, 30, 2, 0.9, 1.6, 0.5);
    p.row(34, 42, 11, "(");
    p.fill(38, 9, 39, 10, "%");
    beam(p, 47, 2, 0.9, 1.6, 0.25);
    p.slab(52, 61, 10);
    p.on("tube", 56, 10, { mode: "wake", inside: "hand", tint: "life", h: 6 });
    p.fly(30, 6);
  }),

  // ----- Ronda -----
  rondaPasillo: sketch(64, 14, (p) => {
    p.slab(0, 63, 11);
    p.on("guard", 14, 11, { amp: 8, period: 5 });
    beam(p, 25, 3, 1.1, 1.7);
    p.on("guard", 34, 11, { amp: 7, period: 4.4, phase: 0.4 });
    beam(p, 43, 3, 1.1, 1.7, 0.5);
    p.on("guard", 51, 11, { amp: 6, period: 4 });
    for (const [x, tint, inside] of [[9, "life", "standing"], [20, "rose", "curled"], [30, "gold", "hand"], [47, "spark", "standing"]] as const) p.on("tube", x, 11, { mode: "wake", tint, inside, h: 7 });
    p.row(32, 36, 7, "=");
    p.fly(34, 3);
  }),
  rondaLlave: sketch(56, 26, (p) => {
    p.ground(0, 55, 22);
    p.on("guard", 16, 22, { amp: 9, period: 5 });
    p.slab(8, 13, 17, 1);
    p.slab(18, 28, 13, 1);
    p.on("guard", 23, 13, { amp: 5, period: 3.6 });
    p.slab(8, 12, 9, 1);
    p.on("switch", 9, 9);
    p.fill(38, 0, 41, 15);
    p.on("gate", 39, 22, { w: 2, h: 6 });
    p.on("tube", 32, 22, { mode: "wake", inside: "standing", tint: "ember", h: 8, w: 4 });
    p.on("tube", 48, 22, { mode: "wake", inside: "hand", tint: "spark", h: 8, w: 4 });
    p.fly(33, 9);
  }),
  rondaAlta: sketch(60, 19, (p) => {
    p.slab(0, 5, 15);
    p.row(10, 20, 14, "(");
    p.at("drone", 15, 11, { axis: "x", amp: 4, period: 3 });
    p.slab(26, 34, 12);
    p.on("guard", 30, 12, { amp: 4, period: 3 });
    beam(p, 39, 2, 0.9, 1.5);
    p.row(43, 47, 10, "=");
    p.at("drone", 45, 7, { axis: "x", amp: 4, period: 2.8, phase: 0.5 });
    p.on("tube", 56, 8, { mode: "wake", inside: "curled", tint: "ember", h: 6 });
    p.slab(52, 59, 8);
    p.fly(39, 7);
  }),

  // ----- Archivo: torre, de abajo hacia arriba -----
  archivoBase: sketch(ANCHO, 26, (p) => {
    walls(p, 26);
    p.fill(2, 24, ANCHO - 3, 25);
    p.mark("P", 5, 24);
    p.row(16, 25, 19, "=");
    p.on("tube", 22, 19, { mode: "wake", inside: "curled", tint: "spark", h: 5 });
    p.row(4, 12, 15, "=");
    p.on("tube", 7, 15, { mode: "wake", inside: "standing", tint: "rose", h: 6 });
    p.row(17, 25, 10, "=");
    p.on("tube", 22, 10, { mode: "wake", inside: "hand", tint: "life", h: 6 });
    p.row(4, 12, 5, "=");
    p.on("tube", 14, 24, { mode: "dark", h: 6, w: 4 });
    p.fly(26, 6);
  }),
  archivoLuz: sketch(ANCHO, 28, (p) => {
    walls(p, 28);
    p.fill(2, 26, 11, 27);
    p.fill(18, 26, ANCHO - 3, 27);
    p.row(12, 17, 26, "=");
    p.mark("F", 21, 26);
    p.on("tube", 25, 26, { mode: "wake", inside: "standing", tint: "gold", h: 7 });
    p.at("mover", 7, 18, { w: 4, axis: "y", amp: 4, period: 5 });
    p.at("laser", 2, 19, { dir: "right", on: 1.1, off: 2 });
    p.slab(17, 27, 15, 1);
    p.on("tube", 24, 15, { mode: "wake", inside: "hand", tint: "ember", h: 6 });
    p.at("laser", 2, 11, { dir: "right", on: 1, off: 1.8, phase: 0.5 });
    p.row(9, 13, 9, "=");
    p.row(17, 21, 4, "=");
    p.fly(5, 5);
  }),
  archivoCae: sketch(ANCHO, 28, (p) => {
    walls(p, 28);
    p.fill(2, 26, 15, 27);
    p.fill(22, 26, ANCHO - 3, 27);
    p.row(16, 21, 26, "=");
    p.mark("F", 11, 26);
    p.on("tube", 6, 26, { mode: "wake", inside: "curled", tint: "life", h: 8 });
    p.row(4, 7, 21, "C");
    p.row(12, 15, 17, "C");
    p.at("drone", 18, 19, { axis: "x", amp: 6, period: 3.4 });
    p.row(21, 26, 13, "=");
    p.on("tube", 24, 13, { mode: "wake", inside: "standing", tint: "spark", h: 6 });
    p.row(12, 15, 9, "C");
    p.at("drone", 14, 6, { axis: "x", amp: 7, period: 3.6, phase: 0.4 });
    p.row(4, 8, 5, "=");
    p.fly(25, 4);
  }),
  archivoCima: sketch(ANCHO, 24, (p) => {
    walls(p, 24);
    p.fill(0, 0, ANCHO - 1, 1);
    p.fill(2, 22, 5, 23);
    p.fill(12, 22, ANCHO - 3, 23);
    p.row(6, 11, 22, "=");
    p.mark("F", 15, 22);
    p.on("tube", 21, 22, { mode: "broken", tint: "gold", h: 7 });
    p.on("tube", 25, 22, { mode: "broken", tint: "life", h: 6 });
    p.row(4, 9, 17, "=");
    p.row(13, 25, 12, "=");
    p.on("tube", 18, 12, { mode: "breaks", inside: "none", tint: "rose", h: 7, w: 4 });
    p.mark("G", 24, 12);
    p.fly(6, 11);
  }),

  // ----- Núcleo -----
  nucleoAnillo: sketch(70, 20, (p) => {
    p.slab(0, 6, 15);
    p.at("orb", 14, 11);
    beam(p, 19, 2, 0.8, 1.6);
    p.at("orb", 24, 9);
    p.slab(31, 39, 12);
    p.at("reactor", 35, 11, { tint: "gold" });
    p.on("guard", 35, 12, { amp: 4, period: 3 });
    beam(p, 44, 2, 0.8, 1.6, 0.5);
    p.at("orb", 48, 8);
    p.at("drone", 54, 8, { axis: "y", amp: 4, period: 2.6 });
    p.on("tube", 3, 15, { mode: "wake", inside: "standing", tint: "life", h: 8 });
    p.on("tube", 66, 10, { mode: "wake", inside: "hand", tint: "ember", h: 6 });
    p.slab(61, 69, 10);
    p.fly(35, 4);
  }),
  nucleoLlave: sketch(62, 24, (p) => {
    p.ground(0, 5, 16);
    p.ground(6, 31, 20);
    p.row(9, 28, 20, "(");
    p.on("switch", 30, 20, { channel: 3 });
    beam(p, 20, 9, 1, 1.5);
    p.at("drone", 14, 16, { axis: "y", amp: 3, period: 2.6 });
    p.ground(32, 61, 16);
    p.slab(36, 40, 11, 1);
    p.at("drone", 42, 13, { axis: "x", amp: 4, period: 3 });
    p.fill(48, 0, 51, 9);
    p.on("gate", 49, 16, { w: 2, h: 6, channel: 3 });
    p.on("tube", 56, 16, { mode: "wake", inside: "standing", tint: "rose", h: 8, w: 4 });
    p.fly(38, 7);
  }),
  nucleoVacio: sketch(80, 19, (p) => {
    p.slab(0, 5, 14);
    p.row(11, 13, 13, "C");
    beam(p, 18, 2, 0.8, 1.5);
    p.at("mover", 27, 12, { w: 3, axis: "x", amp: 4, period: 4 });
    p.fill(27, 5, 30, 7, "%");
    beam(p, 38, 2, 0.8, 1.5, 0.5);
    p.row(43, 49, 11, "(");
    p.at("orb", 57, 8);
    p.at("drone", 62, 7, { axis: "y", amp: 4, period: 2.4 });
    p.slab(70, 79, 10);
    p.on("tube", 75, 10, { mode: "wake", inside: "standing", tint: "spark", h: 6 });
    p.fly(38, 6);
  }),
  nucleoPozo: sketch(44, 30, (p) => {
    p.ground(0, 9, 26);
    p.pit(10, 33, 28);
    p.fill(10, 0, 10, 17);
    p.row(14, 18, 23, "=");
    p.fill(23, 12, 24, 23);
    p.at("laser", 11, 15, { dir: "right", on: 0.9, off: 1.7 });
    p.row(12, 15, 10, "=");
    p.at("drone", 20, 8, { axis: "x", amp: 5, period: 3 });
    p.row(26, 29, 14, "C");
    p.slab(34, 43, 8, 22);
    p.on("tube", 39, 8, { mode: "wake", inside: "hand", tint: "gold", h: 6 });
    p.fly(28, 9);
  }),

  // ----- Escape -----
  escapeUno: sketch(112, 17, (p) => {
    p.slab(0, 24, 13);
    p.slab(29, 42, 13);
    p.fill(36, 12, 38, 12);
    p.row(43, 56, 13, ")");
    p.slab(64, 76, 12);
    p.row(81, 85, 10, "C");
    p.row(90, 94, 9, "C");
    p.slab(99, 111, 9);
    p.at("blast", 0, 2, { w: 60, h: 10 });
    p.at("blast", 60, 1, { w: 50, h: 9 });
    for (const [x, y, tint, inside] of [[8, 13, "spark", "standing"], [17, 13, "rose", "hand"], [33, 13, "life", "curled"], [70, 12, "gold", "standing"], [104, 9, "ember", "hand"]] as const) p.on("tube", x, y, { mode: "lit", tint, inside, h: 7 });
    p.fly(60, 7);
  }),
  escapeDos: sketch(116, 20, (p) => {
    p.slab(0, 10, 14);
    p.on("spring", 14, 15);
    p.slab(13, 15, 15);
    p.slab(21, 36, 8);
    p.on("tube", 29, 8, { mode: "lit", tint: "rose", inside: "standing", h: 6 });
    p.row(37, 48, 8, ")");
    p.at("orb", 56, 6);
    p.slab(64, 74, 9);
    p.fill(69, 7, 69, 8, "%");
    p.row(79, 83, 10, "C");
    p.row(88, 92, 11, "C");
    p.slab(97, 115, 12);
    p.on("tube", 103, 12, { mode: "lit", tint: "life", inside: "hand", h: 7 });
    p.at("blast", 0, 2, { w: 60, h: 10 });
    p.at("blast", 58, 2, { w: 56, h: 10 });
    p.fly(56, 3);
  }),
  escapeTres: sketch(126, 22, (p) => {
    p.slab(0, 9, 10);
    p.row(10, 21, 10, ")");
    p.row(29, 33, 11, "C");
    p.slab(39, 52, 13);
    p.fill(46, 11, 47, 12, "%");
    p.on("spring", 57, 16);
    p.slab(56, 58, 16);
    p.slab(64, 74, 9);
    p.at("orb", 82, 7);
    p.row(89, 93, 9, "C");
    p.row(97, 108, 10, ")");
    p.slab(117, 125, 11);
    p.on("tube", 5, 10, { mode: "lit", tint: "spark", inside: "curled", h: 6 });
    p.on("tube", 69, 9, { mode: "lit", tint: "gold", inside: "standing", h: 6 });
    p.at("blast", 0, 1, { w: 60, h: 10 });
    p.at("blast", 60, 1, { w: 60, h: 10 });
    p.fly(112, 6);
  }),
};
