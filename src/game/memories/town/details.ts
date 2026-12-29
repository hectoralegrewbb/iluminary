import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Slab, Tower } from "@/game/memories/town/facade";
import type { Material } from "@/game/memories/town/walls";
import { PAL } from "@/game/palette";

/** Remates, murales pintados, escaleras de incendio, bajadas de agua y enredaderas secas. */

type Crown = (g: G, t: Tower) => void;
const shadow = (g: G, t: Tower, y: number) => { for (let j = 0; j < 5; j++) { g.globalAlpha = 0.5 - j * 0.09; dot(g, t.x, y + j, PAL.void, t.w, 1); } g.globalAlpha = 1; };

/** Todo adentro del cuerpo: el borde de arriba es por donde se camina o se choca. */
const CROWNS: Record<Material, Crown> = {
  brick: (g, { x, w, top, paint: p }) => {
    dot(g, x, top, p.trim, w, 2);
    dot(g, x, top + 2, p.hi, w, 2);
    dot(g, x, top + 4, p.trim, w, 1);
    for (let i = 3; i < w - 3; i += 7) { dot(g, x + i, top + 5, p.trim, 3, 3); dot(g, x + i + 1, top + 8, p.trim, 1, 1); }
    shadow(g, { x, w, top, paint: p, seed: 0 }, top + 6);
  },
  stucco: (g, t) => {
    const { x, w, top, paint: p } = t;
    // baranda de columnitas
    dot(g, x, top, p.trim, w, 2);
    dot(g, x, top + 2, p.lo, w, 5);
    for (let i = 2; i < w - 2; i += 5) { dot(g, x + i, top + 2, p.trim, 2, 5); dot(g, x + i - 0, top + 4, p.hi, 3, 1); }
    dot(g, x, top + 7, p.trim, w, 2);
    dot(g, x, top + 9, p.hi, w, 1);
    shadow(g, t, top + 10);
  },
  panel: (g, t) => {
    const { x, w, top, paint: p } = t;
    dot(g, x, top, p.hi, w, 1);
    dot(g, x, top + 1, p.wall, w, 6);
    for (let i = 8; i < w; i += 16) dot(g, x + i, top + 2, p.lo, 5, 3);
    dot(g, x, top + 7, PAL.void, w, 1);
    shadow(g, t, top + 8);
  },
  glass: (g, t) => {
    const { x, w, top, paint: p } = t;
    dot(g, x, top, p.trim, w, 1);
    dot(g, x, top + 1, p.wall, w, 8);
    dot(g, x, top + 8, p.trim, w, 1);
    // un letrero de luz con barritas, sin letras
    const lit = (t.dim ?? 0) < 0.9 && !t.ruin;
    for (let i = 0; i < 7; i++) dot(g, x + 8 + i * 5, top + 3, lit ? PAL.sparkLight : p.lo, 3, i % 3 ? 3 : 4);
    shadow(g, t, top + 9);
  },
  deco: (g, t) => {
    const { x, w, top, paint: p } = t;
    dot(g, x, top, p.trim, w, 1);
    dot(g, x, top + 1, p.hi, w, 9);
    for (let i = 0; i < w; i++) { const v = Math.abs((i % 12) - 6); dot(g, x + i, top + 2 + v, p.lo); dot(g, x + i, top + 4 + Math.min(5, v), p.trim); }
    dot(g, x, top + 10, p.trim, w, 1);
    shadow(g, t, top + 11);
  },
  works: (g, t) => {
    const { x, w, top } = t;
    dot(g, x, top, PAL.metalLight, w, 1);
    dot(g, x, top + 1, PAL.metalDark, w, 6);
    dot(g, x, top + 7, PAL.metal, w, 1);
    for (let i = 0; i < w - 6; i++) { const v = i % 12; dot(g, x + 3 + i, top + 1 + (v < 6 ? v : 11 - v), PAL.metal); }
    shadow(g, t, top + 8);
  },
};
export const drawCrown = (g: G, t: Tower, m: Material) => CROWNS[m](g, t);

