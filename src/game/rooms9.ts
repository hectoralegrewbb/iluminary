import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * Capítulo 8, Bosque adentro: tierra, raíces y luz propia. Rocío (hongos que rebotan), No despertar
 * (máquinas dormidas que la luz despierta), Bulbos (raíces que se abren) y Fogones (alguien vivió acá).
 */
export const ROOMS9: Record<string, Chunk> = {
  // ----- Rocío -----
  rocioClaro: sketch(60, 17, (p) => {
    p.ground(0, 17, 12);
    p.pit(18, 21, 15);
    p.ground(22, 36, 11);
    p.pit(37, 41, 14);
    p.ground(42, 59, 9);
    p.on("glowtree", 9, 12, { h: 12, tint: "spark" });
    p.on("glowtree", 30, 11, { h: 10, tint: "life", flip: true });
    p.on("glowtree", 52, 9, { h: 13, tint: "rose" });
    p.at("spores", 0, 2, { w: 58, h: 9 });
    p.at("jelly", 39, 6);
    p.fly(20, 7);
  }),
  rocioHongos: sketch(58, 26, (p) => {
    p.ground(0, 12, 22);
    p.on("spring", 10, 22);
    p.ground(13, 25, 13);
    p.pit(26, 40, 23);
    p.ground(31, 34, 20);
    p.on("spring", 33, 20);
    p.ground(41, 57, 9);
    p.on("glowtree", 20, 13, { h: 9, tint: "gold" });
    p.on("bell", 5, 22);
    p.at("jelly", 33, 7);
    p.fly(33, 11);
  }),
  rocioRamas: sketch(56, 20, (p) => {
    p.ground(0, 5, 14);
    p.pit(6, 47, 18);
    p.row(9, 13, 12, "=");
    p.row(18, 22, 10, "=");
    p.row(27, 31, 12, "=");
    p.row(36, 41, 9, "=");
    p.fill(24, 5, 25, 7, "%");
    p.ground(48, 55, 8);
    p.on("glowtree", 34, 17, { h: 15, tint: "spark" });
    p.on("glowtree", 15, 17, { h: 13, tint: "rose" });
    p.at("jelly", 24, 13);
    p.fly(24, 3);
  }),
  rocioCueva: sketch(54, 24, (p) => {
    p.ground(0, 9, 7);
    p.ground(10, 53, 20);
    p.fill(16, 0, 53, 9);
    p.fill(10, 17, 12, 19, "%");
    p.fill(22, 18, 24, 19);
    p.fill(30, 16, 32, 19);
    p.fill(33, 19, 38, 19, "^");
    p.fill(39, 17, 41, 19);
    p.on("mural", 48, 20, { variant: 0 });
    p.on("lure", 27, 20);
    p.on("coral", 19, 20);
    p.fly(35, 13);
  }),

  // ----- No despertar -----
  dormidoUno: sketch(54, 15, (p) => {
    p.ground(0, 53, 12);
    p.on("sentinel", 18, 12, { amp: 12 });
    p.fill(33, 10, 35, 11);
    p.on("sentinel", 45, 12, { amp: 8 });
    p.on("glowtree", 26, 12, { h: 10, tint: "life" });
    p.row(16, 20, 7, "=");
    p.fly(18, 4);
  }),
  dormidoPozo: sketch(60, 18, (p) => {
    p.ground(0, 11, 13);
    p.pit(12, 18, 16);
    p.ground(19, 34, 13);
    p.on("sentinel", 26, 13, { amp: 10 });
    p.pit(35, 42, 16);
    p.ground(43, 59, 11);
    p.on("sentinel", 53, 11, { amp: 9 });
    p.on("bell", 21, 13);
    p.at("jelly", 38, 6);
    p.fly(38, 8);
  }),
  dormidoRamas: sketch(58, 18, (p) => {
    p.ground(0, 57, 15);
    p.on("sentinel", 13, 15, { amp: 9 });
    p.on("sentinel", 25, 15, { amp: 9 });
    p.fill(18, 12, 19, 14);
    p.fill(31, 11, 33, 14);
    p.row(8, 14, 10, "=");
    p.row(22, 27, 8, "=");
    p.on("sentinel", 42, 15, { amp: 10 });
    p.fill(49, 9, 50, 14);
    p.row(39, 43, 9, "=");
    p.on("glowtree", 37, 15, { h: 12, tint: "ember" });
    p.fly(24, 5);
  }),
  dormidoNido: sketch(58, 24, (p) => {
    p.ground(0, 6, 20);
    p.pit(7, 45, 22);
    p.slab(11, 21, 17);
    p.on("sentinel", 17, 17, { amp: 5 });
    p.slab(27, 37, 13);
    p.on("sentinel", 33, 13, { amp: 5 });
    p.row(19, 22, 9, "=");
    p.ground(46, 57, 9);
    p.fill(41, 3, 42, 5, "%");
    p.on("glowtree", 52, 9, { h: 9, tint: "rose" });
    p.fly(32, 9);
  }),

  // ----- Bulbos -----
  bulboUno: sketch(50, 20, (p) => {
    p.ground(0, 49, 16);
    p.row(6, 9, 12, "=");
    p.slab(14, 26, 9);
    p.fill(14, 3, 26, 4);
    p.fill(20, 5, 20, 8, "H");
    p.on("switch", 24, 9);
    p.fill(26, 3, 26, 8);
    p.fill(36, 0, 39, 9);
    p.on("gate", 37, 16, { w: 2, h: 6 });
    p.on("lure", 30, 16);
    p.on("glowtree", 45, 16, { h: 9, tint: "gold" });
    p.fly(23, 6);
  }),
  bulboDos: sketch(66, 30, (p) => {
    p.ground(0, 13, 18);
    p.ground(14, 30, 26);
    p.on("sentinel", 22, 26, { amp: 7 });
    p.on("switch", 28, 26, { channel: 2 });
    p.fill(26, 21, 27, 25, "H");
    p.ground(31, 65, 18);
    p.on("spring", 34, 18);
    p.slab(38, 46, 9, 1);
    p.fill(40, 8, 41, 8, "%");
    p.on("switch", 45, 9, { channel: 2 });
    p.fill(55, 0, 58, 11);
    p.on("gate", 56, 18, { w: 2, h: 6, channel: 2 });
    p.on("glowtree", 8, 18, { h: 12, tint: "spark" });
    p.on("bell", 50, 18);
    p.fly(20, 21);
  }),
  bulboPozo: sketch(54, 30, (p) => {
    p.ground(0, 27, 26);
    p.fill(19, 0, 20, 21);
    p.row(12, 16, 21, "=");
    p.row(4, 8, 16, "=");
    p.slab(12, 18, 11, 1);
    p.on("switch", 17, 11, { channel: 3 });
    p.at("gate", 21, 13, { w: 7, h: 1, channel: 3 });
    p.fill(21, 18, 21, 20, "%");
    p.ground(28, 53, 8);
    p.on("mushroom", 8, 26);
    p.on("glowtree", 42, 8, { h: 10, tint: "life" });
    p.fly(24, 5);
  }),

  // ----- Fogones -----
  fogonLlegada: sketch(64, 17, (p) => {
    p.ground(0, 14, 13);
    p.pit(15, 19, 16);
    p.ground(20, 45, 12);
    p.pit(46, 51, 15);
    p.ground(52, 63, 10);
    p.on("tent", 27, 12);
    p.on("campfire", 33, 12, { blink: true });
    p.on("backpack", 36, 12);
    p.on("radio", 40, 12);
    p.on("glowtree", 8, 13, { h: 11, tint: "ember" });
    p.on("glowtree", 58, 10, { h: 12, tint: "gold", flip: true });
    p.row(29, 35, 7, "=");
    p.fly(32, 4);
  }),
  fogonPozo: sketch(56, 30, (p) => {
    p.ground(0, 9, 26);
    p.pit(10, 41, 28);
    p.fill(13, 12, 17, 26, "~");
    p.row(21, 25, 13, "=");
    p.fill(28, 8, 32, 25, "~");
    p.fill(28, 15, 29, 16, "%");
    p.row(35, 38, 10, "=");
    p.ground(42, 55, 6);
    p.on("glowtree", 49, 6, { h: 8, tint: "spark" });
    p.on("lure", 4, 26);
    p.fly(30, 5);
  }),
  fogonRefugio: sketch(66, 19, (p) => {
    p.ground(0, 65, 15);
    p.fill(8, 0, 9, 10);
    p.fill(8, 11, 9, 14, "H");
    p.on("mural", 17, 15, { variant: 0 });
    p.on("tent", 24, 15, { flip: true });
    p.on("campfire", 29, 15);
    p.on("mural", 35, 15, { variant: 1 });
    p.fill(42, 0, 43, 9);
    p.fill(42, 10, 43, 14, "H");
    p.fill(48, 14, 52, 14, "^");
    p.fill(56, 12, 58, 14);
    p.on("sentinel", 62, 15, { amp: 4 });
    p.row(26, 31, 10, "=");
    p.fly(28, 7);
  }),
};
