import type { Gadgets } from "@/game/gadgets";
import { TILE } from "@/game/levelTypes";
import { keptCanvas } from "@/game/keptCanvas";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { Theme } from "@/game/themes";
import { hash } from "@/game/themes/kit";

/** Dibujo y luz de los elementos del mapa: resortes, recargas, losas, hollín y viento. */

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function visible(x: number, y: number, camX: number, camY: number, w: number, h: number) {
  return x > camX - 16 && x < camX + w + 16 && y > camY - 16 && y < camY + h + 16;
}

/** Resorte: base de hierro, espiral y plato. Se aplasta cuando lo pisás. */
export function drawSprings(g: CanvasRenderingContext2D, gd: Gadgets, camX: number, camY: number, w: number, h: number, theme: Theme) {
  const [plate, under] = theme.skin.spring;
  for (const s of gd.springs) {
    if (!visible(s.x, s.y, camX, camY, w, h)) continue;
    const x = s.x - camX;
    const by = s.y + TILE - camY;
    const lift = s.squash > 0 ? Math.round(Math.sin(s.squash * 9) * 3 * s.squash) : 0;
    const coil = Math.max(1, 3 + lift);
    px(g, x, by - 1, PAL.metalDark, TILE, 1);
    for (let i = 0; i < coil; i++) px(g, x + 2 + (i % 2), by - 2 - i, i % 2 ? PAL.metal : PAL.metalLight, 4, 1);
    const top = by - 2 - coil;
    if (theme.id === "forest") {
      // hongo trampolín
      px(g, x, by - 1 - coil, PAL.void, TILE, 1 + coil);
      px(g, x + 3, by - 1 - coil, PAL.bone, 2, 1 + coil);
      px(g, x - 2, top, under, TILE + 4, 2);
      px(g, x - 1, top - 1, plate, TILE + 2, 1);
      px(g, x + 1, top - 2, plate, TILE - 2, 1);
      px(g, x + 1, top, PAL.bone, 1, 1);
      px(g, x + 5, top - 1, PAL.bone, 2, 1);
      continue;
    }
    px(g, x, top, plate, TILE, 1);
    px(g, x + 1, top + 1, under, TILE - 2, 1);
  }
}

/** Recarga de luz: un rombo que gira. Usado, queda como contorno hasta que vuelve. */
export function drawOrbs(g: CanvasRenderingContext2D, gd: Gadgets, camX: number, camY: number, w: number, h: number, t: number) {
  for (const o of gd.orbs) {
    if (!visible(o.x, o.y, camX, camY, w, h)) continue;
    const x = Math.round(o.x - camX);
    const y = Math.round(o.y - camY + Math.sin(t * 3 + o.x) * 1.5);
    if (o.cool > 0) {
      if (o.cool < 0.4 && Math.floor(t * 20) % 2) continue;
      px(g, x, y - 3, PAL.sparkDark);
      px(g, x - 3, y, PAL.sparkDark);
      px(g, x + 3, y, PAL.sparkDark);
      px(g, x, y + 3, PAL.sparkDark);
      continue;
    }
    const spin = Math.floor(t * 6) % 4;
    const half = spin === 1 || spin === 3 ? 1 : 2;
    for (let i = -3; i <= 3; i++) {
      const span = Math.max(0, half - Math.abs(i) + 1);
      px(g, x - span, y + i, i === 0 ? PAL.bone : PAL.sparkLight, span * 2 + 1, 1);
    }
    px(g, x - 1, y - 1, PAL.bone);
  }
}

/** Losa: hormigón agrietado que tiembla antes de caer. */
export function drawCrumbles(g: CanvasRenderingContext2D, gd: Gadgets, camX: number, camY: number, w: number, h: number, t: number, theme: Theme) {
  const [top, mid, low] = theme.skin.crumble;
  for (const c of gd.crumbles) {
    if (c.state === 2) continue;
    const wx = c.tx * TILE;
    const wy = c.ty * TILE;
    if (!visible(wx, wy, camX, camY, w, h)) continue;
    const shake = c.state === 1 ? Math.round(Math.sin(t * 70 + c.tx) * 1) : 0;
    const x = wx - camX + shake;
    const y = wy - camY;
    px(g, x, y, top, TILE, 1);
    px(g, x, y + 1, mid, TILE, TILE - 2);
    px(g, x, y + TILE - 1, low, TILE, 1);
    px(g, x + 2 + Math.floor(hash(c.tx, c.ty) * 3), y + 1, PAL.deep, 1, 3);
    px(g, x + 3 + Math.floor(hash(c.tx, c.ty) * 3), y + 4, PAL.deep, 1, 3);
    px(g, x, y, PAL.void, 1, TILE);
  }
}

