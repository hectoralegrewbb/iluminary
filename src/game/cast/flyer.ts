import type { FlyerLook } from "@/game/cast/flyerArt";

/**
 * Cómo se mueve D33. No sigue a b10s: aparece en un lugar, haciendo lo suyo, se encuentran un momento
 * y se va volando para adelante. La próxima vez que se vean, va a estar en otra cosa.
 */

export type FlyerMode = "wait" | "meet" | "leave";
/** Qué está haciendo cuando lo encontrás. El orden es el de `variant` en elements.ts. */
export const DOINGS = ["fly", "sit", "sleep", "count"] as const;
export type Doing = (typeof DOINGS)[number];

export type Flyer = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: FlyerMode;
  doing: Doing;
  /** Su lugar. */
  home: { x: number; y: number };
  /** Segundos en lo que está haciendo. */
  t: number;
  /** Para dónde se va. */
  ahead: 1 | -1;
  look: FlyerLook;
  /** Segundos que le dura la alegría de verte. */
  cheer: number;
  /** Se fue: ya no hay que dibujarlo. */
  gone: boolean;
};

export type Guide = { x: number; y: number };

const PULL = 26;
const DRAG = 7;
/** Hasta dónde se corre de su lugar para saludar. */
const LEAN = 18;
/** Segundos entre número y número. */
export const COUNTS = 1.15;
const HOP = 0.7;

export function createFlyer(x: number, y: number, doing: Doing = "fly", ahead: 1 | -1 = 1): Flyer {
  return { x, y, vx: 0, vy: 0, mode: "wait", doing, home: { x, y }, t: 0, ahead, cheer: 0, gone: false, look: { x, y, lookX: 0, lookY: 0, eye: doing === "sleep" ? "closed" : "open", light: 1, drag: 0, rotors: doing === "fly" || doing === "count" } };
}

/** Está apoyado, con las hélices quietas. */
export const perched = (f: Flyer) => f.mode === "wait" && (f.doing === "sit" || f.doing === "sleep");
export const isCounting = (f: Flyer) => f.mode === "wait" && f.doing === "count";

export function setMode(f: Flyer, mode: FlyerMode) {
  if (f.mode === mode) return;
  f.mode = mode;
  f.t = 0;
  if (mode === "meet") f.cheer = HOP;
}

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

function goalOf(f: Flyer, hero: Guide, clock: number): { x: number; y: number } {
  const { home } = f;
  const bob = Math.sin(clock * 2.6) * 2.5;
  if (f.mode === "leave") return { x: f.x + f.ahead * 70, y: f.y - 80 };
  if (perched(f)) return home;
  if (f.mode === "meet") return { x: home.x + clamp((hero.x - home.x) * 0.4, LEAN), y: home.y - (f.doing === "sit" || f.doing === "sleep" ? 15 : 0) + bob };
  // contando, va de una cosa a la otra
  if (f.doing === "count") return { x: home.x + [-13, 0, 13, 0][Math.floor(f.t / COUNTS) % 4], y: home.y + bob * 0.6 };
  return { x: home.x + Math.sin(clock * 0.8) * 5, y: home.y + bob };
}

export function stepFlyer(f: Flyer, hero: Guide, talking: boolean, clock: number, dt: number) {
  f.t += dt;
  f.cheer = Math.max(0, f.cheer - dt);
  const goal = goalOf(f, hero, clock);
  // de contento pega un saltito en el aire
  if (f.cheer > 0) goal.y -= Math.sin((f.cheer / HOP) * Math.PI) * 14;
  f.vx += ((goal.x - f.x) * PULL - f.vx * DRAG) * dt;
  f.vy += ((goal.y - f.y) * PULL - f.vy * DRAG) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.mode === "leave" && f.t > 1.8) f.gone = true;
  face(f, hero, talking, clock);
}

/** A dónde mira cuando está en lo suyo. */
const MINDS: Record<Doing, { x: number; y: number }> = { fly: { x: 0, y: 0 }, sit: { x: 0.9, y: -0.9 }, sleep: { x: 0, y: 1 }, count: { x: 0, y: 1 } };

function face(f: Flyer, hero: Guide, talking: boolean, clock: number) {
  const { look } = f;
  const dx = hero.x - f.x;
  const dy = hero.y - f.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const busy = f.mode === "wait" && f.doing !== "fly";
  // hablando se distrae cada tanto con algo de arriba
  const strays = !busy && !talking && Math.sin(clock * 0.7) > 0.55;
  const to = busy ? MINDS[f.doing] : f.mode === "leave" ? { x: f.ahead, y: -0.3 } : strays ? { x: Math.sin(clock * 1.9), y: -0.8 } : { x: dx / d, y: dy / d };
  look.x = f.x;
  look.y = f.y;
  look.lookX += (to.x - look.lookX) * 0.12;
  look.lookY += (to.y - look.lookY) * 0.12;
  look.drag = clamp(f.vx / 70, 1.4);
  look.rotors = !perched(f);
  const blinks = Math.sin(clock * 1.1) > 0.985;
  look.eye = f.cheer > 0 || f.mode === "leave" ? "happy" : (f.mode === "wait" && f.doing === "sleep") || blinks ? "closed" : talking && Math.sin(clock * 0.8) > 0.4 ? "happy" : "open";
}
