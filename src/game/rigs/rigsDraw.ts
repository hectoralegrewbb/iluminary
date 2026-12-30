import { dot, rand, type Frame } from "@/game/decor/kit";
import { TILE, type ThemeId } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { CAR_TALL, type Chute, type Hoist, type Rigs, type Train, type Vane } from "@/game/rigs/rigs";
import { drawText } from "@/game/font";

/** Cómo se ve cada aparejo. El techo del tren y la tabla del contrapeso son lo único que se pisa. */

type Skin = { roof: string; hi: string; body: string; low: string; band: string };
const CAR: Record<ThemeId, Skin> = {
  ruins: { roof: PAL.rustLight, hi: PAL.stoneLight, body: PAL.stone, low: PAL.stoneDark, band: PAL.rust },
  subway: { roof: PAL.glaze, hi: "#a3a58f", body: "#7d8573", low: PAL.glazeDark, band: PAL.stripe },
  sewer: { roof: PAL.lime, hi: PAL.sewLight, body: PAL.sew, low: PAL.sewDark, band: PAL.limeDark },
  avenue: { roof: PAL.cream, hi: "#a8977c", body: "#8f8068", low: PAL.creamDark, band: PAL.paint },
  office: { roof: PAL.woodLight, hi: PAL.wood, body: PAL.woodDark, low: PAL.roomDark, band: PAL.metal },
  roof: { roof: PAL.roofEdge, hi: PAL.roofLight, body: PAL.roof, low: PAL.roofDark, band: PAL.rust },
  city: { roof: PAL.hullEdge, hi: PAL.hullLight, body: PAL.hull, low: PAL.hullDark, band: NEON.spark[1] },
  forest: { roof: PAL.mossGlow, hi: PAL.barkLight, body: PAL.bark, low: PAL.barkDark, band: PAL.mossGlowDark },
};

/** Lo que asoma del tren. El resto va por adentro del túnel. */
function drawTrain(f: Frame, v: Train, theme: ThemeId) {
  if (v.w <= 0) return;
  const { g } = f;
  const [a, b] = v.mouths;
  const inside = v.at < a || v.at + v.long > b;
  if (inside) {
    g.save();
    g.beginPath();
    g.rect(a - f.camX, 0, b - a, f.h);
    g.clip();
  }
  drawCar(f, v, theme);
  if (inside) g.restore();
}

