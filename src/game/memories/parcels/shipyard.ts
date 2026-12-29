import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { STAGE_H } from "@/game/memories/kit";
import { DEPTH, drawHull, drawMoon, drawStars, drawTowers, drawRow, horizon } from "@/game/memories/town/flyingCity";
import { PAL } from "@/game/palette";

/**
 * El astillero de la primera ciudad aérea, siempre atrás. `built` va de 0 a 1 y crece con cada paquete que se
 * entrega: primero las costillas, después las chapas y al final las torres.
 */

const CX = 214;
const DECK = 108;
const CRANES = [{ x: -132, h: 96, jib: 74, s: 0.21 }, { x: 27, h: 118, jib: -66, s: 0.17 }, { x: 136, h: 86, jib: -70, s: 0.26 }];

function drawCranes(g: G, t: number) {
  for (const c of CRANES) {
    const x = CX + c.x;
    const top = DECK + 40 - c.h - 40;
    for (let y = top; y < DECK + 60; y += 4) {
      dot(g, x, y, PAL.lineDark, 1, 4);
      dot(g, x + 4, y, PAL.lineDark, 1, 4);
      dot(g, x + ((y / 4) % 2 ? 1 : 3), y + 1, PAL.lineDark, 1, 2);
    }
    const way = Math.sign(c.jib);
    dot(g, way > 0 ? x - 16 : x + c.jib, top, PAL.line, Math.abs(c.jib) + 20, 1);
    dot(g, way > 0 ? x - 16 : x + c.jib, top + 3, PAL.lineDark, Math.abs(c.jib) + 20, 1);
    dot(g, x - way * 16, top + 2, PAL.metalDark, 6, 6);
    dot(g, x, top - 5, PAL.line, 4, 5);
    if (Math.sin(t * 2.4 + c.x) > 0) dot(g, x + 1, top - 7, PAL.ember, 2, 2);
    // el carro va y viene con una viga
    const run = (Math.sin(t * c.s * 2 + c.x) * 0.5 + 0.5) * 0.7 + 0.25;
    const hx = x + c.jib * run;
    const drop = 14 + (Math.sin(t * c.s * 3 + c.h) * 0.5 + 0.5) * 22;
    dot(g, hx, top + 3, PAL.metalLight, 1, drop);
    const sway = Math.round(Math.sin(t * 1.2 + c.x) * 1.5);
    dot(g, hx - 9 + sway, top + 3 + drop, PAL.hullEdge, 19, 2);
    dot(g, hx - 9 + sway, top + 5 + drop, PAL.hull, 19, 1);
  }
}

/** Las torres que lo sostienen desde el piso, con montacargas. */
function drawLegs(g: G, t: number) {
  for (const k of [-84, -30, 30, 84]) {
    for (const s of [-6, 6]) dot(g, CX + k + s, DECK + DEPTH - 10, PAL.hullDeep, 3, 150);
    for (let j = 0; j < 140; j += 9) dot(g, CX + k - 6, DECK + DEPTH + j, PAL.hullDeep, 14, 1);
    const y = DECK + DEPTH + 60 - ((t * 9 + k * 3) % 70);
    if (y > DECK + DEPTH - 2) dot(g, CX + k - 3, y, PAL.line, 7, 5);
  }
}

export function drawShipyard(g: G, camX: number, camY: number, built: number, t: number) {
  g.drawImage(horizon(), 0, -Math.round(camY * 0.2));
  drawStars(g, camX, camY * 0.2, t);
  drawMoon(g, Math.round(64 - camX * 0.05), Math.round(40 - camY * 0.12));
  g.save();
  g.translate(-Math.round(camX * 0.2), -Math.round(camY * 0.3));
  drawRow(g, 0, 0, 34);
  drawRow(g, 0, -260, 44);
  drawLegs(g, t);
  drawHull(g, CX, DECK, built);
  drawTowers(g, CX, DECK, built, t);
  drawCranes(g, t);
  // los que llevan piezas, de a puntitos
  for (let i = 0; i < 7; i++) {
    const k = (t * (0.03 + rand(i) * 0.03) + rand(i + 8)) % 1;
    const [x, y] = [-20 + k * 480, 40 + rand(i + 2) * 70 + Math.sin(t + i) * 4];
    dot(g, i % 2 ? x : 440 - x, y, Math.sin(t * 6 + i) > 0 ? PAL.ember : PAL.metalLight, 2, 1);
  }
  g.restore();
  drawRow(g, 1, camX * 0.33, STAGE_H - 34 - camY * 0.4);
  drawRow(g, 2, camX * 0.5, STAGE_H + 26 - camY * 0.56);
}
