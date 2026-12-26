import { dot, rand } from "@/game/decor/kit";
import { COPPER, DARK, STEEL, around, forge, type Forge, type Ramp } from "@/game/forge";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";

/**
 * La máquina del cielo: un arco sobre cuatro patas, un corazón de vidrio y, arriba, un pimpollo de metal
 * que se abre como una flor. Le pueden faltar tres piezas, tres cristales y tres llaves.
 */

type G = CanvasRenderingContext2D;

/** Cuántas cosas de cada tipo lleva. */
export const EACH = 3;

export type MachineState = {
  parts: boolean[];
  crystals: boolean[];
  keys: boolean[];
  /** Cuánta luz tiene el corazón, 0 a 1. */
  charge: number;
  failing: boolean;
  /** Dispara hacia arriba. */
  powered: boolean;
  /** Cuánto se abrió la flor, 0 a 1. */
  bloom: number;
};

const every = (v: boolean) => Array.from({ length: EACH }, () => v);
export const wholeMachine = (more: Partial<MachineState> = {}): MachineState => ({ parts: every(true), crystals: every(true), keys: every(true), charge: 0, failing: false, powered: false, bloom: 0, ...more });

const W = 132;
const H = 142;
const CX = W / 2;
/** Fila del piso en el dibujo. */
const FLOOR = H - 3;
/** Alturas desde el piso. */
export const HEART = 66;
const HEART_R = 12;
const COLLAR = 92;
const TIP = 122;

/** Dónde va cada cosa, desde el centro y el piso. */
export const SLOTS = {
  part: [{ x: -35, up: 49 }, { x: 35, up: 50 }, { x: 0, up: TIP }],
  crystal: [{ x: -27, up: HEART }, { x: 27, up: HEART }, { x: 0, up: 41 }],
  key: [{ x: -8, up: COLLAR + 4 }, { x: 0, up: COLLAR + 4 }, { x: 8, up: COLLAR + 4 }],
} as const;
export type SlotKind = keyof typeof SLOTS;

const at = (x: number, up: number): [number, number] => [CX + x, FLOOR - up];

function legs(f: Forge) {
  // las de atrás, más oscuras
  for (const s of [-1, 1]) f.tube(at(s * 30, 2), at(s * 13, 52), 4, 3, DARK);
  for (const s of [-1, 1]) {
    f.plate([at(s * 60, 0), at(s * 60, 5), at(s * 54, 9), at(s * 40, 9), at(s * 34, 5), at(s * 34, 0)], STEEL, 0.3);
    f.tube(at(s * 47, 8), at(s * 38, 38), 6.5, 5.5, STEEL);
    f.tube(at(s * 39, 34), at(s * 20, 60), 5.5, 5, STEEL);
    // rodilla y abrazaderas
    f.ball(...at(s * 38, 37), 7, STEEL);
    f.ball(...at(s * 38, 37), 3.4, COPPER);
    f.tube(at(s * 45.6, 14), at(s * 44.6, 17), 7.6, 7.6, COPPER);
    // pistón
    f.tube(at(s * 34, 11), at(s * 27, 45), 1.6, 1.6, COPPER);
    f.tube(at(s * 34, 9), at(s * 31, 27), 2.6, 2.6, DARK);
  }
}

function heart(f: Forge) {
  f.ring(...at(0, HEART), HEART_R + 6, 5.5, STEEL);
  f.ring(...at(0, HEART), HEART_R + 1, 1.6, COPPER);
  for (const [x, y] of around(...at(0, HEART), HEART_R + 6, 10, 0.31)) f.dot(x - 0.5, y - 0.5, PAL.metalLight);
  // zócalos de los cristales
  for (const { x, up } of SLOTS.crystal) {
    const [px, py] = at(x, up);
    if (x) f.plate([[px - 5, py - 5], [px + 5, py - 5], [px + 5, py + 5], [px - 5, py + 5]], DARK, 0.3);
    else f.plate([[px - 6, py - 8], [px + 6, py - 8], [px + 4, py - 2], [px - 4, py - 2]], DARK, 0.3);
  }
  f.cut(...at(0, HEART), HEART_R);
}