function drawCar(f: Frame, v: Train, theme: ThemeId) {
  const { g, t } = f;
  const x = Math.round(v.at - f.camX);
  const y = Math.round(v.y - f.camY);
  const w = v.long;
  if (x > f.w + 40 || x + w < -40 || y > f.h + 10 || y < -50) return;
  const s = CAR[theme];
  const tall = CAR_TALL[theme];
  dot(g, x, y - 1, PAL.void, w, tall + 2);
  dot(g, x + 1, y, s.roof, w - 2, 1);
  dot(g, x + 1, y + 1, s.hi, w - 2, 2);
  dot(g, x + 1, y + 3, s.body, w - 2, tall - 4);
  dot(g, x + 1, y + tall - 3, s.low, w - 2, 3);
  if (tall > 20) {
    const car = theme === "avenue";
    // coche entero, golpeado: pocas ventanas prendidas, otras rotas o tapadas con chapa, y nadie adentro
    for (let i = 5, n = 0; i < w - 13; i += 15, n++) {
      const door = n % 4 === 3;
      const r = rand(n * 3 + v.phase * 9 + 1);
      const high = door ? tall - 9 : 11;
      dot(g, x + i, y + 5, PAL.void, 11, high);
      if (r > 0.82 && !door) {
        dot(g, x + i + 1, y + 6, PAL.rust, 9, 9);
        dot(g, x + i + 1, y + 6, PAL.rustLight, 9, 1);
        for (const k of [1, 9]) dot(g, x + i + k, y + 13, PAL.void);
        continue;
      }
      const on = r > 0.3 && (r > 0.42 || Math.floor(t * 11) % 4 > 0);
      dot(g, x + i + 1, y + 6, on ? "#c9b26a" : "#2c2a24", 9, high - 2);
      if (on) dot(g, x + i + 1, y + 6, "#e2cf8c", 9, 1);
      if (door) dot(g, x + i + 5, y + 6, PAL.void, 1, high - 2);
      // el vidrio que falta deja ver los dientes que quedaron
      else if (r < 0.6) for (let k = 0; k < 9; k++) dot(g, x + i + 1 + k, y + 6, PAL.void, 1, Math.floor(rand(n * 9 + k) * 5));
      else dot(g, x + i + 2, y + 11, "#8c7a48", 4, 4);
    }
    dot(g, x + 1, y + 18, s.band, w - 2, 4);
    // el óxido come desde abajo y se lleva la pintura
    for (let k = 1; k < w - 1; k++) {
      const up = Math.round((Math.sin(k * 0.21 + v.phase * 5) + Math.sin(k * 0.083)) * 2.4 + rand(k) * 2.5);
      if (up > 0) dot(g, x + k, y + tall - 3 - up, rand(k + 7) > 0.6 ? PAL.rustLight : PAL.rust, 1, up + 1);
      if (rand(k + 31) > 0.86) dot(g, x + k, y + 16 + rand(k) * 5, rand(k + 3) > 0.5 ? PAL.rust : s.low, 1 + rand(k + 5) * 4, 1 + rand(k + 8) * 3);
      if (rand(k + 50) > 0.95) dot(g, x + k, y, PAL.void, 2, 1);
    }
    // agujeros de metralla, siempre en grupo
    for (const o of [0.23, 0.68]) for (let k = 0; k < 5; k++) dot(g, x + w * o + rand(k + o * 40) * 13, y + 17 + rand(k + 3 + o * 40) * 7, PAL.void);
    for (const o of car ? [12, w - 24] : [9, 17, w - 21, w - 13]) {
      const big = car ? 9 : 5;
      dot(g, x + o, y + tall - (car ? 4 : 0), PAL.void, big, car ? 8 : 4);
      dot(g, x + o + 1, y + tall + (car ? 3 : 2), PAL.void, big - 2, car ? 2 : 1);
      dot(g, x + o + (big >> 1) - (Math.floor(t * 20) % 2), y + tall - (car ? 1 : -1), PAL.metal, 2, car ? 2 : 1);
    }
    const nose = v.dir > 0 ? x + w - 2 : x;
    dot(g, nose, y + 20, PAL.emberHot, 2, 3);
    if (car) {
      drawText(g, "10", x + (v.dir > 0 ? w - 13 : 5), y + 19, PAL.bone);
      // el caño de escape, atrás, tosiendo
      const back = v.dir > 0 ? x - 2 : x + w + 1;
      for (let k = 0; k < 4; k++) dot(g, back - v.dir * ((t * 26 + k * 5) % 20), y + tall - 3 - ((t * 9 + k * 4) % 9), k % 2 ? PAL.ashDark : PAL.metalDark, 2, 2);
    }
  } else {
    for (let i = 4; i < w - 4; i += 9) dot(g, x + i, y + 5, s.band, 5, 2);
    dot(g, x + (v.dir > 0 ? w - 4 : 1), y + 4, PAL.emberHot, 3, 2);
  }
}

