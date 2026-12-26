import { EMPTY, LIMITS, mapRuns, type LevelDoc, type Thing, type ThingKind } from "@/game/levelDoc";
import type { Chunk } from "@/game/compose";
import type { Feet, TRect } from "@/game/levelTypes";
import { specOf } from "@/game/elements";

/** Cambios sobre un nivel, sin pantalla: pintar, borrar, copiar, pegar y cambiar el tamaño. */

/** Trozo de nivel copiado. Las posiciones son relativas a su esquina. */
export type Clip = { w: number; h: number; map: string[]; things: Thing[] };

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
export function place(doc: LevelDoc, thing: Thing): number | string {
  const { limit, label } = specOf(thing.kind);
  const same = doc.things.findIndex((t) => t.kind === thing.kind && (limit === 1 || (t.x === thing.x && t.y === thing.y)));
  if (same >= 0) {
    doc.things[same] = { ...doc.things[same], x: thing.x, y: thing.y };
    return same;
  }
  if (limit && doc.things.filter((t) => t.kind === thing.kind).length >= limit) return `${label}: ya hay ${limit}, el máximo por nivel. Mové una con Seleccionar.`;
  if (doc.things.length >= LIMITS.things) return "El nivel ya tiene demasiadas cosas.";
  doc.things.push(thing);
  return doc.things.length - 1;
}

/** Zona que ocupa una cosa, en casillas (puede tener decimales). Sirve para elegirla con el mouse. */
export function thingBox(t: Thing): TRect {
  const spec = specOf(t.kind);
  const own = (key: "w" | "h") => spec.role !== "effect" && spec.fields.some((f) => f.key === key);
  const w = own("w") ? (t.w ?? spec.size[0]) : spec.size[0];
  const h = own("h") ? (t.h ?? spec.size[1]) : spec.size[1];
  if (spec.anchor === "hang") return { x: t.x, y: t.y, w, h: t.len ?? h };
  // las zonas y las compuertas crecen desde su casilla; lo demás, desde su centro
  if (spec.anchor === "area") return { x: t.x, y: t.y, w, h };
  if (t.kind === "gate" || t.kind === "water" || t.kind === "rise") return { x: t.x, y: t.y + 1 - h, w, h };
  if (spec.anchor === "float") return { x: t.x + 0.5 - w / 2, y: t.y + 0.5 - h / 2, w, h };
  return { x: t.x + 0.5 - w / 2, y: t.y + 1 - h, w, h };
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
    place(doc, { ...t, x, y });
  }
}

/** Una sala ya dibujada del juego, lista para pegar. */
export function clipFromRoom(room: Chunk): Clip {
  const w = Math.max(...room.rows.map((r) => r.length));
  const rows = room.rows.map((r) => r.padEnd(w, EMPTY));
  const kinds: Record<string, ThingKind> = { P: "start", F: "lamp", G: "goal", "*": "firefly", S: "spring", O: "orb" };
  const things: Thing[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => kinds[ch] && things.push({ kind: kinds[ch], x, y })));
  mapRuns(rows, "M").forEach((m, i) => {
    const move = { axis: "x" as const, amp: 3, period: 3, phase: 0, ...room.moves?.[i] };
    things.push({ kind: "mover", x: m.x, y: m.y, w: m.w, ...move, phase: (move.phase / (Math.PI * 2)) % 1 });
  });
  things.push(...(room.things ?? []).map((t) => ({ ...t })));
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