/** El humo de cada casilla de hollín, y en qué momento de su movimiento se pintó. */
type Soot = { art: HTMLCanvasElement; painted: string[] };
const sootOf = new WeakMap<Gadgets, Soot>();

/** Pinta el humo de las casillas pedidas que ya cambió. Se mueve unas pocas veces por segundo: en el medio se copia. */
function puffSoot(gd: Gadgets, list: number[], t: number, [haze, dim, black]: readonly string[]): HTMLCanvasElement {
  let soot = sootOf.get(gd);
  if (!soot) sootOf.set(gd, (soot = { art: keptCanvas(TILE, TILE * gd.curtains.length), painted: [] }));
  const own = soot.art.getContext("2d")!;
  const [sx, sy] = [Math.floor(t * 3), Math.floor(t * 5)];
  const now = `${sx},${sy}`;
  for (const n of list) {
    if (soot.painted[n] === now) continue;
    soot.painted[n] = now;
    const c = gd.curtains[n];
    px(own, 0, n * TILE, black, TILE, TILE);
    for (let j = 0; j < TILE; j++) {
      for (let i = 0; i < TILE; i++) {
        const v = hash(c.tx * TILE + i + sx, c.ty * TILE + j - sy);
        if (v > 0.35) px(own, i, n * TILE + j, v > 0.7 ? haze : dim);
      }
    }
  }
  return soot.art;
}

/** Cortina de hollín: humo espeso que se mueve. Abierta, solo deja unas motas. */
export function drawCurtains(g: CanvasRenderingContext2D, gd: Gadgets, camX: number, camY: number, w: number, h: number, t: number, theme: Theme) {
  const [haze, , , glint] = theme.skin.curtain;
  const shown = gd.curtains.flatMap((c, n) => (visible(c.tx * TILE, c.ty * TILE, camX, camY, w, h) ? [n] : []));
  if (!shown.length) return;
  const soot = puffSoot(gd, shown.filter((n) => gd.curtains[n].open <= 0), t, theme.skin.curtain);
  for (const n of shown) {
    const c = gd.curtains[n];
    const x = c.tx * TILE - camX;
    const y = c.ty * TILE - camY;
    if (c.open > 0) {
      if (Math.floor(t * 8 + c.tx) % 3 === 0) px(g, x + Math.floor(hash(c.tx, Math.floor(t * 4)) * 8), y + Math.floor(hash(c.ty, Math.floor(t * 5)) * 8), haze);
      continue;
    }
    g.drawImage(soot, 0, n * TILE, TILE, TILE, x, y, TILE, TILE);
    if (Math.floor(t * 3 + c.tx + c.ty) % 5 === 0) px(g, x + 3, y + 3, glint);
  }
}

/** Corrientes de aire: rayitas de polvo que viajan. Se dibujan arriba de la oscuridad. */
export function drawWind(g: CanvasRenderingContext2D, gd: Gadgets, camX: number, camY: number, w: number, h: number, t: number) {
  const tx0 = Math.max(0, Math.floor(camX / TILE));
  const tx1 = Math.min(gd.w - 1, Math.ceil((camX + w) / TILE));
  const rows = gd.wind.length / gd.w;
  const ty0 = Math.max(0, Math.floor(camY / TILE));
  const ty1 = Math.min(rows - 1, Math.ceil((camY + h) / TILE));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      let v = gd.wind[ty * gd.w + tx];
      if (!v || (v > 1 && !gd.turn)) continue;
      if (v > 1 && gd.turn < 0) v = 5 - v;
      const seed = hash(tx, ty);
      if (seed > 0.45) continue;
      const k = (t * 1.6 + seed * 7) % 1;
      const x = tx * TILE - camX;
      const y = ty * TILE - camY;
      const color = seed < 0.12 ? PAL.ash : PAL.ashDark;
      if (v === 1) px(g, x + Math.floor(seed * 8), y + TILE - k * TILE * 2, color, 1, 2);
      else if (v === 2) px(g, x + TILE - k * TILE * 2, y + Math.floor(seed * 8), color, 3, 1);
      else px(g, x + k * TILE * 2, y + Math.floor(seed * 8), color, 3, 1);
    }
  }
}

export function gadgetLights(gd: Gadgets, t: number): Light[] {
  const out: Light[] = [];
  for (const o of gd.orbs) if (o.cool <= 0) out.push({ x: o.x, y: o.y, r: 20 + Math.sin(t * 4 + o.x) * 2, a: 0.7, tint: "spark" });
  for (const s of gd.springs) out.push({ x: s.x + 4, y: s.y + 4, r: 12 + s.squash * 20, a: 0.45, tint: "ember" });
  return out;
}
