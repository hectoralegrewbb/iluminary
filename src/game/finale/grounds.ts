import { sketch } from "@/game/sketch";
import { TILE } from "@/game/levelTypes";
import { placeOf, type Place } from "@/game/finale/place";

/** Los escenarios propios del final, dibujados como cualquier sala del juego. */

/** Columna de la máquina y fila del piso del claro. */
const MID = 60;
const FLOOR = 46;
export const CLEARING = { x: MID * TILE + TILE / 2, y: FLOOR * TILE };

/** El claro de la máquina, sin nada que lastime. */
const clearing = () => sketch(MID * 2 + 1, 92, (p) => {
  p.ground(0, MID * 2, FLOOR);
  p.on("glowtree", MID - 23, FLOOR, { h: 15, tint: "spark" });
  p.on("glowtree", MID - 34, FLOOR, { h: 10, tint: "life" });
  p.on("glowtree", MID + 21, FLOOR, { h: 11, tint: "gold", flip: true });
  p.on("glowtree", MID + 32, FLOOR, { h: 17, tint: "rose" });
  p.on("glowtree", MID - 48, FLOOR, { h: 16, tint: "rose" });
  p.on("glowtree", MID + 46, FLOOR, { h: 13, tint: "spark" });
  // dormidas hasta que llega el sol
  for (let i = 0; i < 46; i++) if (Math.abs(i - 23) > 2) p.on("flower", MID - 57 + Math.round(i * 2.5), FLOOR, { variant: (i * 7) % 3 });
  p.at("spores", MID - 40, FLOOR - 1, { w: 80, h: 20, tint: "gold" });
});

/** El fondo del abismo donde cayó el guardián. */
export const PIT = { x: 40 * TILE, y: 46 * TILE };
const pit = () => sketch(80, 92, (p) => {
  p.ground(0, 79, 46);
  p.fill(0, 0, 21, 91);
  p.fill(58, 0, 79, 91);
  p.fill(22, 43, 24, 45);
  p.fill(54, 41, 57, 45);
  p.fill(22, 12, 23, 24);
  p.fill(56, 20, 57, 30);
  p.at("spores", 24, 45, { w: 32, h: 20 });
});

const once = (make: () => Place) => {
  let p: Place | null = null;
  return () => (p ??= make());
};
export const clearingPlace = once(() => {
  const p = placeOf(clearing());
  // abajo de la máquina, solo b10s
  const apart = (x: number) => Math.abs(x - CLEARING.x) > 60;
  p.stage.props = p.stage.props.filter((o) => apart(o.px));
  p.stage.life = p.stage.life.filter((l) => apart(l.x));
  return p;
});
export const pitPlace = once(() => placeOf(pit(), { seed: 54, backdrop: "canopy" }));
