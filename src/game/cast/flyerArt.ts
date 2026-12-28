import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";

/** D33: un contador que vuela. Del mismo taller que b10s, con los colores al revés: cáscara de cobre y núcleo celeste. */

const BODY = [
  "....kkkkk....",
  "..kkCCCCckk..",
  ".kCCCCCCccrk.",
  ".kCvvvvvvvrk.",
  "kkCvvvvvvvrkk",
  "kmCvvvvvvvrmk",
  ".kCcccccccrk.",
  "..kcgcgcgrk..",
  "...kkssskk...",
  ".....kkk.....",
];
const COLORS = { k: PAL.void, C: PAL.copper, c: PAL.rustLight, r: PAL.rust, v: PAL.night, m: PAL.metal, g: PAL.gold, s: PAL.spark };
export const FLYER_W = 13;
export const FLYER_H = 10;

let body: Sprite | null = null;
let cold: Sprite | null = null;
/** Sin luz el cobre pierde el brillo. */
const COLD = { ...COLORS, C: PAL.rust, c: PAL.brick, r: PAL.emberDeep, g: PAL.goldDark, s: PAL.stoneDark };

/** El cuerpo solo, sin ojo ni hélices, para los primeros planos. */
export const flyerBody = (off: boolean): Sprite => (off ? (cold ??= bake(BODY, COLD)) : (body ??= bake(BODY, COLORS)));

export type FlyerLook = {
  /** Centro del cuerpo. */
  x: number;
  y: number;
  /** A dónde mira, de -1 a 1 en cada eje. */
  lookX: number;
  lookY: number;
  eye: "open" | "closed" | "happy" | "wide";
  /** Luz propia: 0 apagado. */
  light: number;
  /** Para dónde se inclina la cola al volar. */
  drag: number;
  rotors: boolean;
  /** Sin la chapita dorada de la cola: se la dan en la memoria 2. */
  bare?: boolean;
};

export function drawFlyer(g: CanvasRenderingContext2D, l: FlyerLook, t: number) {
  body ??= bake(BODY, COLORS);
  cold ??= bake(BODY, COLD);
  const left = Math.round(l.x) - 6;
  const top = Math.round(l.y) - 5;
  // cola de cable con una fichita en la punta
  if (!l.rotors) for (let i = 0; i < 5; i++) dot(g, left - i, top + FLYER_H - (i ? 1 : 2), i === 4 && !l.bare ? PAL.gold : PAL.metalDark);
  else for (let i = 0; i < 6; i++) dot(g, left + 6 - l.drag * i * 0.7 + Math.sin(t * 4 + i * 0.7) * (l.light > 0.05 ? i * 0.16 : 0), top + FLYER_H - 1 + i, i === 5 && !l.bare ? PAL.gold : PAL.metalDark);
  g.drawImage((l.light < 0.05 ? cold : body).right, left, top);
  if (l.light < 0.05) dot(g, left + 5, top + 8, PAL.stoneDark, 3, 1);
  else if (l.light < 0.35) dot(g, left + 5, top + 8, PAL.sparkDark, 3, 1);
  else if (Math.sin(t * 5) > 0) dot(g, left + 5, top + 8, PAL.sparkLight, 3, 1);
  drawEye(g, l, left, top);
  // hélices: se ven de canto, más anchas o más finas según el giro
  const wide = l.rotors ? [5, 3, 1, 3][Math.floor(t * 24) % 4] : 5;
  for (const side of [-1, 1]) {
    const cx = side < 0 ? left : left + FLYER_W - 1;
    dot(g, cx, top + 1, PAL.metalDark, 1, 3);
    dot(g, cx - Math.floor(wide / 2), top, l.rotors ? PAL.metalLight : PAL.metal, wide, 1);
  }
}

function drawEye(g: CanvasRenderingContext2D, l: FlyerLook, left: number, top: number) {
  if (l.light < 0.05) return;
  const ex = left + 5 + Math.round(l.lookX * 2);
  const ey = top + 4 + Math.round(l.lookY * 0.8);
  if (l.eye === "closed") return dot(g, ex, top + 5, PAL.emberDark, 3, 1);
  if (l.eye === "happy") {
    dot(g, ex, ey, PAL.emberLight, 3, 1);
    dot(g, ex, ey + 1, PAL.ember);
    dot(g, ex + 2, ey + 1, PAL.ember);
    return;
  }
  const h = l.eye === "wide" ? 3 : 2;
  dot(g, ex, l.eye === "wide" ? top + 3 : ey, l.light < 0.35 ? PAL.emberDark : PAL.ember, 3, h);
  dot(g, ex, l.eye === "wide" ? top + 3 : ey, l.light < 0.35 ? PAL.ember : PAL.emberHot, 1, 1);
}