function tower(f: Forge) {
  f.drum(CX, FLOOR - COLLAR + 1, 26, 34, 6, STEEL);
  f.drum(CX, FLOOR - COLLAR - 9, 28, 28, 10, STEEL);
  f.drum(CX, FLOOR - COLLAR - 11, 32, 32, 3, COPPER);
  f.drum(CX, FLOOR - TIP + 1, 13, 20, 18, STEEL);
  f.drum(CX, FLOOR - TIP + 9, 20, 20, 3, COPPER);
  f.drum(CX, FLOOR - TIP - 1, 18, 18, 4, COPPER);
  // canal por donde sube la luz
  for (let up = COLLAR + 12; up < TIP - 1; up++) f.dot(CX - 2, FLOOR - up, PAL.void, 4, 1);
  for (const { x, up } of SLOTS.key) f.ball(...at(x, up), 3.4, DARK);
}

let body: HTMLCanvasElement | null = null;
const frame = () => (body ??= forge(W, H, (f) => {
  legs(f);
  heart(f);
  tower(f);
}));

// ---------- piezas sueltas ----------
const PART_SIZE = 30;
const PARTS: ((f: Forge) => void)[] = [
  // engranaje
  (f) => {
    f.gear(15, 15, 9, 9, COPPER);
    f.ring(15, 15, 5, 1.4, COPPER);
    f.ball(15, 15, 2.4, STEEL);
  },
  // bobina
  (f) => {
    f.drum(15, 5, 12, 12, 3, STEEL);
    for (let i = 0; i < 4; i++) f.drum(15, 8 + i * 3, 10, 10, 3, COPPER);
    f.drum(15, 20, 12, 12, 3, STEEL);
    f.drum(15, 2, 4, 4, 3, STEEL);
  },
  // corona: donde nacen los pétalos, con su lente
  (f) => {
    f.ring(15, 16, 6, 2.2, COPPER);
    f.ball(15, 16, 4, ["#10264f", PAL.sparkDark, PAL.spark, "#5fc0ff", PAL.sparkLight, PAL.bone]);
    for (const s of [-1, 1]) f.tube([15 + s * 8, 16], [15 + s * 11, 13], 1.6, 1, STEEL);
  },
];
const loose: HTMLCanvasElement[] = [];
export const partArt = (n: number) => (loose[n] ??= forge(PART_SIZE, PART_SIZE, PARTS[n % PARTS.length]));
export function drawPart(g: G, n: number, x: number, y: number) {
  g.drawImage(partArt(n), Math.round(x - PART_SIZE / 2), Math.round(y - PART_SIZE / 2));
}

/** Cristal: facetas que miran a la izquierda, al frente y a la derecha. */
export function drawGem(g: G, x: number, y: number, lit: boolean, t: number, size = 1) {
  const [dark, base, light, white] = NEON.spark;
  const h = Math.round(6 * size);
  for (let j = -h; j <= h; j++) {
    const half = Math.max(0, Math.round((h - Math.abs(j)) * 0.62));
    dot(g, x - half - 1, y + j, PAL.void, half * 2 + 3, 1);
  }
  for (let j = -h + 1; j < h; j++) {
    const half = Math.max(0, Math.round((h - Math.abs(j)) * 0.62) - (Math.abs(j) > h - 2 ? 1 : 0));
    dot(g, x - half, y + j, lit ? light : base, half + 1, 1);
    dot(g, x + 1, y + j, lit ? base : dark, half, 1);
    dot(g, x - half, y + j, lit ? white : light, half ? 1 : 0, 1);
  }
  if (lit && Math.sin(t * 5 + x) > 0) dot(g, x, y - 2, white, 1, 3);
}

// ---------- pimpollo ----------
const BUD_W = 96;
const BUD_H = 62;
const BUD_Y = 48;
/** Aperturas que se hornean: de cerrado a abierto del todo. */
const STAGES = 14;
const GOLD: Ramp = ["#7a3a14", PAL.rust, PAL.rustLight, PAL.copper, PAL.emberLight, PAL.emberHot];

