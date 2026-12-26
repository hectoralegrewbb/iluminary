import type { Chunk } from "@/game/compose";
import { sketch } from "@/game/sketch";

/**
 * El final: la huida del robot gigante, que corre, trepa y pega por adelante, y el taller donde está la
 * máquina del cielo. En el taller cada zona guarda una pieza, un cristal y un pulsador.
 */

export const ROOMS12: Record<string, Chunk> = {
  // ----- El gigante -----
  // un campamento tranquilo, hasta que algo se levanta atrás
  giganteCampo: sketch(46, 16, (p) => {
    p.ground(0, 45, 12);
    p.mark("P", 27, 12);
    p.on("tent", 34, 12);
    p.on("campfire", 38, 12);
    p.on("backpack", 41, 12);
    p.on("glowtree", 21, 12, { h: 13, tint: "spark" });
    p.at("embers", 0, 12, { w: 24, h: 10 });
    p.at("spores", 20, 11, { w: 26, h: 9 });
  }),
  giganteRaices: sketch(76, 20, (p) => {
    p.ground(0, 10, 14);
    p.pit(11, 63, 19);
    p.row(17, 20, 13, "C");
    p.slab(27, 34, 11);
    p.fill(31, 9, 31, 10, "%");
    p.at("debris", 38, 2, { period: 1.8 });
    p.row(42, 45, 12, "C");
    p.on("spring", 52, 15);
    p.slab(51, 53, 15);
    p.ground(64, 75, 7);
    p.on("glowtree", 70, 7, { h: 9, tint: "life" });
    p.fly(38, 6);
  }),
  // corre por el piso y los puños caen adelante
  gigantePunos: sketch(92, 18, (p) => {
    p.ground(0, 28, 13);
    p.on("fist", 14, 13);
    p.on("fist", 24, 13, { amp: 8 });
    p.pit(29, 34, 17);
    p.ground(35, 60, 12);
    p.on("fist", 44, 12);
    p.fill(51, 10, 52, 11, "%");
    p.on("fist", 57, 12, { amp: 10 });
    p.pit(61, 70, 17);
    p.row(64, 67, 11, "C");
    p.ground(71, 91, 10);
    p.on("fist", 79, 10, { amp: 8 });
    p.on("fist", 86, 10, { amp: 8 });
    p.on("mural", 40, 12, { variant: 1 });
    p.fly(65, 5);
  }),
  // un tronco hueco: él también trepa
  giganteTronco: sketch(34, 66, (p) => {
    p.ground(0, 33, 62);
    p.fill(6, 0, 7, 56);
    p.fill(24, 8, 25, 61);
    p.ground(26, 33, 8);
    p.at("rise", 6, 61, { w: 19, h: 56 });
    p.row(17, 21, 57, "=");
    p.row(10, 13, 52, "=");
    p.row(18, 21, 47, "C");
    p.row(10, 12, 42, "=");
    p.fill(22, 34, 23, 39, "%");
    p.at("orb", 16, 36);
    p.row(9, 12, 31, "=");
    p.at("debris", 17, 14, { period: 1.8 });
    p.on("spring", 20, 27);
    p.slab(19, 22, 27, 1);
    p.row(11, 14, 17, "C");
    p.row(18, 21, 12, "=");
    p.fly(9, 24);
  }),
  // por las copas, todo lo que pisa se suelta
  giganteCopas: sketch(98, 24, (p) => {
    p.ground(0, 5, 13);
    p.pit(6, 88, 23);
    p.row(13, 15, 12, "C");
    p.row(22, 24, 10, "C");
    p.at("orb", 32, 7);
    p.row(39, 42, 11, "C");
    p.slab(49, 57, 9);
    p.on("fist", 53, 9, { amp: 8 });
    p.at("debris", 61, 0, { period: 1.7 });
    p.row(65, 67, 10, "C");
    p.at("orb", 74, 7);
    p.fill(77, 9, 78, 16, "%");
    p.row(82, 84, 12, "C");
    p.ground(89, 97, 10);
    p.at("jelly", 45, 4);
  }),
  // hacia abajo, con él pisando atrás
  giganteCaida: sketch(66, 46, (p) => {
    p.ground(0, 6, 6);
    p.pit(7, 53, 45);
    p.row(11, 14, 12, "C");
    p.fill(19, 0, 20, 14);
    p.row(22, 25, 20, "C");
    p.fill(29, 10, 30, 19, "%");
    p.slab(32, 37, 27);
    p.fill(36, 25, 36, 26, "%");
    p.at("debris", 42, 16, { period: 1.7 });
    p.row(44, 47, 33, "C");
    p.ground(54, 65, 36);
    p.on("fist", 59, 36, { amp: 9 });
  }),
  // lo último: todo junto, y un abismo que él no puede cruzar
  giganteUltimo: sketch(150, 26, (p) => {
    p.ground(0, 7, 16);
    p.pit(8, 107, 25);
    p.row(14, 17, 15, "C");
    p.row(24, 27, 13, "C");
    p.at("debris", 31, 3, { period: 1.7 });
    p.slab(35, 44, 11);
    p.on("fist", 40, 11, { amp: 8 });
    p.at("orb", 51, 8);
    p.row(57, 60, 11, "C");
    p.on("spring", 68, 15);
    p.slab(67, 69, 15);
    p.slab(77, 88, 7);
    p.on("fist", 81, 7, { amp: 7 });
    p.fill(85, 5, 85, 6, "%");
    p.at("debris", 92, 0, { period: 1.6, phase: 0.4 });
    p.row(95, 98, 9, "C");
    p.ground(106, 114, 11);
    p.on("fist", 111, 11, { amp: 8 });
    // el puente se deshace detrás de b10s
    p.on("abyss", 114, 11);
    p.row(115, 118, 11, "C");
    p.at("orb", 124, 8);
    p.ground(130, 149, 11);
    p.on("glowtree", 140, 11, { h: 14, tint: "spark" });
    p.at("spores", 128, 10, { w: 22, h: 9, tint: "gold" });
  }),

  // ----- El cielo: la máquina rota -----
  cieloTaller: sketch(122, 44, (p) => {
    p.ground(0, 121, 32);
    p.mark("F", 47, 32);
    p.on("machine", 61, 32);
    p.mark("G", 61, 32);
    // abajo: la cámara de los dormidos. La luz que enciende el cristal también los despierta
    p.fill(12, 32, 14, 40, ".");
    p.fill(15, 35, 46, 40, ".");
    p.on("sentinel", 20, 41, { amp: 3 });
    p.row(25, 28, 40, "^");
    p.on("crystal", 31, 41, { channel: 2 });
    p.fill(34, 35, 35, 40, "H");
    p.on("sentinel", 39, 41, { amp: 2 });
    p.on("switch", 43, 41, { channel: 3 });
    p.on("part", 45, 41, { variant: 0 });
    // arriba: lo que quedó del andamio
    p.row(41, 43, 26, "=");
    p.at("mover", 34, 19, { w: 3, axis: "y", amp: 4, period: 3.2 });
    p.fill(38, 11, 39, 16, "%");
    p.row(44, 46, 13, "C");
    p.at("press", 57, 0, { w: 4, amp: 8, period: 2.1 });
    p.slab(53, 66, 9, 1);
    p.on("switch", 54, 9, { channel: 3 });
    p.on("part", 65, 9, { variant: 2 });
    p.at("orb", 27, 15);
    p.slab(17, 21, 12, 1);
    p.on("crystal", 19, 12, { channel: 2 });
    // a la derecha: entre las copas
    p.on("spring", 78, 32);
    p.row(83, 85, 22, "L");
    p.fill(79, 13, 80, 19, "%");
    p.at("orb", 92, 15);
    p.slab(83, 87, 9, 1);
    p.on("switch", 85, 9, { channel: 3 });
    p.row(98, 100, 13, "C");
    p.at("debris", 103, 1, { period: 1.8 });
    p.slab(107, 112, 11, 1);
    p.on("part", 110, 11, { variant: 1 });
    p.fill(98, 30, 99, 31, "%");
    p.on("sentinel", 105, 32, { amp: 4 });
    p.on("crystal", 113, 32, { channel: 2 });
    p.fill(118, 0, 121, 31);
    p.at("spores", 0, 31, { w: 52, h: 24 });
    p.at("spores", 70, 31, { w: 48, h: 24, tint: "gold" });
    p.on("glowtree", 25, 32, { h: 13, tint: "spark" });
    p.on("glowtree", 91, 32, { h: 16, tint: "rose" });
    p.fly(30, 37);
  }),
};
