import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * Capítulo 6, Ciudad aérea. Arranca donde quedó la dificultad de la superficie: apoyos cortos sobre el
 * vacío y algo que se mueve en cada uno. Arriba (trepadores), Cintas (el piso empuja, las prensas
 * aplastan), Luz dura (láseres), Los que miran (vigías y guardias) y Llaves (la central de seguridad).
 */
export const ROOMS7: Record<string, Chunk> = {
  // ----- Arriba -----
  ciudadMuelle: sketch(70, 17, (p) => {
    p.slab(0, 9, 13);
    p.on("tube", 5, 13, { mode: "dark", h: 7 });
    p.slab(19, 23, 12);
    p.on("crawler", 21, 12, { period: 4.6 });
    p.slab(34, 37, 10);
    p.fill(29, 0, 30, 4, "%");
    p.slab(47, 51, 12);
    p.on("crawler", 49, 12, { period: 4, flip: true });
    p.slab(61, 69, 10);
    p.on("tube", 65, 10, { mode: "wake", inside: "none", tint: "spark", h: 7, w: 4 });
    p.fly(42, 5);
  }),
  ciudadFila: sketch(70, 18, (p) => {
    p.slab(0, 18, 14);
    p.on("tube", 5, 14, { mode: "wake", inside: "none", tint: "life", h: 6 });
    p.on("tube", 15, 14, { mode: "wake", inside: "shadow", tint: "gold", h: 8 });
    p.at("press", 9, 4, { w: 4, amp: 12, period: 2.6 });
    p.slab(28, 31, 12);
    p.at("press", 28, 2, { w: 4, amp: 12, period: 2.8, phase: 0.4 });
    p.at("drone", 37, 8, { axis: "y", amp: 4, period: 2.4 });
    p.slab(42, 45, 10);
    p.on("crawler", 43, 10, { period: 4 });
    p.slab(55, 69, 12);
    p.at("press", 58, 2, { w: 4, amp: 12, period: 2.4 });
    p.on("tube", 66, 12, { mode: "wake", inside: "shadow", tint: "ember", h: 7 });
    p.fly(37, 3);
  }),
  ciudadAscensor: sketch(64, 25, (p) => {
    p.slab(0, 5, 21);
    p.at("mover", 11, 17, { w: 3, axis: "y", amp: 4, period: 3.2 });
    p.slab(20, 23, 13);
    p.on("crawler", 21, 13, { period: 3.8 });
    p.at("mover", 30, 12, { w: 3, axis: "x", amp: 3, period: 3 });
    p.fill(37, 0, 38, 7, "%");
    p.slab(43, 45, 11);
    p.at("mover", 50, 9, { w: 3, axis: "y", amp: 4, period: 2.8 });
    p.at("drone", 54, 6, { axis: "x", amp: 3, period: 2.6 });
    p.slab(58, 63, 6);
    p.fly(37, 10);
  }),
  ciudadMirador: sketch(74, 17, (p) => {
    p.slab(0, 4, 13);
    p.row(13, 15, 11, "=");
    p.at("drone", 20, 7, { axis: "y", amp: 4, period: 2.4 });
    p.row(25, 27, 9, "=");
    p.at("drone", 32, 9, { axis: "y", amp: 4, period: 2.4, phase: 0.5 });
    p.slab(37, 40, 11);
    p.on("crawler", 38, 11, { period: 3.6 });
    p.row(50, 52, 9, "=");
    p.at("drone", 57, 5, { axis: "x", amp: 4, period: 2.6 });
    p.slab(65, 73, 9);
    p.at("holo", 69, 5, { tint: "spark" });
    p.fly(45, 4);
  }),

  // ----- Cintas -----
  cintaIda: sketch(72, 17, (p) => {
    p.slab(0, 4, 13);
    p.row(5, 14, 13, ")");
    p.at("press", 9, 3, { w: 4, amp: 12, period: 2.4 });
    p.row(27, 32, 13, "(");
    p.fill(20, 0, 21, 6, "%");
    p.at("press", 28, 2, { w: 4, amp: 12, period: 2.4, phase: 0.5 });
    p.row(43, 48, 11, "(");
    p.at("drone", 38, 7, { axis: "y", amp: 4, period: 2.4 });
    p.slab(59, 71, 11);
    p.on("tube", 66, 11, { mode: "wake", inside: "shadow", tint: "spark", h: 6 });
    p.fly(45, 5);
  }),
  cintaContra: sketch(72, 19, (p) => {
    p.slab(0, 4, 15);
    p.row(12, 16, 14, "(");
    p.fill(20, 1, 21, 8, "%");
    p.row(26, 30, 12, "(");
    p.on("crawler", 28, 12, { period: 3.4 });
    p.fill(35, 0, 36, 5, "%");
    p.row(40, 44, 10, "(");
    p.at("drone", 49, 7, { axis: "y", amp: 4, period: 2.2 });
    p.row(53, 56, 11, "(");
    p.slab(65, 71, 9);
    p.fly(35, 8);
  }),
  cintaZigzag: sketch(56, 34, (p) => {
    p.slab(0, 4, 30);
    p.row(12, 16, 27, ")");
    p.at("drone", 21, 22, { axis: "x", amp: 7, period: 2.6 });
    p.row(28, 32, 21, "(");
    p.fill(33, 17, 34, 22, "%");
    p.fill(20, 16, 23, 17, "%");
    p.row(12, 16, 15, ")");
    p.fill(9, 11, 10, 16, "%");
    p.at("drone", 21, 10, { axis: "y", amp: 4, period: 2.2, phase: 0.5 });
    p.row(28, 32, 10, "(");
    p.at("press", 28, 0, { w: 4, amp: 12, period: 2.4 });
    p.fill(37, 6, 38, 11, "%");
    p.slab(45, 55, 7);
    p.on("tube", 51, 7, { mode: "wake", inside: "shadow", tint: "life", h: 5 });
    p.fly(38, 3);
  }),
  cintaMarana: sketch(84, 16, (p) => {
    p.slab(0, 4, 13);
    p.row(5, 52, 13, ")");
    p.fill(12, 11, 13, 12, "%");
    p.at("press", 17, 3, { w: 4, amp: 12, period: 2 });
    p.fill(24, 0, 25, 6, "%");
    p.fill(26, 11, 27, 12, "%");
    p.at("press", 32, 3, { w: 4, amp: 12, period: 2, phase: 0.45 });
    p.fill(39, 0, 40, 6, "%");
    p.fill(41, 11, 43, 12, "%");
    p.at("laser", 49, 2, { on: 0.8, off: 1.2 });
    p.fill(49, 0, 49, 1);
    p.row(62, 64, 11, "=");
    p.at("drone", 69, 7, { axis: "y", amp: 4, period: 2 });
    p.slab(76, 83, 10);
    p.fly(33, 5);
  }),

  // ----- Luz dura -----
  laserUno: sketch(70, 15, (p) => {
    p.slab(0, 69, 12);
    [13, 20, 27].forEach((x, i) => {
      p.fill(x - 1, 0, x + 1, 2);
      p.at("laser", x, 3, { on: 1, off: 1.2, phase: i * 0.4 });
      p.row(x - 2, x + 2, 11, "^");
    });
    p.row(32, 35, 11, "^");
    p.on("guard", 41, 12, { amp: 5, period: 3 });
    p.row(46, 50, 11, "^");
    p.fill(48, 0, 48, 2);
    p.at("laser", 48, 3, { on: 0.9, off: 1.2 });
    p.fill(51, 10, 52, 11);
    p.on("crawler", 54, 12, { period: 13 });
    p.on("tube", 6, 12, { mode: "wake", inside: "shadow", tint: "gold", h: 7 });
    p.on("tube", 62, 12, { mode: "wake", inside: "curled", tint: "life", h: 7 });
    p.fly(34, 5);
  }),
  laserSaltos: sketch(68, 18, (p) => {
    p.slab(0, 5, 15);
    p.slab(15, 17, 13);
    p.slab(28, 30, 11);
    p.slab(41, 43, 10);
    p.on("crawler", 42, 10, { period: 3.4 });
    p.slab(56, 67, 10);
    [[10, 0], [23, 0.5], [36, 0], [50, 0.5]].forEach(([x, phase]) => {
      p.fill(x, 0, x, 1);
      p.at("laser", x, 2, { on: 0.9, off: 1.2, phase });
    });
    p.fly(36, 5);
  }),
  laserBajo: sketch(74, 15, (p) => {
    p.slab(0, 73, 12);
    for (const x of [8, 22, 38, 54]) p.fill(x, 11, x + 1, 11);
    for (const x of [10, 24, 40]) p.at("laser", x, 11, { dir: "right", off: 0 });
    [[16, 0], [31, 0.5], [47, 0]].forEach(([x, phase]) => {
      p.fill(x, 0, x, 1);
      p.at("laser", x, 2, { on: 0.8, off: 1.3, phase });
    });
    p.row(30, 32, 7, "=");
    p.at("press", 60, 2, { w: 4, amp: 12, period: 2.4 });
    p.on("tube", 68, 12, { mode: "wake", inside: "curled", tint: "ember", h: 7 });
    p.fly(31, 4);
  }),
  laserPozo: sketch(42, 38, (p) => {
    p.ground(0, 9, 34);
    p.fill(12, 0, 13, 28);
    p.ground(23, 41, 7);
    p.ground(10, 22, 36);
    p.row(10, 22, 35, "^");
    p.fill(14, 24, 14, 26, "%");
    p.fill(22, 18, 22, 20, "%");
    p.fill(14, 11, 14, 13, "%");
    p.at("laser", 14, 22, { dir: "right", on: 1, off: 1.4 });
    p.at("laser", 14, 15, { dir: "right", on: 1, off: 1.4, phase: 0.5 });
    p.at("laser", 14, 8, { dir: "right", on: 1, off: 1.4 });
    p.row(17, 19, 31, "=");
    p.on("tube", 34, 7, { mode: "wake", inside: "shadow", tint: "spark", h: 6 });
    p.fly(18, 18);
  }),

  // ----- Los que miran -----
  vigiaHueco: sketch(72, 18, (p) => {
    p.slab(0, 5, 14);
    p.at("drone", 10, 9, { axis: "y", amp: 5, period: 2.4 });
    p.slab(15, 18, 13);
    p.at("drone", 24, 8, { axis: "y", amp: 5, period: 2.2, phase: 0.4 });
    p.slab(30, 33, 11);
    p.on("crawler", 31, 11, { period: 3.6 });
    p.at("drone", 41, 6, { axis: "x", amp: 5, period: 2.4 });
    p.slab(49, 51, 12);
    p.at("drone", 57, 8, { axis: "y", amp: 5, period: 2 });
    p.slab(64, 71, 11);
    p.on("tube", 68, 11, { mode: "wake", inside: "curled", tint: "gold", h: 6 });
    p.fly(24, 2);
  }),
  guardiaPasillo: sketch(80, 17, (p) => {
    p.slab(0, 79, 14);
    p.fill(8, 0, 70, 4);
    p.row(9, 12, 13, "^");
    p.on("guard", 18, 14, { amp: 5, period: 2.8 });
    p.at("drone", 18, 9, { axis: "x", amp: 6, period: 2.4 });
    p.row(24, 29, 13, "^");
    p.fill(26, 5, 28, 7, "%");
    p.fill(30, 12, 31, 13);
    p.on("guard", 37, 14, { amp: 5, period: 2.6, phase: 0.3 });
    p.at("press", 36, 5, { w: 4, amp: 9, period: 2.1 });
    p.row(43, 49, 13, "^");
    p.at("drone", 46, 9, { axis: "y", amp: 3, period: 2 });
    p.fill(50, 12, 51, 13);
    p.row(52, 56, 13, "^");
    p.fill(53, 5, 55, 8, "%");
    p.on("guard", 62, 14, { amp: 5, period: 2.4 });
    for (const [x, tint, inside] of [[4, "life", "curled"], [74, "spark", "curled"]] as const) p.on("tube", x, 14, { mode: "wake", tint, inside, h: 7 });
    p.fly(37, 7);
  }),
  guardiaEscalera: sketch(66, 23, (p) => {
    p.slab(0, 4, 19);
    p.slab(14, 20, 18);
    p.on("guard", 17, 18, { amp: 4, period: 2.4 });
    p.fill(24, 15, 24, 19, "%");
    p.slab(30, 36, 14);
    p.on("guard", 33, 14, { amp: 4, period: 2.6, phase: 0.5 });
    p.at("drone", 25, 11, { axis: "y", amp: 4, period: 2.4 });
    p.slab(44, 46, 11);
    p.on("crawler", 45, 11, { period: 3.2 });
    p.at("drone", 51, 8, { axis: "y", amp: 4, period: 2.2 });
    p.slab(57, 65, 8);
    p.on("guard", 61, 8, { amp: 4, period: 3 });
    p.fly(36, 7);
  }),
  vigiaSubida: sketch(54, 34, (p) => {
    p.slab(0, 4, 30);
    p.slab(13, 15, 26);
    p.on("crawler", 14, 26, { period: 3.4 });
    p.at("drone", 20, 20, { axis: "x", amp: 6, period: 2.4 });
    p.slab(26, 28, 21);
    p.on("crawler", 27, 21, { period: 3.4, flip: true });
    p.fill(20, 13, 21, 16, "%");
    p.slab(13, 15, 16);
    p.at("drone", 20, 10, { axis: "y", amp: 3, period: 2.2 });
    p.slab(26, 28, 11);
    p.on("crawler", 27, 11, { period: 3.2 });
    p.fill(33, 7, 34, 12, "%");
    p.slab(43, 53, 7);
    p.on("tube", 48, 7, { mode: "wake", inside: "curled", tint: "spark", h: 6 });
    p.fly(34, 3);
  }),

  // ----- Llaves: la central de seguridad -----
  llaveArriba: sketch(62, 28, (p) => {
    p.ground(0, 61, 24);
    p.row(9, 15, 23, "^");
    p.on("guard", 22, 24, { amp: 6, period: 2.8 });
    p.row(29, 33, 23, "^");
    p.row(27, 29, 18, "=");
    p.at("drone", 23, 14, { axis: "y", amp: 4, period: 2.2 });
    p.slab(16, 18, 14, 1);
    p.on("crawler", 17, 14, { period: 3 });
    p.slab(5, 9, 8, 1);
    p.on("switch", 6, 8);
    p.at("press", 7, 0, { w: 3, amp: 8, period: 2.2 });
    p.fill(11, 9, 12, 13, "%");
    p.fill(44, 0, 47, 17);
    p.on("gate", 45, 24, { w: 2, h: 6 });
    p.on("tube", 38, 24, { mode: "wake", inside: "curled", tint: "ember", h: 7 });
    p.on("tube", 55, 24, { mode: "wake", inside: "hand", tint: "spark", h: 7 });
    p.fly(29, 11);
  }),
  llaveDoble: sketch(74, 32, (p) => {
    p.ground(0, 10, 16);
    p.ground(11, 34, 28);
    p.row(16, 19, 27, "^");
    p.on("guard", 26, 28, { amp: 5, period: 2.8 });
    p.on("switch", 32, 28, { channel: 3 });
    p.at("press", 27, 18, { w: 4, amp: 9, period: 2.2 });
    p.fill(22, 16, 34, 17);
    p.row(12, 14, 21, "=");
    p.ground(35, 73, 16);
    p.row(40, 42, 12, "=");
    p.at("drone", 47, 9, { axis: "y", amp: 4, period: 2.2 });
    p.slab(51, 54, 7, 1);
    p.on("switch", 53, 7, { channel: 3 });
    p.fill(48, 13, 49, 15, "%");
    p.fill(62, 0, 65, 9);
    p.on("gate", 63, 16, { w: 2, h: 6, channel: 3 });
    p.on("tube", 69, 16, { mode: "wake", inside: "hand", tint: "gold", h: 7 });
    p.fly(18, 23);
  }),
  llaveCinta: sketch(70, 20, (p) => {
    p.slab(0, 5, 16);
    p.row(6, 30, 16, "(");
    p.fill(14, 0, 14, 1);
    p.at("laser", 14, 2, { on: 0.9, off: 1.3 });
    p.fill(19, 14, 20, 15, "%");
    p.at("press", 24, 4, { w: 4, amp: 12, period: 2.3 });
    p.slab(31, 34, 16);
    p.on("switch", 33, 16, { channel: 2 });
    p.at("drone", 40, 11, { axis: "y", amp: 4, period: 2.2 });
    p.slab(46, 69, 14);
    p.fill(58, 0, 61, 7);
    p.on("gate", 59, 14, { w: 2, h: 6, channel: 2 });
    p.on("crawler", 48, 14, { period: 16 });
    p.fly(20, 9);
  }),
  // la bóveda: tres llaves alrededor de un ojo enorme, y el piso patrullado
  llaveBoveda: sketch(100, 34, (p) => {
    p.ground(0, 99, 30);
    p.on("guard", 26, 30, { amp: 12, period: 5 });
    p.on("guard", 58, 30, { amp: 12, period: 5, phase: 0.5 });
    p.at("reactor", 41, 17, { tint: "gold" });
    p.slab(38, 44, 18, 1);
    p.fill(38, 19, 44, 19, "%");
    // izquierda: subida entre prensas
    p.row(10, 12, 25, "=");
    p.slab(17, 20, 20, 1);
    p.at("press", 17, 10, { w: 4, amp: 9, period: 2.3 });
    p.slab(6, 10, 14, 1);
    p.on("switch", 7, 14, { channel: 4 });
    p.on("crawler", 9, 14, { period: 4 });
    // centro: por arriba del ojo
    p.at("orb", 30, 13);
    p.at("drone", 34, 10, { axis: "y", amp: 4, period: 2.2 });
    p.slab(39, 43, 8, 1);
    p.on("switch", 41, 8, { channel: 4 });
    p.at("drone", 48, 10, { axis: "y", amp: 4, period: 2.2, phase: 0.5 });
    // derecha: láseres y chapa
    p.at("mover", 58, 20, { w: 3, axis: "y", amp: 5, period: 3.2 });
    p.fill(65, 0, 65, 3);
    p.at("laser", 65, 4, { on: 0.9, off: 1.3 });
    p.slab(71, 74, 13, 1);
    p.on("switch", 73, 13, { channel: 4 });
    p.fill(84, 0, 87, 23);
    p.on("gate", 85, 30, { w: 2, h: 6, channel: 4 });
    p.on("tube", 93, 30, { mode: "wake", inside: "hand", tint: "ember", h: 9, w: 4 });
    p.fly(65, 24);
  }),
};