/** Lo que asoma del techo. Solo en las calles donde no se vuela por arriba. */
export function drawRoofline(g: G, t: Tower) {
  const { x, w, top, paint: p, seed } = t;
  const kind = Math.floor(rand(seed * 5.1) * 6);
  const c = x + Math.round(w * (0.2 + rand(seed) * 0.45));
  const slab = (a: number, y: number, sw: number, h: number) => { dot(g, a - 1, y - 1, PAL.void, sw + 2, h + 1); dot(g, a, y, p.wall, sw, h); dot(g, a, y, p.hi, sw, 1); dot(g, a, y, p.hi, 1, h); dot(g, a + sw - 2, y, p.lo, 2, h); };
  if (kind === 0) {
    // mansarda con buhardillas
    for (let j = 0; j < 17; j++) { dot(g, x + 3 + (17 - j) * 0.5, top - 17 + j, j % 3 ? PAL.roof : PAL.roofDark, w - 6 - (17 - j), 1); }
    dot(g, x + 11, top - 18, p.trim, w - 22, 1);
    for (let i = 16; i < w - 18; i += 26) { slab(x + i, top - 13, 9, 13); dot(g, x + i + 2, top - 10, PAL.night, 5, 7); dot(g, x + i - 1, top - 15, p.trim, 11, 2); }
  }
  if (kind === 1) { slab(c, top - 15, 20, 15); dot(g, c + 6, top - 10, PAL.void, 6, 10); dot(g, c + 24, top - 22, PAL.metalDark, 1, 22); dot(g, c + 20, top - 20, PAL.metal, 9, 1); dot(g, c + 21, top - 16, PAL.metal, 7, 1); }
  if (kind === 2) for (const [a, h] of [[0, 20], [9, 14], [Math.round(w * 0.3), 17]]) { slab(c + a, top - h, 6, h); dot(g, c + a - 1, top - h, p.trim, 8, 2); }
  if (kind === 3) {
    // un cartel viejo sobre su estructura
    const sw = Math.min(56, w - 24);
    for (let i = 4; i < sw; i += 12) dot(g, x + 12 + i, top - 12, PAL.metalDark, 1, 12);
    dot(g, x + 11, top - 33, PAL.void, sw + 2, 23);
    dot(g, x + 12, top - 32, PAL.metalDark, sw, 21);
    dot(g, x + 14, top - 30, PAL.paintDark, sw - 4, 17);
    dot(g, x + 18, top - 26, PAL.creamDark, 9, 9);
    dot(g, x + 20, top - 24, PAL.goldDark, 5, 5);
    for (let i = 0; i < 3; i++) dot(g, x + 31, top - 26 + i * 4, PAL.creamDark, sw - 28 - i * 5, 2);
  }
  if (kind === 4) {
    // galpón de dientes de sierra
    for (let i = 4; i < w - 20; i += 18) for (let j = 0; j < 11; j++) { dot(g, x + i + j * 1.5, top - 11 + j, p.wall, 17 - j * 1.5, 1); dot(g, x + i + j * 1.5, top - 11 + j, p.hi, 2, 1); dot(g, x + i + 16, top - 11 + j, PAL.night, 1, 1); }
  }
  if (kind === 5) {
    slab(c, top - 9, 26, 9);
    for (let j = 0; j <= 12; j++) { const half = Math.round(Math.sqrt(144 - j * j)); dot(g, c + 13 - half, top - 9 - j, j % 4 ? PAL.kioskDark : PAL.kiosk, half * 2, 1); dot(g, c + 13 - half, top - 9 - j, p.trim, 1, 1); }
    dot(g, c + 13, top - 28, p.trim, 1, 7);
  }
}

