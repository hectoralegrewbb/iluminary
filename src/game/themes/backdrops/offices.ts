import { PAL } from "@/game/palette";
import { rope, spread, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondo de los edificios: pisos enteros de oficinas sin nadie, cortados por el derrumbe, y la noche en los ventanales. */

const DARK = "#0a0507";
const SLAB = "#2a171b";
const SLAB_EDGE = "#4a2a2b";
const WALLS = ["#1c0f13", "#21121a", "#1f1511"];
/** Alto de cada piso. */
const FLOOR = 62;

/** Un cuarto: ventanal, cuadro, estantería o puerta. */
function room(g: G, x: number, y: number, w: number, n: number) {
  px(g, x, y, WALLS[Math.floor(hash(n, 1) * 3)], w, FLOOR);
  for (let k = 3; k < w; k += 6) px(g, x + k, y + 6, "#00000022", 1, FLOOR - 16);
  px(g, x, y + FLOOR - 18, "#170c0f", w, 14);
  px(g, x, y + FLOOR - 19, "#3a2021", w, 1);
  const kind = Math.floor(hash(n, 2) * 5);
  if (kind < 2) {
    // ventanal con persiana americana vencida
    px(g, x + 10, y + 9, "#0a1020", w - 20, 32);
    for (let k = 0; k < 5; k++) if (hash(n, k + 9) > 0.4) px(g, x + 14 + k * Math.floor((w - 30) / 5), y + 41 - Math.floor(8 + hash(k, n) * 18), "#121a30", 9, 30);
    const drop = 6 + Math.floor(hash(n, 3) * 22);
    for (let j = 0; j < drop; j += 3) for (let i = 0; i < w - 20; i++) px(g, x + 10 + i, y + 9 + j + Math.round((i / w) * (hash(n, 4) > 0.6 ? 12 : 0)), "#4d3a30");
    for (const o of [10, Math.round(w / 2), w - 11]) px(g, x + o, y + 8, "#3a2021", 1, 34);
    px(g, x + 8, y + 41, "#3a2021", w - 16, 2);
  } else if (kind === 2) {
    for (let r = 0; r < 3; r++) {
      px(g, x + 8, y + 16 + r * 11, "#3d2519", w - 16, 1);
      for (let b = 10; b < w - 12; b += 3) if (hash(b + r * 9, n) > 0.35) px(g, x + b, y + 9 + r * 11 + Math.floor(hash(b, r) * 3), ["#3b2024", "#2b2a34", "#4a3726"][b % 3], 2, 7 - Math.floor(hash(b, r) * 3));
    }
  } else if (kind === 3) {
    px(g, x + Math.round(w / 2) - 8, y + 17, "#3d2519", 16, FLOOR - 21);
    px(g, x + Math.round(w / 2) - 6, y + 19, "#140a0c", 12, FLOOR - 23);
    px(g, x + Math.round(w / 2) + 3, y + 38, "#7d5a36", 1, 2);
  } else {
    for (const o of [0.25, 0.65]) {
      px(g, x + Math.round(w * o), y + 13, "#4d3524", 15, 12);
      px(g, x + Math.round(w * o) + 1, y + 14, "#120b10", 13, 10);
      px(g, x + Math.round(w * o) + 3, y + 19, "#2b2026", 8, 4);
    }
  }
  // escritorios contra el piso
  if (hash(n, 6) > 0.35) {
    const dx = x + 8 + Math.floor(hash(n, 7) * Math.max(1, w - 44));
    px(g, dx, y + FLOOR - 15, "#38221a", 24, 2);
    for (const o of [1, 21]) px(g, dx + o, y + FLOOR - 13, "#24140f", 2, 9);
    px(g, dx + 6, y + FLOOR - 23, "#241d22", 9, 8);
    px(g, dx + 7, y + FLOOR - 22, "#0d1016", 7, 5);
  }
}

const offices: Backdrop = {
  label: "Oficinas",
  theme: "office",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, [DARK, "#12090c", "#190d11"]);
      let n = seed;
      for (let y = 10; y < h; y += FLOOR) {
        for (let x = 0; x < w;) {
          const wide = 62 + Math.floor(hash(n, 8) * 46);
          room(g, x, y, wide, n++);
          px(g, x, y, SLAB, 4, FLOOR);
          px(g, x, y, SLAB_EDGE, 1, FLOOR);
          x += wide;
        }
        px(g, 0, y + FLOOR - 4, SLAB, w, 4);
        px(g, 0, y + FLOOR - 4, SLAB_EDGE, w, 1);
        // luminarias del cielorraso
        for (let x = 20; x < w; x += 58) px(g, x, y, "#3a2f2c", 22, 2);
      }
      // un bocado que atraviesa varios pisos: se ve el hueco y los hierros
      for (let x = 250; x < w; x += 640) {
        for (let y = 0; y < h; y++) {
          const half = 34 + Math.sin(y * 0.045 + x) * 12 + hash(x, y >> 2) * 9;
          px(g, Math.round(x - half), y, DARK, Math.round(half * 2), 1);
          if (y % FLOOR > FLOOR - 4) for (const s of [-1, 1]) px(g, Math.round(x + s * half - (s > 0 ? 9 : 0)), y, PAL.rust, 9, 1);
        }
        rope(g, x - 20, 0, x + 14, h * 0.6, 20, "#2a171b");
      }
      return;
    }
    // marcos y mamparas rotas, contra la cámara
    for (let x = 0; x < w; x += 190 + Math.floor(hash(x, seed) * 80)) {
      px(g, x, 0, PAL.roomVoid, 9, h);
      px(g, x, 0, "#2a171b", 1, h);
      px(g, x, 30, PAL.roomVoid, 100, 5);
      for (let k = 14; k < 96; k += 27) px(g, x + k, 0, PAL.roomVoid, 2, 30);
      // vidrio: solo quedan las puntas
      for (let i = 9; i < 90; i++) px(g, x + i, 35, "#1a1216", 1, Math.floor(hash((x + i) >> 2, 3) ** 3 * 26));
    }
    px(g, 0, 0, PAL.roomVoid, w, 10);
    for (let x = 0; x < w; x += 4) px(g, x, h - 5 - Math.floor(hash(x >> 2, seed) * 6), PAL.roomVoid, 4, 14);
  },
  live: (l) => {
    const { g, t } = l;
    // tubos que todavía tironean
    spread(l, l.far, 174, 30, (x, i) => {
      const row = 1 + Math.floor(hash(i, 4) * 4);
      const y = l.top + 10 + row * FLOOR;
      const on = hash(i, Math.floor(t * 8)) > 0.55 && (t * 0.3 + hash(i, 2) * 5) % 5 < 2.4;
      if (!on) return;
      px(g, x, y, "#d8c79a", 22, 2);
      g.globalAlpha = 0.09;
      for (let k = 0; k < 40; k += 2) px(g, x - k / 2, y + 2 + k, "#e8d6a8", 22 + k, 1);
      g.globalAlpha = 1;
    });
    // el ascensor sigue subiendo y bajando vacío
    spread(l, l.far, 640, 30, (x, i) => {
      const k = (Math.sin(t * 0.22 + i * 2) + 1) / 2;
      const y = l.top + Math.round(k * (l.tall - 60));
      px(g, x, l.top, "#070304", 24, l.tall);
      px(g, x + 11, l.top, "#24161a", 1, y - l.top);
      px(g, x + 2, y, "#2c1b17", 20, 30);
      px(g, x + 4, y + 3, "#5e4229", 16, 24);
      px(g, x + 11, y + 3, "#2c1b17", 1, 24);
    });
    // papeles que nunca terminan de caer
    for (let i = 0; i < 20; i++) {
      const y = (hash(i, 4) * l.h + t * (8 + hash(i, 6) * 7)) % (l.h + 10) - 5;
      const x = (((hash(i, 1) * 700 - l.near * 0.8 + Math.sin(t * 0.8 + i) * 22) % (l.w + 40)) + l.w + 40) % (l.w + 40) - 20;
      const face = Math.sin(t * 2.4 + i * 1.7);
      px(g, Math.round(x), Math.round(y), face > 0 ? "#6e6150" : "#40372f", face > 0.5 ? 3 : 2, Math.abs(face) > 0.4 ? 2 : 1);
    }
  },
};

export const OFFICE_BACKDROPS = { offices } satisfies Record<string, Backdrop>;
