import type { Auto, AutoKind } from "@/game/automata";
import { dot, rand, type Frame } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { NEON, PAL, type Tint } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";
import { drawCollector, drawOperator } from "@/game/workers/workersDraw";

/** Dibujo de la vida artificial. Mismo molde que B10S en chiquito: contorno, caja, pantalla, antena. */

type G = CanvasRenderingContext2D;
type DrawAuto = (f: Frame, a: Auto, x: number, y: number) => void;

/** Sin rosa: en este mundo el rosa es lo que lastima. */
const TINTS: Tint[] = ["spark", "life", "gold", "ember"];
const tintOf = (a: Auto) => TINTS[Math.floor(a.seed * 7) % TINTS.length];

const COLORS = { k: PAL.void, A: PAL.hullEdge, B: PAL.hullLight, C: PAL.hull, c: PAL.spark, e: PAL.sparkLight, g: PAL.gold, y: PAL.emberLight };
/** Los que vuelan van más oscuros: están detrás y no molestan. */
const BACK = { ...COLORS, A: PAL.hullLight, B: PAL.hull, C: PAL.hullDark, e: PAL.spark };
const ART = {
  sweepA: ["...k....", "..kgk...", ".kkkkkk.", "kAAAAABk", "kAkkkkBk", "kAkkekCk", "kBBBBCCk", ".kBkkBk."],
  sweepB: ["...k....", "..kgk...", ".kkkkkk.", "kAAAAABk", "kAkkkkBk", "kAkkekCk", "kBBBBCCk", ".kkBBkk."],
  menderA: [".kkkkk.", "kAAABBk", "kAkkkBk", "kAkekBk", "kBBBCCk", ".kkkkk.", "k.k.k.k"],
  menderB: [".kkkkk.", "kAAABBk", "kAkkkBk", "kAkkkBk", "kBBBCCk", ".kkkkk.", ".k.k.k."],
  courier: ["BB...BB..", ".k...k...", "kkkkkkkk.", "kAAAAABBk", "kAkkkkkBk", "kAkkkekCk", "kBBBBBCCk", ".kkkkkkk."],
};
let bank: Record<keyof typeof ART, Sprite> | null = null;
const sprites = () => (bank ??= Object.fromEntries(Object.entries(ART).map(([k, r]) => [k, bake(r, k === "courier" ? BACK : COLORS)])) as Record<keyof typeof ART, Sprite>);

/** Línea de barrido y cortes: todo holograma se ve un poco roto. */
const cut = (y: number, t: number, seed: number) => (Math.round(y) + Math.floor(t * 9)) % 5 === 0 || rand(Math.floor(t * 7 + seed) + Math.round(y / 4)) > 0.93;

function holo(g: G, a: Auto, t: number, x: number, y: number, c: string, w = 1, h = 1) {
  for (let j = 0; j < h; j++) if (!cut(y + j, t, a.seed)) dot(g, x, y + j, c, w, 1);
}

