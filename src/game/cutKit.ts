import { dot, type Frame, type Prop } from "@/game/decor/kit";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";

/** Lo que comparten las escenas de paso. */

export type G = CanvasRenderingContext2D;

const cache = new Map<string, HTMLCanvasElement>();

/** Un dibujo que se hace una vez por tamaño de pantalla. */
export function baked(key: string, w: number, h: number, paint: (g: G) => void): HTMLCanvasElement {
  const id = `${key}:${w}x${h}`;
  let c = cache.get(id);
  if (!c) {
    c = keptCanvas();
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    if (cache.size > 44) cache.clear();
    cache.set(id, c);
  }
  return c;
}

export const ease = (k: number) => k * k * (3 - 2 * k);
export const span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function fade(g: G, w: number, h: number, a: number, color: string = PAL.void) {
  if (a <= 0) return;
  g.globalAlpha = Math.min(1, a);
  dot(g, 0, 0, color, w, h);
  g.globalAlpha = 1;
}

let lens: HTMLCanvasElement | null = null;
/** Un plano: la escena se dibuja entera aparte y se muestra de cerca el punto pedido, siempre a escala entera. */
export function closeUp(g: G, w: number, h: number, zoom: number, x: number, y: number, paint: (g: G) => void) {
  if (zoom === 1) return paint(g);
  lens ??= document.createElement("canvas");
  if (lens.width !== w || lens.height !== h) Object.assign(lens, { width: w, height: h });
  const own = lens.getContext("2d")!;
  own.imageSmoothingEnabled = false;
  paint(own);
  const [vw, vh] = [w / zoom, h / zoom];
  g.imageSmoothingEnabled = false;
  g.drawImage(lens, Math.round(Math.max(0, Math.min(w - vw, x - vw / 2))), Math.round(Math.max(0, Math.min(h - vh, y - vh / 2))), vw, vh, 0, 0, w, h);
}

let near: HTMLCanvasElement | null = null;
/** Un plano cercano que dibuja solo el pedazo que se ve: `paint` recibe la medida achicada. */
export function zoomed(g: G, w: number, h: number, zoom: number, paint: (g: G, w: number, h: number) => void) {
  if (zoom === 1) return paint(g, w, h);
  near ??= document.createElement("canvas");
  const [vw, vh] = [Math.ceil(w / zoom), Math.ceil(h / zoom)];
  if (near.width !== vw || near.height !== vh) Object.assign(near, { width: vw, height: vh });
  paint(near.getContext("2d")!, vw, vh);
  g.imageSmoothingEnabled = false;
  g.drawImage(near, 0, 0, vw * zoom, vh * zoom);
}

/** Para usar la decoración de los niveles afuera de un nivel. */
export const frameAt = (g: G, w: number, h: number, t: number): Frame => ({ g, camX: 0, camY: 0, w, h, t, hero: { x: -999, y: -999 } });
export const loose = (p: Partial<Prop> & Pick<Prop, "kind">): Prop => ({ x: 0, y: 0, px: 0, py: 0, fall: 0, seed: 3, bend: 0, vel: 0, cool: 0, wear: 0, lost: 0, touched: false, zap: 0, load: 0, limp: 0, ...p });

/** Una imagen girada sobre su centro. */
export function spin(g: G, img: HTMLCanvasElement, x: number, y: number, angle: number, scale = 1) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(angle);
  g.scale(scale, scale);
  g.drawImage(img, -Math.floor(img.width / 2), -Math.floor(img.height / 2));
  g.restore();
}
/** El mismo giro de a cuartos: los píxeles quedan enteros. */
export const quarter = (turns: number) => (Math.floor(turns) * Math.PI) / 2;
