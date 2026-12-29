import type { G } from "@/game/cutKit";
import type { Flyer, Load } from "@/game/memories/flight/flyer";
import { CARGO, type CargoKind } from "@/game/memories/parcels/cargo";

/** Engancha algo de la lista de carga, ya colgando. */
export function carry(d: Flyer, kind: CargoKind): Load {
  const C = CARGO[kind];
  const load: Load = { x: d.body.x, y: d.body.y + 5 + C.len + C.h / 2, vx: 0, vy: 0, w: C.w, h: C.h, len: C.len, mass: C.mass, resting: false };
  d.attach(load);
  return load;
}
export function drawCargo(g: G, kind: CargoKind, x: number, foot: number, lean = 0) {
  g.save();
  g.translate(Math.round(x), Math.round(foot));
  CARGO[kind].draw(g, lean);
  g.restore();
}
