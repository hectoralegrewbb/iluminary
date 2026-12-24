import { NEON, PAL } from "@/game/palette";
import { disc, neonAt, rope, shaft, spread, taper, type Backdrop, type G } from "@/game/themes/backdrops/kit";
import { bands, hash, px } from "@/game/themes/kit";

/** Fondos de la ciudad aérea. Cada zona tiene su color, su silueta y su propio movimiento. */

const INK = "#0a0e22";

/** Siluetas de torres: aguja, disco, anillo, cono dado vuelta y bloque. */
function tower(g: G, x: number, h: number, n: number, body: string, edge: string) {
  const kind = Math.floor(hash(n, 1) * 5);
  const w = 22 + Math.floor(hash(n, 2) * 26);
  const top = Math.floor(h * (0.22 + hash(n, 3) * 0.34));
  const lights = (x0: number, y0: number, cols: number, rows: number, gap = 6) => {
    const c = neonAt(n);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) if (hash(i + n, r + 5) > 0.66) px(g, Math.round(x0 + i * 4), y0 + r * gap, hash(r, i + n) > 0.8 ? c[1] : c[0], 2, 2);
  };
  if (kind === 0) {
    taper(g, x, top - 60, 60, 1, w * 0.5, body);
    taper(g, x, top, h - top, w * 0.5, w, body);
    lights(x - 6, top + 16, 3, 14);
  } else if (kind === 1) {
    taper(g, x, top + 12, h - top, 7, 10, body);
    for (let k = 0; k < 3; k++) {
      const y = top + k * 34;
      taper(g, x, y, 5, w * 1.2, w * 1.9, body);
      taper(g, x, y + 5, 9, w * 1.9, w * 0.4, body);
      px(g, Math.round(x - w * 0.9), y + 5, edge, Math.round(w * 1.8), 1);
      lights(x - w * 0.7, y + 7, Math.floor(w / 3), 1);
    }
  } else if (kind === 2) {
    disc(g, x, top + 26, 30, body, 20);
    taper(g, x, top + 54, h - top, 8, 16, body);
    px(g, x - 3, top - 8, body, 6, 60);
    lights(x - 2, top + 62, 2, 12);
  } else if (kind === 3) {
    taper(g, x, top, 70, w * 1.4, 6, body);
    px(g, Math.round(x - w * 0.7), top, edge, Math.round(w * 1.4), 1);
    taper(g, x, top + 70, 16, 6, 2, body);
    px(g, x - 1, top + 86, neonAt(n)[1], 2, 5);
    lights(x - w * 0.5, top + 6, Math.floor(w / 4), 5);
  } else {
    px(g, Math.round(x - w / 2), top, body, w, h - top);
    px(g, Math.round(x - w / 2), top, edge, w, 1);
    px(g, Math.round(x - w / 2) + 4, top - 14, body, 3, 14);
    lights(x - w / 2 + 4, top + 8, Math.floor((w - 6) / 4), 16);
  }
}

