import { dot, rand, type Frame } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import type { ThemeId } from "@/game/levelTypes";
import { NEON, PAL } from "@/game/palette";
import { AWNING_DROP, CROSSING_WARN, awningTop, type Crossing, type Street } from "@/game/street/street";

/** Dibujo y luz de sendas y toldos. */

const STRIPE = 7;
const WIDE = 5;
/** El caminante, y la mano que dice que esperes. */
const WALKER = [["..#..", "..#..", ".###.", "#.#.#", ".#.#.", "#...#"], ["..#..", "..#..", ".###.", "..#..", "..##.", ".#.#."]];
const HAND = [".#.#.", ".####", "#####", "#####", ".###.", ".###."];

const warns = (c: Crossing) => c.open && c.left < CROSSING_WARN;
/** Titila cuando está por irse. */
const seen = (c: Crossing, t: number) => c.open && (!warns(c) || Math.floor(t * 14) % 2 === 0);

function glyph(f: Frame, rows: string[], x: number, y: number, color: string) {
  rows.forEach((r, j) => [...r].forEach((ch, i) => ch === "#" && dot(f.g, x + i, y + j, color)));
}

/** En la ciudad y en el bosque no hay sendas: hay plantas de holograma. Las que sostienen tienen borde. */
const LEAFY: ThemeId[] = ["city", "forest"];
function drawLeaf(f: Frame, c: Crossing, x: number, y: number) {
  const { g, t } = f;
  const mid = x + Math.floor(c.w / 2);
  const solid = seen(c, t);
  const ghost = !c.live && Math.floor(t * 9 + c.x) % 5 > 0;
  // el tallo y el proyector de donde sale
  for (let j = 0; j < 15; j++) if (solid || (ghost && j % 3 === 0)) dot(g, mid + Math.sin(j / 4 + c.x) * 2, y + 4 + j, solid ? NEON.life[1] : NEON.life[0]);
  dot(g, mid - 4, y + 19, PAL.void, 9, 4);
  dot(g, mid - 3, y + 20, c.live ? PAL.hullLight : PAL.hull, 7, 2);
  if (!solid && !ghost) return;
  for (let i = 0; i < c.w; i++) {
    const k = Math.abs(i - c.w / 2) / (c.w / 2);
    const deep = Math.round((1 - k * k) * 5);
    if (!solid) {
      // la que no sostiene es puro punteado
      if ((i + Math.floor(t * 6)) % 4 === 0) dot(g, x + i, y + (i % 2) * 2, NEON.life[1]);
      continue;
    }
    dot(g, x + i, y, NEON.life[3]);
    dot(g, x + i, y + 1, NEON.life[1], 1, deep);
    if (i % 5 === 2) dot(g, x + i, y + 1, NEON.life[2], 1, Math.max(1, deep - 1));
  }
}

/** El proyector que cuelga abajo de la senda. */
function drawBox(f: Frame, c: Crossing, x: number, y: number) {
  dot(f.g, x - 6, y, PAL.void, 13, 13);
  dot(f.g, x - 5, y + 1, PAL.metalDark, 11, 1);
  dot(f.g, x - 5, y + 2, PAL.roadDark, 11, 10);
  dot(f.g, x - 4, y - 2, PAL.metal, 9, 2);
  if (!c.live) return;
  if (c.open) glyph(f, WALKER[Math.floor(f.t * (warns(c) ? 9 : 4)) % 2], x - 2, y + 3, warns(c) && Math.floor(f.t * 14) % 2 ? PAL.roadEdge : PAL.bone);
  else glyph(f, HAND, x - 2, y + 3, PAL.ember);
  // lo que falta, en una barrita
  const total = c.open ? c.on : c.off;
  dot(f.g, x - 4, y + 10, PAL.void, 9, 1);
  dot(f.g, x - 4, y + 10, c.open ? PAL.sparkLight : PAL.emberDark, Math.max(1, Math.round((c.left / total) * 9)), 1);
}

