import { cellAt, TILE, T_ONEWAY, T_SOLID } from "@/game/levelTypes";
import type { Eye, Lean, Stance } from "@/game/hero/suit";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import { solidPlatforms, type Stage } from "@/game/stage";

/**
 * El equilibrio de b10s: parado con medio cuerpo afuera de un borde, o sobre una ramita. Acá se decide
 * si tambalea y cómo; mood.ts lo pone en la pose y heroDraw.ts le abre los brazos.
 */

/** `side`: para dónde está el vacío, 0 si es para los dos. `t`: segundos que lleva. */
export type Teeter = { side: 1 | -1 | 0; twig: boolean; t: number };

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
export function footing(stage: Stage, p: Player): Omit<Teeter, "t"> | null {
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

/** Cuánto se está yendo: 1 hacia el vacío (o hacia adelante en la ramita), -1 hacia atrás. */
export function sway({ twig, t }: Teeter): number {
  const beat = t % SLIP_EVERY;
  const scare = twig ? 0.75 + Math.min(0.25, t * 0.3) : t < SCARE ? 1 : beat < 1.1 ? 0.85 : 0.4;
  return Math.sin(t * (twig ? PACE.twig : PACE.edge)) * scare;
}

export function teeterPose(b: Teeter, facing: 1 | -1): { stance: Stance; lean: Lean; eye: Eye } {
  const k = sway(b);
  const lean = (Math.abs(k) < 0.35 ? 0 : Math.sign(k) * (b.side || facing) * facing) as Lean;
  if (b.twig) return { stance: "twig", lean, eye: b.t % 1 < 0.5 ? "front" : "camera" };
  const ahead = b.side === facing;
  // cuando se va para el vacío abre bien los ojos; cuando vuelve, mira qué hay
  return { stance: ahead ? "edge" : "heel", lean, eye: k > 0.6 ? "camera" : ahead ? "front" : "back" };
}

/** Ángulo de cada brazo: aletean para lados opuestos. */
export const armAngle = (b: Teeter, side: number) => 0.35 + sway(b) * side * (b.side || 1) * 0.75 + Math.sin(b.t * PACE.hands + side) * 0.18;