const skyline: Backdrop = {
  label: "Horizonte",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, [PAL.hullVoid, "#0b1030", "#1a1c4a", "#352457", "#4a2a5c"]);
      for (let i = 0; i < w / 6; i++) px(g, Math.floor(hash(i, seed) * w), Math.floor(hash(seed, i) * h * 0.5), hash(i, 4) > 0.85 ? PAL.hullEdge : PAL.hull);
      for (let x = 20; x < w; x += 60 + Math.floor(hash(x, seed) * 50)) tower(g, x, h, x + seed, "#1a1c46", "#2c2a5e");
      for (let x = 50; x < w; x += 110 + Math.floor(hash(x, seed + 1) * 90)) tower(g, x, h, x + seed + 9, "#11143a", "#262a5c");
      return;
    }
    for (let x = 10; x < w; x += 150 + Math.floor(hash(x, seed) * 160)) {
      // grúas que sostienen hileras de cápsulas
      const y = 30 + Math.floor(hash(seed, x) * h * 0.3);
      const len = 60 + Math.floor(hash(x, 7) * 60);
      px(g, x, 0, INK, 5, h);
      for (let i = 0; i < h; i += 10) for (let k = 0; k < 5; k++) px(g, x + 5 + k, i + k, INK);
      px(g, x + 9, 0, INK, 3, h);
      px(g, x - 14, y, INK, len, 4);
      for (let k = 0; k < len / 18; k++) {
        const cx = x + 8 + k * 18;
        const drop = 8 + Math.floor(hash(k, x) * 18);
        px(g, cx + 3, y + 4, INK, 1, drop);
        px(g, cx, y + 4 + drop, INK, 8, 16);
        const c = neonAt(k + x);
        px(g, cx + 1, y + 6 + drop, c[0], 6, 12);
        if (hash(x, k) > 0.5) px(g, cx + 2, y + 8 + drop, c[1], 1, 6);
      }
    }
  },
  live: (l) => {
    const { g, t } = l;
    // tránsito: tres rutas curvas, cada una con su ritmo y su sentido
    for (let r = 0; r < 4; r++) {
      const c = NEON[(["gold", "spark", "rose", "spark"] as const)[r]];
      const s = r % 2 ? -1 : 1;
      for (let i = 0; i < 26; i++) {
        const x = (((i * 47 + hash(i, r) * 30 + s * t * (16 + r * 7) - l.far) % (l.w + 80)) + l.w + 80) % (l.w + 80) - 40;
        const y = l.h * (0.26 + r * 0.15) + Math.sin((x + l.far) * 0.011 + r * 2) * 16;
        px(g, Math.round(x), Math.round(y), c[2], 2, 1);
        px(g, Math.round(x - s * 3), Math.round(y), c[0], 3, 1);
      }
    }
    // un carguero enorme cruza cada tanto, con su carga a la vista
    const sx = l.w + 160 - ((t * 9 + 100) % (l.w + 520));
    const sy = Math.round(l.h * 0.2 + Math.sin(t * 0.3) * 3);
    px(g, sx, sy, "#0d1230", 150, 12);
    taper(g, sx + 75, sy + 12, 8, 150, 110, "#0d1230");
    px(g, sx, sy, PAL.hull, 150, 1);
    px(g, sx + 118, sy - 9, "#0d1230", 22, 9);
    for (let i = 0; i < 7; i++) {
      const c = neonAt(i + 3);
      px(g, sx + 12 + i * 15, sy + 21, "#0d1230", 8, 14);
      px(g, sx + 13 + i * 15, sy + 22, c[0], 6, 12);
      px(g, sx + 13 + i * 15, Math.round(sy + 24 + Math.sin(t * 2 + i)), c[1], 6, 1);
    }
    px(g, sx + 150, sy + 4, Math.floor(t * 14) % 2 ? NEON.spark[3] : NEON.spark[2], 5, 4);
    if (Math.floor(t * 1.6) % 2) px(g, sx - 1, sy + 2, PAL.rose, 2, 2);
    spread(l, l.far, 90, 10, (x, i) => {
      if (Math.sin(t * 2 + i * 1.7) > 0.7) px(g, x, Math.round(l.h * (0.18 + hash(i, 8) * 0.2)), PAL.rose, 2, 2);
    });
  },
};

