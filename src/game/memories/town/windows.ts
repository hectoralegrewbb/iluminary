import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Paint, Slab, Tower } from "@/game/memories/town/facade";
import type { Material } from "@/game/memories/town/walls";
import { PAL } from "@/game/palette";

/** Las ventanas de cada tipo de edificio, y lo que pasa adentro. */

export type Pane = Slab & { on: boolean; k: number };
type Grid = { w: number; h: number; dx: number; dy: number; top: number };
const GRIDS: Record<Material, Grid> = {
  brick: { w: 11, h: 14, dx: 19, dy: 24, top: 14 }, stucco: { w: 10, h: 16, dx: 21, dy: 27, top: 16 }, panel: { w: 17, h: 10, dx: 25, dy: 22, top: 14 },
  glass: { w: 6, h: 9, dx: 8, dy: 12, top: 13 }, deco: { w: 7, h: 17, dx: 15, dy: 25, top: 15 }, works: { w: 26, h: 17, dx: 34, dy: 30, top: 14 },
};

/** Dónde va cada ventana; las usan el dibujo y las luces. `free` saltea lo que tapa otra cosa. */
export function layPanes(t: Tower, material: Material, ground: number, blocked: Slab | null): Pane[] {
  const G = GRIDS[material];
  const out: Pane[] = [];
  const n = Math.max(1, Math.floor((t.w - 10) / G.dx));
  const gap = material === "glass" ? 2 : (t.w - n * G.w) / (n + 1);
  const dim = Math.max(t.dim ?? 0.24, material === "glass" ? 0.62 : 0);
  for (let y = t.top + G.top; y + G.h < ground - 28; y += G.dy) for (let i = 0; i < n; i++) {
    const k = rand(i * 7 + y + t.seed * 31);
    const x = material === "glass" ? t.x + 1 + i * 8 : Math.round(t.x + gap + i * (G.w + gap));
    if (blocked && x < blocked.x + blocked.w + 2 && x + G.w > blocked.x - 2 && y < blocked.y + blocked.h + 2 && y + G.h > blocked.y - 2) continue;
    out.push({ x, y, w: G.w, h: G.h, on: k > dim, k });
  }
  return out;
}

const tone = (k: number) => (k > 0.86 ? { deep: PAL.sparkDark, mid: PAL.sparkLight, top: PAL.bone } : { deep: PAL.goldDark, mid: PAL.gold, top: PAL.emberHot });

/** Adentro hay alguien viviendo: cortina, planta, una persona, un estante, una lámpara o un gato. */
function inside(g: G, { x, y, w, h, k }: Pane) {
  const c = x + Math.floor(w / 2);
  const kind = Math.floor(k * 60) % 7;
  if (kind === 0) for (const s of [0, w - 2]) dot(g, x + s, y, k > 0.6 ? PAL.paint : PAL.kiosk, 2, h - 2);
  if (kind === 1) { dot(g, c - 2, y + h - 8, PAL.kiosk, 4, 4); dot(g, c - 1, y + h - 4, PAL.brick, 2, 3); }
  if (kind === 2) { dot(g, c - 1, y + h - 10, PAL.woodDark, 3, 3); dot(g, c - 2, y + h - 7, PAL.stoneDark, 5, 7); }
  if (kind === 3) { dot(g, x + 1, y + h - 6, PAL.woodDark, w - 2, 1); for (let i = 2; i < w - 2; i += 2) if (rand(i + k * 99) > 0.3) dot(g, x + i, y + h - 9, i % 4 ? PAL.paint : PAL.kiosk, 1, 3); }
  if (kind === 4) { dot(g, c, y, PAL.woodDark, 1, 3); dot(g, c - 2, y + 3, PAL.paint, 5, 2); }
  if (kind === 5) { dot(g, x + 2, y + h - 4, PAL.void, 4, 3); dot(g, x + 2, y + h - 5, PAL.void); dot(g, x + 5, y + h - 5, PAL.void); }
  // media persiana
  if (kind === 6) for (let j = 0; j < h * 0.55; j += 2) dot(g, x, y + j, PAL.creamDark, w, 1);
}

function glassOf(g: G, q: Pane) {
  const { x, y, w, h, on, k } = q;
  if (!on) {
    dot(g, x, y, PAL.night, w, h);
    dot(g, x + 1, y + 1, PAL.stoneDark, Math.max(2, Math.floor(w * 0.35)), Math.floor(h * 0.4));
    // las apagadas tampoco son todas iguales: postigo, tablas o vidrio roto
    if (k < 0.1) for (let j = 0; j < h; j += 2) dot(g, x, y + j, PAL.woodDark, w, 1);
    else if (k < 0.16) { for (let i = 0; i < w; i++) dot(g, x + i, y + 2 + Math.round((i * (h - 5)) / w), PAL.wood, 1, 2); }
    return;
  }
  const T = tone(k);
  dot(g, x, y, T.deep, w, h);
  dot(g, x + 1, y + 1, T.mid, w - 2, Math.floor(h * 0.66));
  dot(g, x + 1, y + 1, T.top, w - 2, Math.max(2, Math.floor(h * 0.2)));
  if (w > 7) inside(g, q);
}

