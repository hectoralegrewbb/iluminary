import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * Capítulo 8, Bosque adentro: tierra, raíces y luz propia. Rocío (hongos que rebotan y ramas finas),
 * No despertar (máquinas dormidas que la luz despierta), Bulbos (raíces que se abren) y Fogones, donde
 * alguien vivió y dejó las defensas andando.
 */
export const ROOMS9: Record<string, Chunk> = {
  // ----- Rocío -----
  rocioClaro: sketch(72, 20, (p) => {
    p.ground(0, 9, 14);
    p.pit(10, 61, 18);
    p.ground(20, 23, 13);
    p.on("spring", 34, 15);
    p.ground(33, 35, 15);
    p.fill(28, 2, 29, 6, "%");
    p.row(44, 46, 8, "=");
    p.fill(51, 8, 52, 12, "%");
    p.ground(62, 71, 10);
    p.on("glowtree", 5, 14, { h: 12, tint: "spark" });
    p.on("glowtree", 22, 13, { h: 9, tint: "life", flip: true });
    p.on("glowtree", 66, 10, { h: 11, tint: "rose" });
    p.at("spores", 0, 4, { w: 60, h: 11 });
    p.at("jelly", 39, 6);
    p.fly(51, 4);
  }),
  rocioHongos: sketch(70, 30, (p) => {
    p.ground(0, 6, 26);
    p.pit(7, 59, 28);
    p.on("spring", 14, 25);
    p.ground(13, 15, 25);
    p.row(23, 25, 17, "=");
    p.fill(18, 9, 19, 14, "%");
    p.on("spring", 34, 23);
    p.ground(33, 35, 23);
    p.fill(29, 5, 30, 12, "%");
    p.row(42, 44, 13, "=");
    p.at("orb", 52, 11);
    p.ground(60, 69, 11);
    p.on("glowtree", 28, 27, { h: 16, tint: "gold" });
    p.on("bell", 3, 26);
    p.at("jelly", 48, 7);
    p.fly(35, 10);
  }),
  rocioRamas: sketch(74, 22, (p) => {
    p.ground(0, 4, 16);
    p.pit(5, 65, 20);
    p.row(14, 16, 13, "=");
    p.fill(20, 4, 21, 9, "%");
    p.row(27, 29, 11, "=");
    p.on("crawler", 40, 13, { period: 3 });
    p.slab(39, 41, 13);
    p.fill(46, 3, 47, 8, "%");
    p.row(52, 54, 10, "=");
    p.ground(66, 73, 9);
    p.on("glowtree", 34, 19, { h: 15, tint: "spark" });
    p.on("glowtree", 60, 19, { h: 14, tint: "rose" });
    p.at("jelly", 24, 13);
    p.fly(46, 11);
  }),
  rocioCueva: sketch(70, 42, (p) => {
    p.ground(0, 7, 14);
    p.ground(8, 69, 38);
    p.fill(17, 0, 66, 26);
    p.fill(16, 0, 16, 22, "%");
    p.fill(15, 30, 16, 32, "%");
    p.row(8, 11, 37, "^");
    p.fill(24, 36, 25, 37);
    p.row(26, 33, 37, "^");
    p.fill(29, 27, 30, 29, "%");
    p.fill(34, 35, 36, 37);
    p.row(37, 46, 37, "^");
    p.fill(41, 27, 42, 30, "%");
    p.fill(47, 36, 48, 37);
    p.on("sentinel", 55, 38, { amp: 6 });
    p.on("mural", 63, 38, { variant: 0 });
    p.on("lure", 20, 38);
    p.fly(41, 28);
  }),

  // ----- No despertar -----
  dormidoUno: sketch(66, 17, (p) => {
    p.ground(0, 65, 14);
    p.on("sentinel", 14, 14, { amp: 9 });
    p.row(22, 26, 13, "^");
    p.on("sentinel", 34, 14, { amp: 7 });
    p.fill(42, 11, 43, 13);
    p.row(44, 48, 13, "^");
    p.on("sentinel", 55, 14, { amp: 6 });
    p.row(30, 32, 8, "=");
    p.on("glowtree", 9, 14, { h: 10, tint: "life" });
    p.fly(31, 4);
  }),
  dormidoPozo: sketch(76, 20, (p) => {
    p.ground(0, 6, 15);
    p.pit(7, 67, 18);
    p.ground(19, 24, 14);
    p.on("sentinel", 22, 14, { amp: 3 });
    p.fill(29, 3, 30, 8, "%");
    p.ground(37, 42, 13);
    p.on("sentinel", 40, 13, { amp: 3 });
    p.at("orb", 50, 10);
    p.fill(54, 11, 55, 15, "%");
    p.ground(60, 63, 12);
    p.on("sentinel", 62, 12, { amp: 2 });
    p.ground(68, 75, 9);
    p.on("bell", 72, 9);
    p.at("jelly", 47, 6);
    p.fly(54, 7);
  }),
  dormidoRamas: sketch(74, 22, (p) => {
    p.ground(0, 73, 19);
    p.on("sentinel", 13, 19, { amp: 8 });
    p.on("sentinel", 24, 19, { amp: 8 });
    p.on("sentinel", 36, 19, { amp: 8 });
    p.fill(18, 15, 19, 18);
    p.fill(30, 14, 31, 18);
    p.row(8, 10, 13, "=");
    p.row(22, 24, 9, "=");
    p.fill(27, 4, 28, 7, "%");
    p.row(38, 40, 12, "=");
    p.fill(47, 9, 48, 18);
    p.row(49, 56, 18, "^");
    p.fill(53, 6, 54, 11, "%");
    p.on("sentinel", 63, 19, { amp: 6 });
    p.on("glowtree", 43, 19, { h: 14, tint: "ember" });
    p.fly(33, 6);
  }),
  dormidoNido: sketch(72, 30, (p) => {
    p.ground(0, 5, 26);
    p.pit(6, 59, 28);
    p.slab(14, 19, 23);
    p.on("sentinel", 17, 23, { amp: 3 });
    p.slab(29, 33, 18);
    p.on("sentinel", 31, 18, { amp: 2 });
    p.fill(24, 11, 25, 16, "%");
    p.row(20, 22, 11, "=");
    p.slab(38, 42, 11);
    p.on("sentinel", 40, 11, { amp: 2 });
    p.fill(47, 3, 48, 8, "%");
    p.at("orb", 52, 11);
    p.ground(60, 71, 9);
    p.on("glowtree", 66, 9, { h: 9, tint: "rose" });
    p.fly(31, 8);
  }),

  // ----- Bulbos -----
  bulboUno: sketch(66, 28, (p) => {
    p.ground(0, 65, 24);
    p.row(12, 16, 23, "^");
    p.on("sentinel", 24, 24, { amp: 6 });
    p.row(8, 10, 19, "=");
    p.slab(17, 34, 13);
    p.fill(17, 6, 34, 7);
    p.fill(17, 8, 17, 12, "H");
    p.on("sentinel", 24, 13, { amp: 5 });
    p.fill(30, 8, 30, 12, "H");
    p.on("switch", 33, 13);
    p.fill(34, 8, 34, 12);
    p.row(37, 41, 23, "^");
    p.fill(48, 0, 51, 17);
    p.on("gate", 49, 24, { w: 2, h: 6 });
    p.on("glowtree", 60, 24, { h: 12, tint: "gold" });
    p.on("lure", 44, 24);
    p.fly(26, 9);
  }),
  bulboDos: sketch(78, 36, (p) => {
    p.ground(0, 11, 20);
    p.ground(12, 36, 32);
    p.row(14, 18, 31, "^");
    p.on("sentinel", 24, 32, { amp: 5 });
    p.fill(29, 24, 30, 31, "H");
    p.on("switch", 34, 32, { channel: 2 });
    p.fill(22, 20, 36, 23);
    p.row(12, 14, 26, "=");
    p.ground(37, 77, 20);
    p.on("spring", 41, 20);
    p.row(48, 51, 11, "L");
    p.fill(45, 3, 46, 7, "%");
    p.slab(57, 60, 7, 1);
    p.on("switch", 59, 7, { channel: 2 });
    p.row(46, 54, 19, "^");
    p.fill(66, 0, 69, 13);
    p.on("gate", 67, 20, { w: 2, h: 6, channel: 2 });
    p.on("glowtree", 6, 20, { h: 13, tint: "spark" });
    p.fly(21, 27);
  }),
  bulboPozo: sketch(66, 40, (p) => {
    p.ground(0, 35, 36);
    p.row(10, 15, 35, "^");
    p.fill(26, 0, 27, 30);
    p.row(14, 16, 30, "=");
    p.on("sentinel", 20, 36, { amp: 4 });
    p.slab(4, 7, 24, 1);
    p.on("crawler", 5, 24, { period: 3 });
    p.row(15, 18, 17, "L");
    p.fill(11, 13, 12, 18, "%");
    p.slab(4, 9, 10, 1);
    p.on("switch", 5, 10, { channel: 3 });
    p.at("gate", 28, 15, { w: 8, h: 1, channel: 3 });
    p.fill(28, 25, 28, 28, "%");
    p.fill(35, 19, 35, 22, "%");
    p.ground(36, 65, 8);
    p.on("mushroom", 6, 36);
    p.on("glowtree", 55, 8, { h: 8, tint: "life" });
    p.fly(31, 5);
  }),

  // ----- Fogones -----
  fogonLlegada: sketch(78, 20, (p) => {
    p.ground(0, 8, 15);
    p.pit(9, 21, 18);
    p.fill(15, 3, 16, 9, "%");
    p.ground(22, 45, 14);
    p.fill(28, 0, 29, 8);
    p.fill(28, 9, 29, 13, "H");
    p.on("tent", 34, 14);
    p.on("campfire", 38, 14, { blink: true });
    p.on("backpack", 41, 14);
    p.on("radio", 44, 14);
    p.pit(46, 69, 18);
    p.row(53, 55, 11, "=");
    p.fill(49, 2, 50, 8, "%");
    p.at("debris", 59, 0, { amp: 18, period: 1.9 });
    p.row(62, 64, 9, "C");
    p.ground(70, 77, 10);
    p.on("glowtree", 4, 15, { h: 11, tint: "ember" });
    p.on("glowtree", 74, 10, { h: 9, tint: "gold", flip: true });
    p.fly(59, 5);
  }),
  fogonPozo: sketch(70, 40, (p) => {
    p.ground(0, 6, 36);
    p.pit(7, 55, 38);
    p.fill(13, 20, 16, 36, "~");
    p.fill(13, 25, 14, 26, "%");
    p.row(23, 25, 19, "=");
    p.on("crawler", 34, 24, { period: 3 });
    p.slab(33, 35, 24);
    p.fill(29, 10, 30, 17, "%");
    p.fill(42, 12, 45, 34, "~");
    p.fill(44, 20, 45, 21, "%");
    p.row(50, 52, 13, "C");
    p.ground(56, 69, 8);
    p.on("glowtree", 63, 8, { h: 8, tint: "spark" });
    p.on("lure", 3, 36);
    p.fly(43, 8);
  }),
  // las defensas del campamento: prensas de troncos y dormidos en la puerta
  fogonRefugio: sketch(92, 24, (p) => {
    p.ground(0, 91, 20);
    p.fill(6, 0, 7, 14);
    p.fill(6, 15, 7, 19, "H");
    p.on("mural", 14, 20, { variant: 0 });
    p.on("tent", 21, 20, { flip: true });
    p.on("campfire", 26, 20);
    p.on("mural", 32, 20, { variant: 1 });
    p.fill(37, 0, 38, 13);
    p.fill(37, 14, 38, 19, "H");
    p.row(42, 46, 19, "^");
    p.at("press", 48, 6, { w: 4, amp: 14, period: 2 });
    p.row(53, 58, 19, "^");
    p.at("debris", 45, 0, { amp: 19, period: 1.8 });
    p.fill(55, 5, 56, 11, "%");
    p.fill(59, 18, 60, 19);
    p.on("sentinel", 66, 20, { amp: 5 });
    p.at("press", 70, 6, { w: 4, amp: 14, period: 2, phase: 0.5 });
    p.row(75, 79, 19, "^");
    p.fill(76, 6, 77, 12, "%");
    p.fill(80, 17, 81, 19);
    p.row(25, 30, 14, "=");
    p.on("backpack", 86, 20);
    p.fly(56, 14);
  }),
};
