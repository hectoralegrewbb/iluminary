import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";
import type { ThingProps } from "@/game/elements";

/**
 * Las cloacas, entre el Subte y el Invernadero: ahí termina el agua que tira la ciudad de arriba. Casi no hay
 * pinches: caer es mojarse, y salir a tiempo es parte del juego. Filtración (las tres honduras), Válvulas (el
 * agua cambia de lugar), A la deriva (tablas y mareas), Desagüe (cascadas), Corto (agua con corriente),
 * Descarte (agua contaminada), Crecida (una torre que se inunda) y Colector (examen).
 */

/** Techo de una sala: cuántas filas de aire deja `composeMap` sobre la pieza. */
const TOP = -5;
/** Agua sobre el piso de la fila `floor`. */
const pool = (p: Pen, x0: number, x1: number, floor: number, h: number, more: ThingProps = {}) => p.at("water", x0, floor - 1, { w: x1 - x0 + 1, h, ...more });
/** Cascada desde el techo. */
const fall = (p: Pen, x: number, w: number, more: ThingProps = {}) => p.at("fall", x, TOP, { w, ...more });
/** Cable que cuelga del techo hasta la fila `row`. */
const wire = (p: Pen, x: number, row: number, more: ThingProps = {}) => p.at("wire", x, TOP, { len: row - TOP, ...more });
/** Pozo hondo: el piso en `floor` y agua hasta `h` casillas. */
const deep = (p: Pen, x0: number, x1: number, floor: number, h: number, more: ThingProps = {}) => {
  p.ground(x0, x1, floor);
  pool(p, x0, x1, floor, h, more);
};

const TOWER = 30;
/** Paredes de una pieza de la torre. */
const sides = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(TOWER - 2, 0, TOWER - 1, h - 1);
};

