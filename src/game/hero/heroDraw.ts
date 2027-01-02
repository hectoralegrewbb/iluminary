import { dot } from "@/game/decor/kit";
import type { HeroSpot } from "@/game/hero/auraDraw";
import { armAngle, armsOpen, rolled, sway, teeterPose, topSway, type Teeter } from "@/game/hero/balance";
import { EMOTE_TIME, type Emote, type Mood } from "@/game/hero/mood";
import type { Eye, HeroArt, Lean, Stance } from "@/game/hero/suit";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { View } from "@/game/render";
import type { Sprite } from "@/game/sprites";

/** Dibujo de b10s: la pose que toca, el brazo y lo que le pasa por la cabeza. */

export type Ghost = { x: number; y: number; life: number; facing: 1 | -1 };

export type HeroLook = { sx: number; sy: number; blink: boolean; dashing: boolean; flicker: boolean; /** Mira arriba (-1), adelante o abajo (1). */ gaze: number };

const GLYPHS: Record<Emote, { rows: string[]; color: string }> = {
  ask: { rows: [".##.", "#..#", "..#.", "....", "..#."], color: PAL.sparkLight },
  wow: { rows: ["#", "#", "#", ".", "#"], color: PAL.emberHot },
  heart: { rows: ["#.#", "###", "###", ".#."], color: PAL.rose },
  note: { rows: [".##", ".#.", ".#.", "##.", "##."], color: PAL.gold },
  zzz: { rows: ["###", ".#.", "#..", "###"], color: PAL.hullEdge },
  sad: { rows: ["#.#.#"], color: PAL.ash },
};

/** La rueda muestra otros rayos según cuánto rodó. */
function teeterSprite(body: HeroArt, b: Teeter | null, eye: Eye, stance: Stance, lean: Lean): Sprite {
  const spins = body.suit.rolls && b && Math.round(rolled(b)) % 2;
  return body.pose(eye, spins ? "tap" : stance, lean);
}

function spriteFor(v: View, p: Player, look: HeroLook, mood: Mood): Sprite {
  const { hero, body } = v.sprites;
  if (look.dashing) return hero.jump;
  if (!p.grounded) return p.vy < -20 ? hero.jump : hero.fall;
  const eye = look.blink ? "closed" : mood.eye;
  if (Math.abs(p.vx) > 12) {
    const f = Math.floor(p.anim) % 4;
    return body.pose(eye, f === 0 ? "runA" : f === 2 ? "runC" : "runB");
  }
  if (look.gaze) return look.gaze < 0 ? hero.up : hero.down;
  return teeterSprite(body, mood.teeter, eye, mood.stance, mood.lean);
}

export function drawGhosts(v: View, ghosts: Ghost[]) {
  const { g, sprites } = v;
  for (const gh of ghosts) {
    const s = sprites.hero.jump;
    g.globalAlpha = Math.max(0, gh.life / 0.22) * 0.55;
    g.drawImage(gh.facing === 1 ? s.right : s.left, Math.round(gh.x - 1 - v.camX), Math.round(gh.y + HERO_H - s.h - v.camY));
  }
  g.globalAlpha = 1;
}

/** Largo del brazo que ofrece o saluda, sin contar la mano. mood.ts sabe dónde queda (ARM). */
const GIVES = 5;

/** Del hombro a la mano. `cx` es el centro del cuerpo. */
function drawArm(v: View, cx: number, feetY: number, mood: Mood) {
  const reach = Math.round(mood.arm * GIVES);
  if (reach < 1) return;
  // ofrece la mano en diagonal; para saludar la levanta y la mueve
  stretchArm(v, cx, feetY, mood.armSide, reach, mood.waving ? 1.25 + Math.sin(v.t * 11) * 0.4 : 0.8);
}

/** Con qué se dibuja a b10s suelto: el lienzo y su apariencia. */
type Easel = { g: CanvasRenderingContext2D; sprites: { body: HeroArt } };

/** Un brazo de `reach` píxeles hacia `side`. `angle`: 0 al costado, 1.57 para arriba. Devuelve dónde quedó la mano. */
export function stretchArm(v: Easel, cx: number, feetY: number, side: number, reach: number, angle: number) {
  const [arm, hand] = v.sprites.body.suit.arm;
  const at = (i: number) => ({ x: cx + side * (4 + Math.cos(angle) * i), y: feetY - 5 - Math.sin(angle) * i });
  for (let i = 0; i <= reach; i++) dot(v.g, at(i).x, at(i).y + 1, PAL.void);
  for (let i = 0; i < reach; i++) dot(v.g, at(i).x, at(i).y, arm);
  const tip = at(reach);
  dot(v.g, tip.x - (side < 0 ? 1 : 0), tip.y, hand, 2, 1);
  return tip;
}

