import { drawFlyer, type FlyerLook } from "@/game/cast/flyerArt";
import { jolt } from "@/game/crash/sky";
import { chunks, drawBoom, drawTrail } from "@/game/crash/wreck";
import { baked, closeUp, ease, fade, frameAt, loose, mix, quarter, span, spin, type G } from "@/game/cutKit";
import { FOREST } from "@/game/decor/forest";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import type { Sprite, SpriteBank } from "@/game/sprites";
import { BACKDROPS } from "@/game/themes/backdrops";

/** El bosque: b10s clavado de cabeza, los restos que siguen cayendo y cómo sale. */

/** En segundos desde el golpe. */
export const BURIED = { tugs: [3.7, 4.3, 4.9], pops: 5.4, sits: 6.05, stands: 8.3, ends: 10 };
const { tugs, pops, sits, stands } = BURIED;

/** Lo que cae cerca y queda humeando: qué parte, dónde (del ancho) y cuándo. */
const RAIN: [n: number, x: number, at: number][] = [[1, 0.9, 0.35], [2, 0.12, 0.9], [6, 0.26, 1.5], [0, 0.74, 2.4], [7, 0.58, 3.1], [5, 0.06, 4.1]];
const DROPS = 0.4;

/** En vertical el piso va más arriba, para no dejar la acción contra el borde. */
const groundOf = (w: number, h: number) => (h > w ? Math.round(h * 0.66) : h - 30);

/** Planos: desde cuándo, cuánto se acerca y a qué punto, medido desde donde cayó. */
const SHOTS: [from: number, zoom: number, x: number, up: number][] = [[0, 2, 0, 34], [1.5, 2, -10, 40], [3, 3, 0, 18], [pops, 2, 10, 32], [sits + 0.35, 3, 14, 12], [stands, 1, 0, 0]];

export function drawLanding(g: G, w: number, h: number, t: number, sprites: SpriteBank, freed: boolean) {
  const [, zoom, x, up] = SHOTS.filter(([from]) => t >= from).pop()!;
  closeUp(g, w, h, zoom, Math.round(w * 0.42) + x, groundOf(w, h) - up, (k) => drawScene(k, w, h, t, sprites, freed));
}

function drawScene(g: G, w: number, h: number, t: number, sprites: SpriteBank, freed: boolean) {
  const shake = jolt(t, 0, 5, 0.5) + RAIN.reduce((n, [, , at]) => n + jolt(t, at, 2, 0.3), 0);
  g.save();
  g.translate(shake, Math.abs(shake) > 1 ? 1 : 0);
  const ground = groundOf(w, h);
  const x = Math.round(w * 0.42);
  drawWoods(g, w, h, t, ground);
  drawRain(g, w, t, ground);
  const glow = 50 + Math.sin(t * 3) * 2 + ease(span(t, sits + 0.6, stands + 1)) * w;
  drawDark(g, w, h, t, x, ground, glow);
  drawMound(g, x, ground, t);
  drawHero(g, x, ground, t, sprites, freed);
  if (freed) drawMate(g, x, ground, t);
  for (const [, at, when] of RAIN) drawBoom(g, at * w, ground - 6, t - when, 0.9);
  g.restore();
  fade(g, w, h, 1 - t * 5, PAL.bone);
}

function drawWoods(g: G, w: number, h: number, t: number, ground: number) {
  g.drawImage(baked("bosque", w, h, (c) => {
    BACKDROPS.woods.paint(c, w, ground + 30, 777, "far");
    dot(c, 0, ground, PAL.barkDark, w, h);
    for (let i = 0; i < w; i++) {
      const tuft = Math.floor(rand(i) * 4);
      dot(c, i, ground - tuft, PAL.mossGlowDark, 1, tuft + 2);
    }
  }), 0, 0);
  const f = frameAt(g, w, h, t);
  FOREST.glowtree(f, loose({ kind: "glowtree", h: 13, tint: "spark" }), Math.round(w * 0.17), ground);
  FOREST.glowtree(f, loose({ kind: "glowtree", h: 10, tint: "life", flip: true, seed: 7 }), Math.round(w * 0.86), ground);
  FOREST.glowtree(f, loose({ kind: "glowtree", h: 16, tint: "life", seed: 5 }), Math.round(w * 0.64), ground);
}

