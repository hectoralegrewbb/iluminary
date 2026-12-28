import { rand } from "@/game/decor/kit";
import { bar, box, disc, forge, moss, type Metal } from "@/game/decor/forge";
import { drawText } from "@/game/font";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/** Lo que quedó en la vereda. Se arma con las piezas del taller (forge.ts), con contorno, brillo y sombra. */

type G = CanvasRenderingContext2D;
const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

const PAINT: Metal = ["#d06a52", PAL.paint, PAL.paintDark];
const CREAM: Metal = ["#efe3c6", PAL.cream, PAL.creamDark];
const GREEN: Metal = ["#4f9482", PAL.kiosk, PAL.kioskDark];
const IRON: Metal = [PAL.metal, PAL.metalDark, PAL.roadDark];

/** Voluta de fileteado: un rulo dorado con su hojita. */
function scroll(g: G, x: number, y: number, s: 1 | -1) {
  for (const [dx, dy] of [[0, 2], [1, 1], [2, 0], [3, 0], [4, 1], [4, 2], [3, 3], [2, 2]]) px(g, x + s * dx, y + dy, PAL.gold);
  px(g, x + s * 5, y + 3, PAL.leaf);
  px(g, x + s * 6, y + 2, PAL.leaf);
}

function wheel(g: G, x: number, y: number, flat: boolean) {
  disc(g, x, y + (flat ? 1 : 0), 5, [PAL.roadLight, "#17151f", PAL.void]);
  disc(g, x, y + (flat ? 1 : 0), 2, [PAL.metalLight, PAL.metal, PAL.metalDark]);
  if (flat) px(g, x - 7, y + 5, PAL.void, 14, 2);
}

/** Manchas de óxido que se comen la chapa y chorrean para abajo. */
function corrode(g: G, x: number, y: number, w: number, h: number, spots: number, n: number) {
  for (let k = 0; k < spots; k++) {
    const cx = x + rand(n + k * 2.3) * w;
    const cy = y + rand(n + k * 5.1) * h;
    const r = 1.5 + rand(n + k * 3.7) * 3.5;
    for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) {
      const [px0, py0] = [Math.round(cx + i), Math.round(cy + j)];
      if (px0 < x || px0 >= x + w || py0 < y || py0 >= y + h) continue;
      const d = Math.hypot(i / 1.3, j) / r;
      const v = rand(px0 * 3.1 + py0 * 7.7 + n);
      if (d < 0.45 && v > 0.3) px(g, px0, py0, v > 0.75 ? PAL.void : PAL.emberDeep);
      else if (d < 1 && v > 0.25) px(g, px0, py0, v > 0.7 ? PAL.rustLight : PAL.rust);
    }
    const drip = 2 + Math.floor(rand(n + k * 9.1) * 7);
    for (let j = 0; j < drip && cy + r + j < y + h; j++) px(g, cx, cy + r + j, j < drip / 2 ? PAL.rust : PAL.emberDeep);
  }
}

/** Impactos de bala: agujero negro con el borde levantado. */
function shots(g: G, list: [number, number][]) {
  for (const [x, y] of list) {
    px(g, x - 1, y - 1, PAL.rustLight, 3, 3);
    px(g, x, y - 1, PAL.creamDark);
    px(g, x, y, PAL.void, 1, 1);
  }
}

/** Hueco de ventana sin vidrio, con los dientes que quedaron en el marco. */
function smashed(g: G, x: number, y: number, w: number, h: number, n: number) {
  px(g, x, y, PAL.void, w, h);
  px(g, x + 1, y + 1, PAL.roadVoid, w - 2, h - 2);
  // un asiento, adentro
  if (rand(n) > 0.4) px(g, x + 2, y + h - 4, PAL.roadDark, 3, 3);
  for (let i = 1; i < w - 1; i++) {
    const low = Math.floor(rand(n + i * 1.9) ** 2 * 5);
    const high = Math.floor(rand(n + i * 4.3) ** 3 * 4);
    if (low) px(g, x + i, y + h - 1 - low, low > 2 ? PAL.roadEdge : "#22304c", 1, low);
    if (high) px(g, x + i, y + 1, "#22304c", 1, high);
  }
}

