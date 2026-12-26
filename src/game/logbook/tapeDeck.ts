import { TAPES, tapeSong, type TapeSong } from "@/audio/tapes";
import { drawText, textWidth } from "@/game/font";
import { PAL } from "@/game/palette";
import type { Rect } from "@/game/ui";

/** Los botones de una cinta en la laptop: un lado, el otro y parar. Lo que se deja sonando acompaña el juego. */

type G = CanvasRenderingContext2D;
export type Deck = { playing: () => TapeSong | null; play: (id: TapeSong | null) => void };
export type DeckHit = Rect & { run: () => void };

const BUTTON_H = 20;

const px = (g: G, x: number, y: number, c: string, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** Está sonando algún lado de esa cinta. */
export const isOn = (deck: Deck, tape: number) => TAPES[tape].sides.some((_, i) => tapeSong(tape, i) === deck.playing());

/** Con el teclado: lado A, lado B y silencio, en ese orden. */
export function nextSide(deck: Deck, tape: number) {
  const sides = TAPES[tape].sides.map((_, i) => tapeSong(tape, i));
  const now = deck.playing();
  const at = now ? sides.indexOf(now) : -1;
  deck.play(sides[at + 1] ?? null);
}

function drawIcon(g: G, x: number, y: number, on: boolean) {
  if (on) return px(g, x, y, PAL.void, 6, 6);
  for (let i = 0; i < 4; i++) px(g, x + i, y + i - 0.5, PAL.gold, 1, 7 - i * 2);
}

/** `r`: dónde van. Devuelve lo que se puede tocar. */
export function drawDeck(g: G, r: Rect, tape: number, deck: Deck): DeckHit[] {
  const { sides } = TAPES[tape];
  const w = Math.floor((r.w - 4) / 2);
  return sides.map((side, i) => {
    const id = tapeSong(tape, i);
    const on = deck.playing() === id;
    const x = r.x + i * (w + 4);
    px(g, x, r.y, on ? PAL.gold : PAL.stoneDark, w, BUTTON_H);
    px(g, x, r.y + BUTTON_H - 1, on ? PAL.emberLight : PAL.stone, w, 1);
    drawIcon(g, x + 5, r.y + 7, on);
    const ink = on ? PAL.void : PAL.bone;
    // si no entra en un renglón, va en dos
    const room = w - 18;
    const words = side.name.split(" ");
    const top = [""];
    for (const word of words) {
      const next = `${top[top.length - 1]} ${word}`.trim();
      if (textWidth(next) <= room || !top[top.length - 1]) top[top.length - 1] = next;
      else top.push(word);
    }
    const lines = top.slice(0, 2);
    lines.forEach((l, k) => drawText(g, l, x + 15, r.y + (lines.length > 1 ? 3 + k * 8 : 7), ink));
    return { x, y: r.y - 3, w, h: BUTTON_H + 6, run: () => deck.play(on ? null : id) };
  });
}
