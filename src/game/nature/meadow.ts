import { dot, type Frame } from "@/game/decor/kit";
import { T_EMPTY, T_SOLID, T_SPIKE, TILE, cellAt, type Grid, type LevelDef } from "@/game/levelTypes";
import { STEM, sideForce, stepBend, still, type Bend, type Gust } from "@/game/nature/bend";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { NEON } from "@/game/palette";
import { themeOf } from "@/game/themes";
import { hash, type Grass } from "@/game/themes/kit";

/**
 * Pasto. Brota donde pasa el robot, se contagia a los costados y ya no se va: el camino hecho queda
 * verde. Cada mata se dobla sola; algunas hojas se dibujan delante del robot para que camine adentro.
 */

type Blade = { ox: number; h: number; tone: string; tip: string | null; front: boolean };
export type Tuft = Bend & { x: number; y: number; blades: Blade[]; grow: number; /** Segundos para brotar, o -1 si nada lo despertó. */ wait: number; tall: boolean };

const WAKE_X = 38;
const WAKE_Y = 26;
const SPREAD = 0.09;
const GROW = 2.4;
/** Qué parte de los manchones es matorral, y su alto en píxeles. */
const THICKET = 0.3;
const THICKET_H: [number, number] = [5, 8];
/** Nada de pasto pasa de acá: la cabeza de b10s siempre queda afuera. */
const MAX_H = 8;
/** Pasto alto donde el tema no tiene pasto propio. */
const PLASTIC: Grass = { cover: 0, height: [3, 6], tones: [NEON.life[0], NEON.life[1]], tip: NEON.life[2] };

function tuft(tx: number, ty: number, n: number, [min, max]: [number, number], look: Grass, tall: boolean): Tuft {
  const blades = Array.from({ length: n }, (_, i) => {
    const v = hash(tx * 13 + i, ty * 7);
    return { ox: ((i + v) / n) * TILE, h: Math.min(MAX_H, min + v * (max - min)), tone: look.tones[Math.floor(hash(i, tx + ty) * look.tones.length)], tip: hash(tx + i * 3, ty) > 0.7 ? look.tip : null, front: i % 3 === 1 };
  });
  return { x: tx * TILE, y: ty * TILE, blades, grow: 0, wait: -1, tall, ...still() };
}

export function createMeadow(def: LevelDef, grid: Grid): Tuft[] {
  const look = themeOf(def).grass;
  const out: Tuft[] = [];
  const floor = (x: number, y: number) => cellAt(grid, x, y) === T_SOLID && y > 0 && cellAt(grid, x, y - 1) === T_EMPTY;
  const taken = new Set((def.springs ?? []).map((s) => `${s.x},${s.y + 1}`));
  for (const b of def.belts ?? []) for (let x = b.x; x < b.x + b.w; x++) taken.add(`${x},${b.y}`);
  const add = (x: number, y: number, make: () => Tuft) => {
    if (!floor(x, y) || taken.has(`${x},${y}`)) return;
    taken.add(`${x},${y}`);
    out.push(make());
  };
  for (const p of def.props ?? []) {
    if (p.kind !== "tallgrass") continue;
    const h = (p.h ?? 1) * TILE;
    for (let x = p.x; x < p.x + (p.w ?? 5); x++) add(x, p.y + 1, () => tuft(x, p.y + 1, 5, [h * 0.55, h], look ?? PLASTIC, true));
  }
  if (look && !def.bare) {
    const seed = def.id * 31;
    // manchones de seis casillas: el pasto parejo de punta a punta parece alfombra
    // donde anda una máquina o hay pinches el pasto queda bajo, para que se vean
    const risky = (x: number, y: number) => (def.foes ?? []).some((f) => Math.abs(f.y + 1 - y) < 3 && Math.abs(f.x - x) < (f.amp ?? 4) + 4) || [-2, -1, 1, 2].some((k) => cellAt(grid, x + k, y - 1) === T_SPIKE);
    for (let y = 1; y < grid.h; y++) {
      for (let x = 0; x < grid.w; x++) {
        const patch = Math.floor((x + y * 2) / 6) + seed;
        if (hash(patch, y) >= look.cover) continue;
        const thick = hash(patch * 3, y + 7) < THICKET && !risky(x, y);
        add(x, y, () => tuft(x, y, thick ? 5 : 4, thick ? THICKET_H : look.height, look, thick));
      }
    }
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

const wake = (t: Tuft | undefined, from: Tuft) => {
  if (t && t.wait < 0 && t.grow === 0 && t.y === from.y && Math.abs(t.x - from.x) === TILE) t.wait = SPREAD;
};

/** `wind` devuelve el viento fijo del nivel en ese punto. */
export function stepMeadow(list: Tuft[], gusts: Gust[], hero: { x: number; y: number }, wind: (x: number, y: number) => number, dt: number, ev: NatureEvent[]) {
  let loud = 0;
  list.forEach((m, i) => {
    const dx = m.x + 4 - hero.x;
    const dy = m.y - hero.y;
    if (Math.abs(dx) > NEAR_X || Math.abs(dy) > NEAR_Y) return;
    if (m.grow === 0 && m.wait < 0) {
      if (Math.abs(dx) < WAKE_X && Math.abs(dy) < WAKE_Y) m.wait = Math.abs(dx) * 0.004;
      return;
    }
    if (m.wait > 0) {
      m.wait -= dt;
      if (m.wait > 0) return;
      wake(list[i - 1], m);
      wake(list[i + 1], m);
    }
    m.grow = Math.min(1, m.grow + dt * GROW);
    const f = sideForce(gusts, m.x + 4, m.y - 4);
    stepBend(m, f + wind(m.x + 4, m.y - 4), dt, STEM);
    if (Math.abs(f) > 60) loud = Math.max(loud, m.tall ? 1 : 0.5);
  });
  if (loud) ev.push({ type: "rustle", x: hero.x, y: hero.y + 5, power: loud });
}

/** Brisa: una ola lenta que recorre el pasto. */
const breeze = (x: number, t: number) => Math.sin(t * 1.5 - x * 0.035) * 0.13 + Math.sin(t * 3.7 + x * 0.11) * 0.04;

export function drawMeadow(f: Frame, list: Tuft[], front: boolean) {
  for (const m of list) {
    if (m.grow <= 0) continue;
    const x = m.x - f.camX;
    const y = m.y - f.camY;
    if (x < -16 || x > f.w + 16 || y < -2 || y > f.h + 26) continue;
    const lean = Math.max(-1.1, Math.min(1.1, m.bend + breeze(m.x, f.t)));
    for (const b of m.blades) {
      if (b.front !== front) continue;
      const h = Math.max(1, Math.round(b.h * m.grow));
      const stem = b.tip ? h - 1 : h;
      // la parte de la hoja que cae en la misma columna va en un solo trazo
      let col = 0, low = 0, high = 0;
      for (let j = 0; j < h; j++) {
        const k = (j + 1) / h;
        const px = Math.round(x + b.ox + lean * h * 0.95 * k * k);
        const py = Math.round(y - 1 - j * (1 - Math.abs(lean) * 0.42 * k));
        if (j === stem) {
          if (j) dot(f.g, col, high, b.tone, 1, low - high + 1);
          dot(f.g, px, py, b.tip!);
        } else if (j && px === col) high = py;
        else {
          if (j) dot(f.g, col, high, b.tone, 1, low - high + 1);
          [col, low, high] = [px, py, py];
        }
      }
      if (stem === h) dot(f.g, col, high, b.tone, 1, low - high + 1);
    }
  }
}
