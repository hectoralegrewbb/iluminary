import type { Sfx } from "@/game/audio";
import { bugLights, createBugs, drawBugs, isPerched, scareBugs, stepBugs, type Bug } from "@/game/awakening/bugs";
import { createPod, drawPodBack, drawPodFront, emptyPod, podLight, podShift, stepPod, type Pod } from "@/game/awakening/pod";
import { createSpill, drawSpill, frontOf, spillLights, stepSpill, type Spill } from "@/game/awakening/spill";
import type { Fx } from "@/game/fx";
import type { HeroLook } from "@/game/hero/heroDraw";
import type { Emote, Mood } from "@/game/hero/mood";
import { T_SOLID, TILE, cellAt } from "@/game/levelTypes";
import { updateLife } from "@/game/life";
import type { Light } from "@/game/lighting";
import { STEM, stepBend, type Gust } from "@/game/nature/bend";
import { stepMeadow } from "@/game/nature/meadow";
import { isRooted } from "@/game/nature/plants";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { View } from "@/game/render";
import type { Stage } from "@/game/stage";

/**
 * El comienzo del juego, adentro del nivel 1: la cápsula se abre, b10s cae dormido y derrama luz; las
 * plantas brotan y se inclinan hacia él, los bichitos se acercan y lo despiertan, y se asustan cuando
 * abre los ojos. Es la primera vez que se ve que su energía alimenta lo que lo rodea.
 */

/** Alto desde donde cae, en píxeles. */
const DROP = 46;
const GRAVITY = 640;
const BOUNCE = 85;

/** Cuándo pasa cada cosa: antes de caer, desde el principio; después, desde el golpe. */
const HATCH = { light: 0.7, shake: 1.5, open: 2.1, fall: 2.3 };
const WAKE = { nudge: 4.3, eyes: 4.8, up: 5.6, scare: 5.75, watch: 6.5, end: 7.6 };

export type Awakening = {
  /** Todavía no se puede jugar. */
  running: boolean;
  t: number;
  /** Segundos desde que tocó el piso, o -1. */
  down: number;
  home: number;
  /** Luz del robot, 0 a 1. */
  glow: number;
  floor: [number, number];
  pod: Pod;
  spill: Spill | null;
  bugs: Bug[];
};

export type Cast = { stage: Stage; player: Player; mood: Mood; look: HeroLook; crown: { up: number; side: number }; fx: Fx; audio: Sfx; t: number };

/** De dónde a dónde se puede caminar sin saltar. */
function floorAround(stage: Stage, x: number, y: number): [number, number] {
  const row = Math.round(y / TILE);
  const open = (tx: number) => cellAt(stage.grid, tx, row) === T_SOLID && cellAt(stage.grid, tx, row - 1) !== T_SOLID;
  let a = Math.floor(x / TILE);
  let b = a;
  while (a > 0 && open(a - 1)) a--;
  while (b < stage.grid.w - 1 && open(b + 1)) b++;
  return [a * TILE + 4, (b + 1) * TILE - 4];
}

/** Con `run` en falso solo queda la cápsula abierta: es lo que se ve al reiniciar el nivel. */
export function createAwakening(stage: Stage, player: Player, run: boolean): Awakening {
  const x = player.x + HERO_W / 2;
  const feet = player.y + HERO_H;
  const a: Awakening = { running: run, t: 0, down: -1, home: player.y, glow: 0.1, floor: floorAround(stage, x, feet), pod: createPod(x, feet - DROP + 3), spill: null, bugs: [] };
  if (run) player.y -= DROP;
  else emptyPod(a.pod);
  return a;
}

/** Termina, por su cuenta o porque la saltearon. Deja todo listo para jugar. */
export function endAwakening(a: Awakening, player: Player) {
  a.running = false;
  a.bugs = [];
  a.spill = null;
  player.y = a.home;
  player.vy = 0;
  player.x = a.pod.x - HERO_W / 2;
  emptyPod(a.pod);
}

