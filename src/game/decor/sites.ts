import { torn } from "@/game/decor/damage";
import { dot, rand, sway, type Draw, type Prop } from "@/game/decor/kit";
import { OFFICE_MAKERS } from "@/game/decor/officeArt";
import { ROOF_MAKERS } from "@/game/decor/roofArt";
import { SUBWAY_MAKERS } from "@/game/decor/subwayArt";
import { drawText } from "@/game/font";
import { TILE } from "@/game/levelTypes";
import { PAL, type Tint } from "@/game/palette";
import type { Sprite } from "@/game/pixelArt";

/**
 * Adornos del subterráneo, los edificios y la cima. El dibujo quieto de cada uno está en su archivo
 * (subwayArt, officeArt, roofArt); acá va lo que se mueve, lo que cuelga y lo que alumbra.
 */

const MAKERS = { ...SUBWAY_MAKERS, ...OFFICE_MAKERS, ...ROOF_MAKERS };
export type SiteArt = keyof typeof MAKERS;
const cache = new Map<SiteArt, Sprite>();
export function siteArt(kind: SiteArt): Sprite {
  let s = cache.get(kind);
  if (!s) cache.set(kind, (s = MAKERS[kind]()));
  return s;
}
export const isSiteArt = (k: string): k is SiteArt => Object.hasOwn(MAKERS, k);

/** `mx` da la columna de un punto del dibujo, esté o no espejado. */
type Extra = (f: Parameters<Draw>[0], p: Prop, mx: (x: number, w?: number) => number, top: number) => void;
const art = (kind: SiteArt, extra?: Extra): Draw => (f, p, x, y) => {
  const s = torn(p, siteArt(kind));
  const left = x - Math.floor(s.w / 2);
  f.g.drawImage(p.flip ? s.left : s.right, left, y - s.h);
  extra?.(f, p, (px, w = 1) => left + (p.flip ? s.w - px - w : px), y - s.h);
};

/** Luz de tubo vieja: ratos prendida, ratos apagada, con algún tirón. */
export const hums = (p: Prop, t: number) => (t * 0.35 + p.seed) % 6 < 4.2 && rand(Math.floor(t * 14) + p.seed) > 0.07;
/** La señal de vía: verde un rato, después roja. */
export const cleared = (p: Prop, t: number) => (t * 0.2 + p.seed) % 2 < 1.2;
/** El monitor prende solo si hay alguien cerca. */
const lively = (p: Prop) => p.load > 0.5;

