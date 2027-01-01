import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Cima de los edificios que se suman: Terraza (ropa tendida y brisa), Tanques (se vuelcan al pisarlos),
 * Limpiavidrios (góndolas y caídas largas), Pararrayos (el rayo cae donde marcó) y Contraviento (cambia de lado).
 */

const line = (p: Pen, x: number, y: number, w = 5, amp = 4, period = 1.4) => p.at("hoist", x, y, { w, amp, period, to: 0, variant: 1 });
/** Tanque flojo: se va para abajo enseguida. */
const tank = (p: Pen, x: number, y: number, w = 5, period = 0.9, amp = 9) => p.at("hoist", x, y, { w, amp, period, to: 0, variant: 2 });
/** Góndola colgada de la fachada. Con `to`, cuelga de la misma soga que otra. */
const cradle = (p: Pen, x: number, y: number, amp: number, period: number, to = 0, w = 6) => p.at("hoist", x, y, { w, amp, period, to, variant: 3 });
/** Rayo que cae de la tapa del cielo. */
const bolt = (p: Pen, x: number, phase = 0, off = 1.5, on = 0.6) => p.at("laser", x, -8, { on, off, phase });
/** Terraza: un edificio entero que llega hasta abajo. */
const roof = (p: Pen, x0: number, x1: number, y: number) => p.ground(x0, x1, y);

