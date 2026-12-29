import { baked, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { STAGE_W } from "@/game/memories/kit";
import { drawBlock, type Tone } from "@/game/memories/town/shapes";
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
  // módulos que cuelgan, una pasarela y las costillas
  if (built > 0.4) {
    for (const [x, w, h] of [[-60, 22, 5], [-22, 14, 8], [14, 26, 6], [58, 12, 7]]) { dot(g, cx + x, deck + DEPTH - 1, PAL.hullVoid, w, h + 1); dot(g, cx + x + 1, deck + DEPTH - 1, PAL.hull, w - 2, h); dot(g, cx + x + 1, deck + DEPTH + h - 3, PAL.hullDark, w - 2, 1); for (let i = 3; i < w - 3; i += 4) dot(g, cx + x + i, deck + DEPTH + 1, PAL.gold, 2, 1); }
    for (let i = -HALF + 6; i < HALF - 6; i += 6) dot(g, cx + i, deck - 3, PAL.hullLight, 1, 3);
    dot(g, cx - HALF + 6, deck - 3, PAL.hullEdge, HALF * 2 - 12, 1);
    for (let i = -HALF + 24; i < HALF - 20; i += 24) for (let j = 11; j < DEPTH - 3; j++) if (Math.abs(i) < halfAt(j) - 4) dot(g, cx + i + (j - 11) * Math.sign(-i) * 0.7, deck + j, PAL.hullLight, 2, 1);
  }
  // juntas de las chapas
  for (let i = -HALF + 18; i < plated - HALF; i += 18) dot(g, cx + i, deck + 2, PAL.hullDark, 1, DEPTH - 9);
}

const TONE: Tone = { body: PAL.hull, hi: PAL.hullLight, lo: PAL.hullDark, edge: PAL.hullEdge, win: PAL.gold, alt: PAL.sparkLight };
/** Qué silueta le toca a cada torre, elegida para que la de al lado sea otra. */
const SHAPES = [41, 7, 18, 3, 29, 12, 24, 5, 33];
const HEAD = 18;
const tower = (i: number) => {
  const [, w, h] = TOWERS[i];
  return baked(`ciudad-torre-${i}`, w + 4, h + HEAD, (g) => {
    dot(g, 1, HEAD - 1, PAL.hullVoid, w + 2, h + 1);
    drawBlock(g, 2, h + HEAD, w, h, TONE, SHAPES[i], 0.72);
    for (let y = HEAD + 12; y < h + HEAD - 6; y += 16) { dot(g, 2, y, PAL.hullEdge, w, 1); dot(g, 2, y + 1, PAL.hullDark, w, 1); }
  });
};

