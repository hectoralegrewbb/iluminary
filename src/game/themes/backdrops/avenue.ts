import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import { rope, spread, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondo de la avenida: frentes viejos con cúpulas y balcones, un obelisco partido y los cables del tranvía. */

const SKY = ["#080914", "#0e1022", "#161635", "#241f49", "#33285a"];
const WALL = "#101326";
const WALL_SIDE = "#0b0d1c";
const TRIM = "#1e2340";
const PANE = "#070812";

/** Media esfera con aguja, la firma de las esquinas. */
function dome(g: G, x: number, y: number, r: number) {
  for (let j = 0; j <= r; j++) {
    const half = Math.round(Math.sqrt(r * r - j * j) * 0.92);
    px(g, x - half, y - j, WALL, half * 2, 1);
    px(g, x - half, y - j, TRIM, 1, 1);
  }
  for (const k of [-0.5, 0, 0.5]) for (let j = 2; j < r - 1; j += 2) px(g, Math.round(x + k * Math.sqrt(r * r - j * j)), y - j, WALL_SIDE);
  px(g, x - r - 2, y, TRIM, r * 2 + 4, 2);
  px(g, x - 2, y - r - 5, WALL, 4, 6);
  px(g, x, y - r - 13, TRIM, 1, 9);
}

/** Un frente de piso a techo. `n` decide todo lo demás. */
function facade(g: G, x: number, w: number, top: number, h: number, n: number) {
  const broken = hash(n, 1) > 0.6;
  px(g, x, top, WALL, w, h - top);
  px(g, x + w - 3, top, WALL_SIDE, 3, h - top);
  px(g, x - 2, top, TRIM, w + 4, 2);
  px(g, x - 1, top + 4, TRIM, w + 2, 1);
  if (broken) for (let i = 0; i < w + 4; i++) {
    const bite = Math.floor(hash(i >> 2, n) ** 2 * 26 * (i / w));
    g.clearRect(x - 2 + i, top - 1, 1, bite);
  }
  else if (hash(n, 2) > 0.45) dome(g, x + Math.round(w * (hash(n, 3) > 0.5 ? 0.22 : 0.76)), top, 9 + Math.floor(hash(n, 4) * 7));
  const step = 9 + Math.floor(hash(n, 5) * 4);
  for (let y = top + 12; y < h - 34; y += 19) {
    for (let c = 6; c < w - 9; c += step) {
      const r = hash(x + c, y);
      if (broken && y < top + 34 && c > w * 0.5) continue;
      px(g, x + c - 1, y - 1, TRIM, 6, 1);
      px(g, x + c, y, r > 0.965 ? "#6a4a2c" : r > 0.93 ? "#1f3350" : PANE, 4, 9);
      if (r > 0.3) px(g, x + c + 2, y, WALL, 1, 9);
      // persianas caídas de un lado
      if (r < 0.16) for (let k = 0; k < 9; k += 2) px(g, x + c, y + k, TRIM, 4, 1);
      // balconcito
      if (hash(n, y) > 0.42) {
        px(g, x + c - 2, y + 9, TRIM, 8, 1);
        for (let k = -1; k < 6; k += 2) px(g, x + c + k, y + 6, TRIM, 1, 3);
      }
    }
    px(g, x, y + 13, WALL_SIDE, w, 1);
  }
  // planta baja: vidrieras y cortinas metálicas
  for (let c = 4; c < w - 14; c += 19) {
    px(g, x + c, h - 26, PANE, 15, 26);
    if (hash(c, n) > 0.4) for (let k = 0; k < 26; k += 3) px(g, x + c, h - 26 + k, "#141830", 15, 1);
    px(g, x + c - 1, h - 28, TRIM, 17, 2);
  }
}

/** Obelisco con la punta caída a su lado. */
function obelisk(g: G, x: number, h: number) {
  const top = Math.round(h * 0.2);
  for (let y = top; y < h; y++) {
    const half = 7 + ((y - top) / (h - top)) * 7;
    px(g, Math.round(x - half), y, "#1a1d38", Math.round(half * 2), 1);
    px(g, Math.round(x - half), y, "#2b3056", 2, 1);
    px(g, Math.round(x + half - 3), y, WALL_SIDE, 3, 1);
  }
  for (let i = -8; i < 9; i++) g.clearRect(x + i, top - 1, 1, Math.floor(6 + i * 0.7 + hash(i, 3) * 6));
  for (let k = 0; k < 3; k++) px(g, x - 1, top + 34 + k * 9, PANE, 2, 4);
  // la punta, clavada en la calle
  for (let i = 0; i < 26; i++) px(g, x + 26 + i, h - 30 + Math.round(i * 0.7), "#1a1d38", 9, 10 - Math.floor(i / 4));
}

const BLOCK = 860;

const boulevard: Backdrop = {
  label: "Avenida",
  theme: "avenue",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      const c = keptCanvas();
      c.width = w;
      c.height = h;
      const front = c.getContext("2d")!;
      // las mordidas borran: los frentes van aparte y después sobre el cielo
      for (let x = 430; x < w + 60; x += BLOCK) obelisk(front, x, h);
      let n = seed;
      for (let x = -20; x < w; n++) {
        const wide = 52 + Math.floor(hash(n, 7) * 44);
        const gap = Math.abs(((x + wide / 2 - 430 + BLOCK * 4) % BLOCK) - 0) < 60 || ((x + wide / 2 - 430 + BLOCK * 4) % BLOCK) > BLOCK - 60;
        if (!gap) facade(front, x, wide, Math.round(h * (0.3 + hash(n, 8) * 0.24)), h, n);
        x += wide + (hash(n, 9) > 0.75 ? 16 : 3);
      }
      bands(g, w, h, SKY);
      // la tapa que cubre el cielo, con sus costillas
      px(g, 0, 0, "#05060d", w, 12);
      for (let x = 0; x < w; x += 3) px(g, x, 12, "#05060d", 3, Math.floor(hash(x >> 3, seed) * 9));
      for (let x = 40; x < w; x += 130) px(g, x, 10, "#0b0c18", 5, 20);
      // más atrás, otra cuadra apenas dibujada
      for (let x = 0; x < w; x += 30) {
        const top = Math.round(h * (0.34 + hash(x, 4) * 0.16));
        px(g, x, top, "#181733", 27, h - top);
        for (let y = top + 6; y < h - 20; y += 8) for (let k = 4; k < 22; k += 7) if (hash(x + k, y) > 0.6) px(g, x + k, y, "#100f24", 3, 4);
      }
      g.drawImage(c, 0, 0);
      return;
    }
    // cables del tranvía, de columna a columna
    const EVERY = 150;
    for (let x = 0; x < w + EVERY; x += EVERY) {
      const top = 26 + Math.floor(hash(x, 2) * 16);
      px(g, x, top - 8, PAL.roadVoid, 4, h);
      px(g, x, top - 8, "#141830", 1, h);
      px(g, x - 16, top, PAL.roadVoid, 36, 2);
      for (const o of [-14, 17]) px(g, x + o, top + 2, PAL.roadVoid, 2, 5);
      const next = 26 + Math.floor(hash(x + EVERY, 2) * 16);
      if (hash(x, 5) > 0.22) rope(g, x - 13, top + 6, x + EVERY - 13, next + 6, 9, "#141830");
      else for (let i = 0; i < 46; i++) px(g, x - 13 + Math.round(i * 0.35), top + 6 + i, "#141830");
      rope(g, x + 18, top + 6, x + EVERY + 18, next + 6, 14, "#141830");
    }
    // copas peladas y techos de autos, contra la cámara
    for (let x = 0; x < w; x += 90 + Math.floor(hash(x, 3) * 120)) {
      const base = h - 4;
      if (hash(x, 6) > 0.5) {
        for (let i = 0; i < 44; i++) px(g, x + i, base - Math.round(Math.sin(Math.min(1, i / 9) * 1.57) * 8 + (i > 12 && i < 32 ? 6 : 0) - (i > 38 ? (i - 38) * 1.4 : 0)), PAL.roadVoid, 1, 20);
      } else {
        for (let j = 0; j < 54; j++) px(g, x + Math.round(Math.sin(j * 0.1) * 2), base - j, PAL.roadVoid, j < 20 ? 4 : 3, 1);
        for (const s of [-1, 1]) for (let i = 0; i < 26; i++) px(g, x + s * i, base - 40 - Math.round(i * 0.8 + Math.sin(i * 0.5) * 2), PAL.roadVoid, 2, 2);
      }
    }
    for (let x = 0; x < w; x += 4) px(g, x, h - 5 - Math.floor(hash(x, seed) * 5), PAL.roadVoid, 4, 12);
  },
  live: (l) => {
    const { g, t } = l;
    // una onda de semáforos que sigue cambiando a lo lejos, para nadie
    spread(l, l.far, 64, 20, (x, i) => {
      const y = l.top + Math.round(l.tall * 0.86);
      const k = (((t * 0.28 - i * 0.09) % 1) + 1) % 1;
      px(g, x, y - 2, "#0b0d1c", 3, 9);
      if (k < 0.45) px(g, x + 1, y + 4, "#a9b6d8", 1, 2);
      else if (k > 0.52) px(g, x + 1, y, "#b0642c", 1, 2);
    });
    // ventanas donde quedó algo prendido
    spread(l, l.far, 310, 20, (x, i) => {
      const on = hash(i, Math.floor(t * 7)) > 0.35;
      const y = l.top + Math.round(l.tall * (0.55 + hash(i, 3) * 0.2));
      if (on) px(g, x, y, hash(i, 5) > 0.5 ? "#24486e" : "#5a3a22", 4, 8);
    });
    // ceniza y papeles que cruzan de costado
    for (let i = 0; i < 16; i++) {
      const speed = 7 + hash(i, 2) * 9;
      const x = (((hash(i, 1) * 700 - l.near * 0.9 - t * speed) % (l.w + 40)) + l.w + 40) % (l.w + 40) - 20;
      const y = (hash(i, 4) * l.h + t * (4 + hash(i, 6) * 5) + Math.sin(t + i) * 6) % l.h;
      px(g, Math.round(x), Math.round(y), i % 3 ? PAL.roadEdge : PAL.ashDark, Math.sin(t * 2 + i) > 0 ? 2 : 1, 1);
    }
  },
};

export const AVENUE_BACKDROPS = { boulevard } satisfies Record<string, Backdrop>;
