import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * Salas de Avenida. Ya se tiene el estallido, así que los huecos lo piden.
 * Onda verde (sendas que se encienden una atrás de la otra), Toldos (caer es subir), Gomería (ruedas que
 * bajan la calle) y Hora pico (todo junto, y una plaza al final para respirar).
 */

/** Fase para que la senda `i` se encienda `gap` segundos después que la anterior. */
const wave = (i: number, gap: number, cycle: number) => (((-i * gap) / cycle) % 1 + 1) % 1;

export const ROOMS14: Record<string, Chunk> = {
  // ----- Onda verde -----
  ondaUna: sketch(66, 18, (p) => {
    p.ground(0, 9, 9);
    p.pit(10, 55, 17);
    p.slab(31, 35, 9, 9);
    p.ground(56, 65, 9);
    p.at("crossing", 15, 9, { w: 10, on: 2.8, off: 1.5 });
    p.at("crossing", 40, 9, { w: 10, on: 2.6, off: 1.7, phase: 0.5 });
    p.fly(33, 3);
    p.on("traffic", 33, 9);
    p.on("lamppost", 60, 9);
  }),
  ondaVerde: sketch(80, 18, (p) => {
    p.ground(0, 9, 10);
    p.pit(10, 71, 17);
    p.ground(72, 79, 7);
    [10, 10, 9, 9, 8, 8].forEach((y, i) => p.at("crossing", 13 + i * 10, y, { w: 6, on: 1.8, off: 1.6, phase: wave(i, 0.85, 3.4) }));
    p.on("tree", 4, 10, { h: 8 });
    p.on("busstop", 75, 7);
  }),
  ondaSube: sketch(38, 36, (p) => {
    p.ground(0, 7, 31);
    p.pit(8, 27, 35);
    p.ground(28, 37, 6);
    ([[9, 26], [18, 21], [8, 16], [17, 11]] as const).forEach(([x, y], i) => p.at("crossing", x, y, { w: 7, on: 2.1, off: 1.5, phase: wave(i, 0.9, 3.6) }));
    // por la pared no: los cables bajan pegados
    for (const y of [9, 14, 19, 24, 29]) p.fill(27, y, 27, y + 1, "%");
    p.fly(3, 12);
    p.on("lamppost", 34, 6);
  }),
  ondaCruza: sketch(82, 18, (p) => {
    p.ground(0, 9, 9);
    p.pit(10, 71, 17);
    p.ground(72, 81, 9);
    [0, 1, 2, 3].forEach((i) => p.at("crossing", 15 + i * 14, i % 2 ? 7 : 9, { w: 6, on: 1.9, off: 1.3, phase: i % 2 ? 0.5 : 0 }));
    p.row(24, 28, 1, "%");
    p.row(52, 56, 1, "%");
    p.fly(46, 2);
    p.on("streetclock", 3, 9);
    p.on("cat", 77, 9, { variant: 1 });
  }),

  // ----- Toldos -----
  toldoUno: sketch(54, 28, (p) => {
    p.ground(0, 8, 8);
    p.pit(9, 43, 27);
    p.ground(10, 13, 13);
    p.at("awning", 14, 15, { w: 6 });
    p.ground(44, 53, 11);
    p.fly(30, 4);
    p.on("newsstand", 49, 11, { flip: true });
  }),
  toldoZigzag: sketch(34, 48, (p) => {
    p.ground(0, 33, 44);
    p.fill(2, 0, 5, 38);
    p.ground(26, 33, 9);
    p.at("awning", 6, 38, { w: 4 });
    p.at("awning", 22, 31, { w: 4, flip: true });
    p.at("awning", 6, 24, { w: 4 });
    p.at("awning", 22, 17, { w: 4, flip: true });
    p.at("awning", 6, 12, { w: 4 });
    for (const y of [30, 16, 4]) p.fill(6, y, 6, y + 4, "%");
    for (const y of [37, 23, 11]) p.fill(25, y, 25, y + 4, "%");
    p.fly(14, 14);
    p.on("cat", 17, 44);
  }),
  toldoCadena: sketch(94, 26, (p) => {
    p.ground(0, 9, 8);
    p.pit(10, 83, 25);
    ([[13, 14], [37, 13], [61, 12]] as const).forEach(([x, y]) => {
      p.ground(x, x + 1, y);
      p.at("awning", x + 2, y + 1, { w: 4 });
    });
    p.ground(84, 93, 10);
    for (const [x, y] of [[29, 1], [53, 1], [76, 0]]) p.fill(x, y, x, y + 4, "%");
    p.fly(52, 5);
    p.on("tree", 89, 10, { h: 9, variant: 1 });
  }),
  toldoVuelta: sketch(48, 32, (p) => {
    p.ground(0, 47, 28);
    p.ground(34, 47, 8);
    p.at("awning", 30, 21, { w: 4, flip: true });
    p.slab(7, 13, 14);
    p.fill(14, 14, 15, 19);
    p.at("awning", 16, 17, { w: 4 });
    p.fill(33, 10, 33, 13, "%");
    p.fill(33, 17, 33, 18, "%");
    p.fly(10, 9);
    p.on("phone", 5, 28);
    p.on("lamppost", 41, 8);
  }),

  // ----- Gomería -----
  ruedaCuesta: sketch(90, 26, (p) => {
    ([[0, 13, 22], [14, 25, 20], [26, 37, 18], [38, 49, 16], [50, 61, 14], [62, 89, 12]] as const).forEach(([a, b, y]) => p.ground(a, b, y));
    for (const phase of [0, 0.1, 0.34, 0.44, 0.67, 0.77]) p.on("tire", 80, 12, { flip: true, amp: 64, period: 7.2, phase });
    // cables pelados sobre cada escalón: el salto es corto o no es
    for (const [x, y] of [[20, 10], [32, 8], [44, 6], [56, 4]]) p.fill(x, y, x + 1, y + 4, "%");
    p.fly(44, 9);
    p.on("traffic", 32, 18);
    p.on("bench", 68, 12);
  }),
  ruedaGaleria: sketch(76, 20, (p) => {
    p.ground(0, 75, 15);
    p.fill(11, 0, 66, 7);
    for (const x of [18, 32, 46]) p.row(x, x + 5, 11, "=");
    // vienen de a tres: por abajo no alcanza con un salto
    for (const phase of [0, 0.05, 0.1, 0.5, 0.55, 0.6]) p.on("tire", 63, 15, { flip: true, amp: 50, period: 6.4, phase });
    for (const x of [26, 40, 54]) p.row(x, x + 2, 8, "%");
    p.fly(49, 9);
    p.on("cat", 70, 15, { variant: 2 });
  }),
  ruedaPisos: sketch(44, 38, (p) => {
    p.ground(0, 43, 34);
    p.fill(0, 0, 1, 29);
    p.fill(42, 10, 43, 37);
    p.slab(2, 33, 26);
    p.slab(10, 41, 18);
    p.slab(22, 43, 10);
    for (const phase of [0, 0.33, 0.67]) p.on("tire", 5, 26, { amp: 60, period: 6, phase });
    for (const phase of [0.15, 0.48, 0.82]) p.on("tire", 38, 18, { flip: true, amp: 60, period: 6, phase });
    p.fly(36, 21);
    p.on("lamppost", 37, 10);
  }),
  ruedaPuente: sketch(98, 26, (p) => {
    // la calle se corta: las ruedas caen, b10s no
    p.ground(0, 13, 14);
    p.pit(14, 30, 25);
    p.ground(31, 50, 12);
    p.pit(51, 68, 25);
    p.ground(69, 97, 11);
    for (const phase of [0, 0.33, 0.67]) p.on("tire", 48, 12, { flip: true, amp: 40, period: 4.4, phase });
    for (const phase of [0, 0.2, 0.4, 0.6, 0.8]) p.on("tire", 90, 11, { flip: true, amp: 40, period: 5, phase });
    p.fill(22, 0, 22, 6, "%");
    p.fill(59, 0, 59, 5, "%");
    p.fly(60, 9);
    p.on("traffic", 40, 12);
  }),

  // ----- Hora pico -----
  picoOnda: sketch(86, 20, (p) => {
    p.ground(0, 9, 10);
    p.pit(10, 75, 19);
    p.ground(76, 85, 10);
    [0, 1, 2, 3, 4].forEach((i) => p.at("crossing", 14 + i * 12, 10 - (i % 2), { w: 6, on: 1.7, off: 1.7, phase: wave(i, 0.95, 3.4) }));
    // lo que cae pasa entre senda y senda, justo antes que la onda
    p.at("debris", 35, 0, { period: 3.4, phase: 0.35 });
    p.at("debris", 59, 0, { period: 3.4, phase: 0.8 });
    p.fly(47, 3);
    p.on("lamppost", 4, 10);
  }),
  picoToldo: sketch(92, 26, (p) => {
    p.ground(0, 9, 8);
    p.pit(10, 81, 25);
    p.ground(13, 14, 13);
    p.at("awning", 15, 14, { w: 4 });
    p.at("crossing", 37, 10, { w: 6, on: 1.8, off: 1.6 });
    p.ground(53, 54, 14);
    p.at("awning", 55, 15, { w: 4 });
    p.ground(82, 91, 9);
    p.fly(68, 4);
    p.on("phone", 5, 8);
  }),
  picoRuedas: sketch(108, 24, (p) => {
    p.ground(0, 11, 17);
    p.pit(12, 35, 23);
    p.at("crossing", 18, 17, { w: 12, on: 2.4, off: 1.6 });
    p.ground(36, 55, 15);
    p.pit(56, 79, 23);
    p.at("crossing", 62, 14, { w: 12, on: 2.4, off: 1.6, phase: 0.5 });
    p.ground(80, 107, 13);
    for (const phase of [0, 0.33, 0.67]) p.on("tire", 53, 15, { flip: true, amp: 40, period: 4, phase });
    for (const phase of [0, 0.25, 0.5, 0.75]) p.on("tire", 100, 13, { flip: true, amp: 40, period: 4.6, phase });
    p.fly(68, 5);
    p.on("traffic", 45, 15);
  }),
  // sin peligros: de los árboles de la plaza, dos se secaron y dos se llenan de luz al pasar
  picoPlaza: sketch(74, 14, (p) => {
    p.ground(0, 73, 10);
    p.on("tree", 9, 10, { h: 8 });
    p.on("lamppost", 17, 10);
    p.on("tree", 25, 10, { h: 9, variant: 1, flip: true });
    p.on("bench", 33, 10);
    p.on("cat", 37, 10, { variant: 1 });
    p.on("tree", 43, 10, { h: 9, flip: true });
    p.on("lamppost", 51, 10);
    p.on("tree", 59, 10, { h: 10, variant: 1 });
    p.on("bus", 69, 10);
  }),
};
