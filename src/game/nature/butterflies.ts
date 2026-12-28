import { dot, type Frame } from "@/game/decor/kit";
import type { Life } from "@/game/life";
import { TILE, type LevelDef, type ThemeId } from "@/game/levelTypes";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { flownTo, type Flier } from "@/game/nature/pull";
import { NEON, PAL } from "@/game/palette";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/**
 * Mariposas. Cada una vive en una flor: sale cuando la flor despierta, pasea alrededor y vuelve a
 * posarse. Si b10s se queda quieto cerca, viene a visitarlo (hero/guests.ts).
 */

export type Butterfly = Flier & {
  /** Flor donde vive; null si se puso a mano o es de la ciudad. */
  flower: Life | null;
  hx: number;
  hy: number;
  /** Cuánto se aleja de su flor en este momento, 0 a 1. */
  roam: number;
  /** Segundos hasta que cambia entre pasear y posarse. */
  turn: number;
  flying: boolean;
  wing: string;
  edge: string;
  seed: number;
};

const LOOKS: Record<ThemeId, [string, string][]> = {
  ruins: [[PAL.gold, PAL.goldDark], [PAL.bone, PAL.ash], [PAL.rose, PAL.roseDark]],
  avenue: [[PAL.gold, PAL.goldDark], [PAL.bone, PAL.ash], [PAL.petalLight, PAL.petal]],
  subway: [[PAL.glaze, PAL.glazeDark], [PAL.bone, PAL.ash]],
  sewer: [[PAL.lime, PAL.limeDark], [PAL.bone, PAL.ash]],
  office: [[PAL.gold, PAL.goldDark], [PAL.paper, PAL.wood]],
  roof: [[PAL.bone, PAL.ash], [PAL.sparkLight, PAL.spark]],
  forest: [[PAL.mossGlow, PAL.mossGlowDark], [PAL.violet, PAL.violetDark], [PAL.sparkLight, PAL.spark]],
  city: [[NEON.rose[2], NEON.rose[1]], [NEON.spark[2], NEON.spark[1]]],
};
const APART = 16 * TILE;
const CHANCE = 0.6;

export function createButterflies(def: LevelDef, life: Life[]): Butterfly[] {
  const looks = LOOKS[themeOf(def).id];
  const out: Butterfly[] = [];
  const add = (hx: number, hy: number, flower: Life | null) => {
    const seed = hash(hx, hy) * 20;
    const [wing, edge] = looks[Math.floor(seed) % looks.length];
    out.push({ flower, hx, hy, x: hx, y: hy, roam: 0, turn: 1 + (seed % 3), flying: false, wing, edge, seed, pull: null });
  };
  for (const p of def.props ?? []) if (p.kind === "butterfly") add(p.x * TILE + 4, p.y * TILE + 4, null);
  if (def.bare) return out;
  const free = (x: number, y: number) => out.every((b) => Math.abs(b.hx - x) > APART || Math.abs(b.hy - y) > APART);
  for (const l of life) if (["flower", "bell", "lure"].includes(l.kind) && hash(l.x, l.y + 5) < CHANCE && free(l.x + 2, l.y)) add(l.x + 2, l.y - 7, l);
  // en la ciudad no hay flores: son de luz y rondan las baterías
  if (themeOf(def).id === "city") for (const c of def.checkpoints) if (free(c.x * TILE, c.y * TILE)) add(c.x * TILE + 18, c.y * TILE - 22, null);
  return out;
}

export const isOut = (b: Butterfly) => !b.flower || b.flower.grow >= 1;

export function stepButterflies(list: Butterfly[], hero: { x: number; y: number }, speed: number, t: number, dt: number) {
  for (const b of list) {
    if (!isOut(b) || Math.abs(b.hx - hero.x) > NEAR_X || Math.abs(b.hy - hero.y) > NEAR_Y) continue;
    b.turn -= dt;
    // pasar corriendo la levanta de la flor
    if (!b.flying && speed > 40 && Math.hypot(b.x - hero.x, b.y - hero.y) < 24) b.turn = 0;
    if (b.turn <= 0) {
      b.flying = !b.flying;
      b.turn = b.flying ? 4 + Math.random() * 5 : 3 + Math.random() * 4;
    }
    b.roam += ((b.flying ? 1 : 0) - b.roam) * Math.min(1, dt * 1.6);
    const home = { x: b.hx + Math.sin(t * 0.9 + b.seed) * 22 * b.roam, y: b.hy - (10 + Math.sin(t * 1.7 + b.seed * 2) * 8) * b.roam };
    Object.assign(b, home);
  }
}

/** Mariposas que están yendo con el robot o ya se posaron en él: van delante. */
const visiting = (b: Butterfly) => (b.pull?.k ?? 0) > 0.3;

export function drawButterflies(f: Frame, list: Butterfly[], front: boolean) {
  for (const b of list) {
    if (!isOut(b) || visiting(b) !== front) continue;
    const at = flownTo(b, b.pull, f.t, b.seed);
    const x = Math.round(at.x - f.camX);
    const y = Math.round(at.y - f.camY);
    if (x < -6 || y < -6 || x > f.w + 6 || y > f.h + 6) continue;
    const landed = b.pull ? b.pull.k >= 1 : b.roam < 0.12;
    // posada abre y cierra despacio; volando, aletea
    const beat = landed ? Math.sin(f.t * 2.2 + b.seed) * 0.5 + 0.5 : Math.sin(f.t * 26 + b.seed) * 0.5 + 0.5;
    const wide = beat > 0.66 ? 2 : beat > 0.25 ? 1 : 0;
    dot(f.g, x, y - 1, PAL.void, 1, 3);
    for (const s of [-1, 1]) {
      if (wide === 0) dot(f.g, x, y - 3, b.wing, 1, 2);
      for (let i = 1; i <= wide; i++) {
        dot(f.g, x + s * i, y - 2 - (i === 2 ? 0 : 0), b.wing, 1, 2);
        dot(f.g, x + s * i, i === wide ? y - 2 : y, i === wide ? b.edge : b.wing);
      }
    }
  }
}
