import type { Thing } from "@/game/levelDoc";

/** Filtraciones en los dos últimos niveles del subte: lo que viene después es agua. Solo se ven. */

const trickle = (x: number, y: number): Thing => ({ kind: "trickle", x, y });
const pipe = (x: number, y: number): Thing => ({ kind: "pipe", x, y });

/** Por id de nivel. */
export const LEAKS: Record<number, Thing[]> = {
  20: [trickle(33, 68), pipe(37, 59), trickle(57, 52), trickle(123, 22), pipe(128, 14)],
  21: [trickle(135, 25), trickle(177, 17), trickle(231, 17), pipe(244, 9), trickle(282, 2)],
};
