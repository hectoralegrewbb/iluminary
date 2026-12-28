import { dot, rand, type Frame } from "@/game/decor/kit";
import { TILE, type LevelDef, type ThemeId } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";

/** La laptop de cada nivel: apagada hasta que b10s le da luz. Al abrirla se ve la bitácora. */

export type Laptop = {
  /** Centro y piso, en píxeles. */
  x: number;
  y: number;
  on: boolean;
  /** Segundos desde que se encendió. */
  age: number;
  /** b10s está al lado, 0 a 1. */
  near: number;
};

const REACH = { x: 13, y: 8 };
/** Lo que tarda en arrancar antes de mostrar la bitácora. */
export const BOOTS = 0.75;

export const createLaptops = (def: LevelDef): Laptop[] => (def.props ?? []).filter((p) => p.kind === "laptop").map((p) => ({ x: p.x * TILE + TILE / 2, y: (p.y + 1) * TILE, on: false, age: 0, near: 0 }));

export const laptopAt = (list: Laptop[], feet: { x: number; y: number }) => list.find((l) => Math.abs(l.x - feet.x) < REACH.x && Math.abs(l.y - feet.y) < REACH.y) ?? null;

export function stepLaptops(list: Laptop[], feet: { x: number; y: number }, dt: number) {
  const by = laptopAt(list, feet);
  for (const l of list) {
    l.near += ((l === by ? 1 : 0) - l.near) * Math.min(1, dt * 8);
    if (l.on) l.age += dt;
  }
}

/** Sobre qué está apoyada: un cajón, un pie de la ciudad o un tronco cortado. */
const STANDS: Record<ThemeId, (g: CanvasRenderingContext2D, x: number, y: number) => void> = {
  ruins: (g, x, y) => {
    dot(g, x - 6, y - 5, PAL.void, 13, 5);
    dot(g, x - 5, y - 4, PAL.brick, 11, 4);
    dot(g, x - 5, y - 4, PAL.brickLight, 11, 1);
    for (const o of [-3, 1, 4]) dot(g, x + o, y - 3, PAL.void, 1, 3);
  },
  avenue: (g, x, y) => {
    // una pila de diarios atada
    dot(g, x - 6, y - 5, PAL.void, 13, 5);
    dot(g, x - 5, y - 4, PAL.cream, 11, 4);
    for (const j of [3, 1]) dot(g, x - 5, y - j, PAL.creamDark, 11, 1);
    dot(g, x, y - 4, PAL.paintDark, 1, 4);
  },
  subway: (g, x, y) => {
    // un cajón de herramientas del andén
    dot(g, x - 6, y - 5, PAL.void, 13, 5);
    dot(g, x - 5, y - 4, PAL.lineDark, 11, 4);
    dot(g, x - 5, y - 4, PAL.line, 11, 1);
    dot(g, x - 1, y - 3, PAL.void, 3, 1);
  },
  sewer: (g, x, y) => {
    // un caño cortado
    dot(g, x - 6, y - 5, PAL.void, 13, 5);
    dot(g, x - 5, y - 4, PAL.metalDark, 11, 4);
    dot(g, x - 5, y - 4, PAL.metal, 11, 1);
    dot(g, x + 3, y - 4, PAL.limeDark, 2, 4);
  },
  office: (g, x, y) => {
    // una mesita
    dot(g, x - 7, y - 5, PAL.void, 15, 2);
    dot(g, x - 6, y - 5, PAL.woodLight, 13, 1);
    for (const o of [-6, 5]) dot(g, x + o, y - 3, PAL.wood, 2, 3);
  },
  roof: (g, x, y) => {
    // una caja de ventilación
    dot(g, x - 6, y - 5, PAL.void, 13, 5);
    dot(g, x - 5, y - 4, PAL.roofLight, 11, 4);
    dot(g, x - 5, y - 4, PAL.roofEdge, 11, 1);
    for (const o of [-3, 0, 3]) dot(g, x + o, y - 3, PAL.roofDark, 2, 2);
  },
  city: (g, x, y) => {
    dot(g, x - 5, y - 5, PAL.hullVoid, 11, 5);
    dot(g, x - 4, y - 4, PAL.hullLight, 9, 1);
    dot(g, x - 2, y - 3, PAL.hull, 5, 3);
  },
  forest: (g, x, y) => {
    dot(g, x - 6, y - 5, PAL.barkVoid, 13, 5);
    dot(g, x - 5, y - 4, PAL.barkLight, 11, 1);
    dot(g, x - 5, y - 3, PAL.bark, 11, 3);
    for (const o of [-4, 0, 3]) dot(g, x + o, y - 3, PAL.barkDark, 1, 3);
    dot(g, x - 6, y - 5, PAL.mossGlowDark, 3, 1);
  },
};

export function drawLaptops(f: Frame, list: Laptop[], theme: ThemeId) {
  const { g, t } = f;
  for (const l of list) {
    const x = Math.round(l.x - f.camX);
    const y = Math.round(l.y - f.camY);
    if (x < -20 || x > f.w + 20 || y < -30 || y > f.h + 30) continue;
    STANDS[theme](g, x, y);
    // teclado
    dot(g, x - 6, y - 7, PAL.void, 13, 2);
    dot(g, x - 5, y - 7, PAL.metal, 11, 1);
    for (let i = 0; i < 5; i++) dot(g, x - 4 + i * 2, y - 7, l.on && rand(i + Math.floor(t * 6)) > 0.7 ? PAL.sparkLight : PAL.metalDark);
    // pantalla
    dot(g, x - 5, y - 15, PAL.void, 11, 8);
    dot(g, x - 4, y - 14, PAL.metalDark, 9, 6);
    if (!l.on) {
      dot(g, x - 3, y - 13, PAL.night, 7, 4);
      // le queda un hilo de batería: el testigo late más rápido con b10s cerca
      if (Math.sin(t * (2 + l.near * 6)) > 0.2) dot(g, x + 3, y - 9, l.near > 0.5 ? PAL.sparkLight : PAL.sparkDark);
      continue;
    }
    const n = NEON.spark;
    dot(g, x - 3, y - 13, n[0], 7, 4);
    if (l.age < BOOTS) dot(g, x - 3, y - 11, n[3], Math.round(7 * Math.min(1, l.age / BOOTS)), 1);
    else for (let r = 0; r < 3; r++) dot(g, x - 2, y - 13 + r, r === 1 ? n[3] : n[2], 2 + Math.floor(rand(r + Math.floor(t * 1.5)) * 4), 1);
  }
}

/** La misma lucecita que marca el estallido listo: dice que ahí sirve el botón de luz. */
export function drawLightCue(f: Frame, x: number, y: number) {
  const cy = y + Math.round(Math.sin(f.t * 4));
  for (const [c, r] of [[PAL.void, 3], [PAL.sparkLight, 2]] as const) for (let j = -r; j <= r; j++) dot(f.g, x - (r - Math.abs(j)), cy + j, c, (r - Math.abs(j)) * 2 + 1, 1);
}

/** Por encima de la oscuridad. */
export function drawLaptopCue(f: Frame, list: Laptop[]) {
  for (const l of list) {
    if (l.near > 0.5) drawLightCue(f, Math.round(l.x - f.camX), Math.round(l.y - f.camY) - 23);
  }
}

export const laptopLights = (list: Laptop[]): Light[] => list.map((l) => ({ x: l.x, y: l.y - 11, r: l.on ? 34 : 13, a: l.on ? 0.65 : 0.3, tint: "spark" }));