/** El colectivo, después de la guerra. Quemado, no le queda ni la pintura. */
const wreck = (burnt: boolean) => forge(80, 36, (g) => {
  const shell: Metal = burnt ? ["#6b4a3c", "#33262c", PAL.void] : [PAL.cream, "#a8977c", PAL.creamDark];
  box(g, 1, 5, 76, 24, shell, 0.1);
  px(g, 3, 4, PAL.void, 72, 1);
  px(g, 4, 5, shell[0], 70, 1);
  // la franja quedó a pedazos
  for (let x = 2; x < 76; x++) if (!burnt && rand(Math.floor(x / 3) * 2.7) > 0.3) {
    px(g, x, 19, PAL.paint, 1, 5);
    px(g, x, 19, "#c25a48");
    if (rand(x) > 0.35) px(g, x, 18, PAL.goldDark);
  }
  if (!burnt) {
    scroll(g, 31, 20, 1);
    scroll(g, 49, 20, -1);
  }
  corrode(g, 2, 6, 74, 22, burnt ? 26 : 17, burnt ? 40 : 11);
  for (let i = 0; i < 5; i++) smashed(g, 5 + i * 10, 8, 9, 9, i * 7 + (burnt ? 3 : 1));
  // la puerta se salió y cuelga
  px(g, 56, 7, PAL.void, 9, 22);
  for (let j = 0; j < 19; j++) px(g, 61 + Math.floor(j / 4), 10 + j, burnt ? PAL.rust : PAL.metalDark, 4, 1);
  for (let j = 0; j < 7; j++) px(g, 62 + Math.floor(j / 4), 12 + j, PAL.roadVoid, 2, 1);
  smashed(g, 68, 9, 8, 9, 5);
  // un boquete en el costado, con la chapa doblada para afuera y las costillas a la vista
  const [hx, hy] = burnt ? [22, 21] : [41, 22];
  for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++) {
    const d = Math.hypot(x / 1.35, y) + rand((x + 20) * 3.3 + y * 1.7) * 1.6;
    if (hy + y > 28 || d > 6.6) continue;
    px(g, hx + x, hy + y, d > 5.4 ? (x + y < 0 ? PAL.rustLight : PAL.emberDeep) : PAL.void);
  }
  for (const o of [-3, 2]) px(g, hx + o, hy - 5, PAL.metalDark, 1, 11);
  px(g, hx - 5, hy + 1, PAL.metalDark, 10, 1);
  // techo hundido por algo que cayó
  const dent = burnt ? 50 : 13;
  for (let i = -10; i <= 10; i++) {
    const deep = Math.round(Math.cos((i / 10) * 1.57) * 4);
    g.clearRect(dent + i, 3, 1, 1 + deep);
    px(g, dent + i, 4 + deep, PAL.void);
    px(g, dent + i, 5 + deep, shell[0]);
  }
  shots(g, burnt ? [[36, 25], [70, 23]] : [[7, 22], [11, 25], [16, 21], [22, 26], [28, 23], [54, 11], [71, 22], [74, 26]]);
  // hollín que subió por las ventanas
  if (burnt) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 9; k++) if (rand(i * 9 + j * 3 + k * 1.3) > j * 0.24) px(g, 5 + i * 10 + k, 7 - j, PAL.void);
  // cartel de destino, torcido
  px(g, 65, 1, PAL.void, 12, 8);
  px(g, 66, 2, PAL.metalDark, 10, 1);
  if (!burnt) drawText(g, "10", 67, 3, PAL.emberDark);
  else for (const [a, b] of [[67, 7], [70, 4], [73, 6]]) px(g, a, b, PAL.rust, 2, 1);
  px(g, 74, 21, PAL.void, 3, 4);
  px(g, 3, 28, PAL.void, 73, 2);
  // hierros que cuelgan del piso
  for (const [x, h] of [[24, 4], [33, 3], [44, 5], [63, 3]]) px(g, x, 30, PAL.rust, 1, h);
  // adelante quedó apoyado en la llanta; atrás, sobre un bloque
  if (burnt) {
    disc(g, 15, 31, 3, [PAL.rustLight, PAL.rust, PAL.emberDeep]);
    disc(g, 53, 31, 3, [PAL.rustLight, PAL.rust, PAL.emberDeep]);
  } else {
    wheel(g, 15, 29, true);
    box(g, 48, 30, 9, 6, [PAL.roadEdge, PAL.roadLight, PAL.road], 0);
    disc(g, 53, 29, 2, [PAL.rustLight, PAL.rust, PAL.emberDeep]);
  }
  moss(g, burnt ? 4 : 28, 4, burnt ? 18 : 22);
  if (!burnt) moss(g, 57, 28, 7);
});

