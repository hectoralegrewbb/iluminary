import type { FlyerLook } from "@/game/cast/flyerArt";

/** Cómo se mueve D33: siempre un poco atrás, siempre un poco tarde, como si midiera cada paso. */

export type FlyerMode = "wait" | "follow" | "visit" | "leave";

export type Flyer = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: FlyerMode;
  /** Dónde espera, o qué fue a mirar. */
  home: { x: number; y: number };
  /** Segundos en lo que está haciendo. */
  t: number;
  /** De qué lado del robot va. */
  side: 1 | -1;
  look: FlyerLook;
  /** Segundos que le dura la alegría de que lo saluden. */
  cheer: number;
  /** Se fue: ya no hay que dibujarlo. */
  gone: boolean;
};

export type Guide = { x: number; y: number; facing: 1 | -1; /** Segundos que b10s lleva quieto. */ calm: number };

const FAR = 420;
const PULL = 26;
const DRAG = 7;
/** Con b10s quieto este tiempo, baja a sentarse al lado; y después se duerme. */
const LANDS = 5;
const SLEEPS = 16;

export function createFlyer(x: number, y: number, mode: FlyerMode): Flyer {
  return { x, y, vx: 0, vy: 0, mode, home: { x, y }, t: 0, side: -1, cheer: 0, gone: false, look: { x, y, lookX: 0, lookY: 0, eye: "open", light: 1, drag: 0, rotors: true } };
}

export const resting = (f: Flyer, hero: Guide) => f.mode === "follow" && hero.calm > LANDS;

export function setMode(f: Flyer, mode: FlyerMode) {
  if (f.mode === mode) return;
  f.mode = mode;
  f.t = 0;
}

function goalOf(f: Flyer, hero: Guide, clock: number): { x: number; y: number } {
  const bob = Math.sin(clock * 2.6) * 2.5;
  if (f.mode === "wait" || f.mode === "visit") return { x: f.home.x + Math.sin(clock * (f.mode === "visit" ? 3.4 : 0.8)) * 5, y: f.home.y + bob };
  if (f.mode === "leave") return { x: f.x + f.side * 60, y: f.y - 90 };
  if (resting(f, hero)) return { x: hero.x + f.side * 15, y: hero.y + 1 };
  return { x: hero.x + f.side * 17, y: hero.y - 19 + bob };
}

export function stepFlyer(f: Flyer, hero: Guide, talking: boolean, clock: number, dt: number) {
  f.t += dt;
  f.cheer = Math.max(0, f.cheer - dt);
  if (Math.hypot(hero.x - f.x, hero.y - f.y) > FAR && f.mode === "follow") Object.assign(f, { x: hero.x + f.side * 40, y: hero.y - 60, vx: 0, vy: 0 });
  // cambia de lado sin apuro, para quedar atrás del que corre
  if (f.mode === "follow" && Math.sign(f.x - hero.x) === hero.facing && Math.abs(f.x - hero.x) > 24) f.side = hero.facing === 1 ? -1 : 1;
  const goal = goalOf(f, hero, clock);
  // de contento pega un saltito en el aire
  if (f.cheer > 0) goal.y -= Math.sin((f.cheer / 0.7) * Math.PI) * 16;
  f.vx += ((goal.x - f.x) * PULL - f.vx * DRAG) * dt;
  f.vy += ((goal.y - f.y) * PULL - f.vy * DRAG) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.mode === "leave" && f.t > 1.6) f.gone = true;
  face(f, hero, talking, clock);
}

function face(f: Flyer, hero: Guide, talking: boolean, clock: number) {
  const { look } = f;
  const sits = resting(f, hero);
  const dx = hero.x - f.x;
  const dy = hero.y - f.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  // cada tanto se distrae contando algo
  const strays = !talking && f.mode !== "visit" && Math.sin(clock * 0.7) > 0.55;
  // cuando señala algo va y viene con la mirada: a eso y a b10s
  const shows = f.mode === "visit" && Math.sin(clock * 3) < 0;
  look.x = f.x;
  look.y = f.y;
  look.lookX += ((strays ? Math.sin(clock * 1.9) : shows ? 0 : dx / d) - look.lookX) * 0.12;
  look.lookY += ((strays ? -0.8 : shows ? 1 : dy / d) - look.lookY) * 0.12;
  look.drag = Math.max(-1.4, Math.min(1.4, f.vx / 70));
  look.rotors = !(sits && Math.hypot(f.vx, f.vy) < 14);
  look.eye = f.cheer > 0 ? "happy" : sits && hero.calm > SLEEPS ? "closed" : Math.sin(clock * 1.1) > 0.985 ? "closed" : f.mode === "leave" ? "happy" : talking && Math.sin(clock * 0.8) > 0.4 ? "happy" : "open";
}
