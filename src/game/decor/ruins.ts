import { torn } from "@/game/decor/damage";
import { dot, flickers, rand, shorted, stutter, sway, type Draw, type Prop } from "@/game/decor/kit";
import { drawText, textWidth } from "@/game/font";
import { TILE } from "@/game/levelTypes";
import { PAL, TINT_COLOR } from "@/game/palette";
import { propSprites, type PropSprite } from "@/game/propSprites";

/** Restos de la ciudad vieja. */

export function trafficLight(p: Prop, t: number): { row: number; color: string } | null {
  if (shorted(p) && !stutter(t)) return null;
  const k = (t + p.seed) % 7;
  if (k < 2.6) return { row: 0, color: PAL.rose };
  if (k < 3.4) return Math.floor(k * 5) % 2 ? { row: 1, color: PAL.gold } : null;
  return k < 6.6 ? { row: 2, color: PAL.leaf } : null;
}

const sprite = (id: PropSprite, extra?: (f: Parameters<Draw>[0], p: Prop, left: number, top: number, w: number) => void): Draw => (f, p, x, y) => {
  const s = torn(p, propSprites()[id]);
  const left = x - Math.floor(s.w / 2);
  f.g.drawImage(p.flip ? s.left : s.right, left, y - s.h);
  extra?.(f, p, left, y - s.h, s.w);
};

export const RUINS = {
  car: sprite("car"),
  sign: sprite("sign"),
  mailbox: sprite("mailbox"),
  bench: sprite("bench"),
  barrel: sprite("barrel"),
  teddy: sprite("teddy"),
  rubble: sprite("rubble"),
  traffic: sprite("traffic", (f, p, left, top) => {
    const on = trafficLight(p, f.t);
    if (on) dot(f.g, left + 3, top + 2 + on.row * 4, on.color, 3, 3);
  }),
  tv: sprite("tv", (f, p, left, top, w) => {
    const sx = left + (p.flip ? w - 9 : 3);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) dot(f.g, sx + i, top + 7 + j, [PAL.sparkDark, PAL.spark, PAL.sparkLight, PAL.night][Math.floor(rand(i + j * 7 + Math.floor(f.t * 12) * 3.3) * 4)]);
  }),
  antenna: sprite("antenna", (f, p, left, top) => {
    if (Math.sin(f.t * 2.4 + p.seed) > 0.5) dot(f.g, left + 7, top, PAL.rose);
  }),
  neon: ((f, p, x, y) => {
    const { g, t } = f;
    const text = (p.text || "KIOSCO").toUpperCase();
    const w = textWidth(text) + 8;
    const left = x - Math.floor(w / 2);
    dot(g, left, y - 13, PAL.void, w, 13);
    dot(g, left + 1, y - 12, PAL.night, w - 2, 11);
    const color = flickers(p, t) ? TINT_COLOR[p.tint ?? "rose"] : PAL.stoneLight;
    dot(g, left + 1, y - 12, color, w - 2, 1);
    dot(g, left + 1, y - 2, color, w - 2, 1);
    // las letras que se quemaron con los golpes
    let cx = left + 4;
    [...text].forEach((c, i) => {
      const burnt = p.lost > 0 && (i * 5 + Math.floor(p.seed)) % text.length < p.lost;
      if (c !== " ") drawText(g, c, cx, y - 10, burnt ? PAL.stone : color);
      cx += textWidth(c) + 1;
    });
  }) as Draw,
  chain: ((f, p, x, y) => {
    const len = (p.len ?? 4) * TILE;
    const k = sway(p, f.t);
    for (let i = 0; i < len; i++) if (i % 4 !== 3) dot(f.g, x + (i % 4 === 1 ? -1 : 0) + k * i * (i / len), y + i, i % 4 === 1 ? PAL.metal : PAL.metalDark, i % 4 === 1 ? 3 : 1);
    dot(f.g, x - 1 + k * len, y + len, PAL.rust, 3, 2);
  }) as Draw,
  hanging: ((f, p, x, y) => {
    const len = (p.len ?? 3) * TILE;
    const k = sway(p, f.t);
    for (let i = 0; i < len; i++) dot(f.g, x + k * i * (i / len), y + i, PAL.metalDark);
    const bx = Math.round(x + k * len);
    f.g.drawImage(propSprites().shade.right, bx - 4, y + len - 1);
    dot(f.g, bx - 1, y + len + 5, flickers(p, f.t) ? PAL.emberHot : PAL.goldDark, 3, 1);
  }) as Draw,
};