const busstop = () => forge(43, 33, (g) => {
  bar(g, 4, 6, 4, 31, 2, IRON);
  bar(g, 35, 9, 35, 31, 2, IRON);
  // del vidrio del fondo quedaron las puntas
  for (let i = 0; i < 27; i++) {
    const low = Math.floor(3 + rand(i * 1.7) ** 2 * 11);
    px(g, 7 + i, 24 - low, "#1b2740", 1, low);
    px(g, 7 + i, 24 - low, PAL.roadEdge);
  }
  box(g, 9, 9, 9, 12, [PAL.cream, "#a8977c", PAL.creamDark], 0.12);
  px(g, 11, 11, PAL.paintDark, 5, 3);
  px(g, 11, 15, PAL.creamDark, 5, 1);
  // la esquina de abajo del aviso, arrancada
  for (let j = 0; j < 5; j++) g.clearRect(18 - j, 16 + j, j + 1, 1);
  // techo vencido hacia un lado
  for (let i = 0; i < 41; i++) {
    const y = 2 + Math.floor((i / 41) ** 2 * 5);
    px(g, i, y, PAL.void, 1, 6);
    px(g, i, y + 1, PAL.roadEdge);
    px(g, i, y + 2, rand(i * 2.1) > 0.7 ? PAL.rust : PAL.roadLight, 1, 2);
    px(g, i, y + 4, PAL.road);
  }
  for (let i = 0; i < 6; i++) g.clearRect(22 + i, 0, 1, 7 + (i % 3));
  box(g, 9, 25, 23, 3, [PAL.brickLight, PAL.brick, PAL.paintDark], 0.1);
  g.clearRect(20, 25, 4, 3);
  for (const x of [11, 29]) px(g, x, 28, PAL.metalDark, 1, 4);
  box(g, 37, 10, 5, 7, PAINT, 0.2);
  shots(g, [[12, 18], [28, 5], [39, 14]]);
  moss(g, 2, 2, 15);
  px(g, 2, 31, PAL.roadVoid, 6, 2);
  px(g, 33, 31, PAL.roadVoid, 6, 2);
});

const newsstand = () => forge(37, 33, (g) => {
  box(g, 3, 6, 31, 26, GREEN, 0.14);
  for (let i = 0; i < 6; i++) {
    px(g, 5 - i, i, PAL.void, 27 + i * 2, 1);
    px(g, 6 - i, i, i % 2 ? PAL.kiosk : "#4f9482", 25 + i * 2, 1);
  }
  corrode(g, 3, 1, 30, 30, 9, 23);
  // cortina reventada de un lado
  px(g, 6, 10, PAL.void, 25, 13);
  for (let j = 0; j < 9; j++) px(g, 7, 11 + j, j % 2 ? PAL.metalDark : PAL.metal, 15 + Math.round(Math.sin(j * 0.6) * 3) - (j > 5 ? 4 : 0), 1);
  for (let j = 0; j < 7; j++) px(g, 23 + Math.floor(j / 2), 12 + j, j % 2 ? PAL.metalDark : PAL.metal, 5, 1);
  const covers = [PAL.paint, PAL.spark, PAL.gold, PAL.leaf, PAL.cream];
  for (const [i, x, y] of [[0, 7, 20], [1, 13, 21], [3, 25, 20]]) {
    px(g, x, y, "#a8977c", 4, 4);
    px(g, x, y, covers[i], 4, 1);
    px(g, x + 1, y + 2, PAL.creamDark, 2, 1);
  }
  box(g, 4, 24, 29, 7, GREEN, 0.16);
  px(g, 7, 27, PAL.kioskDark, 23, 1);
  shots(g, [[9, 28], [15, 26], [28, 29], [31, 9]]);
  px(g, 24, 28, "#a8977c", 8, 3);
  px(g, 24, 29, PAL.creamDark, 8, 1);
  moss(g, 1, 5, 14);
});

