import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Naves que se suman: Vestuario (entrada tranquila), Lavadero (columnas de vapor), Depósito (dos
 * caminos), Turno noche (guardias), Reciclado (prensas sobre cintas), Montacargas (torre) y Control de calidad.
 */

/** Columna de vapor que sube. */
const steam = (p: Pen, x0: number, x1: number, top: number, bottom: number) => {
  p.fill(x0, top, x1, bottom, "~");
  p.on("steam", (x0 + x1) >> 1, bottom + 1);
};
const beam = (p: Pen, x: number, top: number, on: number, off: number, phase = 0) => {
  p.fill(x, 0, x, top - 1);
  p.at("laser", x, top, { on, off, phase });
};
const press = (p: Pen, x: number, top: number, floor: number, period: number, phase = 0, w = 4) => p.at("press", x, top, { w, amp: floor - top + 1, period, phase });
const TOWER = 30;
const sides = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(TOWER - 2, 0, TOWER - 1, h - 1);
};

export const ROOMS20: Record<string, Chunk> = {
  // ----- Vestuario -----
  vestuarioFila: sketch(70, 16, (p) => {
    p.ground(0, 69, 12);
    p.row(24, 28, 11, "^");
    p.fill(44, 10, 47, 11);
    // percheros con uniformes de la talla de b10s
    for (const [x, tint] of [[8, "spark"], [16, "spark"], [35, "gold"], [53, "spark"], [61, "ember"]] as const) p.on("tube", x, 12, { mode: "wake", inside: x === 35 ? "none" : "standing", tint, h: 7 });
    p.on("sweeper", 40, 12);
    p.fly(26, 5);
  }),
  vestuarioDuchas: sketch(72, 20, (p) => {
    p.slab(0, 13, 13);
    p.slab(23, 35, 12);
    p.on("guard", 30, 12, { amp: 4, period: 4.4 });
    p.slab(44, 48, 10);
    p.slab(58, 71, 11);
    steam(p, 38, 40, 4, 19);
    p.on("console", 7, 13);
    p.on("tube", 65, 11, { mode: "wake", inside: "standing", tint: "spark", h: 7 });
    p.fly(39, 3);
  }),
  vestuarioSalida: sketch(64, 20, (p) => {
    p.slab(0, 9, 14);
    p.slab(17, 20, 12);
    p.on("crawler", 18, 12, { period: 5 });
    p.slab(29, 32, 10);
    p.row(40, 44, 10, "=");
    p.slab(53, 63, 9);
    p.on("holo", 58, 9);
    p.fly(31, 4);
  }),

  // ----- Lavadero -----
  lavaderoUno: sketch(74, 28, (p) => {
    p.slab(0, 9, 20);
    // el vapor sostiene mientras no salgas de la columna
    steam(p, 14, 18, 8, 27);
    p.slab(23, 28, 12);
    steam(p, 34, 38, 4, 27);
    p.fill(34, 14, 35, 15, "%");
    p.slab(44, 48, 9);
    p.on("crawler", 46, 9, { period: 4.4 });
    steam(p, 54, 57, 3, 27);
    p.slab(63, 73, 8);
    p.fly(36, 2);
    p.on("console", 69, 8);
  }),
  lavaderoTambor: sketch(82, 30, (p) => {
    p.slab(0, 6, 22);
    p.row(7, 18, 22, ")");
    press(p, 12, 13, 22, 2.4, 0);
    p.fill(11, 0, 17, 12);
    steam(p, 24, 28, 6, 29);
    p.fill(24, 16, 25, 17, "%");
    p.fill(27, 10, 28, 11, "%");
    p.slab(33, 36, 10);
    p.row(37, 48, 10, "(");
    press(p, 41, 1, 10, 2.4, 0.4);
    steam(p, 54, 57, 5, 29);
    p.at("drone", 55, 14, { axis: "x", amp: 4, period: 3 });
    p.slab(63, 65, 11);
    p.slab(73, 81, 9);
    p.fly(26, 4);
  }),
  lavaderoDoble: sketch(80, 32, (p) => {
    p.slab(0, 6, 25);
    steam(p, 11, 14, 14, 31);
    p.fill(11, 5, 18, 12);
    steam(p, 20, 23, 5, 31);
    beam(p, 31, 1, 0.9, 1.3);
    p.slab(26, 29, 14);
    p.slab(35, 38, 12);
    steam(p, 43, 46, 3, 31);
    p.fill(43, 12, 44, 13, "%");
    p.fill(45, 6, 46, 7, "%");
    beam(p, 52, 1, 0.9, 1.3, 0.5);
    p.slab(56, 59, 9);
    p.at("orb", 65, 7);
    p.slab(71, 79, 8);
    p.fly(45, 1);
  }),

  // ----- Depósito -----
  depositoCaminos: sketch(88, 34, (p) => {
    p.slab(0, 13, 14);
    // por arriba, corto y con láser; por abajo, largo y con guardias
    p.slab(20, 23, 10);
    beam(p, 30, 0, 1, 1.1);
    p.slab(35, 37, 8);
    beam(p, 44, 0, 1, 1.1, 0.5);
    p.slab(49, 51, 9);
    p.slab(59, 61, 10);
    p.fill(17, 28, 70, 29);
    p.slab(14, 17, 21, 1);
    p.on("guard", 28, 28, { amp: 6, period: 4 });
    p.fill(38, 26, 41, 27);
    p.on("guard", 52, 28, { amp: 6, period: 4 });
    p.slab(68, 71, 23);
    p.slab(63, 65, 18, 1);
    p.slab(72, 74, 17, 1);
    p.slab(78, 87, 12);
    p.on("rack", 83, 12);
    p.fly(39, 22);
  }),
  depositoCintas: sketch(92, 26, (p) => {
    p.slab(0, 6, 14);
    p.row(7, 26, 14, ")");
    for (const x of [13, 20]) p.fill(x, 12, x + 1, 13);
    p.row(33, 48, 12, "(");
    p.fill(39, 10, 41, 11);
    press(p, 43, 2, 12, 2.2);
    p.slab(33, 48, 20);
    p.row(55, 70, 14, ")");
    p.at("debris", 60, 0, { period: 2.6 });
    p.at("debris", 66, 0, { period: 2.6, phase: 0.5 });
    p.slab(80, 91, 12);
    p.fly(41, 17);
    p.on("rack", 86, 12);
  }),
  depositoPila: sketch(60, 40, (p) => {
    p.slab(0, 9, 34);
    p.fill(10, 38, 47, 39);
    p.row(16, 20, 37, "^");
    p.fill(22, 32, 27, 35);
    p.fill(34, 27, 40, 37);
    p.on("crawler", 24, 32, { period: 6 });
    p.slab(22, 26, 22);
    p.slab(30, 47, 20, 1);
    p.on("crawler", 24, 22, { period: 4 });
    p.slab(9, 14, 17);
    p.on("guard", 12, 17, { amp: 3, period: 2.6 });
    p.slab(21, 24, 11);
    beam(p, 30, 0, 0.9, 1.2);
    p.slab(35, 38, 9);
    p.slab(48, 59, 8);
    p.fly(17, 9);
    p.on("console", 54, 8);
  }),

  // ----- Turno noche -----
  turnoPasillo: sketch(90, 17, (p) => {
    p.slab(0, 89, 13);
    p.fill(9, 0, 80, 4);
    p.on("guard", 17, 13, { amp: 6, period: 2.6 });
    p.fill(26, 11, 28, 12);
    p.on("guard", 37, 13, { amp: 6, period: 2.6, phase: 0.3 });
    p.at("drone", 37, 8, { axis: "x", amp: 6, period: 3.4 });
    p.fill(46, 11, 48, 12);
    p.on("guard", 57, 13, { amp: 6, period: 2.2 });
    p.on("guard", 57, 13, { amp: 6, period: 2.2, phase: 0.5 });
    p.at("drone", 57, 8, { axis: "x", amp: 6, period: 2.6 });
    p.fill(66, 11, 68, 12);
    // el piso se abrió donde no patrulla nadie
    p.fill(70, 13, 76, 16, ".");
    p.row(70, 76, 16, "^");
    p.fly(57, 6);
    p.on("screens", 84, 13);
  }),
  turnoPisos: sketch(58, 40, (p) => {
    p.slab(0, 57, 36);
    p.fill(0, 0, 3, 30);
    p.fill(46, 8, 57, 9);
    p.fill(54, 10, 57, 35);
    p.on("guard", 22, 36, { amp: 9, period: 2.8 });
    p.on("guard", 22, 36, { amp: 9, period: 2.8, phase: 0.5 });
    p.slab(40, 48, 31, 1);
    p.on("guard", 44, 31, { amp: 3, period: 2 });
    p.fill(12, 26, 34, 27);
    p.on("guard", 23, 26, { amp: 9, period: 3 });
    p.at("drone", 23, 21, { axis: "x", amp: 8, period: 2.8 });
    p.slab(4, 8, 21, 1);
    p.slab(14, 28, 15);
    p.on("guard", 21, 15, { amp: 6, period: 2.4 });
    p.slab(34, 38, 12, 1);
    p.on("crawler", 36, 12, { period: 2.8 });
    p.fly(6, 13);
    p.on("lens", 50, 8);
  }),
  turnoRelevo: sketch(94, 22, (p) => {
    p.slab(0, 6, 15);
    for (const [x, y, phase] of [[14, 14, 0], [30, 12, 0.3], [46, 14, 0.6], [62, 11, 0.1]] as const) {
      p.slab(x + 1, x + 7, y);
      p.on("guard", x + 4, y, { amp: 3, period: 2.2, phase });
    }
    p.at("drone", 27, 9, { axis: "y", amp: 4, period: 2.6 });
    p.at("drone", 58, 8, { axis: "y", amp: 4, period: 2.6, phase: 0.5 });
    p.at("orb", 77, 9);
    p.slab(87, 93, 10);
    p.fly(42, 6);
  }),

  // ----- Reciclado -----
  recicladoFila: sketch(80, 17, (p) => {
    p.slab(0, 5, 13);
    p.row(6, 67, 13, "(");
    p.fill(9, 0, 64, 2);
    for (let i = 0; i < 4; i++) press(p, 13 + i * 13, 3, 13, 2.2, (i * 0.25) % 1, 5);
    p.fill(21, 11, 22, 12);
    p.fill(47, 11, 48, 12);
    p.slab(68, 79, 13);
    p.fly(35, 5);
    p.on("arm", 74, 13);
  }),
  recicladoHueco: sketch(90, 22, (p) => {
    p.slab(0, 5, 14);
    p.row(12, 23, 14, "(");
    press(p, 15, 3, 14, 2.1, 0, 5);
    p.row(31, 41, 12, "(");
    press(p, 34, 1, 12, 2.1, 0.5, 5);
    p.fill(27, 0, 28, 5, "%");
    p.row(49, 60, 13, "(");
    press(p, 52, 2, 13, 2.1, 0.1, 5);
    beam(p, 65, 1, 0.9, 1.2);
    p.row(69, 74, 11, ")");
    p.slab(81, 89, 10);
    p.fly(45, 5);
  }),
  recicladoTriturador: sketch(66, 36, (p) => {
    p.slab(0, 5, 32);
    p.row(6, 41, 32, "(");
    press(p, 14, 23, 32, 2.3, 0, 5);
    press(p, 28, 23, 32, 2.3, 0.5, 5);
    p.fill(10, 20, 44, 22);
    p.slab(42, 47, 32);
    p.slab(50, 54, 27, 1);
    p.row(12, 44, 20, ")");
    press(p, 34, 11, 20, 2.3, 0.2, 5);
    press(p, 20, 11, 20, 2.3, 0.7, 5);
    p.fill(28, 18, 29, 19);
    p.slab(5, 9, 15, 1);
    p.row(13, 40, 9, "(");
    p.at("drone", 26, 5, { axis: "y", amp: 3, period: 2.2 });
    p.slab(50, 65, 8);
    p.fly(6, 9);
  }),

  // ----- Montacargas: torre, de abajo hacia arriba -----
  montaBase: sketch(TOWER, 34, (p) => {
    sides(p, 34);
    p.fill(2, 32, TOWER - 3, 33);
    p.mark("P", 5, 32);
    p.fill(12, 27, 17, 28);
    steam(p, 22, 26, 14, 31);
    p.fill(22, 21, 22, 22, "%");
    p.slab(12, 17, 15);
    p.slab(4, 8, 10, 1);
    p.row(13, 18, 5, "=");
    p.fly(25, 9);
    p.on("console", 9, 32);
  }),
  montaVapor: sketch(TOWER, 38, (p) => {
    sides(p, 38);
    p.fill(2, 36, 11, 37);
    p.fill(20, 36, TOWER - 3, 37);
    p.row(12, 19, 36, "=");
    p.mark("F", 24, 36);
    steam(p, 3, 7, 18, 35);
    p.fill(6, 28, 7, 29, "%");
    p.fill(3, 23, 4, 24, "%");
    p.slab(11, 14, 19, 1);
    p.at("laser", 27, 16, { dir: "left", on: 0.9, off: 1.4 });
    p.slab(20, 23, 14, 1);
    p.on("crawler", 21, 14, { period: 2.6 });
    steam(p, 24, 27, 3, 11);
    p.slab(10, 14, 6, 1);
    p.fly(4, 13);
  }),
  montaCima: sketch(TOWER, 32, (p) => {
    sides(p, 32);
    p.fill(0, 0, TOWER - 1, 1);
    p.fill(2, 30, 7, 31);
    p.fill(15, 30, TOWER - 3, 31);
    p.row(8, 14, 30, "=");
    p.mark("F", 19, 30);
    p.slab(21, 26, 24);
    p.on("guard", 24, 24, { amp: 3, period: 2.4 });
    p.slab(10, 14, 19);
    p.on("crawler", 12, 19, { period: 3 });
    p.at("drone", 20, 15, { axis: "x", amp: 5, period: 2.6 });
    p.slab(20, 23, 13, 1);
    p.fill(2, 8, 13, 9);
    p.mark("G", 6, 8);
    p.fly(25, 6);
  }),

  // ----- Control de calidad -----
  calidadCinta: sketch(84, 18, (p) => {
    p.slab(0, 5, 14);
    p.row(6, 30, 14, "(");
    p.fill(9, 0, 70, 2);
    press(p, 12, 3, 14, 2, 0, 5);
    press(p, 23, 3, 14, 2, 0.5, 5);
    p.slab(31, 33, 14);
    p.at("laser", 38, 3, { on: 0.9, off: 1.1 });
    p.row(43, 45, 13, "C");
    p.at("laser", 50, 3, { on: 0.9, off: 1.1, phase: 0.5 });
    p.slab(55, 66, 14);
    p.on("guard", 61, 14, { amp: 5, period: 2.4 });
    p.slab(73, 83, 13);
    p.fly(44, 7);
  }),
  calidadVapor: sketch(80, 32, (p) => {
    p.slab(0, 6, 25);
    steam(p, 12, 15, 9, 31);
    p.fill(12, 18, 13, 19, "%");
    p.at("drone", 14, 13, { axis: "x", amp: 4, period: 2.4 });
    p.slab(21, 26, 12);
    p.on("guard", 24, 12, { amp: 3, period: 2 });
    beam(p, 32, 1, 0.9, 1.1);
    p.row(37, 45, 12, "(");
    press(p, 39, 1, 12, 2, 0.3);
    steam(p, 51, 54, 3, 31);
    p.fill(53, 9, 54, 10, "%");
    p.slab(60, 63, 8);
    p.on("crawler", 61, 8, { period: 3 });
    p.slab(71, 79, 9);
    p.fly(52, 1);
  }),
  calidadLlave: sketch(76, 32, (p) => {
    p.ground(0, 75, 28);
    p.on("guard", 15, 28, { amp: 7, period: 2.8 });
    p.slab(26, 30, 22, 1);
    p.at("drone", 28, 18, { axis: "x", amp: 4, period: 2.4 });
    p.slab(14, 18, 16, 1);
    p.on("crawler", 16, 16, { period: 3 });
    p.slab(26, 30, 10, 1);
    p.on("switch", 29, 10);
    p.at("laser", 22, 0, { on: 0.9, off: 1.2 });
    p.fill(22, -1, 22, -1);
    p.fill(48, 0, 51, 21);
    p.on("gate", 49, 28, { w: 2, h: 6 });
    p.row(34, 39, 27, "^");
    press(p, 58, 16, 28, 2, 0, 5);
    p.fill(56, 12, 64, 15);
    p.fly(9, 11);
    p.on("console", 70, 28);
  }),
  calidadFinal: sketch(96, 22, (p) => {
    p.slab(0, 5, 14);
    p.row(12, 14, 13, "C");
    p.at("drone", 19, 9, { axis: "y", amp: 4, period: 2.2 });
    p.slab(24, 31, 12);
    p.on("guard", 28, 12, { amp: 4, period: 2 });
    beam(p, 36, 1, 0.9, 1.1);
    p.row(40, 49, 13, ")");
    press(p, 43, 2, 13, 1.9, 0, 4);
    p.at("orb", 57, 9);
    p.slab(65, 67, 12);
    p.on("crawler", 66, 12, { period: 2.6 });
    beam(p, 73, 1, 0.9, 1.1, 0.4);
    p.slab(83, 95, 10);
    p.on("console", 90, 10);
    p.fly(57, 4);
  }),
};
