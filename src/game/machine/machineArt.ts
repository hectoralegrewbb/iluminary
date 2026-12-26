import { bar, box, disc, forge, gear, moss, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";

/**
 * La máquina del cielo: dos patas de caño, una caja con un corazón de vidrio y un cañón que arriba se
 * abre como una flor. Sale del mismo taller que el resto de la chatarra. Le pueden faltar tres piezas,
 * tres cristales y tres llaves.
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

const W = 120;
const H = 128;
const CX = W / 2;
const FLOOR = H;
/** Alturas desde el piso. */
export const HEART = 66;
const HEART_R = 11;
const COLLAR = 90;
const TIP = 122;

/** Dónde va cada cosa, desde el centro y el piso. */
export const SLOTS = {
  part: [{ x: -35, up: 49 }, { x: 35, up: 50 }, { x: 0, up: TIP }],
  crystal: [{ x: -27, up: HEART }, { x: 27, up: HEART }, { x: 0, up: 41 }],
  key: [{ x: -9, up: COLLAR + 5 }, { x: 0, up: COLLAR + 5 }, { x: 9, up: COLLAR + 5 }],
} as const;
export type SlotKind = keyof typeof SLOTS;

const STEEL: Metal = [PAL.metalLight, PAL.metal, PAL.metalDark];
const SHADE: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];
const RUST: Metal = [PAL.copper, PAL.rustLight, PAL.rust];
const HOLE: Metal = [PAL.night, PAL.night, PAL.void];

/** Una caja apoyada por su centro y su altura desde el piso. */
const plate = (g: G, x: number, up: number, w: number, h: number, m: Metal, wear?: number) => box(g, CX + x - Math.floor(w / 2), FLOOR - up - h, w, h, m, wear);

function legs(g: G) {
  for (const s of [-1, 1]) {
    bar(g, CX + s * 14 - 1, FLOOR - 50, CX + s * 24 - 1, FLOOR - 5, 3, SHADE);
    plate(g, s * 24, 0, 10, 5, SHADE);
  }
  for (const s of [-1, 1]) {
    // pata en dos tramos, con sus aros
    bar(g, CX + s * 24 - 3, FLOOR - 58, CX + s * 38 - 3, FLOOR - 34, 7, STEEL);
    bar(g, CX + s * 38 - 3, FLOOR - 34, CX + s * 47 - 3, FLOOR - 8, 6, STEEL);
    plate(g, s * 38, 28, 13, 11, RUST, 0.1);
    dot(g, CX + s * 38 - 2, FLOOR - 35, PAL.void, 4, 4);
    dot(g, CX + s * 38 - 1, FLOOR - 34, PAL.metalLight, 2, 2);
    plate(g, s * 45, 13, 11, 4, RUST);
    plate(g, s * 48, 0, 23, 6, STEEL, 0.08);
    plate(g, s * 47, 5, 14, 5, SHADE);
    moss(g, CX + s * 48 - 9, FLOOR - 6, 9);
  }
}

function heart(g: G) {
  // soportes de los cristales
  for (const s of [-1, 1]) plate(g, s * 26, HEART - 5, 12, 10, SHADE);
  plate(g, 0, 38, 14, 8, SHADE);
  plate(g, 0, 44, 44, 44, STEEL, 0.07);
  for (const [x, up] of [[-18, 82], [18, 82], [-18, 48], [18, 48]]) dot(g, CX + x - 1, FLOOR - up - 1, PAL.metalDark, 2, 2);
  plate(g, 0, 42, 48, 5, RUST, 0.1);
  for (let i = 0; i < 9; i++) dot(g, CX - 20 + i * 5, FLOOR - 45, PAL.void, 1, 2);
  disc(g, CX, FLOOR - HEART, HEART_R + 3, RUST);
  // hueco del vidrio
  g.globalCompositeOperation = "destination-out";
  for (let j = -HEART_R; j <= HEART_R; j++) {
    const half = Math.floor(Math.sqrt(HEART_R * HEART_R - j * j));
    dot(g, CX - half, FLOOR - HEART + j, PAL.void, half * 2 + 1, 1);
  }
  g.globalCompositeOperation = "source-over";
}

function tower(g: G) {
  plate(g, 0, COLLAR - 2, 36, 5, RUST, 0.1);
  plate(g, 0, COLLAR + 1, 32, 10, STEEL, 0.07);
  for (const { x, up } of SLOTS.key) box(g, CX + x - 3, FLOOR - up - 3, 7, 7, HOLE, 0);
  // cañón en tramos, cada vez más finos
  plate(g, 0, COLLAR + 10, 22, 11, STEEL, 0.07);
  plate(g, 0, COLLAR + 19, 18, 11, STEEL, 0.07);
  for (const up of [COLLAR + 10, COLLAR + 20]) plate(g, 0, up, up > 105 ? 20 : 25, 3, RUST);
  dot(g, CX - 3, FLOOR - TIP + 3, PAL.void, 6, TIP - COLLAR - 14);
  plate(g, 0, TIP - 3, 20, 5, RUST);
  moss(g, CX - 17, FLOOR - COLLAR - 3, 9);
  moss(g, CX - 20, FLOOR - 87, 13);
}