type Frame = (g: G, q: Pane, p: Paint) => void;
const FRAMES: Record<Material, Frame> = {
  brick: (g, q, p) => {
    dot(g, q.x - 1, q.y - 1, PAL.void, q.w + 2, q.h + 2);
    glassOf(g, q);
    dot(g, q.x - 2, q.y - 4, p.trim, q.w + 4, 3);
    dot(g, q.x + Math.floor(q.w / 2) - 1, q.y - 5, p.trim, 3, 4);
    dot(g, q.x - 2, q.y + q.h, p.trim, q.w + 4, 2);
    dot(g, q.x - 2, q.y + q.h + 2, PAL.void, q.w + 4, 1);
    dot(g, q.x + Math.floor(q.w / 2), q.y, PAL.void, 1, q.h);
    dot(g, q.x, q.y + Math.floor(q.h / 2), PAL.void, q.w, 1);
  },
  stucco: (g, q, p) => {
    // de medio punto, con postigos abiertos y una baranda de hierro
    const r = Math.floor(q.w / 2);
    dot(g, q.x - 1, q.y + r - 1, PAL.void, q.w + 2, q.h - r + 2);
    for (let j = 0; j <= r; j++) { const half = Math.round(Math.sqrt((r + 1) ** 2 - j * j)); dot(g, q.x + r - half - 1, q.y + r - j - 1, p.trim, half * 2 + 2, 1); dot(g, q.x + r - half, q.y + r - j, PAL.void, half * 2, 1); }
    g.save();
    g.beginPath();
    g.rect(q.x, q.y + r - 1, q.w, q.h - r + 1);
    for (let j = 0; j < r; j++) { const half = Math.floor(Math.sqrt(r * r - j * j)); g.rect(q.x + r - half, q.y + r - j - 1, half * 2, 1); }
    g.clip();
    glassOf(g, q);
    g.restore();
    dot(g, q.x + r, q.y + 2, PAL.void, 1, q.h - 2);
    if (q.k > 0.3) for (const s of [-5, q.w + 1]) { dot(g, q.x + s, q.y + r, PAL.kioskDark, 4, q.h - r); for (let j = r + 1; j < q.h; j += 2) dot(g, q.x + s, q.y + j, PAL.kiosk, 4, 1); }
    dot(g, q.x - 4, q.y + q.h, p.trim, q.w + 8, 2);
    dot(g, q.x - 4, q.y + q.h + 2, PAL.void, q.w + 8, 1);
    dot(g, q.x - 3, q.y + q.h - 5, PAL.metalDark, q.w + 6, 1);
    for (let i = 0; i < q.w + 6; i += 2) dot(g, q.x - 3 + i, q.y + q.h - 4, PAL.metalDark, 1, 4);
  },
  panel: (g, q, p) => {
    dot(g, q.x - 1, q.y - 1, PAL.void, q.w + 2, q.h + 2);
    glassOf(g, q);
    dot(g, q.x - 2, q.y - 2, p.lo, q.w + 4, 1);
    dot(g, q.x + 6, q.y, p.hi, 1, q.h);
    dot(g, q.x + 11, q.y, PAL.void, 1, q.h);
    dot(g, q.x - 1, q.y + q.h + 1, p.trim, q.w + 2, 1);
    if (q.k > 0.66 && q.k < 0.74) { dot(g, q.x + 9, q.y + q.h + 1, PAL.metalDark, 8, 6); dot(g, q.x + 9, q.y + q.h + 1, PAL.metal, 8, 1); dot(g, q.x + 11, q.y + q.h + 3, PAL.void, 4, 3); }
  },
  glass: (g, q) => {
    if (!q.on) return;
    const T = tone(q.k > 0.8 ? 1 : 0);
    dot(g, q.x, q.y, T.deep, q.w, q.h);
    dot(g, q.x, q.y, T.mid, q.w, 4);
    if (q.k > 0.9) dot(g, q.x + 2, q.y + 3, PAL.void, 2, 6);
  },
  deco: (g, q, p) => {
    dot(g, q.x - 1, q.y - 1, PAL.void, q.w + 2, q.h + 2);
    glassOf(g, q);
    for (const j of [5, 11]) dot(g, q.x, q.y + j, PAL.void, q.w, 1);
    dot(g, q.x - 1, q.y - 3, p.trim, q.w + 2, 1);
    dot(g, q.x + 1, q.y - 4, p.trim, q.w - 2, 1);
  },
  works: (g, q) => {
    dot(g, q.x - 2, q.y - 2, PAL.void, q.w + 4, q.h + 4);
    dot(g, q.x - 1, q.y - 1, PAL.metalDark, q.w + 2, q.h + 2);
    glassOf(g, q);
    // paños chicos, varios rotos o cambiados
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const r = rand(i * 3 + j * 7 + q.k * 100);
      if (r > 0.78) dot(g, q.x + 1 + i * 6.5, q.y + 1 + j * 6, r > 0.9 ? PAL.void : PAL.sparkDark, 5, 4);
    }
    for (let i = 0; i <= 4; i++) dot(g, q.x + Math.min(q.w - 1, Math.round(i * 6.5)), q.y, PAL.void, 1, q.h);
    for (let j = 0; j <= 3; j++) dot(g, q.x, q.y + Math.min(q.h - 1, Math.round(j * 5.6)), PAL.void, q.w, 1);
  },
};

export function drawPane(g: G, material: Material, q: Pane, p: Paint) {
  // lo que alumbra afuera: el alféizar y un poco de pared
  if (q.on && material !== "glass") {
    g.globalAlpha = 0.2;
    for (let j = 0; j < 9; j++) dot(g, q.x - 2 - j * 0.3, q.y + q.h + j, q.k > 0.86 ? PAL.spark : PAL.gold, q.w + 4 + j * 0.6, 1);
    g.globalAlpha = 1;
  }
  FRAMES[material](g, q, p);
}
