import type { Frame } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { T_ONEWAY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";
import type { Theme } from "@/game/themes";

/**
 * Vigas, pasarelas y ramas finas. Las ramas del bosque ceden cuando el robot cae encima y rebotan
 * cuando salta; las de acero no se mueven, solo sueltan óxido o chispas. Es dibujo: el choque sigue
 * recto, así que no cambia ningún salto.
 */

export type Beam = {
  x: number;
  y: number;
  w: number;
  art: HTMLCanvasElement;
  /** Píxeles que bajó. */
  dip: number;
  vel: number;
  /** Dónde pisa el robot, desde la izquierda. */
  at: number;
};

const PAD = 6;
const ART_H = 22;
const HOLD = 230;
const DAMP = 8;
/** Cuánto cede con el robot parado. */
const LOAD = 1;
const STRIP = 4;

export function createBeams(grid: Grid, theme: Theme): Beam[] {
  const out: Beam[] = [];
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (cellAt(grid, x, y) !== T_ONEWAY) continue;
      const x0 = x;
      while (x + 1 < grid.w && cellAt(grid, x + 1, y) === T_ONEWAY) x++;
      const art = keptCanvas();
      art.width = (x - x0 + 1) * TILE;
      art.height = ART_H;
      const g = art.getContext("2d")!;
      g.translate(-x0 * TILE, PAD - y * TILE);
      for (let k = x0; k <= x; k++) theme.drawGirder(g, k, y, grid);
      out.push({ x: x0 * TILE, y: y * TILE, w: art.width, art, dip: 0, vel: 0, at: art.width / 2 });
    }
  }
  return out;
}

/** Baja más donde se pisa y casi nada en las puntas. */
function shape(b: Beam, at: number) {
  const u = Math.abs(at - b.at) / Math.max(b.at, b.w - b.at, 1);
  return 1 - 0.8 * Math.min(1, u) ** 2;
}

/** Devuelve cuánto baja el dibujo del robot por estar parado en una. */
export function stepBeams(list: Beam[], p: Player, events: PhysEvent[], bends: boolean, dt: number, ev: NatureEvent[]): number {
  const x = p.x + HERO_W / 2;
  const feet = p.y + HERO_H;
  const impact = events.reduce((n, e) => (e.type === "land" ? e.impact : n), 0);
  let sink = 0;
  for (const b of list) {
    if (Math.abs(b.x + b.w / 2 - x) > NEAR_X + b.w || Math.abs(b.y - feet) > NEAR_Y) continue;
    const on = p.grounded && !p.rideId && Math.abs(feet - b.y) < 1.5 && p.x + HERO_W > b.x && p.x < b.x + b.w;
    if (on) {
      b.at = Math.max(0, Math.min(b.w, x - b.x));
      if (impact > 40) {
        if (bends) b.vel += Math.min(75, impact * 0.24);
        ev.push({ type: "beam", x, y: b.y, power: Math.min(1, impact / 280) });
      }
    }
    if (!bends) continue;
    if (!on && Math.abs(b.dip) < 0.05 && Math.abs(b.vel) < 0.5) {
      b.dip = b.vel = 0;
      continue;
    }
    b.vel += ((on ? LOAD : 0) * HOLD - b.dip * HOLD - b.vel * DAMP) * dt;
    b.dip = Math.max(-3, Math.min(6, b.dip + b.vel * dt));
    if (on) sink = Math.round(b.dip * shape(b, b.at));
  }
  return sink;
}

export function drawBeams(f: Frame, list: Beam[]) {
  for (const b of list) {
    const x = b.x - f.camX;
    const y = b.y - f.camY - PAD;
    if (x > f.w || x + b.w < 0 || y > f.h || y + ART_H < 0) continue;
    if (Math.abs(b.dip) < 0.5) {
      f.g.drawImage(b.art, x, y);
      continue;
    }
    for (let i = 0; i < b.w; i += STRIP) f.g.drawImage(b.art, i, 0, STRIP, ART_H, x + i, y + Math.round(b.dip * shape(b, i + STRIP / 2)), STRIP, ART_H);
  }
}