function drawHoist(f: Frame, h: Hoist, theme: ThemeId) {
  const { g } = f;
  const s = CAR[theme];
  const up = Math.round(h.top - 34 - f.camY);
  const list = h.b ? [h.a, h.b] : [h.a];
  if (h.b) {
    // las dos poleas y la soga que las une
    const [xa, xb] = [h.a, h.b].map((p) => Math.round(p.x + p.w / 2 - f.camX));
    dot(g, Math.min(xa, xb), up, PAL.ash, Math.abs(xb - xa), 1);
  }
  for (const p of list) {
    const x = Math.round(p.x - f.camX);
    const y = Math.round(p.y - f.camY);
    if (x > f.w + 20 || x + p.w < -20) continue;
    const mid = x + Math.floor(p.w / 2);
    if (h.b) {
      dot(g, mid - 4, up - 4, PAL.void, 9, 9);
      dot(g, mid - 3, up - 3, PAL.metal, 7, 7);
      dot(g, mid - 1, up - 1, PAL.void, 3, 3);
      const a = h.load * 9;
      dot(g, mid + Math.cos(a) * 2.4, up + Math.sin(a) * 2.4, PAL.metalLight);
      for (let j = up + 5; j < y - 6; j++) dot(g, mid, j, j % 3 ? PAL.ash : PAL.ashDark);
      for (let i = 0; i < 6; i++) for (const k of [-1, 1]) dot(g, mid + (k * i * (p.w / 2 - 2)) / 6, y - 6 + i, PAL.ash);
    } else if (h.look > 1) {
      for (const k of [2, p.w - 3]) for (let j = up; j < y; j++) dot(g, x + k, j, j % 3 ? PAL.ash : PAL.ashDark);
    } else {
      // soga de ropa: la tabla cuelga entre dos nudos
      for (const k of [-1, 1]) for (let i = 0; i < 22; i++) dot(g, k < 0 ? x - i : x + p.w - 1 + i, y - (i * (up + 34 - y < 0 ? 8 + (y - up - 34) : 8)) / 22, i % 3 ? PAL.ash : PAL.ashDark);
    }
    if (h.look === 2) {
      drawTank(f, x, y, p.w, h.load);
      continue;
    }
    if (h.look === 3) {
      // góndola: baranda atrás, y el balde que quedó
      for (let i = 2; i < p.w; i += 6) dot(g, x + i, y - 7, PAL.metalDark, 1, 7);
      dot(g, x + 1, y - 8, PAL.metal, p.w - 2, 1);
      dot(g, x + p.w - 8, y - 4, PAL.void, 5, 4);
      dot(g, x + p.w - 7, y - 3, PAL.emberDark, 3, 3);
    }
    dot(g, x, y, s.roof, p.w, 1);
    dot(g, x, y + 1, s.hi, p.w, 2);
    dot(g, x, y + 3, s.low, p.w, 1);
    dot(g, x, y + 4, PAL.void, p.w, 1);
    if (h.b || h.look > 1) for (let i = 3; i < p.w - 2; i += 7) dot(g, x + i, y + 1, s.band, 2, 2);
    else for (let i = 3; i < p.w - 6; i += 9) {
      // una prenda colgada de la misma tabla
      const c = [PAL.cream, PAL.paint, PAL.roofLight][(i / 9 + Math.floor(p.x)) % 3 | 0];
      dot(g, x + i, y + 5, c, 6, 6);
      dot(g, x + i + 4, y + 5, PAL.creamDark, 2, 6);
    }
  }
}

/** Tanque de agua: la tapa se pisa y el resto se inclina, perdiendo. */
function drawTank(f: Frame, x: number, y: number, w: number, load: number) {
  const { g, t } = f;
  const lean = load * 3;
  for (let j = 0; j < 16; j++) {
    const o = Math.round((j / 16) * lean);
    dot(g, x + 1 + o, y + j, PAL.void, w - 2, 1);
    dot(g, x + 2 + o, y + j, j === 0 ? PAL.roofEdge : j % 5 === 4 ? PAL.metalDark : PAL.woodDark, w - 4, 1);
    if (j && j % 5 !== 4) for (let i = 4; i < w - 4; i += 4) dot(g, x + i + o, y + j, PAL.wood);
  }
  dot(g, x, y, PAL.roofEdge, w, 1);
  dot(g, x, y + 1, PAL.metal, w, 1);
  if (load > 0.05) for (let k = 0; k < 5; k++) dot(g, x + w - 3 + rand(k) * 3, y + 15 + ((t * 60 + k * 9) % 26), PAL.sparkLight, 1, 2);
}

/** La veleta de la terraza. La flecha gira antes que el viento. */
function drawVane(f: Frame, v: Vane) {
  const { g, t } = f;
  const x = Math.round(v.x - f.camX);
  const y = Math.round(v.y - f.camY);
  dot(g, x - 1, y - 26, PAL.void, 3, 26);
  dot(g, x, y - 26, PAL.metal, 1, 26);
  dot(g, x - 4, y - 2, PAL.metalDark, 9, 2);
  const long = Math.round(v.swing * 11);
  const shake = v.turn ? Math.round(Math.sin(t * 9)) : 0;
  const s = Math.sign(long) || 1;
  dot(g, Math.min(x, x + long), y - 27 + shake, PAL.gold, Math.abs(long) + 1, 2);
  for (let i = 0; i < 4; i++) dot(g, x + long + s * (3 - i), y - 27 - i + shake, PAL.gold, 1, 2 + i * 2);
  dot(g, x - long * 0.7 - 1, y - 29 + shake, PAL.goldDark, 3, 6);
}

