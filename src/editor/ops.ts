import { thingItem, type Item } from "@/editor/catalog";
import { EMPTY, LIMITS, mapRuns, type LevelDoc, type Thing, type ThingKind } from "@/game/levelDoc";
import type { Chunk } from "@/game/compose";
import type { Feet, TRect } from "@/game/levelTypes";
import { propSprites } from "@/game/propSprites";

/** Cambios sobre un nivel, sin pantalla: pintar, borrar, copiar, pegar y cambiar el tamaño. */

/** Trozo de nivel copiado. Las posiciones son relativas a su esquina. */
export type Clip = { w: number; h: number; map: string[]; things: Thing[] };

const SINGLE: ThingKind[] = ["start", "goal"];

export const inside = (r: TRect, p: Feet) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;

export function rectOf(a: Feet, b: Feet): TRect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
}

export function clipRect(doc: LevelDoc, r: TRect): TRect {
  const x = Math.max(0, r.x);
  const y = Math.max(0, r.y);
  return { x, y, w: Math.min(doc.map[0].length, r.x + r.w) - x, h: Math.min(doc.map.length, r.y + r.h) - y };
}

export function fill(doc: LevelDoc, area: TRect, ch: string) {
  const r = clipRect(doc, area);
  if (r.w <= 0) return;
  for (let y = r.y; y < r.y + r.h; y++) doc.map[y] = doc.map[y].slice(0, r.x) + ch.repeat(r.w) + doc.map[y].slice(r.x + r.w);
}

/** Casillas entre dos puntos, para que un trazo rápido no deje huecos. */
export function line(a: Feet, b: Feet): Feet[] {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) }));
}

/** Pone una cosa y devuelve su lugar en la lista, o el motivo por el que no se pudo. */
export function place(doc: LevelDoc, item: Item & { type: "thing" }, at: Feet): number | string {
  const { kind } = item;
  const same = doc.things.findIndex((t) => t.kind === kind && (SINGLE.includes(kind) || (t.x === at.x && t.y === at.y)));
  if (same >= 0) {
    Object.assign(doc.things[same], at);
    return same;
  }
  if (kind === "firefly" && doc.things.filter((t) => t.kind === kind).length >= LIMITS.fireflies) return "Ya hay tres luciérnagas, el máximo por nivel. Mové una con Seleccionar.";
  if (doc.things.length >= LIMITS.things) return "El nivel ya tiene demasiadas cosas.";
  doc.things.push({ kind, ...at, ...item.defaults });
  return doc.things.length - 1;
}

/** Zona que ocupa una cosa, en casillas (puede tener decimales). Sirve para elegirla con el mouse. */
export function thingBox(t: Thing): TRect {
  const stand = (w: number, h: number) => ({ x: t.x + 0.5 - w / 2, y: t.y + 1 - h, w, h });
  const sprites = propSprites();
  switch (t.kind) {
    case "mover":
      return { x: t.x, y: t.y, w: t.w ?? 4, h: 1 };
    case "start":
      return stand(1, 1.75);
    case "goal":
      return stand(2, 2.5);
    case "lamp":
      return stand(1, 2.25);
    case "vine":
    case "chain":
      return { x: t.x, y: t.y, w: 1, h: t.len ?? 1 };
    case "hanging":
      return { x: t.x, y: t.y, w: 1, h: (t.len ?? 3) + 1 };
    case "neon":
      return stand(((t.text?.length || 6) * 4 + 8) / 8, 1.6);
    case "drone":
      return { x: t.x - 0.3, y: t.y, w: 1.6, h: 1 };
    case "guard":
      return stand(1.4, 1.5);
    case "sign":
    case "traffic":
    case "car":
    case "mailbox":
    case "barrel":
    case "tv":
    case "bench":
    case "teddy":
    case "rubble":
    case "antenna":
      return stand(sprites[t.kind].w / 8, sprites[t.kind].h / 8);
    default:
      return { x: t.x, y: t.y, w: 1, h: 1 };
  }
}

/** La cosa más chica bajo un punto (en casillas con decimales), o -1. */
export function thingAt(doc: LevelDoc, p: Feet): number {
  let best = -1;
  let size = Infinity;
  doc.things.forEach((t, i) => {
    const b = thingBox(t);
    if (inside(b, p) && b.w * b.h <= size) {
      best = i;
      size = b.w * b.h;
    }
  });
  return best;
}

