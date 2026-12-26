import { NEON, PAL } from "@/game/palette";
import { disc, rope, shaft, spread, type Backdrop, type G, type Live } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondos del bosque: monte cerrado, campamento, ciénaga, copas y la tapa del cielo. */

const TINY = [PAL.mossGlowDark, PAL.violetDark, NEON.spark[0]];

function trunk(g: G, x: number, h: number, w: number, tone: string, n: number, fungi = true) {
  for (let y = 0; y < h; y++) {
    const flare = Math.max(0, y - h + 40) * 0.5 + Math.max(0, 50 - y) * 0.35;
    px(g, Math.round(x + Math.sin(y * 0.025 + n) * 3 - flare - w / 2), y, tone, Math.round(w + flare * 2), 1);
  }
  if (!fungi) return;
  for (let y = 50; y < h - 24; y += 28 + Math.floor(hash(n, y) * 40)) {
    const c = NEON[hash(y, n) > 0.5 ? "life" : "spark"];
    const side = hash(n + y, 2) > 0.5 ? 1 : -1;
    const fx = Math.round(x + Math.sin(y * 0.025 + n) * 3 + (side * w) / 2);
    for (let k = 0; k < 3; k++) px(g, fx + (side > 0 ? 0 : -7 + k), y + k, c[k ? 0 : 1], 7 - k, 1);
  }
}

function branch(g: G, x0: number, y0: number, x1: number, y1: number, thick: number, tone: string) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const w = Math.max(1, Math.round(thick * (1 - k * 0.7)));
    px(g, Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + Math.sin(k * 5) * 3), tone, w, w);
  }
}

function leaves(g: G, x: number, y: number, r: number, tone: string, n: number) {
  for (let i = 0; i < r * 2.4; i++) {
    const a = hash(i, n) * Math.PI * 2;
    const d = Math.sqrt(hash(n, i)) * r;
    disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 3 + Math.floor(hash(i, i + n) * 5), tone);
  }
}

/** Luciérnagas lejanas: van y vienen, y titilan sin ponerse de acuerdo. */
function fireflies(l: Live, count: number) {
  for (let i = 0; i < count; i++) {
    const lit = Math.sin(l.t * (0.8 + hash(i, 1)) + i * 3);
    if (lit < 0.1) continue;
    const x = (((hash(i, 2) * 1400 + Math.sin(l.t * 0.3 + i) * 30 - l.far) % (l.w + 40)) + l.w + 40) % (l.w + 40) - 20;
    const y = l.h * (0.2 + hash(i, 3) * 0.7) + Math.sin(l.t * 0.5 + i * 2) * 14;
    px(l.g, Math.round(x), Math.round(y), lit > 0.7 ? PAL.mossGlow : PAL.mossGlowDark, lit > 0.9 ? 2 : 1, 1);
  }
}

const woods: Backdrop = {
  label: "Monte",
  theme: "forest",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#04090d", "#07161c", "#0a2126", "#0c2a2c", "#07161c"]);
      for (let x = -10; x < w; x += 26 + Math.floor(hash(x, seed) * 26)) trunk(g, x, h, 8 + Math.floor(hash(x, 3) * 10), "#0a1d23", x, false);
      for (let x = 10; x < w; x += 58 + Math.floor(hash(x, seed + 2) * 60)) trunk(g, x, h, 18 + Math.floor(hash(x, 5) * 18), "#071419", x + seed);
      for (let i = 0; i < w / 5; i++) px(g, Math.floor(hash(i, seed + 7) * w), Math.floor(hash(seed + 7, i) * h), TINY[i % 3]);
      return;
    }
    for (let x = 0; x < w; x += 2) {
      const d = 14 + Math.floor(hash(Math.floor(x / 10), seed) * 24) + Math.round(Math.sin(x * 0.08) * 7);
      px(g, x, 0, "#050e12", 2, d);
    }
    for (let x = 6; x < w; x += 26 + Math.floor(hash(x, seed + 1) * 44)) {
      const len = 30 + Math.floor(hash(seed, x) * 100);
      rope(g, x, 14, x + 6, 14 + len, 0, PAL.barkDark);
      for (let y = 0; y < len; y++) px(g, Math.round(x + Math.sin(y * 0.06 + x) * 3), 14 + y, PAL.barkDark);
      if (hash(x, 3) > 0.4) px(g, Math.round(x + Math.sin(len * 0.06 + x) * 3) - 1, 14 + len, hash(x, 4) > 0.5 ? PAL.violetDark : PAL.mossGlowDark, 3, 3);
    }
    for (let x = 0; x < w; x += 3) {
      const fh = Math.floor(hash(x, seed + 4) * 18) + Math.round(Math.sin(x * 0.1) * 6) + 10;
      px(g, x, h - fh, "#050e12", 3, fh);
    }
  },
  live: (l) => {
    fireflies(l, 46);
    spread(l, l.far, 210, 60, (x, i) => shaft(l.g, x, -4, l.h * 0.9, 6, 46, 40, PAL.mossGlowDark, 0.1 + Math.sin(l.t * 0.6 + i) * 0.05));
  },
};