/** Un pétalo: `lean` de 0 (parado) a 1 (acostado). Se ensancha en el medio y termina en punta. */
function petal(f: Forge, side: number, lean: number, long: number, ramp: Ramp) {
  const spine: [number, number, number][] = [];
  let [x, y] = [BUD_W / 2 + side * 4, BUD_Y];
  for (let i = 0; i <= long; i++) {
    const k = i / long;
    const a = side * (-0.2 + k * 0.1 + lean * (0.5 + k * 1.15));
    spine.push([x, y, 0.6 + Math.sin(Math.min(1, k * 0.9 + 0.16) * Math.PI) * (4.6 - lean * 1.4)]);
    x += Math.sin(a);
    y -= Math.cos(a);
  }
  f.shape(0, 0, BUD_W, BUD_H, ramp, (px, py) => {
    let best = 1;
    let light: number | null = null;
    for (const [cx, cy, r] of spine) {
      const [nx, ny] = [(px - cx) / r, (py - cy) / r];
      const d = nx * nx + ny * ny;
      if (d > best) continue;
      best = d;
      // nervadura en el medio
      light = d < 0.05 ? 0.15 : Math.max(0, Math.min(0.99, 0.5 - nx * 0.38 - ny * 0.2));
    }
    return light;
  });
}

const buds = new Map<string, HTMLCanvasElement>();
function bud(bloom: number, lit: boolean): HTMLCanvasElement {
  const step = Math.round(Math.max(0, Math.min(1, bloom)) * (STAGES - 1));
  const key = `${step}${lit}`;
  let c = buds.get(key);
  if (!c) {
    const k = step / (STAGES - 1);
    c = forge(BUD_W, BUD_H, (f) => {
      const front = lit ? GOLD : STEEL;
      const back = lit ? COPPER : DARK;
      for (const s of [-1, 1]) petal(f, s * 0.6, k * 0.5, 25, back);
      for (const s of [-1, 1]) petal(f, s, k, 28, front);
      if (k < 0.45) petal(f, 0.001, 0, Math.round(24 * (1 - k)), front);
      f.drum(BUD_W / 2, BUD_Y - 1, 16, 14, 5, COPPER);
    });
    buds.set(key, c);
  }
  return c;
}

/** Lo que falta se marca con puntos, para saber dónde va. */
function ghost(g: G, kind: SlotKind, n: number, x: number, y: number, t: number) {
  const r = kind === "part" ? 10 : kind === "crystal" ? 6 : 3;
  const on = Math.sin(t * 2.4 + n) > -0.3;
  around(x, y, r, kind === "key" ? 6 : 12, t * 0.4).forEach(([px, py], i) => (i + n) % 2 && dot(g, px, py, on ? PAL.mossGlowDark : PAL.barkLight));
}

const socket = (kind: SlotKind, n: number, x: number, ground: number) => [x + SLOTS[kind][n].x, ground - SLOTS[kind][n].up] as const;

function drawHeart(g: G, x: number, y: number, s: MachineState, t: number) {
  const r = HEART_R - 1;
  const ramp = s.failing ? [PAL.roseDark, "#a8284a", PAL.rose, PAL.bone] : NEON.gold;
  const level = r - s.charge * r * 2;
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j));
    const wave = Math.sin(t * 3 + j) * 0.6;
    dot(g, x - half, y + j, j + wave > level ? (j < level + 2 ? ramp[3] : j > r * 0.5 ? ramp[1] : ramp[2]) : j < -r * 0.3 ? "#101a2c" : "#0b1220", half * 2 + 1, 1);
  }
  // reflejo del vidrio
  dot(g, x - 6, y - 7, "#5f7ba0", 3, 1);
  dot(g, x - 8, y - 5, "#5f7ba0", 1, 4);
  if (s.charge > 0) for (let i = 0; i < 5; i++) {
    const k = (t * (0.5 + rand(i) * 0.5) + rand(i + 9)) % 1;
    const by = r - k * r * 2 * s.charge;
    dot(g, x + Math.sin(i * 2.4 + t) * 5, y + by, ramp[3]);
  }
}

