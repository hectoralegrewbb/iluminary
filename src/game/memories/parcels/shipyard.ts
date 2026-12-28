import { baked, span, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/**
 * El astillero de la primera ciudad aérea, siempre atrás. `built` va de 0 a 1 y crece con cada paquete que se
 * entrega: primero las costillas, después las chapas y al final las torres.
 */

const CX = 214;
const DECK = 108;
const HALF = 118;
const TOWERS: [x: number, w: number, h: number][] = [[-96, 14, 20], [-78, 18, 38], [-55, 13, 27], [-38, 22, 58], [-11, 16, 42], [9, 26, 74], [40, 15, 36], [59, 20, 50], [83, 14, 24]];
const CRANES = [{ x: -132, h: 96, jib: 74, s: 0.21 }, { x: 27, h: 118, jib: -66, s: 0.17 }, { x: 136, h: 86, jib: -70, s: 0.26 }];

/** El casco: ancho arriba y angosto abajo. */
const halfAt = (j: number) => HALF - j * 3.4;
const DEPTH = 22;

function drawHull(g: G, built: number) {
  const plated = span(built, 0, 0.55) * HALF * 2;
  for (let j = 0; j < DEPTH; j++) {
    const half = halfAt(j);
    // sin chapa se ve la estructura
    for (let i = -half; i < half; i += 9) dot(g, CX + i, DECK + j, PAL.hullDark, 2, 1);
    if (j % 7 === 0) dot(g, CX - half, DECK + j, PAL.hullDark, half * 2, 1);
    const to = Math.min(half, plated - HALF);
    if (to > -half) dot(g, CX - half, DECK + j, j < 2 ? PAL.hullEdge : j < 5 ? PAL.hullLight : j > DEPTH - 4 ? PAL.hullDark : PAL.hull, to + half, 1);
  }
  for (let i = -HALF + 12; i < Math.min(HALF - 8, plated - HALF - 4); i += 12) dot(g, CX + i, DECK + 8, rand(i) > 0.4 ? PAL.gold : PAL.sparkLight, 5, 2);
  // juntas de las chapas
  for (let i = -HALF + 18; i < plated - HALF; i += 18) dot(g, CX + i, DECK + 2, PAL.hullDark, 1, DEPTH - 9);
}

function drawTowers(g: G, built: number, t: number) {
  TOWERS.forEach(([x, w, h], i) => {
    const k = span(built, 0.18 + i * 0.075, 0.36 + i * 0.075);
    if (k <= 0) return;
    const up = Math.round(h * k);
    const [l, top] = [CX + x, DECK - up];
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

function drawCranes(g: G, t: number) {
  for (const c of CRANES) {
    const x = CX + c.x;
    const top = DECK + 40 - c.h - 40;
    for (let y = top; y < DECK + 60; y += 4) {
      dot(g, x, y, PAL.lineDark, 1, 4);
      dot(g, x + 4, y, PAL.lineDark, 1, 4);
      dot(g, x + ((y / 4) % 2 ? 1 : 3), y + 1, PAL.lineDark, 1, 2);
    }
    const way = Math.sign(c.jib);
    dot(g, way > 0 ? x - 16 : x + c.jib, top, PAL.line, Math.abs(c.jib) + 20, 1);
    dot(g, way > 0 ? x - 16 : x + c.jib, top + 3, PAL.lineDark, Math.abs(c.jib) + 20, 1);
    dot(g, x - way * 16, top + 2, PAL.metalDark, 6, 6);
    dot(g, x, top - 5, PAL.line, 4, 5);
    if (Math.sin(t * 2.4 + c.x) > 0) dot(g, x + 1, top - 7, PAL.ember, 2, 2);
    // el carro va y viene con una viga
    const run = (Math.sin(t * c.s * 2 + c.x) * 0.5 + 0.5) * 0.7 + 0.25;
    const hx = x + c.jib * run;
    const drop = 14 + (Math.sin(t * c.s * 3 + c.h) * 0.5 + 0.5) * 22;
    dot(g, hx, top + 3, PAL.metalLight, 1, drop);
    const sway = Math.round(Math.sin(t * 1.2 + c.x) * 1.5);
    dot(g, hx - 9 + sway, top + 3 + drop, PAL.hullEdge, 19, 2);
    dot(g, hx - 9 + sway, top + 5 + drop, PAL.hull, 19, 1);
  }
}

/** Las torres que lo sostienen desde el piso, con montacargas. */
function drawLegs(g: G, t: number) {
  for (const k of [-84, -30, 30, 84]) {
    for (const s of [-6, 6]) dot(g, CX + k + s, DECK + DEPTH - 10, PAL.hullDeep, 3, 150);
    for (let j = 0; j < 140; j += 9) dot(g, CX + k - 6, DECK + DEPTH + j, PAL.hullDeep, 14, 1);
    const y = DECK + DEPTH + 60 - ((t * 9 + k * 3) % 70);
    if (y > DECK + DEPTH - 2) dot(g, CX + k - 3, y, PAL.line, 7, 5);
  }
}

const horizon = () => baked("memoria-cielo", STAGE_W, 260, (g) => {
  const rows: [number, string][] = [[0, PAL.hullVoid], [36, PAL.hullDeep], [78, PAL.hullDark], [116, PAL.stone], [146, PAL.stoneLight], [176, PAL.room]];
  rows.forEach(([y, c], i) => {
    const to = rows[i + 1]?.[0] ?? 260;
    dot(g, 0, y, c, STAGE_W, to - y);
    // tramado en la unión, como la luz del juego
    for (let j = 1; j < 9; j++) for (let x = (j * 3) % 4; x < STAGE_W; x += j < 3 ? 2 : j < 6 ? 4 : 8) if (i) dot(g, x, y - j, c);
  });
});

/** Dos filas de edificios lejanos con las ventanas prendidas. */
const skyline = (row: 0 | 1) => baked(`memoria-linea-${row}`, 520, 150, (g) => {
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

export function drawShipyard(g: G, camX: number, camY: number, built: number, t: number) {
  g.drawImage(horizon(), 0, -Math.round(camY * 0.2));
  for (let i = 0; i < 46; i++) if (Math.sin(t * (0.6 + rand(i)) + i) > -0.2) dot(g, (rand(i + 3) * 300 - camX * 0.04 + 300) % 300, rand(i + 70) * 80 - camY * 0.2, rand(i) > 0.8 ? PAL.bone : PAL.hullLight);
  // la luna, entera: todavía no hay nada que la tape
  const [mx, my] = [Math.round(64 - camX * 0.05), Math.round(40 - camY * 0.12)];
  for (let j = -9; j <= 9; j++) {
    const half = Math.round(Math.sqrt(90 - j * j));
    dot(g, mx - half, my + j, PAL.bone, half * 2, 1);
    dot(g, mx + half - 3, my + j, PAL.ash, 3, 1);
  }
  for (const [x, y, s] of [[-4, -3, 4], [2, 3, 3], [-3, 4, 2]]) dot(g, mx + x, my + y, PAL.ash, s, s - 1);
  g.save();
  g.translate(-Math.round(camX * 0.2), -Math.round(camY * 0.3));
  g.drawImage(skyline(0), 0, 34);
  drawLegs(g, t);
  drawHull(g, built);
  drawTowers(g, built, t);
  drawCranes(g, t);
  // los que llevan piezas, de a puntitos
  for (let i = 0; i < 7; i++) {
    const k = (t * (0.03 + rand(i) * 0.03) + rand(i + 8)) % 1;
    const [x, y] = [-20 + k * 480, 40 + rand(i + 2) * 70 + Math.sin(t + i) * 4];
    dot(g, i % 2 ? x : 440 - x, y, Math.sin(t * 6 + i) > 0 ? PAL.ember : PAL.metalLight, 2, 1);
  }
  g.restore();
  g.drawImage(skyline(1), -Math.round(camX * 0.45), STAGE_H - 14 - Math.round(camY * 0.5));
}
