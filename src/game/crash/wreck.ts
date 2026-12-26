import { dot, rand } from "@/game/decor/kit";
import { NEON, PAL } from "@/game/palette";

/** Los pedazos de la nave y sus explosiones, dibujados una vez y después movidos como imágenes. */

type G = CanvasRenderingContext2D;

function bake(w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  paint(c.getContext("2d")!);
  return c;
}

const lazy = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};

export const SHIP_W = 190;
export const SHIP_H = 74;

const bellyAt = (x: number) => Math.sin(Math.min(1, (x / SHIP_W) * 1.25) * Math.PI * 0.5) * Math.min(1, (1 - x / SHIP_W) * 5 + 0.35);

/** Casco panzón, con costillas, ventanas y tres motores atrás. `lit`: ventanas encendidas. */
function paintShip(g: G, lit: boolean) {
  for (let x = 0; x < SHIP_W; x++) {
    const belly = bellyAt(x);
    const up = Math.round(20 * belly);
    const down = Math.round(30 * belly);
    const mid = 32;
    dot(g, x, mid - up - 1, PAL.hullVoid, 1, up + down + 2);
    dot(g, x, mid - up, x % 24 < 2 ? PAL.hullDark : PAL.hull, 1, up + down);
    dot(g, x, mid - up, PAL.hullEdge, 1, 1);
    dot(g, x, mid - up + 1, PAL.hullLight, 1, 3);
    dot(g, x, mid + down - 8, PAL.hullDark, 1, 8);
    dot(g, x, mid + 4, PAL.hullVoid, 1, 1);
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) {
    const x = 18 + i * 6;
    const y = 20 + r * 8 + (r === 2 ? 6 : 0);
    // solo donde el casco llega
    if (rand(i + r * 40) > 0.72 || x % 24 < 3 || y < 36 - 20 * bellyAt(x) || y > 28 + 30 * bellyAt(x) - 8) continue;
    dot(g, x, y, lit ? (rand(i * 3 + r) > 0.3 ? NEON.gold[2] : NEON.spark[2]) : PAL.hullVoid, 3, 2);
  }
  // torre, antenas y motores
  dot(g, 96, 2, PAL.hullVoid, 26, 13);
  dot(g, 97, 3, PAL.hullLight, 24, 11);
  dot(g, 97, 3, PAL.hullEdge, 24, 1);
  for (let i = 0; i < 5; i++) dot(g, 100 + i * 4, 7, lit ? NEON.gold[2] : PAL.hullVoid, 2, 2);
  dot(g, 108, 0, PAL.hullEdge, 1, 3);
  for (let i = 0; i < 3; i++) {
    dot(g, SHIP_W - 14, 18 + i * 11, PAL.hullVoid, 14, 8);
    dot(g, SHIP_W - 13, 19 + i * 11, PAL.metalDark, 12, 6);
    dot(g, SHIP_W - 4, 19 + i * 11, lit ? NEON.ember[2] : PAL.metal, 3, 6);
  }
}

const TEAR = 104;
/** Por dónde se parte: un borde mordido. */
const tear = (y: number) => TEAR + Math.round(Math.sin(y * 0.7) * 4 + rand(Math.floor(y / 3)) * 9);

export const ship = lazy(() => bake(SHIP_W, SHIP_H, (g) => paintShip(g, true)));

/** Las dos mitades, con los pisos a la vista en la herida. */
export const halves = lazy(() => [0, 1].map((side) => bake(SHIP_W, SHIP_H, (g) => {
  const whole = bake(SHIP_W, SHIP_H, (k) => paintShip(k, false));
  for (let y = 0; y < SHIP_H; y++) {
    const at = tear(y);
    if (side === 0) g.drawImage(whole, 0, y, at, 1, 0, y, at, 1);
    else g.drawImage(whole, at, y, SHIP_W - at, 1, at, y, SHIP_W - at, 1);
    if (y < 14 || y > 60) continue;
    const c = y % 9 === 0 ? PAL.metalLight : rand(y) > 0.4 ? NEON.ember[1] : NEON.gold[2];
    dot(g, side === 0 ? at - 3 : at, y, c, 3, 1);
  }
})));

export type Chunk = { img: HTMLCanvasElement; hot: boolean };

