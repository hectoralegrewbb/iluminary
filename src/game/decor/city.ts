import { dot, rand, tintOf, type Draw } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";

/** Máquinas de la ciudad aérea. Curvas limpias, un solo ojo, siempre trabajando. */

export const CITY = {
  console: ((f, p, x, y) => {
    const { g, t } = f;
    const n = NEON[tintOf(p, "spark")];
    dot(g, x - 8, y - 2, PAL.hullVoid, 16, 2);
    dot(g, x - 5, y - 7, PAL.hullDark, 10, 6);
    dot(g, x - 5, y - 7, PAL.hullLight, 1, 6);
    dot(g, x - 8, y - 13, PAL.hullVoid, 16, 7);
    dot(g, x - 7, y - 12, n[0], 14, 5);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) if (rand(i + r * 9 + Math.floor(t * 3 + r) + p.seed) > 0.45) dot(g, x - 6 + i * 2, y - 11 + r * 2, n[2], 2, 1);
    dot(g, x - 6 + (Math.floor(t * 6) % 12), y - 8, n[3]);
    dot(g, x - 8, y - 13, PAL.hullEdge, 16, 1);
  }) as Draw,

  arm: ((f, p, x, y) => {
    const { g, t } = f;
    const s = p.flip ? -1 : 1;
    const a = Math.sin(t * 1.1 + p.seed) * 0.5;
    const grab = Math.sin(t * 1.1 + p.seed + 1) > 0;
    dot(g, x - 5, y - 3, PAL.hullVoid, 10, 3);
    dot(g, x - 4, y - 5, PAL.hullLight, 8, 3);
    const bone = (x0: number, y0: number, x1: number, y1: number) => {
      for (let i = 0; i <= 16; i++) {
        dot(g, x0 + ((x1 - x0) * i) / 16 - 1, y0 + ((y1 - y0) * i) / 16 - 1, PAL.hullVoid, 4, 4);
      }
      for (let i = 0; i <= 16; i++) dot(g, x0 + ((x1 - x0) * i) / 16, y0 + ((y1 - y0) * i) / 16, i % 5 ? PAL.hullEdge : PAL.hullLight, 2, 2);
    };
    const ex = x + s * (-3 + a * 6);
    const ey = y - 18;
    const hx = x + s * (9 + a * 8);
    const hy = y - 22 + Math.abs(a) * 14;
    bone(x, y - 5, ex, ey);
    bone(ex, ey, hx, hy);
    dot(g, ex - 1, ey - 1, NEON.ember[2], 3, 3);
    dot(g, hx - (grab ? 2 : 3), hy + 2, PAL.hullEdge, 1, 4);
    dot(g, hx + (grab ? 3 : 4), hy + 2, PAL.hullEdge, 1, 4);
    if (grab && Math.floor(t * 20) % 3 === 0) dot(g, hx + 1, hy + 5, NEON.gold[3], 1, 2);
  }) as Draw,

  reactor: ((f, p, x, y) => {
    const { g, t } = f;
    const n = NEON[tintOf(p, "gold")];
    const cy = y - 24;
    dot(g, x - 24, y - 4, PAL.hullVoid, 48, 4);
    dot(g, x - 20, y - 8, PAL.hullDark, 40, 5);
    dot(g, x - 20, y - 8, PAL.hullEdge, 40, 1);
    const beat = 1 + Math.sin(t * 3) * 0.08;
    for (let j = -13; j <= 13; j++) {
      const half = Math.floor(Math.sqrt(Math.max(0, 169 - j * j)) * beat);
      dot(g, x - half, cy + j, n[0], half * 2, 1);
      const inner = Math.floor(half * 0.72);
      dot(g, x - inner, cy + j, Math.sin(j * 0.8 + t * 6) > 0 ? n[1] : n[2], inner * 2, 1);
    }
    for (let j = -4; j <= 4; j++) dot(g, x - (5 - Math.abs(j)), cy + j, n[3], (5 - Math.abs(j)) * 2, 1);
    // tres anillos que giran en planos distintos
    for (let r = 0; r < 3; r++) {
      const tilt = Math.cos(t * (0.8 + r * 0.3) + r * 2);
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        const px = Math.cos(a) * 20;
        const py = Math.sin(a) * 20 * tilt;
        const rot = r * 1.05;
        dot(g, x + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) * 0.9 + py * Math.cos(rot), i % 11 === Math.floor(t * 12 + r * 4) % 11 ? n[3] : PAL.hullEdge);
      }
    }
  }) as Draw,

  holo: ((f, p, x, y) => {
    const { g, t } = f;
    const n = NEON[tintOf(p, "rose")];
    dot(g, x - 6, y - 2, PAL.hullLight, 12, 2);
    dot(g, x - 3, y - 3, n[2], 6, 1);
    if (Math.floor(t * 13 + p.seed) % 19 === 0) return;
    const cy = y - 15 + Math.sin(t * 1.3 + p.seed) * 1.5;
    const gaze = Math.sin(t * 0.6 + p.seed) * 4;
    const open = Math.sin(t * 0.9 + p.seed * 2) > 0.96 ? 0.2 : 1;
    for (let i = -11; i <= 11; i++) {
      const lid = Math.cos((i / 11) * (Math.PI / 2)) * 6 * open;
      if ((i + Math.floor(t * 10)) % 7 === 0) continue;
      dot(g, x + i, cy - lid, n[2]);
      dot(g, x + i, cy + lid, n[1]);
    }
    if (open === 1) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 11 && (j + Math.floor(t * 8)) % 3) dot(g, x + gaze + i, cy + j, i * i + j * j < 3 ? n[3] : n[1]);
  }) as Draw,

  rack: ((f, p, x, y) => {
    const { g, t } = f;
    dot(g, x - 6, y - 24, PAL.hullVoid, 12, 24);
    dot(g, x - 5, y - 23, PAL.hullDark, 10, 22);
    dot(g, x - 5, y - 23, PAL.hullLight, 1, 22);
    for (let r = 0; r < 7; r++) {
      dot(g, x - 4, y - 21 + r * 3, PAL.hullVoid, 8, 2);
      for (let i = 0; i < 4; i++) {
        const v = rand(r * 5 + i + Math.floor(t * 4 + rand(r + i) * 4) + p.seed);
        if (v > 0.35) dot(g, x - 3 + i * 2, y - 21 + r * 3, v > 0.85 ? NEON.rose[2] : v > 0.6 ? NEON.life[2] : NEON.spark[2]);
      }
    }
  }) as Draw,
};
