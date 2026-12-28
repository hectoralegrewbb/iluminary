import { baked, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { STAGE_W } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/** La primera ciudad aérea y el cielo de esas noches. `cx` es el centro y `deck`, la altura de la cubierta. */

export const HALF = 118;
const TOWERS: [x: number, w: number, h: number][] = [[-96, 14, 20], [-78, 18, 38], [-55, 13, 27], [-38, 22, 58], [-11, 16, 42], [9, 26, 74], [40, 15, 36], [59, 20, 50], [83, 14, 24]];

/** El casco: ancho arriba y angosto abajo. */
const halfAt = (j: number) => HALF - j * 3.4;
export const DEPTH = 22;

export function drawHull(g: G, cx: number, deck: number, built: number) {
  const plated = span(built, 0, 0.55) * HALF * 2;
  for (let j = 0; j < DEPTH; j++) {
    const half = halfAt(j);
    // sin chapa se ve la estructura
    for (let i = -half; i < half; i += 9) dot(g, cx + i, deck + j, PAL.hullDark, 2, 1);
    if (j % 7 === 0) dot(g, cx - half, deck + j, PAL.hullDark, half * 2, 1);
    const to = Math.min(half, plated - HALF);
    if (to > -half) dot(g, cx - half, deck + j, j < 2 ? PAL.hullEdge : j < 5 ? PAL.hullLight : j > DEPTH - 4 ? PAL.hullDark : PAL.hull, to + half, 1);
  }
  for (let i = -HALF + 12; i < Math.min(HALF - 8, plated - HALF - 4); i += 12) dot(g, cx + i, deck + 8, rand(i) > 0.4 ? PAL.gold : PAL.sparkLight, 5, 2);
  // juntas de las chapas
  for (let i = -HALF + 18; i < plated - HALF; i += 18) dot(g, cx + i, deck + 2, PAL.hullDark, 1, DEPTH - 9);
}

export function drawTowers(g: G, cx: number, deck: number, built: number, t: number) {
  TOWERS.forEach(([x, w, h], i) => {
    const k = span(built, 0.18 + i * 0.075, 0.36 + i * 0.075);
    if (k <= 0) return;
    const up = Math.round(h * k);
    const [l, top] = [cx + x, deck - up];
    dot(g, l - 1, top - 1, PAL.hullVoid, w + 2, up + 1);
    dot(g, l, top, PAL.hull, w, up);
    dot(g, l, top, PAL.hullLight, 2, up);
    dot(g, l + w - 2, top, PAL.hullDark, 2, up);
    if (k >= 1) {
      dot(g, l, top, PAL.hullEdge, w, 1);
      dot(g, l + w / 2, top - 6, PAL.hullLight, 1, 6);
      if (Math.sin(t * 3 + i) > 0) dot(g, l + w / 2, top - 7, PAL.ember, 1, 1);
    } else {
      // el andamio que va adelante de la obra, y el soldador
      for (let a = 0; a <= w; a += 4) dot(g, l + a, top - 8, PAL.hullLight, 1, 8);
      for (const b of [8, 4]) dot(g, l, top - b, PAL.hullLight, w + 1, 1);
      if (Math.sin(t * 21 + i) > 0.1 && Math.sin(t * 1.3 + i * 2) > -0.3) {
        const s = l + 2 + ((t * 5 + i * 7) % (w - 3));
        dot(g, s - 1, top - 2, PAL.sparkLight, 3, 3);
        for (let q = 0; q < 4; q++) dot(g, s + (rand(q + Math.floor(t * 9)) - 0.5) * 9, top + rand(q + 4 + Math.floor(t * 9)) * 9, PAL.gold);
      }
    }
    for (let a = 3; a < w - 3; a += 3) for (let b = 4; b < up - 2; b += 4) if (rand(a * 3 + b + i * 19) > 0.35) dot(g, l + a, top + b, rand(a + b * 5 + i) > 0.75 ? PAL.sparkLight : PAL.gold, 1, 2);
  });
}

export const horizon = () => baked("memoria-cielo", STAGE_W, 260, (g) => {
  const rows: [number, string][] = [[0, PAL.hullVoid], [36, PAL.hullDeep], [78, PAL.hullDark], [116, PAL.stone], [146, PAL.stoneLight], [176, PAL.room]];
  rows.forEach(([y, c], i) => {
    const to = rows[i + 1]?.[0] ?? 260;
    dot(g, 0, y, c, STAGE_W, to - y);
    // tramado en la unión, como la luz del juego
    for (let j = 1; j < 9; j++) for (let x = (j * 3) % 4; x < STAGE_W; x += j < 3 ? 2 : j < 6 ? 4 : 8) if (i) dot(g, x, y - j, c);
  });
});

/** Dos filas de edificios lejanos con las ventanas prendidas. */
export const skyline = (row: 0 | 1) => baked(`memoria-linea-${row}`, 520, 150, (g) => {
  const [body, edge] = row ? [PAL.deep, PAL.stoneDark] : [PAL.stoneDark, PAL.stone];
  let x = -6;
  for (let i = 0; x < 520; i++) {
    const w = 16 + rand(i + row * 40) * 26;
    const h = (row ? 52 : 26) + rand(i + 9 + row * 40) * (row ? 66 : 40);
    dot(g, x, 150 - h, body, w, h);
    dot(g, x, 150 - h, edge, w, 1);
    for (let a = 3; a < w - 3; a += 4) for (let b = 5; b < h; b += 5) if (rand(a * 5 + b + i * 13 + row) > 0.6) dot(g, x + a, 150 - h + b, rand(a + b) > 0.8 ? PAL.sparkLight : row ? PAL.gold : PAL.goldDark, 2, 2);
    x += w + (rand(i + 5) > 0.7 ? 5 : 0);
  }
});

export function drawStars(g: G, camX: number, up: number, t: number) {
  for (let i = 0; i < 46; i++) if (Math.sin(t * (0.6 + rand(i)) + i) > -0.2) dot(g, (rand(i + 3) * 300 - camX * 0.04 + 300) % 300, rand(i + 70) * 80 - up, rand(i) > 0.8 ? PAL.bone : PAL.hullLight);
}
/** La luna, entera: todavía no hay nada que la tape. */
export function drawMoon(g: G, x: number, y: number) {
  for (let j = -9; j <= 9; j++) {
    const half = Math.round(Math.sqrt(90 - j * j));
    dot(g, x - half, y + j, PAL.bone, half * 2, 1);
    dot(g, x + half - 3, y + j, PAL.ash, 3, 1);
  }
  for (const [a, b, s] of [[-4, -3, 4], [2, 3, 3], [-3, 4, 2]]) dot(g, x + a, y + b, PAL.ash, s, s - 1);
}
