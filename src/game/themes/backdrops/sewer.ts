import { PAL } from "@/game/palette";
import { disc, rope, shaft, spread, taper, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondo de las cloacas: bóvedas de ladrillo, bocas de desagüe que siguen tirando agua y caños arrancados. */

const BRICK = "#171329";
const JOINT = "#0e0b1b";
const EDGE = "#262041";
const DARK = "#080612";
/** Dónde está el espejo de agua del fondo, en parte del alto. */
const SEA = 0.78;

/** Boca redonda con su aro de ladrillos. Algunas perdieron un pedazo. */
function mouth(g: G, x: number, y: number, r: number, n: number) {
  disc(g, x, y, r + 7, EDGE);
  disc(g, x, y, r + 5, BRICK);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (hash(i, n) > 0.84) disc(g, x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 4, JOINT);
    else px(g, Math.round(x + Math.cos(a) * (r + 3)), Math.round(y + Math.sin(a) * (r + 3)), JOINT, 2, 2);
  }
  disc(g, x, y, r, DARK);
  // barrotes vencidos
  for (let k = -1; k <= 1; k++) if (hash(n, k) > 0.35) for (let j = -r + 2; j < r - 1; j++) if (Math.abs(j) < Math.sqrt(r * r - (k * r * 0.5) ** 2)) px(g, Math.round(x + k * r * 0.5 + Math.sin(j * 0.2 + n) * (hash(k, n) > 0.7 ? 3 : 0)), y + j, "#1d1a30", 2, 1);
}

/** Cada cuánto hay una boca, y dónde: la capa quieta y la viva tienen que coincidir. */
const EVERY = 190;
const mouthAt = (i: number, h: number) => ({ x: i * EVERY + 60 + Math.floor(hash(i, 5) * 50), y: Math.floor(h * (0.36 + hash(i, 6) * 0.2)), r: 17 + Math.floor(hash(i, 7) * 9) });

const sewer: Backdrop = {
  label: "Cloacas",
  theme: "ruins",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      const sea = Math.floor(h * SEA);
      bands(g, w, sea, ["#0a0814", "#120f22", "#161a30", "#132038"]);
      // hiladas de ladrillo, con huecos
      for (let y = 6; y < sea; y += 9) for (let x = ((y / 9) % 2) * 9; x < w; x += 18) if (hash(x, y + seed) > 0.62) {
        px(g, x, y, BRICK, 16, 7);
        px(g, x, y, hash(y, x) > 0.8 ? EDGE : BRICK, 16, 1);
      }
      // arcos de la bóveda
      for (let x = 0; x < w + 95; x += EVERY) {
        for (let i = 0; i < 95; i++) {
          const top = Math.round(26 + (1 - Math.sin((i / 95) * Math.PI * 0.5)) * 90);
          for (const s of [-1, 1]) {
            px(g, x + s * (95 - i), top - 12, DARK, 1, 12);
            px(g, x + s * (95 - i), top, EDGE, 1, 1);
          }
        }
        taper(g, x + 95, 104, sea - 104, 13, 17, DARK);
        px(g, x + 86, 104, EDGE, 1, sea - 104);
      }
      px(g, 0, 0, DARK, w, 14);
      for (let i = 0; i * EVERY < w; i++) {
        const m = mouthAt(i, h);
        mouth(g, m.x, m.y, m.r, i + seed);
      }
      ["#10203a", "#0d1a31", "#0a1428", "#070e1d"].forEach((c, k) => px(g, 0, sea + Math.floor(((h - sea) * k) / 4), c, w, Math.ceil((h - sea) / 4)));
      return;
    }
    // caños que cruzan, con un tramo caído
    for (let x = 0; x < w; x += 150 + Math.floor(hash(x, seed) * 90)) {
      const y = 18 + Math.floor(hash(x, 2) * 34);
      const len = 90 + Math.floor(hash(x, 3) * 70);
      px(g, x, y, PAL.night, len, 9);
      px(g, x, y, "#1d1930", len, 1);
      for (let k = 14; k < len; k += 34) px(g, x + k, y - 2, "#141126", 5, 13);
      for (let i = 0; i < 40; i++) px(g, x + len + Math.round(i * 0.45), y + i, PAL.night, 8, 1);
      px(g, x + len + 16, y + 38, PAL.rust, 9, 1);
      rope(g, x + 12, y + 9, x + 60, y + 9, 26 + hash(x, 4) * 20, "#141126");
    }
    for (let x = 0; x < w; x += 4) {
      const gh = 6 + Math.floor(hash(x, seed + 4) * 9);
      px(g, x, h - gh, PAL.night, 4, gh);
    }
  },
  live: (l) => {
    const { g, t } = l;
    const sea = l.top + Math.floor(l.tall * SEA);
    // las bocas siguen tirando agua
    const first = Math.floor((l.far - 120) / EVERY);
    for (let i = Math.max(0, first); i * EVERY < l.far + l.w + 60; i++) {
      if (hash(i, 9) < 0.35) continue;
      const m = mouthAt(i, l.tall);
      const x = m.x - l.far;
      const y = l.top + m.y + m.r - 2;
      const wide = 5 + Math.floor(hash(i, 8) * 8);
      g.globalAlpha = 0.5;
      px(g, Math.round(x - wide / 2), y, "#152c4c", wide, Math.max(0, sea - y));
      g.globalAlpha = 1;
      for (let k = 0; k < wide; k += 3) for (let j = (t * (60 + hash(k, i) * 40) + hash(i, k) * 30) % 30; j < Math.min(sea, l.h) - y; j += 30) px(g, Math.round(x - wide / 2 + k), Math.round(y + j), "#27507e", 1, 8);
      for (let k = 0; k < 5; k++) px(g, Math.round(x + Math.sin(t * 3 + k * 2) * (wide * 0.9)), sea - (Math.floor(t * 8 + k) % 3), "#2f5f92", 2, 1);
    }
    for (let i = 0; i < 26; i++) {
      const y = sea + Math.round(hash(i, 1) ** 1.4 * l.tall * (1 - SEA));
      const x = (((hash(i, 2) * 1100 - l.far + Math.sin(t * 0.4 + i) * 10) % (l.w + 60)) + l.w + 60) % (l.w + 60) - 30;
      const k = Math.sin(t * 1.1 + i * 2);
      if (k > 0) px(g, Math.round(x), y, "#21466f", Math.round(4 + k * 13), 1);
    }
    // la luz de las tapas de la calle
    spread(l, l.far, 270, 60, (x, i) => shaft(g, x, -4, l.h * 0.7, 4, 22, 14, PAL.stoneEdge, 0.07 + Math.sin(t * 0.4 + i * 2) * 0.025));
  },
};

export const SEWER_BACKDROPS = { sewer } satisfies Record<string, Backdrop>;
