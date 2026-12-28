import { dot, type Frame } from "@/game/decor/kit";
import { tireWarning, type Foe } from "@/game/foes";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import { TIRE_R } from "@/game/street/tires";

/** La rueda suelta: goma negra, llanta de chapa y dos ojos de gato rosas que giran con ella. */

const RUBBER = "#1c1925";
const TREAD = "#38334a";

function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  for (let j = -r; j <= r; j++) {
    const half = Math.round(Math.sqrt((r + 0.3) ** 2 - j * j));
    dot(g, x - half, y + j, c, half * 2 + 1, 1);
  }
}

function wheel(g: CanvasRenderingContext2D, x: number, y: number, a: number) {
  disc(g, x, y, TIRE_R + 1, PAL.void);
  disc(g, x, y, TIRE_R, RUBBER);
  // el dibujo de la goma, que delata el giro
  for (let i = 0; i < 8; i++) dot(g, x + Math.cos(a + (i * Math.PI) / 4) * TIRE_R, y + Math.sin(a + (i * Math.PI) / 4) * TIRE_R, TREAD);
  disc(g, x, y, 2, PAL.metalDark);
  dot(g, x - 1, y - 1, PAL.metalLight, 2, 1);
  for (const s of [0, Math.PI]) dot(g, x + Math.cos(a + s) * 3.2 - 0.5, y + Math.sin(a + s) * 3.2 - 0.5, PAL.rose, 2, 2);
}

/** La pila de donde sale. */
function pile(g: CanvasRenderingContext2D, x: number, y: number) {
  for (let i = 0; i < 2; i++) {
    const top = y - 5 - i * 5;
    dot(g, x - 8 + i, top, PAL.void, 15, 5);
    dot(g, x - 7 + i, top + 1, RUBBER, 13, 3);
    for (let k = 0; k < 13; k += 3) dot(g, x - 7 + i + k, top + 1, TREAD, 1, 3);
  }
}

export function drawTire(f: Frame, e: Foe) {
  const { g, t } = f;
  const sx = e.ox - f.camX;
  const sy = e.oy + TIRE_R - f.camY;
  if (sx > -30 && sx < f.w + 30 && sy > -20 && sy < f.h + 30) pile(g, Math.round(sx - e.dir * 13), Math.round(sy));
  const x = e.x - f.camX;
  const y = e.y - f.camY;
  const near = x > -14 && x < f.w + 14 && y > -14 && y < f.h + 14;
  const since = e.k * e.period;
  if (e.air < 0) {
    // la anterior terminó en pedazos; la nueva ya está en su lugar
    const end = e.path[e.path.length - 1];
    if (since < 0.3) for (let i = 0; i < 9; i++) dot(g, end.x - f.camX + (i - 4) * 15 * since, end.y - f.camY - Math.abs(Math.sin(i * 7)) * 80 * since + 330 * since * since, i % 3 ? RUBBER : PAL.rose, 2, 2);
    if (near) wheel(g, Math.round(x + (tireWarning(e) > 0 ? Math.sin(t * 60) : 0)), Math.round(y), 0.6);
    return;
  }
  if (!near) return;
  wheel(g, Math.round(x), Math.round(y), ((e.x - e.ox) / TIRE_R) % (Math.PI * 2));
  // polvo atrás
  for (let i = 1; i < 4; i++) dot(g, x - e.dir * (5 + i * 4), y + 3 - ((t * 20 + i * 3) % 5), i % 2 ? PAL.ashDark : PAL.roadLight);
}

export function tireLights(e: Foe, t: number): Light[] {
  return [{ x: e.x, y: e.y, r: 21 + tireWarning(e) * 9 + Math.sin(t * 9) * 1.5, a: 0.6, tint: "rose" }];
}