const GEAR = "#171c30";
function gear(g: G, x: number, y: number, r: number, a: number, body: string, rim: string) {
  disc(g, x, y, r, body, Math.floor(r * 0.45));
  g.fillStyle = body;
  const teeth = Math.round(r / 3.2);
  for (let i = 0; i < teeth; i++) {
    const k = a + (i / teeth) * Math.PI * 2;
    g.fillRect(Math.round(x + Math.cos(k) * (r + 2)) - 3, Math.round(y + Math.sin(k) * (r + 2)) - 3, 6, 6);
  }
  for (let i = 0; i < 3; i++) {
    const k = a + (i / 3) * Math.PI * 2;
    for (let j = 0; j < r * 0.9; j += 2) g.fillRect(Math.round(x + Math.cos(k) * j) - 2, Math.round(y + Math.sin(k) * j) - 2, 4, 4);
  }
  g.fillStyle = rim;
  for (let i = -8; i <= 8; i++) g.fillRect(Math.round(x + Math.cos(-Math.PI / 2 + i * 0.09) * r), Math.round(y + Math.sin(-Math.PI / 2 + i * 0.09) * r), 2, 1);
}

const factory: Backdrop = {
  label: "Planta de montaje",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#0a0a16", "#14122a", "#2a1a30", "#4a2428", "#2a1a30"]);
      for (let x = 0; x < w; x += 44 + Math.floor(hash(x, seed) * 40)) {
        const bw = 30 + Math.floor(hash(x, 2) * 40);
        const y = Math.floor(h * (0.3 + hash(x, 3) * 0.35));
        px(g, x, y, "#15142c", bw, h - y);
        px(g, x, y, "#2c2440", bw, 1);
        if (hash(x, 4) > 0.45) {
          px(g, x + 6, y - 34, "#15142c", 9, 34);
          px(g, x + 5, y - 36, "#2c2440", 11, 3);
        }
        for (let r = 0; r < 5; r++) for (let i = 0; i < bw / 9; i++) if (hash(i + x, r) > 0.72) px(g, x + 4 + i * 8, y + 10 + r * 12, NEON.ember[hash(r, i + x) > 0.7 ? 1 : 0], 4, 3);
      }
      return;
    }
    // caños gruesos con codos, bridas y válvulas
    for (let k = 0; k < 4; k++) {
      let y = Math.floor(h * (0.12 + k * 0.23));
      for (let x = 0; x < w; ) {
        const len = 50 + Math.floor(hash(x, k + seed) * 120);
        px(g, x, y, "#0c0f20", len, 9);
        px(g, x, y + 1, "#1d2338", len, 2);
        for (let j = 14; j < len; j += 34) px(g, x + j, y - 2, "#0c0f20", 5, 13);
        const next = Math.max(10, Math.min(h - 20, y + Math.round((hash(x + len, k) - 0.5) * 70)));
        px(g, x + len - 9, Math.min(y, next), "#0c0f20", 9, Math.abs(next - y) + 9);
        px(g, x + len - 8, Math.min(y, next), "#1d2338", 2, Math.abs(next - y) + 9);
        y = next;
        x += len - 4;
      }
    }
  },
  live: (l) => {
    const { g, t } = l;
    spread(l, l.far, 150, 60, (x, i) => {
      const r = 22 + Math.floor(hash(i, 5) * 22);
      const y = Math.round(l.h * (0.3 + hash(i, 6) * 0.35));
      const s = i % 2 ? 1 : -1;
      gear(g, x, y, r, s * t * (14 / r), GEAR, "#38405e");
      gear(g, x + r + 17, y + 14, 13, -s * t * (14 / 13), GEAR, "#38405e");
    });
    // línea de montaje: cápsulas vacías que avanzan de a saltos y un sello que las marca
    const step = Math.floor(t / 1.2) + Math.min(1, ((t / 1.2) % 1) * 2.2);
    const y = Math.round(l.h * 0.72);
    px(g, 0, y + 20, "#0b0d1c", l.w, 5);
    px(g, 0, y + 20, "#2c3350", l.w, 1);
    for (let i = -1; i < l.w / 38 + 2; i++) {
      const n = i - Math.floor(step);
      const x = Math.round(i * 38 + (step % 1) * 38 - (l.far % 38));
      px(g, x, y, "#0b0d1c", 14, 20);
      px(g, x + 1, y + 3, hash(n, 3) > 0.5 ? NEON.spark[0] : "#12162c", 12, 14);
      if (hash(n, 3) > 0.5) px(g, x + 1, y + 5, NEON.spark[1], 12, 1);
      if (i % 3 === 0) {
        const down = (t / 1.2) % 1 > 0.62 ? Math.sin((((t / 1.2) % 1) - 0.62) / 0.38 * Math.PI) * 20 : 0;
        const ax = i * 38 - (l.far % 38) + 5;
        px(g, Math.round(ax), 0, "#0b0d1c", 5, Math.round(y - 26 + down));
        px(g, Math.round(ax - 4), Math.round(y - 28 + down), "#1d2338", 13, 6);
        if (down > 16) px(g, Math.round(ax - 5), Math.round(y - 21 + down), NEON.gold[2], 15, 1);
      }
    }
    // vapor
    spread(l, l.near, 130, 20, (x, i) => {
      const k = (t * 0.25 + hash(i, 9)) % 1;
      if (k > 0.7) return;
      g.globalAlpha = 0.35 * (1 - k / 0.7);
      for (let j = 0; j < 5; j++) disc(g, x + Math.sin(j * 2 + t) * 5 + k * 12, l.h * (0.4 + hash(i, 2) * 0.4) - k * 60 - j * 5, 3 + Math.floor(k * 9), "#51466e");
      g.globalAlpha = 1;
    });
  },
};

