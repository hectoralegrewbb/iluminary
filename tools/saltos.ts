import { indexOfLevel } from "@/game/campaign";
import { composeLevel } from "@/game/compose";
import { CHUNKS } from "@/game/chunks";
import { LEVELS } from "@/game/levels";
import { legRate, type Leg, type Stand, type Via } from "./torpe";

/**
 * Los saltos de los niveles 34 y 35, uno por uno, para medir cuánto cuestan con el jugador torpe.
 * Columnas y filas son las del dibujo de cada sala; la fila -1 es el piso de la sala de arriba.
 * La trepada del pozo no se mide: el jugador torpe no sabe saltar entre paredes.
 */
const S = (x0: number, x1: number, row: number): Stand => ({ x0, x1, row });
const V = (x: number, row: number, r?: number): Via => ({ x, row, r });

const TRAMO: Record<string, Leg[]> = {
  ultimoA: [
    { from: S(0, 2, 11), to: S(10, 13, 10) },
    { from: S(10, 13, 10), via: [V(21, 4, 2.2)], to: S(29, 33, 4) },
    { from: S(29, 33, 4), via: [V(42, 3)], to: S(52, 57, 3) },
  ],
  ultimoB: [{ from: S(3, 6, 13), via: [V(9, 6, 2.5), V(20, 4)], to: S(29, 33, 3) }, { from: S(29, 33, 3), to: S(36, 39, 3) }],
  ultimoC: [{ from: S(0, 2, 13), via: [V(6, 12, 0)], to: S(15, 18, 5) }, { from: S(15, 18, 5), to: S(38, 40, 6) }, { from: S(38, 40, 6), to: S(52, 57, 4) }],
  ultimoD: [
    { from: S(0, 2, 19), via: [V(6, 10, 2)], to: S(14, 17, 8) },
    { from: S(14, 17, 8), to: S(28, 31, 9) },
    { from: S(28, 31, 9), via: [V(36, 6)], to: S(40, 42, 5) },
    { from: S(40, 42, 5), to: S(47, 51, 2) },
  ],
  finalClimb: [{ from: S(0, 1, 21), via: [V(6, 6, 2), V(11, 5)], to: S(17, 22, 2) }],
};

/** De arriba hacia abajo, como se apila la torre. */
const TORRE: Record<string, Leg[]> = {
  solSalida: [{ from: S(9, 12, 23), to: S(9, 13, 17) }, { from: S(9, 13, 17), to: S(18, 22, 13) }, { from: S(18, 22, 13), to: S(10, 19, 9) }],
  solEsferas: [{ from: S(10, 13, 21), via: [V(15, 15), V(11, 11), V(15, 7)], to: S(9, 13, 6) }, { from: S(9, 13, 6), to: S(9, 12, -1) }],
  solPozo: [{ from: S(20, 21, 4), via: [V(13, 2)], to: S(5, 8, 4) }, { from: S(5, 8, 4), to: S(4, 8, -1) }],
  solChapas: [{ from: S(10, 13, 29), via: [V(15, 17, 2.2)], to: S(22, 24, 14) }, { from: S(22, 24, 14), via: [V(14, 9)], to: S(5, 7, 6) }, { from: S(5, 7, 6), to: S(4, 8, -1) }],
  solViento: [
    { from: S(10, 13, 27), to: S(18, 20, 22) },
    { from: S(18, 20, 22), to: S(7, 9, 17) },
    { from: S(7, 9, 17), to: S(18, 20, 11) },
    { from: S(18, 20, 11), to: S(5, 7, 5) },
    { from: S(5, 7, 5), to: S(4, 8, -1) },
  ],
  solHollin: [{ from: S(17, 19, 25), via: [V(15, 24, 0)], to: S(18, 23, 13) }, { from: S(20, 22, 13), via: [V(24, 12, 0)], to: S(6, 10, 5) }, { from: S(6, 10, 5), to: S(4, 8, -1) }],
  solCristales: [
    { from: S(3, 10, 31), to: S(14, 16, 26) },
    { from: S(14, 16, 26), to: S(9, 11, 21) },
    { from: S(9, 11, 21), to: S(20, 22, 16) },
    { from: S(20, 22, 16), to: S(8, 10, 10) },
    { from: S(8, 10, 10), to: S(18, 20, 4) },
    { from: S(18, 20, 4), to: S(18, 22, -1) },
  ],
};

/** Por debajo de esto, un salto se siente imposible (el del nivel 34 que hubo que rehacer daba 0). */
const MIN_RATE = 0.02;

export function checkJumps(): boolean {
  let ok = true;
  const show = (id: string, rates: number[]) => {
    const bad = rates.some((r) => r < MIN_RATE);
    if (bad) ok = false;
    console.log(`${bad ? "MAL" : "ok "} ${id.padEnd(13)} ${rates.map((r) => `${Math.round(r * 100)}%`).join(" · ")}`);
  };
  for (const [id, legs] of Object.entries(TRAMO)) {
    const def = composeLevel(1, { name: id, hint: "", mood: "ember", chapter: 5, chunks: ["start", id, "end"] }, CHUNKS);
    const entry = CHUNKS[id].rows.findIndex((r) => r[0] === "#");
    show(id, legs.map((l) => legRate(def, l, 9, def.spawn.y - entry)));
  }
  let top = 0;
  for (const [id, legs] of Object.entries(TORRE)) {
    show(id, legs.map((l) => legRate(LEVELS[indexOfLevel(35)], l, 0, top)));
    top += CHUNKS[id].rows.length;
  }
  return ok;
}
