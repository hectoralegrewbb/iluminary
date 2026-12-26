import { baked, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import { disc } from "@/game/themes/backdrops/kit";
import { bands } from "@/game/themes/kit";

/** El valle de la máquina: de noche bajo la tapa y de día con el cielo abierto. La luz lo recorre desde el centro. */

type Tones = { far: string; mid: string; near: string; crown: string; rim: string; soil: string; soilLight: string; grass: string; tip: string; glow: string | null };
const NIGHT: Tones = { far: "#0b1c22", mid: "#0a171c", near: "#070f13", crown: "#0d2228", rim: "#143038", soil: PAL.barkDark, soilLight: PAL.bark, grass: PAL.mossGlowDark, tip: PAL.mossGlow, glow: PAL.mossGlowDark };
const DAY: Tones = { far: "#8fb3a4", mid: "#5f9a78", near: "#2f5a46", crown: "#6fae72", rim: "#d6e08a", soil: "#3b5a3a", soilLight: "#5f7f45", grass: PAL.mossLight, tip: "#cfe57a", glow: null };

export const SKY = [PAL.skyTop, PAL.skyMid, PAL.skyLow, PAL.skyWarm, PAL.emberHot];

function tree(c: G, x: number, base: number, tall: number, wide: number, n: number, trunk: string, leaf: string, rim: string) {
  for (let j = 0; j < tall; j++) {
    const half = Math.max(1, wide * 0.09 * (1 - (j / tall) * 0.5) + Math.max(0, 5 - j) * 0.7);
    dot(c, x + Math.sin(j * 0.05 + n) * 2 - half, base - j, trunk, half * 2, 1);
  }
  const top = base - tall;
  const puffs = 7;
  for (const lit of [false, true]) {
    for (let i = 0; i < puffs; i++) {
      const r = Math.round(wide * (0.2 + rand(n + i) * 0.13));
      const px = x + (rand(n + i * 3) - 0.5) * wide * 0.95;
      const py = top + (rand(n + i * 7) - 0.4) * wide * 0.42;
      if (!lit) disc(c, px, py, r, leaf);
      // borde iluminado arriba a la izquierda de cada copa
      else for (let a = 0; a < r; a++) if (rand(a + i * 11 + n) > 0.35) dot(c, px - r * 0.72 + a * 1.1, py - Math.sqrt(Math.max(0, r * r - (a * 1.1 - r * 0.72) ** 2)) + 1, rim, 2, 1);
    }
  }
}

/** Árboles, lomas y pasto. El cielo queda transparente. */
function paintLand(c: G, w: number, ground: number, tall: number, k: Tones) {
  for (let x = 0; x < w; x++) {
    const hill = 34 + Math.sin(x * 0.021 + 1) * 9 + Math.sin(x * 0.053) * 4 + rand(Math.floor(x / 3)) * 5;
    dot(c, x, ground - hill, k.far, 1, hill);
    if (x % 9 === 0) dot(c, x, ground - hill - 4 - rand(x) * 7, k.far, 2, 12);
  }
  const mid = w / 2;
  for (let i = 0; i < w / 26; i++) {
    const x = i * 26 + rand(i) * 18;
    if (Math.abs(x - mid) < 40) continue;
    tree(c, x, ground - 6, 36 + rand(i + 5) * 22, 34 + rand(i + 9) * 16, i * 7, k.mid, k.mid, k.crown);
  }
  for (const [at, high, wide] of [[0.05, 92, 74], [0.2, 68, 56], [0.81, 72, 60], [0.96, 100, 78]] as const) tree(c, w * at, ground, high, wide, Math.round(at * 100), k.near, k.near, k.rim);
  dot(c, 0, ground, k.soil, w, tall);
  for (let i = 0; i < w * 0.9; i++) dot(c, rand(i) * w, ground + 4 + rand(i + 3) ** 2 * (tall - ground), i % 3 ? k.soilLight : k.near, 1 + rand(i + 8) * 4, 1);
  for (let x = 0; x < w; x++) {
    const h = 2 + Math.floor(rand(x) * 5);
    dot(c, x, ground - h, k.grass, 1, h + 2);
    if (h > 4) dot(c, x, ground - h, k.tip);
  }
  if (k.glow) for (let i = 0; i < w / 9; i++) dot(c, rand(i + 70) * w, ground - 12 - rand(i + 20) * 90, k.glow);
}

/** La tapa: chapas que se achican hacia el horizonte, con costillas y remaches. */
function paintLid(c: G, w: number, tall: number) {
  const mid = w / 2;
  bands(c, w, tall, ["#0a0d15", "#10151f", "#151c28", "#131a24"]);
  const seams: number[] = [];
  for (let y = 0, step = tall * 0.21; y < tall; y += step, step = Math.max(9, step * 0.8)) seams.push(y);
  const ribs = Array.from({ length: 25 }, (_, i) => i - 12);
  const spread = (y: number) => 22 + (1 - y / tall) * 40;
  seams.forEach((y, n) => {
    const next = seams[n + 1] ?? tall;
    for (const r of ribs) {
      const a = mid + (r + (n % 2) * 0.5) * spread(y);
      const b = a + spread(y);
      if (b < 0 || a > w) continue;
      const tone = rand(n * 31 + r) > 0.55 ? "#1a2230" : "#161d29";
      dot(c, a + 1, y + 2, tone, b - a - 2, next - y - 3);
      dot(c, a + 1, y + 2, "#2c3748", b - a - 2, 1);
      dot(c, a + 1, y + 2, "#232d3c", 1, next - y - 3);
      if (next - y > 12) for (const [ox, oy] of [[4, 5], [-6, 5], [4, -5], [-6, -5]]) dot(c, (ox > 0 ? a : b) + ox, (oy > 0 ? y : next) + oy, "#3a475c", 2, 2);
      // manchas de óxido y raíces que la abrazan
      if (rand(n + r * 17) > 0.72) for (let i = 0; i < 9; i++) dot(c, a + 6 + i * 2, y + 6 + rand(i + r) * (next - y) * 0.5, "#3a2320", 2, 1 + rand(i) * 4);
    }
    dot(c, 0, y, "#070a10", w, 2);
  });
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) * (w / 14) + (rand(i) - 0.5) * 20;
    const long = 14 + rand(i + 4) * 46;
    for (let j = 0; j < long; j++) dot(c, x + Math.sin(j * 0.12 + i) * 3, j, "#14302f", j < long * 0.4 ? 2 : 1, 1);
    if (rand(i + 2) > 0.5) dot(c, x + Math.sin(long * 0.12 + i) * 3 - 1, long, PAL.mossGlowDark, 2, 2);
  }
}