let body: Sprite | null = null;
const frame = () => (body ??= forge(W, H, (g) => {
  legs(g);
  heart(g);
  tower(g);
}));

// ---------- piezas sueltas ----------
const PART_SIZE = 25;
const MID = 12;
const PARTS: ((g: G) => void)[] = [
  (g) => gear(g, MID, MID, 8, RUST),
  // bobina
  (g) => {
    box(g, 6, 2, 13, 4, STEEL);
    for (let i = 0; i < 4; i++) box(g, 7, 5 + i * 3, 11, 4, RUST, 0);
    box(g, 6, 17, 13, 4, STEEL);
    dot(g, MID - 1, 0, PAL.metal, 2, 3);
  },
  // lente: por donde sale la luz
  (g) => {
    box(g, 2, 9, 21, 7, STEEL);
    disc(g, MID, MID, 7, RUST);
    disc(g, MID, MID, 4, [PAL.sparkLight, PAL.spark, PAL.sparkDark]);
  },
];
const loose: Sprite[] = [];
export function drawPart(g: G, n: number, x: number, y: number) {
  loose[n] ??= forge(PART_SIZE, PART_SIZE, PARTS[n % PARTS.length]);
  g.drawImage(loose[n].right, Math.round(x) - MID, Math.round(y) - MID);
}

const GEM = ["...k...", "..kLk..", ".kLLBk.", ".kLLBk.", "kLLLBDk", "kWLLBDk", "kWLLBDk", "kLLLBDk", ".kLLBk.", ".kLBDk.", "..kBk..", "...k..."];
const [gemDark, gemBase, gemLight, gemWhite] = NEON.spark;
const gems: Partial<Record<"on" | "off", Sprite>> = {};
/** Cristal de luz: apagado es casi piedra. */
export function drawGem(g: G, x: number, y: number, lit: boolean, t: number) {
  const s = (gems[lit ? "on" : "off"] ??= bake(GEM, lit ? { k: PAL.void, W: gemWhite, L: gemLight, B: gemBase, D: gemDark } : { k: PAL.void, W: gemBase, L: PAL.sparkDark, B: gemDark, D: gemDark }));
  g.drawImage(s.right, Math.round(x) - 3, Math.round(y) - 6);
  if (lit && Math.sin(t * 5 + x) > 0) dot(g, x, y - 2, gemWhite, 1, 3);
}

// ---------- pimpollo ----------
const BUD_W = 88;
const BUD_H = 56;
const BUD_Y = 50;
/** Aperturas que se hornean: de cerrado a abierto del todo. */
const STAGES = 12;
const LIT: Metal = [PAL.emberHot, PAL.emberLight, PAL.copper];

/** Pétalo de chapa: tramos rectos, cada uno un poco más volcado que el anterior. */
function petal(g: G, side: number, lean: number, long: number, wide: number, m: Metal) {
  const links = 4;
  let [x, y] = [BUD_W / 2 + side * 4, BUD_Y];
  const path = Array.from({ length: links }, (_, i) => {
    const a = side * (-0.16 + lean * (0.45 + i * 0.36));
    const from = [x, y];
    x += (Math.sin(a) * long) / links;
    y -= (Math.cos(a) * long) / links;
    return { from, to: [x, y], thick: Math.max(2, Math.round(wide * [0.85, 1, 0.75, 0.4][i])) };
  });
  const off = (t: number) => Math.floor(t / 2);
  for (const { from, to, thick } of [...path].reverse()) bar(g, from[0] - off(thick), from[1] - off(thick), to[0] - off(thick), to[1] - off(thick), thick, m);
  for (const { from } of path.slice(1)) dot(g, from[0] - 1, from[1] - 1, m[2], 2, 2);
}

const buds = new Map<string, Sprite>();
function bud(bloom: number, lit: boolean): Sprite {
  const step = Math.round(Math.max(0, Math.min(1, bloom)) * (STAGES - 1));
  const key = `${step}${lit}`;
  let c = buds.get(key);
  if (!c) {
    const k = step / (STAGES - 1);
    c = forge(BUD_W, BUD_H, (g) => {
      for (const s of [-1, 1]) petal(g, s, k * 0.45, 26, 7, lit ? RUST : SHADE);
      for (const s of [-1, 1]) petal(g, s, k, 30, 8, lit ? LIT : STEEL);
      box(g, BUD_W / 2 - 9, BUD_Y - 2, 18, 6, RUST);
    });
    buds.set(key, c);
  }
  return c;
}

const ring = (x: number, y: number, r: number, n: number, turn: number): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2 + turn) * r, y + Math.sin((i / n) * Math.PI * 2 + turn) * r]);

