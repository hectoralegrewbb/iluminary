import type { G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import type { Body } from "@/game/memories/flight/body";
import { PAL } from "@/game/palette";

/** Los faroles de papel que colgaron para la fiesta. Se prenden al tocarlos. */

type Rope = { x0: number; y0: number; x1: number; y1: number; n: number };
const ROPES: Rope[] = [
  { x0: 130, y0: 890, x1: 290, y1: 872, n: 3 }, { x0: 130, y0: 768, x1: 290, y1: 784, n: 2 }, { x0: 130, y0: 604, x1: 290, y1: 590, n: 2 },
  { x0: 126, y0: 380, x1: 290, y1: 366, n: 3 }, { x0: 160, y0: 176, x1: 290, y1: 164, n: 2 },
];
const at = (r: Rope, k: number) => ({ x: r.x0 + (r.x1 - r.x0) * k, y: r.y0 + (r.y1 - r.y0) * k + Math.sin(k * Math.PI) * 9 });
const COLORS = [PAL.gold, PAL.paint, PAL.spark];
export const LANTERNS = ROPES.reduce((s, r) => s + r.n, 0);

export function createLanterns() {
  const list = ROPES.flatMap((r) => Array.from({ length: r.n }, (_, i) => ({ ...at(r, (i + 1) / (r.n + 1)), on: 0, bend: 0, vel: 0 })));

  /** Cuántos se prendieron recién. */
  function step(bodies: Body[], dt: number) {
    let lit = 0;
    for (const l of list) {
      l.vel += (-l.bend * 40 - l.vel * 2) * dt;
      l.bend += l.vel * dt;
      if (l.on) l.on = Math.min(1, l.on + dt * 2.5);
      for (const b of bodies) {
        if (Math.abs(b.x - l.x) > 5 + b.w / 2 || Math.abs(b.y - l.y - 9) > 6 + b.h / 2) continue;
        l.vel += b.vx * dt * 0.9;
        if (l.on) continue;
        l.on = 0.01;
        lit++;
      }
      l.bend = Math.max(-1, Math.min(1, l.bend));
    }
    return lit;
  }
  function draw(g: G) {
    for (const r of ROPES) for (let k = 0; k <= 1; k += 0.006) { const p = at(r, k); dot(g, p.x, p.y, PAL.creamDark); }
    dot(g, 125, 378, PAL.woodDark, 2, 52);
    dot(g, 159, 174, PAL.metalDark, 2, 74);
    list.forEach((l, i) => {
      const x = Math.round(l.x + l.bend * 5);
      const y = Math.round(l.y) + 4;
      dot(g, l.x, l.y, PAL.creamDark, 1, 4);
      dot(g, x - 4, y - 1, PAL.void, 9, 12);
      dot(g, x - 3, y, PAL.woodDark, 7, 10);
      const c = COLORS[i % 3];
      dot(g, x - 3, y + 1, l.on ? c : PAL.stone, 7, 8);
      dot(g, x - 1, y + 2, l.on ? PAL.emberHot : PAL.stoneLight, 3, 6);
      for (const j of [3, 6]) dot(g, x - 3, y + j, l.on ? PAL.woodDark : PAL.stoneDark, 7, 1);
      dot(g, x, y + 11, PAL.gold, 1, 2);
    });
  }
  const lights = (): Light[] => list.filter((l) => l.on).map((l, i) => ({ x: l.x, y: l.y + 9, r: 14 + 26 * l.on, a: 0.8, tint: i % 3 === 2 ? "spark" : "gold" }));
  return { list, step, draw, lights };
}
