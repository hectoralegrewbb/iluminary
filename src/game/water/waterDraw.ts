import { dot, rand, type Frame } from "@/game/decor/kit";
import { T_SOLID, TILE, cellAt, type Grid } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL, type Tint } from "@/game/palette";
import { covers, depthAt, wireState, type Fall, type Pool, type Water, type Wire } from "@/game/water/water";

/**
 * Dibujo del agua. El cuerpo y los reflejos van bajo la oscuridad: se ven donde hay luz. La superficie va
 * por encima, tenue, para que nadie caiga en agua que no vio; donde tapa al robot lleva puntitos rosas,
 * el color de lo que lastima.
 */

/** Tramos de columnas abiertas de una fila de casillas. */
type Run = [x0: number, x1: number];

type Look = { body: string; deep: string; glint: string; /** Superficie, de oscuro a claro. */ line: [string, string, string]; light: Tint };
const glowing = (tint: Tint): Look => ({ body: NEON[tint][1], deep: NEON[tint][0], glint: NEON[tint][2], line: [NEON[tint][0], NEON[tint][1], NEON[tint][2]], light: tint });
/** Aspecto según `brew`: limpia, y los líquidos de las cápsulas. El rosa no está: es el de la corriente. */
export const WATERS: Look[] = [
  { body: PAL.water, deep: PAL.waterDeep, glint: PAL.waterLight, line: [PAL.sparkDark, PAL.spark, PAL.sparkLight], light: "spark" },
  glowing("life"), glowing("gold"), glowing("ember"), glowing("life"),
];
/** La mezclada: manchas de los tres colores que se corren despacio. */
const MIXED = 4;
const PATCH = 26;
function lookAt(brew: number, wx: number, t: number): Look {
  if (brew !== MIXED) return WATERS[brew];
  const n = Math.sin(wx * 0.021 + t * 0.25) + Math.sin(wx * 0.047 - t * 0.17);
  return WATERS[n > 0.5 ? 1 : n > -0.5 ? 2 : 3];
}

/** Hasta dónde se ve el reflejo, en píxeles. */
const MIRROR = 26;
/** Cada cuántas columnas se mueve la línea de la superficie. */
const CHUNK = 6;

const runsOf = new WeakMap<Pool, Map<number, Run[]>>();
/** Lo abierto de una fila de la pileta. No cambia en todo el nivel. */
function runs(grid: Grid, p: Pool, ty: number): Run[] {
  const rows = runsOf.get(p) ?? new Map<number, Run[]>();
  runsOf.set(p, rows);
  const known = rows.get(ty);
  if (known) return known;
  const out: Run[] = [];
  for (let tx = p.x0 / TILE; tx < p.x1 / TILE; tx++) {
    if (cellAt(grid, tx, ty) === T_SOLID) continue;
    const last = out[out.length - 1];
    if (last && last[1] === tx * TILE) last[1] += TILE;
    else out.push([tx * TILE, (tx + 1) * TILE]);
  }
  rows.set(ty, out);
  return out;
}

const shown = (f: Frame, p: Pool) => p.surface < p.bottom && p.x1 > f.camX && p.x0 < f.camX + f.w && p.bottom > f.camY && p.surface < f.camY + f.h + 4;
/** Recorta un tramo a la pantalla. Devuelve posición y ancho en pantalla, o nada. */
function clip(f: Frame, [a, b]: Run): [number, number] | null {
  const x0 = Math.max(0, Math.round(a - f.camX));
  const x1 = Math.min(f.w, Math.round(b - f.camX));
  return x1 > x0 ? [x0, x1 - x0] : null;
}

/** Más lejos que esto del robot casi todo es oscuridad: no hay nada que reflejar. */
const SEES = { x: 150, y: 110 };
let strip: HTMLCanvasElement | null = null;
/** Qué guarda la tira ahora: de qué pileta es y en qué cuadro se copió. */
const kept = { pool: null as Pool | null, frame: 0 };
/** Lo que está justo arriba, dado vuelta y ondulado. Leer la pantalla es lo caro: se hace una vez por pileta, cuadro por medio. */
function mirror(f: Frame, p: Pool, clips: [number, number][], y: number) {
  const n = Math.min(MIRROR, y) & ~1;
  const hx = f.hero.x - f.camX;
  const x0 = Math.max(0, Math.round(hx - SEES.x));
  const x1 = Math.min(f.w, Math.round(hx + SEES.x));
  const seen = clips.map(([x, w]): [number, number] => [Math.max(x, x0), Math.min(x + w, x1)]).filter(([a, b]) => b > a);
  if (n < 2 || y > f.h || !seen.length || Math.abs(y + f.camY - f.hero.y) > SEES.y) return;
  strip ??= document.createElement("canvas");
  if (strip.width < x1 - x0 || strip.height !== MIRROR) {
    strip.width = Math.max(strip.width, x1 - x0);
    strip.height = MIRROR;
  }
  const frame = Math.round(f.t * 60);
  if (kept.pool !== p || Math.abs(frame - kept.frame) > 1) {
    const s = strip.getContext("2d")!;
    s.globalCompositeOperation = "copy";
    s.drawImage(f.g.canvas, x0, y - n, x1 - x0, n, 0, 0, x1 - x0, n);
    kept.pool = p;
    kept.frame = frame;
  }
  // de a dos filas: a esta escala no se nota y cuesta la mitad
  for (let j = 0; j < n; j += 2) {
    const sway = Math.round(Math.sin(j * 0.7 + f.t * 2.4) * (0.6 + j * 0.06));
    f.g.globalAlpha = 0.5 * (1 - j / n);
    for (const [a, b] of seen) f.g.drawImage(strip, a - x0, n - 2 - j, b - a, 2, a + sway, y + 1 + j, b - a, 2);
  }
  f.g.globalAlpha = 1;
}

