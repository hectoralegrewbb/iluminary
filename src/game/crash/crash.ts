import { drawFall, drawShip } from "@/game/crash/sky";
import { BURIED, drawLanding } from "@/game/crash/landing";
import { closeUp } from "@/game/cutKit";
import type { Cue, Cut } from "@/game/cutscenes";

/**
 * La caída: la nave se parte, b10s cae entre los pedazos y termina de cabeza en el bosque. Si D33 está
 * libre, lo saca a los tirones; si no, sale solo.
 */

/** Cuándo empieza cada parte, en segundos. */
const FALL = 4.2;
const LAND = 9.2;

const at = (from: number, list: [number, Cue["sound"]][]): Cue[] => list.map(([t, sound]) => ({ at: from + t, sound }));

export const CRASH: Cut = {
  length: LAND + BURIED.ends,
  cues: (freed) => [
    ...at(0, [[0.6, "blast"], [1.2, "clang"], [1.6, "blast"], [2.1, "zap"], [2.6, "blast"], [2.7, "glass"], [3.3, "blast"]]),
    ...at(FALL, [[0.5, "clang"], [1, "blast"], [2, "blast"], [2.1, "chirp"], [3, "clang"], [3.6, "blast"], [4.4, "rustle"], [4.65, "rustle"], [4.85, "snap"]]),
    ...at(LAND, [[0, "land"], [0.02, "blast"], [0.9, "blast"], [1.5, "land"], [2.4, "blast"], ...(freed ? ([[1.9, "flutter"], [3.1, "chirp"]] as [number, Cue["sound"]][]) : []), ...BURIED.tugs.map((t): [number, Cue["sound"]] => [t, "creak"]), [BURIED.pops, "spring"], [BURIED.sits, "land"], [BURIED.sits + 0.7, "chirp"], [BURIED.sits + 1.5, "bloom"]]),
  ],
  draw(g, w, h, t, sprites, freed) {
    if (t < FALL) drawShip(g, w, h, t);
    // la caída se ve de cerca: media pantalla, al doble
    else if (t < LAND) closeUp(g, w, h, 2, 0, 0, (k) => drawFall(k, Math.ceil(w / 2), Math.ceil(h / 2), t - FALL, sprites, freed));
    else drawLanding(g, w, h, t - LAND, sprites, freed);
  },
};
