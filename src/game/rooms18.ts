import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Edificios en ruinas que se suman: Cuarto B (una casa entera, sin apuro), Ascensor (contrapesos),
 * Oficina 14 (hollín y cristales), Escalera de incendio (peldaños que se sueltan) y Cuarto de máquinas.
 */

/** Dos cabinas en una misma soga: la izquierda arranca arriba y la otra `amp` casillas más abajo. */
const lift = (p: Pen, x: number, top: number, amp: number, to: number, period = 1.6, w = 4, flip = false) => p.at("hoist", x, top, { w, amp, to, period, flip });

export const ROOMS18: Record<string, Chunk> = {
  // ----- Cuarto B -----
  cuartoPasillo: sketch(68, 16, (p) => {
    p.ground(0, 67, 12);
    p.fill(20, 10, 21, 11);
    p.fill(27, 9, 28, 11);
    p.row(41, 46, 11, "^");
    p.on("mailbox", 6, 12);
    p.on("potplant", 12, 12);
    p.at("fluo", 24, -4);
    p.on("cooler", 33, 12);
    p.on("lift", 53, 12);
    p.on("potplant", 61, 12, { flip: true });
    p.fly(43, 5);
  }),
  cuartoAdentro: sketch(74, 24, (p) => {
    p.ground(0, 73, 20);
    p.fill(14, 11, 31, 12);
    p.fill(44, 11, 61, 12);
    p.slab(8, 10, 16, 1);
    p.row(32, 43, 11, "=");
    p.on("teddy", 24, 11);
    p.on("tv", 19, 11);
    p.on("bench", 21, 20);
    p.on("potplant", 48, 11);
    p.on("radio", 55, 11);
    p.on("files", 36, 20);
    p.on("mailbox", 67, 20);
    p.fly(52, 16);
    p.at("hanging", 37, -5);
  }),
  cuartoBalcon: sketch(58, 20, (p) => {
    p.ground(0, 13, 12);
    p.pit(14, 27, 19);
    p.ground(28, 57, 11);
    p.fill(19, 0, 21, 4);
    p.on("potplant", 5, 12);
    p.on("clothes", 40, 11);
    p.on("cat", 34, 11, { variant: 1 });
    p.on("bench", 49, 11);
    p.fly(20, 7);
  }),

  // ----- Ascensor -----
  ascensorUno: sketch(60, 34, (p) => {
    p.ground(0, 13, 18);
    p.pit(14, 43, 33);
    p.fill(26, 21, 29, 33);
    // subite a una y mirá la otra
    lift(p, 17, 16, 9, 19, 1.5, 5);
    p.fill(44, 11, 59, 33);
    p.fill(44, 12, 44, 32, "|");
    p.fly(27, 11);
    p.on("lift", 6, 18);
    p.on("desk", 51, 11);
  }),
  ascensorPozo: sketch(44, 48, (p) => {
    p.ground(0, 9, 42);
    p.ground(10, 33, 46);
    p.row(10, 33, 45, "^");
    p.fill(34, 6, 43, 47);
    p.fill(34, 7, 34, 45, "|");
    p.fill(0, 0, 3, 34);
    lift(p, 12, 40, 5, 9, 1, 5);
    p.slab(4, 8, 31, 1);
    lift(p, 12, 26, 6, 11, 1, 5);
    p.slab(28, 33, 18, 1);
    p.fill(4, 22, 4, 27, "%");
    lift(p, 20, 13, 5, 12, 1, 5, true);
    p.slab(4, 6, 12, 1);
    p.fly(30, 26);
    p.on("files", 39, 6);
  }),
  ascensorBaja: sketch(76, 34, (p) => {
    p.ground(0, 9, 10);
    p.fill(10, 28, 65, 33);
    p.fill(20, 0, 47, 22);
    p.row(24, 29, 27, "^");
    p.row(37, 42, 27, "^");
    // baja con b10s y deja la otra arriba, del lado de la salida
    lift(p, 12, 10, 14, 42, 2.4, 6);
    p.ground(66, 75, 7);
    p.fill(66, 8, 66, 27, "|");
    p.fill(48, 0, 48, 21, "|");
    p.slab(50, 52, 23, 1);
    p.slab(62, 65, 17, 1);
    p.fly(33, 24);
    p.on("cooler", 57, 28);
    p.on("lift", 71, 7);
  }),

  // ----- Oficina 14 -----
  oficinaPasillo: sketch(80, 18, (p) => {
    p.ground(0, 79, 14);
    p.fill(12, 0, 68, 4);
    // el hollín se corre con luz: lo que tapa puede ser un escritorio o un pozo
    p.fill(19, 5, 22, 13, "H");
    p.row(26, 30, 13, "^");
    p.fill(37, 5, 40, 13, "H");
    p.fill(41, 11, 42, 13);
    p.fill(47, 14, 53, 17, ".");
    p.row(47, 53, 17, "^");
    p.fill(57, 5, 60, 13, "H");
    p.on("desk", 14, 14);
    p.on("files", 33, 14);
    p.on("copier", 64, 14);
    p.fly(50, 7);
  }),
  oficinaCristal: sketch(78, 24, (p) => {
    p.ground(0, 9, 13);
    p.pit(10, 67, 23);
    p.row(16, 20, 12, "L");
    p.row(28, 32, 11, "L");
    p.fill(38, 4, 39, 18, "H");
    p.slab(41, 45, 13, 1);
    p.row(53, 57, 11, "L");
    p.fill(48, 0, 49, 5, "%");
    p.ground(68, 77, 11);
    p.fly(43, 7);
    p.on("desk", 4, 13);
    p.on("copier", 73, 11);
  }),
  oficinaArchivo: sketch(44, 40, (p) => {
    p.ground(0, 43, 36);
    p.fill(0, 0, 3, 30);
    p.ground(34, 43, 7);
    p.fill(34, 8, 34, 28, "|");
    p.slab(8, 13, 31, 1);
    p.fill(17, 24, 18, 35, "H");
    p.row(22, 26, 27, "L");
    p.fill(28, 18, 33, 19, "%");
    p.slab(10, 14, 22, 1);
    p.fill(4, 12, 9, 13, "H");
    p.row(18, 22, 17, "L");
    p.slab(6, 9, 11, 1);
    p.row(19, 24, 9, "L");
    p.fly(6, 18);
    p.on("files", 28, 36);
    p.on("desk", 9, 36);
  }),

  // ----- Escalera de incendio -----
  escaleraUna: sketch(42, 46, (p) => {
    p.ground(0, 41, 42);
    p.fill(0, 0, 9, 36);
    p.ground(32, 41, 8);
    ([[18, 37], [25, 33], [13, 29], [20, 25], [26, 20], [14, 16], [21, 12]] as const).forEach(([x, y]) => p.row(x, x + 3, y, "C"));
    p.fill(31, 9, 31, 16, "%");
    p.fill(10, 20, 10, 25, "%");
    p.fly(12, 11);
    p.on("barrel", 5, 42);
    p.on("cat", 24, 42);
  }),
  escaleraLarga: sketch(92, 26, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 81, 25);
    ([[15, 12, 3], [24, 10, 3], [34, 9, 2], [43, 11, 2], [61, 11, 3], [70, 9, 2]] as const).forEach(([x, y, w]) => p.row(x, x + w, y, "C"));
    p.slab(51, 54, 13, 1);
    p.fill(39, 0, 40, 4, "%");
    p.fill(65, 14, 66, 24, "%");
    p.ground(82, 91, 8);
    p.fly(47, 4);
    p.on("vent", 87, 8);
  }),
  escaleraMuro: sketch(40, 52, (p) => {
    p.ground(0, 39, 48);
    p.fill(0, 0, 7, 42);
    p.ground(30, 39, 7);
    // peldaños sueltos de los dos lados y cables en el medio
    ([[8, 42], [22, 38], [8, 33], [21, 28], [8, 23], [22, 18], [9, 13]] as const).forEach(([x, y]) => p.row(x, x + 2, y, "C"));
    p.fill(15, 33, 16, 37, "%");
    p.fill(15, 22, 16, 26, "%");
    p.fill(29, 8, 29, 12, "%");
    p.fill(29, 21, 29, 25, "%");
    p.at("debris", 13, -2, { period: 3.4 });
    p.fly(26, 11);
    p.on("chain", 20, 0);
  }),

  // ----- Cuarto de máquinas -----
  maquinasFila: sketch(94, 32, (p) => {
    p.ground(0, 9, 14);
    p.pit(10, 83, 31);
    lift(p, 13, 13, 6, 11, 1.4, 5);
    p.fill(37, 14, 42, 30);
    lift(p, 46, 13, 6, 11, 1.3, 5);
    lift(p, 67, 13, 6, 9, 1.3, 5);
    p.fill(33, 0, 34, 7, "%");
    p.fill(63, 0, 64, 5, "%");
    p.ground(84, 93, 12);
    p.fly(40, 7);
    p.on("generator", 88, 12);
  }),
  maquinasTorre: sketch(48, 50, (p) => {
    p.ground(0, 9, 44);
    p.ground(10, 37, 48);
    p.row(10, 37, 47, "^");
    p.fill(38, 6, 47, 49);
    p.fill(38, 7, 38, 47, "|");
    p.fill(0, 0, 3, 36);
    p.fill(3, 0, 3, 36, "|");
    lift(p, 13, 42, 6, 11, 0.9, 5);
    lift(p, 11, 28, 6, 13, 0.9, 5);
    p.at("drone", 20, 34, { axis: "x", amp: 7, period: 3 });
    lift(p, 28, 16, 6, 12, 0.9, 5, true);
    p.slab(4, 7, 22, 1);
    p.slab(34, 37, 26, 1);
    p.slab(24, 26, 11, 1);
    p.fly(33, 20);
    p.on("gears", 42, 6);
  }),
  maquinasJuntas: sketch(96, 40, (p) => {
    p.ground(0, 9, 12);
    p.fill(10, 34, 85, 39);
    p.row(10, 85, 33, "^");
    // bajar, cruzar por abajo de la viga y volver a subir con la segunda soga
    lift(p, 12, 13, 14, 12, 2, 5);
    p.fill(30, 0, 47, 21);
    p.slab(33, 36, 28, 1);
    p.slab(44, 47, 28, 1);
    p.at("laser", 40, 22, { on: 0.8, off: 1.4 });
    lift(p, 52, 15, 11, 10, 1.4, 5);
    p.at("drone", 59, 8, { axis: "y", amp: 4, period: 2.4 });
    lift(p, 72, 9, 8, 7, 1, 4);
    p.ground(86, 95, 7);
    p.fill(86, 8, 86, 32, "|");
    p.fly(40, 25);
    p.on("generator", 90, 7);
  }),
};