const camp: Backdrop = {
  label: "Campamento",
  theme: "forest",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#060a10", "#0c1a1e", "#182620", "#2a2a1c", "#182620"]);
      for (let x = 0; x < w; x += 46 + Math.floor(hash(x, seed) * 50)) trunk(g, x, h, 14 + Math.floor(hash(x, 3) * 16), "#0a1a1c", x + seed, false);
      // casas en los árboles, puentes entre una y otra
      let last: [number, number] | null = null;
      for (let x = 40; x < w; x += 110 + Math.floor(hash(x, seed + 4) * 60)) {
        const y = Math.floor(h * (0.34 + hash(x, 6) * 0.34));
        trunk(g, x, h, 20, "#081416", x, false);
        px(g, x - 24, y, "#0b1b1c", 48, 4);
        px(g, x - 17, y - 20, "#0b1b1c", 34, 20);
        for (let k = 0; k < 14; k++) px(g, x - 22 + k, y - 20 - k, "#0b1b1c", 44 - k * 2, 1);
        const lit = hash(x, 8) > 0.35;
        px(g, x - 9, y - 14, lit ? PAL.emberDark : "#050b0c", 6, 7);
        px(g, x + 4, y - 14, lit && hash(x, 9) > 0.4 ? PAL.emberDark : "#050b0c", 6, 7);
        if (lit) px(g, x - 8, y - 13, PAL.ember, 4, 4);
        if (last) {
          rope(g, last[0] + 24, last[1] + 1, x - 24, y + 1, 16, "#0d2020", 2);
          rope(g, last[0] + 24, last[1] - 8, x - 24, y - 8, 14, "#0d2020");
        }
        last = [x, y];
      }
      return;
    }
    for (let x = 20; x < w; x += 170 + Math.floor(hash(x, seed) * 130)) {
      trunk(g, x, h, 26, "#050c0e", x, false);
      branch(g, x, h * 0.3, x + 90, h * 0.2, 8, "#050c0e");
      leaves(g, x + 84, h * 0.2, 26, "#050c0e", x);
      // escalera de soga
      for (let y = Math.floor(h * 0.3); y < h * 0.8; y += 7) px(g, x + 18, y, "#0f2222", 9, 1);
      px(g, x + 18, Math.floor(h * 0.3), "#0f2222", 1, Math.floor(h * 0.5));
      px(g, x + 26, Math.floor(h * 0.3), "#0f2222", 1, Math.floor(h * 0.5));
    }
  },
  live: (l) => {
    const { g, t } = l;
    fireflies(l, 22);
    // faroles de papel que se hamacan
    spread(l, l.near, 74, 10, (x, i) => {
      const y = Math.round(l.h * (0.12 + hash(i, 4) * 0.2));
      const s = Math.sin(t * 0.9 + i) * 4;
      rope(g, x, 0, x + s, y, 0, "#0f2222");
      if (hash(i, 5) < 0.45) return void px(g, Math.round(x + s) - 2, y, "#142624", 5, 6);
      px(g, Math.round(x + s) - 2, y, PAL.emberDark, 5, 6);
      px(g, Math.round(x + s) - 1, y + 1, Math.sin(t * 7 + i * 3) > -0.6 ? PAL.emberLight : PAL.ember, 3, 4);
    });
    spread(l, l.far, 230, 30, (x, i) => {
      for (let k = 0; k < 9; k++) {
        const v = (t * 0.09 + k / 9) % 1;
        g.globalAlpha = 0.22 * (1 - v);
        disc(g, x + Math.sin(v * 6 + i) * 8 + v * 24, l.h * 0.66 - v * 110, 3 + Math.floor(v * 9), "#786a96");
        g.globalAlpha = 1;
      }
    });
  },
};

