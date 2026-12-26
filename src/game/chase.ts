import { TILE, type LevelDef } from "@/game/levelTypes";
import { HERO_H } from "@/game/player";

/**
 * Lo que persigue: un derrumbe o el robot gigante. Avanza desde la izquierda y nunca queda muy lejos: si
 * b10s corre mucho, lo sigue. El gigante, además, trepa detrás donde hay que subir y se cae en el abismo.
 */

export type Chaser = "fire" | "giant";

const GAPS: Record<Chaser, { start: number; most: number }> = {
  fire: { start: 120, most: 190 },
  // más cerca, para que se lo vea siempre
  giant: { start: 108, most: 122 },
};
/** Trepando, la distancia se mide hacia abajo. */
const CLIMB = { start: 70, most: 80, slower: 0.72 };
/** Espera antes de arrancar, para que cada intento empiece con aire. */
const DELAY = 0.8;
/** Lo que tarda en levantarse la primera vez que aparece. */
export const RISE_TIME = 2.8;

type Zone = { x0: number; x1: number; y0: number; y1: number };
export type Chase = {
  kind: Chaser;
  speed: number;
  /** Todo lo que queda a la izquierda está perdido. */
  x: number;
  /** Trepando: todo lo que queda abajo está perdido. */
  y: number | null;
  wait: number;
  /** Segundos desde que cayó al abismo; 0 mientras persigue. */
  gone: number;
  climbs: Zone[];
  /** Borde donde se cae. */
  edge: number | null;
};

const px = (n: number) => n * TILE;

/** `first`: es la entrada al nivel, no la vuelta a un farol. */
export function startChase(def: LevelDef, heroX: number, first = false): Chase | null {
  if (!def.chase) return null;
  const kind = def.chaser ?? "fire";
  const climbs = (def.giants ?? []).filter((d) => d.kind === "rise").map((d) => ({ x0: px(d.x), x1: px(d.x + (d.w ?? 1)), y0: px(d.y + 1 - (d.h ?? 1)), y1: px(d.y + 1) }));
  const abyss = (def.giants ?? []).find((d) => d.kind === "abyss");
  const edge = abyss ? px(abyss.x) : null;
  return { kind, speed: def.chase, x: heroX - GAPS[kind].start, y: null, wait: first && kind === "giant" ? RISE_TIME : DELAY, gone: edge !== null && heroX > edge ? 99 : 0, climbs, edge };
}

export function stepChase(c: Chase, hero: { x: number; y: number }, dt: number) {
  if (c.gone) return void (c.gone += dt);
  const gap = GAPS[c.kind];
  const go = c.wait > 0 ? 0 : c.speed * dt;
  if (c.wait > 0) c.wait -= dt;
  const climb = c.climbs.find((z) => hero.x > z.x0 && hero.x < z.x1 && hero.y > z.y0 && hero.y < z.y1);
  if (climb) {
    c.y = Math.min((c.y ?? hero.y + CLIMB.start) - go * CLIMB.slower, hero.y + CLIMB.most);
    c.x = climb.x0 - gap.start;
    return;
  }
  if (c.y !== null) {
    // llegó arriba: vuelve a correr
    c.y = null;
    c.x = hero.x - gap.start;
  }
  c.x = Math.max(c.x + go, hero.x - gap.most);
  if (c.edge === null || c.x < c.edge) return;
  c.x = c.edge;
  c.gone = dt;
}

export const caught = (c: Chase | null, hero: { x: number; y: number }) => c !== null && !c.gone && (c.y !== null ? hero.y + HERO_H - 3 > c.y : hero.x + 4 < c.x);
