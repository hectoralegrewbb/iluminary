/**
 * Lienzo para los dibujos que se hacen una vez y se usan muchas: b10s, plantas, piso, letras.
 *
 * Los `<canvas>` comunes se vacían cuando el celular se queda sin memoria de video o vuelve de otra app, y
 * los que se crean en ese momento nacen vacíos. Los que están fuera de pantalla y en memoria común no
 * dependen de la placa: ni se pierden ni nacen mal. Lo que se redibuja en cada cuadro va en uno común.
 */
export function keptCanvas(w = 1, h = 1): HTMLCanvasElement {
  if (typeof OffscreenCanvas !== "undefined") {
    const c = new OffscreenCanvas(w, h);
    // el primer pedido decide dónde vive; después `getContext("2d")` devuelve este mismo
    if (c.getContext("2d", { willReadFrequently: true })) return c as unknown as HTMLCanvasElement;
  }
  // navegadores viejos
  return Object.assign(document.createElement("canvas"), { width: w, height: h });
}
