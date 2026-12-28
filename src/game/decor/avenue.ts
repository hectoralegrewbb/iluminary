import { BLOOM_STEPS, avenueArt, jacaranda, type AvenueArt } from "@/game/decor/avenueArt";
import { torn } from "@/game/decor/damage";
import { dot, rand, shorted, stutter, type Draw, type Prop } from "@/game/decor/kit";
import { TILE } from "@/game/levelTypes";
import { PAL } from "@/game/palette";

/** Adornos de la avenida. Los dibujos quietos están en avenueArt.ts; acá va lo que cambia. */

type Extra = (f: Parameters<Draw>[0], p: Prop, left: number, top: number, w: number) => void;
const art = (kind: AvenueArt, extra?: Extra): Draw => (f, p, x, y) => {
  const s = torn(p, avenueArt(kind));
  const left = x - Math.floor(s.w / 2);
  f.g.drawImage(p.flip ? s.left : s.right, left, y - s.h);
  extra?.(f, p, left, y - s.h, s.w);
};

const SHOT = art("bus", (f, p, left, top, w) => {
  // al cartel de destino todavía le llega algo de corriente
  if (!p.dim && deadLamp(p, f.t)) dot(f.g, left + (p.flip ? 4 : w - 13), top + 8, PAL.emberLight, 8, 1);
});
const BURNT = art("burntBus");
/** Casi siempre apagado, con algún manotazo. */
export const deadLamp = (p: Prop, t: number) => !p.variant && (t * 0.8 + p.seed) % 4 < 0.9 && rand(Math.floor(t * 16)) > 0.4;

/** Suena un rato y se calla. Solo cerca de alguien. */
export const ringing = (p: Prop, t: number) => p.load > 0.5 && (t + p.seed) % 6 < 1.6;
export const crownOf = (p: Prop) => (p.h ?? 7) * TILE;

export const AVENUE = {
  bus: ((f, p, x, y) => (p.variant ? BURNT : SHOT)(f, p, x, y)) as Draw,
  busstop: art("busstop"),
  newsstand: art("newsstand"),
  streetclock: art("streetclock"),
  phone: art("phone", (f, p, left, top, w) => {
    if (!ringing(p, f.t)) return;
    const on = Math.floor(f.t * 18) % 2;
    dot(f.g, left + (p.flip ? w - 8 : 5), top + 6, PAL.emberHot, 3, 2);
    for (const s of [-1, 1]) for (const k of [0, 1]) dot(f.g, left + w / 2 + s * (9 + k * 3 + on), top + 3 - k, PAL.emberLight, 1, 3 + k * 2);
  }),
  lamppost: art("lamppost", (f, p, left, top) => {
    if (p.load <= 0 || (shorted(p) && !stutter(f.t))) return;
    const warm = p.load > 0.7 || rand(Math.floor(f.t * 20)) < p.load;
    if (!warm) return;
    for (const x of [3, 19]) {
      dot(f.g, left + x - 2, top + 2, PAL.gold, 5, 5);
      dot(f.g, left + x - 1, top + 1, PAL.emberHot, 3, 7);
      dot(f.g, left + x - 1, top + 3, PAL.bone, 2, 2);
    }
  }),
  jacaranda: ((f, p, x, y) => {
    const { g, t } = f;
    const tall = crownOf(p);
    const n = Math.floor(p.seed * 3) % 5;
    const img = jacaranda(tall, Math.round(p.load * BLOOM_STEPS), n);
    g.save();
    g.translate(x, 0);
    if (p.flip) g.scale(-1, 1);
    g.drawImage(img, -img.width / 2, y - img.height + 1);
    g.restore();
    if (p.load < 0.4) return;
    // alfombra de flores al pie, y las que van cayendo
    for (let i = 0; i < 26; i++) {
      const o = (rand(i + p.seed) - 0.5) * 66;
      if (rand(i + 5) < p.load) dot(g, x + o, y - 1, i % 3 ? PAL.petal : PAL.petalLight, rand(i + 9) > 0.6 ? 2 : 1, 1);
    }
    for (let i = 0; i < 9; i++) {
      const k = (t * (0.1 + rand(i) * 0.07) + rand(i + 3 + p.seed)) % 1;
      if (k > 0.96) continue;
      dot(g, x + (rand(i + p.seed * 2) - 0.5) * 54 + Math.sin(t * 1.3 + i * 2) * 5, y - tall * 0.72 + k * tall * 0.72 - 1, i % 2 ? PAL.petal : PAL.petalLight, Math.sin(t * 3 + i) > 0 ? 2 : 1, 1);
    }
  }) as Draw,
};
