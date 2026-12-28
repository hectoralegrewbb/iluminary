import { dot, type Frame } from "@/game/decor/kit";
import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import type { Shine } from "@/game/nature/pods";
import { PAL } from "@/game/palette";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/**
 * Murciélagos del subterráneo. Duermen colgados, de a dos o tres. La luz los despierta: salen en
 * círculos alrededor de su lugar y vuelven cuando se hace oscuro otra vez.
 */

export type Bat = { hx: number; hy: number; x: number; y: number; state: "hang" | "fly" | "back"; t: number; seed: number };

const WAKES = 0.74;
const FLIES = 4.5;
const CHANCE = 0.05;
const APART = 22;

export function createBats(def: LevelDef, grid: Grid): Bat[] {
  const out: Bat[] = [];
  const add = (hx: number, hy: number) => out.push({ hx, hy, x: hx, y: hy, state: "hang", t: 0, seed: hash(hx, hy) * 20 });
  for (const p of def.props ?? []) if (p.kind === "bat") add(p.x * TILE + 4, p.y * TILE);
  if (def.bare || themeOf(def).id !== "subway") return out;
  let last = -APART;
  for (let x = 3; x < grid.w - 4; x++) for (let y = 2; y < grid.h - 6; y++) {
    if (x - last < APART) break;
    const roof = [-1, 0, 1].every((k) => cellAt(grid, x + k, y - 1) === T_SOLID && [0, 1, 2, 3].every((j) => cellAt(grid, x + k, y + j) === T_EMPTY));
    if (!roof || hash(x + def.id, y * 5) > CHANCE * 4) continue;
    for (let k = 0; k < 2 + Math.floor(hash(y, x) * 2); k++) add(x * TILE + k * 7, y * TILE);
    last = x;
  }
  return out;
}

export function stepBats(list: Bat[], hero: { x: number; y: number }, shine: Shine, dt: number) {
  for (const b of list) {
    if (b.state === "hang" && (Math.abs(b.hx - hero.x) > NEAR_X || Math.abs(b.hy - hero.y) > NEAR_Y)) continue;
    b.t += dt;
    if (b.state === "hang") {
      if (shine(b.hx, b.hy + 4) > WAKES) Object.assign(b, { state: "fly", t: 0 });
      continue;
    }
    if (b.state === "fly") {
      // un ocho despatarrado que arranca y termina cerca de su lugar
      const open = Math.min(1, b.t * 1.4);
      const a = b.t * (2.6 + (b.seed % 3) * 0.4) + b.seed;
      b.x += (b.hx + Math.sin(a) * (34 + (b.seed % 5) * 5) * open - b.x) * Math.min(1, dt * 7);
      b.y += (b.hy + 18 * open + Math.sin(a * 2 + 1) * 13 * open - b.y) * Math.min(1, dt * 7);
      if (b.t > FLIES + (b.seed % 2)) Object.assign(b, { state: "back", t: 0 });
      continue;
    }
    b.x += (b.hx - b.x) * Math.min(1, dt * 4);
    b.y += (b.hy - b.y) * Math.min(1, dt * 4);
    if (Math.hypot(b.x - b.hx, b.y - b.hy) < 1.2) Object.assign(b, { state: "hang", x: b.hx, y: b.hy, t: 0 });
  }
}

const FUR = "#4a3d52";
const WING = "#2d2536";

export function drawBats(f: Frame, list: Bat[]) {
  const { g, t } = f;
  for (const b of list) {
    const x = Math.round(b.x - f.camX);
    const y = Math.round(b.y - f.camY);
    if (x < -14 || y < -14 || x > f.w + 14 || y > f.h + 14) continue;
    if (b.state === "hang") {
      const breath = Math.sin(t * 1.3 + b.seed) > 0.6 ? 1 : 0;
      dot(g, x - 1, y, PAL.void, 2, 1);
      dot(g, x - 2, y + 1, WING, 5, 5 + breath);
      dot(g, x, y + 1, FUR, 1, 5);
      dot(g, x - 1, y + 6 + breath, FUR, 3, 2);
      // cada tanto espía con un ojo
      if ((t + b.seed) % 5 < 0.5) dot(g, x, y + 6 + breath, PAL.gold);
      continue;
    }
    const up = Math.sin(t * 24 + b.seed * 3) > 0;
    dot(g, x - 1, y, FUR, 3, 3);
    dot(g, x - 1, y - 1, FUR);
    dot(g, x + 1, y - 1, FUR);
    for (const s of [-1, 1]) for (let i = 1; i < 6; i++) dot(g, x + s * (i + 1), y + (up ? -Math.min(3, i) + (i > 3 ? i - 3 : 0) : Math.floor(i / 2)), WING, 1, i < 4 ? 3 : 2);
    dot(g, x, y + 1, PAL.gold);
  }
}