export function drawMachine(g: G, x: number, ground: number, t: number, s: MachineState) {
  const [ox, oy] = [Math.round(x - CX), ground - FLOOR];
  const top = ground - TIP;
  if (s.parts[2]) g.drawImage(bud(s.bloom, s.powered || s.bloom > 0.3), Math.round(x - BUD_W / 2), top - BUD_Y);
  drawHeart(g, x, ground - HEART, s, t);
  g.drawImage(frame(), ox, oy);
  const hot = s.failing ? [PAL.roseDark, PAL.rose, PAL.bone] : [NEON.gold[1], NEON.gold[2], NEON.gold[3]];
  // el canal se llena igual que el corazón
  const span = TIP - COLLAR - 13;
  const full = s.powered ? span : Math.round(span * Math.max(0, s.charge * 1.6 - 0.6));
  for (let j = 0; j < full; j++) dot(g, x - 2, ground - COLLAR - 12 - j, Math.sin(j * 0.6 - t * 12) > 0 ? hot[2] : hot[1], 4, 1);
  for (let n = 0; n < EACH; n++) {
    const [kx, ky] = socket("key", n, x, ground);
    if (s.keys[n]) {
      dot(g, kx - 2, ky - 1, NEON.life[1], 4, 3);
      dot(g, kx - 1, ky - 2, NEON.life[2], 2, 5);
      dot(g, kx - 1, ky - 1, NEON.life[3], 1, 1);
    } else ghost(g, "key", n, kx, ky, t);
    const [cx, cy] = socket("crystal", n, x, ground);
    if (s.crystals[n]) drawGem(g, cx, cy, true, t);
    else ghost(g, "crystal", n, cx, cy, t);
    const [px, py] = socket("part", n, x, ground);
    if (!s.parts[n]) ghost(g, "part", n, px, py, t);
    else if (n < 2) drawPart(g, n, px, py);
  }
  if (!s.parts[2]) for (let i = 0; i < 5; i++) dot(g, x - 6 + i * 3, top - 2 - Math.round(rand(i) * 5), PAL.metalDark, 1, 4 + Math.round(rand(i) * 4));
  overgrown(g, x, ground);
}

let bigRing: HTMLCanvasElement | null = null;
/** El corazón solo, dibujado a tamaño de primer plano. */
export function drawBigHeart(g: G, x: number, y: number, z: number, s: MachineState, t: number) {
  const r = HEART_R * z;
  const half = (HEART_R + 14) * z;
  bigRing ??= forge(half * 2, half * 2, (f) => {
    f.ring(half, half, (HEART_R + 7) * z, 5.6 * z, STEEL);
    f.ring(half, half, (HEART_R + 11.6) * z, 1.1 * z, DARK);
    f.ring(half, half, (HEART_R + 1) * z, 1.5 * z, COPPER);
    for (const [px, py] of around(half, half, (HEART_R + 7) * z, 12, 0.26)) f.ball(px, py, z * 0.9, COPPER);
    for (const [px, py] of around(half, half, (HEART_R + 7) * z, 12)) f.plate([[px - z * 2, py - z * 0.4], [px + z * 2, py - z * 0.4], [px + z * 2, py + z * 0.4], [px - z * 2, py + z * 0.4]], DARK, 0.2);
    f.cut(half, half, HEART_R * z);
  });
  const ramp = s.failing ? [PAL.roseDark, "#a8284a", PAL.rose, PAL.bone] : [NEON.gold[1], "#f0c840", NEON.gold[2], NEON.gold[3]];
  const level = r - s.charge * r * 2;
  for (let j = -r; j <= r; j++) {
    const wide = Math.floor(Math.sqrt(r * r - j * j));
    dot(g, x - wide, y + j, j < -r * 0.2 ? "#101a2c" : "#0b1220", wide * 2, 1);
    if (j < level - 4) continue;
    if (j < level + 5) {
      // la superficie se hamaca
      for (let i = -wide; i < wide; i += 2) if (j > level + Math.sin(i * 0.06 + t * 2.4) * 3) dot(g, x + i, y + j, ramp[3], 2, 1);
      continue;
    }
    const deep = (j - level) / (r * 2);
    dot(g, x - wide, y + j, deep > 0.62 ? ramp[0] : deep > 0.34 ? ramp[1] : ramp[2], wide * 2, 1);
    if (deep < 0.6) dot(g, x + Math.sin(j * 0.09 + t * 1.6) * wide * 0.5 - 7, y + j, ramp[3], 5, 1);
  }
  for (let i = 0; i < 14; i++) {
    const k = (t * (0.2 + rand(i) * 0.25) + rand(i + 9)) % 1;
    const by = r - k * r * 2 * s.charge;
    const span = Math.sqrt(Math.max(0, r * r - by * by)) * 0.8;
    const size = 2 + rand(i + 5) * 4;
    dot(g, x + (rand(i + 3) - 0.5) * 2 * span + Math.sin(t * 2 + i) * 3, y + by, ramp[3], size, size);
  }
  // reflejos del vidrio
  g.globalAlpha = 0.4;
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * (1.08 + i * 0.011);
    dot(g, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, PAL.bone, z * 0.8, z * 0.8);
  }
  g.globalAlpha = 1;
  g.drawImage(bigRing, Math.round(x - half), Math.round(y - half));
  for (const s2 of [-1, 1]) drawGem(g, Math.round(x + s2 * (HEART_R + 15) * z), Math.round(y), true, t, z * 0.95);
}