export function copyArea(doc: LevelDoc, area: TRect): Clip {
  const r = clipRect(doc, area);
  return {
    w: r.w,
    h: r.h,
    map: doc.map.slice(r.y, r.y + r.h).map((row) => row.slice(r.x, r.x + r.w)),
    things: doc.things.filter((t) => inside(r, t)).map((t) => ({ ...t, x: t.x - r.x, y: t.y - r.y })),
  };
}

export function clearArea(doc: LevelDoc, area: TRect) {
  fill(doc, area, EMPTY);
  doc.things = doc.things.filter((t) => !inside(area, t));
}

/** Pega un trozo tapando lo que había. Inicio y salida se mudan; las luciérnagas de más no entran. */
export function paste(doc: LevelDoc, clip: Clip, at: Feet) {
  clearArea(doc, { ...at, w: clip.w, h: clip.h });
  const w = doc.map[0].length;
  clip.map.forEach((row, i) => {
    const y = at.y + i;
    if (y < 0 || y >= doc.map.length) return;
    const from = Math.max(0, -at.x);
    const part = row.slice(from, Math.max(from, w - at.x));
    const x = at.x + from;
    if (part) doc.map[y] = doc.map[y].slice(0, x) + part + doc.map[y].slice(x + part.length);
  });
  for (const t of clip.things) {
    const x = t.x + at.x;
    const y = t.y + at.y;
    if (x < 0 || y < 0 || x >= w || y >= doc.map.length) continue;
    const i = place(doc, { ...thingItem(t.kind), defaults: undefined }, { x, y });
    if (typeof i === "number") doc.things[i] = { ...t, x, y };
  }
}

/** Una sala ya dibujada del juego, lista para pegar. */
export function clipFromRoom(room: Chunk): Clip {
  const w = Math.max(...room.rows.map((r) => r.length));
  const rows = room.rows.map((r) => r.padEnd(w, EMPTY));
  const kinds: Record<string, ThingKind> = { P: "start", F: "lamp", G: "goal", "*": "firefly", S: "spring", O: "orb" };
  const things: Thing[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => kinds[ch] && things.push({ kind: kinds[ch], x, y })));
  mapRuns(rows, "M").forEach((m, i) => things.push({ kind: "mover", x: m.x, y: m.y, w: m.w, axis: "x", amp: 3, period: 3, phase: 0, ...room.moves?.[i] }));
  return { w, h: rows.length, map: rows.map((r) => r.replace(/@/g, "#").replace(/[PFG*SOM ]/g, EMPTY)), things };
}

export type Side = "left" | "right" | "top" | "bottom";

/** Agrega (o quita, con `n` negativo) filas o columnas de un lado. Devuelve si se pudo. */
export function resize(doc: LevelDoc, side: Side, n: number): boolean {
  const w = doc.map[0].length;
  const h = doc.map.length;
  const wide = side === "left" || side === "right";
  const size = (wide ? w : h) + n;
  if (size < (wide ? LIMITS.minW : LIMITS.minH) || size > (wide ? LIMITS.maxW : LIMITS.maxH)) return false;
  // las filas nuevas repiten el borde, así las paredes y el piso siguen
  if (wide) doc.map = doc.map.map((r) => (side === "left" ? (n > 0 ? r[0].repeat(n) + r : r.slice(-n)) : n > 0 ? r + r[w - 1].repeat(n) : r.slice(0, n)));
  else if (n > 0) {
    const extra = Array.from({ length: n }, () => doc.map[side === "top" ? 0 : h - 1]);
    doc.map = side === "top" ? [...extra, ...doc.map] : [...doc.map, ...extra];
  } else doc.map = side === "top" ? doc.map.slice(-n) : doc.map.slice(0, n);
  const dx = side === "left" ? n : 0;
  const dy = side === "top" ? n : 0;
  const area = { x: 0, y: 0, w: doc.map[0].length, h: doc.map.length };
  doc.things = doc.things.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy })).filter((t) => inside(area, t));
  return true;
}