const GLASS = "#2a4a7c";
/** Por dónde va el caño: sube, cruza y baja. */
function route(c: Chute): [number, number][] {
  const high = Math.min(c.y, c.out.y) - 26;
  return [[c.x, c.y], [c.x, high], [c.out.x, high], [c.out.x, c.out.y]];
}
const along = (r: [number, number][], d: number): [number, number] => {
  for (let i = 0; i + 1 < r.length; i++) {
    const long = Math.abs(r[i + 1][0] - r[i][0]) + Math.abs(r[i + 1][1] - r[i][1]);
    if (d <= long) return [r[i][0] + ((r[i + 1][0] - r[i][0]) * d) / (long || 1), r[i][1] + ((r[i + 1][1] - r[i][1]) * d) / (long || 1)];
    d -= long;
  }
  return r[r.length - 1];
};
const longOf = (r: [number, number][]) => r.slice(1).reduce((s, q, i) => s + Math.abs(q[0] - r[i][0]) + Math.abs(q[1] - r[i][1]), 0);

function drawChute(f: Frame, c: Chute) {
  const { g, t } = f;
  const r = route(c);
  for (let i = 0; i + 1 < r.length; i++) {
    const [[ax, ay], [bx, by]] = [r[i], r[i + 1]];
    const x = Math.round(Math.min(ax, bx) - 5 - f.camX);
    const y = Math.round(Math.min(ay, by) - 5 - f.camY);
    const [w, h] = [Math.abs(bx - ax) + 10, Math.abs(by - ay) + 10];
    g.globalAlpha = 0.45;
    dot(g, x, y, GLASS, w, h);
    g.globalAlpha = 1;
    if (w > h) for (const o of [0, h - 1]) dot(g, x, y + o, PAL.hullLight, w, 1);
    else for (const o of [0, w - 1]) dot(g, x + o, y, PAL.hullLight, 1, h);
  }
  // las cartas que siguen yendo
  const long = longOf(r);
  for (let k = 0; k < long / 60; k++) {
    const [x, y] = along(r, (t * 90 + k * 60) % long);
    dot(g, x - f.camX - 2, y - f.camY - 1, k % 3 ? PAL.bone : NEON.gold[2], 4, 3);
  }
  for (const [n, q] of [c, c.out].entries()) {
    const [x, y] = [Math.round(q.x - f.camX), Math.round(q.y - f.camY)];
    dot(g, x - 8, y - 8, PAL.void, 17, 17);
    dot(g, x - 7, y - 7, n ? PAL.hullLight : NEON.spark[1], 15, 15);
    dot(g, x - 5, y - 5, PAL.hullVoid, 11, 11);
    // la que traga gira para adentro; la que escupe, para afuera
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * (n ? -3 : 3);
      const d = n ? 1 + ((t * 5 + i) % 4) : 4.5 - ((t * 5 + i) % 4);
      dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, n ? NEON.gold[2] : NEON.spark[2]);
    }
  }
}

export function drawRigs(f: Frame, r: Rigs, theme: ThemeId) {
  for (const c of r.chutes) drawChute(f, c);
  for (const v of r.vanes) drawVane(f, v);
  for (const v of r.trains) drawTrain(f, v, theme);
  for (const h of r.hoists) drawHoist(f, h, theme);
}

export function rigLights(r: Rigs): Light[] {
  const out: Light[] = [];
  for (const v of r.trains) {
    const [a, b] = v.mouths;
    const shows = (x: number, before = 0) => x > a - before && x < b + before;
    for (let i = TILE; i < v.long; i += 34) if (shows(v.at + i)) out.push({ x: v.at + i, y: v.y + 9, r: 27, a: 0.55, tint: "gold" });
    // el farol se ve venir un poco antes de que el tren salga del túnel
    const nose = v.dir > 0 ? v.at + v.long + 14 : v.at - 14;
    if (shows(nose, 14)) out.push({ x: nose, y: v.y + 14, r: 34, a: 0.6, tint: "gold" });
  }
  for (const v of r.vanes) out.push({ x: v.x, y: v.y - 25, r: 22, a: 0.6, tint: "gold" });
  for (const h of r.hoists) for (const p of h.b ? [h.a, h.b] : [h.a]) out.push({ x: p.x + p.w / 2, y: p.y + 2, r: p.w / 2 + 8, a: 0.42, tint: "gold" });
  for (const c of r.chutes) for (const [n, q] of [c, c.out].entries()) out.push({ x: q.x, y: q.y, r: 24, a: 0.6, tint: n ? "gold" : "spark" });
  return out;
}
