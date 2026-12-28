import { dot, type Frame } from "@/game/decor/kit";
import { T_EMPTY, T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";

/**
 * Gatos. Duermen hechos un ovillo hasta que alguien pasa cerca. Si b10s se queda quieto, se acercan y se
 * acuestan al lado; si lo apuran, se corren un poco y lo miran con desaprobación.
 */

export type Cat = { x: number; y: number; hx: number; dir: 1 | -1; state: "sleep" | "sit" | "walk" | "run" | "curl"; t: number; coat: number; seed: number };

const WAKES = 46;
const SHY = 24;
const FAST = 70;
const TRUST = 0.9;
const COMES = 90;
const WALK = 24;
const RUN = 74;
/** Hasta dónde se aleja de su lugar. */
const RANGE = 96;

export function createCats(def: LevelDef): Cat[] {
  return (def.props ?? []).filter((p) => p.kind === "cat").map((p) => ({ x: p.x * TILE + 4, y: (p.y + 1) * TILE, hx: p.x * TILE + 4, dir: p.x % 2 ? 1 : -1, state: "sleep", t: 0, coat: p.variant ?? 0, seed: (p.x * 7.3 + p.y) % 9 }));
}

/** Hay piso para las cuatro patas y nada adelante. */
function fits(grid: Grid, x: number, y: number) {
  const row = Math.round(y / TILE);
  return [-5, 5].every((o) => {
    const tx = Math.floor((x + o) / TILE);
    return [T_SOLID, T_ONEWAY].includes(cellAt(grid, tx, row)) && cellAt(grid, tx, row - 1) === T_EMPTY;
  });
}

export function stepCats(list: Cat[], hero: { x: number; y: number; calm: number }, speed: number, grid: Grid, dt: number) {
  for (const c of list) {
    const gap = hero.x - c.x;
    const dx = Math.abs(gap);
    if (dx > NEAR_X || Math.abs(hero.y - c.y) > NEAR_Y) continue;
    c.t += dt;
    const level = Math.abs(hero.y + 6 - c.y) < 14;
    const scared = level && dx < SHY && speed > FAST;
    const invited = level && hero.calm > TRUST && dx < COMES;
    const go = (state: Cat["state"]) => c.state !== state && Object.assign(c, { state, t: 0 });
    const move = (v: number) => {
      const nx = c.x + c.dir * v * dt;
      if (!fits(grid, nx, c.y) || Math.abs(nx - c.hx) > RANGE) return false;
      c.x = nx;
      return true;
    };
    if (scared) {
      c.dir = gap > 0 ? -1 : 1;
      go("run");
    } else if (c.state === "sleep" || c.state === "curl") {
      if (c.state === "sleep" ? dx < WAKES && level && !invited : hero.calm <= 0) go("sit");
      else if (c.state === "sleep" && invited && dx > 13) go("walk");
    } else if (invited) {
      c.dir = gap > 0 ? 1 : -1;
      if (dx > 13) go("walk");
      else go("curl");
    } else if (c.state === "walk") go("sit");
    else if (c.state === "sit") {
      if (dx > 6) c.dir = gap > 0 ? 1 : -1;
      if (dx > 150 && c.t > 4) go("sleep");
    }
    if (c.state === "walk" && !move(WALK)) go("sit");
    if (c.state === "run" && (!move(RUN) || (c.t > 0.7 && !scared))) go("sit");
  }
}

const SLEEP = ["..k...k.......", ".kck.kck......", ".kccccckkkkk..", "kcecceccccccck", "kcccccccccccdk", ".kccccdddccdck", "..kkkkkkkkkkk."];
const SIT = ["....k...k", "....ckkkc", "....kcccck", "....kecek.", "....kccck.", "k....kcck.", "ck..kcccck", ".ck.kcccck", ".kckcccdck", "..kccccdck", "...kkkkkk."];
const STEP_A = ["k.........k..k", "ck........ckkc", ".ck.......keck", "..kkkkkkkkcccc", "..kcccccccccck", "..kcccddccck..", "..kckkkkkkck..", "..kk.....kck..", "..........kk.."];
const STEP_B = ["k.........k..k", "ck........ckkc", ".ck.......keck", "..kkkkkkkkcccc", "..kcccccccccck", "..kcccddccck..", "...kckkkkck...", "...kck..kck...", "....kk..kk...."];
const COATS = [[PAL.metal, PAL.metalDark], [PAL.copper, PAL.rust], ["#3a3550", "#1d1a2e"]];
const banks = new Map<number, Record<"sleep" | "sit" | "stepA" | "stepB", Sprite>>();
function bankOf(coat: number) {
  let b = banks.get(coat);
  if (!b) {
    const [c, d] = COATS[coat % COATS.length];
    const map = { k: PAL.void, c, d, e: PAL.gold };
    b = { sleep: bake(SLEEP, { ...map, e: d }), sit: bake(SIT, map), stepA: bake(STEP_A, map), stepB: bake(STEP_B, map) };
    banks.set(coat, b);
  }
  return b;
}

export function drawCats(f: Frame, list: Cat[]) {
  for (const c of list) {
    const x = Math.round(c.x - f.camX);
    const y = Math.round(c.y - f.camY);
    if (x < -16 || y < -4 || x > f.w + 16 || y > f.h + 20) continue;
    const b = bankOf(c.coat);
    const moving = c.state === "walk" || c.state === "run";
    const s = c.state === "sleep" || c.state === "curl" ? b.sleep : moving ? (Math.floor(f.t * (c.state === "run" ? 14 : 7)) % 2 ? b.stepA : b.stepB) : b.sit;
    // respira: sube y baja un píxel, despacio
    const breath = s === b.sleep && Math.sin(f.t * 1.6 + c.seed) > 0.4 ? 1 : 0;
    f.g.drawImage(c.dir > 0 ? s.right : s.left, x - Math.floor(s.w / 2), y - s.h - breath);
    if (breath) dot(f.g, x - 4, y - 1, PAL.void, 9, 1);
    if (c.state === "sit") {
      // mueve la punta de la cola y parpadea
      if (Math.sin(f.t * 2.2 + c.seed) > 0.5) dot(f.g, x - c.dir * 4, y - 4, COATS[c.coat % 3][0]);
      if ((f.t + c.seed) % 3.4 < 0.14) dot(f.g, x + (c.dir > 0 ? 1 : -3), y - 8, COATS[c.coat % 3][1], 3, 1);
    }
  }
}
