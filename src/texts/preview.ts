import { drawTalk, startTalk } from "@/game/cast/talk";
import { LINE_H, drawText, drawTextCentered, textWidth, wrapText } from "@/game/font";
import { PAL } from "@/game/palette";
import type { Look, TextItem } from "@/game/texts/catalog";
import { put } from "@/game/texts/words";
import { drawHint } from "@/game/ui";

/** Cómo queda cada texto en pantalla, dibujado con la letra y los globos del juego. */

type G = CanvasRenderingContext2D;
const SCALE = 2;
/** Un teléfono parado: lo más angosto donde se juega. */
const NARROW = 195;
const PAGE_W = 180;

const SAMPLE = { luz: "X", salto: "Z", abajo: "abajo", arriba: "arriba", luces: 42, faltan: 3, carteles: 7, n: 5, idea: "vigas", nombre: "Órbita", vida: 260 };
const filled = (text: string) => put(text, SAMPLE);

function board(w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  Object.assign(c, { width: w, height: h, className: "look" });
  c.style.width = `${w * SCALE}px`;
  const g = c.getContext("2d")!;
  g.fillStyle = PAL.night;
  g.fillRect(0, 0, w, h);
  paint(g);
  return c;
}

const DRAW: { [K in Look["as"]]: (text: string, look: Extract<Look, { as: K }>) => HTMLCanvasElement[] } = {
  line: (text) => [board(Math.max(60, textWidth(text) + 12), 15, (g) => drawText(g, text, 6, 5, PAL.bone))],
  title: (text) => [board(NARROW, 22, (g) => drawTextCentered(g, text, NARROW / 2, 6, PAL.emberHot, 2, PAL.void))],
  hint: (text) => [board(NARROW, wrapText(text, NARROW - 36).length * LINE_H + 16, (g) => {
    g.translate(0, -26);
    drawHint(g, NARROW, text, 1);
  })],
  // un globo por frase, como salen
  talk: (text, { voice }) => startTalk(voice, text.split("|").map((l) => l.trim()).filter(Boolean)).lines.map((line, i, lines) => {
    const talk = { ...startTalk(voice, [""]), lines, i, age: 99 };
    const rows = wrapText(line, 122).length;
    const tall = rows * LINE_H + 16;
    return board(146, tall, (g) => {
      g.translate(0, -28);
      drawTalk(g, talk, 73, 28 + tall - 1, 146, 200, { x: -99, y: -99 });
    });
  }),
  page: (text) => [board(PAGE_W + 12, wrapText(text, PAGE_W).length * LINE_H + 8, (g) => wrapText(text, PAGE_W).forEach((l, i) => drawText(g, l, 6, 5 + i * LINE_H, PAL.bone)))],
};

export function lookOf(t: TextItem, text: string): HTMLCanvasElement[] {
  if (!text.trim()) return [];
  return (DRAW[t.look.as] as (text: string, look: Look) => HTMLCanvasElement[])(filled(text), t.look);
}

/** Si no entra donde va. */
export function overflow(t: TextItem, text: string): string | null {
  const { look } = t;
  const shown = filled(text);
  if (look.as === "title" && textWidth(shown, 2) > NARROW - 6) return "Es largo: en un teléfono parado se sale de la pantalla.";
  if (look.as === "line" && textWidth(shown) > NARROW) return "Es largo: en un teléfono parado se sale de la pantalla.";
  if (look.as === "page" && wrapText(shown, PAGE_W).length > look.rows) return `No entra: se ven ${look.rows} renglones y el resto se corta.`;
  if (look.as === "hint" && wrapText(shown, NARROW - 36).length > 5) return "Es largo: tapa buena parte de la pantalla.";
  return null;
}