/** Nubes largas que pasan despacio. */
function paintClouds(c: G, w: number, tall: number) {
  for (let i = 0; i < 9; i++) {
    const y = tall * (0.12 + rand(i) * 0.5);
    const x = rand(i + 30) * w;
    const long = 30 + rand(i + 60) * 60;
    for (let j = -4; j <= 3; j++) {
      const half = (long / 2) * Math.sqrt(Math.max(0, 1 - (j / 4.4) ** 2)) * (j < 0 ? 0.62 + rand(j + 9 + i) * 0.3 : 1);
      dot(c, x - half + rand(j + i * 4 + 8) * 9, y + j, j < -1 ? PAL.sun : j < 2 ? "#ffe9c8" : "#f0c9a8", half * 2, 1);
    }
  }
}

const TOOTH = 9;
/** Las dos mitades encajan en zigzag. */
const seam = (y: number) => (Math.floor(y / TOOTH) % 2 ? 4 : -4);
const jag = (y: number, n: number) => Math.round((rand(Math.floor(y / 3) + n) - 0.5) * 10);

export type Valley = {
  /** Cuánto se abrió la tapa, 0 a 1. */
  open: number;
  /** Cuánto recorrió la luz, 0 a 1. */
  sweep: number;
};

export function drawValley(g: G, w: number, h: number, ground: number, t: number, v: Valley) {
  const tall = ground - 24;
  const mid = Math.round(w / 2);
  if (v.open > 0) {
    bands(g, w, tall, SKY);
    // a un costado de la máquina, para que se vea entero
    const [cx, cy] = [Math.round(mid + Math.min(110, w * 0.27)), Math.round(tall * 0.4)];
    // sol con aros
    for (const [r, a] of [[46, 0.12], [34, 0.2], [25, 0.35]] as const) {
      g.globalAlpha = a;
      disc(g, cx, cy, Math.round(r + Math.sin(t * 1.3 + r) * 1.5), PAL.sun);
    }
    g.globalAlpha = 1;
    disc(g, cx, cy, 17, PAL.sun);
    disc(g, cx, cy, 13, "#fffdf0");
    const clouds = baked("clouds", w, h, (c) => paintClouds(c, w, tall));
    const run = Math.round(t * 2.2) % w;
    g.drawImage(clouds, run, 0);
    g.drawImage(clouds, run - w, 0);
  }
  if (v.open < 1) {
    const lid = baked("lid", w, h, (c) => paintLid(c, w, tall));
    const gap = Math.round(v.open * (mid + 12));
    for (let y = 0; y < tall; y += 3) {
      const s = mid + seam(y);
      const rows = Math.min(3, tall - y);
      if (s - gap > 0) g.drawImage(lid, 0, y, s, rows, -gap, y, s, rows);
      g.drawImage(lid, s, y, w - s, rows, s + gap, y, w - s, rows);
      if (gap) {
        dot(g, s - gap - 3, y, PAL.gold, 2, rows);
        dot(g, s - gap - 1, y, PAL.sun, 1, rows);
        dot(g, s + gap, y, PAL.sun, 1, rows);
        dot(g, s + gap + 1, y, PAL.gold, 2, rows);
      } else if (y % 9 === 0) dot(g, s, y, "#070a10", 1, rows);
    }
  }
  g.drawImage(baked("noche", w, h, (c) => paintLand(c, w, ground, h, NIGHT)), 0, 0);
  if (v.sweep <= 0) return;
  const day = baked("dia", w, h, (c) => paintLand(c, w, ground, h, DAY));
  if (v.sweep >= 1) return void g.drawImage(day, 0, 0);
  const reach = v.sweep * Math.hypot(mid, ground) * 1.1;
  for (let y = 0; y < h; y += 2) {
    const up = Math.max(0, ground - y) * 0.9;
    const half = reach * reach > up * up ? Math.sqrt(reach * reach - up * up) : 0;
    if (!half) continue;
    const a = Math.max(0, mid - half + jag(y, 1));
    const b = Math.min(w, mid + half + jag(y, 5));
    if (b > a) g.drawImage(day, a, y, b - a, 2, a, y, b - a, 2);
  }
}