const swamp: Backdrop = {
  label: "Ciénaga",
  theme: "forest",
  paint: (g, w, h, seed, layer) => {
    const sea = Math.floor(h * 0.62);
    if (layer === "far") {
      bands(g, w, sea, ["#070814", "#0f1430", "#1b1f4a", "#2c2a60"]);
      disc(g, Math.floor(w * 0.3), Math.floor(sea * 0.45), 26, "#2c2a60");
      for (let x = 0; x < w; x += 34 + Math.floor(hash(x, seed) * 40)) {
        const th = 40 + Math.floor(hash(x, 2) * 90);
        branch(g, x, sea, x + (hash(x, 3) - 0.5) * 30, sea - th, 6, "#0d1028");
        for (let k = 0; k < 4; k++) branch(g, x + (hash(x, 3) - 0.5) * 20, sea - th * (0.5 + k * 0.14), x + (hash(k, x) - 0.5) * 70, sea - th * (0.8 + k * 0.12), 3, "#0d1028");
      }
      bands(g, w, 1, ["#2c2a60", "#2c2a60"]);
      for (let y = sea; y < h; y++) px(g, 0, y, ["#171a40", "#12143a", "#0d1030", "#090b22"][Math.min(3, Math.floor(((y - sea) / (h - sea)) * 4))], w, 1);
      for (let i = 0; i < w / 3; i++) px(g, Math.floor(hash(i, 5) * w), sea + Math.floor(hash(5, i) ** 1.5 * (h - sea)), "#2c2a60", 4 + Math.floor(hash(i, i) * 14), 1);
      return;
    }
    for (let x = 0; x < w; x += 90 + Math.floor(hash(x, seed) * 120)) {
      // raíces en arco que salen del agua
      for (let k = 0; k < 3; k++) rope(g, x + k * 16, h, x + 40 + k * 12, h, -(60 + hash(k, x) * 80), "#06081a", 5);
      trunk(g, x + 34, h, 13, "#06081a", x, false);
      leaves(g, x + 34, h * 0.1, 40, "#06081a", x);
    }
  },
  live: (l) => {
    const { g, t } = l;
    const sea = l.top + Math.floor(l.tall * 0.62);
    for (let i = 0; i < 40; i++) {
      const y = sea + Math.round(hash(i, 1) ** 1.4 * l.tall * 0.38);
      const x = (((hash(i, 2) * 1100 - l.far + Math.sin(t * 0.4 + i) * 12) % (l.w + 60)) + l.w + 60) % (l.w + 60) - 30;
      const k = Math.sin(t * 1.1 + i * 2);
      if (k > 0) px(g, Math.round(x), y, i % 6 ? "#3a3a7a" : PAL.mossGlowDark, Math.round(6 + k * 16), 1);
    }
    // niebla en tiras
    for (let r = 0; r < 4; r++) {
      g.globalAlpha = 0.13;
      for (let i = -1; i < 5; i++) {
        const x = i * 190 + ((t * (5 + r * 3)) % 190) - (l.near % 190);
        disc(g, x, sea + 8 - r * 14, 9 + r * 2, "#6a6ac0");
        px(g, Math.round(x - 60), Math.round(sea + 8 - r * 14), "#6a6ac0", 140, 7);
      }
      g.globalAlpha = 1;
    }
    // medusas enormes a lo lejos
    spread(l, l.far, 260, 40, (x, i) => {
      const y = l.h * (0.26 + hash(i, 3) * 0.2) + Math.sin(t * 0.5 + i * 2) * 14;
      const r = 13 + Math.floor(hash(i, 4) * 8) + Math.round(Math.sin(t * 1.4 + i) * 2);
      g.globalAlpha = 0.6;
      for (let j = -r; j <= 0; j++) {
        const half = Math.floor(Math.sqrt(r * r - j * j));
        px(g, Math.round(x - half), Math.round(y + j * 0.8), j > -4 ? PAL.violet : PAL.violetDark, half * 2, 1);
      }
      for (let k = -2; k <= 2; k++) for (let j = 0; j < 26; j += 2) px(g, Math.round(x + k * r * 0.35 + Math.sin(j * 0.25 + t * 2 + k) * 3), Math.round(y + j), PAL.violetDark, 1, 2);
      g.globalAlpha = 1;
    });
    fireflies(l, 16);
  },
};

