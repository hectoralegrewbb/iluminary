import { flyerBody } from "@/game/cast/flyerArt";
import { dot } from "@/game/decor/kit";
import { enlarge } from "@/game/finale/enlarge";
import { createHeroArt, type HeroArt, type Stance, type Suit } from "@/game/hero/suit";
import { PAL, hexToRgb } from "@/game/palette";

/**
 * b10s y D33 de cerca. Salen del mismo dibujo del juego, con la apariencia que lleve puesta, pero
 * agrandados sin escalones, con volumen, contorno fino y ojos dibujados a ese tamaño.
 */

type G = CanvasRenderingContext2D;
export type Zoom = 3 | 6;
const PASSES: Record<Zoom, (2 | 3)[]> = { 3: [3], 6: [3, 2] };

const pack = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};
const INK = pack(PAL.void);
const SOLE = pack("#1d2032");
const SOLE_LIGHT = pack("#3a4060");

const shift = (c: number, k: number) => {
  const one = (at: number) => Math.max(0, Math.min(255, Math.round(((c >>> at) & 255) * k)));
  return ((255 << 24) | (one(16) << 16) | (one(8) << 8) | one(0)) >>> 0;
};

/** Afina el contorno, le da volumen a cada chapa y rellena lo que era un bloque negro, como los pies. */
function sculpt(src: HTMLCanvasElement, z: Zoom): HTMLCanvasElement {
  const c = enlarge(src, PASSES[z]);
  const g = c.getContext("2d")!;
  const { width: w, height: h } = c;
  const img = g.getImageData(0, 0, w, h);
  const d = new Uint32Array(img.data.buffer);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let n = 0; n < z - 2; n++) {
    const gone: number[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) === INK && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) gone.push(y * w + x);
    gone.forEach((i) => (d[i] = 0));
  }
  const was = d.slice();
  const old = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : was[y * w + x]);
  const dark = (x: number, y: number) => old(x, y) === INK || old(x, y) === 0;
  const far = Math.round(z * 0.75);
  const thick = Math.max(2, Math.round(z * 0.55));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = old(x, y);
      if (!p) continue;
      if (p === INK) {
        const deep = [[-thick, 0], [thick, 0], [0, -thick], [0, thick]].every(([dx, dy]) => old(x + dx, y + dy) === INK);
        if (deep) d[y * w + x] = old(x, y - thick - 1) === INK ? SOLE : SOLE_LIGHT;
        continue;
      }
      if (dark(x - 1, y - far) || dark(x - far, y - 1)) d[y * w + x] = shift(p, dark(x, y - 2) ? 1.3 : 1.14);
      else if (dark(x + 1, y + far) || dark(x + far, y + 1)) d[y * w + x] = shift(p, dark(x, y + 2) ? 0.66 : 0.82);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

const made = new Map<string, HTMLCanvasElement>();
function keep(key: string, make: () => HTMLCanvasElement) {
  let c = made.get(key);
  if (!c) {
    if (made.size > 40) made.clear();
    made.set(key, (c = make()));
  }
  return c;
}

/** El visor va en otro tono para que se note que es vidrio. */
const GLASS = "#0b1024";
type Visor = { x: number; y: number; w: number; h: number };
type Close = { art: HeroArt; visor: Visor; id: number };
const closes = new WeakMap<Suit, Close>();
let count = 0;
function closeOf(suit: Suit): Close {
  let c = closes.get(suit);
  if (!c) {
    const cells = suit.head.flatMap((r, y) => [...r].flatMap((ch, x) => ("veb".includes(ch) ? [{ x, y }] : [])));
    const [xs, ys] = [cells.map((k) => k.x), cells.map((k) => k.y)];
    const visor = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
    closes.set(suit, (c = { art: createHeroArt({ ...suit, colors: { ...suit.colors, v: GLASS } }), visor, id: count++ }));
  }
  return c;
}

export type Mood = "open" | "half" | "closed" | "happy" | "wide";
export type Look = { x: number; y: number };

