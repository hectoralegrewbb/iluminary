import { drawText, textWidth } from "@/game/font";
import { T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type PropDef } from "@/game/levelTypes";
import type { Foe } from "@/game/foes";
import type { Light } from "@/game/lighting";
import { PAL, TINT_COLOR } from "@/game/palette";
import { propSprites, type PropSprite } from "@/game/propSprites";

/**
 * Restos de la ciudad y efectos puestos a mano. No cambian las mecánicas: todo es dibujo y luz,
 * calculado a partir del reloj del nivel para no guardar partículas.
 */

export type Prop = PropDef & {
  /** Punto de apoyo en píxeles: centro abajo, o centro arriba si cuelga. */
  px: number;
  py: number;
  /** Caída de la gota hasta el piso, en píxeles. */
  fall: number;
  seed: number;
};

export type Frame = { g: CanvasRenderingContext2D; camX: number; camY: number; w: number; h: number; t: number };

const EFFECTS = new Set<PropDef["kind"]>(["drip", "steam", "sparks", "embers", "ash", "glow"]);
const HANGS = new Set<PropDef["kind"]>(["chain", "hanging", "drip"]);
const MAX_FALL = 40;
const STEAM_RISE = 40;

const dot = (g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export function createProps(defs: PropDef[] | undefined, grid: Grid): Prop[] {
  return (defs ?? []).map((d) => {
    let drop = 0;
    if (d.kind === "drip") {
      while (drop < MAX_FALL && d.y + drop + 1 < grid.h && ![T_SOLID, T_ONEWAY].includes(cellAt(grid, d.x, d.y + drop + 1)) && cellAt(grid, d.x, d.y + drop) !== T_SOLID) drop++;
    }
    return { ...d, px: d.x * TILE + TILE / 2, py: HANGS.has(d.kind) ? d.y * TILE : (d.y + 1) * TILE, fall: (drop + 1) * TILE - 1, seed: rand(d.x * 3.7 + d.y * 9.1) * 10 };
  });
}

function neonOn(p: Prop, t: number) {
  if (p.blink === false) return true;
  const k = (t * 0.9 + p.seed) % 5;
  return !(k < 0.08 || (k > 0.16 && k < 0.24) || (k > 2.4 && k < 2.46));
}

/** Ángulo suave de lo que cuelga, en píxeles por píxel de largo. */
const sway = (p: Prop, t: number) => Math.sin(t * 1.1 + p.seed) * 0.12;

function trafficLight(p: Prop, t: number): { row: number; color: string } | null {
  const k = (t + p.seed) % 7;
  if (k < 2.6) return { row: 0, color: PAL.rose };
  if (k < 3.4) return Math.floor(k * 5) % 2 ? { row: 1, color: PAL.gold } : null;
  return k < 6.6 ? { row: 2, color: PAL.leaf } : null;
}

const SPRITE_OF: Partial<Record<PropDef["kind"], PropSprite>> = {
  sign: "sign", traffic: "traffic", car: "car", mailbox: "mailbox", barrel: "barrel", tv: "tv", bench: "bench", teddy: "teddy", rubble: "rubble", antenna: "antenna",
};

function drawDecor(f: Frame, p: Prop) {
  const { g, t } = f;
  const x = Math.round(p.px - f.camX);
  const y = Math.round(p.py - f.camY);
  const id = SPRITE_OF[p.kind];
  if (id) {
    const s = propSprites()[id];
    const left = x - Math.floor(s.w / 2);
    const top = y - s.h;
    g.drawImage(p.flip ? s.left : s.right, left, top);
    if (p.kind === "traffic") {
      const on = trafficLight(p, t);
      if (on) dot(g, left + 3, top + 2 + on.row * 4, on.color, 3, 3);
    } else if (p.kind === "tv") {
      const sx = left + (p.flip ? s.w - 9 : 3);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) dot(g, sx + i, top + 7 + j, [PAL.sparkDark, PAL.spark, PAL.sparkLight, PAL.night][Math.floor(rand(i + j * 7 + Math.floor(t * 12) * 3.3) * 4)]);
    } else if (p.kind === "antenna" && Math.sin(t * 2.4 + p.seed) > 0.5) dot(g, left + 7, top, PAL.rose);
    return;
  }
  if (p.kind === "neon") {
    const text = (p.text || "KIOSCO").toUpperCase();
    const w = textWidth(text) + 8;
    const left = x - Math.floor(w / 2);
    const on = neonOn(p, t);
    dot(g, left, y - 13, PAL.void, w, 13);
    dot(g, left + 1, y - 12, PAL.night, w - 2, 11);
    const color = on ? TINT_COLOR[p.tint ?? "rose"] : PAL.stoneLight;
    dot(g, left + 1, y - 12, color, w - 2, 1);
    dot(g, left + 1, y - 2, color, w - 2, 1);
    drawText(g, text, left + 4, y - 10, color);
    return;
  }
  const len = (p.len ?? 4) * TILE;
  const k = sway(p, t);
  if (p.kind === "chain") {
    for (let i = 0; i < len; i++) if (i % 4 !== 3) dot(g, x + (i % 4 === 1 ? -1 : 0) + k * i * (i / len), y + i, i % 4 === 1 ? PAL.metal : PAL.metalDark, i % 4 === 1 ? 3 : 1);
    dot(g, x - 1 + k * len, y + len, PAL.rust, 3, 2);
  } else {
    for (let i = 0; i < len; i++) dot(g, x + k * i * (i / len), y + i, PAL.metalDark);
    const s = propSprites().shade;
    const bx = Math.round(x + k * len);
    g.drawImage(s.right, bx - 4, y + len - 1);
    dot(g, bx - 1, y + len + 5, neonOn(p, t) ? PAL.emberHot : PAL.goldDark, 3, 1);
  }
}