const canopy: Backdrop = {
  label: "Copas",
  theme: "forest",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#0c1c3a", "#0e2a40", "#0c2f36", "#0a2226", "#061318"]);
      for (let i = 0; i < (w * h) / 5200; i++) leaves(g, hash(i, seed) * w, hash(seed, i) * h, 22 + hash(i, 3) * 26, hash(i, 4) > 0.5 ? "#0b2a2e" : "#09201f", i + seed);
      for (let i = 0; i < h / 40; i++) {
        const y = hash(i, 9) * h;
        const x = hash(9, i) * w;
        branch(g, x, y, x + (hash(i, 1) > 0.5 ? 1 : -1) * 150, y - 40, 9, "#07171b");
      }
      return;
    }
    for (const x of [Math.floor(w * 0.12), Math.floor(w * 0.56), Math.floor(w * 0.92)]) {
      trunk(g, x, h, 34, "#050f13", x, false);
      for (let y = 40; y < h; y += 110) {
        const s = hash(x, y) > 0.5 ? 1 : -1;
        branch(g, x, y + 40, x + s * 110, y, 10, "#050f13");
        leaves(g, x + s * 104, y, 24, "#050f13", x + y);
      }
    }
  },
  live: (l) => {
    const { g, t } = l;
    for (let i = 0; i < 26; i++) {
      const k = (t * (0.03 + hash(i, 1) * 0.04) + hash(i, 2)) % 1;
      const x = hash(i, 3) * l.w + Math.sin(k * 12 + i) * 16;
      px(g, Math.round(x), Math.round(k * l.h), i % 4 ? "#1c5a50" : PAL.mossGlowDark, 1 + (Math.floor(t * 3 + i) % 2), 1);
    }
    spread(l, l.far, 160, 50, (x, i) => shaft(g, x, -4, l.h, 5, 34, 60, "#6fb0d0", 0.09 + Math.sin(t * 0.5 + i * 2) * 0.04));
    fireflies(l, 24);
  },
};

/** Las chapas de la tapa: también se abren en el final. */
export function paintPlates(g: G, w: number, h: number, seed: number) {
  // placas remachadas, corridas fila por medio
  for (let y = 0; y < h; y += 40) {
    for (let x = -((y / 40) % 2) * 45; x < w; x += 90) {
      px(g, x, y, hash(x, y + seed) > 0.5 ? "#151a22" : "#11151c", 89, 39);
      px(g, x, y, "#252c38", 89, 1);
      for (const [a, b] of [[4, 4], [82, 4], [4, 33], [82, 33]]) px(g, x + a, y + b, "#2f3846", 2, 2);
      if (hash(x, y) > 0.7) for (let i = 0; i < 26; i++) px(g, x + 14 + i * 2, y + 12 + Math.floor(hash(x, i) * 9), "#1d3a34", 2, 1);
    }
  }
}

const lid: Backdrop = {
  label: "La tapa del cielo",
  theme: "forest",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#0b0d14", "#0d1218", "#0a1a1e", "#0c2426", "#07161a"]);
      paintPlates(g, w, h * 0.62, seed);
      for (let x = 0; x < w; x += 40 + Math.floor(hash(x, seed) * 40)) trunk(g, x, h, 10, "#081316", x, false);
      return;
    }
    // andamio abandonado
    for (let x = 16; x < w; x += 130 + Math.floor(hash(x, seed) * 90)) {
      for (const o of [0, 44]) px(g, x + o, 0, "#070c10", 4, h);
      for (let y = 10; y < h; y += 46) {
        px(g, x - 6, y, "#070c10", 60, 4);
        for (let k = 0; k < 44; k++) px(g, x + (y % 92 < 46 ? k : 44 - k), y + k, "#070c10", 2, 2);
      }
      rope(g, x + 48, 14, x + 150, 26, 40, "#070c10", 2);
    }
    leaves(g, w * 0.4, h * 0.96, 60, "#050d10", seed);
  },
  live: (l) => {
    const { g, t } = l;
    // luz que se cuela por las juntas; con la máquina andando, entra a raudales
    const force = l.powered ? 0.3 : 0.07;
    spread(l, l.far, 90, 60, (x, i) => {
      if (hash(i, 2) < (l.powered ? 0.1 : 0.55)) return;
      const k = 0.6 + Math.sin(t * (l.powered ? 3 : 0.7) + i * 3) * 0.4;
      shaft(g, x, 0, l.h, l.powered ? 6 : 1, l.powered ? 40 : 14, 18, PAL.skyWarm, force * k);
      px(g, x - 1, 0, l.powered ? PAL.sun : PAL.goldDark, 3, 30);
    });
    for (let i = 0; i < 30; i++) {
      const k = (t * (0.05 + hash(i, 1) * 0.05) + hash(i, 2)) % 1;
      px(g, Math.round(hash(i, 3) * l.w + Math.sin(t + i) * 4), Math.round(k * l.h), i % 4 ? "#2f3846" : PAL.goldDark);
    }
    fireflies(l, 14);
  },
};

export const FOREST_BACKDROPS = { woods, camp, swamp, canopy, lid } satisfies Record<string, Backdrop>;