/** Lo que los hologramas recuerdan: árbol, peces, pájaro, flor y mariposas. */
const PHANTOMS: ((g: G, a: Auto, t: number, x: number, y: number, n: readonly string[], k: number) => void)[] = [
  (g, a, t, x, y, n, k) => {
    const h = Math.round(24 * k);
    for (let j = 0; j < h * 0.55; j++) holo(g, a, t, x - 1, y - j, n[1], 2);
    for (let i = 0; i < 46 * k; i++) {
      const an = rand(i) * 6.28;
      const d = Math.sqrt(rand(i + 60)) * 11 * k;
      holo(g, a, t, x + Math.cos(an) * d + Math.sin(t + i) * 0.8, y - h * 0.78 + Math.sin(an) * d * 0.75, i % 4 ? n[1] : n[2], 2, 2);
    }
  },
  (g, a, t, x, y, n, k) => {
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1;
      const fx = x + Math.sin(t * (0.7 + i * 0.13) + i * 2) * 15 * k;
      const fy = y - 9 - i * 6 + Math.sin(t * 1.4 + i) * 2;
      const d = Math.cos(t * (0.7 + i * 0.13) + i * 2) > 0 ? 1 : -1;
      holo(g, a, t, fx - 3, fy, n[2], 6, 1);
      holo(g, a, t, fx - 2, fy - 1, n[1], 4, 1);
      holo(g, a, t, fx - 2, fy + 1, n[1], 4, 1);
      holo(g, a, t, fx - d * (4 + ((Math.floor(t * 8) + i) % 2)), fy - 1, n[1], 1, 3);
      holo(g, a, t, fx + d * 2, fy, n[3], 1, 1);
      if (s > 0 && (t + i) % 2 < 1) holo(g, a, t, fx + d * 5, fy - 4 - ((t + i) % 1) * 8, n[1]);
    }
  },
  (g, a, t, x, y, n, k) => {
    const flap = Math.sin(t * 6) * 5 * k;
    const by = y - 20 * k + Math.sin(t * 1.5) * 2;
    holo(g, a, t, x - 4, by, n[2], 8, 2);
    holo(g, a, t, x + 4, by - 1, n[2], 2, 2);
    holo(g, a, t, x + 6, by, n[3], 2, 1);
    holo(g, a, t, x - 7, by + 1, n[1], 3, 1);
    for (let i = 0; i < 7; i++) {
      holo(g, a, t, x - 2 - i * 0.6, by - (flap * i) / 5, n[1], 3, 1);
      holo(g, a, t, x + 1 - i * 0.6, by - (flap * i) / 6 - 1, n[1], 2, 1);
    }
  },
  (g, a, t, x, y, n, k) => {
    const h = 17 * k;
    for (let j = 0; j < h; j++) holo(g, a, t, x + Math.sin(j * 0.2 + t) * 1.4, y - j, n[1]);
    const open = 0.6 + Math.sin(t * 0.8 + a.seed) * 0.4;
    for (let i = 0; i < 7; i++) {
      const an = (i / 7) * 6.28 + t * 0.3;
      for (let j = 1; j < 6 * open * k; j++) holo(g, a, t, x + Math.cos(an) * j, y - h + Math.sin(an) * j * 0.8, j > 3 ? n[2] : n[1], 2, 1);
    }
    holo(g, a, t, x - 1, y - h - 1, n[3], 2, 2);
  },
  (g, a, t, x, y, n, k) => {
    for (let i = 0; i < 5; i++) {
      const mx = x + Math.sin(t * 0.9 + i * 1.3) * 13 * k;
      const my = y - 12 - i * 3 + Math.sin(t * 1.9 + i * 2) * 5;
      const w = Math.abs(Math.sin(t * 9 + i)) * 3;
      holo(g, a, t, mx, my, n[3], 1, 2);
      holo(g, a, t, mx - w, my - 1, n[2], w, 2);
      holo(g, a, t, mx + 1, my - 1, n[2], w, 2);
    }
  },
];