const lamppost = () => forge(23, 45, (g) => {
  bar(g, 11, 10, 11, 42, 1, IRON);
  box(g, 8, 39, 7, 6, IRON, 0);
  box(g, 9, 30, 5, 3, IRON, 0);
  // brazos con voluta
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) px(g, 11 + s * i, 11 - Math.round(Math.sin((i / 7) * 1.57) * 3), i > 6 ? PAL.metalDark : PAL.metal, 1, 2);
  px(g, 11, 5, PAL.metal, 1, 6);
  px(g, 10, 4, PAL.gold, 3, 1);
  for (const x of [3, 19]) {
    disc(g, x, 4, 3, [PAL.roadLight, PAL.road, PAL.roadDark]);
    px(g, x - 1, 0, PAL.metalDark, 3, 1);
  }
});

const phone = () => forge(13, 25, (g) => {
  bar(g, 6, 12, 6, 23, 1, IRON);
  // la campana naranja
  for (let j = 0; j < 12; j++) {
    const half = j < 6 ? Math.round(Math.sqrt(36 - (6 - j) ** 2)) : 6;
    px(g, 6 - half, j, PAL.void, half * 2 + 1, 1);
    if (half > 1) px(g, 7 - half, j, j < 2 ? "#f0995a" : PAL.ember, half * 2 - 1, 1);
    if (half > 2) px(g, 5 + half, j, PAL.emberDark, 1, 1);
  }
  px(g, 3, 4, PAL.void, 7, 8);
  px(g, 4, 5, PAL.roadDark, 5, 6);
  px(g, 5, 6, PAL.metalLight, 3, 2);
  for (const [x, y] of [[5, 9], [7, 9], [6, 9]]) px(g, x, y, PAL.metal);
  // el tubo cuelga del cable
  px(g, 10, 12, PAL.metalDark, 1, 5);
  px(g, 9, 17, PAL.void, 3, 4);
  px(g, 10, 17, PAL.metal, 1, 4);
  box(g, 3, 22, 8, 3, IRON, 0);
});

const streetclock = () => forge(15, 41, (g) => {
  bar(g, 7, 14, 7, 38, 1, IRON);
  box(g, 4, 36, 8, 5, IRON, 0);
  disc(g, 7, 7, 6, IRON);
  disc(g, 7, 7, 4, CREAM);
  // las tres y diez, para siempre
  px(g, 7, 7, PAL.void, 3, 1);
  px(g, 8, 5, PAL.void, 1, 1);
  px(g, 7, 6, PAL.void, 1, 2);
  px(g, 5, 0, PAL.gold, 5, 1);
});

const MAKERS = { bus: () => wreck(false), burntBus: () => wreck(true), busstop, newsstand, lamppost, phone, streetclock };
export type AvenueArt = keyof typeof MAKERS;
const cache = new Map<AvenueArt, Sprite>();
export function avenueArt(kind: AvenueArt): Sprite {
  let s = cache.get(kind);
  if (!s) cache.set(kind, (s = MAKERS[kind]()));
  return s;
}
export const isAvenueArt = (k: string): k is AvenueArt => Object.hasOwn(MAKERS, k);

// ---------- Jacarandá ----------