const watch: Backdrop = {
  label: "Sala de monitores",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#080914", "#110f24", "#1d1230", "#2a1434"]);
      // pared de pantallas, algunas con estática
      for (let row = 0; row * 34 < h; row++) {
        const y = 6 + row * 34;
        for (let x = 4 + (row % 2) * 22; x < w; x += 46) {
          px(g, x, y, "#0a0b18", 38, 26);
          px(g, x, y, "#241c3e", 38, 1);
          px(g, x + 2, y + 2, "#0f1022", 34, 21);
          const v = hash(x, y + seed);
          if (v > 0.8) for (let i = 0; i < 50; i++) px(g, x + 2 + Math.floor(hash(i, x) * 33), y + 2 + Math.floor(hash(x, i + y) * 20), "#2a2448");
          else if (v > 0.62) for (let i = 0; i < 5; i++) px(g, x + 5, y + 5 + i * 3, "#3a1c44", 6 + Math.floor(hash(i, v * 99) * 20), 1);
        }
      }
      return;
    }
    for (let x = 30; x < w; x += 170 + Math.floor(hash(x, seed) * 120)) {
      px(g, x, 0, INK, 16, h);
      px(g, x + 2, 0, "#1a1734", 2, h);
      for (let y = 20; y < h; y += 46) px(g, x - 5, y, INK, 26, 7);
      rope(g, x + 16, 20, x + 150, 34, 30, INK, 2);
    }
  },
  live: (l) => {
    const { g, t } = l;
    // en algunas pantallas hay un ojo, y sigue al robot
    for (let row = Math.max(0, Math.floor(-l.top / 34)); l.top + row * 34 < l.h; row++) {
      const y = l.top + 6 + row * 34;
      const shift = (row % 2) * 22;
      for (let i = Math.floor(l.far / 46) - 1; i <= (l.far + l.w) / 46 + 1; i++) {
        const x = Math.round(i * 46 + 4 + shift - l.far);
        const v = hash(i, row + 40);
        const awake = Math.sin(t * 0.35 + v * 40) > 0.35;
        if (v < 0.72 || !awake) continue;
        const cx = x + 19;
        const cy = y + 13;
        const d = Math.hypot(l.hero.x - cx, l.hero.y - cy) || 1;
        const ex = Math.round(((l.hero.x - cx) / d) * 8);
        const ey = Math.round(((l.hero.y - cy) / d) * 4);
        const shut = Math.sin(t * 1.3 + v * 90) > 0.97;
        px(g, x + 2, y + 2, "#1c0f24", 34, 21);
        for (let k = -12; k <= 12; k++) {
          const lid = Math.round(Math.cos((k / 12) * (Math.PI / 2)) * 7);
          px(g, cx + k, cy - (shut ? 0 : lid), NEON.rose[0]);
          px(g, cx + k, cy + (shut ? 0 : lid), NEON.rose[0]);
        }
        if (!shut) {
          px(g, cx + ex - 2, cy + ey - 2, NEON.rose[1], 5, 5);
          px(g, cx + ex - 1, cy + ey - 1, PAL.void, 2, 2);
        }
        px(g, x + 2, y + 2 + (Math.floor(t * 18 + v * 20) % 21), "#2e1838", 34, 1);
      }
    }
    // reflectores que barren
    spread(l, l.near, 260, 90, (x, i) => shaft(g, x, -10, l.h + 10, 4, 70, Math.sin(t * 0.5 + i * 2) * 130, i % 2 ? "#6a7ac8" : "#c85a8a", 0.13));
  },
};