/** Un ojo de luz dentro del vidrio: `lid` es cuánto baja el párpado. */
function drawEyeIn(g: G, box: { x: number; y: number; w: number; h: number }, z: number, mood: Mood, look: Look, light: number, [soft, strong]: [string, string]) {
  if (light < 0.04) return;
  const w = Math.round(z * (mood === "wide" ? 2.5 : 2.1));
  const h = Math.round(Math.min(box.h - 1, z * (mood === "wide" ? 1.9 : 1.6)));
  const cx = box.x + box.w * (0.5 + look.x * 0.26);
  const cy = box.y + box.h * 0.5 + look.y * Math.max(1, (box.h - h) / 2);
  g.save();
  g.beginPath();
  g.rect(Math.round(box.x), Math.round(box.y), Math.round(box.w), Math.round(box.h));
  g.clip();
  g.globalAlpha = 0.14 + light * 0.2;
  dot(g, cx - w, cy - h * 0.8, strong, w * 2, h * 1.6);
  g.globalAlpha = Math.min(1, 0.35 + light * 0.75);
  if (mood === "closed") dot(g, cx - w / 2, cy + h * 0.2, strong, w, Math.max(1, z / 4));
  else if (mood === "happy") {
    for (let i = 0; i < w; i++) {
      const k = (i / (w - 1)) * 2 - 1;
      dot(g, cx - w / 2 + i, cy - h * 0.3 + k * k * h * 0.55, soft, 1, Math.max(1, Math.round(z * 0.4)));
    }
  } else {
    const lid = mood === "half" ? 0.45 : 0;
    const r = Math.max(1, Math.round(z * 0.35));
    for (let j = Math.floor(h * lid); j < h; j++) {
      const cut = j < r ? r - j : j >= h - r ? j - (h - r) + 1 : 0;
      dot(g, cx - w / 2 + cut, cy - h / 2 + j, j < h * 0.45 ? soft : strong, w - cut * 2, 1);
    }
    if (!lid) dot(g, cx - w / 2 + r, cy - h / 2 + r, PAL.bone, Math.max(1, z / 3), Math.max(1, z / 3));
  }
  g.restore();
}

/** Reflejo en diagonal del vidrio. */
function shine(g: G, box: { x: number; y: number; w: number; h: number }, z: number) {
  g.globalAlpha = 0.16;
  for (let j = 0; j < box.h; j++) dot(g, box.x + z * 0.5 + (box.h - j) * 0.5, box.y + j, PAL.bone, Math.max(1, z * 0.35), 1);
  g.globalAlpha = 1;
}

let scratch: HTMLCanvasElement | null = null;
/** Dibuja algo y le saca luz, sin tocar lo que tiene detrás. */
function dimmed(g: G, img: HTMLCanvasElement, x: number, y: number, light: number) {
  if (light >= 0.98) return g.drawImage(img, x, y);
  scratch ??= document.createElement("canvas");
  Object.assign(scratch, { width: img.width, height: img.height });
  const s = scratch.getContext("2d")!;
  s.drawImage(img, 0, 0);
  s.globalCompositeOperation = "source-atop";
  s.globalAlpha = (1 - light) * 0.55;
  dot(s, 0, 0, PAL.night, img.width, img.height);
  s.globalAlpha = 1;
  s.globalCompositeOperation = "source-over";
  g.drawImage(scratch, x, y);
}

/** Brazo de dos tramos con mano, del hombro a donde apunte. */
function drawArm(g: G, z: number, [x0, y0]: [number, number], [x1, y1]: [number, number], [tone, tip]: [string, string]) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  const r = z * 0.42;
  for (const [extra, color] of [[1, PAL.void], [0, tone]] as const) for (let i = 0; i <= n; i++) {
    const k = i / n;
    const bow = Math.sin(k * Math.PI) * z * 0.5;
    dot(g, x0 + (x1 - x0) * k - r - extra + bow, y0 + (y1 - y0) * k - r - extra, color, (r + extra) * 2, (r + extra) * 2);
  }
  const hand = z * 0.62;
  dot(g, x1 - hand - 1, y1 - hand - 1, PAL.void, hand * 2 + 2, hand * 2 + 2);
  dot(g, x1 - hand, y1 - hand, tip, hand * 2, hand * 2);
  dot(g, x1 - hand, y1 - hand, PAL.bone, hand, 1);
}