/** Haces que entran por la abertura. */
export function drawShafts(g: G, w: number, ground: number, t: number, open: number) {
  if (open <= 0) return;
  const mid = w / 2;
  for (let i = 0; i < 7; i++) {
    const lean = (i - 3) * (16 + open * 34);
    const wide = 5 + open * 16;
    g.globalAlpha = (0.05 + 0.06 * (1 - open * 0.5)) * (0.7 + Math.sin(t * 0.8 + i * 1.9) * 0.3);
    g.fillStyle = PAL.sun;
    for (let y = 0; y < ground; y += 2) {
      const k = y / ground;
      g.fillRect(Math.round(mid + (i - 3) * open * 16 + lean * k - (wide * (0.5 + k)) / 2), y, Math.round(wide * (0.5 + k)), 1);
    }
  }
  g.globalAlpha = 1;
}

/** Fondo de los planos cercanos: desenfocado, con manchas de luz. `day`: 0 noche, 1 día. */
export function drawNear(g: G, w: number, h: number, ground: number, zoom: number, slide: number, day: number, t: number) {
  const paint = (lit: boolean) => (c: G) => {
    const wide = w * 2;
    bands(c, wide, ground, lit ? [PAL.skyLow, PAL.skyWarm, PAL.emberHot, "#dfe6a0"] : ["#060c12", "#0a161c", "#0e2227", "#123030"]);
    for (let i = 0; i < 9; i++) {
      const x = rand(i + zoom) * wide;
      const r = 12 + rand(i + 4) * 20;
      for (let y = 0; y < ground; y++) dot(c, x + Math.sin(y * 0.015 + i) * 8 - r / 2, y, lit ? "#a9c98a" : "#0a181d", r * (0.8 + (y / ground) * 0.5), 1);
    }
    for (let i = 0; i < 34; i++) disc(c, rand(i + 50) * wide, rand(i + 80) * ground * 0.95, 4 + Math.floor(rand(i + 9) * 11), lit ? (i % 3 ? "#cfe08e" : PAL.sun) : i % 4 ? "#103034" : i % 8 ? "#164a48" : PAL.violetDark);
  };
  const x = -Math.round((((slide * 0.4) % w) + w) % w);
  const put = (key: string, lit: boolean) => {
    const c = baked(`${key}${zoom}`, w * 2, h, paint(lit));
    g.drawImage(c, x, 0);
    if (x + w * 2 < w) g.drawImage(c, x + w * 2, 0);
  };
  if (day < 1) put("cerca", false);
  if (day <= 0) return void motes(g, w, ground, t);
  g.globalAlpha = day;
  put("cercaDia", true);
  g.globalAlpha = 1;
}