/** Alguien, flotando con los brazos sueltos. */
function figure(g: G, cx: number, cy: number, s: number, tone: string) {
  px(g, cx - 2 * s, cy - 3 * s, tone, 4 * s, 5 * s);
  px(g, cx - s, cy + 2 * s, tone, 2 * s, s);
  px(g, cx - 3 * s, cy + 3 * s, tone, 6 * s, 2 * s);
  px(g, cx - 2 * s, cy + 5 * s, tone, 4 * s, 7 * s);
  px(g, cx - 4 * s, cy + 4 * s, tone, s, 8 * s);
  px(g, cx + 3 * s, cy + 4 * s, tone, s, 7 * s);
  px(g, cx - 2 * s, cy + 12 * s, tone, Math.ceil(1.5 * s) - (s === 1 ? 1 : 0), 9 * s);
  px(g, cx + s, cy + 12 * s, tone, Math.ceil(1.5 * s) - (s === 1 ? 1 : 0), 8 * s);
}

/** Cápsula enorme, con alguien adentro. */
function vat(g: G, x: number, y: number, s: number, n: number, body: string, liquid: string, shade: string) {
  const w = 18 * s, h = 46 * s;
  px(g, x, y, body, w, h);
  px(g, x + s, y + 5 * s, liquid, w - 2 * s, h - 10 * s);
  const cx = x + w / 2;
  const cy = y + h * 0.42 + Math.floor(hash(n, 3) * 4) * s;
  figure(g, cx, cy, s, shade);
}

const vats: Backdrop = {
  label: "Archivo de cápsulas",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#050c16", "#08202a", "#0c3036", "#08202a", "#050c16"]);
      for (let row = 0; row * 56 < h; row++) {
        const y = 4 + row * 56;
        px(g, 0, y + 48, "#06141c", w, 5);
        px(g, 0, y + 48, "#17424a", w, 1);
        for (let x = 6 + (row % 2) * 13; x < w; x += 26) vat(g, x, y, 1, x + y + seed, "#06141c", hash(x, y) > 0.3 ? "#10404a" : "#0a262e", "#071c24");
      }
      return;
    }
    for (let x = 20; x < w; x += 190 + Math.floor(hash(x, seed) * 140)) {
      const y = Math.floor(hash(seed, x) * Math.max(10, h - 190));
      px(g, x + 15, 0, "#040a12", 6, h);
      vat(g, x, y, 2, x, "#040a12", "#0e3640", "#05151c");
      px(g, x + 3, y + 12, "#1d6a70", 1, 60);
      px(g, x - 5, y - 6, "#040a12", 46, 8);
      px(g, x - 5, y + 90, "#040a12", 46, 8);
    }
  },
  live: (l) => {
    const { g, t } = l;
    // de a una se encienden, respiran y se apagan
    for (let i = Math.floor(l.far / 26) - 1; i <= (l.far + l.w) / 26 + 1; i++) {
      for (let row = Math.max(0, Math.floor(-l.top / 56)); l.top + row * 56 < l.h; row++) {
        const y = l.top + 4 + row * 56;
        const v = hash(i * 3 + 1, row + 90);
        const glow = Math.sin(t * 0.5 + v * 60);
        if (glow < 0.72) continue;
        const x = Math.round(6 + (row % 2) * 13 + i * 26 - l.far);
        const c = neonAt(i + row * 7);
        g.globalAlpha = (glow - 0.72) * 2.6;
        px(g, x + 1, y + 5, c[0], 16, 36);
        px(g, x + 2, y + 7, c[1], 1, 30);
        figure(g, x + 9, y + 19 + Math.round(Math.sin(t + v * 9)), 1, "#050c16");
        g.globalAlpha = 1;
      }
    }
    for (let i = 0; i < 34; i++) {
      const k = (t * (0.05 + hash(i, 1) * 0.08) + hash(i, 2)) % 1;
      const x = (((hash(i, 3) * 900 - l.near) % (l.w + 20)) + l.w + 20) % (l.w + 20) - 10;
      px(g, Math.round(x + Math.sin(t * 2 + i) * 3), Math.round(l.h * (1 - k)), i % 3 ? "#1d6a70" : "#4aa0a0", i % 5 ? 1 : 2, i % 5 ? 1 : 2);
    }
  },
};

