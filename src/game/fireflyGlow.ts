import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";
import type { Firefly, Stage } from "@/game/stage";

/**
 * El brillo de las luciérnagas. Las que faltan destellan y llaman; las que ya juntó en otra partida se
 * ven igual de lejos, pero tranquilas. Va por encima de la oscuridad y es solo dibujo: no alumbra,
 * así que no despierta plantas ni enciende cristales por su cuenta.
 */

const HALO = 13;
/** Desde esta distancia se inquieta y manda chispas hacia b10s. */
export const CALLS = 120;
/** Segundos entre destello y destello, lejos y cerca. */
const FLASHES = { far: 2.3, near: 1.1 };
const FLASH_TIME = 0.55;
const KNOWN_FLASH = 4.5;

const halos = new Map<number, HTMLCanvasElement>();
/** Un resplandor con trama, más cerrado hacia el centro. */
function halo(r: number): HTMLCanvasElement {
  let c = halos.get(r);
  if (!c) {
    c = Object.assign(document.createElement("canvas"), { width: r * 2 + 1, height: r * 2 + 1 });
    const g = c.getContext("2d")!;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      // trama de 2 × 2: la densidad baja de adentro hacia afuera
      const grain = [[0, 0.5], [0.75, 0.25]][(y + r) & 1][(x + r) & 1];
      if (d < 1 && 1 - d > grain * 0.95) dot(g, x + r, y + r, d < 0.42 ? PAL.firefly : PAL.fireflyDark);
    }
    halos.set(r, c);
  }
  return c;
}

/** Destello en cruz, que crece y se cierra. */
function flare(g: CanvasRenderingContext2D, x: number, y: number, k: number, size: number) {
  const len = Math.round(Math.sin(k * Math.PI) * size);
  for (let i = 1; i <= len; i++) {
    const c = i < len * 0.45 ? PAL.bone : PAL.firefly;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(g, x + dx * i, y + dy * i, c);
    if (i <= len * 0.35) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) dot(g, x + dx * i, y + dy * i, PAL.firefly);
  }
}

function drawOne(v: View, f: Firefly, x: number, y: number, near: number) {
  const { g, t } = v;
  const breath = Math.sin(t * (3 + near * 4) + f.bob) * 0.5 + 0.5;
  const img = halo(HALO - 3 + Math.round(breath * 2 + near * 3));
  g.globalAlpha = 0.34 + breath * 0.16 + near * 0.12;
  g.drawImage(img, x - (img.width >> 1), y - (img.width >> 1));
  g.globalAlpha = 1;
  // polvo de luz que se le cae
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.55 + rand(i + f.bob)) % 1;
    if (k < 0.85) dot(g, x + Math.sin(i * 2.4 + t * 1.7) * (3 + k * 4), y + 1 + k * 13, k < 0.45 ? PAL.firefly : PAL.fireflyDark);
  }
  // el cuerpo, siempre nítido
  dot(g, x - 1, y, PAL.firefly, 3, 1);
  dot(g, x, y - 1, PAL.firefly, 1, 3);
  dot(g, x, y, PAL.bone);
  const every = near > 0.35 ? FLASHES.near : FLASHES.far;
  const k = ((t + f.bob) % every) / FLASH_TIME;
  if (k < 1) flare(g, x, y, k, 7 + near * 3);
}

/** Ya la tiene de antes: sigue ahí y sigue sirviendo, así que se tiene que ver. Late despacio y no llama. */
function drawKnown(v: View, f: Firefly, x: number, y: number) {
  const { g, t } = v;
  const breath = Math.sin(t * 1.8 + f.bob) * 0.5 + 0.5;
  const img = halo(HALO - 3);
  g.globalAlpha = 0.2 + breath * 0.1;
  g.drawImage(img, x - (img.width >> 1), y - (img.width >> 1));
  g.globalAlpha = 1;
  dot(g, x - 1, y, PAL.firefly, 3, 1);
  dot(g, x, y - 1, PAL.firefly, 1, 3);
  const k = ((t + f.bob) % KNOWN_FLASH) / FLASH_TIME;
  if (k < 1) flare(g, x, y, k, 4);
}

/** Chispas que salen de ella y van hacia b10s: dicen para qué lado mirar. */
function drawCall(v: View, x: number, y: number, hx: number, hy: number, near: number) {
  const d = Math.hypot(hx - x, hy - y);
  if (d < 22) return;
  for (let i = 0; i < 4; i++) {
    const k = (v.t * 0.7 + i / 4) % 1;
    const at = 8 + k * Math.min(34, d - 16);
    const wave = Math.sin(k * 9 + i) * 2;
    const [ux, uy] = [(hx - x) / d, (hy - y) / d];
    if (k < near + 0.25) dot(v.g, x + ux * at - uy * wave, y + uy * at + ux * wave, k < 0.5 ? PAL.firefly : PAL.fireflyDark);
  }
}

export function drawFireflyGlow(v: View, stage: Stage) {
  const { hero } = stage;
  for (const f of stage.sparks) {
    if (f.taken) continue;
    const x = Math.round(f.x - v.camX);
    const y = Math.round(f.y - v.camY);
    if (x < -20 || y < -20 || x > v.w + 20 || y > v.h + 20) continue;
    if (f.had) {
      drawKnown(v, f, x, y);
      continue;
    }
    const near = Math.max(0, 1 - Math.hypot(f.x - hero.x, f.y - hero.y) / CALLS);
    drawOne(v, f, x, y, near);
    if (near > 0) drawCall(v, x, y, hero.x - v.camX, hero.y - v.camY, near);
  }
}