/** El cuerpo del agua, por encima del robot. */
export function drawWater(f: Frame, w: Water) {
  const grid = w.still;
  for (const p of w.pools) {
    if (!shown(f, p)) continue;
    const top = Math.round(p.surface);
    for (let ty = Math.floor(top / TILE); ty * TILE < p.bottom; ty++) {
      const y0 = Math.max(top, ty * TILE);
      const y = y0 - f.camY;
      const h = Math.min(p.bottom, (ty + 1) * TILE) - y0;
      if (h <= 0 || y > f.h || y + h < 0) continue;
      const depth = y0 - top;
      f.g.globalAlpha = p.brew ? (depth < 10 ? 0.34 : 0.5) : Math.min(0.64, 0.3 + depth * 0.008);
      for (const r of runs(grid, p, ty)) {
        const c = clip(f, r);
        if (!c) continue;
        const wide = p.brew === MIXED ? PATCH : c[1];
        for (let x = c[0]; x < c[0] + c[1]; x += wide) {
          const look = lookAt(p.brew, x + f.camX, f.t);
          f.g.fillStyle = depth < 10 ? look.body : look.deep;
          f.g.fillRect(x, Math.round(y), Math.min(wide, c[0] + c[1] - x), h);
        }
      }
      f.g.globalAlpha = 1;
    }
    const y = top - f.camY;
    const clips = runs(grid, p, Math.floor(top / TILE)).flatMap((r) => [clip(f, r)].filter((c) => c !== null));
    if (y > 0) mirror(f, p, clips, Math.round(y));
    for (const c of clips) {
      // vetas de luz que cruzan el agua
      for (let x = Math.floor((c[0] + f.camX) / 23) * 23; x < c[0] + f.camX + c[1]; x += 23) {
        const k = Math.sin(f.t * 0.8 + x * 1.7);
        const sx = x + rand(x) * 14 - f.camX;
        if (k > 0 && sx > c[0] && sx + 8 < c[0] + c[1]) dot(f.g, sx, y + 4 + rand(x + 3) * Math.min(20, p.bottom - top - 5), lookAt(p.brew, x, f.t).glint, 3 + k * 5, 1);
      }
    }
  }
  for (const k of w.falls) if (k.flow === "on") drawSheet(f, k, endOf(w, k));
}

/** Dónde termina una cascada ahora: el piso o la superficie. */
function endOf(w: Water, k: Fall): number {
  const mid = k.x + k.w / 2;
  const pool = w.pools.find((p) => mid >= p.x0 && mid < p.x1 && p.surface < k.y + k.len && p.bottom > k.y);
  return pool ? Math.max(k.y, pool.surface) : k.y + k.len;
}

function drawSheet(f: Frame, k: Fall, end: number) {
  const x = Math.round(k.x - f.camX);
  if (x > f.w || x + k.w < 0) return;
  const look = lookAt(k.brew, k.x, f.t);
  f.g.globalAlpha = k.brew ? 0.35 : 0.55;
  dot(f.g, x, k.y - f.camY, look.body, k.w, end - k.y);
  f.g.globalAlpha = k.brew ? 0.25 : 0.5;
  dot(f.g, x + 2, k.y - f.camY, look.glint, k.w - 4, end - k.y);
  f.g.globalAlpha = 1;
}