const core: Backdrop = {
  label: "Núcleo",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#0a0810", "#1c1020", "#3a1a20", "#5a2a1c", "#3a1a20", "#1c1020"]);
      for (let x = 0; x < w; x += 26) {
        px(g, x, 0, "#180e1c", 12, h);
        px(g, x, 0, "#2c1624", 1, h);
        for (let y = Math.floor(hash(x, seed) * 40); y < h; y += 40) px(g, x + 3, y, hash(x, y) > 0.6 ? NEON.ember[0] : "#0e0914", 6, 14);
      }
      return;
    }
    for (let x = 0; x < w; x += 130 + Math.floor(hash(x, seed) * 90)) {
      taper(g, x, 0, Math.floor(h * 0.3), 60, 14, "#0c0812");
      taper(g, x + 40, Math.floor(h * 0.74), Math.ceil(h * 0.26), 12, 70, "#0c0812");
      rope(g, x, Math.floor(h * 0.2), x + 110, Math.floor(h * 0.16), 34, "#0c0812", 3);
    }
  },
  live: (l) => {
    const { g, t } = l;
    const beat = Math.max(0, Math.sin(t * 2.4)) ** 6;
    spread(l, l.far, 520, 170, (x) => {
      const y = Math.round(l.h * 0.48);
      disc(g, x, y, 92, "#241018", 80);
      for (let r = 0; r < 3; r++) {
        const R = 64 - r * 17;
        const n = 10 + r * 4;
        for (let i = 0; i < n; i++) {
          if (i % 3 === 0) continue;
          const a = (i / n) * Math.PI * 2 + t * (r % 2 ? -0.5 : 0.35) * (1 + r * 0.3);
          for (let j = 0; j < 5; j++) px(g, Math.round(x + Math.cos(a + j * 0.05) * R) - 2, Math.round(y + Math.sin(a + j * 0.05) * R) - 2, j === 4 ? NEON.ember[1] : "#4a2020", 5, 5);
        }
      }
      disc(g, x, y, Math.round(17 + beat * 5), NEON.ember[0]);
      disc(g, x, y, Math.round(11 + beat * 4), NEON.ember[1]);
      disc(g, x, y, Math.round(5 + beat * 3), NEON.gold[3]);
      for (let k = 0; k < 2; k++) {
        // arcos entre el centro y el anillo
        const a = Math.floor(t * 9 + k * 5) * 2.4;
        let ax = x, ay = y;
        for (let i = 0; i < 12; i++) {
          ax += Math.cos(a) * 7 + (hash(i, Math.floor(t * 18) + k) - 0.5) * 9;
          ay += Math.sin(a) * 7 + (hash(Math.floor(t * 18), i + k) - 0.5) * 9;
          px(g, Math.round(ax), Math.round(ay), i % 2 ? NEON.gold[2] : NEON.ember[1], 2, 2);
        }
      }
    });
  },
};

