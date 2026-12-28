import { machineLights, wholeMachine, type MachineState } from "@/game/machine/machineArt";
import { DRAINS } from "@/game/decor/drains";
import { poolAt, type Water } from "@/game/water/water";
import { podX, treeOf } from "@/game/nature/pods";
import { AVENUE, deadLamp, ringing } from "@/game/decor/avenue";
import { avenueArt, isAvenueArt } from "@/game/decor/avenueArt";
import { SITES, SITE_LIGHTS, isSiteArt, siteArt } from "@/game/decor/sites";
import { CITY } from "@/game/decor/city";
import { FOREST } from "@/game/decor/forest";
import { drawKeepsake, keepsakeLight } from "@/game/decor/keepsakes";
import { dot, flickers, rand, sway, type Draw, type Frame, type Prop } from "@/game/decor/kit";
import { WILD } from "@/game/decor/wild";
import { REMAINS, dying } from "@/game/decor/remains";
import { REMAIN_ART, remainArt, type RemainArt } from "@/game/decor/remainsArt";
import { RUINS, trafficLight } from "@/game/decor/ruins";
import { isRole, specOf, type KindOf } from "@/game/elements";
import { T_ONEWAY, T_SOLID, TILE, cellAt, type Grid, type PropDef } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";
import { propSprites } from "@/game/propSprites";

export type { Frame, Prop } from "@/game/decor/kit";

/**
 * Decoración y efectos. No cambian las mecánicas: todo es dibujo y luz calculados a partir del reloj
 * del nivel, para no guardar partículas. Cada tipo del registro tiene su dibujo en estas tablas; si
 * falta uno, no compila.
 */

const elsewhere: Draw = () => undefined;

const DECOR: Record<KindOf<"decor">, Draw> = {
  ...RUINS,
  ...REMAINS,
  ...AVENUE,
  ...SITES,
  ...CITY,
  ...FOREST,
  ...DRAINS,
  keepsake: drawKeepsake,
  // las cápsulas tienen estado propio: las dibuja tubesDraw.ts
  tube: elsewhere,
  // los personajes también: cast/
  d33: elsewhere,
  folk: elsewhere,
  note: elsewhere,
  cage: elsewhere,
  // la laptop y las memorias, en logbook/
  laptop: elsewhere,
  disc: elsewhere,
  tape: elsewhere,
  // y estos, su archivo en nature/
  tallgrass: elsewhere,
  birds: elsewhere,
  litter: elsewhere,
  butterfly: elsewhere,
  cat: elsewhere,
  bat: elsewhere,
  frog: elsewhere,
  ...WILD,
};

const MAX_FALL = 40;
/** Lo que gotea termina en la superficie si abajo hay agua. */
function untilWater(d: PropDef, fall: number, water?: Water): number {
  const pool = water && poolAt(water, d.x * TILE + 4, d.y * TILE + fall);
  return pool ? Math.max(1, pool.surface - d.y * TILE) : fall;
}

const STEAM_RISE = 40;

export function createProps(defs: (PropDef & { dim?: boolean })[] | undefined, grid: Grid, water?: Water): Prop[] {
  return (defs ?? []).map((d) => {
    let drop = 0;
    if (d.kind === "drip" || d.kind === "trickle") {
      while (drop < MAX_FALL && d.y + drop + 1 < grid.h && ![T_SOLID, T_ONEWAY].includes(cellAt(grid, d.x, d.y + drop + 1)) && cellAt(grid, d.x, d.y + drop) !== T_SOLID) drop++;
    }
    const hangs = specOf(d.kind).anchor === "hang";
    return { ...d, px: d.x * TILE + TILE / 2, py: hangs ? d.y * TILE : (d.y + 1) * TILE, fall: untilWater(d, (drop + 1) * TILE - 1, water), seed: rand(d.x * 3.7 + d.y * 9.1) * 10, bend: 0, vel: 0, cool: 0, wear: 0, lost: 0, touched: false, zap: 0, load: 0, limp: 0 };
  });
}

