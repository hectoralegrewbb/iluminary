import { T_EMPTY, T_SOLID, TILE, cellAt, type Grid, type LevelDef, type PlantDef } from "@/game/levelTypes";
import { intensityAt, type Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { LifeKind, SpriteBank } from "@/game/sprites";

/**
 * Vida escondida en la ciudad: plantas y bichitos que despiertan cuando la luz los toca
 * y quedan brillando un poco, para que el camino recorrido siga encendido.
 */

export type Life = {
  kind: LifeKind | "vine";
  x: number;
  y: number;
  variant: number;
  awake: boolean;
  grow: number;
  phase: number;
  ox: number;
  dir: 1 | -1;
  len: number;
};

const PLANTS: LifeKind[] = ["grass", "grass", "sprout", "flower", "flower", "mushroom", "fern"];
const GLOW: Partial<Record<Life["kind"], number>> = { mushroom: 16, flower: 11, fern: 9, sprout: 8, grass: 7, vine: 9 };

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function isOpen(grid: Grid, tx: number, ty: number) {
  return cellAt(grid, tx, ty) === T_EMPTY;
}

/** Planta o bichito puesto a mano en el editor. */
function plant(p: PlantDef): Life {
  const kind = p.kind;
  const hangs = kind === "vine";
  return {
    kind,
    x: p.x * TILE + (hangs || kind === "moth" ? 4 : 2),
    y: hangs ? p.y * TILE : kind === "moth" ? p.y * TILE + 3 : (p.y + 1) * TILE,
    variant: p.variant ?? 0,
    awake: false,
    grow: 0,
    phase: hash(p.x, p.y) * 20,
    ox: 0,
    dir: hash(p.x, p.y + 9) > 0.5 ? 1 : -1,
    len: hangs ? (p.len ?? 1) * TILE : 0,
  };
}

export function spawnLife(def: LevelDef, grid: Grid): Life[] {
  const planted = (def.plants ?? []).map(plant);
  return def.bare ? planted : [...growWild(def, grid), ...planted];
}

/** La vida que crece sola sobre los pisos y bajo los techos. */
function growWild(def: LevelDef, grid: Grid): Life[] {
  const list: Life[] = [];
  const seed = def.id * 977;
  let lastX = -10;
  let lastY = -10;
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
        let kind: LifeKind = PLANTS[Math.floor(pick * PLANTS.length)];
        if (pick > 0.93) kind = "mouse";
        else if (pick > 0.86) kind = "snail";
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
        });
        if (hash(tx + 31, ty + seed) > 0.8) {
          list.push({ kind: "moth", x: tx * TILE + 4, y: ty * TILE - 14, variant: 0, awake: false, grow: 0, phase: h * 30, ox: 0, dir: 1, len: 0 });
        }
      }
      const under = ty + 3 < grid.h && cellAt(grid, tx, ty) === T_SOLID && isOpen(grid, tx, ty + 1) && isOpen(grid, tx, ty + 2);
      if (under && hash(tx + 11, ty + seed) < 0.14) {
        list.push({ kind: "vine", x: tx * TILE + 2 + Math.floor(h * 4), y: (ty + 1) * TILE, variant: 0, awake: false, grow: 0, phase: h * 10, ox: 0, dir: 1, len: 4 + Math.floor(hash(ty, tx) * 9) });
      }
    }
  }
  return list;
}

/** Despierta lo que toca la luz. Devuelve cuántas cosas despertaron este cuadro y dónde. */
export function updateLife(list: Life[], lights: Light[], dt: number, t: number, hero: { x: number; y: number }): Life[] {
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
    if (l.kind === "mouse") {
      const flee = Math.abs(hero.x - (l.x + l.ox)) < 18;
      if (flee) l.dir = hero.x < l.x + l.ox ? 1 : -1;
      const speed = flee ? 40 : Math.sin(t * 0.7 + l.phase) > 0.8 ? 10 : 0;
      l.ox = Math.max(-14, Math.min(14, l.ox + l.dir * speed * dt));
      if (Math.abs(l.ox) >= 14) l.dir = l.ox > 0 ? -1 : 1;
    } else if (l.kind === "snail") {
      l.ox += l.dir * 1.5 * dt;
      if (Math.abs(l.ox) > 6) l.dir = l.ox > 0 ? -1 : 1;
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
    const pulse = 0.85 + Math.sin(t * 1.6 + l.phase) * 0.15;
    out.push({ x: l.x + 2, y: l.kind === "vine" ? l.y + l.len / 2 : l.y - 3, r: r * l.grow * pulse, a: 0.45, tint: l.kind === "mushroom" ? "spark" : "life" });
  }
  return out;
}

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

export function drawLife(g: CanvasRenderingContext2D, list: Life[], sprites: SpriteBank, camX: number, camY: number, t: number, viewW: number, viewH: number) {
  for (const l of list) {
    const sx = l.x - camX;
    const sy = l.y - camY;
    if (sx < -20 || sx > viewW + 20 || sy < -40 || sy > viewH + 40) continue;
    if (l.kind === "vine") {
      const len = l.awake ? Math.round(l.len * l.grow) : 2;
      for (let i = 0; i < len; i++) {
        const sway = Math.round(Math.sin(t * 1.3 + l.phase + i * 0.5) * (i / 6));
        px(g, sx + sway, sy + i, l.awake ? PAL.moss : PAL.stone);
        if (l.awake && i % 3 === 1) px(g, sx + sway + (i % 2 ? 1 : -1), sy + i, PAL.leaf);
      }
      if (l.awake && l.grow >= 1 && l.len > 6) px(g, sx + Math.round(Math.sin(t + l.phase)), sy + len, PAL.firefly);
      continue;
    }
    const bank = sprites.life[l.kind];
    if (!l.awake) {
      if (bank.asleep) g.drawImage(bank.asleep.right, Math.round(sx), Math.round(sy - bank.asleep.h));
      continue;
    }
    const frames = l.kind === "flower" ? 2 : bank.awake.length;
    const base = l.kind === "flower" ? (l.variant % 3) * 2 : 0;
    const speed = l.kind === "moth" ? 14 : l.kind === "mouse" ? (Math.abs(l.ox) > 0 ? 10 : 2) : 1.2;
    const s = bank.awake[base + (Math.floor(t * speed + l.phase) % frames)];
    const k = l.grow;
    if (l.kind === "moth") {
      const mx = sx + Math.sin(t * 1.7 + l.phase) * 10;
      const my = sy + Math.sin(t * 2.6 + l.phase) * 5;
      g.drawImage(s.right, Math.round(mx), Math.round(my));
      continue;
    }
    const h = Math.max(1, Math.round(s.h * k));
    const img = l.dir === 1 ? s.right : s.left;
    g.drawImage(img, 0, s.h - h, s.w, h, Math.round(sx + l.ox), Math.round(sy - h), s.w, h);
  }
}
