import { dot, rand, sway, type Draw, type Prop } from "@/game/decor/kit";
import { TILE } from "@/game/levelTypes";
import { NEON, PAL } from "@/game/palette";

/** Ramas y cables sueltos. Se doblan con lo que calcula nature/hanging.ts; sin contacto, las ramas quedan quietas. */

const BARK = [
  // sin sol: madera seca, con alguna hoja muerta que no terminó de caer
  { wood: "#7d6a5c", shade: "#40353a", leaf: "#6b4a35", bright: "#9a6f45", dry: true },
  { wood: PAL.barkLight, shade: PAL.bark, leaf: PAL.mossGlowDark, bright: PAL.mossGlow, dry: false },
  // hierros de la obra, doblados
  { wood: PAL.metal, shade: PAL.metalDark, leaf: PAL.rust, bright: PAL.rustLight, dry: true },
];

/** Alto de la rama a `i` píxeles de la pared, medido desde su apoyo: sale hacia arriba y la punta cae con el peso. */
export function branchTop(p: Pick<Prop, "bend" | "len">, i: number): number {
  const k = i / ((p.len ?? 3) * TILE);
  return -2 - Math.sin(k * 2.2) * 5 + p.bend * 15 * k * k + k * k * 3;
}

export const WILD = {
  branch: ((f, p, x, y) => {
    const { g } = f;
    const c = BARK[(p.variant ?? 1) % BARK.length];
    const s = p.flip ? -1 : 1;
    const len = (p.len ?? 3) * TILE;
    const base = x - s * (TILE / 2);
    // antes de ceder tiembla
    const shake = p.load > 0.45 ? Math.sin(f.t * 46) * p.load : 0;
    const at = (i: number) => y + branchTop(p, i) + shake * (i / len);
    for (let i = 0; i < len; i++) {
      const thick = i < len * 0.35 ? 2 : 1;
      dot(g, base + s * i, at(i), c.wood, 1, thick);
      if (thick > 1) dot(g, base + s * i, at(i) + 2, c.shade);
    }
    for (let i = 5; i <= len; i += 4) {
      const v = rand(i + p.seed);
      // las hojas siguen a la rama con un poco de atraso
      const lag = -p.vel * 0.18 * (i / len);
      const up = v > 0.45 ? -2 : 1;
      if (c === BARK[2]) {
        // alambres de atar y óxido
        if (v > 0.55) dot(g, base + s * i, at(i) - 1, c.leaf, 1, 4);
        if (v > 0.8) dot(g, base + s * i, at(i) + 3, c.shade, 1, 3);
        continue;
      }
      if (c.dry) {
        // ramita pelada; una de cada cuatro conserva la hoja, doblada
        dot(g, base + s * i, at(i) + up, c.wood);
        dot(g, base + s * (i + 1), at(i) + up + Math.sign(up), c.shade);
        if (v > 0.74) dot(g, base + s * i + lag, at(i) + 2, v > 0.88 ? c.bright : c.leaf, 2, 2);
        continue;
      }
      dot(g, base + s * i - 1 + lag, at(i) + up, c.leaf, 3, 1);
      dot(g, base + s * i + lag, at(i) + up + (up < 0 ? -1 : 1), v > 0.84 ? c.bright : c.leaf, 2, 1);
    }
  }) as Draw,
  sapling: ((f, p, x, y) => {
    const { g, t } = f;
    const c = BARK[(p.variant ?? 1) % BARK.length];
    const h = (p.len ?? 3) * TILE - 2;
    const lean = p.bend;
    const at = (j: number) => x + lean * h * 0.75 * (j / h) ** 2 + Math.sin(j * 0.28 + p.seed) * 0.9;
    const up = (j: number) => y - 1 - j * (1 - Math.abs(lean) * 0.3 * (j / h));
    for (let j = 0; j < h; j++) dot(g, at(j), up(j), j % 5 ? c.wood : c.shade, j < h * 0.3 ? 2 : 1, 1);
    // copa: hojas de a pares, más chicas hacia la punta, que tiemblan con el golpe
    for (let j = Math.round(h * 0.35); j <= h; j += 3) {
      const side = j % 2 ? 1 : -1;
      const wide = Math.round(2 + (1 - j / h) * 5);
      const shake = Math.sin(t * 26 + j) * Math.min(1.4, Math.abs(p.vel) * 0.25);
      if (c.dry) {
        if (rand(j * 1.7 + p.seed) < 0.3) continue;
        for (let k = 1; k <= wide; k++) dot(g, at(j) + side * k, up(j) - Math.floor(k * 0.6), k < 3 ? c.wood : c.shade);
        if (rand(j + p.seed) > 0.68) dot(g, at(j) + side * wide + shake, up(j) - Math.floor(wide * 0.6) + 1, rand(j) > 0.5 ? c.bright : c.leaf, 2, 2);
        continue;
      }
      for (const s of [side, -side]) {
        const w = s === side ? wide : wide - 1;
        dot(g, at(j) + (s > 0 ? 1 : -w) + shake, up(j) + (s === side ? 0 : 1), c.leaf, w, 1);
        if (rand(j + p.seed) > 0.62) dot(g, at(j) + s * w + shake, up(j) - 1, c.bright);
      }
    }
    dot(g, at(h), up(h) - 1, c.dry ? c.shade : c.leaf, 1, 2);
  }) as Draw,
  cable: ((f, p, x, y) => {
    const len = (p.len ?? 3) * TILE;
    const k = sway(p, f.t);
    for (let i = 0; i < len; i++) dot(f.g, x + k * i * (i / len) + Math.sin(i * 0.35 + p.seed) * 0.8, y + i - Math.abs(k) * i * 0.2, i % 7 ? PAL.hullLight : PAL.hull);
    const tip = { x: x + k * len, y: y + len - Math.abs(k) * len * 0.2 };
    dot(f.g, tip.x - 1, tip.y, PAL.hullVoid, 3, 2);
    // la ficha de la punta chispea cuando se mueve
    dot(f.g, tip.x, tip.y + 1, Math.abs(p.vel) > 1 && Math.floor(f.t * 20) % 2 ? NEON.gold[3] : NEON.spark[2], 1, 2);
  }) as Draw,
};
