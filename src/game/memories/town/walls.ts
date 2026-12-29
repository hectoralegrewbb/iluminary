import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Paint, Slab } from "@/game/memories/town/facade";
import { PAL } from "@/game/palette";

/** De qué está hecha cada pared. Se pintan una sola vez, así que pueden tener mucho detalle. */

export type Material = "brick" | "stucco" | "panel" | "glass" | "deco" | "works";
type Wall = (g: G, b: Slab, p: Paint, seed: number) => void;

const soft = (g: G, a: number, fn: () => void) => {
  g.globalAlpha = a;
  fn();
  g.globalAlpha = 1;
};

/** Hiladas trabadas, con algún ladrillo de otra horneada. */
function bricks(g: G, { x, y, w, h }: Slab, p: Paint, seed: number, a = 0.55) {
  soft(g, a, () => {
    for (let j = 0; j < h; j += 4) {
      dot(g, x, y + j + 3, p.lo, w, 1);
      for (let i = (j / 4) % 2 ? 0 : 4; i < w; i += 8) {
        dot(g, x + i, y + j, p.lo, 1, 3);
        const r = rand(i * 3 + j * 11 + seed);
        if (r > 0.8) dot(g, x + i + 1, y + j, r > 0.92 ? p.hi : r > 0.86 ? PAL.void : p.lo, Math.min(7, w - i - 1), 3);
      }
    }
  });
}

