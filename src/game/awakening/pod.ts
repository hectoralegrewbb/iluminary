import { dot, rand } from "@/game/decor/kit";
import { box, forge, moss, type Metal } from "@/game/decor/forge";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";
import type { View } from "@/game/render";

/** La cápsula vieja donde dormía b10s. Cuelga de unos cables y se abre por abajo. */

export type Pod = {
  /** Centro y base, en píxeles del nivel. */
  x: number;
  y: number;
  /** Compuertas de abajo: 0 cerradas, 1 colgando. */
  open: number;
  /** Luz de adentro, 0 a 1. */
  power: number;
  /** Tiembla antes de abrirse. */
  shaking: boolean;
  /** Rebote de los cables cuando se queda sin peso. */
  sway: number;
  swayV: number;
  /** Suelta, sin los cables de los que cuelga. */
  loose?: boolean;
};

const W = 24;
const H = 32;
const CAP = 6;
const DOOR = 9;
const OLD: Metal = [PAL.metal, PAL.metalDark, PAL.stoneDark];

export const createPod = (x: number, y: number): Pod => ({ x, y, open: 0, power: 0, shaking: false, sway: 0, swayV: 0 });

/** La deja abierta y vacía, como queda el resto del nivel. */
export function emptyPod(p: Pod) {
  Object.assign(p, { open: 1, power: 0.12, shaking: false, sway: 0, swayV: 0 });
}

export function stepPod(p: Pod, dt: number) {
  p.swayV += (-p.sway * 60 - p.swayV * 2.4) * dt;
  p.sway += p.swayV * dt;
}

/** Cuánto está corrida por el temblor. Lo que va adentro se corre igual. */
export const podShift = (p: Pod, t: number) => (p.shaking ? (Math.floor(t * 28) % 2 ? 1 : -1) : 0);

let shell: Sprite | null = null;
function podShell(): Sprite {
  return (shell ??= forge(W, H, (g) => {
    box(g, 0, CAP - 1, 4, H - CAP - 2, OLD, 0.18);
    box(g, W - 4, CAP - 1, 4, H - CAP - 2, OLD, 0.18);
    box(g, 2, 0, W - 4, CAP + 1, OLD, 0.14);
    box(g, 0, H - 5, 5, 5, OLD, 0.2);
    box(g, W - 5, H - 5, 5, 5, OLD, 0.2);
    moss(g, 4, 1, 9);
  }));
}

function cable(v: View, x0: number, y0: number, x1: number) {
  // sube hasta perderse en lo oscuro
  for (let y = y0; y > -4; y--) {
    const k = Math.min(1, (y0 - y) / 90);
    dot(v.g, x0 + (x1 - x0) * k + Math.sin(k * 5) * 1.5, y, Math.floor(y / 3) % 2 ? PAL.stoneLight : PAL.stone);
  }
}

const at = (v: View, p: Pod) => ({ x: Math.round(p.x - v.camX) + podShift(p, v.t), y: Math.round(p.y + p.sway - v.camY) });

export function drawPodBack(v: View, p: Pod) {
  const { x, y } = at(v, p);
  const left = x - W / 2;
  if (!p.loose) {
    cable(v, x - 6, y - H, x - 16);
    cable(v, x + 5, y - H, x + 9);
  }
  dot(v.g, left + 4, y - H + CAP, PAL.hullVoid, W - 8, H - CAP - 1);
  // resplandor de adentro: franjas que suben desde la base
  const rows = Math.round((H - CAP - 2) * p.power);
  for (let i = 0; i < rows; i++) if ((i + Math.floor(v.t * 5)) % 4) dot(v.g, left + 5, y - 2 - i, i < rows * 0.4 ? PAL.emberDark : PAL.emberDeep, W - 10, 1);
}

/** Vidrio, marco y compuertas: van delante de b10s. */
export function drawPodFront(v: View, p: Pod) {
  const { g } = v;
  const { x, y } = at(v, p);
  const left = x - W / 2;
  g.drawImage(podShell().right, left, y - H);
  // vidrio sucio, con una rajadura vieja
  dot(g, left + 5, y - H + CAP + 3, PAL.hullEdge, 1, 7);
  dot(g, left + 6, y - H + CAP + 3, PAL.hullLight, 1, 3);
  for (let i = 0; i < 6; i++) dot(g, left + W - 6 - Math.floor(i / 2) - (rand(i) > 0.5 ? 1 : 0), y - H + CAP + 2 + i, PAL.hullLight);
  // testigo de la tapa
  dot(g, x - 1, y - H + 3, p.power > 0.5 ? PAL.emberHot : p.power > 0.2 ? PAL.ember : PAL.emberDeep, 2, 1);
  const angle = p.open * 1.45;
  for (const side of [-1, 1]) {
    const hx = x + side * DOOR;
    for (let i = 0; i <= DOOR; i++) {
      const dx = hx - side * Math.cos(angle) * i;
      const dy = y - 2 + Math.sin(angle) * i;
      dot(g, dx - (side < 0 ? 0 : 1), dy, PAL.metal, 1, 1);
      dot(g, dx - (side < 0 ? 0 : 1), dy + 1, i % 4 ? PAL.metalDark : PAL.rust, 1, 1);
    }
  }
}

export const podLight = (p: Pod): Light => ({ x: p.x, y: p.y - 13, r: 20 + p.power * 30, a: 0.45 + p.power * 0.5, tint: "ember" });
