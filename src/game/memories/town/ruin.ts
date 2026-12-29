import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import type { Tower } from "@/game/memories/town/facade";
import { PAL } from "@/game/palette";

/** Lo que dejó la guerra en una fachada: agujeros, o una esquina arrancada que deja ver los cuartos. */

/** Agujeros por donde se ve el cielo, marcas de fuego y el borde de arriba comido. */
function punch(g: G, t: Tower, ground: number) {
  const n = Math.round((t.w * (ground - t.top)) / 3600);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = [t.x + 14 + rand(i + t.seed * 7) * (t.w - 28), t.top + 22 + rand(i * 3 + t.seed) * (ground - t.top - 56)];
    const r = 5 + rand(i + t.seed) * 9;
    for (let j = -r - 3; j <= r + 3; j++) {
      const half = Math.sqrt(Math.max(0, (r + 3) ** 2 - j * j)) + rand(j + i * 9) * 3;
      dot(g, cx - half, cy + j, PAL.void, half * 2, 1);
    }
    for (let j = -r; j <= r; j++) {
      const half = Math.max(0, Math.sqrt(Math.max(0, r * r - j * j)) - rand(j * 2 + i) * 3);
      g.clearRect(Math.round(cx - half), Math.round(cy + j), Math.round(half * 2), 1);
    }
    // el hollín que subió
    for (let k = 0; k < 12; k++) dot(g, cx - r + rand(k + i) * r * 2, cy - r - 2 - rand(k * 3 + i) * 16, PAL.void, 2, 3);
  }
  for (let x = 0; x < t.w; x += 3) if (rand(x + t.seed * 13) > 0.45) g.clearRect(t.x + x, t.top - 1, 3, 1 + Math.floor(rand(x * 3 + t.seed) * 6));
}

const PAPERS = [PAL.roomLight, PAL.kiosk, PAL.roadLight, PAL.cobbleLight, PAL.wood];
/** La esquina que se cayó: piso por piso, con su empapelado y lo que quedó adentro. */
function openCorner(g: G, t: Tower, ground: number) {
  const left = rand(t.seed * 1.9) > 0.5;
  const wide = Math.round(t.w * (0.34 + rand(t.seed) * 0.16));
  const deep = Math.round((ground - t.top) * (0.5 + rand(t.seed * 4) * 0.25));
  const at = (i: number) => (left ? t.x + i : t.x + t.w - 1 - i);
  for (let f = 0, y = t.top; y < t.top + deep; f++, y += 24) {
    // cuanto más arriba, más se cayó
    const reach = Math.round(wide * (1 - (y - t.top) / deep) + 8);
    const gone = Math.round(reach * (f ? 0.42 : 0.8));
    for (let i = 0; i < reach; i++) {
      const jag = Math.floor(rand(i * 0.5 + f * 7 + t.seed) * 4);
      dot(g, at(i), y, PAL.void, 1, 24);
      if (i > gone + jag) {
        dot(g, at(i), y + 3, PAPERS[(f + t.seed) % PAPERS.length], 1, 18);
        if ((i + f) % 5 === 0) dot(g, at(i), y + 3, PAL.void, 1, 18);
        dot(g, at(i), y + 3, PAL.void, 1, 3);
      } else g.clearRect(at(i), y, 1, 21 + (jag % 2));
      if (i > gone - 7 + jag) { dot(g, at(i), y + 21, PAL.stoneEdge, 1, 1); dot(g, at(i), y + 22, PAL.stone, 1, 2); }
    }
    // hierros que asoman, y un mueble que no se cayó
    for (const k of [0, 3]) dot(g, left ? at(gone) - 9 + k : at(gone) - 1 + k, y + 22, PAL.rust, 7, 1);
    const m = at(Math.min(reach - 5, gone + 9));
    const kind = (f + t.seed) % 4;
    if (reach - gone < 14) continue;
    if (kind === 0) { dot(g, m - 4, y + 15, PAL.woodDark, 9, 2); dot(g, m - 3, y + 17, PAL.woodDark, 1, 4); dot(g, m + 3, y + 17, PAL.woodDark, 1, 4); }
    if (kind === 1) { dot(g, m - 3, y + 7, PAL.woodDark, 7, 14); dot(g, m - 2, y + 9, PAL.creamDark, 5, 1); dot(g, m - 2, y + 13, PAL.paint, 3, 2); }
    if (kind === 2) { dot(g, m - 5, y + 17, PAL.creamDark, 11, 4); dot(g, m - 5, y + 13, PAL.woodDark, 1, 8); }
    if (kind === 3) { dot(g, m - 2, y + 6, PAL.creamDark, 6, 7); dot(g, m - 1, y + 7, PAL.stoneDark, 4, 5); }
  }
}

export function breakTower(g: G, t: Tower, ground: number) {
  if (t.seed % 3) openCorner(g, t, ground);
  if (t.seed % 3 !== 1) punch(g, t, ground);
}