function drawRain(g: G, w: number, t: number, ground: number) {
  RAIN.forEach(([n, at, when], i) => {
    const { img } = chunks()[n];
    const x = at * w;
    const rest = ground - Math.round(img.height * 0.32);
    if (t < when - DROPS) return;
    if (t < when) {
      const y = mix(-40, rest, (t - when + DROPS) / DROPS);
      drawTrail(g, x, y, t, i, 4);
      spin(g, img, x, y, quarter(t * 9));
      return;
    }
    spin(g, img, x, rest, quarter(i));
    // enfriándose
    for (let k = 0; k < 7; k++) {
      const a = (t * 0.5 + k / 7) % 1;
      dot(g, x - 4 + rand(k + i) * 9 + Math.sin(t + k) * 2, rest - 5 - a * 30, a < 0.15 ? PAL.ember : a < 0.55 ? PAL.stone : PAL.stoneDark, 1 + a * 3, 1 + a * 3);
    }
  });
  // cenizas prendidas que bajan
  for (let i = 0; i < 26; i++) {
    const a = (t * (0.12 + rand(i) * 0.1) + rand(i + 3)) % 1;
    dot(g, rand(i + 8) * w + Math.sin(t + i) * 6, a * ground, i % 3 ? PAL.emberDark : PAL.ember);
  }
}

/** Alrededor de b10s hay luz; el resto del bosque se enciende cuando se levanta. */
function drawDark(g: G, w: number, h: number, t: number, x: number, ground: number, reach: number) {
  g.globalAlpha = 0.8;
  for (let y = 0; y < h; y += 2) {
    const dy = y - ground + 6;
    const half = reach * reach > dy * dy ? Math.sqrt(reach * reach - dy * dy) : 0;
    const jag = Math.round(Math.sin(y * 0.2 + t * 2) * 4);
    dot(g, -6, y, PAL.barkVoid, Math.max(0, x - half + jag + 6), 2);
    dot(g, x + half + jag, y, PAL.barkVoid, w, 2);
  }
  g.globalAlpha = 1;
}

