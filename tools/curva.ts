import { DASH_LEVEL, LEVELS } from "@/game/levels";
import { goalTarget, lampTarget } from "@/sim/dificultad";
import { LevelSim, type Solution, type World } from "@/sim/simulador";

/**
 * Curva de dificultad. Toma el recorrido más cómodo que encuentra el validador, lo parte cada vez que
 * el robot pisa suelo firme y repite cada parte con errores de persona: aprieta un poco antes o
 * después y mantiene de más o de menos. Lo que sale pocas veces es lo que cuesta. A diferencia del
 * validador, que solo dice si se puede, esto sirve para comparar un nivel con otro.
 */

const TRIES = 80;
/** Error de tiempo de cada botón, en cuadros. */
const SLIP = 3.2;
const NOWHERE = { x: -999, y: -999, r: 1 };

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const slip = () => Math.round((rnd() + rnd() + rnd() - 1.5) * SLIP * 1.4);

type Part = { from: World; moves: Solution["moves"]; to: World };

function parts(sim: LevelSim, start: World, route: Solution): Part[] {
  const out: Part[] = [];
  let w = start;
  let from = start;
  let list: Solution["moves"] = [];
  let air = 0;
  for (const m of route.moves) {
    const r = sim.play(w, m.move, m.frames, 0, NOWHERE);
    if (!r) break;
    w = r.w;
    list.push(m);
    // parado sobre algo que lo lleva (tabla, tren, chapa) también es apoyo: ahí se puede esperar
    if (!sim.isFirm(w) && !(w.p.grounded && w.p.rideId)) air++;
    else if (air > 0) {
      out.push({ from, moves: list, to: w });
      from = w;
      list = [];
      air = 0;
    }
  }
  if (air > 0 && list.length) out.push({ from, moves: list, to: w });
  return out;
}

/** ¿Llegó vivo cerca de donde tenía que llegar? */
function attempt(sim: LevelSim, part: Part): boolean {
  let w = part.from;
  for (const m of part.moves) {
    const n = Math.max(1, m.frames + slip());
    const r = sim.play(w, m.move, n, 0, NOWHERE);
    if (!r) return false;
    w = r.w;
  }
  // el que cayó un poco lejos todavía puede corregir: se le da un momento para apoyar
  for (let i = 0; i < 24 && !w.p.grounded; i++) {
    const dx = part.to.p.x - w.p.x;
    const r = sim.play(w, { moveX: dx > 6 ? 1 : dx < -6 ? -1 : 0, up: false, down: false, jump: false, press: false, dash: false }, 2, 0, NOWHERE);
    if (!r) return false;
    w = r.w;
  }
  return Math.hypot(w.p.x - part.to.p.x, w.p.y - part.to.p.y) < 40;
}

const EASY = [{ hold: 15, grow: 4, maxNodes: 30000 }, { hold: 12, grow: 3, maxNodes: 40000 }, { hold: 9, grow: 2, maxNodes: 50000 }, { hold: 6, grow: 1, maxNodes: 90000 }];

/** Intentos que hacen falta en promedio para pasar cada tramo entre faroles. */
export function levelCost(i: number, dash = i >= DASH_LEVEL): { tries: number[]; hard: number; moves: number } {
  const def = LEVELS[i];
  const sim = new LevelSim(def);
  const stops = [def.spawn, ...def.checkpoints];
  const tries: number[] = [];
  let hard = 0;
  let moves = 0;
  stops.forEach((s, k) => {
    const to = k + 1 < stops.length ? lampTarget(stops[k + 1]) : goalTarget(def);
    // el recorrido menos arriesgado entre varios: una persona elige el que mejor le sale
    let best = Infinity;
    let worst = 0;
    let presses = 0;
    for (const opt of EASY) for (const t0 of [0, 1.3]) {
      const route = sim.solve(s, to, { ...opt, t0, dash });
      if (!route) continue;
      const rates = parts(sim, sim.start(s.x, s.y, t0), route).map((p) => {
        // cada salto con la misma suerte: así un tramo no cambia porque cambió otro
        seed = 7;
        let win = 0;
        for (let n = 0; n < TRIES; n++) if (attempt(sim, p)) win++;
        return Math.max(0.5, win) / TRIES;
      });
      const all = rates.reduce((a, r) => a * r, 1);
      if (1 / all < best) {
        best = 1 / all;
        worst = Math.min(...rates, 1);
        presses = route.presses;
      }
    }
    tries.push(best);
    hard = Math.max(hard, 1 - worst);
    moves += presses;
  });
  return { tries, hard, moves };
}

export function showCurve(from: number, to: number) {
  for (let i = from - 1; i < to; i++) {
    seed = 7;
    const c = levelCost(i);
    const mean = c.tries.reduce((n, t) => n + Math.log2(t), 0) / c.tries.length;
    console.log(`${String(i + 1).padStart(2)} ${LEVELS[i].name.padEnd(17)} por tramo ${mean.toFixed(1).padStart(4)}  peor salto falla ${String(Math.round(c.hard * 100)).padStart(3)}%  botones ${String(c.moves).padStart(3)}  intentos ${c.tries.map((t) => (t === Infinity ? "?" : t > 999 ? "999+" : t.toFixed(1))).join(" · ")}`);
  }
}