const inView = (f: Frame, p: Prop, pad = 60) => p.px > f.camX - pad - (p.w ?? 0) * TILE && p.px < f.camX + f.w + pad + (p.w ?? 0) * TILE && p.py > f.camY - 90 - (p.h ?? 0) * TILE && p.py < f.camY + f.h + 340;

/** Restos de la ciudad: detrás del robot. */
export function drawProps(f: Frame, props: Prop[]) {
  for (const p of props) if (!EFFECTS.has(p.kind) && inView(f, p)) drawDecor(f, p);
}

/** Zona de brasas o ceniza: la casilla es la esquina de abajo a la izquierda. */
function drawArea(f: Frame, p: Prop, up: boolean) {
  const w = (p.w ?? 10) * TILE;
  const h = (p.h ?? 8) * TILE;
  const n = Math.min(80, Math.ceil((w * h) / 700));
  const x0 = p.px - TILE / 2 - f.camX;
  const y1 = p.py - f.camY;
  for (let i = 0; i < n; i++) {
    const speed = up ? 0.12 + rand(i) * 0.15 : 0.05 + rand(i) * 0.06;
    const k = (f.t * speed + rand(i + 40)) % 1;
    const drift = Math.sin(f.t * 0.9 + i) * 5;
    const x = x0 + ((rand(i + 80) * w + drift + w) % w);
    const y = up ? y1 - k * h : y1 - h + k * h;
    if (up) {
      if (k < 0.9 || Math.floor(f.t * 12 + i) % 2) dot(f.g, x, y, k > 0.6 ? PAL.emberDark : i % 3 ? PAL.ember : PAL.emberLight);
    } else dot(f.g, x, y, i % 3 ? PAL.ashDark : PAL.ash);
  }
}

