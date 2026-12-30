import { keptCanvas } from "@/game/keptCanvas";

/**
 * Sellos: formas que se dibujan fila por fila siempre igual, como un disco o un haz de luz. Se arman una
 * vez y después son una sola imagen. Se tira primero el que hace más que no se usa.
 */
const stamps = new Map<string, HTMLCanvasElement>();
const MAX_STAMPS = 120;

export function stamp(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let c = stamps.get(key);
  if (!c) {
    c = keptCanvas(Math.max(1, w), Math.max(1, h));
    paint(c.getContext("2d")!);
    if (stamps.size >= MAX_STAMPS) stamps.delete(stamps.keys().next().value!);
  } else stamps.delete(key);
  stamps.set(key, c);
  return c;
}