function drawAwnings(f: Frame, s: Street) {
  const { g } = f;
  for (const a of s.awnings) {
    const x0 = Math.round(a.x - f.camX);
    if (x0 > f.w + 8 || x0 + a.w < -8 || a.y - f.camY > f.h + 20 || a.y - f.camY < -30) continue;
    const back = a.dir > 0 ? x0 : x0 + a.w;
    const top = Math.round(a.y - f.camY);
    // el caño contra la pared y los dos brazos
    dot(g, back - 1, top - 2, PAL.metalDark, 2, AWNING_DROP + 8);
    for (let i = 0; i < a.w - 3; i += 1) if (i % 2 === 0) dot(g, back + a.dir * i, top + AWNING_DROP + 5 - (i / a.w) * 3, PAL.metalDark);
    for (let i = 0; i < a.w; i++) {
      const near = Math.max(0, 1 - Math.abs(a.x + i - a.hitX) / 16);
      // cede donde cayó y vuelve con un latigazo
      const sag = a.dip > 0 ? Math.sin(a.dip * 7) * a.dip * near * 5 : 0;
      const y = Math.round(awningTop(a, a.x + i) - f.camY + sag);
      const striped = Math.floor(i / 5) % 2 === 0;
      const hole = rand(Math.floor(a.x) + (i >> 1)) > 0.94;
      dot(g, x0 + i, y, striped ? PAL.emberHot : "#efe3c6");
      dot(g, x0 + i, y + 1, striped ? PAL.emberLight : PAL.cream, 1, hole ? 1 : 3);
      dot(g, x0 + i, y + 4, striped ? PAL.goldDark : PAL.creamDark, 1, i % 5 === 0 || i % 5 === 4 ? 1 : 2);
    }
  }
}

export function drawStreet(f: Frame, s: Street, theme: ThemeId = "avenue") {
  drawAwnings(f, s);
  for (const c of s.crossings) {
    const x = Math.round(c.x - f.camX);
    const y = Math.round(c.y - f.camY);
    if (x > f.w + 10 || x + c.w < -10 || y > f.h + 20 || y < -30) continue;
    if (LEAFY.includes(theme)) {
      drawLeaf(f, c, x, y);
      continue;
    }
    if (seen(c, f.t)) for (let i = 0; i + 2 < c.w; i += STRIPE) {
      const w = Math.min(WIDE, c.w - i);
      dot(f.g, x + i + 1, y, PAL.bone, w, 1);
      dot(f.g, x + i + 1, y + 1, "#c9d3ec", w, 2);
      dot(f.g, x + i + 1, y + 3, PAL.roadEdge, w, 1);
    }
    drawBox(f, c, x + Math.floor(c.w / 2), y + 9);
  }
}

/** Por encima de la oscuridad: el haz del proyector y, apagada, el lugar donde va a volver. */
export function drawStreetGlow(f: Frame, s: Street, theme: ThemeId = "avenue") {
  if (LEAFY.includes(theme)) return;
  const { g } = f;
  for (const c of s.crossings) {
    const x = Math.round(c.x - f.camX);
    const y = Math.round(c.y - f.camY);
    if (x > f.w + 10 || x + c.w < -10 || y > f.h + 20 || y < -30) continue;
    const mid = x + Math.floor(c.w / 2);
    if (c.open) {
      g.globalAlpha = warns(c) ? 0.05 : 0.1;
      for (let j = 0; j < 6; j++) {
        const half = 4 + (c.w / 2 - 4) * (1 - j / 6);
        dot(g, mid - half, y + 4 + j, PAL.bone, Math.round(half * 2), 1);
      }
      g.globalAlpha = 1;
      continue;
    }
    if (!c.live) continue;
    // al volver, los puntitos se juntan
    const soon = Math.max(0, 1 - c.left / 0.5);
    for (let i = 0; i + 2 < c.w; i += STRIPE) for (let k = 0; k < WIDE; k += soon > 0.5 ? 1 : 2) dot(g, x + i + 1 + k, y, soon > 0 && Math.floor(f.t * 18) % 2 ? PAL.roadEdge : PAL.roadLight);
  }
}

export function streetLights(s: Street, t: number): Light[] {
  const out: Light[] = [];
  for (const c of s.crossings) {
    const mid = c.x + c.w / 2;
    if (seen(c, t)) for (let i = 8; i < c.w; i += 20) out.push({ x: c.x + i, y: c.y + 2, r: 24, a: 0.55, tint: "spark" });
    if (c.live) out.push({ x: mid, y: c.y + 15, r: 17, a: 0.55, tint: c.open ? "spark" : "ember" });
  }
  for (const a of s.awnings) out.push({ x: a.x + a.w / 2, y: a.y + 5, r: a.w / 2 + 7 + a.dip * 14, a: 0.55 + a.dip * 0.3, tint: "gold" });
  return out;
}
