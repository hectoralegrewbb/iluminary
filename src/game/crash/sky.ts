import { drawFlyer } from "@/game/cast/flyerArt";
import { SHIP_H, SHIP_W, chunks, drawBoom, drawTrail, halves, ship } from "@/game/crash/wreck";
import { baked, ease, fade, mix, quarter, span, spin, type G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";
import { bands } from "@/game/themes/kit";

/** Lo que pasa en el aire: la nave que se parte y la caída entre los pedazos. */

const SPLITS = 2.6;
/** Estallidos sobre el casco antes de partirse: cuándo y dónde, desde el centro. */
const HITS: [at: number, x: number, y: number, scale: number][] = [[0.6, 48, 4, 0.6], [1.15, 70, -6, 0.5], [1.6, 22, 12, 0.8], [1.85, 62, 10, 0.6], [2.1, -8, -4, 0.6], [2.3, 14, 6, 1], [2.45, 34, -8, 0.8], [SPLITS, 8, 2, 2], [SPLITS + 0.12, -20, 8, 1], [SPLITS + 0.2, 40, 0, 1], [3.1, 60, 26, 1], [3.35, -50, 22, 1], [3.7, 30, 40, 1]];

/** Un temblor en píxeles enteros que se apaga solo. */
export const jolt = (t: number, from: number, size: number, time = 0.45) => (t < from || t > from + time ? 0 : Math.round((rand(Math.floor(t * 40)) - 0.5) * 2 * size * (1 - (t - from) / time)));

/** Una franja de nubes que se repite de costado. */
const clouds = (w: number, seed: number, color: string, edge: string) => baked(`nubes${seed}`, w, 46, (g) => {
  for (let x = 0; x < w; x++) {
    const a = (x / w) * Math.PI * 2;
    const top = 16 + Math.round(Math.sin(a * 2 + seed) * 6 + Math.sin(a * 5 + seed * 2) * 4 + Math.sin(a * 11) * 2);
    const low = 34 + Math.round(Math.sin(a * 3 + seed) * 5);
    dot(g, x, top, edge, 1, 2);
    dot(g, x, top + 2, color, 1, Math.max(0, low - top - 2));
    for (let y = low; y < low + 8; y++) if ((x + y * 3) % 5 > (y - low) / 2) dot(g, x, y, color);
  }
});

export function drawShip(g: G, w: number, h: number, t: number) {
  const sky = baked("noche", w, h, (c) => {
    bands(c, w, h, [PAL.hullVoid, "#0b1030", "#1b1746", "#3a2160"]);
    for (let i = 0; i < 60; i++) dot(c, rand(i) * w, rand(i + 70) * h * 0.7, i % 5 ? PAL.hullLight : PAL.bone);
  });
  g.drawImage(sky, 0, 0);
  const sx = jolt(t, SPLITS, 5, 0.8) + jolt(t, 1.6, 2);
  const sy = jolt(t + 9, SPLITS + 9, 4, 0.8);
  g.drawImage(clouds(w, 1, "#2a2050", "#4a3a7a"), 0, h - 60);
  const cx = w * 0.5 + sx;
  const sink = ease(span(t, 0, SPLITS)) * 14;
  const cy = h * 0.4 + sink + sy;
  const lean = span(t, 0.6, SPLITS) * 0.12;
  if (t < SPLITS) {
    // se le apagan las luces de a tramos
    const dying = t > 1.2 && rand(Math.floor(t * 12)) < span(t, 1.2, SPLITS);
    if (dying) halves().forEach((half) => spin(g, half, cx, cy, lean));
    else spin(g, ship(), cx, cy, lean);
    smoke(g, cx + 60, cy, t, span(t, 0.7, 2));
  } else {
    const k = t - SPLITS;
    halves().forEach((half, i) => {
      const s = i ? 1 : -1;
      spin(g, half, cx + s * (k * 20 + k * k * 5), cy + k * k * (i ? 34 : 24), lean + s * (k * 0.12 + k * k * 0.12));
    });
    chunks().forEach((c, i) => {
      const a = rand(i + 3) * Math.PI * 2;
      const v = 30 + rand(i) * 60;
      const x = cx + Math.cos(a) * v * k;
      const y = cy + Math.sin(a) * v * 0.6 * k + k * k * 46;
      if (c.hot) drawTrail(g, x, y, t, i, 2);
      spin(g, c.img, x, y, quarter(k * (3 + rand(i) * 5)));
    });
    sparksOut(g, cx, cy, k);
  }
  for (const [at, x, y, scale] of HITS) drawBoom(g, cx + x * (SHIP_W / 190), cy + y * (SHIP_H / 74), t - at, scale);
  g.drawImage(clouds(w, 4, "#1b1746", "#33205a"), 0, h - 34);
  fade(g, w, h, 0.9 - (t - SPLITS) * 6 > 0 && t > SPLITS ? 0.9 - (t - SPLITS) * 6 : 0, PAL.bone);
  fade(g, w, h, 1 - t * 1.6);
}

function smoke(g: G, x: number, y: number, t: number, much: number) {
  for (let i = 0; i < 40 * much; i++) {
    const k = (t * 0.6 + i / 40) % 1;
    dot(g, x + k * 60 + rand(i) * 8, y - k * 34 + Math.sin(i * 3 + t * 3) * 4, k < 0.12 ? PAL.ember : k < 0.5 ? PAL.stone : PAL.stoneDark, 2 + k * 4, 2 + k * 4);
  }
}

function sparksOut(g: G, x: number, y: number, k: number) {
  for (let i = 0; i < 46; i++) {
    const a = rand(i) * Math.PI * 2;
    const v = 50 + rand(i + 9) * 130;
    if (k > 0.5 + rand(i + 5)) continue;
    dot(g, x + Math.cos(a) * v * k, y + Math.sin(a) * v * k + k * k * 60, i % 3 ? PAL.gold : PAL.emberHot, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
  }
}

// ---------- La caída ----------

const CANOPY = 4.1;
const FALLS = 5;
/** Un estallido cerca que lo hace girar más rápido. */
const BLOW = 2;

/** `depth`: 0 lejos, 1 a su lado, 2 delante de la cámara. */
type Piece = { n: number; x: number; from: number; time: number; depth: 0 | 1 | 2; turn: number };
const PIECES: Piece[] = [
  ...Array.from({ length: 9 }, (_, i): Piece => ({ n: i, x: rand(i + 20), from: -1 + i * 0.55, time: 3.4, depth: 0, turn: 0.7 + rand(i) })),
  ...Array.from({ length: 11 }, (_, i): Piece => ({ n: i + 1, x: i % 2 ? 0.02 + rand(i + 2) * 0.3 : 0.68 + rand(i + 2) * 0.3, from: -0.8 + i * 0.44, time: 2, depth: 1, turn: 1.5 + rand(i) * 2 })),
  ...[0.55, 1.75, 2.9].map((from, i): Piece => ({ n: [0, 2, 1][i], x: [0.1, 0.9, 0.16][i], from, time: 0.62, depth: 2, turn: 2 })),
];

export function drawFall(g: G, w: number, h: number, t: number, sprites: SpriteBank, freed: boolean) {
  const deep = h * 3;
  const sky = baked("caida", w, deep, (c) => bands(c, w, deep, ["#1b1746", "#30204a", "#1c2a4a", "#12333a", PAL.barkDeep]));
  const shakeX = jolt(t, BLOW, 5, 0.6) + jolt(t, 3.6, 3);
  g.drawImage(sky, 0, -Math.round(ease(span(t, 0, FALLS)) * (deep - h)));
  // el cielo se va para arriba
  for (let i = 0; i < 4; i++) {
    const y = h * 1.2 - ((t * (120 + i * 45) + i * h * 0.45) % (h * 1.7));
    g.drawImage(clouds(w, i % 2 ? 4 : 1, i % 2 ? "#1b1746" : "#2a2050", "#4a3a7a"), 0, Math.round(y));
  }
  const small = Math.max(0.5, Math.min(0.8, w / 200));
  const fall = (p: Piece) => ({ x: p.x * w + shakeX * (p.depth + 1), k: (t - p.from) / p.time });
  // la mitad de la nave, atrás de todo
  spin(g, halves()[1], w * 0.2, mix(-50, h * 0.8, span(t, 0, 5)), 0.9 + t * 0.12, 0.7);
  drawTrail(g, w * 0.2 - 8, mix(-66, h * 0.8 - 20, span(t, 0, 5)), t, 40, 5);
  const parts = (depth: Piece["depth"]) => {
    for (const p of PIECES) {
      const { x, k } = fall(p);
      if (p.depth !== depth || k < 0 || k > 1) continue;
      const c = chunks()[p.n % chunks().length];
      const y = mix(-40, h + 50, depth === 0 ? k : 1 - k);
      // los de al lado caen más despacio que él: los va pasando
      if (c.hot || depth === 0) drawTrail(g, x, y, t, p.n * 7, depth === 0 ? 2 : 3 * depth);
      spin(g, c.img, x, y, quarter(t * p.turn * 2 + p.n), depth === 2 ? 2 : 1);
    }
  };
  parts(0);
  for (let i = 0; i < 16; i++) {
    const y = h - ((t * 620 + rand(i) * h * 2) % (h * 1.5));
    dot(g, rand(i + 31) * w, y, i % 3 ? "#4a3a7a" : PAL.hullEdge, 1, 6 + rand(i) * 12);
  }
  parts(1);
  const [hx, hy] = heroAt(w, h, t);
  if (freed) drawChase(g, t, hx + shakeX, hy);
  drawHero(g, hx + shakeX, hy, t, sprites);
  for (let i = 0; i < 9; i++) drawBoom(g, (0.12 + rand(i + 50) * 0.76) * w + shakeX, rand(i + 60) * h, t - 0.2 - i * 0.46, small * (0.6 + rand(i) * 0.7));
  drawBoom(g, hx + 34, hy + 6, t - BLOW, 1.2);
  parts(2);
  drawCanopy(g, w, h, t);
  fade(g, w, h, 0.5 - t * 3);
}

/** Tumbos en el medio de la pantalla; al final se clava de cabeza. */
const heroAt = (w: number, h: number, t: number): [number, number] => [w / 2 + Math.sin(t * 1.5) * 16 - span(t, BLOW, BLOW + 0.3) * 12 + span(t, 3, 4) * 10, mix(h * 0.12, h * 0.46, ease(span(t, 0, 1.6))) + Math.sin(t * 2.2) * 5 + span(t, 4.3, FALLS) ** 2 * h * 0.8];

function drawHero(g: G, x: number, y: number, t: number, sprites: SpriteBank) {
  const s = sprites.hero[Math.floor(t * 8) % 2 ? "fall" : "jump"];
  const turns = t < BLOW ? t * 2.4 : t < 3.6 ? BLOW * 2.4 + (t - BLOW) * 6 : 2;
  spin(g, t > 3.6 || Math.floor(t * 2) % 2 ? s.right : s.left, x, y, quarter(turns));
  // la luz se le escapa para arriba
  for (let i = 0; i < 9; i++) {
    const k = (t * 1.9 + i / 9) % 1;
    dot(g, x + Math.sin(i * 5 + t * 7) * 4, y - 8 - k * 40, k < 0.4 ? PAL.emberHot : PAL.ember, k < 0.3 ? 2 : 1, 3);
  }
}

/** D33 lo corre, casi lo alcanza y el estallido los separa. */
function drawChase(g: G, t: number, hx: number, hy: number) {
  if (t < 0.9) return;
  const close = ease(span(t, 0.9, 1.9)) * (1 - ease(span(t, BLOW, BLOW + 0.35))) + ease(span(t, 2.7, 3.7)) * 0.8;
  const x = hx + mix(44, 13, close) + Math.sin(t * 9) * 2;
  const y = hy + mix(-60, -13, close);
  drawFlyer(g, { x, y, lookX: -0.9, lookY: 0.9, eye: "wide", light: 1, drag: 1.2, rotors: true }, t);
}

/** Las copas del bosque, que suben de golpe. */
function drawCanopy(g: G, w: number, h: number, t: number) {
  if (t < CANOPY - 0.6) return;
  const k = span(t, CANOPY - 0.6, FALLS);
  const leaf = baked("copas", w + 12, 90, (c) => {
    for (let i = 0; i < w * 5; i++) {
      const x = rand(i) * (w + 12) - 3;
      const y = 14 + rand(i + 900) * 76;
      const c0 = y < 30 ? PAL.barkLight : y < 55 ? PAL.bark : PAL.barkDark;
      dot(c, x + 1, y - 1, c0, 3, 1);
      dot(c, x, y, c0, 5, 2);
      if (i % 23 === 0) dot(c, x + 2, y, i % 2 ? PAL.mossGlowDark : PAL.mossGlow, 2, 1);
    }
  });
  const top = Math.round(h * 1.02 - k * h * 2.4);
  // adentro de las copas no se ve el cielo
  dot(g, 0, Math.max(0, top + 40), PAL.barkVoid, w, h);
  for (let i = 0; i < 5; i++) g.drawImage(leaf, i % 2 ? 0 : -9, top + i * 58);
  if (t > CANOPY + 0.35) for (let i = 0; i < 22; i++) {
    const a = t - CANOPY - 0.35;
    dot(g, w / 2 + (rand(i) - 0.5) * 90 * (0.3 + a), h * 0.5 - rand(i + 4) * 60 * a + a * a * 50, i % 3 ? PAL.mossGlowDark : PAL.mossGlow, 3, 2);
  }
  fade(g, w, h, span(t, FALLS - 0.16, FALLS));
}
