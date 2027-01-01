import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Subterráneo que se suman: Boletería (practicar el estallido), Último vagón (el techo de un tren),
 * Andén cerrado (a oscuras, de recarga en recarga), Cruce (dos trenes que se cruzan) y Señales (varias vías).
 */

/** Tren que pasa de un túnel al otro. `to` es el ancho de la sala: entra y sale por debajo del piso. */
const train = (p: Pen, y: number, to: number, period: number, phase = 0, w = 20, flip = false) =>
  p.at("train", flip ? to + 2 : -w - 1, y, { w, amp: to + w + 3, period, phase, flip });
/** Cable pelado sobre el techo: pide salto. Se apoya en una columna del túnel. */
const post = (p: Pen, x: number, roof: number, floor: number) => {
  p.fill(x, roof, x + 1, floor - 1);
  p.fill(x, roof - 2, x + 1, roof - 1, "%");
};
/** Cable que cuelga: pide no saltar. */
const drop = (p: Pen, x: number, row: number, wide = 2) => p.fill(x, 0, x + wide - 1, row, "%");

export const ROOMS15: Record<string, Chunk> = {
  // ----- Boletería -----
  boletaHall: sketch(66, 16, (p) => {
    p.ground(0, 65, 12);
    p.on("booth", 9, 12);
    p.on("netmap", 19, 12);
    // los molinetes: por arriba no, por abajo rápido
    p.fill(26, 10, 27, 11);
    p.row(28, 33, 11, "^");
    p.fill(34, 10, 35, 11);
    p.on("turnstile", 44, 12);
    p.row(51, 57, 11, "^");
    p.fly(31, 5);
    p.on("bench", 61, 12);
  }),
  boletaMolinetes: sketch(70, 18, (p) => {
    // techo bajo: el salto solo no alcanza
    p.ground(0, 9, 12);
    p.pit(10, 24, 17);
    p.ground(25, 33, 12);
    p.pit(34, 49, 17);
    p.ground(50, 69, 11);
    p.fill(12, 0, 22, 7);
    p.fill(37, 0, 46, 6);
    p.on("turnstile", 5, 12);
    p.on("turnstile", 28, 12, { flip: true });
    p.on("vending", 58, 11);
    p.on("bench", 64, 11);
    p.fly(41, 9);
  }),
  boletaEscalera: sketch(62, 26, (p) => {
    // la mecánica se frenó a la mitad
    p.ground(0, 9, 8);
    for (let i = 0; i < 6; i++) p.ground(10 + i * 3, 12 + i * 3, 9 + i * 2);
    p.pit(28, 44, 25);
    p.ground(45, 61, 18);
    p.fill(33, 0, 35, 10);
    p.fly(17, 5);
    p.on("signal", 46, 18);
    p.on("netmap", 53, 18);
  }),

  // ----- Último vagón -----
  vagonTecho: sketch(84, 18, (p) => {
    p.ground(0, 9, 10);
    p.pit(10, 73, 17);
    p.ground(74, 83, 10);
    for (const phase of [0, 0.5]) train(p, 12, 84, 9, phase, 22);
    drop(p, 32, 7);
    drop(p, 54, 7);
    p.fly(43, 6);
    p.on("signal", 5, 10);
    p.on("signal", 79, 10, { flip: true });
  }),
  vagonPostes: sketch(104, 18, (p) => {
    p.ground(0, 9, 10);
    p.pit(10, 93, 17);
    p.ground(94, 103, 10);
    for (const phase of [0, 0.5]) train(p, 12, 104, 11, phase, 24);
    post(p, 30, 12, 17);
    drop(p, 45, 7, 3);
    post(p, 60, 12, 17);
    drop(p, 74, 7, 3);
    p.fly(61, 5);
    p.on("signal", 5, 10);
  }),
  vagonSaltos: sketch(112, 22, (p) => {
    p.ground(0, 9, 13);
    p.pit(10, 101, 21);
    p.ground(102, 111, 9);
    // el túnel baja: hay que dejar un tren por la cornisa y tomar el que pasa arriba
    for (const phase of [0, 0.5]) p.at("train", -23, 15, { w: 20, amp: 74, period: 7.5, phase });
    p.fill(50, 11, 55, 21);
    p.fill(50, 0, 55, 4);
    for (const phase of [0.2, 0.7]) p.at("train", 56, 11, { w: 18, amp: 70, period: 7.5, phase });
    drop(p, 29, 10);
    p.fly(52, 7);
    drop(p, 78, 6);
    p.on("signal", 53, 11);
  }),

  // ----- Andén cerrado -----
  andenUna: sketch(74, 20, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 61, 19);
    p.ground(62, 73, 12);
    p.at("orb", 20, 9);
    p.ground(30, 39, 12);
    p.at("orb", 50, 9);
    p.fly(36, 6);
    p.on("bat", 34, -4);
    p.on("bench", 6, 12);
    p.on("wagon", 69, 12);
  }),
  andenSube: sketch(40, 34, (p) => {
    p.ground(0, 9, 28);
    p.pit(10, 29, 33);
    p.ground(30, 39, 8);
    p.at("orb", 17, 24);
    p.at("orb", 24, 19);
    p.at("orb", 16, 14);
    p.at("orb", 23, 9);
    p.slab(11, 13, 19, 1);
    p.fill(29, 12, 29, 27, "%");
    p.fly(7, 14);
    p.on("netmap", 5, 28);
    p.on("signal", 36, 8);
  }),
  andenLargo: sketch(98, 22, (p) => {
    p.ground(0, 9, 12);
    p.pit(10, 87, 21);
    p.ground(88, 97, 12);
    ([[20, 9], [46, 9], [75, 9]] as const).forEach(([x, y]) => p.at("orb", x, y));
    p.ground(31, 35, 13);
    p.ground(57, 64, 13);
    p.fill(27, 0, 28, 5, "%");
    p.fill(41, 14, 42, 20, "%");
    p.fill(68, 0, 69, 5, "%");
    p.fly(47, 15);
    p.on("bat", 60, -4);
    p.on("wagon", 93, 12);
  }),

  // ----- Cruce -----
  cruceUno: sketch(96, 22, (p) => {
    p.ground(0, 9, 14);
    p.pit(10, 85, 21);
    p.ground(86, 95, 14);
    for (const phase of [0, 0.5]) train(p, 16, 96, 10, phase, 22);
    // el de vuelta pasa por arriba y trae las luces: sale de la pared que cuelga sobre el andén
    p.fill(20, 11, 21, 12, "%");
    p.fill(48, 9, 49, 20);
    p.fill(72, 0, 73, 3, "%");
    p.fill(86, 0, 95, 10, "@");
    for (const phase of [0.19, 0.69]) p.at("train", 90, 7, { w: 16, amp: 114, period: 10, phase, flip: true });
    p.fly(37, 4);
    p.on("signal", 5, 14);
    p.on("signal", 90, 14, { flip: true });
  }),
  cruceSube: sketch(78, 34, (p) => {
    p.ground(0, 9, 28);
    p.pit(10, 77, 33);
    p.fill(66, 16, 77, 33);
    p.ground(68, 77, 8);
    p.fill(66, 8, 77, 33);
    p.fill(0, 0, 3, 18);
    // de ida abajo, de vuelta al medio, de ida arriba
    for (const phase of [0, 0.5]) p.at("train", -21, 30, { w: 20, amp: 88, period: 8, phase });
    for (const phase of [0.1, 0.6]) p.at("train", 67, 23, { w: 20, amp: 88, period: 8, phase, flip: true });
    for (const phase of [0.3, 0.8]) p.at("train", -21, 16, { w: 20, amp: 88, period: 8, phase });
    p.fill(65, 9, 65, 15, "%");
    p.fill(65, 24, 65, 29, "%");
    p.fly(33, 10);
  }),
  cruceAndenes: sketch(110, 22, (p) => {
    p.ground(0, 9, 13);
    p.pit(10, 99, 21);
    p.ground(100, 109, 11);
    // el andén del medio está del otro lado de la vía contraria
    for (const phase of [0, 0.5]) p.at("train", -21, 15, { w: 20, amp: 70, period: 7, phase });
    p.fill(48, 12, 53, 21);
    for (const phase of [0.4, 0.9]) p.at("train", 101, 13, { w: 26, amp: 80, period: 8, phase, flip: true });
    drop(p, 28, 9);
    drop(p, 64, 8);
    p.fill(83, 0, 84, 7, "%");
    p.fly(76, 5);
    p.on("signal", 51, 12);
  }),

  // ----- Señales -----
  senalUna: sketch(88, 24, (p) => {
    p.ground(0, 9, 14);
    p.pit(10, 77, 23);
    p.ground(78, 87, 14);
    // dos vías: una viene cuando la otra se va. La de arriba no para acá: sigue de largo por toda la sala que viene
    p.at("train", -21, 16, { w: 20, amp: 110, period: 9, phase: 0 });
    for (const phase of [0.1375, 0.3875, 0.6375, 0.8875]) p.at("train", -28, 10, { w: 20, amp: 240, period: 19.2, phase });
    p.fill(36, 11, 37, 15, "%");
    p.fill(36, 16, 37, 22);
    p.fill(60, 0, 61, 5, "%");
    p.fly(37, 4);
    p.on("signal", 4, 14);
    p.on("signal", 82, 14);
  }),
  senalTres: sketch(98, 30, (p) => {
    p.ground(0, 9, 18);
    p.pit(10, 87, 29);
    p.ground(88, 97, 13);
    // por la vía de arriba, en la fila 14, pasan los que vienen de la sala anterior
    for (const phase of [0, 0.5]) p.at("train", -21, 21, { w: 20, amp: 120, period: 9.6, phase });
    p.fill(34, 17, 35, 28, "%");
    p.fill(58, 0, 59, 13, "%");
    p.fly(60, 19);
    p.on("signal", 5, 18);
    p.on("bat", 47, -4);
  }),
  senalUltima: sketch(118, 24, (p) => {
    p.ground(0, 9, 13);
    p.pit(10, 107, 23);
    p.ground(108, 117, 13);
    for (const phase of [0, 0.5]) train(p, 15, 118, 12, phase, 24);
    post(p, 26, 15, 23);
    p.fill(42, 0, 44, 10, "%");
    // un cartel caído: hay que soltar el tren, pisar la viga y volver a caer
    p.fill(60, 11, 62, 23);
    p.fill(60, 9, 62, 10);
    p.fill(82, 0, 83, 10, "%");
    p.at("orb", 72, 8);
    p.fly(61, 4);
    p.on("signal", 5, 13);
    p.on("signal", 113, 13, { flip: true });
  }),
};
