import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Avenida que se suman: Siesta (balcones y sogas que ceden), Galería (persianas), Corte de luz
 * (sendas sin corriente), Colectivo 10 (viajar en el techo), Autopista (ruedas y toldos) y La última cuadra.
 */

/** Soga de ropa: cede con el peso y vuelve. */
const line = (p: Pen, x: number, y: number, w = 5, amp = 4, period = 1.3) => p.at("hoist", x, y, { w, amp, period, to: 0, variant: 1 });
/** Persiana que baja hasta el piso de la fila `floor`. */
const shutter = (p: Pen, x: number, top: number, floor: number, period: number, phase = 0, w = 5) => p.at("press", x, top, { w, amp: floor - top + 1, period, phase });
const bus = (p: Pen, x: number, y: number, amp: number, period: number, phase: number, w = 22, flip = false) => p.at("train", x, y, { w, amp, period, phase, flip });

export const ROOMS17: Record<string, Chunk> = {
  // ----- Siesta -----
  siestaFrente: sketch(38, 46, (p) => {
    p.ground(0, 37, 42);
    p.fill(0, 0, 3, 36);
    p.ground(30, 37, 7);
    p.slab(4, 8, 36, 1);
    line(p, 14, 34, 6);
    p.slab(25, 29, 30, 1);
    line(p, 15, 25, 6);
    p.slab(4, 8, 22, 1);
    line(p, 14, 18, 6);
    p.slab(25, 29, 14, 1);
    line(p, 15, 10, 5);
    // rejas entre balcón y balcón
    p.fill(29, 20, 29, 27, "%");
    p.fill(4, 27, 4, 32, "%");
    p.fly(6, 15);
    p.on("cat", 27, 14, { variant: 1 });
    p.on("bench", 20, 42);
    p.on("potplant", 6, 22);
  }),
  siestaPatio: sketch(78, 22, (p) => {
    p.ground(0, 9, 10);
    p.pit(10, 67, 21);
    line(p, 16, 10, 5);
    line(p, 29, 9, 5);
    p.slab(41, 44, 10, 1);
    line(p, 51, 9, 4, 6, 1.1);
    line(p, 61, 9, 4, 6, 1.1);
    p.ground(68, 77, 8);
    p.fly(43, 4);
    p.on("cat", 42, 10);
    p.on("tree", 73, 8, { h: 8, variant: 1 });
  }),
  siestaPatios: sketch(66, 34, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 55, 33);
    // bajar con la soga y volver a subir del otro lado
    line(p, 13, 13, 6, 13, 2.6);
    p.fill(22, 0, 24, 19);
    p.slab(27, 31, 25, 1);
    line(p, 36, 22, 5, 5, 1.3);
    p.slab(44, 48, 18, 1);
    line(p, 50, 14, 5, 5, 1.3);
    p.fill(33, 0, 34, 14, "%");
    p.ground(56, 65, 10);
    p.fly(29, 30);
    p.on("phone", 61, 10);
  }),

  // ----- Galería -----
  galeriaEntrada: sketch(76, 16, (p) => {
    p.ground(0, 75, 12);
    p.fill(10, 0, 66, 4);
    [0, 0.18, 0.36].forEach((phase, i) => shutter(p, 17 + i * 16, 5, 12, 2.2, phase, 6));
    // donde estaban las baldosas flojas, un hueco
    for (const x of [25, 41]) p.fill(x, 12, x + 5, 15, ".");
    for (const x of [25, 41]) p.row(x, x + 5, 15, "^");
    p.fly(35, 6);
    p.on("newsstand", 13, 12);
    p.on("cat", 70, 12, { variant: 2 });
  }),
  galeriaVidrieras: sketch(88, 18, (p) => {
    p.ground(0, 87, 14);
    p.fill(9, 0, 78, 5);
    // cada vidriera tiene su persiana, y entre una y otra no hay piso
    for (const x of [18, 34, 50, 66]) p.fill(x, 14, x + 8, 17, ".");
    for (const x of [18, 34, 50, 66]) p.row(x, x + 8, 17, "^");
    ([[11, 0], [27, 0.5], [43, 0], [59, 0.5]] as const).forEach(([x, phase]) => shutter(p, x, 6, 14, 2, phase, 6));
    p.fly(53, 7);
    p.on("lamppost", 83, 14);
  }),
  galeriaPisos: sketch(58, 34, (p) => {
    p.ground(0, 57, 30);
    p.fill(8, 20, 45, 22);
    p.fill(16, 10, 57, 12);
    p.fill(0, 0, 7, 24);
    p.fill(8, 0, 49, 2);
    shutter(p, 14, 23, 30, 2.1, 0, 6);
    shutter(p, 27, 23, 30, 2.1, 0.5, 6);
    p.row(20, 26, 29, "^");
    p.row(33, 39, 29, "^");
    p.slab(50, 53, 25, 1);
    p.fill(54, 13, 57, 29);
    shutter(p, 34, 13, 20, 2.1, 0.2, 6);
    shutter(p, 20, 13, 20, 2.1, 0.7, 6);
    p.fill(28, 19, 30, 19, "%");
    shutter(p, 25, 3, 10, 2.1, 0, 6);
    p.fly(46, 5);
    p.on("cat", 12, 20);
  }),

  // ----- Corte de luz -----
  corteUno: sketch(70, 20, (p) => {
    p.ground(0, 13, 10);
    p.on("crystal", 9, 10, { channel: 1 });
    p.pit(14, 59, 19);
    [18, 32, 46].forEach((x, i) => p.at("crossing", x, 10 - (i % 2), { w: 8, on: 8, off: 0, channel: 1 }));
    p.ground(60, 69, 9);
    p.fly(36, 3);
    p.on("traffic", 4, 10);
    p.on("lamppost", 64, 9);
  }),
  corteAltura: sketch(64, 34, (p) => {
    p.ground(0, 23, 28);
    p.fill(0, 0, 3, 22);
    // la caja de luz está arriba; la senda, abajo
    p.slab(8, 11, 23, 1);
    p.slab(16, 20, 18, 1);
    p.slab(6, 10, 12, 1);
    p.on("crystal", 7, 12, { channel: 2 });
    p.pit(24, 53, 33);
    p.at("crossing", 27, 24, { w: 6, on: 2.4, off: 1.4, channel: 2 });
    p.at("crossing", 38, 20, { w: 6, on: 2.4, off: 1.4, phase: 0.75, channel: 2 });
    p.ground(54, 63, 16);
    p.fill(34, 6, 35, 14, "%");
    p.fly(33, 30);
    p.on("phone", 14, 28);
    p.on("streetclock", 59, 16);
  }),
  corteDos: sketch(92, 24, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 81, 23);
    // cada esquina prende la siguiente
    p.at("crossing", 14, 12, { w: 6, on: 2.4, off: 1.2 });
    p.ground(27, 33, 12);
    p.on("crystal", 31, 12, { channel: 3 });
    p.at("crossing", 38, 11, { w: 6, on: 2.2, off: 1.4, channel: 3 });
    p.ground(51, 56, 13);
    p.on("crystal", 54, 13, { channel: 4 });
    p.at("crossing", 61, 11, { w: 5, on: 2, off: 1.4, channel: 4 });
    p.at("crossing", 71, 10, { w: 5, on: 2, off: 1.4, phase: 0.7, channel: 4 });
    p.ground(82, 91, 10);
    p.fill(46, 0, 47, 6, "%");
    p.fly(53, 6);
    p.on("traffic", 28, 12);
    p.on("busstop", 87, 10);
  }),

  // ----- Colectivo 10 -----
  diezSube: sketch(92, 20, (p) => {
    p.ground(0, 11, 11);
    p.pit(12, 81, 19);
    p.ground(82, 91, 11);
    for (const phase of [0, 0.5]) bus(p, -23, 13, 117, 10, phase);
    p.fill(36, 0, 38, 8, "%");
    p.fill(60, 0, 62, 8, "%");
    p.fly(49, 7);
    p.on("busstop", 6, 11);
    p.on("traffic", 86, 11);
  }),
  diezCarteles: sketch(118, 22, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 107, 21);
    p.ground(108, 117, 12);
    for (const phase of [0, 0.5]) bus(p, -25, 14, 145, 11.6, phase, 24);
    for (const [x, kind] of [[28, 1], [44, 0], [58, 1], [76, 0], [90, 1]] as const) {
      if (kind) {
        p.fill(x, 14, x, 20);
        p.fill(x, 12, x, 13, "%");
      } else p.fill(x, 0, x + 4, 9, "%");
    }
    p.fly(58, 7);
    p.on("lamppost", 4, 12);
    p.on("bus", 113, 12);
  }),
  diezTransbordo: sketch(116, 26, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 105, 25);
    for (const phase of [0, 0.5]) bus(p, -23, 14, 72, 7, phase, 20);
    // el diez dobla acá: hay que bajarse en el toldo
    p.fill(47, 12, 51, 24);
    p.at("awning", 52, 15, { w: 5 });
    p.slab(68, 71, 8, 1);
    for (const phase of [0.0222, 0.3556, 0.6889]) bus(p, 124, 12, 90, 10.5, phase, 18, true);
    p.ground(106, 115, 10);
    p.fill(29, 0, 31, 9, "%");
    p.fly(69, 3);
    p.at("orb", 97, 7);
    p.on("busstop", 111, 10);
  }),

  // ----- Autopista -----
  autopistaRampa: sketch(96, 30, (p) => {
    ([[0, 17, 26], [18, 33, 23], [34, 49, 20], [50, 62, 17], [69, 95, 14]] as const).forEach(([a, b, y]) => p.ground(a, b, y));
    // el último tramo de rampa se vino abajo
    p.pit(63, 68, 29);
    for (const phase of [0, 0.06, 0.33, 0.39, 0.67, 0.73]) p.on("tire", 86, 14, { flip: true, amp: 78, period: 6.4, phase });
    p.fill(28, 18, 30, 22);
    p.row(46, 48, 14, "=");
    p.fill(58, 8, 59, 11, "%");
    p.fly(47, 9);
    p.on("traffic", 74, 14);
    p.on("car", 9, 26);
  }),
  autopistaCorte: sketch(98, 30, (p) => {
    p.ground(0, 11, 12);
    p.pit(12, 87, 29);
    // los pilares siguen en pie; lo que iba arriba, no
    p.ground(24, 27, 17);
    p.at("awning", 28, 18, { w: 4 });
    p.ground(48, 55, 11);
    p.on("tire", 54, 11, { flip: true, amp: 30, period: 3.6 });
    p.ground(66, 67, 16);
    p.at("awning", 68, 17, { w: 4 });
    p.ground(88, 97, 9);
    p.fill(40, 0, 41, 3, "%");
    p.fill(80, 0, 81, 2, "%");
    p.fly(52, 5);
    p.on("lamppost", 92, 9);
  }),
  autopistaPilar: sketch(46, 46, (p) => {
    p.ground(0, 45, 42);
    p.fill(0, 0, 3, 36);
    p.ground(36, 45, 8);
    p.at("awning", 24, 36, { w: 5, flip: true });
    p.slab(4, 9, 28);
    for (const phase of [0, 0.5]) p.on("tire", 34, 22, { flip: true, amp: 40, period: 4.4, phase });
    p.slab(18, 35, 22);
    p.at("awning", 13, 23, { w: 4, flip: true });
    p.slab(4, 8, 17);
    p.slab(16, 19, 13, 1);
    p.at("awning", 24, 16, { w: 5 });
    p.fill(35, 9, 35, 14, "%");
    p.fly(6, 11);
    p.on("car", 20, 42);
  }),
  autopistaBajada: sketch(110, 30, (p) => {
    p.ground(0, 18, 8);
    p.pit(19, 35, 29);
    p.ground(36, 57, 13);
    p.pit(58, 76, 29);
    p.ground(77, 109, 19);
    // ahora vienen de atrás
    for (const phase of [0, 0.33, 0.67]) p.on("tire", 2, 8, { amp: 40, period: 3.6, phase });
    for (const phase of [0, 0.33, 0.67]) p.on("tire", 38, 13, { amp: 40, period: 4.2, phase });
    p.row(44, 48, 8, "=");
    p.fill(66, 4, 67, 9, "%");
    p.fly(46, 3);
    p.on("traffic", 82, 19);
    p.on("billboard", 97, 19);
  }),

  // ----- La última cuadra -----
  ultimaSoga: sketch(90, 26, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 79, 25);
    line(p, 16, 12, 5, 6, 1);
    p.at("crossing", 30, 10, { w: 6, on: 1.9, off: 1.5 });
    line(p, 44, 11, 4, 6, 1);
    p.at("awning", 55, 16, { w: 4 });
    p.fill(53, 15, 54, 25);
    p.ground(80, 89, 10);
    p.fill(38, 0, 39, 4, "%");
    p.fill(71, 0, 72, 4, "%");
    p.fly(58, 6);
    p.on("phone", 4, 12);
  }),
  ultimaPersiana: sketch(84, 20, (p) => {
    p.ground(0, 83, 15);
    p.fill(10, 0, 72, 6);
    for (const x of [22, 44]) {
      p.fill(x, 15, x + 9, 19, ".");
      p.row(x, x + 9, 19, "^");
    }
    shutter(p, 14, 7, 15, 2.3, 0, 6);
    shutter(p, 34, 7, 15, 2.3, 0.5, 6);
    shutter(p, 56, 7, 15, 2.3, 0.1, 5);
    for (const phase of [0, 0.5]) p.on("tire", 74, 15, { flip: true, amp: 24, period: 3.8, phase });
    p.fly(27, 9);
    p.on("cat", 79, 15);
  }),
  ultimaDiez: sketch(120, 26, (p) => {
    p.ground(0, 9, 13);
    p.on("crystal", 7, 13, { channel: 1 });
    p.pit(10, 109, 25);
    p.at("crossing", 13, 13, { w: 6, on: 8, off: 0, channel: 1 });
    p.fill(26, 13, 29, 24);
    for (const phase of [0, 0.5]) bus(p, 27, 16, 84, 8.4, phase, 22);
    p.fill(27, 13, 50, 14, ".");
    p.fill(26, 14, 49, 24);
    p.fill(62, 0, 64, 11, "%");
    p.fill(78, 14, 79, 15, "%");
    p.fill(78, 16, 79, 24);
    p.fill(94, 0, 97, 11, "%");
    p.ground(110, 119, 14);
    p.fly(78, 8);
    p.on("busstop", 36, 14);
  }),
  ultimaPlaza: sketch(64, 14, (p) => {
    p.ground(0, 63, 10);
    p.on("tree", 8, 10, { h: 9, variant: 1 });
    p.on("mailbox", 17, 10);
    p.on("bench", 25, 10);
    p.on("lamppost", 33, 10);
    p.on("tree", 42, 10, { h: 8 });
    p.on("sign", 52, 10);
    p.on("cat", 28, 10, { variant: 2 });
  }),
};
