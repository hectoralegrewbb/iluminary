import { cageLight, drawCage } from "@/game/cast/cage";
import { mouthOf, type Cast, type Spot } from "@/game/cast/cast";
import { drawFlyer } from "@/game/cast/flyerArt";
import { drawFolk, folkLight } from "@/game/cast/folkArt";
import { drawTalk } from "@/game/cast/talk";
import { dot, type Frame } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** Dibujo de los personajes: detrás de b10s los que están parados, delante D33, y arriba de todo lo que dicen. */

const inView = (f: Pick<Frame, "camX" | "camY" | "w" | "h">, x: number, y: number) => x > f.camX - 40 && x < f.camX + f.w + 40 && y > f.camY - 20 && y < f.camY + f.h + 60;

function drawNote(f: Frame, s: Spot, x: number, y: number) {
  const { g, t } = f;
  dot(g, x - 1, y - 6, PAL.void, 3, 6);
  dot(g, x, y - 6, PAL.metal, 1, 6);
  dot(g, x - 6, y - 15, PAL.void, 13, 10);
  dot(g, x - 5, y - 14, "#d8cba8", 11, 8);
  dot(g, x - 5, y - 14, PAL.bone, 11, 1);
  for (let i = 0; i < 3; i++) dot(g, x - 3, y - 12 + i * 2, PAL.brickLight, [7, 5, 6][i], 1);
  // sin leer, una lucecita lo delata
  if (!s.done) dot(g, x + 4, y - 16, Math.sin(t * 3.4) > 0 ? PAL.gold : PAL.goldDark, 2, 2);
}

/** Detrás de b10s. */
export function drawCast(f: Frame, c: Cast) {
  for (const s of c.spots) {
    if (!inView(f, s.x, s.y)) continue;
    const x = Math.round(s.x - f.camX);
    const y = Math.round(s.y - f.camY);
    if (s.kind === "note") drawNote(f, s, x, y);
    else if (s.kind === "folk") {
      const talking = c.speaker === s;
      const dx = f.hero.x - s.x;
      const base = s.def.flip ? -1 : 1;
      drawFolk(f.g, s.def.variant ?? 0, x, y, f.t + (s.x % 7), talking && Math.abs(dx) > 6 && s.def.variant !== 8 ? (dx > 0 ? 1 : -1) : base, Math.max(-1, Math.min(1, dx / 50)), talking);
    }
  }
  if (c.cage && inView(f, c.cage.x, c.cage.y)) drawCage(f.g, c.cage, Math.round(c.cage.x - f.camX), Math.round(c.cage.y - f.camY), f.t, f.hero);
}

/** Lo que muestra el editor: D33 quieto en cada lugar donde va a aparecer. */
export function drawCastSpots(f: Pick<Frame, "g" | "camX" | "camY" | "w" | "h" | "t">, c: Cast) {
  for (const s of c.spots) if (s.kind === "d33" && inView(f, s.x, s.y)) drawFlyer(f.g, { x: s.x - f.camX, y: s.y - f.camY, lookX: 0.5, lookY: 0, eye: "open", light: 1, drag: 0, rotors: true }, f.t);
}

/** Delante de b10s. */
export function drawCastFront(f: Frame, c: Cast) {
  if (c.flyer) drawFlyer(f.g, { ...c.flyer.look, x: c.flyer.x - f.camX, y: c.flyer.y - f.camY }, f.t);
}

/** Por encima de la oscuridad: el globo se lee siempre. */
export function drawCastTalk(f: Frame, c: Cast) {
  const mouth = c.talk && mouthOf(c);
  if (c.talk && mouth) drawTalk(f.g, c.talk, mouth.x - f.camX, mouth.y - f.camY, f.w, f.h, c.crowded);
}

export function castLights(c: Cast): Light[] {
  const out: Light[] = [];
  for (const s of c.spots) {
    if (s.kind === "folk") {
      const l = folkLight(s.def.variant ?? 0);
      out.push({ x: s.x, y: s.y + l.dy, r: l.r, a: 0.5, tint: l.tint });
    } else if (s.kind === "note") out.push({ x: s.x, y: s.y - 10, r: s.done ? 11 : 17, a: 0.4, tint: "gold" });
  }
  if (c.cage) out.push(...cageLight(c.cage));
  if (c.flyer) out.push({ x: c.flyer.x, y: c.flyer.y + 2, r: 30, a: 0.55, tint: "spark" });
  return out;
}