/** Hace mucho que nadie viene: raíces en las patas y musgo que cuelga. */
function overgrown(g: G, x: number, ground: number) {
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
    const k = i / 26;
    const lx = x + s * (52 - k * 10) + Math.sin(i * 0.7 + s) * 5;
    dot(g, lx, ground - 1 - i * 1.3, i % 5 ? PAL.barkLight : PAL.mossGlowDark, 1, 2);
    if (i % 6 === 2) dot(g, lx + 1, ground - 2 - i * 1.3, PAL.mossGlowDark, 2, 1);
  }
  for (let i = 0; i < 9; i++) {
    const mx = x - 20 + i * 5;
    if (Math.abs(mx - x) < 8) continue;
    const len = 3 + Math.floor(rand(i + 3) * 7);
    const y = ground - HEART + Math.round(Math.sqrt(Math.max(0, 23 * 23 - (mx - x) ** 2)));
    dot(g, mx, y, PAL.mossGlowDark, 1, len);
    if (rand(i) > 0.6) dot(g, mx, y + len, PAL.mossGlow);
  }
}

/** El rayo, desde la flor hasta el borde de arriba de la pantalla. */
export function drawRay(g: G, x: number, ground: number, t: number, power: number) {
  if (power <= 0) return;
  const n = NEON.gold;
  for (let y = ground - TIP - 4; y > -4; y -= 2) {
    const w = (7 + Math.sin(y * 0.16 + t * 16) * 1.6 + Math.sin(y * 0.05 - t * 9) * 1.4) * power;
    dot(g, x - w - 4, y, n[0], (w + 4) * 2, 2);
    dot(g, x - w - 1, y, n[1], (w + 1) * 2, 2);
    dot(g, x - w + 1, y, n[2], (w - 1) * 2, 2);
    dot(g, x - w * 0.4, y, n[3], w * 0.8, 2);
  }
}

export const machineLights = (x: number, ground: number, t: number, s: MachineState): Light[] => [
  { x, y: ground - HEART, r: 30 + s.charge * 70 + Math.sin(t * 2) * 2, a: 0.55 + s.charge * 0.4, tint: s.failing ? "rose" : s.charge ? "gold" : "life" },
  { x, y: ground - TIP - 8, r: 34, a: 0.45, tint: "life" },
  ...SLOTS.crystal.flatMap((c, i) => (s.crystals[i] ? [{ x: x + c.x, y: ground - c.up, r: 26, a: 0.7, tint: "spark" as const }] : [])),
  ...SLOTS.part.slice(0, 2).map((c) => ({ x: x + c.x, y: ground - c.up, r: 26, a: 0.4, tint: "life" as const })),
];
