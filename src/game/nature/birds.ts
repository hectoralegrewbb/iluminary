import type { Frame } from "@/game/decor/kit";
import { T_EMPTY, T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import type { Gust } from "@/game/nature/bend";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X } from "@/game/nature/gusts";
import { PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/** Pajaritos posados en grupo. Se espantan si el robot se acerca o cae cerca, y vuelven cuando se va. */

type State = "perched" | "flying" | "away" | "back";
export type Bird = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; dir: 1 | -1; state: State; /** Segundos en ese estado. */ t: number; /** Lo que tarda en reaccionar al susto, o -1 si está tranquilo. */ fright: number; flock: number; seed: number; glow: boolean };

const SCARE = 44;
const SAFE = 190;
const REST = 5;
/** Con el robot tranquilo este tiempo, no se asustan y vuelven aunque siga ahí. */
const TRUST = 2.2;

const ROWS = {
  sit: [".bb.", "bbbk", "bbb.", ".l.."],
  peck: ["....", "bbb.", "bbbb", ".l.k"],
  up: ["w..w.", ".ww..", ".bbbk", "....."],
  down: [".....", ".bbbk", ".ww..", "w..w."],
};
type Art = Record<keyof typeof ROWS, Sprite>;
let art: { plain: Art; glow: Art } | null = null;
const paint = (body: string, wing: string, beak: string): Art => Object.fromEntries(Object.entries(ROWS).map(([k, r]) => [k, bake(r, { b: body, w: wing, k: beak, l: PAL.ashDark })])) as Art;
const sprites = () => (art ??= { plain: paint(PAL.ash, PAL.bone, PAL.emberLight), glow: paint(PAL.spark, PAL.sparkLight, PAL.bone) });

export function createBirds(def: LevelDef, grid: Grid): Bird[] {
  const theme = themeOf(def);
  const out: Bird[] = [];
  const perch = (x: number, y: number) => [T_SOLID, T_ONEWAY].includes(cellAt(grid, x, y)) && cellAt(grid, x, y - 1) === T_EMPTY && cellAt(grid, x, y - 2) === T_EMPTY;
  let flock = 0;
  const land = (tx: number, ty: number, n: number) => {
    flock++;
    for (let i = 0; i < n; i++) {
      const x = tx * TILE + i * 7 + Math.floor(hash(tx + i, ty) * 4);
      if (![-2, 2].every((k) => perch(Math.floor((x + k) / TILE), ty))) continue;
      const seed = hash(tx * 5 + i, ty * 3) * 20;
      out.push({ hx: x, hy: ty * TILE, x, y: ty * TILE, vx: 0, vy: 0, dir: seed > 10 ? 1 : -1, state: "perched", t: 0, fright: -1, flock, seed, glow: theme.id === "forest" });
    }
  };
  for (const p of def.props ?? []) if (p.kind === "birds") land(p.x, p.y + 1, p.variant ?? 3);
  if (def.bare || theme.id === "city") return out;
  const seed = def.id * 71;
  const busy = [def.spawn, def.goal, ...def.checkpoints];
  let last = -99;
  for (let x = 6; x < grid.w - 6; x++) {
    if (x - last < 22) continue;
    for (let y = 3; y < grid.h - 1; y++) {
      if (!perch(x, y) || !perch(x + 1, y) || hash(x + seed, y * 5) > 0.05) continue;
      if (busy.some((b) => Math.abs(b.x - x) < 7 && Math.abs(b.y - y) < 6)) continue;
      land(x, y, 2 + Math.floor(hash(y, x) * 3));
      last = x;
      break;
    }
  }
  return out;
}

export function stepBirds(list: Bird[], gusts: Gust[], hero: { x: number; y: number; calm: number }, grid: Grid, dt: number, ev: NatureEvent[]) {
  const scared = new Set<number>();
  for (const b of list) {
    if (b.state !== "perched" || b.fright >= 0) continue;
    const d = Math.hypot(b.x - hero.x, b.y - 4 - hero.y);
    // el golpe de una caída fuerte se siente más lejos que los pasos
    if ((d < SCARE && hero.calm < 0.4) || gusts.some((g) => g.burst > 220 && Math.hypot(b.x - g.x, b.y - g.y) < 90)) scared.add(b.flock);
  }
  for (const b of list) {
    const far = Math.abs(b.hx - hero.x);
    if (far > NEAR_X && b.state === "perched") continue;
    b.t += dt;
    if (b.state === "perched") {
      if (b.fright < 0) {
        // no salen todos juntos: cada uno tarda un poco distinto
        if (scared.has(b.flock)) b.fright = (b.seed % 1) * 0.16;
        continue;
      }
      b.fright -= dt;
      if (b.fright > 0) continue;
      const away = b.x < hero.x ? -1 : 1;
      Object.assign(b, { state: "flying", t: 0, fright: -1, dir: away, vx: away * (55 + (b.seed % 5) * 9), vy: -(62 + (b.seed % 3) * 12) });
      ev.push({ type: "flutter", x: b.x, y: b.y - 3, power: 0.6 });
      continue;
    }
    if (b.state === "flying") {
      b.vy += Math.sin(b.t * 9 + b.seed) * 60 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.t > 3 || cellAt(grid, Math.floor(b.x / TILE), Math.floor((b.y - 3) / TILE)) === T_SOLID) Object.assign(b, { state: "away", t: 0 });
    } else if (b.state === "away") {
      if (far < SAFE && hero.calm < TRUST) b.t = 0;
      if (b.t > REST) Object.assign(b, { state: "back", t: 0, x: b.hx - b.dir * 46, y: b.hy - 60 });
    } else {
      const k = Math.min(1, b.t / 1.3);
      b.x = b.hx - b.dir * 46 * (1 - k);
      b.y = b.hy - 60 * (1 - k) ** 2;
      if (k >= 1) Object.assign(b, { state: "perched", t: 0, vx: 0, vy: 0, x: b.hx, y: b.hy });
    }
  }
}

export function drawBirds(f: Frame, list: Bird[]) {
  for (const b of list) {
    if (b.state === "away") continue;
    const x = Math.round(b.x - f.camX);
    const y = Math.round(b.y - f.camY);
    if (x < -8 || x > f.w + 8 || y < -8 || y > f.h + 8) continue;
    const bank = sprites()[b.glow ? "glow" : "plain"];
    const idle = Math.sin(f.t * 1.3 + b.seed) + Math.sin(f.t * 4.1 + b.seed * 2);
    const s = b.state !== "perched" ? (Math.floor(b.t * 16 + b.seed) % 2 ? bank.up : bank.down) : idle > 1.2 ? bank.peck : bank.sit;
    // cada tanto dan un saltito
    const hop = b.state === "perched" && idle < -1.55 ? 1 : 0;
    f.g.drawImage(b.dir === 1 ? s.right : s.left, x - 2, y - s.h - hop);
  }
}