const burning: Backdrop = {
  label: "Derrumbe",
  theme: "city",
  paint: (g, w, h, seed, layer) => {
    if (layer === "far") {
      bands(g, w, h, ["#10060c", "#260c14", "#481818", "#7a2e1c", "#481818"]);
      for (let i = 0; i < w / 5; i++) px(g, Math.floor(hash(i, seed) * w), Math.floor(hash(seed, i) * h), hash(i, 2) > 0.6 ? "#c0502a" : "#6a2418", 1 + (i % 2), 1);
      return;
    }
    for (let x = 0; x < w; x += 70 + Math.floor(hash(x, seed) * 90)) {
      const y = Math.floor(h * (0.55 + hash(x, 3) * 0.3));
      for (let i = 0; i < 46; i++) px(g, x + i, y + Math.floor(hash(Math.floor(i / 5), x) * 26), "#16070c", 1, h);
      px(g, x + 12, y - 40, "#16070c", 4, 60);
      for (let k = 0; k < 30; k++) px(g, x + 12 + k, y - 40 + Math.floor(k * 0.7), "#16070c", 2, 2);
    }
  },
  live: (l) => {
    const { g, t } = l;
    // torres que se hunden torcidas, con fuego en las ventanas
    spread(l, l.far, 96, 70, (x, i) => {
      const k = (t * (0.035 + hash(i, 2) * 0.03) + hash(i, 1)) % 1;
      const y = Math.round(l.h * (0.12 + k * 1.1));
      const lean = (hash(i, 4) - 0.5) * 0.9 * k;
      const w = 20 + Math.floor(hash(i, 5) * 22);
      for (let j = 0; j < 130; j++) px(g, Math.round(x - lean * j), y + j, "#2a0d14", w, 1);
      for (let r = 0; r < 14; r++) for (let c = 0; c < 4; c++) if (hash(r + i, c + Math.floor(t * 5 + r)) > 0.55) px(g, Math.round(x - lean * (r * 9) + 4 + c * (w / 5)), y + 6 + r * 9, r % 3 ? NEON.ember[1] : NEON.gold[2], 3, 4);
      for (let s = 0; s < 6; s++) disc(g, x + w / 2 + Math.sin(t + s + i) * 7, y - 4 - s * 9, 5 + s, s < 2 ? "#6a2418" : "#33131a");
    });
    // destellos lejanos y alarma que late
    const n = Math.floor(t * 1.7);
    const b = (t * 1.7) % 1;
    const bx = hash(n, 1) * l.w;
    const by = hash(1, n) * l.h * 0.7;
    if (b < 0.4) {
      disc(g, bx, by, Math.round(8 + b * 60), b < 0.12 ? NEON.gold[3] : b < 0.24 ? NEON.ember[2] : NEON.ember[0], Math.round(Math.max(0, b - 0.1) * 90));
    }
    g.globalAlpha = Math.max(0, Math.sin(t * 5)) * 0.1;
    px(g, 0, 0, PAL.rose, l.w, l.h);
    g.globalAlpha = 1;
    for (let i = 0; i < 30; i++) {
      const k = (t * (0.3 + hash(i, 6) * 0.4) + hash(i, 7)) % 1;
      px(g, Math.round(hash(i, 8) * l.w + k * 30), Math.round(k * l.h), i % 3 ? "#c0502a" : NEON.gold[2], 1, i % 3 ? 3 : 5);
    }
  },
};

export const CITY_BACKDROPS = { skyline, factory, watch, vats, core, burning } satisfies Record<string, Backdrop>;
