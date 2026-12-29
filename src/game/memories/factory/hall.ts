import { baked, type G } from "@/game/cutKit";
import { box, gear, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import { drawText } from "@/game/font";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/** Las naves de la fábrica, tramo por tramo entre columnas, y por los vanos la fundición apagada. */

const DARK: Metal = [PAL.hullLight, PAL.hull, PAL.hullDark];
type Bay = (g: G, x: number, y: number, w: number, h: number, n: number) => void;

const plates = (g: G, x: number, y: number, w: number, h: number, n: number) => {
  for (let j = 0; j < h; j += 26) for (let i = 0; i < w; i += 32) {
    const r = rand(i * 0.7 + j + n * 9);
    dot(g, x + i, y + j, r > 0.75 ? PAL.hullDark : r > 0.3 ? PAL.hullDeep : PAL.hullVoid, Math.min(31, w - i), 25);
    dot(g, x + i, y + j, PAL.hull, Math.min(31, w - i), 1);
    for (const [a, b] of [[2, 3], [28, 3], [2, 22], [28, 22]]) if (i + a < w) dot(g, x + i + a, y + j + b, PAL.hull);
    if (r > 0.88) for (let k = 0; k < 14; k++) dot(g, x + i + 6 + (k % 3), y + j + 4 + k, PAL.rust);
  }
};

const BAYS: Bay[] = [
  // un número enorme pintado en la chapa
  (g, x, y, w, h, n) => {
    plates(g, x, y, w, h, n);
    g.globalAlpha = 0.55;
    drawText(g, String((n * 7) % 9 + 1), Math.round(x + w / 2 - 20), Math.round(y + h / 2 - 24), PAL.hullLight, 9);
    g.globalAlpha = 1;
    for (let i = 0; i < 50; i++) dot(g, x + w / 2 - 22 + rand(i + n) * 46, y + h / 2 - 26 + rand(i * 3 + n) * 50, PAL.hullDeep, 2, 1 + (i % 3));
  },
  // ventanal a la fundición
  (g, x, y, w, h, n) => {
    plates(g, x, y, w, h, n);
    const [wx, wy, ww, wh] = [x + 10, y + 14, w - 20, h - 40];
    dot(g, wx - 2, wy - 2, PAL.hullLight, ww + 4, wh + 4);
    g.clearRect(wx, wy, ww, wh);
    for (let i = 0; i < ww; i += 16) for (let j = 0; j < wh; j += 14) if (rand(i + j * 3 + n) > 0.6) { g.globalAlpha = rand(i + j) > 0.5 ? 0.75 : 0.35; dot(g, wx + i, wy + j, PAL.hullDark, 16, 14); g.globalAlpha = 1; }
    for (let i = 0; i < ww; i += 16) dot(g, wx + i, wy, PAL.hull, 2, wh);
    for (let j = 0; j < wh; j += 14) dot(g, wx, wy + j, PAL.hull, ww, 2);
  },
  // tableros con relojes y llaves
  (g, x, y, w, h, n) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    for (let i = 6; i < w - 26; i += 30) for (let j = 12; j < h - 40; j += 46) {
      box(g, x + i, y + j, 26, 40, DARK, 0.05);
      const k = Math.floor(rand(i + j + n) * 3);
      if (k === 0) for (const [a, b] of [[7, 9], [18, 9], [7, 21], [18, 21]]) { for (let q = 0; q < 8; q++) dot(g, x + i + a + Math.cos(q * 0.785) * 4, y + j + b + Math.sin(q * 0.785) * 4, PAL.hullEdge); dot(g, x + i + a, y + j + b - 2, PAL.roseDark, 1, 3); }
      if (k === 1) { dot(g, x + i + 4, y + j + 5, PAL.night, 18, 12); dot(g, x + i + 5, y + j + 14, PAL.sparkDark, 16, 1); for (let q = 0; q < 5; q++) dot(g, x + i + 5 + q * 4, y + j + 22, q % 2 ? PAL.goldDark : PAL.stone, 2, 8); }
      if (k === 2) for (let q = 0; q < 6; q++) dot(g, x + i + 4, y + j + 5 + q * 5, PAL.hullDark, 18, 3);
    }
    dot(g, x, y + h - 22, PAL.metalDark, w, 2);
  },
  // órgano de caños
  (g, x, y, w, h, n) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    for (let i = 4; i < w - 8; ) {
      const pw = 6 + Math.floor(rand(i + n) * 9);
      const c = rand(i * 3 + n);
      const M: Metal = c > 0.74 ? [PAL.rustLight, PAL.rust, PAL.brick] : c > 0.4 ? DARK : [PAL.hull, PAL.hullDark, PAL.hullDeep];
      dot(g, x + i - 1, y, PAL.void, pw + 2, h);
      dot(g, x + i, y, M[1], pw, h);
      dot(g, x + i + 1, y, M[0], 1, h);
      dot(g, x + i + pw - 2, y, M[2], 2, h);
      for (let j = 14 + rand(i) * 30; j < h; j += 40) { dot(g, x + i - 1, y + j, M[0], pw + 2, 2); dot(g, x + i - 1, y + j + 2, PAL.void, pw + 2, 1); }
      if (c < 0.3) { const vy = y + h * 0.4 + c * 60; gear(g, x + i + pw / 2, vy, 5, [PAL.paint, PAL.paintDark, PAL.roomDark]); }
      i += pw + 2 + Math.floor(rand(i * 7) * 5);
    }
  },
  // pared vieja de ladrillo con un arco abierto
  (g, x, y, w, h) => {
    dot(g, x, y, PAL.roomDark, w, h);
    for (let j = 0; j < h; j += 5) for (let i = (j / 5) % 2 ? 0 : 5; i < w; i += 10) { const r = rand(i * 3 + j); dot(g, x + i, y + j, r > 0.7 ? PAL.brick : r > 0.4 ? PAL.room : PAL.roomDeep, Math.min(9, w - i), 4); }
    const [cx, r] = [x + w / 2, Math.min(34, w / 2 - 10)];
    for (let j = 0; j < h - 24; j++) {
      const half = j < r ? Math.sqrt(r * r - (r - j) ** 2) : r;
      dot(g, cx - half - 4, y + 14 + j, PAL.cobbleLight, half * 2 + 8, 1);
      g.clearRect(Math.round(cx - half), Math.round(y + 14 + j), Math.round(half * 2), 1);
    }
    for (let k = 0; k < 6; k++) dot(g, cx - r + 4 + k * 11, y + 14 + r * 0.6, PAL.metalDark, 2, h);
  },
  // estanterías con repuestos: cabezas, brazos y ruedas
  (g, x, y, w, h, n) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    for (let j = 24; j < h - 8; j += 27) {
      dot(g, x + 4, y + j, PAL.metalDark, w - 8, 3);
      dot(g, x + 4, y + j, PAL.metal, w - 8, 1);
      for (let i = 8; i < w - 18; i += 16) {
        const k = Math.floor(rand(i * 3 + j + n) * 5);
        if (k === 0) { box(g, x + i, y + j - 9, 11, 9, [PAL.metal, PAL.metalDark, PAL.stoneDark], 0.06); dot(g, x + i + 2, y + j - 7, PAL.night, 7, 4); }
        if (k === 1) { dot(g, x + i + 2, y + j - 14, PAL.metalDark, 3, 14); dot(g, x + i, y + j - 15, PAL.metal, 7, 3); }
        if (k === 2) gear(g, x + i + 5, y + j - 6, 5, DARK);
        if (k === 3) { box(g, x + i, y + j - 12, 13, 12, [PAL.wood, PAL.woodDark, PAL.roomDark], 0); dot(g, x + i + 5, y + j - 11, PAL.creamDark, 2, 10); }
      }
    }
    for (const s of [2, w - 6]) dot(g, x + s, y, PAL.metalDark, 4, h);
  },
];