/** Lo que cuelga y lo que flota, detrás del robot. */
export function drawWaterThings(f: Frame, w: Water) {
  for (const k of w.wires) {
    const x = Math.round(k.x - f.camX);
    if (x < -10 || x > f.w + 10) continue;
    const y = k.y - f.camY;
    for (let i = 0; i < k.len; i++) dot(f.g, x + Math.sin(i * 0.12 + k.x) * 2, y + i, i % 7 === 3 ? PAL.ashDark : PAL.void, 2, 1);
    const tip = x + Math.sin(k.len * 0.12 + k.x) * 2;
    for (const [dx, h] of [[-1, 2], [1, 3], [2, 1]] as const) dot(f.g, tip + dx, y + k.len, PAL.copper, 1, h);
  }
  for (const r of w.rafts) {
    const x = Math.round(r.x - f.camX);
    const y = Math.round(r.y - f.camY);
    if (x > f.w || x + r.w < 0 || y < -8 || y > f.h + 8) continue;
    // una puerta vieja: tablas, dos herrajes y el picaporte
    dot(f.g, x, y, PAL.copper, r.w, 1);
    dot(f.g, x, y + 1, PAL.rust, r.w, 2);
    dot(f.g, x, y + 3, PAL.emberDeep, r.w, 1);
    dot(f.g, x + 1, y + 4, PAL.void, r.w - 2, 1);
    for (let i = 7; i < r.w - 2; i += 8) dot(f.g, x + i, y + 1, PAL.emberDeep, 1, 2);
    for (const at of [2, r.w - 5]) dot(f.g, x + at, y, PAL.metalLight, 3, 1);
    dot(f.g, x + r.w - 9, y + 1, PAL.gold, 2, 1);
  }
}

/** La superficie y las cascadas, por encima de la oscuridad. */
export function drawWaterGlow(f: Frame, w: Water) {
  for (const p of w.pools) if (shown(f, p)) drawSurface(f, w, p, w.still);
  for (const k of w.falls) drawFall(f, k, endOf(w, k));
  for (const k of w.wires) drawCharge(f, k);
}

function drawSurface(f: Frame, w: Water, p: Pool, grid: Grid) {
  const live = w.wires.filter((k) => k.pool === p.id).map((k) => wireState(k, f.t));
  const charge = live.includes("on") ? "on" : live.includes("warn") ? "warn" : "off";
  const ty = Math.floor(p.surface / TILE);
  const y = p.surface - f.camY;
  for (const r of runs(grid, p, ty)) {
    const c = clip(f, r);
    if (!c) continue;
    for (let wx = Math.floor((c[0] + f.camX) / CHUNK) * CHUNK; wx < c[0] + f.camX + c[1]; wx += CHUNK) {
      const x = Math.max(c[0], Math.round(wx - f.camX));
      const wide = Math.min(CHUNK, c[0] + c[1] - x);
      if (wide <= 0) continue;
      const wave = Math.sin(wx * 0.09 + f.t * 1.7) + Math.sin(wx * 0.23 - f.t * 1.1) * 0.6;
      const by = wave > 0.9 ? -1 : 0;
      const near = 1 - Math.min(1, Math.abs(wx - f.hero.x) / 58);
      const beat = rand(wx + Math.floor(f.t * 16));
      if (charge === "on") {
        dot(f.g, x, y + by - (beat > 0.6 ? 1 : 0), beat > 0.4 ? NEON.rose[3] : NEON.rose[2], wide, 1);
        if (beat > 0.86) dot(f.g, x + 1, y - 3 - beat * 2, NEON.rose[2], 1, 3);
      } else if (charge === "warn" && beat > 0.72) dot(f.g, x, y + by - 1, NEON.rose[2], 2, 1);
      else dot(f.g, x, y + by, lookAt(p.brew, wx, f.t).line[wave + near * 1.5 > 1.35 ? 2 : wave + near > 0.35 ? 1 : 0], wide, 1);
    }
  }
  if (p.brew) drawFizz(f, p);
  // dónde tapa; la contaminada lastima en cualquier lado
  for (let tx = Math.max(p.x0 / TILE, Math.floor(f.camX / TILE)); tx < Math.min(p.x1 / TILE, (f.camX + f.w) / TILE); tx++) {
    if (tx % 2 || (p.brew ? depthAt(grid, tx, p) <= 0 : !covers(depthAt(grid, tx, p)))) continue;
    dot(f.g, tx * TILE + 3 - f.camX, y + (p.brew ? 3 : 4) + Math.round(Math.sin(f.t * 1.6 + tx * 0.8)), Math.sin(f.t * 2 + tx) > -0.3 ? PAL.rose : PAL.roseDark, 2, 1);
  }
}

/** Burbujas que suben, asoman y revientan. */
function drawFizz(f: Frame, p: Pool) {
  const from = Math.max(p.x0, Math.floor(f.camX / 19) * 19);
  for (let wx = from; wx < Math.min(p.x1, f.camX + f.w); wx += 19) {
    const k = (f.t * (0.35 + rand(wx) * 0.3) + rand(wx + 5)) % 1;
    const x = wx + rand(wx + 2) * 12;
    if (x > p.x1 - 2 || !depthAtPx(p, x)) continue;
    const c = lookAt(p.brew, x, f.t).line[2];
    const y = p.surface - f.camY;
    if (k < 0.75) dot(f.g, x - f.camX + Math.sin(f.t * 3 + wx) * 1.5, y + (0.75 - k) * Math.min(26, p.bottom - p.surface), c);
    else for (const s of [-1, 1]) dot(f.g, x - f.camX + s * (k - 0.7) * 14, y - 1 - Math.sin(((k - 0.75) / 0.25) * Math.PI) * 4, c);
  }
}
const depthAtPx = (p: Pool, x: number) => (runsOf.get(p)?.get(Math.floor(p.surface / TILE)) ?? []).some(([a, b]) => x >= a && x < b);

