/**
 * Lienzo para los dibujos que se hacen una vez y se usan muchas (b10s, plantas, piso, letras). El celular
 * los vacía cuando se queda sin memoria de video o al volver de otra app, y nadie los vuelve a pintar:
 * por eso cada uno guarda una copia de sus píxeles y se repone solo. Se pinta entero en el mismo momento
 * en que se crea; para lo que se redibuja en cada cuadro va un lienzo común.
 */

/** Cada cuántos lienzos nuevos se olvida de los que ya no usa nadie. */
const SWEEP = 400;

const copies = new WeakMap<HTMLCanvasElement, ImageData>();
let kept: WeakRef<HTMLCanvasElement>[] = [];
let fresh = 0;

/** Sin `{ willReadFrequently }`, copiar los píxeles obligaría a esperar a la placa de video. */
const contextOf = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

function copy(c: HTMLCanvasElement) {
  if (c.width && c.height) copies.set(c, contextOf(c).getImageData(0, 0, c.width, c.height));
}

function restore(c: HTMLCanvasElement) {
  const pixels = copies.get(c);
  if (pixels) contextOf(c).putImageData(pixels, 0, 0);
}

export function keptCanvas(w = 1, h = 1): HTMLCanvasElement {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  contextOf(c);
  c.addEventListener("contextrestored", () => restore(c));
  // cuando corre esto, quien lo pidió ya terminó de pintarlo
  queueMicrotask(() => copy(c));
  if (++fresh >= SWEEP) {
    fresh = 0;
    kept = kept.filter((r) => r.deref());
  }
  kept.push(new WeakRef(c));
  return c;
}

type Repaint = { paint: () => void; /** Un punto pintado: si está vacío, se perdió todo. Sin ninguno a mano, se repinta por las dudas. */ mark: { x: number; y: number } | null };
const repaints = new WeakMap<HTMLCanvasElement, Repaint>();

/** Busca un punto con color en unas pocas filas, sin leer el lienzo entero. */
function findMark(c: HTMLCanvasElement): Repaint["mark"] {
  for (const k of [0.5, 0.75, 0.95, 0.25]) {
    const y = Math.floor(c.height * k);
    const row = contextOf(c).getImageData(0, y, c.width, 1).data;
    for (let x = 0; x < c.width; x++) if (row[x * 4 + 3]) return { x, y };
  }
  return null;
}

function repaint(c: HTMLCanvasElement, paint: (g: CanvasRenderingContext2D) => void) {
  const g = contextOf(c);
  g.reset?.();
  g.clearRect(0, 0, c.width, c.height);
  paint(g);
}

/** Para los enormes (piso y fondos de un nivel): en vez de guardar otra copia igual de pesada, los vuelve a pintar. */
export function repaintedCanvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  paint(contextOf(c));
  const again = () => repaint(c, paint);
  repaints.set(c, { paint: again, mark: findMark(c) });
  c.addEventListener("contextrestored", again);
  kept.push(new WeakRef(c));
  return c;
}

/** Repone lo que falte: al volver al juego, por si el navegador los vació sin avisar. */
export function restoreCanvases() {
  for (const r of kept) {
    const c = r.deref();
    if (!c) continue;
    const big = repaints.get(c);
    if (!big) restore(c);
    else if (!big.mark || !contextOf(c).getImageData(big.mark.x, big.mark.y, 1, 1).data[3]) big.paint();
  }
}