/** La tierra que levantó. Cuando sale, queda el agujero. */
function drawMound(g: G, x: number, ground: number, t: number) {
  for (let i = -9; i <= 9; i++) {
    const up = Math.max(0, Math.round(4 - Math.abs(Math.abs(i) - 5) * 1.1));
    dot(g, x + i, ground - up, PAL.barkLight, 1, 1);
    dot(g, x + i, ground - up + 1, PAL.bark, 1, up + 1);
  }
  if (t > pops) dot(g, x - 3, ground - 1, PAL.barkVoid, 7, 3);
  const spray = (from: number, n: number, power: number) => {
    const k = t - from;
    if (k < 0 || k > 0.7) return;
    for (let i = 0; i < n; i++) {
      const vx = (rand(i + from) - 0.5) * 2 * power;
      const y = ground - (30 + rand(i + 40) * power) * k + 120 * k * k;
      if (y < ground + 1) dot(g, x + vx * k * 1.4, y, i % 3 ? PAL.barkLight : PAL.mossGlowDark, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
    }
  };
  spray(0, 34, 70);
  tugs.forEach((at) => spray(at, 9, 22));
  spray(pops, 26, 55);
}

/** Cuánto lo levanta cada tirón, en píxeles. */
function lifted(t: number): number {
  return tugs.reduce((n, at, i) => (t < at ? n : n + (t < at + 0.3 ? Math.sin(((t - at) / 0.3) * Math.PI) * 2 : 0) + (t > at + 0.12 && i < 2 ? 1 : 0)), 0);
}

function drawHero(g: G, x: number, ground: number, t: number, sprites: SpriteBank, freed: boolean) {
  const { body } = sprites;
  const put = (s: Sprite, left: boolean, cx: number, feet: number) => g.drawImage(left ? s.left : s.right, Math.round(cx - s.w / 2), Math.round(feet - s.h + 1));
  if (t < pops) {
    // patalea, se cansa, patalea de nuevo
    const kicks = (t > 0.5 && t < 1.7) || (t > 2.3 && t < 2.9) || (!freed && t > 3.3) || (freed && t > tugs[0]);
    const s = body.pose("closed", kicks ? (["runA", "runB", "runC", "runB"] as const)[Math.floor(t * 13) % 4] : Math.floor(t * 1.2) % 2 ? "stand" : "tap");
    const out = 6 + Math.round(lifted(t));
    g.save();
    g.beginPath();
    g.rect(x - 20, ground - 30, 40, 30);
    g.clip();
    g.translate(x, ground - out);
    g.scale(1, -1);
    g.drawImage(s.right, -Math.floor(s.w / 2), -s.h);
    g.restore();
    return;
  }
  const seat = x + 25;
  if (t < sits) {
    // sale volando y da la vuelta en el aire
    const k = (t - pops) / (sits - pops);
    const s = body.pose("closed", "jump");
    return spin(g, k > 0.55 ? s.right : s.left, mix(x, seat, k), ground - 7 - Math.sin(k * Math.PI) * 34, quarter(2 + k * 2.2));
  }
  const k = t - sits;
  const shakes = k > 0.5 && k < 1.1;
  const dizzy = k < 0.5;
  // con D33 lo mira a él; solo, mira el humo que quedó arriba
  const eye = dizzy ? "closed" : shakes ? (Math.floor(k * 16) % 2 ? "front" : "back") : freed ? (k < 1.9 ? "back" : "happy") : k < 2 ? "up" : "backUp";
  const up = t > stands;
  put(body.pose(up ? (freed ? "happy" : "front") : eye, up ? "stand" : "sit"), !freed && !up && k > 1.2, seat, ground);
  if (dizzy) for (let i = 0; i < 3; i++) dot(g, seat + Math.cos(t * 8 + i * 2.1) * 8, ground - 15 + Math.sin(t * 8 + i * 2.1) * 2, PAL.gold, 2, 1);
  if (shakes) for (let i = 0; i < 8; i++) {
    const a = (k - 0.5) * 1.6;
    dot(g, seat + (rand(i) - 0.5) * 34 * (0.4 + a), ground - 11 - rand(i + 5) * 8 * a + a * a * 16, PAL.barkLight, i % 3 ? 1 : 2, 1);
  } else if (k < 0.5) dot(g, seat - 3, ground - 13, PAL.barkLight, 5, 2);
}

/** D33 baja, no entiende, entiende, y tira de una pata con la cola. */
function drawMate(g: G, x: number, ground: number, t: number) {
  if (t < 1.6) return;
  const come = ease(span(t, 1.6, 2.9));
  const off = t - pops;
  let px = mix(x - 70, x - 14, come);
  let py = mix(-20, ground - 20, come) + Math.sin(t * 3) * 1.5;
  let eye: FlyerLook["eye"] = t < 3.2 ? "wide" : "open";
  // da una vuelta para mirarlo de los dos lados
  px += ease(span(t, 3, 3.5)) * 14;
  py -= ease(span(t, 3, 3.5)) * 8;
  if (t > tugs[0] - 0.1 && off < 0) {
    const pull = tugs.reduce((n, at) => (t >= at && t < at + 0.35 ? Math.sin(((t - at) / 0.35) * Math.PI) : n), 0);
    py = ground - 25 - pull * 6;
    px = x + Math.sin(t * 40) * pull;
    eye = pull > 0.2 ? "closed" : "open";
    // la cola, enganchada de una pata
    const foot = ground - 5 - lifted(t);
    for (let y = Math.round(py) + 5; y < foot; y++) dot(g, x + (y % 3 === 0 ? 1 : 0), y, y % 3 ? PAL.metal : PAL.metalLight);
  } else if (off >= 0) {
    // el envión lo manda para arriba y vuelve
    const back = ease(span(off, 0.35, 1.5));
    px = mix(x - 20 * Math.min(1, off * 3), x + 5, back);
    py = mix(ground - 25 - Math.min(1, off * 3) * 34, ground - 17, back) + Math.sin(t * 3) * 1.5;
    eye = off < 0.6 ? "wide" : "happy";
  }
  const spinning = off > 0 && off < 0.6;
  drawFlyer(g, { x: px, y: py, lookX: spinning ? Math.sin(off * 30) : off > 0 ? 0.9 : 0, lookY: 0.8, eye, light: 1, drag: spinning ? Math.sin(off * 24) * 1.4 : 0, rotors: true }, t);
}
