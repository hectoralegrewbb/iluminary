import { FOREST } from "@/game/decor/forest";
import { dot, rand } from "@/game/decor/kit";
import { baked, frameAt, loose, type G } from "@/game/cutKit";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import { paintPlates } from "@/game/themes/backdrops/forest";
import { disc } from "@/game/themes/backdrops/kit";
import { bands } from "@/game/themes/kit";

/** Lo que hay detrás de la máquina: la tapa del nivel, que se parte en dos, y el cielo que estaba atrás. */

/** El sol, en parte de la pantalla. */
const SUN = { x: 0.7, y: 0.34 };

/** Un árbol del bosque hecho mancha. */
function shade(c: G, x: number, ground: number, tall: number, n: number, tone: string) {
  const own = keptCanvas();
  Object.assign(own, { width: 110, height: 190 });
  const g = own.getContext("2d")!;
  FOREST.glowtree(frameAt(g, 110, 190, 0), loose({ kind: "glowtree", h: tall, seed: n }), 55, 188);
  // sin los frutos: de lejos solo se ve la copa y el tronco
  for (const x of [0, 63]) g.clearRect(x, 188 - tall * 8 + 13, 47, 40);
  g.globalCompositeOperation = "source-atop";
  dot(g, 0, 0, tone, 110, 190);
  c.drawImage(own, Math.round(x - 55), Math.round(ground - 188));
}

const sky = (w: number, h: number, ground: number) => baked(`amanece${ground}`, w, h, (c) => {
  bands(c, w, ground + 4, [PAL.skyTop, PAL.skyMid, PAL.skyLow, PAL.skyWarm, PAL.emberLight]);
  const [sx, sy] = [Math.round(w * SUN.x), Math.round(ground * SUN.y)];
  disc(c, sx, sy, 19, PAL.skyWarm);
  disc(c, sx, sy, 15, PAL.sun);
  // dos hileras de árboles contra el cielo
  for (const [tone, step, low, tall] of [["#5b8fa8", 34, 0, 7], ["#2f6a72", 58, 0, 10]] as const) {
    for (let x = -10, i = 0; x < w + 40; x += step * (0.7 + rand(i + step) * 0.7), i++) shade(c, x, ground + 6 - low, tall + Math.floor(rand(i * 3 + step) * 4), i * 7 + step, tone);
    for (let x = 0; x < w; x++) dot(c, x, ground - (step > 40 ? 9 : 20) - Math.sin(x * 0.05 + step) * 5 - rand(Math.floor(x / 3) + step) * 6, tone, 1, 60);
  }
});

/** Una franja de nubes que se repite de costado, como las de la caída. */
const clouds = (w: number, n: number, color: string, edge: string) => baked(`nubesDia${n}`, w, 30, (g) => {
  for (let x = 0; x < w; x++) {
    const a = (x / w) * Math.PI * 2;
    const lump = Math.sin(a * 2 + n) * 5 + Math.sin(a * 5 + n * 2) * 4 + Math.sin(a * 11) * 1.5;
    const top = Math.round(14 - lump);
    const low = 17;
    if (top >= low) continue;
    dot(g, x, top, edge, 1, 2);
    if (low - top > 2) dot(g, x, top + 2, color, 1, low - top - 2);
    if ((x + n) % 3) dot(g, x, low, color);
  }
});

/** Las mismas chapas que se ven atrás en el nivel. */
const lid = (w: number, h: number) => baked("tapa", w, h, (c) => {
  bands(c, w, h, ["#0b0d14", "#0d1218", "#0a1a1e"]);
  paintPlates(c, w, h, 53);
});
const ROW = 40;

/** `dx`, `dy`: cuánto se corrió la cámara respecto del plano general. */
export function drawHeaven(g: G, w: number, h: number, ground: number, t: number, open: number, dx: number, dy: number) {
  g.save();
  g.translate(dx, dy);
  if (open > 0) {
    g.drawImage(sky(w, h, ground), 0, 0);
    for (const [n, y, speed, color, edge] of [[1, 0.1, 3, PAL.skyLow, PAL.bone], [4, 0.26, 5, PAL.skyLow, PAL.sun]] as const) {
      const x = Math.round(t * speed) % w;
      for (const o of [-w, 0]) g.drawImage(clouds(w, n, color, edge), x + o, Math.round(ground * y));
    }
    birds(g, w, ground, t);
  }
  if (open < 1) {
    const img = lid(w, h);
    const gap = Math.round(open * (w / 2 + 60));
    for (let y = 0, r = 0; y < h; y += ROW, r++) {
      // cada hilera de chapas se corre por su lado, un poco después que la de abajo
      const cut = Math.round(w / 2) + (r % 2 ? 22 : -22);
      const own = Math.min(gap, Math.max(0, gap - r * 3));
      const tall = Math.min(ROW, h - y);
      if (cut > own) g.drawImage(img, own, y, Math.max(1, cut - own), tall, 0, y, Math.max(1, cut - own), tall);
      if (cut + own < w) g.drawImage(img, cut, y, w - cut - own, tall, cut + own, y, w - cut - own, tall);
      if (own > 0) for (const x of [cut - own - 1, cut + own]) dot(g, x, y, PAL.gold, 2, tall);
    }
  }
  g.restore();
}

/** De a poco vuelve a haber pájaros. */
function birds(g: G, w: number, ground: number, t: number) {
  for (let i = 0; i < 7; i++) {
    const x = ((t * (26 + (i % 3) * 3) - i * 17) % (w + 160)) - 30;
    const y = ground * 0.4 - i * 4 + Math.sin(t * 1.4 + i) * 5;
    const up = Math.floor(t * 8 + i) % 2;
    dot(g, x, y, PAL.night, 2, 1);
    for (const s of [-1, 1]) dot(g, x + (s < 0 ? -2 : 2), y + (up ? -1 : 1), PAL.night, 2, 1);
  }
}
