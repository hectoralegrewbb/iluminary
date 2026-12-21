import { LINE_H, drawTextCentered, wrapText } from "@/game/font";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";

/** Pantallas de historia: la introducción y el final con el sol. */

export const INTRO_LINES = [
  "La guerra terminó hace tanto que nadie recuerda quién ganó.",
  "La ciudad quedó tapada por sus propios escombros y la luz dejó de entrar.",
  "Abajo, en el silencio, un pequeño robot se enciende.",
];

export const ENDING_LINES = [
  "Más allá de los escombros de una guerra antigua,",
  "el sol todavía brilla en el cielo.",
];

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Texto que aparece línea por línea; devuelve true cuando ya se mostró todo. */
function revealLines(g: CanvasRenderingContext2D, lines: string[], w: number, y0: number, t: number, color: string, shadow: string = PAL.void): boolean {
  const maxW = Math.min(w - 24, 240);
  let y = y0;
  let shown = 0;
  lines.forEach((line, i) => {
    const start = i * 1.6;
    if (t < start) return;
    const k = Math.min(1, (t - start) / 1.2);
    const wrapped = wrapText(line, maxW);
    wrapped.forEach((ln) => {
      const chars = Math.floor(ln.length * k);
      drawTextCentered(g, ln.slice(0, chars), w / 2, y, color, 1, shadow);
      y += LINE_H;
    });
    y += 4;
    if (k >= 1) shown++;
  });
  return shown === lines.length;
}

export function drawIntro(g: CanvasRenderingContext2D, w: number, h: number, t: number, sprites: SpriteBank): boolean {
  px(g, 0, 0, PAL.void, w, h);
  const done = revealLines(g, INTRO_LINES, w, Math.round(h * 0.28), t, PAL.ash);
  const boot = Math.max(0, t - INTRO_LINES.length * 1.6);
  const s = sprites.hero[boot > 0.6 && Math.floor(t * 2) % 5 !== 0 ? "idle" : "blink"];
  const rx = Math.round(w / 2 - s.w / 2);
  const ry = Math.round(h * 0.28 + 64);
  if (boot > 0) {
    g.globalAlpha = Math.min(1, boot * 2);
    g.drawImage(s.right, rx, ry);
    g.globalAlpha = 1;
    const r = Math.min(18, boot * 30);
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2 + t;
      if ((a + Math.floor(t * 8)) % 3 === 0) px(g, rx + 4 + Math.cos(ang) * r, ry + 9 + Math.sin(ang) * r * 0.6, PAL.emberLight);
    }
  }
  if (done && Math.floor(t * 2) % 2 === 0) drawTextCentered(g, "Tocá o apretá salto para empezar", w / 2, h - 18, PAL.ashDark);
  return done;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const skyCache = new Map<string, HTMLCanvasElement>();

/** Cielo en bandas con tramado. Se arma una vez por tamaño y paso del amanecer. */
function sky(w: number, h: number, step: number): HTMLCanvasElement {
  const key = `${w}x${h}:${step}`;
  const hit = skyCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const bands = [PAL.skyTop, PAL.skyMid, PAL.skyLow, PAL.skyWarm];
  const spread = 0.55 + (step / 8) * 0.45;
  for (let y = 0; y < h; y++) {
    const k = (y / h) * (bands.length - 1) * spread;
    const i = Math.floor(k);
    const f = k - i;
    for (let x = 0; x < w; x++) {
      const up = f > BAYER[(y & 3) * 4 + (x & 3)] / 16;
      g.fillStyle = bands[Math.min(bands.length - 1, up ? i + 1 : i)];
      g.fillRect(x, y, 1, 1);
    }
  }
  if (skyCache.size > 12) skyCache.clear();
  skyCache.set(key, c);
  return c;
}

/** Final: amanecer, sol y la ciudad rota recortada abajo. */
export function drawEnding(g: CanvasRenderingContext2D, w: number, h: number, t: number, sprites: SpriteBank, stats: string[]): boolean {
  const rise = Math.min(1, t / 4);
  g.drawImage(sky(w, h, Math.round(rise * 8)), 0, 0);
  const sx = Math.round(w * 0.62);
  const sy = Math.round(h * 0.72 - rise * h * 0.26);
  for (let r = 22; r >= 10; r -= 4) {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      if ((y + r) % 2 === 0 || r === 10) px(g, sx - half, sy + y, r === 10 ? PAL.sun : r < 16 ? PAL.skyWarm : PAL.skyLow, half * 2, 1);
    }
  }
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2 + t * 0.2;
    for (let d = 26; d < 34 + Math.sin(t * 2 + a) * 3; d += 2) px(g, sx + Math.cos(ang) * d, sy + Math.sin(ang) * d, PAL.sun);
  }
  const ground = h - 34;
  for (let x = 0; x < w; x += 3) {
    const n = Math.sin(x * 0.13) * 6 + Math.sin(x * 0.041) * 14 + ((x * 7919) % 11);
    const top = ground - Math.max(0, Math.round(n + 8));
    px(g, x, top, PAL.night, 3, h - top);
    if ((x * 31) % 17 === 0) px(g, x + 1, top - 6, PAL.night, 1, 6);
  }
  px(g, 0, ground, PAL.deep, w, h - ground);
  for (let i = 0; i < 9; i++) {
    const gx = (i * 37 + 11) % w;
    px(g, gx, ground - 1, PAL.moss, 1, 1);
    px(g, gx + 1, ground - 2, PAL.leaf, 1, 2);
  }
  const s = sprites.hero.idle;
  g.drawImage(s.right, Math.round(w * 0.3), ground - s.h);
  for (let i = 0; i < 3; i++) {
    const a = t * (1.5 + i * 0.3) + i * 2;
    const f = sprites.firefly[Math.floor(t * 8 + i) % 2];
    g.drawImage(f.right, Math.round(w * 0.3 + 4 + Math.cos(a) * 12), Math.round(ground - 16 + Math.sin(a * 1.3) * 6));
  }
  const done = revealLines(g, ENDING_LINES, w, 18, Math.max(0, t - 2), PAL.bone, PAL.skyTop);
  if (done) stats.forEach((line, i) => drawTextCentered(g, line, w / 2, 48 + i * LINE_H, PAL.night));
  if (done && t > 6 && Math.floor(t * 2) % 2 === 0) drawTextCentered(g, "Gracias por iluminar. Tocá para volver", w / 2, h - 14, PAL.ash);
  return done && t > 6;
}