/** Devuelve cuánta vida despertó en este cuadro. */
export function stepAwakening(a: Awakening, c: Cast, dt: number): number {
  const before = a.t;
  a.t += dt;
  stepPod(a.pod, dt);
  if (c.mood.emote && (c.mood.emote.age += dt) > 1.3) c.mood.emote = null;
  c.look.sx += (1 - c.look.sx) * Math.min(1, dt * 12);
  c.look.sy += (1 - c.look.sy) * Math.min(1, dt * 12);
  if (a.down < 0) {
    hatch(a, c, (at) => before < at && a.t >= at, dt);
    return 0;
  }
  const was = a.down;
  a.down += dt;
  settle(a, c, dt);
  const woke = nourish(a, c, dt);
  stepBugs(a.bugs, a.down, c.t, dt);
  rise(a, c, (at) => was < at && a.down >= at, dt);
  if (a.down >= WAKE.end) endAwakening(a, c.player);
  return woke;
}

type Reached = (at: number) => boolean;

/** Dormido en la cápsula, hasta que toca el piso. */
function hatch(a: Awakening, { player: p, mood, look, fx, audio, stage, crown, t }: Cast, at: Reached, dt: number) {
  const { pod } = a;
  mood.eye = "closed";
  mood.stance = "stand";
  p.grounded = true;
  if (at(HATCH.light)) audio.tube();
  if (at(HATCH.shake)) audio.creak(true, 1);
  if (a.t > HATCH.light) pod.power = Math.min(1, pod.power + dt * 1.1) * (Math.sin(a.t * 31) > 0.93 ? 0.6 : 1);
  pod.shaking = a.t > HATCH.shake && a.t < HATCH.open;
  p.x = pod.x - HERO_W / 2 + podShift(pod, t);
  a.glow = 0.1 + pod.power * 0.32;
  if (at(HATCH.open)) {
    audio.hatch();
    fx.shake(0.25);
    for (const s of [-1, 1]) fx.puff(pod.x + s * 9, pod.y, PAL.ash, 7, 46, -6);
  }
  if (a.t > HATCH.open) pod.open = Math.min(1, pod.open + dt * 5);
  if (a.t < HATCH.fall) return;
  if (at(HATCH.fall)) pod.swayV = -34;
  // cae dormido, con las patas al aire
  mood.stance = "fall";
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y < a.home) return;
  const x = p.x + HERO_W / 2;
  const y = a.home + HERO_H;
  p.y = a.home;
  p.vy = -BOUNCE;
  a.down = 0;
  a.spill = createSpill(x, y, stage.life, a.floor);
  // sentado queda dos píxeles más abajo
  a.bugs = createBugs(x, y, a.floor, { x: x - 1 + crown.side, y: y - crown.up + 1 });
  look.sx = 1.5;
  look.sy = 0.6;
  fx.hitstop(0.08);
  fx.shake(0.6);
  fx.haptic([40, 30, 20]);
  fx.flash(x, y - 6, 130, 1.1, "gold", 0.95);
  fx.burst(x, y - 3, PAL.emberHot, 18, 120, 140);
  fx.burst(x, y - 3, PAL.ember, 16, 80, 160);
  fx.puff(x, y, PAL.ash, 8, 70, 10);
  audio.land(true);
  audio.spill();
}

/** El rebote y el quedarse tirado. */
function settle(a: Awakening, { player: p, mood, audio }: Cast, dt: number) {
  if (p.y < a.home || p.vy < 0) {
    p.vy += GRAVITY * dt;
    p.y = Math.min(a.home, p.y + p.vy * dt);
    if (p.y >= a.home) {
      p.vy = 0;
      audio.land(false);
    }
    return;
  }
  if (a.down < WAKE.up) mood.stance = "sit";
}

