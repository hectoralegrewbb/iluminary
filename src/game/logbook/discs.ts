import { dot, type Frame } from "@/game/decor/kit";
import { TILE, type LevelDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";

/** Memorias escondidas. No alumbran: se escuchan antes de verse, y b10s siente de qué lado vienen. */

export type Disc = { n: number; x: number; y: number; /** Ya la tiene, de ahora o de antes. */ taken: boolean; /** Segundos hasta el próximo pitido. */ ping: number };

const GRAB = 10;
const HEARD = 190;
const PING = 1.7;

export const createDiscs = (def: LevelDef, had: number[]): Disc[] => (def.props ?? []).filter((p) => p.kind === "disc").map((p) => ({ n: p.variant ?? 0, x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2, taken: had.includes(p.variant ?? 0), ping: 0 }));

/** `near`: de 0 a 1, para el volumen del pitido. */
export type DiscEvent = { type: "ping"; near: number } | { type: "take"; disc: Disc };

export function stepDiscs(list: Disc[], hero: { x: number; y: number }, dt: number): DiscEvent[] {
  return list.flatMap((d): DiscEvent[] => {
    if (d.taken) return [];
    const far = Math.hypot(d.x - hero.x, d.y - hero.y);
    if (far < GRAB) {
      d.taken = true;
      return [{ type: "take", disc: d }];
    }
    d.ping -= dt;
    if (far > HEARD || d.ping > 0) return [];
    d.ping = PING;
    return [{ type: "ping", near: 1 - far / HEARD }];
  });
}

/** Una memoria de las viejas: cuadrada, con su chapita y una etiqueta escrita a mano. */
export function drawDisc(g: CanvasRenderingContext2D, x: number, y: number, blink: boolean) {
  dot(g, x - 4, y - 4, PAL.void, 9, 9);
  dot(g, x - 3, y - 3, PAL.violetDark, 7, 7);
  dot(g, x - 3, y - 3, PAL.violet, 7, 1);
  dot(g, x - 1, y - 3, PAL.metalLight, 3, 2);
  dot(g, x - 2, y + 1, PAL.bone, 5, 3);
  dot(g, x - 1, y + 2, PAL.ash, 3, 1);
  if (blink) dot(g, x + 3, y - 3, PAL.sparkLight);
}

/** Con cada pitido, unos puntos salen de b10s hacia donde está. */
function drawPull(f: Frame, d: Disc, hero: { x: number; y: number }) {
  const age = PING - d.ping;
  const far = Math.hypot(d.x - hero.x, d.y - hero.y);
  if (d.taken || age > 0.5 || far > HEARD || far < 30) return;
  const [dx, dy] = [(d.x - hero.x) / far, (d.y - hero.y) / far];
  for (let i = 0; i < 3; i++) {
    const r = 11 + i * 4 + age * 8;
    if (age > i * 0.09) dot(f.g, hero.x + dx * r - f.camX, hero.y + dy * r - f.camY, i === 2 ? PAL.sparkLight : PAL.spark, 2 - (i >> 1), 2 - (i >> 1));
  }
}

export function drawDiscs(f: Frame, list: Disc[], hero: { x: number; y: number }) {
  for (const d of list) drawPull(f, d, hero);
  for (const d of list) if (!d.taken) drawDisc(f.g, Math.round(d.x - f.camX), Math.round(d.y - f.camY + Math.sin(f.t * 2) * 1.5), d.ping > PING - 0.25);
}

/** Apenas un destello con cada pitido. */
export const discLights = (list: Disc[]): Light[] => list.flatMap((d) => (!d.taken && d.ping > PING - 0.25 ? [{ x: d.x, y: d.y, r: 12, a: 0.35, tint: "spark" as const }] : []));
