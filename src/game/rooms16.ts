import type { Chunk } from "@/game/compose";
import type { ThingProps } from "@/game/elements";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Cloacas que se suman: Remanso (una cueva que se volvió jardín), Dos válvulas (el orden importa),
 * Tablas (islas que se hunden en agua con corriente) y Segunda crecida (la torre, con desvíos).
 */

const TOP = -5;
const pool = (p: Pen, x0: number, x1: number, floor: number, h: number, more: ThingProps = {}) => p.at("water", x0, floor - 1, { w: x1 - x0 + 1, h, ...more });
const deep = (p: Pen, x0: number, x1: number, floor: number, h: number, more: ThingProps = {}) => {
  p.ground(x0, x1, floor);
  pool(p, x0, x1, floor, h, more);
};
const wire = (p: Pen, x: number, row: number, more: ThingProps = {}) => p.at("wire", x, TOP, { len: row - TOP, ...more });
const TOWER = 30;
const sides = (p: Pen, h: number) => {
  p.fill(0, 0, 1, h - 1);
  p.fill(TOWER - 2, 0, TOWER - 1, h - 1);
};

export const ROOMS16: Record<string, Chunk> = {
  // ----- Remanso -----
  remansoOrilla: sketch(66, 16, (p) => {
    p.ground(0, 9, 10);
    deep(p, 10, 29, 12, 1.5);
    p.ground(30, 37, 10);
    deep(p, 38, 55, 12, 1.75);
    p.ground(56, 65, 10);
    p.on("glowtree", 33, 10, { h: 9, tint: "spark" });
    p.on("bell", 7, 10);
    p.on("bell", 60, 10);
    p.on("frog", 36, 10);
    p.at("jelly", 20, 5);
    p.at("spores", 8, 1, { w: 50, h: 9 });
    p.fly(47, 5);
    p.at("trickle", 45, TOP);
  }),
  remansoJardin: sketch(72, 22, (p) => {
    p.ground(0, 7, 12);
    deep(p, 8, 63, 20, 6.5);
    for (const [x, w] of [[14, 5], [40, 5]] as const) p.at("raft", x, 13, { w });
    p.fill(25, 12, 32, 19);
    p.fill(51, 11, 56, 19);
    p.ground(64, 71, 11);
    p.on("glowtree", 28, 12, { h: 10, tint: "life" });
    p.on("glowtree", 53, 11, { h: 8, tint: "gold", flip: true });
    p.on("frog", 31, 12);
    p.on("bell", 68, 11);
    p.at("jelly", 20, 7);
    p.at("jelly", 45, 6);
    p.fly(41, 16);
  }),
  remansoTecho: sketch(64, 24, (p) => {
    p.ground(0, 9, 16);
    p.ground(10, 63, 21);
    pool(p, 10, 53, 21, 2.5);
    p.fill(16, 14, 19, 20);
    p.fill(27, 11, 31, 20);
    p.fill(39, 13, 42, 20);
    p.ground(54, 63, 9);
    p.on("glowtree", 29, 11, { h: 9, tint: "rose" });
    p.on("bell", 17, 14);
    p.on("frog", 41, 13);
    p.at("jelly", 35, 6);
    p.at("spores", 10, 2, { w: 42, h: 14 });
    p.fly(23, 7);
    p.on("grating", 58, 9);
  }),

  // ----- Dos válvulas -----
  dosOrden: sketch(76, 24, (p) => {
    p.ground(0, 13, 12);
    p.on("switch", 9, 12, { channel: 1 });
    // la primera baja el agua del sifón; la segunda, del otro lado, levanta la tabla
    p.ground(14, 41, 20);
    p.fill(22, 0, 33, 15);
    pool(p, 14, 41, 20, 5.75, { channel: 1, to: 0.75, speed: 4 });
    p.ground(42, 49, 14);
    p.fill(41, 14, 41, 19);
    p.on("switch", 46, 14, { channel: 2 });
    p.ground(50, 65, 23);
    pool(p, 50, 65, 23, 1, { channel: 2, to: 8.5, speed: 4 });
    p.at("raft", 55, 21, { w: 4 });
    p.fill(66, 8, 75, 23);
    p.fill(66, 9, 66, 22, "|");
    p.fly(28, 18);
    p.at("pipe", 62, 12, { flip: true });
    p.on("grating", 71, 8);
  }),
  dosIdaVuelta: sketch(66, 30, (p) => {
    p.ground(0, 9, 14);
    p.ground(10, 45, 27);
    p.fill(46, 6, 65, 29);
    p.fill(46, 7, 46, 26, "|");
    // sube con una y se toca la otra desde arriba
    pool(p, 10, 45, 27, 2, { channel: 3, to: 12.5, speed: 5 });
    p.slab(20, 23, 19, 1);
    p.on("switch", 21, 27, { channel: 3, hold: 7 });
    p.at("raft", 32, 25, { w: 5 });
    p.fill(9, 15, 9, 26, "|");
    p.fly(40, 10);
    p.at("rungs", 14, TOP, { len: 14 });
    p.on("grating", 57, 6);
  }),
  dosJuntas: sketch(90, 24, (p) => {
    p.ground(0, 11, 11);
    p.on("switch", 7, 11, { channel: 4, hold: 6 });
    deep(p, 12, 29, 22, 2, { channel: 4, to: 9.5, speed: 7 });
    p.at("raft", 19, 20, { w: 4 });
    p.fill(30, 10, 37, 23);
    p.on("switch", 34, 10, { channel: 5, hold: 5 });
    p.ground(38, 63, 20);
    p.fill(44, 0, 57, 14);
    pool(p, 38, 63, 20, 8, { channel: 5, to: 0.5, speed: 7 });
    p.ground(64, 89, 11);
    p.fly(25, 5);
    p.fly(50, 18);
    p.on("frog", 80, 11);
  }),

  // ----- Tablas -----
  tablasDos: sketch(74, 20, (p) => {
    p.ground(0, 9, 10);
    deep(p, 10, 63, 18, 6.5);
    for (const x of [17, 31, 45]) p.at("raft", x, 11, { w: 5 });
    p.at("raft", 57, 11, { w: 4 });
    wire(p, 26, 13, { on: 1.4, off: 1.8 });
    p.ground(64, 73, 9);
    p.fly(38, 5);
    p.on("frog", 5, 10);
    p.on("grating", 69, 9);
  }),
  tablasBajas: sketch(80, 20, (p) => {
    p.ground(0, 9, 10);
    deep(p, 10, 69, 18, 6.5);
    p.at("raft", 16, 11, { w: 4 });
    p.at("raft", 28, 11, { w: 3 });
    p.fill(38, 11, 41, 17);
    p.at("raft", 48, 11, { w: 3 });
    p.at("raft", 59, 11, { w: 4 });
    wire(p, 23, 13, { on: 2, off: 0 });
    // techo de caños: los saltos son cortos
    p.fill(20, 0, 33, 4);
    p.fill(46, 0, 58, 4);
    p.ground(70, 79, 10);
    p.fly(40, 5);
    p.at("pipe", 38, 13);
  }),
  tablasGotas: sketch(86, 22, (p) => {
    p.ground(0, 9, 11);
    deep(p, 10, 75, 20, 7.5);
    wire(p, 20, 15, { on: 2, off: 0 });
    p.at("raft", 17, 12, { w: 4 });
    p.at("fall", 25, TOP, { w: 3, on: 1.4, off: 1.6 });
    p.at("raft", 31, 12, { w: 4 });
    p.fill(41, 13, 44, 19);
    p.at("raft", 50, 12, { w: 3 });
    p.at("fall", 57, TOP, { w: 3, on: 1.4, off: 1.6, phase: 0.5 });
    p.at("raft", 63, 12, { w: 4 });
    p.ground(76, 85, 10);
    p.fly(43, 7);
    p.on("grating", 80, 10);
  }),

  // ----- Segunda crecida: torre, de abajo hacia arriba -----
  desvioBase: sketch(TOWER, 32, (p) => {
    sides(p, 32);
    p.fill(2, 30, TOWER - 3, 31);
    p.mark("P", 5, 30);
    p.at("water", 2, 29, { w: TOWER - 4, h: 0, to: 120, speed: 2.3, flood: true });
    // un piso cerrado: la abertura está del otro lado
    p.fill(2, 22, 21, 23);
    p.slab(23, 25, 26, 1);
    p.fill(8, 14, TOWER - 3, 15);
    p.slab(3, 5, 19, 1);
    p.fill(2, 6, 20, 7);
    p.slab(24, 26, 10, 1);
    p.fly(13, 11);
    p.at("pipe", 26, 18, { flip: true });
    p.at("trickle", 14, 15);
  }),
  desvioCortado: sketch(TOWER, 34, (p) => {
    sides(p, 34);
    p.fill(2, 32, 17, 33);
    p.fill(24, 32, TOWER - 3, 33);
    p.row(18, 23, 32, "=");
    p.mark("F", 8, 32);
    // dos subidas: la corta tiene cables, la larga da la vuelta
    p.fill(14, 10, 15, 27);
    p.fill(12, 16, 13, 18, "%");
    p.fill(2, 21, 3, 23, "%");
    p.slab(5, 8, 25, 1);
    p.slab(20, 24, 26, 1);
    p.slab(25, 27, 19, 1);
    p.slab(18, 21, 13, 1);
    p.slab(4, 9, 10, 1);
    p.row(16, 20, 6, "=");
    p.fly(5, 14);
    p.at("rungs", 21, 0, { len: 5 });
  }),
  desvioTablas: sketch(TOWER, 34, (p) => {
    sides(p, 34);
    p.fill(2, 32, 9, 33);
    p.fill(16, 32, TOWER - 3, 33);
    p.row(10, 15, 32, "=");
    p.mark("F", 20, 32);
    p.fill(2, 24, 9, 25);
    p.fill(16, 24, TOWER - 3, 25);
    p.fill(2, 4, 2, 23, "|");
    p.fill(TOWER - 3, 4, TOWER - 3, 23, "|");
    // el agua trae la tabla; arriba, dos descansos
    p.at("raft", 11, 23, { w: 4 });
    p.slab(4, 7, 17, 1);
    p.slab(21, 24, 11, 1);
    p.at("debris", 13, 1, { period: 3.2 });
    p.row(9, 13, 6, "=");
    p.fly(24, 6);
  }),
  desvioSalida: sketch(TOWER, 28, (p) => {
    sides(p, 28);
    p.fill(0, 0, TOWER - 1, 1);
    p.fill(2, 26, 9, 27);
    p.fill(15, 26, TOWER - 3, 27);
    p.row(10, 14, 26, "=");
    p.mark("F", 22, 26);
    p.fill(10, 17, 19, 18);
    p.fill(20, 15, 20, 18);
    p.slab(4, 7, 21, 1);
    p.slab(23, 27, 13, 1);
    p.fill(2, 9, 16, 10);
    p.mark("G", 7, 9);
    p.at("rungs", 24, 2, { len: 6 });
  }),
};
