import { PAL } from "@/game/palette";

/** Lo que tapa la pantalla: el círculo que se abre al aparecer y los bordes en vertical. */

/** `open` va de 0, cerrado, a 1. */
export function drawIris(g: CanvasRenderingContext2D, w: number, h: number, at: { x: number; y: number }, open: number) {
  if (open >= 1) return;
  const cx = Math.round(at.x);
  const cy = Math.round(at.y);
  const r = Math.max(0, Math.floor((open * Math.max(w, h) * 1.2) / 4) * 4);
  g.fillStyle = PAL.void;
  for (let y = 0; y < h; y += 2) {
    const dy = y - cy;
    if (Math.abs(dy) >= r) {
      g.fillRect(0, y, w, 2);
      continue;
    }
    const half = Math.floor(Math.sqrt(r * r - dy * dy) / 2) * 2;
    g.fillRect(0, y, Math.max(0, cx - half), 2);
    g.fillRect(cx + half, y, w, 2);
  }
}

/** Bordes de la franja del mundo cuando la pantalla está vertical. */
export function drawBand(g: CanvasRenderingContext2D, w: number, fit: { bandY: number; bandH: number }) {
  if (fit.bandY <= 0) return;
  g.fillStyle = PAL.stoneDark;
  g.fillRect(0, fit.bandY - 1, w, 1);
  g.fillRect(0, fit.bandY + fit.bandH, w, 1);
}