/** Lo que falta se marca con puntos, para saber dónde va. */
function ghost(g: G, kind: SlotKind, n: number, x: number, y: number, t: number) {
  const r = kind === "part" ? 10 : kind === "crystal" ? 6 : 3;
  const on = Math.sin(t * 2.4 + n) > -0.3;
  ring(x, y, r, kind === "key" ? 6 : 12, t * 0.4).forEach(([px, py], i) => (i + n) % 2 && dot(g, px, py, on ? PAL.mossGlowDark : PAL.barkLight));
}

const socket = (kind: SlotKind, n: number, x: number, ground: number) => [x + SLOTS[kind][n].x, ground - SLOTS[kind][n].up] as const;

function drawHeart(g: G, x: number, y: number, s: MachineState, t: number) {
  const r = HEART_R;
  const tones = s.failing ? [PAL.roseDark, PAL.rose, PAL.bone] : [NEON.gold[1], NEON.gold[2], NEON.gold[3]];
  const level = r - s.charge * r * 2;
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j));
    const full = j + Math.round(Math.sin(t * 3)) * 0.6 > level;
    dot(g, x - half, y + j, !full ? PAL.night : j < level + 2 ? tones[2] : j > r * 0.45 ? tones[0] : tones[1], half * 2 + 1, 1);
  }
  // reflejo del vidrio
  dot(g, x - 6, y - 6, PAL.stoneEdge, 3, 1);
  dot(g, x - 7, y - 5, PAL.stoneEdge, 1, 3);
  if (s.charge > 0) for (let i = 0; i < 5; i++) {
    const k = (t * (0.5 + rand(i) * 0.5) + rand(i + 9)) % 1;
    dot(g, x + Math.sin(i * 2.4 + t) * 5, y + r - k * r * 2 * s.charge, tones[2]);
  }
}

export function drawMachine(g: G, x: number, ground: number, t: number, s: MachineState) {
  const top = ground - TIP;
  const cx = Math.round(x);
  if (s.parts[2]) g.drawImage(bud(s.bloom, s.powered || s.bloom > 0.3).right, cx - BUD_W / 2, top - BUD_Y);
  drawHeart(g, cx, ground - HEART, s, t);
  g.drawImage(frame().right, cx - CX, ground - FLOOR);
  const hot = s.failing ? [PAL.roseDark, PAL.rose, PAL.bone] : [NEON.gold[1], NEON.gold[2], NEON.gold[3]];
  // el canal se llena igual que el corazón
  const span = TIP - COLLAR - 14;
  const full = s.powered ? span : Math.round(span * Math.max(0, s.charge * 1.6 - 0.6));
  for (let j = 0; j < full; j++) dot(g, cx - 2, ground - COLLAR - 12 - j, Math.sin(j * 0.6 - t * 12) > 0 ? hot[2] : hot[1], 4, 1);
  for (let n = 0; n < EACH; n++) {
    const [kx, ky] = socket("key", n, cx, ground);
    if (s.keys[n]) {
      dot(g, kx - 2, ky - 2, NEON.life[1], 5, 5);
      dot(g, kx - 1, ky - 1, NEON.life[2], 3, 3);
      dot(g, kx - 1, ky - 1, NEON.life[3]);
    } else ghost(g, "key", n, kx, ky, t);
    const [gx, gy] = socket("crystal", n, cx, ground);
    if (s.crystals[n]) drawGem(g, gx, gy, true, t);
    else ghost(g, "crystal", n, gx, gy, t);
    const [px, py] = socket("part", n, cx, ground);
    if (!s.parts[n]) ghost(g, "part", n, px, py, t);
    else if (n < 2) drawPart(g, n, px, py);
  }
  if (!s.parts[2]) for (let i = 0; i < 5; i++) dot(g, cx - 6 + i * 3, top - 2 - Math.round(rand(i) * 5), PAL.metalDark, 1, 4 + Math.round(rand(i) * 4));
  overgrown(g, cx, ground);
}

/** Hace mucho que nadie viene: raíces en las patas y musgo que cuelga. */
function overgrown(g: G, x: number, ground: number) {
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
    const k = i / 26;
    const lx = x + s * (50 - k * 10) + Math.sin(i * 0.7 + s) * 4;
    dot(g, lx, ground - 1 - i * 1.3, i % 5 ? PAL.barkLight : PAL.mossGlowDark, 1, 2);
    if (i % 6 === 2) dot(g, lx + 1, ground - 2 - i * 1.3, PAL.mossGlowDark, 2, 1);
  }
  for (let i = 0; i < 10; i++) {
    const mx = x - 22 + i * 5;
    if (Math.abs(mx - x) < 8) continue;
    const len = 3 + Math.floor(rand(i + 3) * 8);
    dot(g, mx, ground - 42, PAL.mossGlowDark, 1, len);
    if (rand(i) > 0.6) dot(g, mx, ground - 42 + len, PAL.mossGlow);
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
