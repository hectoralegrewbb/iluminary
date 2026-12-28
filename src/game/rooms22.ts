import type { Chunk } from "@/game/compose";
import { sketch, type Pen } from "@/game/sketch";

/**
 * Salas de Bosque que se suman: Claro (descanso con toda la vida del juego), Corona de hongos (rebotes sin
 * tocar el piso) y Tres dormidos (cruzar sin que la luz los despierte).
 */

/** Hongo sobre su tronco: `y` es la fila donde se rebota. */
const mush = (p: Pen, x: number, y: number) => {
  p.on("spring", x, y);
  p.ground(x - 1, x + 1, y);
};

export const ROOMS22: Record<string, Chunk> = {
  // ----- Claro -----
  claroEntrada: sketch(78, 16, (p) => {
    p.ground(0, 77, 12);
    p.fill(30, 10, 35, 11);
    p.on("glowtree", 8, 12, { h: 13, tint: "life" });
    p.on("tallgrass", 15, 12);
    p.on("bell", 21, 12);
    p.on("birds", 32, 10);
    p.on("glowtree", 43, 12, { h: 11, tint: "spark", flip: true });
    p.on("sapling", 50, 12);
    p.at("butterfly", 47, 6);
    p.on("frog", 57, 12);
    p.on("bell", 63, 12);
    p.on("glowtree", 71, 12, { h: 13, tint: "gold" });
    p.at("jelly", 26, 4);
    p.at("spores", 2, 1, { w: 58, h: 10 });
    p.fly(33, 4);
  }),
  claroLaguna: sketch(82, 20, (p) => {
    p.ground(0, 11, 12);
    p.ground(12, 69, 16);
    p.at("water", 12, 15, { w: 58, h: 2 });
    mush(p, 22, 13);
    p.ground(33, 40, 11);
    mush(p, 51, 13);
    p.ground(70, 81, 11);
    p.on("glowtree", 36, 11, { h: 12, tint: "rose" });
    p.on("frog", 39, 11);
    p.on("cat", 6, 12, { variant: 1 });
    p.at("butterfly", 28, 6);
    p.at("butterfly", 60, 5);
    p.at("jelly", 45, 5);
    p.on("tallgrass", 75, 11);
    p.at("spores", 12, 2, { w: 56, h: 12 });
    p.fly(51, 3);
  }),
  claroRamas: sketch(70, 22, (p) => {
    p.ground(0, 9, 15);
    p.pit(10, 59, 20);
    p.ground(18, 25, 13);
    p.row(32, 36, 11, "=");
    p.ground(43, 50, 12);
    p.ground(60, 69, 10);
    p.on("glowtree", 21, 13, { h: 11, tint: "life", flip: true });
    p.on("glowtree", 47, 12, { h: 12, tint: "spark" });
    p.on("birds", 34, 11);
    p.on("bell", 65, 10);
    p.at("butterfly", 55, 5);
    p.fly(34, 5);
  }),

  // ----- Corona de hongos -----
  coronaUna: sketch(82, 26, (p) => {
    p.ground(0, 6, 16);
    p.pit(7, 71, 24);
    [[14, 17], [27, 16], [40, 18], [53, 16]].forEach(([x, y]) => mush(p, x, y));
    p.fill(33, 4, 34, 7, "%");
    p.ground(72, 81, 12);
    p.at("orb", 64, 9);
    p.on("glowtree", 3, 16, { h: 10, tint: "rose" });
    p.at("jelly", 46, 3);
    p.fly(40, 5);
  }),
  coronaSube: sketch(40, 50, (p) => {
    p.ground(0, 39, 46);
    p.row(12, 28, 45, "^");
    p.fill(0, 0, 3, 40);
    p.on("spring", 9, 46);
    p.slab(15, 17, 37, 1);
    p.on("spring", 16, 37);
    p.fill(20, 24, 21, 30, "%");
    p.slab(26, 28, 29, 1);
    p.on("spring", 27, 29);
    p.fill(30, 14, 31, 20, "%");
    p.slab(16, 18, 20, 1);
    p.on("spring", 17, 20);
    p.fill(22, 6, 23, 10, "%");
    p.row(24, 27, 12, "=");
    p.ground(33, 39, 8);
    p.at("jelly", 10, 25);
    p.on("glowtree", 34, 46, { h: 12, tint: "spark" });
    p.fly(8, 14);
  }),
  coronaCadena: sketch(100, 28, (p) => {
    p.ground(0, 6, 15);
    p.pit(7, 89, 26);
    // sin pisar tierra: cada hongo te deja apuntado al que sigue
    for (const [x, y] of [[16, 17], [35, 18], [54, 16], [73, 18]]) {
      p.on("spring", x, y);
      p.ground(x, x, y);
    }
    p.fill(26, 10, 27, 13, "%");
    p.fill(45, 0, 46, 2, "%");
    p.fill(64, 10, 65, 13, "%");
    p.ground(90, 99, 13);
    p.on("glowtree", 95, 13, { h: 11, tint: "gold" });
    p.at("jelly", 44, 6);
    p.fly(54, 5);
  }),

  // ----- Tres dormidos -----
  tresHilera: sketch(84, 19, (p) => {
    p.ground(0, 83, 15);
    for (const x of [18, 38, 58]) p.on("sentinel", x, 15, { amp: 8 });
    // entre uno y otro, un tronco: saltarlo es hacer luz
    p.fill(27, 13, 28, 14);
    p.row(45, 49, 14, "^");
    p.fill(68, 12, 69, 14);
    p.row(22, 25, 9, "=");
    p.row(36, 40, 7, "=");
    p.on("glowtree", 8, 15, { h: 11, tint: "life" });
    p.on("bell", 77, 15);
    p.fly(38, 3);
  }),
  tresRamas: sketch(80, 24, (p) => {
    p.ground(0, 6, 15);
    p.pit(7, 69, 22);
    ([[15, 14], [35, 13], [55, 14]] as const).forEach(([x, y]) => {
      p.ground(x, x + 7, y);
      p.on("sentinel", x + 5, y, { amp: 4 });
    });
    p.row(26, 29, 10, "=");
    p.row(46, 49, 9, "=");
    p.fill(31, 3, 32, 7, "%");
    p.ground(70, 79, 11);
    p.on("lure", 3, 15);
    p.at("jelly", 40, 4);
    p.fly(49, 4);
  }),
  tresNido: sketch(76, 36, (p) => {
    p.ground(0, 9, 12);
    p.fill(10, 30, 75, 35);
    p.fill(26, 0, 47, 20);
    // bajar despacio y pasar por debajo de la raíz, entre los tres
    p.row(12, 15, 18, "=");
    p.row(19, 22, 24, "=");
    p.on("sentinel", 22, 30, { amp: 6 });
    p.on("sentinel", 37, 30, { amp: 6 });
    p.row(29, 31, 29, "^");
    p.fill(43, 28, 44, 29);
    p.on("sentinel", 54, 30, { amp: 5 });
    p.slab(56, 59, 23, 1);
    p.slab(48, 51, 17, 1);
    p.row(57, 60, 12, "=");
    p.fill(66, 9, 75, 35);
    p.on("glowtree", 62, 30, { h: 13, tint: "gold" });
    p.on("mural", 71, 9, { variant: 1 });
    p.fly(37, 25);
  }),
};
