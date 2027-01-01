import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Ciudad en los cielos que se suman: Paseo (una calle perfecta), Correo (tubos), Jardín de luz (plantas
 * de holograma), Vidriera (láseres que barren), Compuertas (contra reloj), Vigilancia y Doble fondo (la bajada).
 */

const leaf = (p: Pen, x: number, y: number, w = 5) => p.at("crossing", x, y, { w, on: 8, off: 0 });
/** Igual a las otras, pero sin borde: no sostiene. Ningún circuito la prende. */
const ghost = (p: Pen, x: number, y: number, w = 5) => p.at("crossing", x, y, { w, on: 8, off: 0, channel: 6 });
const beam = (p: Pen, x: number, top: number, on: number, off: number, phase = 0) => {
  p.fill(x, 0, x, top - 1);
  p.at("laser", x, top, { on, off, phase });
};
/** Láser que va y viene de costado. Se corta un momento, y ese momento cae siempre en otro lado. */
const sweep = (p: Pen, x: number, top: number, amp: number, period: number) => p.at("laser", x, top, { on: 1.4, off: 1, amp, period });
type Way = "up" | "down" | "left" | "right";
const mail = (p: Pen, channel: number, x: number, y: number, tx: number, ty: number, dir: Way) => {
  p.at("chute", x, y, { variant: 0, channel });
  p.at("chute", tx, ty, { variant: 1, channel, dir });
};

