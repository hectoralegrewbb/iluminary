/**
 * Cómo entra el juego en la pantalla. Los menús y el mundo tienen escalas separadas, siempre enteras
 * para que el pixel quede parejo: así la cámara se puede acercar sin que un menú deje de entrar.
 */
export type ScreenFit = {
  /** Píxeles de pantalla por píxel de menú, y tamaño lógico de los menús. */
  scale: number;
  w: number;
  h: number;
  /** Dónde arranca todo en la pantalla. */
  offX: number;
  offY: number;
  /** Franja del mundo, en píxeles de menú: en vertical va arriba y los controles abajo. */
  bandY: number;
  bandH: number;
  /** Píxeles de pantalla por píxel del mundo, y cuánto mundo se ve. */
  zoom: number;
  viewW: number;
  viewH: number;
};

/** Lo mínimo que hay que ver para que ningún salto sea a ciegas. */
const MIN_VIEW = { wide: 300, tall: 214 };
const NEAR_HEIGHT = 144;
/** Lo que ocupan los controles abajo del mundo, con el teléfono vertical. */
const PAD_ROOM = 120;

export function fitScreen(cw: number, ch: number, near: boolean): ScreenFit {
  const portrait = ch > cw;
  const scale = Math.max(1, Math.floor(Math.min(cw / (portrait ? 260 : 300), ch / 170)));
  const w = Math.min(480, Math.floor(cw / scale));
  const h = Math.min(640, Math.floor(ch / scale));
  const bandH = portrait ? Math.min(h - PAD_ROOM, Math.round(w * 1.45)) : h;
  const bandY = portrait ? Math.max(0, Math.floor((h - bandH) * 0.3)) : 0;
  const closest = Math.floor((w * scale) / (portrait ? MIN_VIEW.tall : MIN_VIEW.wide));
  const zoom = near ? Math.max(scale, Math.min(closest, Math.round((bandH * scale) / NEAR_HEIGHT))) : scale;
  return {
    scale, w, h, bandH, bandY, zoom,
    offX: Math.floor((cw - w * scale) / 2), offY: Math.floor((ch - h * scale) / 2),
    viewW: Math.ceil((w * scale) / zoom), viewH: Math.ceil((bandH * scale) / zoom),
  };
}