export const ROOMS11: Record<string, Chunk> = {
  // ----- Filtración -----
  aguaCharcos: sketch(62, 17, (p) => {
    p.ground(0, 7, 12);
    deep(p, 8, 21, 13, 0.75);
    p.ground(22, 27, 12);
    deep(p, 28, 45, 14, 1.25);
    p.ground(46, 61, 11);
    p.slab(33, 38, 7, 1);
    p.fly(35, 5);
    p.at("trickle", 14, TOP);
    p.at("trickle", 41, TOP);
    p.at("rungs", 24, TOP, { len: 7 });
    p.on("grating", 51, 11);
  }),
  aguaPozo: sketch(62, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 55, 20, 7.5);
    p.fill(13, 11, 17, 19);
    p.fill(24, 10, 28, 19);
    p.fill(36, 11, 40, 19);
    p.fill(46, 9, 50, 19);
    p.ground(56, 61, 11);
    p.fly(32, 17);
    p.at("pipe", 7, 15);
    p.at("trickle", 21, TOP);
    p.at("rungs", 43, TOP, { len: 9 });
  }),
  aguaSifon: sketch(70, 20, (p) => {
    p.ground(0, 9, 12);
    p.ground(10, 16, 13);
    p.ground(17, 27, 16);
    p.ground(28, 33, 13);
    p.ground(34, 57, 16);
    p.ground(58, 61, 14);
    p.ground(62, 69, 12);
    p.fill(18, 0, 24, 13);
    p.fill(35, 0, 41, 13);
    p.fill(48, 0, 54, 13);
    // el escalón para respirar
    p.fill(44, 14, 45, 15);
    pool(p, 10, 61, 16, 3.25);
    p.fly(44, 7);
    p.on("grating", 5, 12);
    p.at("trickle", 31, TOP);
  }),
  aguaCisterna: sketch(70, 24, (p) => {
    p.ground(0, 4, 14);
    deep(p, 5, 60, 22, 7);
    p.fill(11, 13, 15, 21);
    p.fill(22, 11, 26, 21);
    p.fill(29, 0, 30, 6, "%");
    p.fill(34, 13, 38, 21);
    p.fill(45, 10, 49, 21);
    p.ground(61, 69, 11);
    p.fly(54, 5);
    p.at("pipe", 59, 16, { flip: true });
    p.at("rungs", 18, TOP, { len: 10 });
    p.at("trickle", 41, TOP);
  }),

  // ----- Válvulas -----
  valvulaBaja: sketch(66, 20, (p) => {
    p.ground(0, 15, 12);
    p.slab(5, 9, 8, 1);
    p.on("switch", 7, 8, { channel: 1, hold: 3.5 });
    p.ground(16, 47, 17);
    p.fill(20, 0, 43, 13);
    pool(p, 16, 47, 17, 4.5, { channel: 1, to: 0.5 });
    p.ground(48, 65, 12);
    p.fly(32, 15);
    p.on("grating", 58, 12, { flip: true });
    p.at("trickle", 53, TOP);
  }),
  valvulaSube: sketch(50, 30, (p) => {
    p.ground(0, 11, 8);
    p.ground(12, 35, 26);
    p.ground(36, 49, 6);
    p.fill(11, 9, 11, 25, "|");
    p.fill(36, 7, 36, 25, "|");
    pool(p, 12, 35, 26, 0.75, { channel: 2, to: 17, speed: 5 });
    p.on("switch", 17, 26, { channel: 2, hold: 4.5 });
    p.at("raft", 23, 25, { w: 4 });
    p.fly(31, 21);
    p.at("pipe", 13, 14);
    p.at("rungs", 28, TOP, { len: 14 });
  }),
  valvulaCambia: sketch(78, 25, (p) => {
    p.ground(0, 9, 12);
    // lo que se vacía de este lado...
    p.ground(10, 33, 20);
    pool(p, 10, 33, 20, 7, { channel: 3, to: 0.75, speed: 5 });
    p.at("raft", 20, 12, { w: 4 });
    p.ground(34, 39, 10);
    p.on("switch", 37, 10, { channel: 3, hold: 4 });
    // ...sube de este
    p.ground(40, 63, 22);
    pool(p, 40, 63, 22, 0.75, { channel: 3, to: 11.75, speed: 5 });
    p.at("raft", 50, 21, { w: 4 });
    p.ground(64, 77, 9);
    p.fill(64, 10, 64, 21, "|");
    p.fly(57, 4);
    p.at("pipe", 62, 13, { flip: true });
    p.on("grating", 71, 9);
  }),
  valvulaCorta: sketch(62, 21, (p) => {
    p.ground(0, 19, 13);
    p.slab(4, 7, 9, 1);
    p.slab(12, 15, 5, 1);
    p.on("switch", 13, 5, { channel: 4, hold: 2.5 });
    deep(p, 20, 37, 19, 4);
    fall(p, 24, 10, { channel: 4 });
    p.ground(38, 61, 12);
    p.fly(29, 7);
    p.at("rungs", 48, TOP, { len: 6 });
    p.on("grating", 54, 12);
  }),

  // ----- A la deriva -----
  derivaTablas: sketch(72, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 61, 20, 7);
    p.at("raft", 13, 12, { w: 4 });
    p.at("raft", 26, 12, { w: 3 });
    p.fill(32, 0, 33, 5, "%");
    p.at("raft", 38, 12, { w: 3 });
    p.at("raft", 50, 12, { w: 4 });
    p.ground(62, 71, 11);
    p.fly(32, 9);
    p.at("trickle", 20, TOP);
    p.at("rungs", 45, TOP, { len: 8 });
    p.at("pipe", 7, 15);
  }),
  derivaMarea: sketch(70, 24, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 61, 21, 6, { amp: 3, period: 5.2 });
    p.at("raft", 12, 14, { w: 4 });
    p.slab(24, 27, 7, 2);
    p.at("raft", 34, 14, { w: 4 });
    p.slab(46, 49, 6, 2);
    p.at("raft", 54, 14, { w: 3 });
    p.ground(62, 69, 7);
    p.fill(61, 8, 61, 20, "|");
    p.fly(25, 3);
    p.at("rungs", 40, TOP, { len: 8 });
  }),
  derivaTecho: sketch(68, 22, (p) => {
    p.ground(0, 5, 13);
    deep(p, 6, 58, 20, 4.5, { amp: 2.5, period: 4.6 });
    p.at("raft", 10, 13, { w: 4 });
    p.fill(16, 0, 52, 6, "%");
    p.at("raft", 22, 13, { w: 4 });
    p.at("raft", 34, 13, { w: 4 });
    p.at("raft", 46, 13, { w: 4 });
    p.ground(59, 67, 12);
    p.fly(30, 10);
    p.at("pipe", 57, 17, { flip: true });
  }),
  derivaPozo: sketch(46, 36, (p) => {
    // se entra por arriba: las paredes del pozo contienen la marea
    p.ground(0, 7, 17);
    deep(p, 8, 35, 33, 9.5, { amp: 6, period: 7 });
    p.at("raft", 14, 23, { w: 4 });
    p.slab(26, 29, 13, 1);
    p.fill(17, 0, 18, 9, "%");
    p.ground(36, 45, 8);
    p.fill(36, 9, 36, 32, "|");
    p.fly(27, 22);
    p.at("rungs", 22, TOP, { len: 10 });
    p.at("trickle", 33, TOP);
    p.at("pipe", 9, 22);
  }),

  // ----- Desagüe -----
  cascadaUna: sketch(58, 21, (p) => {
    p.ground(0, 11, 12);
    deep(p, 12, 26, 19, 5);
    fall(p, 18, 3);
    p.ground(27, 33, 12);
    deep(p, 34, 50, 19, 5);
    fall(p, 40, 4);
    p.ground(51, 57, 12);
    p.fly(30, 7);
    p.at("pipe", 13, 15);
    p.at("pipe", 49, 15, { flip: true });
  }),
  cascadaRitmo: sketch(76, 21, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 67, 19, 6);
    p.fill(12, 12, 15, 18);
    fall(p, 19, 3, { on: 1.5, off: 1.7 });
    p.fill(26, 11, 29, 18);
    fall(p, 33, 3, { on: 1.5, off: 1.7, phase: 0.5 });
    p.fill(40, 12, 43, 18);
    fall(p, 47, 4, { on: 1.6, off: 1.5 });
    p.fill(55, 10, 58, 18);
    p.ground(68, 75, 11);
    p.fly(51, 6);
    p.at("rungs", 63, TOP, { len: 7 });
  }),
  cascadaMuro: sketch(42, 34, (p) => {
    p.ground(0, 9, 29);
    p.fill(4, 0, 9, 24);
    p.ground(10, 19, 30);
    pool(p, 10, 19, 30, 0.75);
    p.ground(20, 41, 5);
    fall(p, 10, 4, { on: 1.3, off: 1.9 });
    fall(p, 16, 4, { on: 1.3, off: 1.9, phase: 0.5 });
    p.fly(14, 12);
    p.at("rungs", 27, TOP, { len: 5 });
    p.on("grating", 34, 5);
  }),
  cascadaSalto: sketch(72, 21, (p) => {
    p.ground(0, 5, 13);
    deep(p, 6, 62, 19, 4.5);
    p.at("orb", 14, 8);
    fall(p, 18, 3);
    p.fill(28, 12, 31, 18);
    fall(p, 35, 3, { on: 1.4, off: 1.6 });
    p.at("orb", 41, 8);
    fall(p, 45, 3);
    p.fill(53, 11, 55, 18);
    p.ground(63, 71, 11);
    p.fly(41, 4);
  }),

  // ----- Corto -----
  cableCharco: sketch(70, 16, (p) => {
    p.ground(0, 9, 11);
    deep(p, 10, 27, 12, 0.75);
    wire(p, 18, 12, { on: 1.3, off: 2.5 });
    p.ground(28, 33, 11);
    deep(p, 34, 57, 12, 0.75);
    p.fill(45, 11, 46, 11);
    wire(p, 41, 12, { on: 1.3, off: 1.9, phase: 0.4 });
    p.ground(58, 69, 11);
    p.slab(20, 24, 6, 1);
    p.fly(22, 4);
    p.at("trickle", 31, TOP);
    p.on("grating", 63, 11);
  }),
  cableTablas: sketch(74, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 63, 20, 7, { amp: 1, period: 4 });
    p.at("raft", 13, 12, { w: 3 });
    p.at("raft", 25, 12, { w: 3 });
    p.at("raft", 38, 12, { w: 3 });
    p.at("raft", 51, 12, { w: 3 });
    wire(p, 20, 15, { on: 1.8, off: 1.4 });
    wire(p, 45, 15, { on: 1.8, off: 1.4 });
    p.fill(31, 0, 32, 4, "%");
    p.ground(64, 73, 11);
    p.fly(32, 8);
  }),
  cableSifon: sketch(62, 20, (p) => {
    p.ground(0, 11, 12);
    p.ground(12, 17, 13);
    p.ground(18, 26, 16);
    p.ground(27, 33, 12);
    p.ground(34, 36, 13);
    p.ground(37, 45, 16);
    p.ground(46, 49, 13);
    p.ground(50, 61, 12);
    p.fill(19, 0, 25, 13);
    p.fill(38, 0, 44, 13);
    pool(p, 12, 26, 16, 3.25);
    pool(p, 34, 49, 16, 3.25);
    wire(p, 15, 13, { on: 1.2, off: 3 });
    wire(p, 48, 13, { on: 1.2, off: 2.8, phase: 0.5 });
    p.fly(30, 6);
    p.at("trickle", 31, TOP);
  }),
  cableEscalera: sketch(66, 26, (p) => {
    p.ground(0, 6, 21);
    const steps = [[7, 21], [19, 18], [31, 15], [43, 12]] as const;
    steps.forEach(([x, rim], i) => {
      deep(p, x, x + 10, rim + 1, 0.75);
      // el borde llega hasta el charco de arriba: es la pared que lo contiene
      p.ground(x + 11, x + 11, rim - 3);
      wire(p, x + 5, rim + 1, { on: 1.3, off: 1.7, phase: (i % 2) * 0.5 });
    });
    p.ground(55, 65, 9);
    p.slab(33, 36, 9, 1);
    p.fly(34, 7);
    p.at("rungs", 60, TOP, { len: 5 });
  }),

  // ----- Descarte: lo que tira la ciudad de arriba. Con solo tocar el agua se va la luz -----
  descarteVado: sketch(68, 17, (p) => {
    p.ground(0, 9, 12);
    p.on("tube", 6, 12, { mode: "broken", tint: "life", w: 3, h: 5 });
    deep(p, 10, 27, 13, 0.75, { variant: 1 });
    p.ground(28, 33, 12);
    p.on("tube", 31, 12, { mode: "broken", tint: "life", w: 4, h: 6 });
    deep(p, 34, 59, 13, 0.75, { variant: 1 });
    p.fill(46, 12, 48, 12);
    p.on("tube", 40, 13, { mode: "broken", tint: "life", w: 3, h: 3 });
    p.ground(60, 67, 12);
    p.slab(20, 24, 7, 1);
    p.fly(22, 5);
    p.at("trickle", 56, TOP);
  }),
  descarteIslas: sketch(72, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 61, 20, 7, { variant: 2, amp: 1, period: 4.4 });
    p.fill(14, 11, 17, 19);
    p.on("tube", 15, 11, { mode: "broken", tint: "gold", w: 3, h: 4 });
    p.at("raft", 26, 12, { w: 3 });
    p.fill(36, 10, 39, 19);
    p.on("tube", 38, 10, { mode: "broken", tint: "gold", w: 3, h: 5 });
    p.at("raft", 49, 12, { w: 3 });
    p.on("tube", 30, 20, { mode: "broken", tint: "gold", w: 4, h: 5 });
    p.ground(62, 71, 11);
    p.fly(32, 7);
    p.at("rungs", 43, TOP, { len: 7 });
  }),
  descarteValvula: sketch(62, 20, (p) => {
    p.ground(0, 13, 12);
    p.slab(4, 8, 8, 1);
    p.on("switch", 6, 8, { channel: 1, hold: 3.5 });
    p.ground(14, 43, 17);
    p.fill(18, 0, 39, 13);
    // la válvula baja el agua, pero no del todo: lo que queda sigue contaminado
    pool(p, 14, 43, 17, 4.5, { variant: 3, channel: 1, to: 0.5 });
    p.fill(28, 16, 29, 16);
    p.on("tube", 23, 17, { mode: "broken", tint: "ember", w: 4, h: 3 });
    p.on("tube", 34, 17, { mode: "broken", tint: "ember", w: 3, h: 3 });
    p.ground(44, 61, 12);
    p.on("tube", 54, 12, { mode: "broken", tint: "ember", w: 3, h: 6 });
    p.fly(29, 14);
  }),
  descarteMezcla: sketch(74, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 65, 20, 6.5, { variant: 4 });
    p.row(13, 16, 11, "C");
    fall(p, 20, 3, { variant: 1, on: 1.4, off: 1.8 });
    p.at("orb", 27, 7);
    p.at("raft", 33, 13, { w: 3 });
    p.row(43, 46, 10, "C");
    fall(p, 50, 3, { variant: 3, on: 1.4, off: 1.8, phase: 0.5 });
    p.fill(56, 11, 58, 19);
    p.ground(66, 73, 10);
    p.on("tube", 24, 20, { mode: "broken", tint: "life", w: 4, h: 7 });
    p.on("tube", 40, 20, { mode: "broken", tint: "gold", w: 3, h: 5 });
    p.on("tube", 62, 20, { mode: "broken", tint: "ember", w: 3, h: 6 });
    p.fly(38, 6);
  }),

  // ----- Crecida: una torre de abajo hacia arriba -----
  crecidaBase: sketch(TOWER, 30, (p) => {
    sides(p, 30);
    p.fill(2, 28, TOWER - 3, 29);
    p.mark("P", 5, 28);
    // llega hasta casi arriba de la torre
    p.at("water", 2, 27, { w: TOWER - 4, h: 0, to: 100, speed: 2.5, flood: true });
    p.on("grating", 13, 28);
    p.slab(17, 22, 23, 1);
    p.slab(6, 10, 18, 1);
    p.slab(18, 23, 13, 1);
    p.slab(7, 11, 7, 1);
    p.fly(25, 8);
    p.at("pipe", 3, 12);
  }),
  crecidaMuros: sketch(TOWER, 32, (p) => {
    sides(p, 32);
    p.fill(2, 30, 11, 31);
    p.fill(18, 30, TOWER - 3, 31);
    p.row(12, 17, 30, "=");
    p.mark("F", 22, 30);
    p.fill(8, 14, 9, 26);
    p.fill(16, 8, 17, 25);
    p.fill(10, 12, 10, 14, "%");
    p.slab(21, 25, 12, 1);
    p.fill(26, 18, 27, 20, "%");
    p.row(7, 11, 6, "=");
    p.fly(4, 12);
    p.at("pipe", 26, 26, { flip: true });
  }),
  crecidaTabla: sketch(TOWER, 32, (p) => {
    sides(p, 32);
    p.fill(2, 0, 2, 27, "|");
    p.fill(TOWER - 3, 0, TOWER - 3, 27, "|");
    p.fill(2, 30, 11, 31);
    p.fill(18, 30, TOWER - 3, 31);
    p.row(12, 17, 30, "=");
    p.mark("F", 7, 30);
    // la única manera de subir es dejarse llevar
    p.at("raft", 11, 25, { w: 7 });
    p.row(12, 16, 26, "=");
    // lo que se afloja arriba cae sobre la tabla: hay que correrse
    p.at("debris", 12, 3, { period: 3.4 });
    p.at("debris", 16, 3, { period: 3.4, phase: 0.5 });
    p.fly(18, 18);
  }),
  crecidaCima: sketch(TOWER, 26, (p) => {
    sides(p, 26);
    p.fill(0, 0, TOWER - 1, 1);
    p.fill(2, 24, 11, 25);
    p.fill(19, 24, TOWER - 3, 25);
    p.row(12, 18, 24, "=");
    p.slab(20, 24, 19, 1);
    p.slab(7, 11, 14, 1);
    p.fill(18, 10, TOWER - 3, 11);
    p.mark("G", 24, 10);
    p.at("trickle", 14, 2);
    p.at("rungs", 9, 2, { len: 6 });
  }),

  // ----- Colector -----
  colectorTablas: sketch(76, 22, (p) => {
    p.ground(0, 5, 12);
    deep(p, 6, 67, 20, 6.5, { amp: 1.5, period: 5, variant: 4 });
    p.at("raft", 12, 12, { w: 4 });
    fall(p, 19, 3, { on: 1.4, off: 1.8 });
    p.at("raft", 26, 12, { w: 4 });
    p.fill(33, 0, 34, 4, "%");
    p.at("raft", 39, 12, { w: 3 });
    fall(p, 45, 3, { on: 1.4, off: 1.8, phase: 0.5 });
    p.at("raft", 53, 12, { w: 4 });
    p.ground(68, 75, 10);
    p.fly(33, 8);
    p.at("rungs", 62, TOP, { len: 7 });
  }),
  colectorValvula: sketch(82, 26, (p) => {
    p.ground(0, 9, 14);
    p.ground(10, 31, 19);
    p.fill(14, 0, 27, 15);
    pool(p, 10, 31, 19, 4.5, { channel: 1, to: 0.75 });
    p.slab(4, 7, 10, 1);
    p.on("switch", 5, 10, { channel: 1, hold: 4.5 });
    // al bajar, el agua que queda tiene corriente
    wire(p, 30, 19, { on: 1.1, off: 2.4 });
    p.ground(32, 37, 9);
    p.on("switch", 35, 9, { channel: 2, hold: 5 });
    p.ground(38, 65, 24);
    pool(p, 38, 65, 24, 0.75, { channel: 2, to: 13.5, speed: 6 });
    p.at("raft", 46, 23, { w: 4 });
    fall(p, 54, 3, { on: 1.4, off: 1.8 });
    p.ground(66, 81, 9);
    p.fill(66, 10, 66, 23, "|");
    p.fly(60, 4);
    p.on("grating", 76, 9);
  }),
  colectorCrecida: sketch(72, 34, (p) => {
    // un pozo cerrado: se cae hasta el fondo y se sale por arriba, antes que el agua
    p.ground(0, 7, 6);
    p.ground(8, 63, 32);
    p.at("water", 8, 31, { w: 56, h: 3, to: 26, speed: 2, flood: true });
    p.slab(11, 17, 25, 1);
    p.at("orb", 22, 21);
    p.slab(28, 31, 21, 1);
    p.row(38, 41, 18, "C");
    p.fill(34, 4, 35, 13, "%");
    p.slab(48, 50, 15, 1);
    p.slab(38, 41, 10, 1);
    p.at("orb", 47, 7);
    p.slab(54, 57, 6, 1);
    p.ground(64, 71, 5);
    p.fill(64, 6, 64, 31, "|");
    p.fly(33, 17);
    p.at("pipe", 9, 16);
    p.at("rungs", 20, TOP, { len: 14 });
  }),
  colectorSalida: sketch(64, 22, (p) => {
    p.ground(0, 5, 14);
    deep(p, 6, 35, 20, 5);
    p.at("raft", 12, 14, { w: 3 });
    p.at("raft", 24, 14, { w: 3 });
    wire(p, 18, 16, { on: 1.6, off: 1.4 });
    fall(p, 29, 3, { on: 1.4, off: 1.6 });
    p.ground(36, 63, 11);
    p.fly(24, 7);
    // del otro lado ya crece algo
    for (const [kind, x] of [["fern", 40], ["mushroom", 43], ["fern", 46], ["flower", 49], ["sprout", 52], ["mushroom", 55], ["flower", 58], ["fern", 60]] as const) p.on(kind, x, 11);
    p.at("vine", 42, TOP, { len: 3 });
    p.at("vine", 50, TOP, { len: 4 });
    p.at("vine", 57, TOP, { len: 2 });
  }),
};
