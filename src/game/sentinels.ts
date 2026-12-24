import { walkSpan } from "@/game/foes";
import { TILE, type FoeDef, type Grid } from "@/game/levelTypes";
import { HERO_H, HERO_W } from "@/game/player";

/**
 * Los Dormidos: máquinas viejas del bosque. A oscuras duermen y no lastiman; la luz fuerte (saltos,
 * estallidos) los despierta. Avisan un momento, corren hacia el robot un rato y se vuelven a dormir.
 */

export type Sentinel = {
  x: number;
  /** Piso que pisa. */
  y: number;
  from: number;
  to: number;
  state: 0 | 1 | 2;
  /** Segundos que le quedan en ese estado. */
  t: number;
  dir: 1 | -1;
};
export type SentinelEvent = { type: "wake" | "sleep"; x: number; y: number };

export const ASLEEP = 0, WAKING = 1, AWAKE = 2;
const WAKE_TIME = 0.55;
const AWAKE_TIME = 3.2;
const SPEED = 62;
const LIGHT = 0.3;

export function createSentinels(defs: FoeDef[] | undefined, grid: Grid): Sentinel[] {
  return (defs ?? []).filter((d) => d.kind === "sentinel").map((d) => {
    const span = walkSpan(d, d.amp ?? 8, grid);
    return { x: d.x * TILE + TILE / 2, y: (d.y + 1) * TILE, from: span.from * TILE + TILE / 2, to: span.to * TILE + TILE / 2, state: ASLEEP, t: 0, dir: -1 as const };
  });
}

export function stepSentinels(list: Sentinel[], heroX: number, dt: number, lit: (x: number, y: number) => number): SentinelEvent[] {
  const ev: SentinelEvent[] = [];
  for (const s of list) {
    const seen = lit(s.x, s.y - 6) > LIGHT;
    if (s.state === ASLEEP) {
      if (!seen) continue;
      s.state = WAKING;
      s.t = WAKE_TIME;
      ev.push({ type: "wake", x: s.x, y: s.y - 8 });
      continue;
    }
    s.t -= dt;
    if (s.state === WAKING) {
      s.dir = heroX < s.x ? -1 : 1;
      if (s.t <= 0) {
        s.state = AWAKE;
        s.t = AWAKE_TIME;
      }
      continue;
    }
    if (seen) s.t = AWAKE_TIME;
    const d = heroX - s.x;
    if (Math.abs(d) > 2) {
      s.dir = d < 0 ? -1 : 1;
      s.x = Math.max(s.from, Math.min(s.to, s.x + s.dir * SPEED * dt));
    }
    if (s.t <= 0) {
      s.state = ASLEEP;
      ev.push({ type: "sleep", x: s.x, y: s.y - 8 });
    }
  }
  return ev;
}

/** Dormido se lo puede atravesar; despierto, no. */
export function touchesSentinel(list: Sentinel[], p: { x: number; y: number }, grow = 0): boolean {
  return list.some((s) => s.state === AWAKE && p.x + 1 - grow < s.x + 4 && p.x + HERO_W - 1 + grow > s.x - 4 && p.y + 2 - grow < s.y && p.y + HERO_H + grow > s.y - 9);
}
