import { cellAt, TILE, T_ONEWAY, T_SOLID } from "@/game/levelTypes";
import type { Eye, Lean, Stance } from "@/game/hero/suit";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import { solidPlatforms, type Stage } from "@/game/stage";

/**
 * El equilibrio de b10s: parado con medio cuerpo afuera de un borde, o sobre una ramita. Acá se decide
 * si tambalea y cómo; mood.ts lo pone en la pose y heroDraw.ts le abre los brazos.
 */

/** `side`: para dónde está el vacío, 0 si es para los dos. `t`: segundos que lleva. `out`: segundos desde que se calmó, 0 si sigue. */
export type Teeter = { side: 1 | -1 | 0; twig: boolean; t: number; out: number };

/** Píxeles de pie en el aire desde los que tambalea. */
const HANGS_OUT = 3;
/** Un escalón más bajo que esto no asusta a nadie. */
const DROP = 2 * TILE;
/** Lo que dura el susto de recién llegado y cada cuánto se vuelve a pasar. */
const SCARE = 1.3;
const SLIP_EVERY = 3.8;
/** Vaivén del cuerpo en el borde y en la ramita, y aleteo de las manos, en radianes por segundo. */
const PACE = { edge: 4.8, twig: 6, hands: 9 };

/** Hacia dónde se le va el pie, si está en un borde o en una ramita. */
export function footing(stage: Stage, p: Player): Pick<Teeter, "side" | "twig"> | null {
  if (!p.grounded) return null;
  if (p.rideId?.startsWith("rama")) return { side: 0, twig: true };
  const feet = p.y + HERO_H;
  const plats = p.rideId ? solidPlatforms(stage) : [];
  const holds = (x: number, down = 0) => {
    const c = cellAt(stage.grid, Math.floor(x / TILE), Math.floor((feet + 1 + down) / TILE));
    return c === T_SOLID || c === T_ONEWAY || plats.some((q) => x >= q.x && x < q.x + q.w && Math.abs(q.y - feet - down) < 3);
  };
  const open = (x: number) => { for (let d = 0; d <= DROP; d += TILE) if (holds(x, d)) return false; return true; };
  const [left, right] = [p.x + 0.5, p.x + HERO_W - 0.5];
  if (holds(left) && open(right) && !holds(right - HANGS_OUT + 1)) return { side: 1, twig: false };
  if (holds(right) && open(left) && !holds(left + HANGS_OUT - 1)) return { side: -1, twig: false };
  return null;
}

/**
 * Cómo entra: espera normal, se asoma, le resbala el pie y recién ahí abre los brazos. Segundos desde
 * que se paró; la ramita no da tiempo, así que ahí es casi de una.
 */
const ENTER = { peeks: 0.22, slips: 0.45, falls: 0.62 };
const ENTER_TWIG = { peeks: 0, slips: 0, falls: 0.1 };
/** Lo que tarda en abrir los brazos, y en bajarlos cuando se calma. */
const OPENS = 0.24;
export const CALMS = 0.26;

/** Hasta dónde lo lleva el resbalón, en radianes del vaivén. */
const SLIPS_BY = 0.8;

const stagesOf = (b: Teeter) => (b.twig ? ENTER_TWIG : ENTER);
const unit = (v: number) => Math.max(0, Math.min(1, v));

/** Cuánto abrió los brazos, 0 a 1. Al abrirlos se pasa un poco. */
export function armsOpen(b: Teeter): number {
  const k = unit((b.t - stagesOf(b).falls) / OPENS);
  const back = k - 1;
  return Math.max(0, 1 + 2.7 * back ** 3 + 1.7 * back ** 2) * (1 - unit(b.out / CALMS));
}

/** Cuánto se está yendo: 1 hacia el vacío (o hacia adelante en la ramita), -1 hacia atrás. */
export function sway(b: Teeter): number {
  const { slips, falls } = stagesOf(b);
  const t = Math.max(0, b.t - falls);
  const beat = t % SLIP_EVERY;
  const scare = b.twig ? 0.75 + Math.min(0.25, t * 0.3) : t < SCARE ? 1 : beat < 1.1 ? 0.85 : 0.4;
  // el resbalón ya se lo lleva para el vacío, y el vaivén sigue desde ahí
  const pulled = unit((b.t - slips) / (falls - slips)) ** 2 * SLIPS_BY;
  return Math.sin(t * (b.twig ? PACE.twig : PACE.edge) + pulled) * scare * (1 - unit(b.out / CALMS));
}

export function teeterPose(b: Teeter, facing: 1 | -1): { stance: Stance; lean: Lean; eye: Eye } {
  const k = sway(b);
  const { peeks, slips, falls } = stagesOf(b);
  const ahead = b.side === facing;
  const away = ((b.side || facing) * facing) as Lean;
  const looks: Eye = ahead || b.twig ? "front" : "back";
  if (b.t < peeks) return { stance: "stand", lean: 0, eye: "front" };
  if (b.t < slips) return { stance: "stand", lean: away, eye: looks };
  if (b.t < falls) return { stance: ahead ? "feel" : b.twig ? "twig" : "slip", lean: away, eye: "camera" };
  const lean = (Math.abs(k) < 0.35 ? 0 : Math.sign(k) * away) as Lean;
  if (b.twig) return { stance: "twig", lean, eye: b.t % 1 < 0.5 ? "front" : "camera" };
  // cuando se va para el vacío abre bien los ojos; cuando vuelve, mira qué hay
  return { stance: ahead ? "edge" : "heel", lean, eye: k > 0.6 ? "camera" : looks };
}

/** Lo que lleva en la cabeza llega tarde al vaivén. */
const LAGS = 0.16;
export const topSway = (b: Teeter) => sway({ ...b, t: Math.max(0, b.t - LAGS) }) - sway(b);

/** Cuánto se corre la rueda, en píxeles: retrocede cuando el cuerpo se va para el vacío, y vuelve. */
export const rolled = (b: Teeter) => -sway(b) * 1.6;

/** Ángulo de cada brazo: aletean para lados opuestos. */
export const armAngle = (b: Teeter, side: number) => 0.35 + sway(b) * side * (b.side || 1) * 0.75 + Math.sin(b.t * PACE.hands + side) * 0.18;