export function drawEmote(v: View, x: number, y: number, { kind, age }: NonNullable<Mood["emote"]>) {
  // al final titila en vez de cortarse
  if (age > EMOTE_TIME - 0.25 && Math.floor(age * 24) % 2) return;
  const { rows, color } = GLYPHS[kind];
  const floats = kind === "zzz" || kind === "note";
  const left = Math.round(x + (floats ? 3 + Math.sin(age * 5) * 2 : -rows[0].length / 2));
  const top = Math.round(y - rows.length - 2 - (floats ? age * 7 : Math.min(1, age * 8) * 2));
  rows.forEach((r, j) => [...r].forEach((c, i) => c === "#" && dot(v.g, left + i + 1, top + j + 1, PAL.void)));
  rows.forEach((r, j) => [...r].forEach((c, i) => c === "#" && dot(v.g, left + i, top + j, color)));
}

/** Filas del dibujo que son patas. */
const LEG_ROWS = 4;

/** Largo del brazo haciendo equilibrio, sin contar la mano. */
const OPEN_ARM = 3;

/** Los dos brazos abiertos, uno por lado. `shift` acompaña la inclinación del cuerpo. */
function drawTeeterArms(v: Easel, cx: number, feetY: number, b: Teeter, shift: number) {
  const open = armsOpen(b);
  if (open < 0.15) return;
  for (const side of [-1, 1]) stretchArm(v, cx + shift, feetY, side, Math.round(open * OPEN_ARM), armAngle(b, side));
}

/** b10s en equilibrio, por partes: las patas quedan donde están, el tronco se inclina y lo de la cabeza llega tarde. */
function drawTeeter(v: Easel, img: HTMLCanvasElement, s: Sprite, b: Teeter, at: { left: number; top: number; w: number; h: number }, facing: 1 | -1): number {
  const { suit } = v.sprites.body;
  const way = b.side || facing;
  const shift = Math.round(sway(b) * way * 1.3);
  const crown = suit.top ?? 0;
  const part = (from: number, rows: number, dx: number) => {
    const y0 = Math.round((from * at.h) / s.h);
    const y1 = Math.round(((from + rows) * at.h) / s.h);
    v.g.drawImage(img, 0, from, s.w, rows, at.left + dx, at.top + y0, at.w, y1 - y0);
  };
  part(s.h - LEG_ROWS, LEG_ROWS, suit.rolls ? Math.round(rolled(b)) * way : 0);
  if (crown) part(0, crown, shift + Math.max(-1, Math.min(1, Math.round(topSway(b) * way * 1.6))));
  part(crown, s.h - LEG_ROWS - crown, shift);
  return shift;
}

/** b10s en un borde imaginario, para mostrarlo en el vestuario. `x` es el centro. */
export function drawTeetering(g: CanvasRenderingContext2D, body: HeroArt, t: number, x: number, feetY: number) {
  const b: Teeter = { side: 1, twig: false, t, out: 0 };
  const { eye, stance, lean } = teeterPose(b, 1);
  const s = teeterSprite(body, b, eye, stance, lean);
  const easel = { g, sprites: { body } };
  const shift = drawTeeter(easel, s.right, s, b, { left: x - Math.round(s.w / 2), top: feetY - s.h, w: s.w, h: s.h }, 1);
  drawTeeterArms(easel, x - 1, feetY, b, shift);
}

/** `sink` lo baja lo que cede la viga que pisa. Devuelve dónde quedó, para su brillo propio. */
export function drawHero(v: View, p: Player, look: HeroLook, mood: Mood, sink = 0): HeroSpot | null {
  if (look.flicker && Math.floor(v.t * 20) % 2 === 0) return null;
  const { g } = v;
  const s = spriteFor(v, p, look, mood);
  const w = Math.max(6, Math.round(s.w * look.sx * (1 - mood.stretch * 0.6)));
  const h = Math.max(8, Math.round(s.h * look.sy * (1 + mood.stretch)));
  const shiver = mood.cold ? Math.floor(v.t * 22) % 2 : 0;
  const feetX = Math.round(p.x + HERO_W / 2 - v.camX) + shiver;
  const feetY = Math.round(p.y + HERO_H - v.camY) + sink;
  const img = p.facing === 1 ? s.right : s.left;
  const left = feetX - Math.round(w / 2);
  const cx = p.facing === 1 ? feetX - 1 : feetX;
  const b = p.grounded ? mood.teeter : null;
  let shift = 0;
  if (b) {
    shift = drawTeeter(v, img, s, b, { left, top: feetY - h, w, h }, p.facing);
    drawTeeterArms(v, cx, feetY, b, shift);
    if (b.out) drawArm(v, cx, feetY, mood);
  } else {
    g.drawImage(img, left, feetY - h, w, h);
    if (p.grounded) drawArm(v, cx, feetY, mood);
  }
  if (mood.emote) drawEmote(v, feetX, feetY - v.sprites.body.crown.up, mood.emote);
  if (p.sliding) {
    const wx = p.wallL ? feetX - 5 : feetX + 4;
    dot(g, wx, feetY - 9 + (Math.floor(v.t * 20) % 3), PAL.emberLight);
  }
  const still = !look.dashing && p.grounded && Math.abs(p.vx) <= 12 && !look.gaze;
  const drop = s === v.sprites.hero.down ? 1 : still ? ({ sit: 2, sunk: 1 } as Partial<Record<string, number>>)[mood.stance] ?? 0 : 0;
  return { left, top: feetY - h, w, h, sw: s.w, sh: s.h, facing: p.facing, drop, shift };
}