export function drawTowers(g: G, cx: number, deck: number, built: number, t: number) {
  TOWERS.forEach(([x, w, h], i) => {
    const k = span(built, 0.18 + i * 0.075, 0.36 + i * 0.075);
    if (k <= 0) return;
    const up = Math.round(h * k);
    const [l, top] = [cx + x, deck - up];
    const img = tower(i);
    if (k >= 1) {
      g.drawImage(img, Math.round(l - 2), Math.round(deck - h - HEAD));
      if (Math.sin(t * 3 + i) > 0) dot(g, l + w / 2, top - 13, PAL.ember, 1, 1);
      return;
    }
    g.drawImage(img, 0, h + HEAD - up, w + 4, up, Math.round(l - 2), Math.round(top), w + 4, up);
    // el andamio que va adelante de la obra, y el soldador
    for (let a = 0; a <= w; a += 4) dot(g, l + a, top - 8, PAL.hullLight, 1, 8);
    for (const b of [8, 4]) dot(g, l, top - b, PAL.hullLight, w + 1, 1);
    if (Math.sin(t * 21 + i) > 0.1 && Math.sin(t * 1.3 + i * 2) > -0.3) {
      const s = l + 2 + ((t * 5 + i * 7) % (w - 3));
      dot(g, s - 1, top - 2, PAL.sparkLight, 3, 3);
      for (let q = 0; q < 4; q++) dot(g, s + (rand(q + Math.floor(t * 9)) - 0.5) * 9, top + rand(q + 4 + Math.floor(t * 9)) * 9, PAL.gold);
    }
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
  // nubes bajas, iluminadas desde la ciudad
  for (let i = 0; i < 9; i++) {
    const [cx, cy, r] = [rand(i * 3) * STAGE_W, 54 + rand(i * 7) * 108, 26 + rand(i) * 40];
    for (let j = -6; j <= 6; j++) {
      const half = Math.sqrt(Math.max(0, 1 - (j / 7) ** 2)) * r * (0.75 + rand(j + i * 5) * 0.5);
      for (let x = Math.round(cx - half); x < cx + half; x++) if ((x + j * 2) % (j > 1 ? 2 : 4) === 0) dot(g, x, cy + j, cy > 116 ? PAL.stoneLight : j > 1 ? PAL.stone : PAL.hullDark);
    }
  }
});

/** Las filas de edificios, de la más lejana a la más cercana. Cada una se repite sin que se note la costura. */
type Row = { w: number; h: number; tone: Tone; wide: [number, number]; tall: [number, number]; lit: number; haze: string };
const ROWS: Row[] = [
  { w: 520, h: 150, tone: { body: PAL.stoneDark, hi: PAL.stone, lo: PAL.deep, edge: PAL.stone, win: PAL.goldDark, alt: PAL.sparkDark }, wide: [13, 24], tall: [20, 46], lit: 0.42, haze: PAL.stone },
  { w: 560, h: 150, tone: { body: PAL.deep, hi: PAL.stoneDark, lo: PAL.night, edge: PAL.stone, win: PAL.gold, alt: PAL.sparkLight }, wide: [20, 34], tall: [44, 66], lit: 0.4, haze: PAL.stoneDark },
  { w: 780, h: 190, tone: { body: PAL.roadDark, hi: PAL.road, lo: PAL.roadVoid, edge: PAL.roadLight, win: PAL.goldDark, alt: PAL.sparkDark }, wide: [44, 48], tall: [70, 84], lit: 0.2, haze: PAL.road },
];
const row = (n: 0 | 1 | 2) => {
  const R = ROWS[n];
  return baked(`memoria-fila-${n}`, R.w, R.h, (g) => {
    const xs: number[] = [];
    for (let x = 0, i = 0; x < R.w - R.wide[0] * 0.6; i++) { xs.push(x); x += R.wide[0] + rand(i * 3 + n * 40) * R.wide[1] - (rand(i + n) > 0.5 ? 3 : 0) + (rand(i * 7 + n) > 0.8 ? 7 : 0); }
    xs.forEach((x, i) => {
      const w = Math.min((xs[i + 1] ?? R.w) - x + 2, R.w - x);
      drawBlock(g, x, R.h, w, R.tall[0] + rand(i * 5 + 9 + n * 40) * R.tall[1], R.tone, i * 1.7 + n * 23, R.lit);
    });
    // la bruma de la calle les come los pies
    for (let j = 0; j < 40; j++) for (let x = (j * 3) % 4; x < R.w; x += j < 10 ? 2 : j < 22 ? 4 : 8) if ((j + x) % 2 === 0) dot(g, x, R.h - 1 - j, R.haze);
  });
};
/** `shift` es cuánto se corrió; `y`, dónde empieza la fila. */
export function drawRow(g: G, n: 0 | 1 | 2, shift: number, y: number) {
  const img = row(n);
  for (let x = -(((Math.round(shift) % img.width) + img.width) % img.width); x < STAGE_W; x += img.width) g.drawImage(img, x, Math.round(y));
}

/** Aire entre un plano y otro: de `y` para abajo, cada vez más espeso. */
/** El mismo tramado con que se corta la luz. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const veil = (color: string) => baked(`memoria-velo-${color}`, STAGE_W, 100, (g) => {
  for (let j = 0; j < 100; j++) for (let x = 0; x < STAGE_W; x++) {
    if (BAYER[(j % 4) * 4 + (x % 4)] / 16 < (j / 100) * 0.62) dot(g, x, j, color);
  }
});
export function drawVeil(g: G, y: number, color: string, a = 1) {
  g.globalAlpha = a;
  g.drawImage(veil(color), 0, Math.round(y));
  g.globalAlpha = 1;
}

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
