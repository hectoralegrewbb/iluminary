import { baked, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** Las otras ciudades aéreas. Con los años son tantas que tapan todo. */

const ark = (w: number, seed: number) => baked(`arca-${w}-${seed}`, w + 4, 92, (g) => {
  const deck = 58;
  const depth = Math.min(30, Math.round(w * 0.14));
  for (let x = 8, i = 0; x < w - 16; i++) {
    const tw = 7 + Math.floor(rand(i + seed * 3) * 12);
    const mid = 1 - Math.abs((x + tw / 2) / w - 0.5) * 1.5;
    const h = Math.round((12 + rand(i * 5 + seed) * 40) * mid);
    dot(g, x, deck - h, PAL.hullVoid, tw + 1, h);
    dot(g, x, deck - h, PAL.hull, tw, h);
    dot(g, x, deck - h, PAL.hullLight, 1, h);
    dot(g, x, deck - h, PAL.hullEdge, tw, 1);
    for (let a = 2; a < tw - 1; a += 3) for (let b = 3; b < h - 1; b += 4) if (rand(a * 3 + b + i * 17 + seed) > 0.3) dot(g, x + a, deck - h + b, rand(a + b * 5 + i) > 0.7 ? PAL.sparkLight : PAL.gold, 1, 2);
    x += tw + (rand(i + seed) > 0.6 ? 3 : 0);
  }
  for (let j = 0; j < depth; j++) {
    const cut = Math.round((j * w * 0.3) / depth);
    dot(g, cut, deck + j, j < 2 ? PAL.hullEdge : j < depth * 0.3 ? PAL.hullLight : j > depth - 4 ? PAL.hullDark : PAL.hull, w - cut * 2, 1);
  }
  for (let x = 10; x < w - 10; x += 9) dot(g, x, deck + 5, rand(x + seed) > 0.4 ? PAL.gold : PAL.sparkLight, 4, 2);
  for (let x = w * 0.32; x < w * 0.68; x += 12) dot(g, x, deck + depth - 3, PAL.ember, 2, 1);
});
/** `x` es el centro e `y`, la cubierta. */
export const drawArk = (g: G, x: number, y: number, w: number, seed: number) => g.drawImage(ark(w, seed), Math.round(x - w / 2), Math.round(y - 58));

/** Fuego chico, para ventanas, autos y escombros. */
export function drawFire(g: G, x: number, y: number, size: number, t: number) {
  for (let i = 0; i < size; i++) {
    const h = Math.round((1 - Math.abs(i / size - 0.5) * 1.6) * size * (0.7 + 0.5 * rand(i + Math.floor(t * 11))));
    if (h < 1) continue;
    dot(g, x - size / 2 + i, y - h, PAL.ember, 1, h);
    if (h > 3) dot(g, x - size / 2 + i, y - h * 0.6, PAL.gold, 1, h * 0.6);
    if (h > 6) dot(g, x - size / 2 + i, y - h * 0.25, PAL.emberHot, 1, h * 0.25);
  }
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.7 + rand(i + x)) % 1;
    dot(g, x + (rand(i * 3 + x) - 0.5) * size + Math.sin(t * 2 + i) * 3 * k, y - size - k * 26, k < 0.4 ? PAL.emberLight : PAL.stoneLight);
  }
}

/** Montones de lo que se cayó. `x` es el borde izquierdo e `y`, el piso. */
export function drawRubble(g: G, x: number, y: number, w: number, seed: number) {
  for (let i = 0; i < w / 3; i++) {
    const at = rand(i + seed);
    const h = Math.round((1 - Math.abs(at - 0.5) * 1.7) * w * 0.34 * rand(i * 7 + seed));
    const s = 3 + Math.floor(rand(i * 3 + seed) * 6);
    dot(g, x + at * w - 1, y - h - 1, PAL.void, s + 2, h + 1);
    dot(g, x + at * w, y - h, [PAL.stone, PAL.room, PAL.road, PAL.cobble][i % 4], s, h);
    dot(g, x + at * w, y - h, [PAL.stoneLight, PAL.roomLight, PAL.roadLight, PAL.cobbleLight][i % 4], s, 1);
  }
}