function motes(g: G, w: number, ground: number, t: number) {
  for (let i = 0; i < 16; i++) {
    const x = (rand(i) * w + t * (3 + rand(i + 2) * 5)) % w;
    const y = ground * (0.2 + rand(i + 6) * 0.7) + Math.sin(t * 0.7 + i) * 6;
    if (Math.sin(t * 1.3 + i * 2) > 0) dot(g, x, y, i % 3 ? PAL.mossGlowDark : PAL.mossGlow, 1 + (i % 2), 1 + (i % 2));
  }
}

/** El piso de cerca. `front`: el pasto que tapa los pies. */
export function drawTurf(g: G, w: number, h: number, ground: number, zoom: number, offset: number, day: number, front: boolean) {
  const k = day > 0.5 ? DAY : NIGHT;
  if (!front) {
    dot(g, 0, ground, k.soil, w, h - ground);
    dot(g, 0, ground, k.soilLight, w, 1);
    for (let i = 0; i < w / 5; i++) dot(g, ((rand(i) * w - offset) % w + w) % w, ground + 6 + rand(i + 4) * (h - ground), i % 2 ? k.soilLight : k.near, 3 + rand(i + 8) * 9, 2);
  }
  const step = Math.max(2, zoom - 1);
  const from = Math.floor(offset / step);
  for (let i = from; i < from + w / step + 2; i++) {
    const r = rand(i + (front ? 500 : 0));
    if (front && r < 0.45) continue;
    const x = i * step - offset;
    const tall = zoom * (front ? 0.7 + r * 1.1 : 1 + r * 2.4);
    const lean = (rand(i + 9) - 0.5) * zoom;
    const base = ground + (front ? zoom * 0.7 : 1);
    for (let j = 0; j < tall; j++) dot(g, x + (lean * j) / tall, base - j, j > tall * 0.7 ? k.tip : j > tall * 0.3 ? k.grass : k.near, j < tall * 0.5 ? 2 : 1, 1);
  }
}

/** Flores que crecen: `grow` de 0 a 1. */
export function drawFlower(g: G, x: number, ground: number, z: number, grow: number, n: number) {
  if (grow <= 0) return;
  const tall = (2.6 + rand(n) * 2.8) * z * grow;
  const lean = (rand(n + 4) - 0.5) * z * 1.4;
  for (let j = 0; j < tall; j++) dot(g, x + (lean * j) / Math.max(1, tall), ground - j, j % 5 === 2 ? PAL.leaf : PAL.mossLight, Math.max(1, z * 0.3), 1);
  if (grow > 0.35) dot(g, x + z * 0.3, ground - tall * 0.45, PAL.leaf, z * 0.9, Math.max(1, z * 0.3));
  const open = Math.max(0, (grow - 0.55) / 0.45);
  if (!open) return;
  const [fx, fy] = [x + lean, ground - tall];
  const color = [PAL.gold, PAL.rose, PAL.sparkLight, PAL.bone][n % 4];
  const r = z * 0.85 * open;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(g, fx + dx * r - r / 2, fy + dy * r - r / 2, color, Math.max(1, r), Math.max(1, r));
  dot(g, fx - r * 0.4, fy - r * 0.4, n % 4 ? PAL.gold : PAL.ember, Math.max(1, r * 0.8), Math.max(1, r * 0.8));
}
