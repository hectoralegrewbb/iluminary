import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * Capítulo 6, Ciudad aérea: plataformas sobre el vacío. Arriba (llegar y mirar), Cintas (el piso empuja),
 * Luz dura (láseres), Los que miran (vigías y guardias) y Llaves (interruptores y compuertas).
 * Las cápsulas acompañan el recorrido: al principio están apagadas y casi no se distingue qué guardan.
 */
export const ROOMS7: Record<string, Chunk> = {
  // ----- Arriba -----
  ciudadMuelle: sketch(50, 13, (p) => {
    p.slab(0, 9, 10);
    p.on("tube", 5, 10, { mode: "dark", h: 7 });
    p.slab(13, 21, 10);
    p.on("tube", 17, 10, { mode: "dark", h: 8, tint: "rose" });
    p.slab(25, 35, 8);
    p.on("tube", 30, 8, { mode: "wake", inside: "none", tint: "spark", h: 7, w: 4 });
    p.fly(23, 4);
    p.slab(39, 49, 8);
    p.on("console", 42, 8);
  }),
  ciudadFila: sketch(54, 18, (p) => {
    p.slab(0, 36, 14);
    p.slab(41, 53, 14);
    (["life", "spark", "gold", "rose", "ember"] as const).forEach((tint, i) => p.on("tube", 6 + i * 7, 14, { mode: "wake", inside: i % 2 ? "shadow" : "none", tint, h: [6, 8, 7, 9, 6][i] }));
    p.on("tube", 47, 14, { mode: "dark", h: 8, w: 4 });
    p.row(9, 15, 10, "=");
    p.row(19, 26, 6, "=");
    p.fly(23, 3);
  }),
  ciudadAscensor: sketch(48, 20, (p) => {
    p.slab(0, 7, 16);
    p.at("mover", 11, 13, { w: 4, axis: "y", amp: 3, period: 4 });
    p.slab(19, 26, 9);
    p.on("tube", 23, 9, { mode: "wake", inside: "shadow", tint: "gold", h: 6 });
    p.at("mover", 31, 8, { w: 4, axis: "x", amp: 2.5, period: 4 });
    p.fly(32, 4);
    p.slab(40, 47, 7);
    p.at("holo", 44, 3, { tint: "rose" });
  }),
  ciudadMirador: sketch(48, 14, (p) => {
    p.slab(0, 5, 11);
    p.row(9, 12, 9, "=");
    p.slab(16, 31, 10);
    p.at("reactor", 23, 9, { tint: "gold" });
    p.row(35, 38, 8, "=");
    p.slab(42, 47, 9);
    p.fly(36, 4);
  }),

  // ----- Cintas -----
  cintaIda: sketch(56, 15, (p) => {
    p.slab(0, 6, 11);
    p.row(7, 18, 11, ")");
    p.slab(29, 34, 11);
    p.row(35, 46, 11, "(");
    p.slab(47, 55, 11);
    p.on("arm", 12, 11);
    p.on("arm", 41, 11, { flip: true });
    p.on("tube", 31, 11, { mode: "wake", inside: "none", tint: "ember", h: 7 });
    p.on("tube", 52, 11, { mode: "wake", inside: "shadow", tint: "spark", h: 6 });
    p.fly(24, 6);
  }),
  cintaContra: sketch(54, 17, (p) => {
    p.slab(0, 5, 14);
    p.row(9, 15, 13, "(");
    p.row(20, 26, 12, "(");
    p.row(31, 37, 11, "(");
    p.slab(43, 53, 10);
    p.on("tube", 48, 10, { mode: "wake", inside: "shadow", tint: "life", h: 6 });
    p.fly(23, 7);
  }),
  cintaZigzag: sketch(46, 24, (p) => {
    p.slab(0, 7, 20);
    p.row(12, 20, 17, ")");
    p.row(25, 33, 13, "(");
    p.row(12, 20, 9, ")");
    p.slab(25, 29, 6);
    p.slab(35, 45, 6);
    p.on("rack", 40, 6);
    p.on("tube", 38, 6, { mode: "wake", inside: "shadow", tint: "rose", h: 5 });
    p.on("tube", 43, 6, { mode: "dark", h: 5 });
    p.fly(9, 6);
  }),
  cintaMarana: sketch(62, 15, (p) => {
    p.slab(0, 5, 12);
    p.row(6, 42, 12, ")");
    p.fill(14, 10, 15, 11, "%");
    p.fill(24, 9, 25, 11, "%");
    p.fill(34, 10, 36, 11, "%");
    p.row(47, 50, 10, "=");
    p.slab(55, 61, 10);
    p.on("arm", 19, 12);
    p.on("arm", 30, 12, { flip: true });
    p.fly(25, 5);
  }),

  // ----- Luz dura -----
  laserUno: sketch(48, 14, (p) => {
    p.slab(0, 47, 11);
    for (const [x, phase] of [[14, 0], [26, 0.5], [34, 0]] as const) {
      p.fill(x - 1, 1, x + 1, 2);
      p.at("laser", x, 3, { on: 1.1, off: 2, phase });
    }
    p.on("tube", 7, 11, { mode: "wake", inside: "shadow", tint: "rose", h: 6 });
    p.on("tube", 20, 11, { mode: "wake", inside: "shadow", tint: "spark", h: 6 });
    p.on("tube", 41, 11, { mode: "wake", inside: "curled", tint: "life", h: 6 });
    p.fly(30, 5);
  }),
  laserSaltos: sketch(54, 17, (p) => {
    p.slab(0, 6, 14);
    p.slab(13, 18, 13);
    p.slab(25, 30, 11);
    p.slab(37, 42, 9);
    p.slab(49, 53, 9);
    [[10, 0], [22, 0.35], [34, 0.7], [46, 0]].forEach(([x, phase]) => {
      p.fill(x, 0, x, 1);
      p.at("laser", x, 2, { on: 0.9, off: 1.7, phase });
    });
    p.fly(34, 4);
  }),
  laserBajo: sketch(58, 14, (p) => {
    p.slab(0, 57, 11);
    for (const x of [8, 20, 34, 48]) p.fill(x, 10, x + 1, 10);
    p.at("laser", 10, 10, { dir: "right", off: 0 });
    p.at("laser", 22, 10, { dir: "right", off: 0 });
    p.at("laser", 36, 10, { dir: "right", off: 0 });
    p.on("tube", 5, 11, { mode: "wake", inside: "shadow", tint: "gold", h: 7 });
    p.on("tube", 53, 11, { mode: "wake", inside: "curled", tint: "ember", h: 7 });
    p.row(27, 28, 8, "=");
    p.row(41, 42, 8, "=");
    p.fill(41, 0, 42, 1);
    p.at("laser", 41, 2, { on: 0.9, off: 2, dir: "down" });
    p.fly(28, 4);
  }),
  laserViaje: sketch(50, 16, (p) => {
    p.slab(0, 5, 12);
    p.at("mover", 20, 12, { w: 5, axis: "x", amp: 11, period: 7 });
    p.on("tube", 45, 11, { mode: "wake", inside: "shadow", tint: "spark", h: 6 });
    for (const [x, phase] of [[14, 0.2], [24, 0.6], [34, 0]] as const) {
      p.fill(x, 0, x, 1);
      p.at("laser", x, 2, { on: 0.8, off: 1.7, phase });
    }
    p.slab(41, 49, 11);
    p.fly(24, 6);
  }),

  // ----- Los que miran -----
  vigiaHueco: sketch(56, 17, (p) => {
    p.slab(0, 6, 13);
    p.at("drone", 10, 9, { axis: "y", amp: 4, period: 3 });
    p.slab(14, 21, 13);
    p.at("drone", 26, 8, { axis: "y", amp: 4, period: 2.6, phase: 0.4 });
    p.slab(30, 37, 11);
    p.at("drone", 42, 7, { axis: "x", amp: 3.5, period: 2.8 });
    p.slab(47, 55, 11);
    p.on("tube", 51, 11, { mode: "wake", inside: "curled", tint: "gold", h: 6 });
    p.fly(26, 3);
  }),
  guardiaPasillo: sketch(56, 14, (p) => {
    p.slab(0, 55, 11);
    p.on("guard", 14, 11, { amp: 7, period: 6 });
    p.fill(23, 10, 25, 10);
    p.on("guard", 34, 11, { amp: 8, period: 5, phase: 0.3 });
    p.fill(44, 9, 46, 10);
    p.row(12, 16, 7, "=");
    p.row(31, 36, 7, "=");
    for (const [x, tint, inside] of [[8, "rose", "curled"], [28, "spark", "shadow"], [40, "life", "curled"]] as const) p.on("tube", x, 11, { mode: "wake", tint, inside, h: 6 });
    p.fly(34, 3);
  }),
  guardiaEscalera: sketch(54, 20, (p) => {
    p.slab(0, 5, 16);
    p.slab(10, 20, 15);
    p.on("guard", 15, 15, { amp: 5, period: 4 });
    p.slab(25, 34, 12);
    p.on("guard", 30, 12, { amp: 5, period: 3.6, phase: 0.5 });
    p.slab(39, 42, 9);
    p.slab(47, 53, 7);
    p.at("drone", 40, 5, { axis: "x", amp: 4, period: 3 });
    p.fly(30, 6);
  }),
  vigiaSubida: sketch(42, 26, (p) => {
    p.slab(0, 6, 22);
    p.slab(11, 16, 19);
    p.at("drone", 14, 14, { axis: "x", amp: 6, period: 3.4 });
    p.slab(21, 25, 15);
    p.slab(11, 15, 11);
    p.at("drone", 18, 8, { axis: "x", amp: 6, period: 3, phase: 0.5 });
    p.slab(21, 25, 7);
    p.slab(31, 41, 6);
    p.at("holo", 36, 3, { tint: "ember" });
    p.on("tube", 39, 6, { mode: "wake", inside: "curled", tint: "rose", h: 5 });
    p.fly(5, 10);
  }),

  // ----- Llaves -----
  llaveArriba: sketch(48, 20, (p) => {
    p.ground(0, 47, 17);
    p.row(8, 12, 13, "=");
    p.row(16, 20, 9, "=");
    p.slab(6, 11, 5, 1);
    p.on("switch", 7, 5);
    p.fill(33, 0, 36, 10);
    p.on("gate", 34, 17, { w: 2, h: 6 });
    p.on("tube", 25, 17, { mode: "wake", inside: "curled", tint: "ember", h: 7 });
    p.on("tube", 42, 17, { mode: "wake", inside: "hand", tint: "spark", h: 7 });
    p.fly(23, 4);
  }),
  llaveDoble: sketch(60, 26, (p) => {
    p.ground(0, 9, 14);
    p.ground(10, 27, 22);
    p.ground(28, 59, 14);
    p.on("switch", 25, 22, { channel: 3 });
    p.on("guard", 18, 22, { amp: 6, period: 4.4 });
    p.fill(17, 17, 20, 18);
    p.row(11, 13, 18, "=");
    p.row(33, 37, 10, "=");
    p.slab(40, 44, 6, 1);
    p.on("switch", 43, 6, { channel: 3 });
    p.at("drone", 39, 9, { axis: "x", amp: 4, period: 3 });
    p.on("tube", 5, 14, { mode: "wake", inside: "curled", tint: "life", h: 7 });
    p.on("tube", 56, 14, { mode: "wake", inside: "shadow", tint: "gold", h: 7 });
    p.fill(50, 0, 53, 8);
    p.on("gate", 51, 14, { w: 2, h: 5, channel: 3 });
    p.fly(18, 20);
  }),
  llaveCinta: sketch(58, 18, (p) => {
    p.slab(0, 7, 14);
    p.row(8, 26, 14, "(");
    p.fill(17, 0, 17, 1);
    p.at("laser", 17, 2, { on: 1, off: 1.8 });
    p.slab(27, 31, 14);
    p.on("switch", 29, 14, { channel: 2 });
    p.slab(38, 57, 12);
    p.fill(47, 0, 50, 6);
    p.on("gate", 48, 12, { w: 2, h: 5, channel: 2 });
    p.on("tube", 43, 12, { mode: "wake", inside: "hand", tint: "rose", h: 6 });
    p.fly(17, 9);
  }),
};