/** Pinta `[x, w)` entre `y0` e `y1`. Los vanos quedan transparentes: atrás va `drawFoundry`. */
export function drawHall(g: G, from: number, to: number, y0: number, y1: number, seed: number) {
  const h = y1 - y0;
  for (let x = from, n = 0; x < to; n++) {
    const w = Math.min(to - x, 96 + Math.floor(rand(n * 5 + seed) * 58));
    g.save();
    g.beginPath();
    g.rect(x, y0, w, h);
    g.clip();
    BAYS[(n * 5 + seed) % BAYS.length](g, x, y0, w, h, n + seed);
    g.restore();
    // la columna que separa
    dot(g, x - 6, y0, PAL.void, 13, h);
    dot(g, x - 5, y0, PAL.hull, 11, h);
    dot(g, x - 5, y0, PAL.hullLight, 2, h);
    dot(g, x - 1, y0, PAL.hullDark, 3, h);
    for (let j = 5; j < h; j += 9) { dot(g, x - 4, y0 + j, PAL.hullEdge); dot(g, x + 3, y0 + j, PAL.hullLight); }
    x += w;
  }
  // viga reticulada arriba y franja de aviso gastada abajo
  dot(g, from, y0, PAL.void, to - from, 12);
  for (let i = from; i < to; i++) { const v = (i - from) % 20; dot(g, i, y0 + 2 + (v < 10 ? v : 19 - v) * 0.8, PAL.hullLight); }
  dot(g, from, y0 + 1, PAL.hullLight, to - from, 1);
  dot(g, from, y0 + 11, PAL.hullLight, to - from, 1);
  for (let i = from; i < to; i += 2) if (rand(i + seed) > 0.25) for (let j = 0; j < 5; j++) dot(g, i, y1 - 6 + j, (i + j) % 14 < 7 ? PAL.lineDark : PAL.void, 2, 1);
}

