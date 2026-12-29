import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { STAGE_H } from "@/game/memories/kit";
import { DEPTH, HALF, drawHull, drawMoon, drawStars, drawTowers, drawRow, horizon } from "@/game/memories/town/flyingCity";
import { PAL } from "@/game/palette";

/** La ciudad terminada, lista para salir. `up` es cuánto subió y `thrust`, la fuerza de los motores. */

const CX = 116;
const DECK = 112;
/** Lo que sube hasta quedar con el casco justo delante de la luna. */
export const COVER = 88;
const JETS = [-92, -56, -19, 19, 56, 92];

function drawJets(g: G, deck: number, thrust: number, t: number) {
  if (thrust <= 0.02) return;
  JETS.forEach((k, i) => {
    const long = Math.round(thrust * (24 + Math.sin(t * 31 + i * 2) * 5));
    const y = deck + Math.min(DEPTH, Math.floor((HALF - Math.abs(k)) / 3.4)) - 1;
    dot(g, CX + k - 4, y - 1, PAL.hullVoid, 9, 3);
    for (let j = 0; j < long; j++) {
      const w = Math.max(1, Math.round((1 - j / long) * 7));
      dot(g, CX + k - w / 2, y + 2 + j, j < long * 0.3 ? PAL.bone : j < long * 0.6 ? PAL.sparkLight : PAL.spark, w, 1);
    }
  });
}

/** El humo de la salida, que se queda abajo y se abre para los costados. */
function drawSmoke(g: G, y: number, age: number, t: number) {
  if (age <= 0) return;
  for (let i = 0; i < 70; i++) {
    const life = Math.min(1, age * 0.22 - rand(i) * 0.6);
    if (life <= 0) continue;
    const s = 5 + Math.round(life * (8 + rand(i + 2) * 14));
    const x = CX + (rand(i + 7) - 0.5) * (200 + life * 170);
    g.globalAlpha = 0.75 * (1 - life * 0.45);
    const top = y - life * rand(i + 4) * 34 + Math.sin(t + i) * 1.5;
    g.fillStyle = [PAL.stoneLight, PAL.stoneEdge, PAL.ash][i % 3];
    g.beginPath();
    for (let j = 0; j < s; j++) {
      const half = Math.round(Math.sqrt(Math.max(0, (s / 2) ** 2 - (j + 0.5 - s / 2) ** 2)));
      g.rect(Math.round(x) - half, Math.round(top) + j, half * 2, 1);
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

export function drawLaunchSky(g: G, camX: number, camY: number, { up, thrust, age }: { up: number; thrust: number; age: number }, t: number) {
  g.drawImage(horizon(), 0, -Math.round(camY * 0.06));
  drawStars(g, camX, camY * 0.03, t);
  drawMoon(g, Math.round(96 - camX * 0.05), Math.round(34 - camY * 0.02));
  g.save();
  // casi no sube con la cámara: desde abajo la tapan los edificios de adelante
  g.translate(-Math.round(camX * 0.1), -Math.round(camY * 0.03));
  drawRow(g, 0, 0, 58);
  drawRow(g, 0, -260, 68);
  // los reflectores de la fiesta
  for (const [x, s] of [[-30, 0.3], [250, -0.24]]) {
    const a = -Math.PI / 2 + Math.sin(t * Math.abs(s) + x) * 0.5 + s;
    g.globalAlpha = 0.09;
    for (let r = 0; r < 210; r += 2) dot(g, x + Math.cos(a) * r - r * 0.04, 190 + Math.sin(a) * r, PAL.bone, 3 + r * 0.08, 2);
    g.globalAlpha = 1;
  }
  for (const k of [-100, -64, 64, 100]) {
    dot(g, CX + k, DECK + 8, PAL.lineDark, 3, 150);
    for (let j = 8; j < 140; j += 8) dot(g, CX + k - 3, DECK + j, PAL.lineDark, 9, 1);
  }
  drawJets(g, DECK - up, thrust, t);
  drawHull(g, CX, DECK - up, 1);
  drawTowers(g, CX, DECK - up, 1, t);
  // abajo, la panza: es lo único que van a ver desde ahora
  for (let i = -HALF + 40; i < HALF - 40; i += 16) dot(g, CX + i, DECK - up + DEPTH - 5, Math.sin(t * 2 + i) > 0 ? PAL.ember : PAL.emberDark, 2, 1);
  drawSmoke(g, DECK + 40, age, t);
  g.restore();
  drawRow(g, 1, camX * 0.25, STAGE_H - 8 - camY * 0.15);
  drawRow(g, 2, camX * 0.36, STAGE_H + 44 - camY * 0.22);
}
