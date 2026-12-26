import { T_SOLID, TILE, cellAt } from "@/game/levelTypes";
import { stepAutomata, wakeAt } from "@/game/automata";
import { stepCircuits } from "@/game/circuits";
import type { Sfx } from "@/game/audio";
import { stepChase } from "@/game/chase";
import { stepDevices } from "@/game/devices";
import { playGiant } from "@/game/giant/giantPlay";
import { stepRepair } from "@/game/machine/repair";
import { repairFeedback } from "@/game/machine/repairPlay";
import type { Fx } from "@/game/fx";
import { NEON, PAL } from "@/game/palette";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import { stepSentinels } from "@/game/sentinels";
import type { Stage } from "@/game/stage";
import { isInhabited, stepTubes } from "@/game/tubes";

/**
 * Lo que pasa en el nivel mientras el robot juega: interruptores, Dormidos, cápsulas y derrumbe, con
 * su luz y su sonido. Devuelve cuánta vida nueva se descubrió.
 */
export function playStage(stage: Stage, p: Player, dt: number, lit: (x: number, y: number) => number, fx: Fx, audio: Sfx, say: (text: string) => void): number {
  const x = p.x + HERO_W / 2;
  const y = p.y + HERO_H / 2;
  let found = 0;
  stage.hero.x = x;
  stage.hero.y = y;

  stepAutomata(stage.automata, stage.hero, dt);
  if (stage.circuits) stepCircuits(stage.circuits, p, stage.t, dt, (cx, cy) => wakeAt(stage.automata, cx, cy));

  // el golpe de lo que cae, si es cerca
  for (const f of stage.foes) if (f.kind === "debris" && f.k * f.period < dt && Math.hypot(f.ox - x, f.oy + f.amp - y) < 130) audio.land(true);

  if (stage.repair) for (const e of stepRepair(stage.repair, stage.devices, stage.hero, dt)) repairFeedback(stage.repair, e, fx, audio, say);
  for (const e of stepDevices(stage.devices, stage.grid, p, dt, lit)) {
    if (e.type === "tick") {
      audio.tick();
      continue;
    }
    if (e.type === "release") {
      fx.puff(e.x, e.y, PAL.rustLight, 5, 30, 10);
      continue;
    }
    // las piezas tienen lo suyo en repairPlay.ts
    if (e.kind === "part") continue;
    if (e.type === "switch") {
      fx.flash(e.x, e.y, 90, 0.9, "gold", 0.8);
      fx.burst(e.x, e.y, PAL.bone, 12, 70, 20);
      fx.haptic(16);
      audio.switch();
    } else {
      fx.flash(e.x, e.y, 70, 0.7, "spark", 0.7);
      fx.puff(e.x, e.y, PAL.hullEdge, 8, 50, 10);
      fx.shake(0.16);
      audio.gate();
    }
  }

  for (const e of stepSentinels(stage.sentinels, x, dt, lit)) {
    if (e.type === "wake") {
      fx.burst(e.x, e.y, PAL.mossGlowDark, 10, 50, 90);
      fx.shake(0.1);
      audio.wake();
    } else fx.puff(e.x, e.y, PAL.mossGlowDark, 4, 20, 10);
  }

  if (stage.chase) {
    stepChase(stage.chase, p, dt);
    const gap = p.x - stage.chase.x;
    if (stage.giant) playGiant(stage.giant, stage.chase, stage.fists, { x, y, floor: p.grounded ? p.y + HERO_H : null }, (px, py) => cellAt(stage.grid, Math.floor(px / TILE), Math.floor(py / TILE)) === T_SOLID, dt, fx, audio);
    else if (Math.random() < 0.05) {
      fx.shake(0.1 + Math.max(0, 0.25 - gap / 800));
      audio.blast(gap < 90);
    }
  }

  for (const e of stepTubes(stage.tubes, { x, y }, dt, stage.chase && !stage.giant ? stage.chase.x : null)) {
    const { tube: k } = e;
    const cy = k.y - k.h / 2;
    if (e.type === "on") {
      if (k.mode === "wake") audio.tube();
      if (isInhabited(k)) found++;
    } else if (e.type === "crack") audio.crack();
    else {
      fx.flash(k.x, cy, 80, 0.7, k.tint, 0.8);
      fx.burst(k.x, cy, PAL.hullEdge, 18, 110, 260);
      fx.burst(k.x, k.y - 10, NEON[k.tint][2], 16, 80, 240);
      fx.shake(0.18);
      audio.glass();
    }
  }
  return found;
}