const DRAW: Record<AutoKind, DrawAuto> = {
  // pasto de fibra óptica: se abre al paso del robot
  fiber: ({ g, t }, a, x, y) => {
    const n = NEON[tintOf(a)];
    const count = 4 + (Math.floor(a.seed * 3) % 4);
    for (let i = 0; i < count; i++) {
      const h = 4 + Math.floor(rand(a.seed + i) * 6) + a.on * 2;
      const lean = Math.sin(t * 1.3 + a.seed + i) * 0.12 + (i - count / 2) * 0.13 - a.heed * a.dir * 0.12;
      for (let j = 0; j < h; j++) dot(g, x + (i - count / 2) * 2 + lean * j, y - j, j > h - 3 && a.on > 0.3 ? n[1] : PAL.hull);
      dot(g, x + (i - count / 2) * 2 + lean * h, y - h, a.on > 0.6 ? n[3] : a.on > 0.15 || Math.sin(t * 1.7 + i + a.seed) > 0.75 ? n[2] : n[1]);
    }
  },
  // boca de conexión: gira un anillo y suelta un chispazo cuando le llega energía
  port: ({ g, t }, a, x, y) => {
    const n = NEON[tintOf(a)];
    dot(g, x - 4, y - 3, PAL.void, 9, 3);
    dot(g, x - 3, y - 2, PAL.hullLight, 7, 2);
    dot(g, x - 2, y - 4, PAL.void, 5, 2);
    const at = Math.floor(t * (2 + a.on * 9) + a.seed) % 5;
    dot(g, x - 2, y - 3, n[0], 5, 1);
    dot(g, x - 2 + at, y - 3, a.on > 0.2 ? n[3] : n[1]);
    if (a.on > 0.3) for (let i = 0; i < 4; i++) {
      const k = (t * 1.4 + i / 4) % 1;
      dot(g, x + Math.sin(i * 4 + a.seed) * 3, y - 5 - k * 13, k > 0.6 ? n[1] : n[2], 1, 2);
    }
  },
  // válvula con reloj: la aguja corre cuando la pisan cerca
  gauge: ({ g, t }, a, x, y) => {
    const n = NEON[tintOf(a)];
    dot(g, x - 1, y - 6, PAL.hull, 3, 6);
    dot(g, x - 4, y - 13, PAL.void, 9, 9);
    dot(g, x - 3, y - 12, PAL.hullLight, 7, 7);
    dot(g, x - 2, y - 11, PAL.void, 5, 5);
    const an = -2.4 + a.on * 3.6 + Math.sin(t * (2 + a.on * 20) + a.seed) * 0.25;
    dot(g, x, y - 9, n[2]);
    dot(g, x + Math.cos(an) * 1.6, y - 9 + Math.sin(an) * 1.6, n[3]);
    if (a.on > 0.8 && t % 1 < 0.5) for (let i = 0; i < 3; i++) dot(g, x + 5 + i * 2 + ((t * 20) % 4), y - 4 - i, PAL.stoneEdge);
  },
  sweeper: ({ g, t }, a, x, y) => {
    const s = Math.floor(t * 9) % 2 && a.heed < 0.5 ? sprites().sweepA : sprites().sweepB;
    const hop = a.heed > 0.6 && a.on > 0.95 ? Math.round(Math.abs(Math.sin(t * 7 + a.seed)) * 1.4) : 0;
    g.drawImage(a.dir === 1 ? s.right : s.left, x - 4, y - s.h - hop);
    if (a.heed < 0.4) for (let i = 0; i < 2; i++) dot(g, x - a.dir * (5 + ((t * 14 + i * 3) % 6)), y - 1 - ((t * 9 + i * 2) % 3), PAL.hullLight);
    // la duda, en su idioma
    if (a.heed > 0.7) {
      dot(g, x - 1, y - 14 - hop, PAL.sparkLight, 3, 1);
      dot(g, x + 1, y - 13 - hop, PAL.sparkLight, 1, 1);
      if (Math.floor(t * 4) % 2) dot(g, x, y - 11 - hop, PAL.sparkLight);
    }
  },
  mender: ({ g, t }, a, x, y) => {
    const tip = y + Math.round(a.oy);
    dot(g, x - 2, y, PAL.hullLight, 5, 2);
    dot(g, x, y + 2, PAL.hull, 1, Math.max(0, tip - y - 1));
    const s = Math.floor(t * 6) % 2 ? sprites().menderA : sprites().menderB;
    g.drawImage(a.dir === 1 ? s.right : s.left, x - 3, tip);
    if (a.heed < 0.3 && Math.sin(t * 2.3 + a.seed) > 0.1) {
      dot(g, x - 1, tip + 7, NEON.spark[3], 2, 2);
      for (let i = 0; i < 5; i++) {
        const k = (t * 2.2 + i * 0.2) % 1;
        dot(g, x + Math.sin(i * 5 + Math.floor(t * 9)) * 7 * k, tip + 8 + k * k * 14, i % 2 ? NEON.gold[2] : NEON.spark[2]);
      }
    }
  },
  // cámara de techo: gira para no perderlo de vista
  lens: ({ g, t }, a, x, y) => {
    const s = a.dir;
    dot(g, x - 2, y, PAL.hullLight, 5, 2);
    dot(g, x, y + 2, PAL.hull, 1, 3);
    dot(g, x - 4, y + 5, PAL.void, 9, 6);
    dot(g, x - 3, y + 6, PAL.hullEdge, 7, 1);
    dot(g, x - 3, y + 7, PAL.hullLight, 7, 3);
    dot(g, x + (s > 0 ? 3 : -5), y + 6, PAL.void, 3, 4);
    dot(g, x + (s > 0 ? 4 : -4), y + 7, a.heed > 0.2 || Math.floor(t * 1.5 + a.seed) % 3 === 0 ? NEON.spark[3] : NEON.spark[0], 1, 2);
  },
  courier: ({ g, t }, a, x, y) => {
    const s = sprites().courier;
    const bob = Math.round(Math.sin(t * 3 + a.seed));
    g.drawImage(a.dir === 1 ? s.right : s.left, x - 4, y - 8 + bob);
    if (Math.floor(t * 18) % 2) for (const o of [-4, 1]) dot(g, x + o, y - 8 + bob, PAL.hullLight, 2, 1);
    // carga una cápsula chiquita
    const n = NEON[tintOf(a)];
    dot(g, x - 1, y + bob, PAL.hull, 3, 2);
    dot(g, x - 3, y + 2 + bob, PAL.void, 7, 9);
    dot(g, x - 2, y + 3 + bob, n[0], 5, 7);
    dot(g, x - 2, y + 5 + bob + (Math.floor(t * 3) % 2), n[1], 5, 4);
    dot(g, x - 2, y + 3 + bob, n[2], 1, 6);
  },
  collector: drawCollector,
  operator: drawOperator,
  phantom: ({ g, t }, a, x, y) => {
    const n = NEON[(["life", "spark", "gold", "ember", "spark"] as const)[a.variant % 5]];
    dot(g, x - 5, y - 2, PAL.void, 11, 2);
    dot(g, x - 4, y - 2, PAL.hullLight, 9, 1);
    dot(g, x - 2, y - 3, n[2], 5, 1);
    // de cerca se aclara; de lejos parpadea
    const k = 0.55 + a.on * 0.45;
    if (a.on < 0.2 && rand(Math.floor(t * 5 + a.seed)) > 0.8) return;
    g.globalAlpha = 0.55 + a.on * 0.4;
    for (let i = 0; i < 5; i++) dot(g, x - 2 - i, y - 4 - i * 2, n[0], 5 + i * 2, 1);
    PHANTOMS[a.variant % PHANTOMS.length](g, a, t, x, y - 4, n, k);
    g.globalAlpha = 1;
  },
};

