import { dot, rand, type Draw } from "@/game/decor/kit";
import { TILE } from "@/game/levelTypes";
import { PAL } from "@/game/palette";

/** Lo que queda de las cloacas: caños, rejas y escaleras. Es de acero: no se dobla ni se hamaca. */

const pipe: Draw = (f, p, x, y) => {
  const { g } = f;
  const s = p.flip ? -1 : 1;
  /** Franja desde la pared hacia afuera: `a` y `w` en píxeles desde el borde de la pared. */
  const bar = (a: number, top: number, w: number, h: number, c: string) => dot(g, s > 0 ? x - 12 + a : x + 12 - a - w, y - 16 + top, c, w, h);
  bar(0, 0, 18, 14, PAL.void);
  bar(0, 1, 17, 12, PAL.metalDark);
  bar(0, 1, 17, 1, PAL.metal);
  bar(0, 3, 17, 1, PAL.stoneLight);
  bar(0, 11, 17, 2, PAL.stoneDark);
  // junta con remaches y la boca, mordida por el óxido
  bar(5, 0, 4, 14, PAL.stoneDark);
  bar(5, 0, 4, 1, PAL.rustLight);
  bar(6, 3, 1, 1, PAL.rustLight);
  bar(6, 10, 1, 1, PAL.rustLight);
  bar(17, -1, 5, 16, PAL.void);
  bar(17, 0, 4, 14, PAL.rust);
  bar(17, 0, 4, 1, PAL.rustLight);
  bar(18, 2, 3, 10, PAL.night);
  bar(20, 5, 1, 4, PAL.void);
  for (let i = 0; i < 4; i++) bar(10 + i * 2, 5 + Math.floor(rand(p.seed + i) * 6), 2, 1, PAL.rust);
  const k = (f.t * 0.8 + p.seed) % 1;
  if (k > 0.4) dot(g, x + s * 7, y - 2 + (k - 0.4) ** 2 * 90, PAL.spark, 1, 2);
};

const grating: Draw = (f, p, x, y) => {
  const { g } = f;
  const s = p.flip ? -1 : 1;
  const H = 26;
  for (let i = -2; i <= 2; i++) {
    // las del medio cedieron hacia afuera
    const bow = i === 0 ? 3 : i === 1 ? 4 : 0;
    if (i === -1) {
      dot(g, x + i * 5 * s, y - 9, PAL.metalDark, 2, 9);
      dot(g, x + i * 5 * s, y - 10, PAL.rustLight, 2, 1);
      continue;
    }
    for (let j = 0; j < H; j += 2) dot(g, x + i * 5 * s + Math.sin((j / H) * Math.PI) * bow * s, y - H + j, j < 4 || hashed(p.seed, i, j) ? PAL.rust : PAL.metalDark, 2, 2);
  }
  for (const [top, w] of [[H, 24], [2, 24]] as const) {
    dot(g, x - w / 2, y - top, PAL.void, w, 3);
    dot(g, x - w / 2, y - top, PAL.metal, w, 1);
    dot(g, x - w / 2, y - top + 1, PAL.metalDark, w, 1);
  }
};
const hashed = (seed: number, i: number, j: number) => rand(seed + i * 3.1 + j) > 0.8;

const rungs: Draw = (f, p, x, y) => {
  const { g } = f;
  const len = (p.len ?? 5) * TILE;
  const cut = Math.floor(len * (0.7 + rand(p.seed) * 0.2));
  dot(g, x - 5, y, PAL.metalDark, 1, len);
  dot(g, x + 4, y, PAL.metalDark, 1, cut);
  dot(g, x + 4, y + cut, PAL.rustLight);
  for (let j = 4; j < len - 1; j += 6) {
    const lost = rand(p.seed + j) > 0.62;
    if (j < cut && !lost) dot(g, x - 5, y + j, rand(j) > 0.6 ? PAL.rust : PAL.metal, 10, 1);
    else dot(g, x - 5, y + j, PAL.rust, 3, 1);
  }
};

export const DRAINS = { pipe, grating, rungs };
