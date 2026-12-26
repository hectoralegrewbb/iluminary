import { DOINGS, type Doing } from "@/game/cast/flyer";
import { levelNumber } from "@/game/campaign";
import { SCRIPT } from "@/game/cast/script";
import { logbookThings } from "@/game/logbook/places";
import { createFoes, placeFoes } from "@/game/foes";
import { LAST_LEVEL, LEVELS, T_EMPTY, T_SOLID, TILE, cellAt, staticGrid } from "@/game/levels";

/**
 * Revisa que cada personaje del guion y cada laptop estén en un lugar donde uno se pueda quedar a escuchar: con piso,
 * sin nada que lastime al lado y lejos del recorrido de los enemigos.
 */

/** Lo que D33 hace sin apoyarse. */
const FLIES: Doing[] = ["fly", "count"];
const SECONDS = 20;
const SAFE = 30;
/** Lo que se junta: va en rincones, sin piso. */
const HIDDEN = ["disc", "tape"];

export function checkCast(): boolean {
  const bad: string[] = [];
  let count = 0;
  for (const def of LEVELS.slice(0, LAST_LEVEL + 1)) {
    const { id } = def;
    const cast = [...(SCRIPT[id] ?? []), ...logbookThings(id)];
    if (!cast.some((t) => t.kind === "laptop")) bad.push(`Nivel ${levelNumber(id)}: falta la laptop`);
    const grid = staticGrid(def);
    const foes = createFoes(def.foes, grid);
    for (const t of cast) {
      count++;
      const say = (why: string) => bad.push(`Nivel ${levelNumber(id)} (id ${id}), ${t.kind} en ${t.x},${t.y}: ${why}`);
      // lo escondido va en rincones: alcanza con su casilla
      const around = (HIDDEN.includes(t.kind) ? [0] : [-1, 0, 1]).map((k) => t.x + k);
      if (around.some((x) => cellAt(grid, x, t.y) !== T_EMPTY)) say("está adentro de algo");
      if (HIDDEN.includes(t.kind) || (t.kind === "d33" && FLIES.includes(DOINGS[t.variant ?? 0]))) continue;
      if (around.some((x) => cellAt(grid, x, t.y + 1) !== T_SOLID)) say("no tiene piso");
      if (around.some((x) => [0, 1, 2].some((k) => ![T_EMPTY, T_SOLID].includes(cellAt(grid, x, t.y - k))))) say("tiene algo que lastima al lado");
      const x = t.x * TILE + TILE / 2;
      const y = t.y * TILE;
      for (let s = 0; s < SECONDS; s += 1 / 15) {
        placeFoes(foes, s);
        const near = foes.find((f) => Math.abs(f.x - x) - (f.w ?? TILE) / 2 < SAFE && Math.abs(f.y - y) < SAFE);
        if (!near) continue;
        say(`pasa un enemigo (${near.kind})`);
        break;
      }
    }
  }
  bad.forEach((b) => console.log(`MAL ${b}`));
  console.log(bad.length ? `${bad.length} problemas` : `ok  ${count} personajes, laptops, memorias y cintas, todos en lugares seguros`);
  return bad.length === 0;
}
