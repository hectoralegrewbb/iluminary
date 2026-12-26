import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import { PAL } from "@/game/palette";
import { WATERS } from "@/game/water/waterDraw";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { Stage } from "@/game/stage";
import { breathe, shocked, soakOf } from "@/game/water/water";
import { WORDS } from "@/game/texts/words";

/** Lo que el agua le hace sentir al jugador: salpicones, burbujas, el aviso de que se apaga y el ruido de una cascada cerca. */

const WADE_EVERY = 0.17;
const BUBBLE_EVERY = 0.22;
/** Los latidos de aviso se apuran a medida que se le va la luz. */
const BEAT = { slow: 0.55, fast: 0.22 };
const HEARS = 120;
/** Un cambio de nivel más chico que esto, en píxeles por segundo, no hace ruido. */
const MOVES = 6;

export function createWaterPlay(fx: Fx, audio: Sfx) {
  let was = 0;
  let wadeT = 0;
  let bubbleT = 0;
  let beatT = 0;
  let levels: number[] = [];
  let aboard: string | null = null;
  let moving = false;

  return {
    reset() {
      was = 0;
      moving = false;
      aboard = null;
      levels = [];
    },
    /** Va después de mover al robot. Devuelve por qué se apagó, si se apagó. */
    step(stage: Stage, p: Player, dt: number): string | null {
      const { water } = stage;
      const x = p.x + HERO_W / 2;
      const y = p.y + HERO_H / 2;
      let near = 0;
      for (const f of water.falls) if (f.flow === "on") near = Math.max(near, 1 - Math.hypot(x - f.x - f.w / 2, Math.max(0, f.y - y, y - f.y - f.len)) / HEARS);
      audio.pour(Math.max(0, near));
      if (!water.pools.length && !water.falls.length) return null;
      const soak = soakOf(water, p);
      const { wet, pool } = soak;
      const spray = WATERS[pool?.brew ?? 0].line[2];

      if (pool && was <= 0) {
        const power = Math.min(1, Math.abs(p.vy) / 260);
        fx.burst(x, pool.surface, spray, 5 + Math.round(power * 9), 40 + power * 60, 240);
        audio.splash(power);
        if (power > 0.5) fx.haptic(8);
      }
      was = wet;

      // la tabla acusa el peso: salpica al pisarla y burbujea cuando se va para abajo
      const raft = p.rideId ? water.rafts.find((r) => r.id === p.rideId) : undefined;
      if (raft && aboard !== raft.id && raft.y < raft.low - 1) {
        for (const end of [raft.x + 1, raft.x + raft.w - 1]) fx.puff(end, raft.y + 2, spray, 2, 40, 22);
        audio.splash(0.1);
      }
      if (raft && raft.load > 0.8 && Math.random() < 0.25) fx.puff(raft.x + Math.random() * raft.w, raft.y, spray, 1, 10, 24);
      aboard = raft?.id ?? null;

      wadeT -= dt;
      if (pool && wet < 1 && Math.abs(p.vx) > 20 && wadeT <= 0) {
        wadeT = WADE_EVERY;
        fx.puff(x + p.facing * 4, pool.surface, spray, 2, 46, 26);
        audio.wade();
      }
      if (soak.pour && Math.random() < 0.5) fx.puff(x, p.y, PAL.sparkLight, 1, 60, 20);

      if (wet >= 1 && pool) {
        bubbleT -= dt;
        if (bubbleT <= 0) {
          bubbleT = BUBBLE_EVERY;
          fx.particles.push({ x: x + p.facing * 2, y: p.y + 3, vx: (Math.random() - 0.5) * 14, vy: -26, life: 0.7, max: 0.7, color: PAL.sparkLight, grav: -30, size: 1 });
        }
      }
      if (wet >= 1 || soak.taint) {
        beatT -= dt;
        if (beatT <= 0) {
          beatT = BEAT.fast + (BEAT.slow - BEAT.fast) * water.breath;
          audio.low();
          fx.haptic(10);
        }
      } else beatT = 0.15;

      hearLevels(stage, x);
      if (shocked(water, soak, stage.t)) return WORDS.death.short;
      return breathe(water, soak, dt) ? WORDS.death.water : null;
    },
  };

  /** Una pileta que se llena o se vacía cerca. */
  function hearLevels(stage: Stage, x: number) {
    const { pools } = stage.water;
    const now = pools.some((k, i) => levels[i] !== undefined && Math.abs(k.level - levels[i]) > MOVES / 60 && x > k.x0 - 200 && x < k.x1 + 200);
    if (now && !moving) {
      audio.drain();
      fx.shake(0.14);
    }
    moving = now;
    levels = pools.map((k) => k.level);
  }
}