const inView = (f: Frame, p: Prop, pad = 70) => p.px > f.camX - pad - (p.w ?? 0) * TILE && p.px < f.camX + f.w + pad + (p.w ?? 0) * TILE && p.py > f.camY - 90 - (p.h ?? 0) * TILE && p.py < f.camY + f.h + 340;

/** Dibujo quieto de lo que puede perder partes. */
export function spriteOf(p: Prop): Sprite | null {
  if (Object.hasOwn(REMAIN_ART, p.kind)) return remainArt(p.kind as RemainArt);
  if (isAvenueArt(p.kind)) return avenueArt(p.kind);
  if (isSiteArt(p.kind)) return siteArt(p.kind);
  const art = propSprites() as Partial<Record<Prop["kind"], Sprite>>;
  return art[p.kind] ?? null;
}

/** Detrás del robot. */
export function drawProps(f: Frame, props: Prop[]) {
  for (const p of props) if (isRole(p.kind, "decor") && inView(f, p)) DECOR[p.kind](f, p, Math.round(p.px - f.camX), Math.round(p.py - f.camY));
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
    } else {
      const at = apart(f, x, y);
      dot(f.g, at.x, at.y, i % 3 ? PAL.ashDark : PAL.ash);
    }
  }
}

/** Lo que flota le abre paso al robot. */
function apart(f: Frame, x: number, y: number) {
  const dx = x - (f.hero.x - f.camX);
  const dy = y - (f.hero.y - f.camY);
  const d = Math.hypot(dx, dy) || 1;
  const push = Math.max(0, 30 - d) * 0.7;
  return { x: x + (dx / d) * push, y: y + (dy / d) * push };
}

const EFFECTS: Record<KindOf<"effect">, Draw> = {
  glow: () => undefined,
  embers: (f, p) => drawArea(f, p, true),
  ash: (f, p) => drawArea(f, p, false),
  drip: (f, p, x, y) => {
    const { g, t } = f;
    const k = (t * 0.55 + p.seed) % 1;
    const wait = 0.45;
    if (k < wait) return dot(g, x, y, PAL.spark, 1, k > wait * 0.6 ? 2 : 1);
    const drop = ((k - wait) / 0.55) ** 2 * 320;
    if (drop < p.fall) dot(g, x, y + drop, PAL.sparkLight, 1, 2);
    else if (drop < p.fall + 90) {
      const s = (drop - p.fall) / 90;
      for (const side of [-1, 1]) dot(g, x + side * (1 + s * 3), y + p.fall - 1 - Math.sin(s * Math.PI) * 3, PAL.spark);
    }
  },
  trickle: (f, p, x, y) => {
    const { g, t } = f;
    // gotas sueltas de distinto largo: un hilo parejo parecería un rayo
    for (let i = 0; i < p.fall / 13; i++) {
      const at = (rand(i + p.seed) * p.fall + t * (75 + rand(i + 7) * 45)) % p.fall;
      if (y + at < -8 || y + at > f.h) continue;
      const bright = rand(i + 3) > 0.85;
      dot(g, x - 1 + Math.floor(rand(i + 11) * 3), y + at, bright ? PAL.waterLight : PAL.sparkDark, 1, Math.min(p.fall - at, 2 + rand(i + 5) * 5));
    }
    const k = (t * 2.2 + p.seed) % 1;
    for (const s of [-1, 1]) dot(g, x + s * (1 + k * 4), y + p.fall - Math.sin(k * Math.PI) * 3, PAL.spark);
  },
  steam: (f, p, x, y) => {
    for (let i = 0; i < 9; i++) {
      const k = (f.t * 0.6 + i / 9 + p.seed) % 1;
      dot(f.g, x - 1 + Math.sin(k * 5 + i * 2 + f.t) * k * 7, y - k * STEAM_RISE, k < 0.5 ? PAL.ash : PAL.ashDark, k < 0.4 ? 1 : 2, k < 0.4 ? 1 : 2);
    }
  },
  sparks: (f, p, x, y) => {
    const beat = (f.t + p.seed) / 1.7;
    const age = (beat % 1) * 1.7;
    if (age > 0.7) return;
    for (let i = 0; i < 9; i++) {
      const a = rand(i + Math.floor(beat) * 13) * Math.PI * 2;
      const v = 20 + rand(i + 5 + Math.floor(beat) * 7) * 45;
      if (age < 0.35 + rand(i) * 0.35) dot(f.g, x + Math.cos(a) * v * age, y - 4 + Math.sin(a) * v * age + 90 * age * age, i % 3 ? PAL.sparkLight : PAL.bone);
    }
  },
  spores: (f, p, x, y) => {
    const w = (p.w ?? 16) * TILE;
    const h = (p.h ?? 10) * TILE;
    const n = NEON[p.tint ?? "life"];
    for (let i = 0; i < Math.min(60, Math.ceil((w * h) / 520)); i++) {
      const k = (f.t * (0.03 + rand(i) * 0.04) + rand(i + 40)) % 1;
      const glow = Math.sin(f.t * (0.8 + rand(i + 9)) + i * 2);
      if (glow < -0.5) continue;
      const at = apart(f, x - TILE / 2 + ((rand(i + 80) * w + Math.sin(f.t * 0.5 + i) * 12 + w) % w), y - k * h + Math.sin(f.t * 0.7 + i) * 4);
      dot(f.g, at.x, at.y, glow > 0.6 ? n[2] : n[1]);
    }
  },
  blast: (f, p, x, y) => {
    for (let k = 0; k < 2; k++) {
      const { age, bx, by } = blastAt(p, f.t + k * 0.8, x, y);
      if (age > 0.7) continue;
      const r = 4 + age * 34;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + k;
        const d = r * (0.6 + rand(i + k) * 0.5);
        dot(f.g, bx + Math.cos(a) * d, by + Math.sin(a) * d, age < 0.2 ? NEON.gold[3] : age < 0.42 ? NEON.ember[2] : PAL.emberDark, age < 0.35 ? 3 : 2, age < 0.35 ? 3 : 2);
      }
      if (age < 0.12) for (let j = -7; j <= 7; j++) dot(f.g, bx - (7 - Math.abs(j)), by + j, NEON.gold[3], (7 - Math.abs(j)) * 2, 1);
    }
  },
};

