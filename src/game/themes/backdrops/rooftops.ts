import { PAL } from "@/game/palette";
import { rope, spread, taper, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondo de la cima: los techos de la ciudad saliendo de la niebla y, muy cerca, la tapa que cubre el cielo. */

const FAR = "#142131";
const MID = "#0f1926";
const EDGE = "#2a4055";
const LID = "#060a11";
const PLATE = "#0b121c";
const PLATE_EDGE = "#1a2838";
/** Hasta dónde baja la tapa, en parte del alto. */
const SEAL = 0.24;

function tank(g: G, x: number, y: number, c: string) {
  for (const o of [-9, -3, 3, 9]) px(g, x + o, y - 13, c, 1, 13);
  px(g, x - 11, y - 31, c, 23, 18);
  px(g, x - 11, y - 31, EDGE, 1, 18);
  for (let k = 0; k < 8; k++) px(g, x - 10 + k, y - 32 - Math.floor(k * 0.7), c, 21 - k * 2, 1);
  px(g, x - 11, y - 24, EDGE, 23, 1);
}

function mast(g: G, x: number, y: number, h: number, c: string) {
  taper(g, x, y - h, h, 1, 7, c);
  for (let k = 6; k < h; k += 9) px(g, x - 4, y - h + k, c, 9, 1);
}

function tower(g: G, x: number, w: number, top: number, h: number, n: number, c: string) {
  px(g, x, top, c, w, h - top);
  px(g, x, top, EDGE, w, 1);
  px(g, x, top, EDGE, 1, h - top);
  if (hash(n, 1) > 0.5) {
    const s = Math.round(w * 0.24);
    px(g, x + s, top - 14, c, w - s * 2, 14);
    px(g, x + s, top - 14, EDGE, w - s * 2, 1);
  }
  const kind = Math.floor(hash(n, 2) * 4);
  if (kind === 0) tank(g, x + Math.round(w * 0.3), top, c);
  if (kind === 1) mast(g, x + Math.round(w * 0.6), top, 34 + Math.floor(hash(n, 3) * 30), c);
  if (kind === 2) for (let k = 0; k < 3; k++) px(g, x + 5 + k * 10, top - 6 - (k % 2) * 3, c, 6, 9);
  for (let y = top + 8; y < h; y += 10) for (let k = 5; k < w - 5; k += 7) {
    const r = hash(x + k, y + n);
    if (r > 0.42) px(g, x + k, y, r > 0.985 ? "#6b532e" : r > 0.965 ? "#24496b" : "#0a111b", 3, 5);
  }
}

const rooftops: Backdrop = {
  label: "Techos",
  theme: "roof",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#0b1320", "#142235", "#1e334a", "#2b4660", "#35556e"]);
      let n = seed;
      for (let x = -14; x < w; n++) {
        const wide = 34 + Math.floor(hash(n, 5) * 30);
        tower(g, x, wide, Math.round(h * (0.5 + hash(n, 6) * 0.2)), h, n, FAR);
        x += wide + 4 + Math.floor(hash(n, 7) * 26);
      }
      // niebla entre una hilera y la otra
      for (let y = Math.round(h * 0.68); y < h; y += 2) {
        g.globalAlpha = Math.min(0.5, ((y / h - 0.68) / 0.32) * 0.7);
        px(g, 0, y, "#33526a", w, 1);
      }
      g.globalAlpha = 1;
      for (let x = 20; x < w; n++) {
        const wide = 50 + Math.floor(hash(n, 5) * 44);
        tower(g, x, wide, Math.round(h * (0.7 + hash(n, 6) * 0.16)), h, n, MID);
        x += wide + 26 + Math.floor(hash(n, 7) * 60);
      }
      // la tapa: planchas enormes, algunas corridas, con sus tensores
      const seal = Math.round(h * SEAL);
      for (let x = 0; x < w; x += 118) {
        const low = seal - Math.floor(hash(x, 3) * 22);
        px(g, x, 0, PLATE, 116, low);
        px(g, x, low - 2, PLATE_EDGE, 116, 1);
        px(g, x, low - 1, LID, 116, 5);
        for (let k = 8; k < 116; k += 22) {
          px(g, x + k, 0, LID, 3, low);
          px(g, x + k + 10, low - 8, PLATE_EDGE, 2, 2);
        }
        for (let y = 14; y < low - 10; y += 19) px(g, x, y, LID, 116, 2);
        if (hash(x, 4) > 0.55) for (let i = 0; i < 30; i++) px(g, x + 40 + Math.round(i * 0.5), low + 3 + i, LID, 6 - Math.floor(i / 7), 1);
      }
      return;
    }
    // cables tensores y antenas, contra la cámara
    for (let x = 0; x < w; x += 240 + Math.floor(hash(x, seed) * 90)) {
      for (let y = 0; y < h; y++) px(g, x + Math.round(y * 0.3), y, PAL.roofVoid, 2, 1);
      rope(g, x, 24, x + 230, 44, 34, "#101b29", 2);
      const ax = x + 150;
      px(g, ax, h - 80, PAL.roofVoid, 3, 80);
      for (let k = 0; k < 5; k++) px(g, ax - 14 + k * 2, h - 76 + k * 7, PAL.roofVoid, 31 - k * 4, 2);
    }
    for (let x = 0; x < w; x += 4) px(g, x, h - 5 - Math.floor(hash(x >> 3, seed) * 7), PAL.roofVoid, 4, 14);
  },
  live: (l) => {
    const { g, t } = l;
    // la tapa cruje: cada tanto, algo la enciende del otro lado
    const storm = (t * 0.13) % 1;
    const seal = l.top + Math.round(l.tall * SEAL);
    if (storm > 0.9 && Math.floor(t * 18) % 3) spread(l, l.far, 118, 10, (x, i) => {
      if (hash(i, Math.floor(t * 0.13)) > 0.5) px(g, x, l.top, "#5f8fb0", 1, seal - l.top);
    });
    // luces de altura
    spread(l, l.far, 150, 20, (x, i) => {
      if (Math.sin(t * 1.7 + i * 2.1) > 0.5) px(g, x, l.top + Math.round(l.tall * (0.42 + hash(i, 3) * 0.12)), "#b4483a", 2, 2);
    });
    // bancos de niebla a distinta velocidad
    for (let i = 0; i < 7; i++) {
      const wide = 120 + hash(i, 1) * 130;
      const x = (((hash(i, 2) * 900 - l.far * (1 + i * 0.1) + t * (3 + i)) % (l.w + wide * 2)) + l.w + wide * 2) % (l.w + wide * 2) - wide;
      const y = l.top + l.tall * (0.62 + hash(i, 3) * 0.3);
      g.globalAlpha = 0.1;
      for (let k = 0; k < 7; k++) px(g, Math.round(x + Math.abs(k - 3) * 9), Math.round(y + k * 3), "#8fb3c6", Math.round(wide - Math.abs(k - 3) * 18), 2);
      g.globalAlpha = 1;
    }
    // llovizna, inclinada por el viento
    for (let i = 0; i < 42; i++) {
      const y = (hash(i, 5) * l.h + t * (150 + hash(i, 6) * 60)) % l.h;
      const x = (((hash(i, 7) * 800 - l.near * 0.7 - y * 0.35) % l.w) + l.w) % l.w;
      px(g, Math.round(x), Math.round(y), "#31506a", 1, 3);
    }
  },
};

export const ROOFTOP_BACKDROPS = { rooftops } satisfies Record<string, Backdrop>;
