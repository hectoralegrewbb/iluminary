import { baked, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { drawBlock, type Tone } from "@/game/memories/town/shapes";
import { PAL } from "@/game/palette";

/** Las otras ciudades aéreas. Con los años son tantas que tapan todo. */

const DECK = 74;
const TONE: Tone = { body: PAL.hull, hi: PAL.hullLight, lo: PAL.hullDark, edge: PAL.hullEdge, win: PAL.gold, alt: PAL.sparkLight };
const BACK: Tone = { body: PAL.hullDark, hi: PAL.hull, lo: PAL.hullDeep, edge: PAL.hull, win: PAL.goldDark, alt: PAL.sparkDark };

/** Cada ciudad es distinta: perfil de los edificios, forma del casco y lo que lleva colgando. */
const ark = (w: number, seed: number) => baked(`arca-${w}-${seed}`, w + 4, 124, (g) => {
  const depth = Math.min(30, Math.round(w * 0.14));
  const profile = (k: number) => [1 - Math.abs(k - 0.5) * 1.5, 0.35 + k * 0.75, 0.55 + Math.abs(Math.sin(k * 9)) * 0.5, 1.05 - k * 0.7][seed % 4];
  // una fila de atrás, más apagada, y la de adelante
  for (const [tone, lift, from] of [[BACK, 7, 14], [TONE, 0, 8]] as const) for (let x = from, i = 0; x < w - 18; i++) {
    const tw = 9 + Math.floor(rand(i + seed * 3 + lift) * 16);
    const h = Math.max(6, Math.round((13 + rand(i * 5 + seed + lift) * 34) * profile((x + tw / 2) / w)) + lift);
    drawBlock(g, x, DECK, Math.min(tw, w - 12 - x), h, tone, i * 2.3 + seed * 17 + lift, lift ? 0.35 : 0.66);
    x += tw + (rand(i + seed) > 0.72 ? 6 : 1);
  }
  // parques en la cubierta
  for (let i = 0; i < 3; i++) { const x = 20 + rand(i * 9 + seed) * (w - 60); for (let k = 0; k < 14; k++) dot(g, x + k, DECK - 2 - rand(k + i) * 3, k % 3 ? PAL.kioskDark : PAL.kiosk, 1, 4); }
  const flat = seed % 2 === 0;
  for (let j = 0; j < depth; j++) {
    const cut = Math.round(flat ? (j * w * 0.3) / depth : w * 0.34 * (1 - Math.sqrt(1 - (j / depth) ** 2)));
    dot(g, cut, DECK + j, j < 2 ? PAL.hullEdge : j < depth * 0.3 ? PAL.hullLight : j > depth - 4 ? PAL.hullDark : PAL.hull, w - cut * 2, 1);
    // chapas de distinto tono
    if (j > 2 && j < depth - 4) for (let x = 6; x < w - 20; x += 24) if (x > cut + 2 && x + 22 < w - cut && rand(x + seed + Math.floor(j / 7) * 9) > 0.66) dot(g, x, DECK + j, j % 7 ? PAL.hullDark : PAL.hullLight, 22, 1);
  }
  for (let x = 10; x < w - 10; x += 9) dot(g, x, DECK + 5, rand(x + seed) > 0.4 ? PAL.gold : PAL.sparkLight, 4, 2);
  // abajo: muelles, turbinas y antenas
  for (let i = 0; i < w / 46; i++) {
    const x = w * 0.3 + rand(i * 5 + seed) * w * 0.36;
    const kind = (i + seed) % 3;
    if (kind === 0) { dot(g, x, DECK + depth - 1, PAL.hullVoid, 20, 9); dot(g, x + 1, DECK + depth - 1, PAL.hull, 18, 8); for (let k = 3; k < 17; k += 4) dot(g, x + k, DECK + depth + 2, PAL.gold, 2, 2); }
    if (kind === 1) for (let j = 0; j < 9; j++) dot(g, x + j * 0.5, DECK + depth - 1 + j, j > 6 ? PAL.spark : PAL.hullDark, 13 - j, 1);
    if (kind === 2) { dot(g, x, DECK + depth - 1, PAL.hullLight, 1, 13); dot(g, x - 2, DECK + depth + 4, PAL.hullLight, 5, 1); dot(g, x, DECK + depth + 12, PAL.ember); }
  }
  for (let x = w * 0.32; x < w * 0.68; x += 12) dot(g, x, DECK + depth - 3, PAL.ember, 2, 1);
});
/** `x` es el centro e `y`, la cubierta. */
export const drawArk = (g: G, x: number, y: number, w: number, seed: number) => g.drawImage(ark(w, seed), Math.round(x - w / 2), Math.round(y - DECK));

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