const W = 640;
const foundry = () => baked("fabrica-fundicion", W, STAGE_H + 60, (g) => {
  const H = STAGE_H + 60;
  dot(g, 0, 0, PAL.hullVoid, W, H);
  // un resplandor que no se termina de apagar
  for (const [y, c] of [[70, PAL.hullDeep], [112, PAL.roomDeep], [142, PAL.roomDark], [172, PAL.emberDeep]] as const) {
    dot(g, 0, y, c, W, H);
    for (let j = 1; j < 12; j++) for (let x = (j * 3) % 4; x < W; x += j < 5 ? 2 : 4) dot(g, x, y - j, c);
  }
  for (let i = 0; i < 6; i++) gear(g, 50 + i * 108, 60 + (i % 3) * 34, 24 + (i % 2) * 14, [PAL.hullDark, PAL.night, PAL.hullVoid]);
  // crisoles, chimeneas y cápsulas colgadas en fila
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 128;
    dot(g, x, 96, PAL.night, 46, H);
    dot(g, x - 4, 92, PAL.hullDark, 54, 5);
    dot(g, x + 8, 100, i % 2 ? PAL.emberDark : PAL.emberDeep, 30, 5);
    dot(g, x + 12, 101, i % 2 ? PAL.ember : PAL.emberDark, 22, 2);
    for (const s of [6, 34]) dot(g, x + s, 0, PAL.night, 3, 92);
    dot(g, x + 74, 40, PAL.night, 18, H);
    dot(g, x + 72, 36, PAL.hullDark, 22, 4);
  }
  for (let i = 0; i < 16; i++) { const x = 6 + i * 40; dot(g, x + 5, 0, PAL.hullDark, 1, 24 + (i % 3) * 8); dot(g, x, 24 + (i % 3) * 8, PAL.night, 12, 17); dot(g, x, 24 + (i % 3) * 8, PAL.hullDark, 12, 2); dot(g, x + 3, 30 + (i % 3) * 8, PAL.hullDeep, 6, 7); }
});
export function drawFoundry(g: G, camX: number, camY: number) {
  const img = foundry();
  for (let x = -(Math.round(camX * 0.45) % W); x < STAGE_W; x += W) g.drawImage(img, x, -Math.round(camY * 0.3));
}