function drawFall(f: Frame, k: Fall, end: number) {
  const x0 = k.x - f.camX;
  const y0 = k.y - f.camY;
  const long = end - k.y;
  if (k.flow === "off" || long < 4 || x0 > f.w || x0 + k.w < 0 || y0 > f.h || y0 + long < 0) return;
  const thin = k.flow === "warn";
  const lines = thin ? 2 : Math.ceil(k.w / 2);
  for (let i = 0; i < lines; i++) {
    const x = x0 + (thin ? k.w / 2 - 1 + i * 2 : i * 2 + rand(i + k.x) * 1.5);
    const speed = 210 + rand(i * 3 + k.x) * 90;
    const gap = 17 + Math.floor(rand(i + 9) * 14);
    const len = thin ? 3 : 6 + rand(i + 5) * 9;
    const { line, glint } = lookAt(k.brew, k.x + i * 9, f.t);
    const c = thin ? line[1] : rand(i + 2) > 0.82 ? line[2] : rand(i + 7) > 0.55 ? line[1] : glint;
    // solo lo que entra en la pantalla
    const first = (f.t * speed + rand(i) * 40) % gap;
    const skip = Math.max(0, Math.floor((-y0 - first - len) / gap)) * gap;
    f.g.fillStyle = c;
    for (let j = first + skip; j < Math.min(long, f.h - y0); j += gap) f.g.fillRect(Math.round(x), Math.round(y0 + j), 1, Math.min(len, long - j));
  }
  if (thin) return;
  for (let i = 0; i < k.w / 2; i++) {
    const s = (f.t * (1.8 + rand(i)) + rand(i + k.y)) % 1;
    dot(f.g, x0 + rand(i + 3) * k.w + (rand(i + 8) - 0.5) * s * 14, y0 + long - Math.sin(s * Math.PI) * (3 + rand(i) * 5), s < 0.5 ? PAL.bone : lookAt(k.brew, k.x, f.t).line[2]);
  }
}

/** Chispas en la punta del cable: rosas, y más seguidas cuando está por encenderse. */
function drawCharge(f: Frame, k: Wire) {
  const state = wireState(k, f.t);
  const x = k.x - f.camX + Math.sin(k.len * 0.12 + k.x) * 2;
  const y = k.y + k.len - f.camY;
  if (state === "off" || x < -20 || x > f.w + 20) return;
  const step = Math.floor(f.t * 20);
  for (let i = 0; i < (state === "on" ? 7 : 3); i++) {
    const a = rand(step + i * 7) * Math.PI * 2;
    const d = 2 + rand(step + i) * (state === "on" ? 11 : 6);
    dot(f.g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, i % 3 ? NEON.rose[2] : NEON.rose[3], 1 + (i % 2), 1);
  }
}

/** La luz de lo que hay en el agua, y la de b10s que rebota en ella. */
export function waterLights(w: Water, hero: { x: number; y: number }, t: number): Light[] {
  const out: Light[] = [];
  for (const r of w.rafts) out.push({ x: r.x + r.w / 2, y: r.y + 1, r: 18, a: 0.4, tint: "gold" });
  for (const k of w.wires) {
    const state = wireState(k, t);
    if (state !== "off") out.push({ x: k.x, y: k.y + k.len, r: state === "on" ? 46 : 20, a: state === "on" ? 0.7 : 0.35, tint: "rose" });
  }
  for (const k of w.falls) if (k.flow === "on") out.push({ x: k.x + k.w / 2, y: endOf(w, k) - 4, r: 16 + k.w / 2, a: 0.35, tint: WATERS[k.brew].light });
  for (const p of w.pools) {
    // la contaminada brilla un poco: menos de lo que despierta a una planta
    if (p.brew && p.surface < p.bottom) for (let x = p.x0 + 20; x < p.x1; x += 44) out.push({ x, y: p.surface + 3, r: 27, a: 0.27, tint: lookAt(p.brew, x, t).light });
    const high = p.surface - hero.y;
    if (hero.x > p.x0 && hero.x < p.x1 && high > 0 && high < 60) out.push({ x: hero.x, y: p.surface + high * 0.6, r: 34 - high * 0.3, a: 0.4, tint: WATERS[p.brew].light });
  }
  return out;
}
