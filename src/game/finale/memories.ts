import type { G } from "@/game/cutKit";
import { createDrawnStage, type LitPlace } from "@/game/finale/litPlace";
import { dot, rand } from "@/game/decor/kit";
import { drawFlower } from "@/game/finale/valley";
import { drawBody, drawHand, drawLimb, drawSkull, drawStump } from "@/game/giant/giantArt";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { shaft } from "@/game/themes/backdrops/kit";
import { bands } from "@/game/themes/kit";

/**
 * La luz baja por donde b10s subió. Son lugares de verdad del juego, recortados de sus niveles: se ven a
 * oscuras y, cuando entra el sol, crece todo lo que estaba dormido.
 */

/** Nivel por id y casilla que queda en el centro. */
const PLACES: { id: number; x: number; y: number }[] = [
  { id: 49, x: 197, y: 23 },
  { id: 28, x: 173, y: 24 },
  { id: 104, x: 163, y: 40 },
  { id: 1, x: 8, y: 14 },
];
/** El primero es el gigante, en el fondo del abismo. */
export const COUNT = PLACES.length + 1;

const ready: (LitPlace | null)[] = [];
/** Arma los lugares antes de que hagan falta, de a uno, para que no se note. */
export function prepareMemory(n: number) {
  if (n >= PLACES.length || ready[n] !== undefined) return;
  ready[n] = createDrawnStage(PLACES[n]);
}

/** `k`: por dónde va, de 0 a 1. */
export function drawMemory(g: G, w: number, h: number, n: number, k: number, t: number, sprites: SpriteBank) {
  if (n === 0) drawGuardian(g, w, h, k, t);
  else {
    prepareMemory(n - 1);
    ready[n - 1]?.draw(g, w, h, k, t, sprites);
  }
  const cut = Math.max(1 - k * 7, (k - 0.93) * 14);
  if (cut <= 0) return;
  g.globalAlpha = Math.min(1, cut);
  dot(g, 0, 0, PAL.sun, w, h);
  g.globalAlpha = 1;
}

/** Cayó, pero no está solo: la luz también llega hasta ahí. */
function drawGuardian(g: G, w: number, h: number, k: number, t: number) {
  const ground = Math.round(h * 0.84);
  const x = Math.round(w * 0.48);
  const lit = Math.max(0, Math.min(1, (k - 0.12) / 0.45));
  bands(g, w, h, ["#070d11", "#0a1418", "#0d1c1f", "#0a1417"]);
  // paredes del pozo
  for (let y = 0; y < h; y += 2) for (const s of [-1, 1]) {
    const edge = w * 0.36 + Math.sin(y * 0.05 + s) * 10 + rand(Math.floor(y / 6) + s * 9) * 9;
    dot(g, s < 0 ? 0 : x + edge, y, "#081013", s < 0 ? Math.max(0, x - edge) : w, 2);
    dot(g, s < 0 ? x - edge - 2 : x + edge, y, lit > 0.4 ? PAL.barkLight : PAL.barkDark, 2, 2);
  }
  shaft(g, x, -4, ground + 4, 34, 150, 12, PAL.sun, lit * 0.3);
  shaft(g, x - 20, -4, ground + 4, 12, 60, -30, PAL.skyWarm, lit * 0.24);
  const eye = Math.max(0, Math.min(1, (k - 0.55) * 4)) * 0.8;
  const [cx, cy] = [x, ground - 44];
  drawStump(g, cx - 34, cy - 14, 0, 0);
  for (const s of [-1, 1]) {
    drawLimb(g, "shin", { x: cx + s * 34, y: ground - 24 }, { x: cx + s * 60, y: ground + 2 }, s < 0);
    drawLimb(g, "thigh", { x: cx + s * 8, y: ground - 10 }, { x: cx + s * 36, y: ground - 22 }, s < 0);
  }
  drawBody(g, cx, cy, eye * 0.3, t);
  // mira la mano: ahí creció algo
  drawSkull(g, cx + 20, cy - 30, eye, 1, t);
  drawLimb(g, "upper", { x: cx + 32, y: cy - 16 }, { x: cx + 62, y: cy + 10 });
  drawLimb(g, "fore", { x: cx + 62, y: cy + 10 }, { x: cx + 100, y: cy + 24 });
  drawHand(g, cx + 108, cy + 28, 0);
  drawFlower(g, cx + 112, cy + 24, 4, Math.max(0, Math.min(1, (k - 0.3) / 0.4)), 4);
  dot(g, 0, ground, PAL.barkDark, w, h);
  for (let i = 0; i < w; i++) dot(g, i, ground - 2 - rand(i) * 4, lit > rand(i + 9) ? PAL.mossLight : PAL.mossGlowDark, 1, 6);
  for (let i = 0; i < 16; i++) drawFlower(g, x - 130 + i * 17, ground, 2, Math.max(0, Math.min(1, (k - 0.35 - rand(i) * 0.3) * 4)), i);
  for (let i = 0; i < 22; i++) {
    const a = (t * (0.06 + rand(i) * 0.06) + rand(i + 4)) % 1;
    if (lit) dot(g, x - 70 + rand(i + 8) * 150 + Math.sin(t + i) * 5, a * ground, PAL.sun);
  }
  if (lit < 1) {
    g.globalAlpha = 0.72 * (1 - lit);
    dot(g, 0, 0, PAL.barkVoid, w, h);
    g.globalAlpha = 1;
  }
}