/** Dónde y cuándo estalla: cambia de lugar en cada vuelta. */
function blastAt(p: Prop, t: number, x: number, y: number) {
  const beat = (t + p.seed) / 1.6;
  const n = Math.floor(beat);
  return { age: (beat % 1) * 1.6, bx: x - TILE / 2 + rand(n * 3 + p.seed) * (p.w ?? 14) * TILE, by: y - rand(n * 5 + p.seed + 2) * (p.h ?? 10) * TILE };
}

/** Por encima de la oscuridad, como el viento y las chispas. */
export function drawEffects(f: Frame, props: Prop[]) {
  for (const p of props) if (isRole(p.kind, "effect") && inView(f, p)) EFFECTS[p.kind](f, p, p.px - f.camX, p.py - f.camY);
}

/** Tope de luz de los restos: por debajo de lo que despierta a una planta. */
const DIM = 0.3;

const WHOLE = wholeMachine();
export function propLights(props: Prop[], t: number, machine?: MachineState): Light[] {
  const out: Light[] = [];
  for (const p of props) {
    const at = (r: number, a: number, tint: Light["tint"], dy = 0, dx = 0) => out.push({ x: p.px + dx, y: p.py + dy, r, a: p.dim ? Math.min(DIM, a) : a, tint });
    if (p.zap > 0 && rand(Math.floor(t * 30)) > 0.35) at(24, p.zap * 0.7, "spark", specOf(p.kind).anchor === "hang" ? (p.len ?? 1) * TILE + 8 : -10);
    const lit = SITE_LIGHTS[p.kind]?.(p, t);
    if (lit) at(...lit);
    switch (p.kind) {
      case "traffic": {
        const on = trafficLight(p, t);
        if (on) at(17, 0.55, on.row === 0 ? "rose" : on.row === 1 ? "gold" : "life", -24 + on.row * 4);
        break;
      }
      case "tree":
        // cada vaina alumbra lo que tiene
        if (p.load > 0) treeOf(p).pods.forEach((q, i) => {
          const charge = p.pods?.[i] ?? p.load * 0.6;
          at(9 + charge * (q.shape.length > 4 ? 22 : 14), 0.3 + charge * 0.5, "spark", q.y + 2, podX(p, q));
        });
        break;
      case "lamppost":
        if (p.load > 0) for (const dx of [-8, 8]) at((34 + Math.sin(t * 2 + dx)) * p.load, 0.75, "gold", -40, dx);
        break;
      case "phone":
        at(ringing(p, t) ? 24 : 10, ringing(p, t) ? 0.6 : 0.35, "ember", -18);
        break;
      case "bus":
        if (!p.dim && deadLamp(p, t)) at(20, 0.45, "ember", -30, p.flip ? -31 : 31);
        break;
      case "tv":
        at(20 + rand(Math.floor(t * 12)) * 4, 0.5, "spark", -8);
        break;
      case "antenna":
        if (Math.sin(t * 2.4 + p.seed) > 0.5) at(12, 0.5, "rose", -20);
        break;
      case "neon":
        if (flickers(p, t)) at(30, 0.6, p.tint ?? "rose", -6);
        break;
      case "hanging": {
        const len = (p.len ?? 4) * TILE;
        if (flickers(p, t)) at(40, 0.7, "gold", len + 8, sway(p, t) * len);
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
      case "brokenNeon":
        if (dying(p, t)) at(30, 0.5, p.tint ?? "rose", (p.len ?? 1) * TILE + 8);
        break;
      case "vending":
        if (dying(p, t)) at(20, 0.4, "spark", -16);
        break;
      case "screens":
        if (dying(p, t)) at(20 + rand(Math.floor(t * 14)) * 4, 0.4, "spark", -10);
        break;
      case "console":
        at(22, 0.45, p.tint ?? "spark", -10);
        break;
      case "reactor":
        at(64 + Math.sin(t * 3) * 4, 0.9, p.tint ?? "gold", -24);
        break;
      case "holo":
        at(26, 0.5, p.tint ?? "rose", -15);
        break;
      case "rack":
        at(18, 0.35, "spark", -12);
        break;
      case "glowtree": {
        const h = (p.h ?? 10) * TILE;
        const beat = Math.sin(t * 1.6 + p.seed) * 3;
        at(46 + beat, 0.75, p.tint ?? "spark", -h + 8);
        at(34 - beat, 0.6, p.tint ?? "spark", -h + 14, -18);
        at(34 + beat, 0.6, p.tint ?? "spark", -h + 14, 18);
        break;
      }
      case "campfire":
        at(p.blink ? 46 + Math.sin(t * 9) * 3 : 9, p.blink ? 0.85 : 0.35, "ember", -6);
        break;
      case "keepsake": {
        const l = keepsakeLight(p);
        at(l.r, l.a, l.tint, l.up);
        break;
      }
      case "radio":
        at(14, 0.4, "life", -6);
        break;
      case "mural":
        at(34, 0.5, "gold", -14);
        break;
      case "machine":
        out.push(...machineLights(p.px, p.py, t, machine ?? WHOLE));
        break;
      case "blast": {
        const { age, bx, by } = blastAt(p, t, p.px, p.py);
        if (age < 0.5) out.push({ x: bx, y: by, r: 70, a: 0.9 * (1 - age * 2), tint: "ember" });
        break;
      }
      case "spores":
        at(Math.min(60, 12 + (p.w ?? 16) * 2.4), 0.2, p.tint ?? "life", -((p.h ?? 10) * TILE) / 2, ((p.w ?? 16) * TILE) / 2);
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

/** En la ciudad las máquinas son lisas y blancas; en otro lado, las viejas y oxidadas. */