export function drawAutomata(f: Frame, list: Auto[]) {
  for (const a of list) {
    const x = Math.round(a.x + (a.kind === "sweeper" || a.kind === "courier" || a.kind === "collector" ? a.ox : 0) - f.camX);
    const y = Math.round(a.y + (a.kind === "courier" ? a.oy : 0) - f.camY);
    if (x < -30 || x > f.w + 30 || y < -60 || y > f.h + 50) continue;
    DRAW[a.kind](f, a, x, y);
  }
}

export function automataLights(list: Auto[]): Light[] {
  return list.flatMap((a): Light[] => {
    if (a.kind === "phantom") return [{ x: a.x, y: a.y - 14, r: 24 + a.on * 14, a: 0.35 + a.on * 0.3, tint: (["life", "spark", "gold", "ember", "spark"] as const)[a.variant % 5] }];
    if (a.kind === "courier") return [{ x: a.x + a.ox, y: a.y + a.oy + 4, r: 17, a: 0.45, tint: tintOf(a) }];
    if (a.kind === "operator") return [{ x: a.x + a.variant * 10, y: a.y - 18, r: 30, a: 0.6, tint: "spark" }];
    if (a.kind === "collector") return [{ x: a.x + a.ox, y: a.y - 10, r: 17, a: 0.4, tint: "gold" }];
    if (a.on < 0.25 || a.kind === "sweeper" || a.kind === "mender") return [];
    return [{ x: a.x, y: a.y - 4, r: 13 * a.on, a: 0.4, tint: a.kind === "lens" ? "spark" : tintOf(a) }];
  });
}
