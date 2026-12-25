import type { Foe } from "@/game/foes";
import type { Gust } from "@/game/nature/bend";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";

/** Convierte movimiento en aire movido: el robot al correr, saltar, caer o estallar, y las máquinas al pasar. */

/** Más lejos que esto del robot, el entorno no se calcula. */
export const NEAR_X = 330;
export const NEAR_Y = 230;

const RUN_PUSH = 1.9;
const FOE_PUSH = 0.9;

const gust = (x: number, y: number, r: number, life: number, f: Partial<Pick<Gust, "push" | "burst" | "lift">>): Gust => ({ x, y, r, life, push: 0, burst: 0, lift: 0, ...f });

/** Ráfagas de este cuadro. Las de un solo golpe duran un poco para que se note el empujón. */
export function heroGusts(p: Player, events: PhysEvent[]): Gust[] {
  const x = p.x + HERO_W / 2;
  const feet = p.y + HERO_H;
  const mid = p.y + HERO_H / 2;
  const speed = Math.hypot(p.vx, p.vy);
  const out: Gust[] = [];
  if (p.grounded) out.push(gust(x, feet - 3, 13 + Math.abs(p.vx) * 0.08, 0, { push: p.vx * RUN_PUSH, burst: 45 }));
  else if (speed > 15) out.push(gust(x, mid, 13 + speed * 0.03, 0, { push: p.vx * RUN_PUSH, burst: 40, lift: p.vy * 1.4 }));
  for (const e of events) {
    if (e.type === "land") out.push(gust(x, feet, 14 + e.impact * 0.13, 0.09, { burst: 60 + e.impact * 1.1, lift: e.impact }));
    else if (e.type === "jump" || e.type === "djump") out.push(gust(x, feet, 24, 0.08, { burst: 130, lift: 90 }));
    else if (e.type === "dash") out.push(gust(x + e.dx * 14, mid, 46, 0.2, { push: e.dx * 330, burst: 50 }));
  }
  return out;
}

/** El aire que mueven las máquinas. `last` guarda dónde estaba cada una. */
export function foeGusts(foes: Foe[], last: Map<Foe, { x: number; y: number }>, hero: { x: number; y: number }, dt: number): Gust[] {
  const out: Gust[] = [];
  for (const f of foes) {
    if (Math.abs(f.x - hero.x) > NEAR_X || Math.abs(f.y - hero.y) > NEAR_Y) {
      last.delete(f);
      continue;
    }
    const was = last.get(f);
    last.set(f, { x: f.x, y: f.y });
    if (!was) continue;
    const vx = (f.x - was.x) / dt;
    const vy = (f.y - was.y) / dt;
    const speed = Math.hypot(vx, vy);
    // un salto de lugar no es movimiento: la carga que cayó vuelve arriba
    if (speed < 8 || speed > 900) continue;
    const x = f.kind === "press" ? f.x + f.w / 2 : f.x;
    out.push(gust(x, f.y, f.kind === "press" ? f.w * 0.8 : 13, 0, { push: vx * FOE_PUSH, burst: Math.min(160, Math.abs(vy) * 0.6) + 20, lift: vy }));
  }
  return out;
}