export const SITES = {
  wagon: art("wagon", (f, p, mx, top) => {
    // los textos van aparte para que no se lean al revés
    drawText(f.g, "7", mx(62, 3), top + 33, PAL.tileVoid);
    // una luz de emergencia adentro
    if (!p.dim && hums(p, f.t)) dot(f.g, mx(61, 9), top + 14, PAL.goldDark, 9, 2);
  }),
  turnstile: art("turnstile"),
  booth: art("booth", (f, _p, mx, top) => void drawText(f.g, "BOLETOS", mx(5, 27), top + 27, PAL.line)),
  netmap: art("netmap"),
  signal: art("signal", (f, p, mx, top) => {
    const go = cleared(p, f.t);
    dot(f.g, mx(5, 3), top + (go ? 11 : 4), go ? PAL.stripe : PAL.paint, 3, 3);
    dot(f.g, mx(5, 1), top + (go ? 11 : 4), go ? PAL.glaze : "#ff9a7a");
  }),
  desk: art("desk", (f, p, mx, top) => {
    if (!lively(p)) return;
    // se quedó esperando que alguien termine la frase
    dot(f.g, mx(10, 9), top + 4, "#1c4a38", 9, 6);
    for (let r = 0; r < 2; r++) dot(f.g, mx(11, 5 - r * 2), top + 5 + r * 2, "#6fc79a", 5 - r * 2, 1);
    if (Math.floor(f.t * 2.4) % 2) dot(f.g, mx(14), top + 7, "#c9f5dc");
  }),
  files: art("files"),
  copier: art("copier", (f, p, mx, top) => {
    // si la despiertan, hace una pasada
    if (p.load <= 0.05) return;
    const k = Math.abs(((f.t * 0.7) % 2) - 1);
    dot(f.g, mx(3 + Math.round(k * 15), 3), top + 9, PAL.sparkLight, 3, 1);
  }),
  cooler: art("cooler", (f, p, mx, top) => {
    // una burbuja, muy de vez en cuando
    const k = (f.t * 0.5 + p.seed) % 4;
    if (k < 1) dot(f.g, mx(6), top + 9 - Math.round(k * 6), "#a9d2e2");
  }),
  lift: art("lift", (f, p, mx, top) => {
    const at = Math.floor(f.t * 0.6 + p.seed) % 5;
    dot(f.g, mx(13 + at * 3), top + 4, PAL.emberHot);
  }),
  potplant: art("potplant"),
  /** Artefacto de tubos colgado de un solo lado. */
  fluo: ((f, p, x, y) => {
    const { g, t } = f;
    const len = (p.len ?? 2) * TILE;
    const k = sway(p, t) * 0.5;
    const on = hums(p, t);
    const tilt = 0.22;
    for (let i = 0; i < len; i++) for (const s of [-10, 9]) if (s < 0 || i < len * 0.72) dot(g, x + s + k * i * 0.4, y + i, PAL.metalDark);
    const cx = x + k * len * 0.4;
    for (let i = -13; i < 13; i++) {
      const top = y + len - Math.round(i * tilt);
      dot(g, cx + i, top, PAL.void, 1, 5);
      dot(g, cx + i, top + 1, PAL.metal);
      dot(g, cx + i, top + 2, PAL.metalDark);
      if (Math.abs(i) < 11) dot(g, cx + i, top + 3, on ? "#fff1cf" : "#4a4640");
    }
  }) as Draw,
  watertank: art("watertank", (f, p, mx, top) => {
    const k = (f.t * 0.8 + p.seed) % 1.6;
    if (k < 1) dot(f.g, mx(27), top + 41 + Math.round(k * k * 17), PAL.sparkLight, 1, 2);
  }),
  dish: art("dish"),
  vent: art("vent", (f, p, mx, top) => {
    // la turbina gira más rápido si alguien pasa
    const a = f.t * 5 + p.seed + p.bend * 6;
    for (let j = 0; j < 11; j++) {
      const half = Math.round(Math.sqrt(30 - (j - 5) ** 2));
      dot(f.g, mx(8 - half - 1, half * 2 + 3), top + j, PAL.void, half * 2 + 3, 1);
      for (let i = -half; i <= half; i++) {
        const v = Math.sin((Math.asin(Math.max(-1, Math.min(1, i / (half + 0.5)))) + a) * 5);
        dot(f.g, mx(8 + i), top + j, v > 0.45 ? PAL.roofEdge : v > -0.35 ? PAL.roofLight : PAL.roof);
      }
    }
  }),
  dovecote: art("dovecote"),
  chimney: art("chimney"),
  /** Una soga con la ropa que alguien colgó antes de irse. */
  clothes: ((f, p, x, y) => {
    const { g, t } = f;
    const w = (p.w ?? 8) * TILE;
    const x0 = x - w / 2;
    for (const o of [0, w - 2]) {
      dot(g, x0 + o, y - 27, PAL.void, 3, 27);
      dot(g, x0 + o + 1, y - 26, PAL.woodDark, 1, 26);
      dot(g, x0 + o - 2, y - 25, PAL.wood, 7, 1);
    }
    const line = (i: number) => y - 25 + Math.round(Math.sin((i / w) * Math.PI) * 4);
    for (let i = 1; i < w; i++) dot(g, x0 + i, line(i), PAL.ash);
    const wind = Math.sin(t * 1.6 + p.seed) * 0.5 + 0.7 + p.bend * 3;
    const GARB: [string, string, number, number][] = [[PAL.cream, PAL.creamDark, 9, 11], [PAL.paint, PAL.paintDark, 7, 8], [PAL.roofLight, PAL.roof, 10, 13], [PAL.gold, PAL.goldDark, 6, 6], [PAL.bone, PAL.ash, 11, 12]];
    let at = 6;
    for (let n = Math.floor(p.seed); at < w - 13; n++) {
      const [c, d, gw, gh] = GARB[n % GARB.length];
      const top = line(at + gw / 2) + 1;
      for (let j = 0; j < gh; j++) {
        const lag = Math.round(Math.sin(t * 2.6 - j * 0.32 + n) * wind * (j / gh) * 1.6 + wind * (j / gh) * 2);
        // la remera lleva mangas y las medias van de a dos
        const wide = n % 3 === 0 && j < 4 ? gw + 4 : gw;
        const left = x0 + at + lag - (wide - gw) / 2;
        dot(g, left, top + j, c, wide, 1);
        dot(g, left + wide - 2, top + j, d, 2, 1);
        if (rand(n * 9 + j) > 0.86) dot(g, left + 2 + rand(j) * (gw - 4), top + j, PAL.void, 2, 1);
      }
      for (const o of [1, gw - 2]) dot(g, x0 + at + o, top - 2, PAL.woodLight, 1, 2);
      at += gw + 4 + Math.floor(rand(n + p.seed) * 7);
    }
  }) as Draw,
};

/** Radio, fuerza, color y posición desde el apoyo. */
type Lit = [r: number, a: number, tint: Tint, dy: number, dx?: number];
export const SITE_LIGHTS: Partial<Record<Prop["kind"], (p: Prop, t: number) => Lit | null>> = {
  wagon: (p, t) => (!p.dim && hums(p, t) ? [24, 0.45, "gold", -28, p.flip ? -8 : 8] : null),
  signal: (p, t) => [15, 0.5, cleared(p, t) ? "spark" : "ember", cleared(p, t) ? -29 : -36],
  desk: (p) => (lively(p) ? [20, 0.55, "spark", -20, p.flip ? 5 : -5] : null),
  copier: (p) => (p.load > 0.05 ? [16, 0.45, "spark", -15] : null),
  lift: () => [11, 0.4, "gold", -38],
  fluo: (p, t) => (hums(p, t) ? [38, 0.7, "gold", (p.len ?? 2) * TILE + 6] : null),
};