export type HeroClose = { stance: Stance; mood: Mood; look: Look; light: number; /** Hacia dónde estira la mano, en píxeles del mundo desde el hombro. */ reach?: Look; /** Respira. */ t: number };

/** `x`, `ground`: centro de los pies en la pantalla. Devuelve dónde quedó el pecho. */
export function drawHeroClose(g: G, suit: Suit, z: Zoom, x: number, ground: number, p: HeroClose): { x: number; y: number } {
  const { art, visor, id } = closeOf(suit);
  const s = art.pose("closed", p.stance);
  const img = keep(`${id}:${p.stance}:${z}`, () => sculpt(s.right, z));
  const breathe = p.light > 0.05 && p.stance !== "runA" && p.stance !== "runC" ? Math.round(Math.sin(p.t * 1.7) * z * 0.1) : 0;
  const left = Math.round(x - img.width / 2);
  const top = Math.round(ground - img.height + z + breathe);
  const drop = p.stance === "sit" ? 2 : p.stance === "sunk" ? 1 : 0;
  dimmed(g, img, left, top, 0.25 + p.light * 0.75);
  const box = { x: left + visor.x * z, y: top + (visor.y + drop) * z, w: visor.w * z, h: visor.h * z };
  shine(g, box, z);
  drawEyeIn(g, box, z, p.mood, p.look, p.light, [suit.colors.e, suit.colors.b]);
  const chest = { x: left + 5.5 * z, y: top + (9 + drop) * z };
  if (p.reach) drawArm(g, z, [chest.x + z * 1.6, chest.y - z * 0.2], [chest.x + z * 1.6 + p.reach.x * z, chest.y + p.reach.y * z], suit.arm);
  return chest;
}

export type FlyerClose = { mood: Mood; look: Look; light: number; rotors: boolean; tilt: number; t: number };

/** `x`, `y`: centro del cuerpo. */
export function drawFlyerClose(g: G, z: Zoom, x: number, y: number, p: FlyerClose) {
  const off = p.light < 0.05;
  const img = keep(`d33:${off}:${z}`, () => sculpt(flyerBody(off).right, z));
  const left = Math.round(x - img.width / 2);
  const top = Math.round(y - img.height / 2);
  // cola de cable, con su ficha
  for (let i = 0; i < 6 * z; i++) {
    const k = i / z;
    const lay = !p.rotors;
    dot(g, lay ? left + z * 2 - i : x + Math.sin(p.t * 3 + k * 0.7) * k * 0.3 * z - p.tilt * k * z * 0.4, lay ? top + 9 * z + Math.sin(k) * 2 : top + 9.4 * z + i, i > 5 * z ? PAL.gold : PAL.metalDark, i > 5 * z ? z * 0.7 : z * 0.4, z * 0.5);
  }
  for (const s of [-1, 1]) {
    const cx = x + s * 6 * z;
    dot(g, cx - z * 0.4, top + z * 0.6, PAL.metalDark, z * 0.8, z * 2.6);
    dot(g, cx - z * 0.4, top + z * 0.6, PAL.metal, Math.max(1, z * 0.25), z * 2.6);
    if (p.rotors) {
      const spin = Math.abs(Math.sin(p.t * 31 + s));
      g.globalAlpha = 0.35;
      dot(g, cx - z * 3, top, PAL.metalLight, z * 6, Math.max(1, z * 0.5));
      g.globalAlpha = 1;
      dot(g, cx - z * 3 * spin, top, PAL.bone, z * 6 * spin, Math.max(1, z * 0.3));
    } else {
      dot(g, cx - z * 2.4, top + z * 0.2, PAL.void, z * 4.8, z * 0.7);
      dot(g, cx - z * 2.2, top + z * 0.2, PAL.metal, z * 4.4, z * 0.4);
    }
  }
  dimmed(g, img, left, top, 0.3 + p.light * 0.7);
  const box = { x: left + 3 * z, y: top + 3 * z, w: 7 * z, h: 3 * z };
  shine(g, box, z);
  drawEyeIn(g, box, z, p.mood, p.look, p.light, [PAL.emberHot, PAL.ember]);
}