/** Las gotas despiertan a las plantas, y todo lo que brota se inclina hacia él. */
function nourish(a: Awakening, { stage, player: p, fx, audio, t }: Cast, dt: number): number {
  if (!a.spill) return 0;
  for (const d of stepSpill(a.spill, dt)) {
    if (d.feeds) {
      fx.flash(d.x, d.y - 2, 24, 0.7, "life", 0.95);
      fx.burst(d.x, d.y - 2, PAL.firefly, 5, 34, 20);
    } else fx.puff(d.x, d.y, PAL.emberLight, 2, 20, 14);
  }
  const x = p.x + HERO_W / 2;
  const feet = a.home + HERO_H;
  const woke = updateLife(stage.life, fx.lights().filter((l) => l.tint === "life"), dt, t, { x, y: feet, calm: 0 }, undefined);
  woke.forEach(() => audio.bloom());
  const pull = a.down < WAKE.scare ? 1 : -0.35 * Math.max(0, 1 - (a.down - WAKE.scare) * 2);
  for (const l of stage.life) if (l.awake && isRooted(l) && Math.abs(l.x - x) < 110) stepBend(l, Math.sign(x - l.x - 2) * pull * 0.5 * STEM.hold, dt, STEM);
  // el pasto brota cuando le pasa la ola por abajo
  const front = frontOf(a.spill);
  for (const m of stage.nature.meadow) if (m.wait < 0 && m.grow === 0 && m.y === feet && Math.abs(m.x + 4 - x) < front) m.wait = 0.01;
  const draw: Gust = { x, y: feet, r: 130, push: 0, burst: -46 * pull, lift: 0, life: 1 };
  stepMeadow(stage.nature.meadow, [draw], { x: x, y: feet }, () => 0, dt, []);
  return woke.length;
}

/** Lo despierta el que se le posó, abre los ojos y los demás salen corriendo. */
function rise(a: Awakening, { mood, player: p, look, fx, audio, crown }: Cast, at: Reached, dt: number) {
  const say = (kind: Emote) => (mood.emote = { kind, age: 0 });
  const awake = a.down >= WAKE.eyes;
  const goal = awake ? 1 : 0.58 + Math.sin(a.down * 2.4) * 0.06;
  a.glow += (goal - a.glow) * Math.min(1, dt * (awake ? 1.8 : 3));
  if (!awake) mood.eye = "closed";
  const bold = a.bugs.find((b) => b.bold);
  if (at(1.3) || at(2.4)) audio.skitter();
  // tres toquecitos en la cabeza
  if (bold && isPerched(bold) && a.down > WAKE.nudge && a.down < WAKE.eyes) {
    const k = ((a.down - WAKE.nudge) / (WAKE.eyes - WAKE.nudge)) * 3;
    bold.y = bold.toY - Math.abs(Math.sin(k * Math.PI)) * 3;
  }
  if (at(WAKE.nudge)) audio.clink(0.6);
  if (at(WAKE.eyes)) {
    mood.eye = "up";
    audio.chirp("curious");
    fx.flash(p.x + HERO_W / 2, p.y + 6, 60, 0.6, "ember", 0.7);
  }
  if (at(WAKE.eyes + 0.4)) mood.eye = "closed";
  if (at(WAKE.eyes + 0.5)) mood.eye = "camera";
  if (at(WAKE.up)) {
    mood.stance = "stand";
    mood.eye = "front";
    look.sx = 0.72;
    look.sy = 1.3;
    say("wow");
    audio.chirp("startled");
    fx.flash(p.x + HERO_W / 2, p.y + 6, 90, 0.7, "ember", 0.8);
    fx.burst(p.x + HERO_W / 2, p.y + crown.up / 2, PAL.emberLight, 8, 50, 30);
    fx.haptic(12);
  }
  if (at(WAKE.scare)) {
    scareBugs(a.bugs);
    audio.flutter();
    audio.skitter();
  }
  // los ve irse, primero para un lado y después para el otro
  if (at(WAKE.scare + 0.35)) mood.eye = "back";
  if (at(WAKE.watch)) {
    mood.eye = "front";
    say("ask");
    audio.chirp("curious");
  }
}

export function awakeningLights(a: Awakening, p: Player): Light[] {
  const hero: Light = { x: p.x + HERO_W / 2, y: p.y + HERO_H * 0.55, r: 16 + a.glow * 52, a: 0.4 + a.glow * 0.6, tint: "ember" };
  return [hero, podLight(a.pod), ...(a.spill ? spillLights(a.spill) : []), ...bugLights(a.bugs, a.down)];
}

export const drawAwakeningBack = (v: View, a: Awakening) => drawPodBack(v, a.pod);

export function drawAwakeningFront(v: View, a: Awakening) {
  drawPodFront(v, a.pod);
  if (a.spill) drawSpill(v, a.spill);
  drawBugs(v, a.bugs, a.down);
}