/** Un mural gastado en la pared ciega. Le quita lugar a las ventanas. */
export function muralOf(t: Tower, ground: number, m: Material): Slab | null {
  if (t.w < 96 || ground - t.top < 100 || (m !== "brick" && m !== "panel" && m !== "stucco") || rand(t.seed * 2.9) > 0.46) return null;
  const h = Math.min(74, Math.round((ground - t.top) * 0.5));
  return { x: t.x + (rand(t.seed) > 0.5 ? 10 : t.w - 58), y: t.top + 16, w: 48, h };
}
export function drawMural(g: G, b: Slab, seed: number) {
  const kind = Math.floor(rand(seed * 8.3) * 4);
  const [back, ink, pop] = [[PAL.creamDark, PAL.paintDark, PAL.gold], [PAL.kioskDark, PAL.cream, PAL.gold], [PAL.goldDark, PAL.roomDark, PAL.cream], [PAL.sparkDark, PAL.cream, PAL.paint]][kind];
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  g.globalAlpha = 0.62;
  dot(g, b.x, b.y, back, b.w, b.h);
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h * 0.42];
  const ball = (x: number, y: number, r: number, c: string) => { for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); dot(g, x - half, y + j, c, half * 2, 1); } };
  if (kind === 0) {
    // una lámpara: "luz para todos", sin decirlo
    for (let i = 0; i < 12; i++) for (let r = 17; r < 26; r += 2) dot(g, cx + Math.cos((i / 12) * 6.283) * r, cy + Math.sin((i / 12) * 6.283) * r, pop, 2, 2);
    ball(cx, cy, 13, pop);
    dot(g, cx - 5, cy + 12, ink, 10, 7);
  }
  if (kind === 1) {
    // un tren y su humo
    dot(g, b.x + 6, cy, ink, 30, 13);
    dot(g, b.x + 26, cy - 8, ink, 10, 8);
    dot(g, b.x + 10, cy - 7, ink, 5, 7);
    for (let i = 0; i < 4; i++) ball(b.x + 12 + i * 7, cy - 13 - i * 2, 3 + i, pop);
    for (let i = 0; i < 3; i++) ball(b.x + 12 + i * 10, cy + 15, 4, ink);
  }
  if (kind === 2) {
    // un pájaro
    for (let i = 0; i < 18; i++) { dot(g, cx - 18 + i, cy + 6 - i * 0.7, ink, 3, 5); dot(g, cx + 18 - i, cy + 6 - i * 0.7, ink, 3, 5); }
    ball(cx, cy - 6, 5, pop);
  }
  if (kind === 3) {
    // el barrio con su sol
    ball(cx + 8, cy - 4, 11, pop);
    [18, 28, 14, 22, 32].forEach((h, i) => dot(g, b.x + i * 10, b.y + b.h - h - 12, i % 2 ? ink : back, 9, h));
  }
  for (const [j, w] of [[14, 0.8], [8, 0.55]]) dot(g, cx - (b.w * w) / 2, b.y + b.h - j, ink, b.w * w, 3);
  g.globalAlpha = 1;
  // lo que se fue borrando
  for (let i = 0; i < b.w * b.h * 0.05; i++) { g.globalAlpha = 0.5; dot(g, b.x + rand(i + seed) * b.w, b.y + rand(i * 3 + seed) * b.h, i % 2 ? PAL.void : PAL.stone, 1 + (i % 3), 1); }
  g.restore();
}

/** Escalera de incendio en zigzag, delante de una columna de ventanas. */
function drawEscape(g: G, x: number, top: number, bottom: number, step: number) {
  for (let y = top, k = 0; y < bottom; y += step, k++) {
    dot(g, x, y, PAL.void, 26, 3);
    dot(g, x, y, PAL.metalDark, 26, 1);
    for (let i = 0; i < 26; i += 3) dot(g, x + i, y - 7, PAL.metalDark, 1, 7);
    dot(g, x, y - 8, PAL.metal, 26, 1);
    if (y + step < bottom) for (let j = 0; j < step; j++) { const a = k % 2 ? 23 - (j / step) * 20 : 3 + (j / step) * 20; dot(g, x + a, y + j, PAL.metalDark, 2, 1); if (j % 3 === 0) dot(g, x + a - 1, y + j, PAL.metal, 4, 1); }
  }
}

export function drawDetails(g: G, t: Tower, m: Material, ground: number) {
  const { x, w, top, seed } = t;
  const bottom = ground - 28;
  const r = (n: number) => rand(seed * 3.7 + n);
  if (m !== "glass") {
    // la bajada de agua
    const px = r(1) > 0.5 ? x + 3 : x + w - 7;
    dot(g, px - 1, top + 10, PAL.void, 5, bottom - top);
    dot(g, px, top + 10, PAL.metalDark, 3, bottom - top);
    dot(g, px, top + 10, PAL.metal, 1, bottom - top);
    dot(g, px - 1, top + 9, PAL.metal, 5, 3);
    for (let y = top + 28; y < bottom; y += 26) dot(g, px - 1, y, PAL.metal, 5, 2);
  }
  if (t.roof && (m === "brick" || m === "works" || m === "panel") && r(2) > 0.35 && w > 70) drawEscape(g, x + Math.round((w - 40) * r(3)) + 8, top + 42, bottom, m === "brick" ? 24 : m === "panel" ? 22 : 30);
  // enredadera seca que cae de la terraza
  if (r(4) > 0.55) {
    const from = x + 8 + r(5) * (w - 40);
    for (let i = 0; i < 22; i++) {
      let vx = from + i * 1.4;
      const len = (18 + rand(i + seed) * 46) * (1 - Math.abs(i / 22 - 0.5));
      for (let j = 0; j < len; j++) { vx += (rand(i * 5 + j) - 0.5) * 0.9; dot(g, vx, top + 8 + j, rand(i + j) > 0.7 ? PAL.barkLight : PAL.bark, rand(j + i * 3) > 0.7 ? 2 : 1, 1); }
    }
  }
  // cables que cuelgan de lado a lado
  if (r(6) > 0.4) for (const k of [0, 5]) for (let i = 0; i < w; i++) dot(g, x + i, top + 34 + k + r(7) * 30 + Math.sin((i / w) * Math.PI) * (5 + k), PAL.void);
}