/** Efectos: por encima de la oscuridad, como el viento y las chispas. */
export function drawEffects(f: Frame, props: Prop[]) {
  const { g, t } = f;
  for (const p of props) {
    if (!EFFECTS.has(p.kind) || !inView(f, p)) continue;
    const x = p.px - f.camX;
    const y = p.py - f.camY;
    if (p.kind === "drip") {
      const k = (t * 0.55 + p.seed) % 1;
      const wait = 0.45;
      if (k < wait) dot(g, x, y, PAL.spark, 1, k > wait * 0.6 ? 2 : 1);
      else {
        const drop = ((k - wait) / 0.55) ** 2 * 320;
        if (drop < p.fall) dot(g, x, y + drop, PAL.sparkLight, 1, 2);
        else if (drop < p.fall + 90) {
          const s = (drop - p.fall) / 90;
          dot(g, x - 1 - s * 3, y + p.fall - 1 - Math.sin(s * Math.PI) * 3, PAL.spark);
          dot(g, x + 1 + s * 3, y + p.fall - 1 - Math.sin(s * Math.PI) * 3, PAL.spark);
        }
      }
    } else if (p.kind === "steam") {
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.6 + i / 9 + p.seed) % 1;
        dot(g, x - 1 + Math.sin(k * 5 + i * 2 + t) * k * 7, y - k * STEAM_RISE, k < 0.5 ? PAL.ash : PAL.ashDark, k < 0.4 ? 1 : 2, k < 0.4 ? 1 : 2);
      }
    } else if (p.kind === "sparks") {
      const beat = (t + p.seed) / 1.7;
      const age = (beat % 1) * 1.7;
      if (age > 0.7) continue;
      for (let i = 0; i < 9; i++) {
        const a = rand(i + Math.floor(beat) * 13) * Math.PI * 2;
        const v = 20 + rand(i + 5 + Math.floor(beat) * 7) * 45;
        if (age < 0.35 + rand(i) * 0.35) dot(g, x + Math.cos(a) * v * age, y - 4 + Math.sin(a) * v * age + 90 * age * age, i % 3 ? PAL.sparkLight : PAL.bone);
      }
    } else if (p.kind === "embers") drawArea(f, p, true);
    else if (p.kind === "ash") drawArea(f, p, false);
  }
}

export function propLights(props: Prop[], t: number): Light[] {
  const out: Light[] = [];
  for (const p of props) {
    const at = (r: number, a: number, tint: Light["tint"], dy = 0, dx = 0) => out.push({ x: p.px + dx, y: p.py + dy, r, a, tint });
    switch (p.kind) {
      case "traffic": {
        const on = trafficLight(p, t);
        if (on) at(17, 0.55, on.row === 0 ? "rose" : on.row === 1 ? "gold" : "life", -24 + on.row * 4);
        break;
      }
      case "tv":
        at(20 + rand(Math.floor(t * 12)) * 4, 0.5, "spark", -8);
        break;
      case "antenna":
        if (Math.sin(t * 2.4 + p.seed) > 0.5) at(12, 0.5, "rose", -20);
        break;
      case "neon":
        if (neonOn(p, t)) at(30, 0.6, p.tint ?? "rose", -6);
        break;
      case "hanging": {
        const len = (p.len ?? 4) * TILE;
        if (neonOn(p, t)) at(40, 0.7, "gold", len + 8, sway(p, t) * len);
        break;
      }
      case "sparks": {
        const age = ((t + p.seed) % 1.7) / 0.4;
        if (age < 1) at(26, 0.7 * (1 - age), "spark", -4);
        break;
      }
      case "embers":
        at(Math.min(44, 10 + (p.w ?? 10) * 3), 0.35 + Math.sin(t * 5) * 0.05, "ember", -4, ((p.w ?? 10) * TILE) / 2 - TILE / 2);
        break;
      case "glow": {
        const pulse = p.blink ? 0.75 + Math.sin(t * 2 + p.seed) * 0.25 : 1;
        at((p.r ?? 4) * TILE * pulse, 0.65, p.tint ?? "gold", -TILE / 2);
        break;
      }
    }
  }
  return out;
}

export function drawFoes(f: Frame, foes: Foe[]) {
  const art = propSprites();
  for (const e of foes) {
    const x = Math.round(e.x - f.camX);
    const y = Math.round(e.y - f.camY);
    if (x < -20 || y < -20 || x > f.w + 20 || y > f.h + 20) continue;
    const s = e.kind === "drone" ? (Math.floor(f.t * 20) % 2 ? art.droneA : art.droneB) : Math.floor(f.t * 6) % 2 ? art.guardA : art.guardB;
    f.g.drawImage(e.dir === 1 ? s.right : s.left, x - Math.floor(s.w / 2), e.kind === "drone" ? y - 4 : y - s.h);
  }
}

/** Ojo rojo: se ve venir aunque el robot no lo alumbre. */
export function foeLights(foes: Foe[], t: number): Light[] {
  return foes.map((e) => ({ x: e.x + (e.kind === "guard" ? e.dir * 3 : 0), y: e.kind === "guard" ? e.y - 6 : e.y, r: 19 + Math.sin(t * 6 + e.ox) * 1.5, a: 0.6, tint: "rose" as const }));
}