/** Cuánto floreció, en pasos: cada uno se pinta una vez. */
export const BLOOM_STEPS = 8;
const trees = new Map<string, HTMLCanvasElement>();
const TREE_W = 76;
export const TREE_TOP = 14;

/** Ramas de la copa: hacia dónde salen y qué tan lejos. */
const LIMBS: [side: number, reach: number, rise: number][] = [[-1, 27, 13], [-1, 15, 20], [1, 13, 21], [1, 28, 12], [1, 5, 25]];

export function jacaranda(tall: number, step: number, n: number): HTMLCanvasElement {
  const key = `${tall}:${step}:${n}`;
  const hit = trees.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = TREE_W;
  c.height = tall + TREE_TOP;
  const g = c.getContext("2d")!;
  const mid = TREE_W / 2;
  const base = c.height;
  const fork = base - Math.round(tall * 0.5);
  const sway = (y: number) => Math.sin(y * 0.11 + n) * 1.6;
  // tronco
  for (let y = base; y > fork; y--) {
    const thick = 3 + Math.round(((y - fork) / (base - fork)) ** 3 * 4);
    const x = mid + sway(y) - thick / 2;
    px(g, x - 1, y - 1, PAL.void, thick + 2, 1);
    px(g, x, y - 1, "#4a3a42", thick, 1);
    px(g, x, y - 1, "#6d5760", 1, 1);
    px(g, x + thick - 1, y - 1, "#2f2530", 1, 1);
    if (rand(y * 1.7 + n) > 0.7) px(g, x + 1, y - 1, "#2f2530");
  }
  const tips: { x: number; y: number; r: number }[] = [];
  LIMBS.forEach(([side, reach, rise], i) => {
    const up = Math.min(rise + tall * 0.12, fork - 9);
    const wide = reach * (0.9 + rand(i + n) * 0.2);
    for (let k = 0; k <= 26; k++) {
      const v = k / 26;
      const x = mid + sway(fork) + side * wide * v;
      const y = fork - up * Math.sin(v * 1.45);
      px(g, x - 1, y - 1, PAL.void, 4, 3);
    }
    for (let k = 0; k <= 26; k++) {
      const v = k / 26;
      const x = mid + sway(fork) + side * wide * v;
      const y = fork - up * Math.sin(v * 1.45);
      px(g, x, y, v < 0.5 ? "#5b4750" : "#4a3a42", v < 0.45 ? 2 : 1, 1);
      if (k % 7 === 5) tips.push({ x, y, r: 4 + rand(k + i * 3 + n) * 3.5 });
    }
    tips.push({ x: mid + sway(fork) + side * wide, y: fork - up, r: 6.5 });
  });
  // copa: primero la sombra, después el cuerpo y al final la luz de arriba
  const grow = step / BLOOM_STEPS;
  if (grow > 0) for (const [shift, color, scale, keep] of [[2, PAL.petalDark, 1, 0.16], [0, PAL.petal, 0.86, 0.34], [-2, PAL.petalLight, 0.55, 0.62]] as const) {
    tips.forEach((p, i) => {
      const r = p.r * scale * Math.min(1, grow * 1.5 - (i % 5) * 0.1);
      if (r < 1) return;
      for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r * 1.25); x <= r * 1.25; x++) {
        const d = Math.hypot(x / 1.25, y) / r;
        // de a racimos de dos por dos: así se ven las ramas entre las flores
        const v = rand(Math.floor((p.x + x) / 2) * 1.3 + Math.floor((p.y + y) / 2) * 7.9 + n);
        // borde deshilachado: racimos, no una nube
        if (d > 1 || v < keep || (d > 0.62 && v < 0.55)) continue;
        px(g, Math.round(p.x + x), Math.round(p.y + y + shift), color);
      }
    });
  }
  else for (const p of tips) for (let k = 0; k < 3; k++) px(g, p.x + (k - 1) * 2, p.y - 2 - (k % 2) * 2, "#4a3a42", 1, 3);
  trees.set(key, c);
  return c;
}
