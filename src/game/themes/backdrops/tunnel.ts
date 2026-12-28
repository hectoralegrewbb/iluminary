import { PAL } from "@/game/palette";
import { rope, shaft, spread, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondo del subterráneo: la bóveda de una estación, vías, formaciones paradas y, cada tanto, un tren que no para. */

const WALL = "#0b1719";
const RIB = "#13282b";
const RIB_EDGE = "#234244";
const DARK = "#050b0d";
const TILE_DIM = "#1a3234";
/** Alto de cada nivel de vías, en parte de la capa. */
const RAILS = [0.46, 0.9];
const EVERY = 170;
/** Segundos entre un tren y el siguiente. */
const LAP = 15;

/** Una formación parada: coches a oscuras, alguno con luz de emergencia. */
function cars(g: G, x: number, y: number, n: number, seed: number) {
  for (let c = 0; c < n; c++) {
    const cx = x + c * 84;
    const drop = hash(c, seed) > 0.72 ? 4 : 0;
    px(g, cx, y - 34 + drop, "#182f33", 80, 32);
    px(g, cx + 3, y - 36 + drop, "#1f3b3f", 74, 2);
    px(g, cx, y - 14 + drop, "#234a49", 80, 3);
    for (let k = 0; k < 5; k++) {
      const lit = hash(c * 7 + k, seed) > 0.86;
      px(g, cx + 5 + k * 15, y - 30 + drop, lit ? "#55542f" : "#070f11", 10, 12);
      if (k % 2) px(g, cx + 5 + k * 15, y - 30 + drop, "#0c191b", 10, 26);
    }
    px(g, cx + 80, y - 26 + drop, DARK, 4, 20);
    for (const o of [10, 62]) px(g, cx + o, y - 3, DARK, 12, 5);
  }
}

/** Un nivel de la estación: bóveda, pared de azulejo, vías y alguna formación parada. */
function platform(g: G, w: number, from: number, rail: number, foot: number, seed: number) {
  const top = from + Math.round((rail - from) * 0.42);
  px(g, 0, top, WALL, w, rail - top);
  for (let y = top; y < rail - 6; y += 6) for (let x = ((y / 6) % 2) * 5; x < w; x += 10) if (hash(x, y) > 0.35) px(g, x, y, hash(y, x) > 0.8 ? TILE_DIM : "#102022", 9, 5);
  px(g, 0, top + 8, "#17433f", w, 5);
  for (let x = 60; x < w; x += 230) {
    px(g, x, top + 18, RIB_EDGE, 62, 26);
    px(g, x + 2, top + 20, DARK, 58, 22);
    for (let k = 0; k < 9; k++) if (hash(k, x + from) > 0.4) px(g, x + 4 + k * 6, top + 24 + (k % 3) * 4, "#1d2f2d", 5, 10);
  }
  // costillas de la bóveda: arcos de lado a lado
  for (let x = 0; x < w + EVERY; x += EVERY) {
    for (let i = 0; i < EVERY / 2; i++) {
      const y = Math.round(from + 14 + (1 - Math.sqrt(1 - (1 - i / (EVERY / 2)) ** 2)) * (top - from - 6));
      for (const s of [-1, 1]) {
        const cx = x + EVERY / 2 + s * (EVERY / 2 - i);
        px(g, cx, from, DARK, 1, Math.max(0, y - 9 - from));
        px(g, cx, y - 9, RIB, 1, 9);
        px(g, cx, y, RIB_EDGE, 1, 1);
      }
    }
    px(g, x - 7, top - 4, RIB, 14, rail - top + 4);
    px(g, x - 7, top - 4, RIB_EDGE, 1, rail - top + 4);
    px(g, x - 10, top - 6, RIB_EDGE, 20, 3);
  }
  // balasto, durmientes y rieles
  px(g, 0, rail, "#0a1314", w, foot - rail);
  for (let x = 0; x < w; x += 9) px(g, x, rail + 2, "#1c130e", 6, 4);
  for (const o of [0, 9]) px(g, 0, rail + o, "#456464", w, 1);
  for (let x = 0; x < w; x += 3) if (hash(x, 9) > 0.5) px(g, x, rail + 11 + Math.floor(hash(x, 2) * Math.max(1, foot - rail - 12)), "#142224", 2, 1);
  for (let x = 120; x < w; x += 620) cars(g, x, rail, 3, seed + x);
}

const tunnel: Backdrop = {
  label: "Subterráneo",
  theme: "subway",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, [DARK, "#081113", "#0c1a1c", "#0d1f21"]);
      RAILS.forEach((k, i) => platform(g, w, i ? Math.floor(h * RAILS[i - 1]) + 22 : 0, Math.floor(h * k), i < RAILS.length - 1 ? Math.floor(h * k) + 22 : h, seed + i * 7));
      return;
    }
    // columnas de andén contra la cámara, con sus remaches
    for (let x = 30; x < w; x += 210 + Math.floor(hash(x, seed) * 60)) {
      px(g, x, 0, PAL.tileVoid, 13, h);
      px(g, x, 0, "#122628", 1, h);
      for (let y = 10; y < h; y += 18) for (const o of [3, 9]) px(g, x + o, y, "#122628");
      for (let i = 0; i < 24; i++) for (const s of [0, 1]) px(g, s ? x + 13 + i : x - 1 - i, 22, PAL.tileVoid, 1, Math.max(0, 22 - i));
      px(g, 0, 14, PAL.tileVoid, w, 9);
      if (hash(x, 5) > 0.4) rope(g, x + 12, 23, x + 120, 23, 16, "#0f2022");
    }
    for (let x = 0; x < w; x += 4) px(g, x, h - 5 - Math.floor(hash(x >> 2, seed) * 4), PAL.tileVoid, 4, 12);
  },
  live: (l) => {
    const { g, t } = l;
    // los que nunca paran: pasan enteros, con las luces prendidas y nadie adentro
    RAILS.forEach((r, n) => {
      const rail = l.top + Math.floor(l.tall * r);
      const k = ((t + n * 8) % LAP) / LAP;
      if (k < 0.34) {
        const long = 520;
        const run = l.w + long + 80;
        const x = Math.round(n ? -long - 40 + (k / 0.34) * run : l.w + 40 - (k / 0.34) * run);
        px(g, x, rail - 36, "#1d3a3d", long, 34);
        px(g, x, rail - 15, "#2b615c", long, 3);
        for (let c = 0; c < long - 12; c += 15) px(g, x + 4 + c, rail - 31, Math.floor(t * 12 + c) % 23 ? "#9c8f58" : "#2a3326", 10, 12);
        for (let c = 84; c < long; c += 84) px(g, x + c, rail - 32, DARK, 3, 30);
        g.globalAlpha = 0.12;
        px(g, n ? x + long : x - 70, rail - 26, "#e8dca0", 70, 18);
        g.globalAlpha = 1;
        if (Math.floor(t * 20) % 5 === 0) px(g, x + 40 + (Math.floor(t * 170) % (long - 80)), rail + 1, "#bfe8ff", 3, 2);
      }
      // señales de vía: cambian cuando el tren pasó
      spread(l, l.far, 340, 20, (x) => {
        const y = rail - 52;
        px(g, x, y, DARK, 6, 14);
        px(g, x + 2, y + 14, DARK, 2, 38);
        px(g, x + 2, y + 2, k < 0.4 ? "#a83a2e" : "#241012", 2, 3);
        px(g, x + 2, y + 8, k < 0.4 ? "#0d1f1c" : "#2f9c83", 2, 3);
      });
    });
    // tubos que titilan, con su cono de luz
    spread(l, l.far, 290, 60, (x, i) => {
      const on = hash(i, Math.floor(t * 9)) > (hash(i, 1) > 0.5 ? 0.12 : 0.75);
      const y = l.top + Math.round(l.tall * (hash(i, 6) > 0.5 ? 0.17 : 0.62));
      px(g, x - 12, y, on ? "#a9c4b4" : "#182c2d", 24, 2);
      if (on) shaft(g, x, y + 3, 90, 24, 70, 0, "#86b0a8", 0.07);
    });
  },
};

export const TUNNEL_BACKDROPS = { tunnel } satisfies Record<string, Backdrop>;
