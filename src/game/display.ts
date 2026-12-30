import { PAL } from "@/game/palette";
import { fitScreen, type ScreenFit } from "@/game/screenFit";

/**
 * La pantalla: lienzos del tamaño lógico del juego que agranda el navegador, con el pixel entero. Pintar
 * uno del tamaño del monitor en cada cuadro era lo más caro de todo en una PC sin buena placa de video.
 *
 * El mundo va abajo, a su escala, y los menús encima, a la suya. Si las dos escalas coinciden y el mundo
 * ocupa todo, se juntan en uno: queda una sola imagen para agrandar.
 */

type G = CanvasRenderingContext2D;

export type Display = {
  /** Lo que recibe el mouse y los dedos: ocupa la ventana entera. */
  root: HTMLElement;
  world: G;
  ui: G;
  /** Acomoda todo a la ventana. `near`: cámara cerca. */
  resize: (near: boolean) => ScreenFit;
  /** De la ventana a píxeles de menú. */
  toLogical: (clientX: number, clientY: number) => { x: number; y: number };
  /** Ancho de la ventana en píxeles de menú, con lo que sobra a los costados. */
  fullWidth: () => number;
  /** Termina el cuadro. `withWorld`: el mundo se dibujó; si no, atrás de los menús va vacío. */
  present: (withWorld: boolean) => void;
};

/** Más densidad que esta no se nota y achica la escala. */
const MAX_DPR = 3;

function layer(parent: HTMLElement, alpha: boolean): G {
  const canvas = document.createElement("canvas");
  parent.append(canvas);
  return canvas.getContext("2d", { alpha })!;
}

export function createDisplay(root: HTMLElement): Display {
  // el mundo puede pasarse unos píxeles de su lugar: su caja lo recorta
  const box = document.createElement("div");
  root.append(box);
  const world = layer(box, false);
  const ui = layer(root, true);
  let dpr = 1;
  let fit = fitScreen(320, 180, false);
  let fullWidth = 320;
  let joined = false;

  /**
   * Corre y agranda algo de `w` por `h`. Va con `transform` y no con medidas: el navegador redondea esas a
   * píxeles suyos, que con zoom o en un celular no son los de la pantalla, y alguna fila saldría más gruesa.
   */
  const place = (el: HTMLElement, w: number, h: number, x: number, y: number, times: number) => {
    Object.assign(el.style, { width: `${w}px`, height: `${h}px`, transform: `translate(${x}px, ${y}px) scale(${times})` });
  };

  function resize(near: boolean) {
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const cw = Math.floor(window.innerWidth * dpr);
    const ch = Math.floor(window.innerHeight * dpr);
    fit = fitScreen(cw, ch, near);
    const { w, h, scale, zoom, offX, offY, bandY, bandH, viewW, viewH } = fit;
    fullWidth = cw / scale;
    joined = zoom === scale && bandY === 0 && viewW === w && viewH === h;
    Object.assign(ui.canvas, { width: w, height: h });
    Object.assign(world.canvas, { width: viewW, height: viewH });
    ui.canvas.style.display = joined ? "none" : "block";
    place(ui.canvas, w, h, offX / dpr, offY / dpr, scale / dpr);
    place(box, w, bandH, offX / dpr, (offY + bandY * scale) / dpr, scale / dpr);
    place(world.canvas, viewW, viewH, 0, 0, zoom / scale);
    return fit;
  }

  function present(withWorld: boolean) {
    if (!withWorld) {
      world.fillStyle = PAL.void;
      world.fillRect(0, 0, fit.viewW, fit.viewH);
    }
    if (joined) world.drawImage(ui.canvas, 0, 0);
  }

  return {
    root,
    world,
    ui,
    resize,
    toLogical: (x, y) => ({ x: (x * dpr - fit.offX) / fit.scale, y: (y * dpr - fit.offY) / fit.scale }),
    fullWidth: () => fullWidth,
    present,
  };
}
