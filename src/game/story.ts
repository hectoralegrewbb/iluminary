import { LINE_H, drawTextCentered, wrapText } from "@/game/font";
import { PAL } from "@/game/palette";
import { drawFarewell } from "@/game/finale/finaleDraw";
import { ENDINGS, type Ending } from "@/game/finale/outcome";
import type { SpriteBank } from "@/game/sprites";

/** Pantallas de historia: la introducción y el final con el sol. */

export const INTRO_LINES = [
  "La guerra terminó hace tanto que nadie recuerda quién ganó.",
  "La ciudad quedó tapada por sus propios escombros y la luz dejó de entrar.",
  "Abajo, en el silencio, algo quedó esperando.",
];

export const ENDING_LINES = [
  "Más allá de los escombros de una guerra antigua,",
  "el sol todavía brilla en el cielo.",
];

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Texto que aparece línea por línea; devuelve true cuando ya se mostró todo. */
function revealLines(g: CanvasRenderingContext2D, lines: string[], w: number, y0: number, t: number, color: string, shadow: string = PAL.void, { cx, maxW } = { cx: w / 2, maxW: Math.min(w - 24, 240) }): boolean {
  let y = y0;
  let shown = 0;
  lines.forEach((line, i) => {
    const start = i * 1.6;
    if (t < start) return;
    const k = Math.min(1, (t - start) / 1.2);
    const wrapped = wrapText(line, maxW);
    wrapped.forEach((ln) => {
      const chars = Math.floor(ln.length * k);
      drawTextCentered(g, ln.slice(0, chars), cx, y, color, 1, shadow);
      y += LINE_H;
    });
    y += 4;
    if (k >= 1) shown++;
  });
  return shown === lines.length;
}

export function drawIntro(g: CanvasRenderingContext2D, w: number, h: number, t: number): boolean {
  px(g, 0, 0, PAL.void, w, h);
  const done = revealLines(g, INTRO_LINES, w, Math.round(h * 0.28), t, PAL.ash);
  if (done && Math.floor(t * 2) % 2 === 0) drawTextCentered(g, "Tocá o apretá salto para empezar", w / 2, h - 18, PAL.ashDark);
  return done;
}

/** Los créditos, sobre el valle de día. */
export function drawEnding(g: CanvasRenderingContext2D, w: number, h: number, t: number, sprites: SpriteBank, stats: string[], ending: Ending): boolean {
  drawFarewell(g, w, h, t, sprites, ending);
  const lines = [...ENDING_LINES, ENDINGS[ending].line];
  // acostado va a la izquierda: en el medio está la flor
  const done = revealLines(g, lines, w, 8, Math.max(0, t - 1.4), PAL.bone, PAL.skyTop, h > w ? undefined : { cx: w * 0.23, maxW: w * 0.36 });
  // los datos van sobre la tierra, lejos del sol
  const low = h > w ? Math.round(h * 0.82) : h - 19;
  if (done) stats.forEach((line, i) => drawTextCentered(g, line, w / 2, low + i * LINE_H, i ? PAL.bone : PAL.gold, 1, PAL.void));
  if (done && t > 6 && Math.floor(t * 2) % 2 === 0) drawTextCentered(g, "Gracias por iluminar. Tocá para volver", w / 2, low - 14, PAL.sun, 1, PAL.void);
  // viene de un fundido a blanco
  if (t < 1.4) {
    g.globalAlpha = 1 - t / 1.4;
    px(g, 0, 0, PAL.sun, w, h);
    g.globalAlpha = 1;
  }
  return done && t > 6;
}