/** Partes sueltas: una costilla, una chapa con ventanas, un motor, una cápsula, una butaca, un ventilador y chatarra. */
export const chunks = lazy((): Chunk[] => {
  const part = (w: number, h: number, hot: boolean, paint: (g: G) => void): Chunk => ({ img: bake(w, h, paint), hot });
  const box = (g: G, x: number, y: number, w: number, h: number, c: string, top: string) => {
    dot(g, x, y, PAL.hullVoid, w, h);
    dot(g, x + 1, y + 1, c, w - 2, h - 2);
    dot(g, x + 1, y + 1, top, w - 2, 1);
  };
  return [
    part(34, 34, true, (g) => {
      for (let i = 0; i < 34; i++) {
        const y = Math.round(33 - Math.sqrt(Math.max(0, 33 * 33 - (33 - i) ** 2)));
        dot(g, i, y, PAL.hullVoid, 2, 8);
        dot(g, i, y + 1, i % 7 < 2 ? PAL.hullDark : PAL.hullLight, 1, 5);
        dot(g, i, y + 1, PAL.hullEdge);
      }
    }),
    part(30, 20, true, (g) => {
      for (let x = 0; x < 30; x++) {
        const cut = Math.floor(rand(Math.floor(x / 3)) * 5);
        dot(g, x, cut, PAL.hullVoid, 1, 20 - cut * 2);
        dot(g, x, cut + 1, PAL.hull, 1, 18 - cut * 2);
        dot(g, x, cut + 1, PAL.hullEdge);
      }
      for (let i = 0; i < 4; i++) dot(g, 4 + i * 6, 8, i === 1 ? NEON.gold[2] : PAL.hullVoid, 4, 4);
    }),
    part(26, 16, true, (g) => {
      box(g, 0, 1, 20, 14, PAL.metalDark, PAL.metalLight);
      for (let i = 0; i < 3; i++) dot(g, 4 + i * 5, 2, PAL.hullVoid, 1, 12);
      box(g, 18, 3, 8, 10, PAL.rust, PAL.rustLight);
      dot(g, 24, 5, NEON.ember[3], 2, 6);
    }),
    part(12, 22, false, (g) => {
      box(g, 0, 0, 12, 4, PAL.hullLight, PAL.hullEdge);
      box(g, 0, 18, 12, 4, PAL.hullLight, PAL.hullEdge);
      dot(g, 1, 4, NEON.spark[0], 10, 14);
      dot(g, 2, 8, NEON.spark[1], 8, 10);
      dot(g, 2, 4, NEON.spark[2], 1, 13);
    }),
    part(11, 13, false, (g) => {
      box(g, 0, 0, 4, 11, PAL.brickLight, PAL.rustLight);
      box(g, 1, 7, 10, 4, PAL.brick, PAL.brickLight);
      dot(g, 5, 11, PAL.metal, 2, 2);
    }),
    part(15, 15, false, (g) => {
      for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
        const d = Math.hypot(x - 7, y - 7);
        if (d < 7.4) dot(g, x, y, d > 6 ? PAL.hullVoid : d > 5 ? PAL.metal : (Math.atan2(y - 7, x - 7) * 3) % 2 > 0 ? PAL.metalDark : PAL.hullVoid);
      }
      dot(g, 6, 6, PAL.metalLight, 3, 3);
    }),
    ...[0, 1, 2].map((n) => part(6 + n * 3, 5 + n * 2, n === 2, (g) => box(g, 0, 0, 6 + n * 3, 5 + n * 2, [PAL.hullDark, PAL.metalDark, PAL.hull][n], PAL.hullEdge))),
  ];
});

const FRAMES = 9;
const SIZE = 60;
/** Estallido por capas: blanco, amarillo, naranja y humo que se abre. */
const booms = lazy(() => Array.from({ length: FRAMES }, (_, f) => bake(SIZE, SIZE, (g) => {
  const k = f / (FRAMES - 1);
  const c = SIZE / 2;
  const r = 7 + Math.sqrt(k) * 21;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const a = Math.atan2(y - c, x - c);
    const edge = r * (0.8 + 0.2 * Math.sin(a * 5 + 1) * Math.sin(a * 3 + f * 0.4)) + (rand(Math.floor(a * 9)) - 0.5) * 4;
    const d = Math.hypot(x - c, y - c) / edge;
    if (d > 1) continue;
    // se vacía desde el centro, con trama
    const grain = ((x + y * 2) % 4) / 4;
    if (k > 0.35 && d < (k - 0.35) * 1.5 + grain * 0.25) continue;
    if (k > 0.7 && grain < (k - 0.7) * 3) continue;
    const heat = d + k * 1.15 + grain * 0.12;
    dot(g, x, y, heat < 0.4 ? NEON.gold[3] : heat < 0.75 ? NEON.gold[2] : heat < 1.05 ? NEON.ember[2] : heat < 1.35 ? NEON.ember[1] : heat < 1.6 ? PAL.emberDark : PAL.stoneDark);
  }
})));

export const BOOM = 0.62;
/** `age` en segundos; fuera de su tiempo no dibuja nada. */
export function drawBoom(g: G, x: number, y: number, age: number, scale = 1) {
  if (age < 0 || age >= BOOM) return;
  const s = SIZE * scale;
  g.drawImage(booms()[Math.floor((age / BOOM) * FRAMES)], Math.round(x - s / 2), Math.round(y - s / 2), s, s);
}

/** Cola de fuego y humo de un pedazo que cae: hacia arriba, por donde vino. */
export function drawTrail(g: G, x: number, y: number, t: number, seed: number, size: number) {
  const n = 9 + size * 3;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const w = Math.max(1, Math.round((1 - k * 0.5) * size));
    const ox = Math.sin(t * 9 + i * 0.8 + seed) * (1 + k * 4);
    if (rand(i + Math.floor(t * 14) + seed) < k * 0.55) continue;
    dot(g, x + ox - w / 2, y - i * (2.5 + size * 0.5), k < 0.15 ? NEON.gold[3] : k < 0.35 ? NEON.gold[2] : k < 0.55 ? NEON.ember[1] : k < 0.75 ? PAL.emberDark : PAL.stoneDark, w, w + 1);
  }
}
