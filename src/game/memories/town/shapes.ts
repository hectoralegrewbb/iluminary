import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";

/** Edificios de lejos: nueve siluetas y cuatro maneras de tener ventanas. Los usan el horizonte y las ciudades aéreas. */

export type Tone = { body: string; hi: string; lo: string; edge: string; win: string; alt: string };

/** Sombra pareja que se gasta hacia la izquierda, con trama. */
function shade(g: G, x: number, y: number, w: number, h: number, c: string) {
  const from = Math.floor(w * 0.62);
  for (let j = 0; j < h; j++) {
    dot(g, x + from + 2 + (j % 2), y + j, c, w - from - 2 - (j % 2), 1);
    if (j % 2) dot(g, x + from - 1, y + j, c);
  }
}
function slab(g: G, x: number, y: number, w: number, h: number, t: Tone) {
  if (w < 1 || h < 1) return;
  dot(g, x, y, t.body, w, h);
  if (w > 6) shade(g, x, y, w, h, t.lo);
  dot(g, x, y, t.hi, 1, h);
  dot(g, x, y, t.edge, w, 1);
}

function windows(g: G, x: number, y: number, w: number, h: number, t: Tone, seed: number, lit: number) {
  const kind = Math.floor(rand(seed * 7.7) * 4);
  const on = (n: number) => rand(n * 1.37 + seed * 11) < lit;
  const color = (n: number) => (rand(n + seed * 3) > 0.8 ? t.alt : t.win);
  if (kind === 0) for (let a = 3; a < w - 3; a += 4) for (let b = 4; b < h - 2; b += 5) { if (on(a * 5 + b)) dot(g, x + a, y + b, color(a + b), 2, 2); }
  if (kind === 1) for (let a = 3; a < w - 2; a += 3) for (let b = 4; b < h - 4; b += 7) { if (on(a * 3 + b)) dot(g, x + a, y + b, color(a * b), 1, 4); }
  if (kind === 2) for (let b = 4; b < h - 2; b += 4) for (let a = 2; a < w - 5; a += 6) { if (on(b * 7 + a)) dot(g, x + a, y + b, color(b), 5, 1); }
  if (kind === 3) for (let a = 2; a < w - 2; a += 3) for (let b = 3; b < h - 2; b += 4) { if (rand(a * 9 + b + seed) < lit * 0.62) dot(g, x + a, y + b, color(a), 1, 2); }
}

/** `base` es el piso y `h`, el alto del cuerpo; el remate suma hasta unos 16 más. */
export function drawBlock(g: G, x: number, base: number, w: number, h: number, t: Tone, seed: number, lit = 0.5) {
  x = Math.round(x);
  w = Math.round(w);
  h = Math.round(h);
  const y = Math.round(base) - h;
  const kind = Math.floor(rand(seed * 3.3 + 0.7) * 9);
  const mid = x + Math.floor(w / 2);
  if (kind === 8 && w > 16) {
    // dos torres con un puente
    const a = Math.floor(w * 0.4);
    slab(g, x, y, a, h, t);
    slab(g, x + w - a, y + Math.round(h * 0.16), a, h - Math.round(h * 0.16), t);
    dot(g, x + a, y + Math.round(h * 0.42), t.body, w - a * 2, 4);
    dot(g, x + a, y + Math.round(h * 0.42), t.edge, w - a * 2, 1);
    windows(g, x, y, a, h, t, seed, lit);
    windows(g, x + w - a, y + Math.round(h * 0.16), a, h - Math.round(h * 0.16), t, seed + 1, lit);
    return;
  }
  slab(g, x, y, w, h, t);
  windows(g, x, y, w, h, t, seed, lit);
  if (kind === 0) {
    // tanque de agua sobre patas
    const c = x + 3 + Math.floor(rand(seed) * Math.max(1, w - 12));
    dot(g, c, y - 7, t.body, 6, 5);
    dot(g, c, y - 7, t.edge, 6, 1);
    dot(g, c + 2, y - 9, t.body, 2, 2);
    for (const s of [0, 5]) dot(g, c + s, y - 2, t.body, 1, 2);
  }
  if (kind === 1) {
    const [a, b] = [Math.round(w * 0.66), Math.round(w * 0.34)];
    slab(g, mid - Math.floor(a / 2), y - 6, a, 6, t);
    slab(g, mid - Math.floor(b / 2), y - 12, b, 6, t);
    dot(g, mid, y - 16, t.edge, 1, 4);
  }
  if (kind === 2) {
    const up = Math.min(10, Math.round(w * 0.45));
    for (let j = 0; j < up; j++) { const half = Math.round(((j + 1) / up) * (w / 2)); dot(g, mid - half, y - up + j, t.body, half * 2, 1); dot(g, mid - half, y - up + j, t.edge, 1, 1); }
    dot(g, x + Math.round(w * 0.7), y - up, t.body, 3, up - 1);
  }
  if (kind === 3) {
    const r = Math.min(8, Math.floor(w / 2) - 1);
    for (let j = 0; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); dot(g, mid - half, y - j, t.body, half * 2, 1); dot(g, mid - half, y - j, t.edge, 2, 1); }
    dot(g, mid, y - r - 5, t.edge, 1, 5);
  }
  if (kind === 4) {
    const a = Math.max(3, Math.round(w * 0.3));
    slab(g, mid - Math.floor(a / 2), y - 8, a, 8, t);
    dot(g, mid, y - 16, t.edge, 1, 8);
  }
  if (kind === 5) for (const [k, up] of [[0.18, 13], [0.42, 9]]) {
    const c = x + Math.round(w * k);
    dot(g, c, y - up, t.body, 4, up);
    dot(g, c, y - up, t.edge, 4, 1);
    dot(g, c, y - up + 3, t.lo, 4, 1);
  }
  if (kind === 6) for (let j = 0; j < 9; j++) { const from = Math.round((j / 9) * w); dot(g, x + from, y - 9 + (9 - j) - 1, t.body, w - from, 1); dot(g, x + from, y - j - 1, t.edge, Math.ceil(w / 9), 1); }
  if (kind === 7) {
    for (const [k, up] of [[0.25, 7], [0.5, 12], [0.7, 5]]) dot(g, x + Math.round(w * k), y - up, t.edge, 1, up);
    dot(g, x + Math.round(w * 0.5) - 2, y - 9, t.edge, 5, 1);
    dot(g, x + 2, y - 3, t.body, Math.round(w * 0.3), 3);
  }
}
