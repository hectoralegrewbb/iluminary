import type { PropDef } from "@/game/levelTypes";
import type { Bend } from "@/game/nature/bend";
import type { MachineState } from "@/game/machine/machineArt";
import type { Tint } from "@/game/palette";

/** Lo que comparten los dibujos de decoración. */

export type Prop = PropDef & Bend & {
  /** Alumbra poco (decor/placeRemains.ts). */
  dim?: boolean;
  /** Espera antes de volver a sonar o soltar hojas. */
  cool: number;
  /** Golpes de lo rígido (nature/knocks.ts): cuánto se gastó, cuántas partes perdió y si lo están tocando. */
  wear: number;
  lost: number;
  touched: boolean;
  /** Segundos de cortocircuito que le quedan. */
  zap: number;
  /** Ramas (nature/branches.ts): cuánto se venció, 0 a 1, y segundos que le faltan para volver. */
  load: number;
  limp: number;
  /** Árbol mutado (nature/pods.ts): cuánta luz tiene cada vaina, 0 a 1. */
  pods?: number[];
  /** Punto de apoyo en píxeles: centro abajo, o centro arriba si cuelga. */
  px: number;
  py: number;
  /** Caída de la gota hasta el piso, en píxeles. */
  fall: number;
  seed: number;
};

export type Frame = {
  g: CanvasRenderingContext2D;
  camX: number;
  camY: number;
  w: number;
  h: number;
  t: number;
  /** Cómo está la máquina del cielo, si hay que repararla. Sin esto se dibuja entera. */
  machine?: MachineState;
  /** Centro del robot en el nivel. */
  hero: { x: number; y: number };
};

/** Dibuja una cosa con su punto de apoyo en (x, y) de la pantalla. */
export type Draw = (f: Frame, p: Prop, x: number, y: number) => void;

export const dot = (g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export const tintOf = (p: Prop, base: Tint): Tint => p.tint ?? base;

/** Está en corto por un golpe: su luz falla. */
export const shorted = (p: Prop) => p.zap > 0;
export const stutter = (t: number) => rand(Math.floor(t * 26)) > 0.5;

/** Parpadeo de luz vieja: casi siempre prendida, con algún corte. */
export function flickers(p: Prop, t: number) {
  if (shorted(p)) return stutter(t);
  if (p.blink === false) return true;
  const k = (t * 0.9 + p.seed) % 5;
  return !(k < 0.08 || (k > 0.16 && k < 0.24) || (k > 2.4 && k < 2.46));
}

/** Ángulo suave de lo que cuelga, en píxeles por píxel de largo. */
export const sway = (p: Prop, t: number) => Math.sin(t * 1.1 + p.seed) * 0.12 + p.bend * 0.75;