export const ROOMS21: Record<string, Chunk> = {
  // ----- Paseo -----
  paseoCalle: sketch(76, 16, (p) => {
    p.slab(0, 23, 12);
    p.slab(33, 48, 12);
    p.slab(57, 75, 12);
    leaf(p, 26, 11, 5);
    p.on("holo", 8, 12);
    p.on("bench", 15, 12);
    p.on("lamppost", 20, 12);
    p.on("holo", 40, 12);
    p.on("lamppost", 45, 12);
    p.on("bench", 63, 12);
    p.on("courier", 69, 12);
    p.fly(52, 6);
  }),
  paseoFuente: sketch(74, 22, (p) => {
    p.slab(0, 13, 16);
    leaf(p, 18, 13, 6);
    p.slab(29, 44, 11);
    p.fill(22, 5, 24, 21, "~");
    leaf(p, 49, 13, 6);
    p.slab(60, 73, 12);
    p.on("holo", 36, 11);
    p.on("bench", 32, 11);
    p.on("bench", 41, 11);
    p.on("lamppost", 67, 12);
    p.on("sweeper", 6, 16);
    p.fly(23, 3);
  }),
  paseoMirador: sketch(66, 20, (p) => {
    p.slab(0, 11, 12);
    p.at("mover", 16, 12, { w: 5, axis: "x", amp: 3, period: 5 });
    p.slab(28, 37, 10);
    p.at("mover", 42, 10, { w: 5, axis: "x", amp: 3, period: 5, phase: 0.5 });
    p.slab(54, 65, 9);
    p.on("lamppost", 32, 10);
    p.on("holo", 60, 9);
    p.on("bench", 6, 12);
    p.fly(33, 3);
  }),

  // ----- Correo -----
  correoUno: sketch(78, 24, (p) => {
    p.slab(0, 13, 16);
    p.fill(21, 0, 25, 23);
    mail(p, 1, 17, 13, 32, 12, "right");
    p.slab(43, 50, 15);
    mail(p, 2, 54, 10, 59, 18, "up");
    p.slab(67, 77, 10);
    p.on("mailbox", 6, 16);
    p.on("courier", 46, 15);
    p.fly(59, 4);
  }),
  correoElige: sketch(86, 38, (p) => {
    // tres bocas: una sube, una vuelve y una baja adonde no hay nada útil salvo una luz
    p.slab(0, 9, 20);
    p.fill(24, 0, 27, 30);
    p.slab(13, 15, 14, 1);
    p.slab(12, 18, 27, 1);
    mail(p, 3, 19, 10, 34, 24, "right");
    mail(p, 4, 21, 20, 34, 10, "right");
    mail(p, 5, 20, 26, 5, 15, "up");
    p.slab(40, 46, 26);
    p.on("guard", 43, 26, { amp: 3, period: 2.6 });
    p.slab(46, 52, 13);
    p.on("crawler", 49, 13, { period: 3.4 });
    mail(p, 6, 50, 22, 60, 14, "up");
    p.at("orb", 60, 9);
    p.slab(68, 71, 11);
    p.slab(78, 85, 10);
    p.fly(43, 20);
    p.on("mailbox", 3, 20);
  }),
  correoVuelo: sketch(100, 30, (p) => {
    p.slab(0, 9, 16);
    beam(p, 14, 2, 0.9, 1.2);
    // de tubo en tubo, sin tocar el piso
    mail(p, 7, 20, 12, 28, 22, "up");
    mail(p, 8, 38, 12, 46, 8, "right");
    p.fill(33, 0, 34, 6, "%");
    p.slab(58, 61, 13);
    p.on("crawler", 59, 13, { period: 3 });
    mail(p, 9, 67, 8, 74, 22, "up");
    beam(p, 81, 1, 0.9, 1.2, 0.5);
    p.slab(88, 99, 12);
    p.fly(28, 11);
    p.on("courier", 94, 12);
  }),

  // ----- Jardín de luz -----
  jardinFirme: sketch(76, 20, (p) => {
    p.slab(0, 9, 12);
    leaf(p, 15, 11);
    leaf(p, 27, 9);
    ghost(p, 27, 14);
    ghost(p, 39, 8);
    leaf(p, 39, 12);
    p.at("drone", 47, 8, { axis: "y", amp: 4, period: 2.8 });
    leaf(p, 52, 10);
    p.slab(66, 75, 9);
    p.fly(41, 4);
    p.on("holo", 4, 12);
    p.on("holo", 71, 9);
  }),
  jardinDudas: sketch(92, 26, (p) => {
    p.slab(0, 9, 14);
    // se ven todas parecidas desde lejos: las que sostienen tienen borde y dan luz
    for (const [x, y, ok] of [[14, 13, 1], [14, 9, 0], [25, 10, 0], [26, 14, 1], [37, 12, 1], [38, 8, 0], [48, 13, 0], [49, 9, 1], [60, 8, 1], [60, 13, 0]] as const) (ok ? leaf : ghost)(p, x, y);
    beam(p, 32, 1, 0.9, 1.3);
    p.at("drone", 55, 5, { axis: "y", amp: 4, period: 2.4 });
    p.at("orb", 72, 8);
    p.slab(82, 91, 10);
    p.fly(50, 4);
    p.on("holo", 5, 14);
  }),
  jardinCristal: sketch(84, 34, (p) => {
    p.ground(0, 25, 28);
    p.on("guard", 12, 28, { amp: 6, period: 3.2 });
    p.slab(18, 22, 22, 1);
    p.slab(8, 12, 17, 1);
    p.on("crystal", 9, 17, { channel: 2 });
    // las de este lado dudan entre las dos cosas
    for (const [x, y, phase] of [[31, 25, 0], [42, 21, 0.75], [53, 17, 0.5], [64, 13, 0.25]] as const) p.at("crossing", x, y, { w: 5, on: 2.2, off: 1.2, phase, channel: 2 });
    p.at("drone", 49, 13, { axis: "y", amp: 4, period: 2.6 });
    p.slab(74, 83, 10);
    p.fly(20, 15);
    p.on("holo", 78, 10);
  }),

  // ----- Vidriera -----
  vidrieraUna: sketch(82, 18, (p) => {
    p.slab(0, 81, 14);
    p.fill(8, 0, 74, 2);
    sweep(p, 21, 3, 6, 4.4);
    p.fill(31, 11, 33, 13);
    sweep(p, 43, 3, 6, 4);
    p.fill(53, 11, 55, 13);
    sweep(p, 65, 3, 6, 3.8);
    // vidrieras rotas: abajo quedaron los vidrios
    for (const x of [35, 57]) p.fill(x, 14, x + 4, 17, ".");
    for (const x of [35, 57]) p.row(x, x + 4, 17, "^");
    p.row(41, 45, 13, "^");
    p.on("holo", 12, 14);
    p.on("holo", 60, 14);
    p.fly(54, 6);
  }),
  vidrieraHuecos: sketch(92, 22, (p) => {
    p.slab(0, 9, 14);
    p.fill(8, 0, 80, 1);
    p.slab(16, 22, 13);
    sweep(p, 19, 2, 7, 4.2);
    p.slab(31, 35, 11);
    p.slab(43, 49, 13);
    sweep(p, 46, 2, 7, 3.8);
    p.slab(57, 60, 11);
    p.at("orb", 67, 9);
    beam(p, 67, 2, 0.9, 1.3);
    p.slab(76, 91, 10);
    p.fly(33, 6);
  }),
  vidrieraAlta: sketch(50, 42, (p) => {
    p.slab(0, 49, 38);
    p.fill(0, 0, 3, 32);
    p.fill(40, 8, 49, 9);
    p.fill(46, 10, 49, 37);
    // los rayos acostados suben y bajan
    p.at("laser", 4, 29, { dir: "right", on: 1, off: 0, amp: 6, period: 3.6 });
    p.at("laser", 45, 15, { dir: "left", on: 1, off: 0, amp: 6, period: 3.2 });
    p.slab(13, 17, 33, 1);
    p.slab(27, 31, 28, 1);
    p.slab(13, 17, 23, 1);
    p.slab(27, 31, 18, 1);
    p.slab(13, 17, 13, 1);
    p.slab(26, 31, 9, 1);
    p.fly(7, 9);
    p.on("holo", 44, 8);
  }),

  // ----- Compuertas -----
  compuertaUna: sketch(84, 24, (p) => {
    p.ground(0, 83, 20);
    p.slab(12, 16, 15, 1);
    p.slab(5, 8, 10, 1);
    p.on("switch", 6, 10, { channel: 5, hold: 5.5 });
    p.on("guard", 24, 20, { amp: 5, period: 3 });
    p.row(33, 38, 19, "^");
    p.fill(48, 0, 51, 14);
    p.on("gate", 49, 20, { w: 2, h: 5, channel: 5 });
    p.on("guard", 63, 20, { amp: 5, period: 3 });
    p.fly(60, 13);
    p.on("console", 77, 20);
  }),
  compuertaCadena: sketch(100, 28, (p) => {
    p.ground(0, 99, 24);
    p.on("switch", 9, 24, { channel: 1, hold: 4.6 });
    p.row(14, 18, 23, "^");
    p.fill(27, 0, 29, 18);
    p.on("gate", 28, 24, { w: 1, h: 5, channel: 1 });
    p.slab(38, 42, 18, 1);
    p.on("switch", 40, 18, { channel: 2, hold: 4.4 });
    p.on("guard", 45, 24, { amp: 5, period: 2.6 });
    p.fill(56, 0, 58, 18);
    p.on("gate", 57, 24, { w: 1, h: 5, channel: 2 });
    p.slab(66, 70, 18, 1);
    p.at("drone", 68, 13, { axis: "x", amp: 4, period: 2.4 });
    p.on("switch", 68, 18, { channel: 3, hold: 4.2 });
    p.row(73, 77, 23, "^");
    p.fill(84, 0, 86, 18);
    p.on("gate", 85, 24, { w: 1, h: 5, channel: 3 });
    p.fly(42, 11);
  }),
  compuertaPozo: sketch(70, 44, (p) => {
    p.ground(0, 69, 40);
    p.fill(0, 0, 3, 34);
    p.on("guard", 18, 40, { amp: 7, period: 3 });
    p.slab(28, 32, 35, 1);
    p.slab(16, 20, 30, 1);
    p.on("crawler", 18, 30, { period: 3 });
    p.slab(28, 32, 25, 1);
    p.slab(16, 20, 20, 1);
    // arriba de todo está la llave; caer es la forma rápida de llegar
    p.slab(27, 32, 14, 1);
    p.on("switch", 30, 14, { channel: 4, hold: 4 });
    p.at("drone", 24, 22, { axis: "x", amp: 5, period: 2.8 });
    p.fill(44, 0, 47, 33);
    p.on("gate", 45, 40, { w: 2, h: 6, channel: 4 });
    p.fly(18, 13);
    p.on("console", 62, 40);
  }),

  // ----- Vigilancia -----
  vigilanciaSala: sketch(90, 22, (p) => {
    p.slab(0, 9, 14);
    p.fill(8, 0, 80, 1);
    p.slab(15, 27, 14);
    p.on("guard", 21, 14, { amp: 5, period: 2.4 });
    sweep(p, 21, 2, 5, 3.6);
    mail(p, 1, 32, 10, 38, 17, "up");
    p.slab(43, 55, 13);
    p.on("guard", 49, 13, { amp: 5, period: 2.2 });
    p.at("drone", 49, 7, { axis: "x", amp: 6, period: 2.6 });
    beam(p, 60, 2, 0.9, 1.1);
    p.slab(65, 68, 11);
    p.on("crawler", 66, 11, { period: 2.6 });
    p.slab(78, 89, 10);
    p.on("lens", 5, 14);
    p.on("screens", 85, 10);
    p.fly(38, 6);
  }),
  vigilanciaPisos: sketch(64, 42, (p) => {
    p.slab(0, 63, 38);
    p.fill(0, 0, 3, 32);
    p.fill(54, 10, 63, 11);
    p.fill(60, 12, 63, 37);
    p.on("guard", 22, 38, { amp: 8, period: 3 });
    p.slab(38, 50, 32);
    p.on("guard", 44, 32, { amp: 5, period: 2.4 });
    mail(p, 2, 55, 28, 30, 28, "up");
    p.slab(14, 26, 24);
    p.at("laser", 4, 21, { dir: "right", on: 0.9, off: 1.4 });
    p.at("drone", 20, 18, { axis: "x", amp: 6, period: 2.6 });
    p.slab(33, 37, 18, 1);
    p.on("crawler", 35, 18, { period: 2.6 });
    p.slab(44, 48, 14, 1);
    p.on("lens", 58, 10);
    p.fly(8, 15);
  }),
  vigilanciaSalida: sketch(104, 24, (p) => {
    p.slab(0, 6, 15);
    p.fill(8, 0, 92, 1);
    leaf(p, 12, 14);
    ghost(p, 12, 9);
    beam(p, 21, 2, 0.9, 1.1);
    p.slab(26, 34, 13);
    p.on("guard", 30, 13, { amp: 4, period: 2 });
    mail(p, 3, 39, 9, 46, 18, "up");
    beam(p, 52, 2, 0.9, 1.1, 0.5);
    p.slab(57, 60, 12);
    p.at("drone", 64, 8, { axis: "y", amp: 4, period: 2.2 });
    p.slab(68, 78, 13);
    sweep(p, 73, 2, 5, 3.4);
    p.at("orb", 85, 9);
    p.slab(93, 103, 11);
    p.fly(46, 6);
  }),

  // ----- Doble fondo: para abajo, por adentro de las paredes -----
  fondoConducto: sketch(48, 54, (p) => {
    p.fill(0, 8, 9, 53);
    p.fill(16, 0, 47, 14);
    p.fill(38, 14, 47, 45);
    p.fill(10, 52, 47, 53);
    p.slab(10, 20, 20);
    p.on("guard", 15, 20, { amp: 4, period: 2.6 });
    p.slab(26, 34, 28);
    p.on("crawler", 30, 28, { period: 4 });
    p.at("laser", 24, 15, { on: 1, off: 1 });
    p.at("laser", 10, 32, { dir: "right", on: 1, off: 1, phase: 0.5 });
    p.slab(10, 21, 37);
    p.on("guard", 15, 37, { amp: 5, period: 2.4 });
    p.row(29, 32, 43, "C");
    p.row(10, 18, 51, "^");
    p.fly(35, 22);
    p.on("cable", 25, 52);
  }),
  fondoCables: sketch(54, 60, (p) => {
    p.fill(0, 8, 7, 59);
    p.fill(14, 0, 53, 10);
    p.fill(46, 10, 53, 51);
    p.fill(8, 58, 53, 59);
    // caída con obstáculos: hay que ir eligiendo el hueco
    p.fill(8, 17, 24, 18, "%");
    p.fill(33, 17, 45, 18, "%");
    p.slab(26, 32, 25, 1);
    p.fill(8, 31, 13, 32, "%");
    p.fill(22, 31, 45, 32, "%");
    p.slab(14, 20, 38, 1);
    p.on("crawler", 17, 38, { period: 3.2 });
    p.at("laser", 8, 44, { dir: "right", on: 1, off: 0.9 });
    p.at("debris", 17, 26, { period: 2.2 });
    p.slab(32, 38, 50, 1);
    p.row(8, 24, 57, "^");
    p.fly(42, 28);
    p.on("cable", 40, 58);
  }),
  fondoTubos: sketch(74, 46, (p) => {
    p.fill(0, 8, 9, 45);
    p.fill(18, 0, 29, 34);
    p.fill(10, 44, 41, 45);
    p.at("drone", 13, 17, { axis: "x", amp: 2, period: 2 });
    p.slab(12, 15, 24, 1);
    p.on("crawler", 13, 24, { period: 2.4 });
    p.slab(10, 13, 32, 1);
    p.row(14, 24, 43, "^");
    p.on("guard", 33, 44, { amp: 5, period: 2.4 });
    // un tubo de correo por adentro de la pared, para volver a la calle
    mail(p, 1, 39, 39, 46, 30, "up");
    p.at("orb", 46, 22);
    p.slab(54, 58, 20);
    p.on("guard", 56, 20, { amp: 2, period: 1.8 });
    p.at("laser", 62, 0, { on: 0.9, off: 1.2 });
    p.slab(66, 73, 17);
    p.fly(33, 30);
  }),
};