export const ROOMS19: Record<string, Chunk> = {
  // ----- Terraza -----
  terrazaSoga: sketch(76, 20, (p) => {
    roof(p, 0, 11, 11);
    p.pit(12, 65, 19);
    line(p, 17, 11, 6);
    line(p, 31, 9, 6);
    roof(p, 43, 48, 12);
    line(p, 55, 10, 5);
    roof(p, 66, 75, 9);
    p.on("dovecote", 5, 11);
    p.on("clothes", 71, 9);
    p.on("birds", 45, 12);
    p.fly(46, 5);
  }),
  terrazaBrisa: sketch(84, 24, (p) => {
    roof(p, 0, 9, 13);
    p.pit(10, 73, 23);
    p.fill(12, 0, 36, 17, ">");
    line(p, 21, 12, 7);
    roof(p, 38, 46, 13);
    p.fill(47, 0, 72, 17, "<");
    line(p, 53, 12, 7);
    p.row(64, 68, 10, "=");
    roof(p, 74, 83, 10);
    p.fly(33, 8);
    p.on("chimney", 5, 13);
    p.on("dish", 79, 10);
  }),
  terrazaPalomar: sketch(56, 34, (p) => {
    roof(p, 0, 55, 30);
    p.fill(0, 0, 0, 24);
    p.slab(5, 9, 25, 1);
    line(p, 15, 22, 5, 3);
    p.slab(27, 31, 18, 1);
    line(p, 17, 13, 5, 3);
    p.fill(26, 8, 30, 9);
    line(p, 35, 11, 4, 4);
    p.fill(46, 7, 55, 33);
    p.fill(46, 12, 46, 20, "%");
    p.on("dovecote", 28, 18);
    p.on("dovecote", 28, 8, { flip: true });
    p.on("watertank", 38, 30);
    p.on("birds", 51, 7);
    p.fly(7, 15);
  }),

  // ----- Tanques -----
  tanqueUno: sketch(76, 26, (p) => {
    roof(p, 0, 9, 12);
    p.pit(10, 65, 25);
    tank(p, 16, 11);
    roof(p, 28, 33, 12);
    tank(p, 40, 11);
    tank(p, 52, 10);
    roof(p, 66, 75, 9);
    p.fill(46, 0, 47, 3, "%");
    p.fly(42, 4);
    p.on("watertank", 5, 12);
    p.on("vent", 71, 9);
  }),
  tanqueFila: sketch(96, 28, (p) => {
    roof(p, 0, 9, 14);
    p.pit(10, 85, 27);
    ([[15, 13, 4], [26, 11, 4], [36, 9, 4]] as const).forEach(([x, y, w]) => tank(p, x, y, w, 0.75));
    p.slab(46, 49, 12, 1);
    p.at("orb", 55, 10);
    ([[62, 12, 4], [74, 10, 3]] as const).forEach(([x, y, w]) => tank(p, x, y, w, 0.75));
    p.fill(42, 0, 43, 3, "%");
    p.fill(68, 0, 69, 4, "%");
    p.fill(30, 17, 31, 26, "%");
    roof(p, 86, 95, 9);
    p.fly(39, 4);
    p.on("dish", 90, 9);
  }),
  tanqueTorre: sketch(44, 46, (p) => {
    roof(p, 0, 43, 42);
    p.fill(0, 0, 3, 36);
    roof(p, 34, 43, 8);
    tank(p, 10, 37, 5, 0.9, 6);
    tank(p, 22, 32, 5, 0.9, 6);
    p.slab(4, 8, 26, 1);
    tank(p, 14, 22, 4, 0.8, 6);
    tank(p, 25, 18, 4, 0.8, 6);
    tank(p, 14, 13, 4, 0.8, 6);
    p.fill(33, 9, 33, 28, "%");
    p.fill(4, 15, 4, 20, "%");
    p.fly(29, 11);
    p.on("chimney", 29, 42);
  }),

  // ----- Limpiavidrios: siempre para abajo -----
  gondolaBaja: sketch(56, 48, (p) => {
    roof(p, 0, 11, 8);
    p.fill(0, 9, 7, 47);
    p.fill(8, 9, 11, 14);
    p.pit(8, 45, 47);
    p.fill(48, 0, 55, 30);
    cradle(p, 14, 9, 16, 2.4);
    p.fill(24, 0, 26, 18);
    // de una góndola a la otra, por abajo de la cornisa
    cradle(p, 29, 25, 8, 1.8);
    p.slab(40, 44, 34, 1);
    p.fill(36, 12, 37, 26, "%");
    p.ground(46, 55, 40);
    p.fly(21, 20);
    p.on("vent", 5, 8);
  }),
  gondolaPar: sketch(70, 44, (p) => {
    roof(p, 0, 9, 10);
    p.pit(10, 59, 43);
    // dos góndolas de la misma soga: bajás y la otra te espera arriba
    cradle(p, 13, 11, 14, 2.2, 14, 6);
    p.fill(22, 14, 23, 42);
    p.fill(22, 14, 22, 42, "|");
    cradle(p, 42, 20, 12, 1.8, 0, 6);
    p.fill(36, 0, 38, 14, "%");
    p.fill(52, 0, 53, 22, "%");
    roof(p, 60, 69, 28);
    p.fly(32, 22);
    p.on("chimney", 65, 28);
  }),
  gondolaCaida: sketch(50, 72, (p) => {
    roof(p, 0, 9, 8);
    p.fill(0, 9, 5, 71);
    p.fill(6, 9, 9, 12);
    p.fill(42, 0, 49, 60);
    p.pit(6, 41, 71);
    // caída larga: mirá dónde está la próxima
    cradle(p, 13, 9, 10, 1.6, 0, 6);
    p.fill(6, 26, 20, 27, "%");
    cradle(p, 27, 32, 9, 1.6, 0, 6);
    p.fill(28, 48, 41, 49, "%");
    cradle(p, 13, 50, 9, 1.6, 0, 6);
    p.slab(32, 35, 60, 1);
    p.ground(40, 49, 66);
    p.fly(8, 40);
    p.fly(38, 44);
  }),

  // ----- Pararrayos -----
  rayoUno: sketch(76, 18, (p) => {
    roof(p, 0, 75, 13);
    for (const [x, phase] of [[17, 0], [31, 0.33], [45, 0.66], [59, 0]] as const) bolt(p, x, phase);
    // el techo se hundió entre rayo y rayo
    for (const x of [20, 34, 48]) p.fill(x, 13, x + 8, 17, ".");
    for (const x of [20, 34, 48]) p.row(x, x + 8, 17, "^");
    p.on("antenna", 9, 13);
    p.on("dish", 68, 13);
    p.fly(38, 6);
  }),
  rayoAntenas: sketch(90, 24, (p) => {
    roof(p, 0, 9, 13);
    p.pit(10, 79, 23);
    ([[17, 12], [31, 11], [45, 13], [59, 11]] as const).forEach(([x, y], i) => {
      p.ground(x, x + 4, y);
      bolt(p, x + 1, (i * 0.4) % 1, 1.4);
      bolt(p, x + 3, (i * 0.4 + 0.5) % 1, 1.4);
    });
    p.at("orb", 72, 9);
    roof(p, 80, 89, 10);
    p.fly(38, 5);
    p.on("chimney", 5, 13);
    p.on("antenna", 85, 10);
  }),
  rayoTormenta: sketch(96, 26, (p) => {
    roof(p, 0, 9, 14);
    p.pit(10, 85, 25);
    // corre atrás tuyo, de edificio en edificio
    p.fill(16, 14, 38, 25);
    for (let i = 0; i < 4; i++) bolt(p, 18 + i * 6, 1 - i * 0.18, 1.9, 0.6);
    tank(p, 43, 12, 4, 0.9);
    bolt(p, 51, 0.5, 1.6);
    tank(p, 55, 11, 4, 0.9);
    p.ground(65, 74, 12);
    bolt(p, 67, 0.2, 1.7);
    bolt(p, 72, 0.7, 1.7);
    roof(p, 86, 95, 10);
    p.fly(52, 6);
    p.on("vent", 28, 14);
  }),
  rayoSubida: sketch(44, 44, (p) => {
    roof(p, 0, 43, 40);
    p.fill(0, 0, 3, 34);
    roof(p, 34, 43, 8);
    p.fill(33, 9, 33, 30, "%");
    ([[8, 35], [20, 30], [7, 25], [19, 20], [8, 15], [20, 11]] as const).forEach(([x, y], i) => {
      p.slab(x, x + 5, y, 1);
      // el rayo pega en la losa: hay que estar en la otra
      p.at("laser", x + 2, y - 5, { on: 0.7, off: 1.2, phase: i % 2 ? 0.5 : 0 });
    });
    p.fly(29, 15);
    p.on("antenna", 38, 8);
  }),

  // ----- Contraviento -----
  contraUno: sketch(84, 22, (p) => {
    roof(p, 0, 11, 12);
    p.on("vane", 6, 12, { period: 2.8 });
    p.pit(12, 73, 21);
    p.fill(12, 0, 73, 18, ">");
    roof(p, 24, 28, 12);
    roof(p, 42, 46, 12);
    roof(p, 60, 63, 11);
    p.fill(35, 0, 35, 4, "%");
    p.fill(53, 0, 53, 4, "%");
    roof(p, 74, 83, 10);
    p.fly(44, 5);
    p.on("dovecote", 79, 10);
  }),
  contraVigas: sketch(90, 24, (p) => {
    roof(p, 0, 9, 13);
    p.pit(10, 79, 23);
    p.fill(10, 0, 79, 20, ">");
    ([[18, 12], [31, 10], [44, 12], [57, 10], [69, 9]] as const).forEach(([x, y]) => p.row(x, x + 2, y, "="));
    p.fill(25, 0, 25, 4, "%");
    p.fill(51, 0, 51, 4, "%");
    p.fill(38, 15, 38, 22, "%");
    roof(p, 80, 89, 9);
    p.fly(45, 5);
    p.on("chimney", 85, 9);
  }),
  contraTorre: sketch(46, 48, (p) => {
    roof(p, 0, 45, 44);
    p.fill(0, 0, 3, 38);
    roof(p, 36, 45, 8);
    p.fill(4, 4, 34, 40, ">");
    p.fill(35, 9, 35, 32, "%");
    p.fill(4, 10, 4, 22, "%");
    ([[8, 39, 4], [22, 34, 3], [9, 29, 3], [21, 24, 3], [10, 19, 3], [22, 14, 3]] as const).forEach(([x, y, w]) => p.slab(x, x + w, y, 1));
    p.fly(6, 25);
    p.on("dish", 40, 8);
  }),
  contraLargo: sketch(104, 24, (p) => {
    roof(p, 0, 9, 12);
    p.pit(10, 93, 23);
    p.fill(10, 0, 93, 20, ">");
    line(p, 19, 12, 5, 5, 1.2);
    p.row(35, 37, 11, "=");
    tank(p, 48, 11, 4);
    p.at("orb", 60, 8);
    p.row(69, 71, 11, "=");
    p.row(82, 84, 9, "=");
    p.fill(43, 0, 43, 3, "%");
    p.fill(76, 0, 76, 3, "%");
    roof(p, 94, 103, 9);
    p.fly(58, 14);
    p.on("vent", 98, 9);
  }),
};
