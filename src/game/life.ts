import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid, type LevelDef, type PlantDef } from "@/game/levelTypes";
import { intensityAt, type Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import { LIANA, lianaLength } from "@/game/nature/lianas";
import { isRooted } from "@/game/nature/plants";
import { still, type Bend } from "@/game/nature/bend";
import { flownTo, type Pull } from "@/game/nature/pull";
import type { KindOf } from "@/game/elements";
import type { SpriteBank } from "@/game/sprites";
import { themeOf } from "@/game/themes";
import { hash } from "@/game/themes/kit";
import { fishAt, stepFish, type Swim } from "@/game/water/fauna";

/**
 * Vida escondida en la ciudad: plantas y bichitos que despiertan cuando la luz los toca
 * y quedan brillando un poco, para que el camino recorrido siga encendido.
 */

export type Life = Bend & {
  kind: KindOf<"plant">;
  x: number;
  y: number;
  variant: number;
  awake: boolean;
  grow: number;
  phase: number;
  ox: number;
  dir: 1 | -1;
  len: number;
  /** Aplastada por una caída, 0 a 1. */
  squash: number;
  /** Segundos que sigue escondido (caracol). */
  hide: number;
  /** Espera antes de volver a sonar o soltar algo. */
  cool: number;
  /** Segundos que le faltan para volver a crecer (nature/lianas.ts). */
  cut: number;
  /** Las que vuelan pueden ir con el robot. */
  pull: Pull | null;
  /** Por dónde nada (peces). */
  swim?: Swim;
};

const calm = () => ({ ...still(), squash: 0, hide: 0, cool: 0, cut: 0, pull: null });

/** Lo que un bichito del piso sabe del robot. */
export type Visitor = { x: number; y: number; /** Segundos que lleva tranquilo. */ calm: number };
/** Quieto este tiempo, los del piso se acercan en vez de escapar. */
const TRUST = 1;
const TRUST_REACH = 72;

/** Las que hay de a montones: se encienden en silencio. */
export const HUSHED: ReadonlySet<Life["kind"]> = new Set(["grass", "sprout", "fern", "vine", "flower", "coral"]);

const GLOW: Partial<Record<Life["kind"], number>> = { mushroom: 16, flower: 11, fern: 9, sprout: 8, grass: 7, vine: 9, bell: 15, coral: 13, lure: 18, jelly: 17, fish: 13 };
/** Las del bosque tiñen su luz de otro color. */
const GLOW_TINT: Partial<Record<Life["kind"], Light["tint"]>> = { mushroom: "spark", bell: "rose", coral: "life", lure: "spark", jelly: "rose", fish: "spark" };

function isOpen(grid: Grid, tx: number, ty: number) {
  return cellAt(grid, tx, ty) === T_EMPTY;
}

/** Planta o bichito puesto a mano en el editor. */
function plant(p: PlantDef): Life {
  const kind = p.kind;
  const hangs = kind === "vine";
  const floats = kind === "moth" || kind === "jelly" || kind === "fish";
  return {
    kind,
    x: p.x * TILE + (hangs || floats ? 4 : 2),
    y: hangs ? p.y * TILE : floats ? p.y * TILE + 3 : (p.y + 1) * TILE,
    variant: p.variant ?? 0,
    awake: false,
    grow: 0,
    phase: hash(p.x, p.y) * 20,
    ox: 0,
    dir: hash(p.x, p.y + 9) > 0.5 ? 1 : -1,
    len: hangs ? (p.len ?? 1) * TILE : 0,
    ...calm(),
  };
}

export function spawnLife(def: LevelDef, grid: Grid): Life[] {
  const planted = (def.plants ?? []).map(plant);
  const all = def.bare ? planted : [...growWild(def, grid), ...planted];
  for (const l of all) if (BODY[l.kind]) settle(l, grid);
  return all;
}

/** Si nació asomado a un borde, se corre hasta quedar entero sobre el piso. */
function settle(l: Life, grid: Grid) {
  const step = [0, 1, 2, 3, 4, 5, 6].flatMap((k) => [k, -k]).find((k) => fits(l, grid, k));
  if (step) l.x += step;
}

/** Casillas entre una liana y otra. */
const LIANA_GAP = 9;

/** La vida que crece sola sobre los pisos y bajo los techos. */
function growWild(def: LevelDef, grid: Grid): Life[] {
  const theme = themeOf(def);
  const list: Life[] = [];
  if (!theme.wild.length) return list;
  const seed = def.id * 977;
  let lastX = -10;
  let lastY = -10;
  let hung = -99;
  const reserved = [def.spawn, def.goal, ...def.checkpoints];
  const nearReserved = (tx: number, ty: number) => reserved.some((r) => Math.abs(r.x - tx) < 2 && Math.abs(r.y - ty) < 2);
  for (let ty = 1; ty < grid.h; ty++) {
    for (let tx = 0; tx < grid.w; tx++) {
      const h = hash(tx + seed, ty);
      const top = cellAt(grid, tx, ty) === T_SOLID && isOpen(grid, tx, ty - 1) && isOpen(grid, tx, ty - 2);
      if (top && h < 0.4 && !(ty === lastY && tx - lastX < 2) && !nearReserved(tx, ty)) {
        lastX = tx;
        lastY = ty;
        const pick = hash(ty, tx + seed);
        let kind = theme.wild[Math.floor(pick * theme.wild.length)];
        if (pick > 0.93) kind = theme.critters[0] ?? kind;
        else if (pick > 0.86) kind = theme.critters[1] ?? kind;
        list.push({
          kind,
          x: tx * TILE + 1 + Math.floor(hash(tx, ty + 3) * 4),
          y: ty * TILE,
          variant: Math.floor(hash(tx + 7, ty) * 3),
          awake: false,
          grow: 0,
          phase: h * 20,
          ox: 0,
          dir: hash(tx, ty + 9) > 0.5 ? 1 : -1,
          len: 0,
          ...calm(),
        });
        if (theme.floats && hash(tx + 31, ty + seed) > 0.8) {
          list.push({ kind: theme.floats, x: tx * TILE + 4, y: ty * TILE - 14, variant: 0, awake: false, grow: 0, phase: h * 30, ox: 0, dir: 1, len: 0, ...calm() });
        }
      }
      const under = ty + 3 < grid.h && cellAt(grid, tx, ty) === T_SOLID && isOpen(grid, tx, ty + 1) && isOpen(grid, tx, ty + 2);
      if (under && theme.hangs && hash(tx + 11, ty + seed) < 0.14) {
        // algunas crecen hasta quedar a tiro de un salto: de esas se puede colgar
        const long = theme.hangs === "vine" && Math.abs(tx - hung) >= LIANA_GAP && !reserved.some((r) => Math.abs(r.x - tx) < 4) ? lianaLength(grid, tx, ty + 1, hash(tx + 5, ty + seed)) : 0;
        if (long) hung = tx;
        list.push({ kind: theme.hangs, x: tx * TILE + 2 + Math.floor(h * 4), y: (ty + 1) * TILE, variant: 0, awake: false, grow: 0, phase: h * 10, ox: 0, dir: 1, len: long || 4 + Math.floor(hash(ty, tx) * 9), ...calm() });
      }
    }
  }
  return list;
}

/** Lo que ocupan los que caminan, en píxeles desde su `x`. */
const BODY: Partial<Record<Life["kind"], number>> = { mouse: 7, snail: 6 };

/** Hay piso bajo todo el cuerpo y nada adelante. */
function fits(l: Life, grid: Grid, ox: number): boolean {
  const row = Math.round(l.y / TILE);
  const w = (BODY[l.kind] ?? 4) - 1;
  return [0, w].every((k) => {
    const tx = Math.floor((l.x + ox + k) / TILE);
    return cellAt(grid, tx, row) === T_SOLID && isOpen(grid, tx, row - 1);
  });
}

/** Da un paso si no se queda sin piso. Devuelve si pudo. */
function tread(l: Life, grid: Grid | undefined, by: number): boolean {
  if (grid && !fits(l, grid, l.ox + by) && fits(l, grid, l.ox)) return false;
  l.ox += by;
  return true;
}

/** Camina hacia el robot tranquilo mientras haya piso. Devuelve si le hizo caso. */
function befriend(l: Life, hero: Visitor, grid: Grid | undefined, speed: number, dt: number): boolean {
  const x = l.x + l.ox + 2;
  const gap = hero.x - x;
  if (!grid || hero.calm < TRUST || Math.abs(gap) > TRUST_REACH || Math.abs(hero.y - l.y) > 3) return false;
  l.dir = gap > 0 ? 1 : -1;
  // cada uno se queda a su distancia, para que no se encimen
  if (Math.abs(gap) < 11 + (l.phase % 3) * 4) return true;
  tread(l, grid, l.dir * speed * dt);
  return true;
}

/** Vuelve caminando a su lugar si se había alejado con el robot. */
function goHome(l: Life, grid: Grid | undefined, reach: number, speed: number, dt: number): boolean {
  if (Math.abs(l.ox) <= reach) return false;
  l.dir = l.ox > 0 ? -1 : 1;
  tread(l, grid, l.dir * speed * dt);
  return true;
}

/** Despierta lo que toca la luz y mueve a los que caminan. Devuelve lo que despertó en este cuadro. */
export function updateLife(list: Life[], lights: Light[], dt: number, t: number, hero: Visitor, grid?: Grid): Life[] {
  const woke: Life[] = [];
  for (const l of list) {
    if (!l.awake) {
      const near = lights.filter((L) => Math.abs(L.x - l.x) < L.r && Math.abs(L.y - l.y) < L.r);
      if (near.length && intensityAt(near, l.x + 2, l.y - 3) > 0.32) {
        l.awake = true;
        woke.push(l);
      }
      continue;
    }
    l.grow = Math.min(1, l.grow + dt * 1.8);
    if (l.kind === "fish") stepFish(l, hero, dt);
    if (l.kind === "mouse") {
      if (befriend(l, hero, grid, 26, dt) || goHome(l, grid, 14, 40, dt)) continue;
      const flee = Math.abs(hero.x - (l.x + l.ox)) < 18;
      if (flee) l.dir = hero.x < l.x + l.ox ? 1 : -1;
      const speed = flee ? 40 : Math.sin(t * 0.7 + l.phase) > 0.8 ? 10 : 0;
      // en el borde de una cornisa se da vuelta; si lo corren, se queda ahí
      const step = Math.max(-14, Math.min(14, l.ox + l.dir * speed * dt)) - l.ox;
      if (!tread(l, grid, step)) l.dir = l.dir === 1 ? -1 : 1;
      else if (Math.abs(l.ox) >= 14) l.dir = l.ox > 0 ? -1 : 1;
    } else if (l.kind === "snail" && l.hide <= 0) {
      if (befriend(l, hero, grid, 5, dt) || goHome(l, grid, 6, 4, dt)) continue;
      if (!tread(l, grid, l.dir * 1.5 * dt)) l.dir = l.dir === 1 ? -1 : 1;
      else if (Math.abs(l.ox) > 6) l.dir = l.ox > 0 ? -1 : 1;
    }
  }
  return woke;
}

export function lifeLights(list: Life[], t: number): Light[] {
  const out: Light[] = [];
  for (const l of list) {
    if (!l.awake) continue;
    const r = GLOW[l.kind];
    if (!r) continue;
    const swims = l.kind === "fish" ? fishAt(l, t) : null;
    if (l.kind === "fish" && !swims) continue;
    const pulse = 0.85 + Math.sin(t * 1.6 + l.phase) * 0.15;
    out.push({ x: swims ? swims.x + 3 : l.x + 2, y: swims ? swims.y : l.kind === "vine" ? l.y + l.len / 2 : l.y - 3, r: r * l.grow * pulse, a: 0.45, tint: GLOW_TINT[l.kind] ?? "life" });
  }
  return out;
}

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Dibuja una planta fila por fila: el pie queda quieto y la punta se corre y baja. */
function drawBent(g: CanvasRenderingContext2D, img: HTMLCanvasElement, s: { w: number; h: number }, shown: number, x: number, y: number, bend: number, squash: number) {
  if (Math.abs(bend) < 0.01 && squash < 0.01) {
    g.drawImage(img, 0, s.h - shown, s.w, shown, x, y - shown, s.w, shown);
    return;
  }
  const low = 1 - Math.abs(bend) * 0.3 - squash;
  for (let j = 0; j < shown; j++) {
    const k = (j + 1) / shown;
    g.drawImage(img, 0, s.h - 1 - j, s.w, 1, x + Math.round(bend * shown * 0.9 * k * k), y - 1 - Math.round(j * low), s.w, 1);
  }
}

export function drawLife(g: CanvasRenderingContext2D, list: Life[], sprites: SpriteBank, camX: number, camY: number, t: number, viewW: number, viewH: number) {
  for (const l of list) {
    const sx = l.x - camX;
    const sy = l.y - camY;
    if (sx < -20 || sx > viewW + 20 || sy < -40 || sy > viewH + 40) continue;
    if (l.kind === "vine" && l.len >= LIANA) continue;
    if (l.kind === "vine") {
      const len = l.awake ? Math.round(l.len * l.grow) : 2;
      for (let i = 0; i < len; i++) {
        const sway = Math.round(Math.sin(t * 1.3 + l.phase + i * 0.5) * (i / 6) + l.bend * i * 0.8 * (i / Math.max(6, len)));
        px(g, sx + sway, sy + i, l.awake ? PAL.moss : PAL.stone);
        if (l.awake && i % 3 === 1) px(g, sx + sway + (i % 2 ? 1 : -1), sy + i, PAL.leaf);
      }
      if (l.awake && l.grow >= 1 && l.len > 6) px(g, sx + Math.round(Math.sin(t + l.phase) + l.bend * len * 0.8), sy + len, PAL.firefly);
      continue;
    }
    const bank = sprites.life[l.kind];
    if (!l.awake) {
      if (bank.asleep) g.drawImage(bank.asleep.right, Math.round(sx), Math.round(sy - bank.asleep.h));
      continue;
    }
    if (l.kind === "fish") {
      const at = fishAt(l, t);
      const pose = bank.awake[Math.floor(t * 5 + l.phase) % 2];
      if (at) g.drawImage(at.dir > 0 ? pose.right : pose.left, Math.round(at.x - camX), Math.round(at.y - camY));
      continue;
    }
    const frames = l.kind === "flower" ? 2 : bank.awake.length;
    const base = l.kind === "flower" ? (l.variant % 3) * 2 : 0;
    const speed = l.kind === "moth" ? 14 : l.kind === "jelly" ? 2 : l.kind === "mouse" ? (Math.abs(l.ox) > 0 ? 10 : 2) : 1.2;
    // las plantas quietas no cambian de cuadro: se animan solo mientras se sacuden
    const beat = isRooted(l) && Math.abs(l.vel) < 0.4 ? l.phase : t * speed + l.phase;
    const s = bank.awake[base + (Math.floor(beat) % frames)];
    const k = l.grow;
    if (l.kind === "moth" || l.kind === "jelly") {
      const home = { x: l.x + Math.sin(t * 1.7 + l.phase) * 10 + l.bend * 30, y: l.y + Math.sin(t * 2.6 + l.phase) * 5 - Math.abs(l.bend) * 12 };
      const landed = l.kind === "moth" && l.pull && l.pull.k >= 1;
      const at = flownTo(home, l.pull, t, l.phase);
      // posada mueve las alas despacio
      const pose = landed ? bank.awake[Math.floor(t * 2 + l.phase) % 2] : s;
      g.drawImage(pose.right, Math.round(at.x - camX) - (l.pull ? 1 : 0), Math.round(at.y - camY));
      continue;
    }
    const img = l.dir === 1 ? s.right : s.left;
    const x = Math.round(sx + l.ox);
    const shown = Math.max(1, Math.round(s.h * k));
    if (l.kind === "mouse" || l.kind === "snail") {
      // asustado, el caracol se mete y queda a mitad de alto
      const h = l.hide > 0 ? Math.max(2, shown - 1) : shown;
      g.drawImage(img, 0, s.h - shown, l.hide > 0 ? s.w - 1 : s.w, shown, x, Math.round(sy - h), l.hide > 0 ? s.w - 1 : s.w, h);
      continue;
    }
    drawBent(g, img, s, shown, x, Math.round(sy), l.bend, l.squash);
  }
}