const WALLS: Record<Material, Wall> = {
  brick: (g, b, p, seed) => {
    bricks(g, b, p, seed);
    // pilastras: la pared avanza y entra
    for (let i = 0; i <= 2; i++) {
      const c = b.x + Math.round((b.w - 7) * (i / 2));
      soft(g, 0.5, () => dot(g, c, b.y, p.hi, 6, b.h));
      soft(g, 0.6, () => dot(g, c + 6, b.y, PAL.void, 2, b.h));
      bricks(g, { x: c, y: b.y, w: 6, h: b.h }, p, seed + i, 0.4);
    }
  },
  stucco: (g, b, p, seed) => {
    // manchas grandes de humedad y revoque nuevo
    for (let i = 0; i < b.h / 16; i++) {
      const [cx, cy, r] = [b.x + rand(i * 3 + seed) * b.w, b.y + rand(i * 7 + seed) * b.h, 8 + rand(i + seed) * 20];
      soft(g, 0.28, () => {
        for (let j = -r * 0.6; j < r * 0.6; j++) {
          const half = Math.sqrt(Math.max(0, r * r - (j * 1.6) ** 2)) * (0.8 + rand(j + i) * 0.3);
          const from = Math.max(b.x, cx - half);
          dot(g, from, cy + j, i % 2 ? p.lo : p.hi, Math.max(0, Math.min(b.x + b.w, cx + half) - from), 1);
        }
      });
    }
    // donde se cayó, se ve el ladrillo
    for (let i = 0; i < 1 + b.h / 90; i++) {
      const [cx, cy] = [b.x + 6 + rand(i * 5 + seed) * (b.w - 34), b.y + 16 + rand(i * 9 + seed) * (b.h - 40)];
      for (let j = 0; j < 14; j++) {
        const [a, z] = [rand(j + i * 3) * 6, 18 + rand(j * 2 + i) * 8];
        dot(g, cx + a, cy + j, j % 4 === 3 ? PAL.roomDark : PAL.brick, z - a, 1);
        if (j % 4 !== 3) for (let k = (Math.floor(j / 4) % 2) * 3; k < 22; k += 6) if (k > a) dot(g, cx + k, cy + j, PAL.roomDark);
        dot(g, cx + a - 1, cy + j, PAL.void);
      }
    }
    // las piedras de las esquinas
    for (let j = 0, k = 0; j < b.h; j += 7, k++) for (const s of [0, 1]) {
      const len = k % 2 ? 6 : 9;
      const from = s ? b.x + b.w - len : b.x;
      dot(g, from, b.y + j, p.trim, len, 6);
      soft(g, 0.5, () => dot(g, from, b.y + j + 5, PAL.void, len, 1));
      soft(g, 0.35, () => dot(g, from, b.y + j, p.lo, len, 6));
    }
  },
  panel: (g, b, p, seed) => {
    const cols = Math.max(2, Math.round(b.w / 30));
    const cw = b.w / cols;
    for (let j = 0, r = 0; j < b.h; j += 22, r++) for (let i = 0; i < cols; i++) {
      const k = rand(i * 5 + r * 13 + seed);
      const [px, py] = [Math.round(b.x + i * cw), b.y + j];
      soft(g, 0.32, () => dot(g, px, py, k > 0.66 ? p.hi : k > 0.33 ? p.lo : p.wall, Math.ceil(cw), 22));
      dot(g, px, py, p.lo, Math.ceil(cw), 1);
      dot(g, px, py, p.lo, 1, 22);
      soft(g, 0.5, () => dot(g, px + 1, py + 1, p.hi, Math.ceil(cw) - 2, 1));
      for (const [a, c] of [[3, 3], [cw - 4, 3], [3, 18], [cw - 4, 18]]) dot(g, px + a, py + c, p.lo);
      // óxido que baja por la junta
      if (k > 0.72) soft(g, 0.4, () => dot(g, px + 1, py + 4, PAL.rust, 1, 8 + k * 14));
    }
  },
  glass: (g, b, p, seed) => {
    dot(g, b.x, b.y, PAL.hullVoid, b.w, b.h);
    for (let j = 0; j < b.h; j += 12) for (let i = 0; i < b.w; i += 8) dot(g, b.x + i + 1, b.y + j + 1, rand(i + j * 3 + seed) > 0.5 ? p.lo : PAL.night, 6, 9);
    // el cielo reflejado, en diagonal
    soft(g, 0.3, () => {
      for (let n = 0; n < 2; n++) {
        const from = rand(seed + n * 4) * b.w;
        for (let j = 0; j < b.h; j++) { const a = b.x + ((from + j * 0.6) % (b.w + 40)) - 20; dot(g, Math.max(b.x, a), b.y + j, p.trim, Math.max(0, Math.min(b.x + b.w, a + 10 + n * 6) - Math.max(b.x, a)), 1); }
      }
    });
    for (let i = 0; i < b.w; i += 8) dot(g, b.x + i, b.y, i % 24 ? p.wall : p.hi, 1, b.h);
    for (let j = 0; j < b.h; j += 12) { dot(g, b.x, b.y + j + 10, p.wall, b.w, 2); dot(g, b.x, b.y + j + 10, p.hi, b.w, 1); }
  },
  deco: (g, b, p, seed) => {
    bricks(g, b, p, seed, 0.2);
    // columnas de arriba abajo, una por medio más ancha
    const n = Math.floor((b.w - 6) / 15);
    const gap = (b.w - 4) / n;
    for (let i = 0; i <= n; i++) {
      const cx = Math.round(b.x + i * gap);
      dot(g, cx, b.y, p.hi, 4, b.h);
      dot(g, cx, b.y, p.trim, 1, b.h);
      soft(g, 0.65, () => dot(g, cx + 4, b.y, PAL.void, 2, b.h));
    }
    // y entre piso y piso, una guarda
    for (let y = b.y + 36; y < b.y + b.h - 26; y += 25) for (let i = 0; i < n; i++) {
      const cx = Math.round(b.x + (i + 0.5) * gap) + 2;
      for (let k = -3; k <= 3; k++) dot(g, cx + k, y - 4 + Math.abs(k), p.hi);
      dot(g, cx - 3, y + 1, p.lo, 7, 1);
    }
  },
  works: (g, b, p, seed) => {
    // chapa acanalada, con chapas cambiadas
    for (let i = 0; i < b.w; i += 4) { dot(g, b.x + i, b.y, p.lo, 1, b.h); soft(g, 0.5, () => dot(g, b.x + i + 1, b.y, p.hi, 1, b.h)); }
    for (let i = 0; i < b.h / 26; i++) {
      const [cx, cy, cw] = [b.x + Math.floor(rand(i * 7 + seed) * (b.w - 26)), b.y + rand(i * 3 + seed) * (b.h - 26), 16 + rand(i) * 10];
      soft(g, 0.55, () => dot(g, cx, cy, i % 3 ? PAL.rust : p.lo, cw, 20));
      soft(g, 0.6, () => { for (let k = 0; k < cw; k += 4) dot(g, cx + k, cy, PAL.void, 1, 20); });
      dot(g, cx, cy, p.trim, cw, 1);
    }
    for (let j = 28; j < b.h; j += 30) { dot(g, b.x, b.y + j, PAL.metalDark, b.w, 3); dot(g, b.x, b.y + j, PAL.metal, b.w, 1); for (let i = 3; i < b.w; i += 9) dot(g, b.x + i, b.y + j + 1, PAL.metalLight); }
  },
};

export function drawWall(g: G, material: Material, b: Slab, p: Paint, seed: number) {
  dot(g, b.x, b.y, p.wall, b.w, b.h);
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  WALLS[material](g, b, p, seed);
  // el volumen: luz de un lado, y del otro una sombra que se va gastando
  dot(g, b.x, b.y, p.hi, 1, b.h);
  for (let i = 0; i < 26; i++) soft(g, 0.022 * (26 - i), () => dot(g, b.x + b.w - 1 - i, b.y, PAL.void, 1, b.h));
  // y más oscuro cuanto más abajo
  for (let i = 0; i < 5; i++) soft(g, 0.09, () => dot(g, b.x, b.y + b.h - (i + 1) * 16, PAL.void, b.w, (i + 1) * 16));
  g.restore();
}
