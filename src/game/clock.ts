/** El juego avanza de a pasos iguales, sin importar la pantalla. */
export const STEP = 1 / 60;

/** Los relojes de pantalla tiemblan unas décimas: emparejarlos evita que cada tanto un cuadro se repita o se saltee. */
export function evenStep(sec: number) {
  const part = [1, 2, 0.5].find((k) => Math.abs(sec - STEP * k) < 0.0018);
  return part ? STEP * part : sec;
}
