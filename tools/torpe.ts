import { TILE, type LevelDef } from "@/game/levelTypes";
import { LevelSim, type Move, type World } from "@/sim/simulador";

/**
 * Jugador torpe: apunta al próximo apoyo pero salta, dobla y estalla con tiempos al azar.
 * El validador dice si un tramo se puede; esto dice cuánto cuesta. Un salto que sale 1 de cada 3
 * veces es difícil; uno que sale 1 de cada 30 se siente imposible.
 */

/** Apoyo donde se para (columnas x0 a x1, `row` = fila que pisa). */
export type Stand = { x0: number; x1: number; row: number };
/** Punto de paso: esfera, resorte (centro en casillas) o cresta de una corriente. */
export type Via = { x: number; row: number; r?: number };
export type Leg = { from: Stand; via?: Via[]; to: Stand; name?: string };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const still: Move = { moveX: 0, up: false, down: false, jump: false, press: false, dash: false };
const NOWHERE = { x: -999, y: -999, r: 1 };

function attempt(sim: LevelSim, leg: Leg, ox: number, oy: number): boolean {
  const { from, to } = leg;
  const fx = rnd(from.x0 + 0.3, from.x1 + 0.7) - 0.5;
  let w: World = sim.start(fx + ox, from.row + oy, rnd(0, 6));
  // apoyos que no son piso fijo: el cristal ya viene encendido por el salto anterior
  w.crystals = w.crystals.map(() => 0.55);
  const goals = [...(leg.via ?? []), null];
  let k = 0;
  let steer = 0;
  let think = 0;
  let air = 0;
  let mark = 0;
  let tJump = rnd(0.22, 0.6);
  let tDash = rnd(0.25, 0.8);
  let hold = 0;
  const firstX = goals[0] ? goals[0].x + 0.5 : (to.x0 + to.x1 + 1) / 2;
  const side = Math.sign(firstX - (fx + 0.5));
  const edge = side > 0 ? from.x1 + 1 : from.x0;
  const launch = Math.abs(firstX - (fx + 0.5)) > 3 ? (edge + ox) * TILE - side * rnd(0, 7) : null;
  let left = false;
  const rest = rnd(0, 0.12);
  for (let f = 0; f < 60 * 6; f++) {
    const p = w.p;
    const cx = p.x + 4;
    const feet = p.y + 13;
    const g = goals[k];
    const tx = ((g ? g.x + 0.5 : (to.x0 + to.x1 + 1) / 2) + ox) * TILE;
    const ty = ((g ? g.row + 0.5 : to.row) + oy) * TILE;
    const m: Move = { ...still };
    if (!left) {
      if (f / 60 > rest) {
        m.moveX = (launch === null ? 0 : side) as Move["moveX"];
        if (launch === null || (launch - cx) * side <= 0) {
          m.jump = m.press = true;
          left = true;
          hold = rnd(0.28, 0.6);
        }
      }
    } else {
      air += 1 / 60;
      hold -= 1 / 60;
      think -= 1 / 60;
      if (think <= 0) {
        think = rnd(0.06, 0.14);
        const d = tx - cx - p.vx * 0.1;
        steer = Math.abs(d) < 5 ? 0 : Math.sign(d);
      }
      m.moveX = steer as Move["moveX"];
      m.jump = hold > 0;
      const since = air - mark;
      const settled = !g && feet < ty - 2 && Math.abs(tx - cx) < 20;
      if (!settled && p.jumps > 0 && since > tJump && !p.grounded) {
        m.jump = m.press = true;
        hold = rnd(0.25, 0.5);
        tJump = Infinity;
      } else if (!settled && p.dashReady && since > tDash && (Math.abs(tx - cx) > 22 || feet > ty + 6)) {
        m.dash = true;
        m.up = feet > ty - 4;
        if (Math.abs(tx - cx) < 14) m.moveX = 0;
        else m.moveX = Math.sign(tx - cx) as Move["moveX"];
        tDash = Infinity;
      }
      if (p.grounded && (air > 0.1)) {
        const inX = cx > (to.x0 + ox) * TILE - 5 && cx < (to.x1 + 1 + ox) * TILE + 5;
        if (Math.abs(feet - (to.row + oy) * TILE) < (p.rideId?.[0] === "m" ? 40 : 3) && inX) return true;
        return false;
      }
    }
    const r = sim.play(w, m, 1, 0, NOWHERE);
    if (!r) return false;
    const vyBefore = p.vy;
    w = r.w;
    if (g) {
      const nx = w.p.x + 4 - tx;
      const ny = w.p.y + 6 - ty;
      const spring = w.p.vy < -300 && vyBefore > -300;
      if (spring || Math.hypot(nx, ny) < (g.r ?? 1.7) * TILE) {
        k++;
        mark = air;
        tJump = rnd(0.12, 0.55);
        tDash = rnd(0.2, 0.75);
      }
    }
  }
  return false;
}

export function legRate(def: LevelDef, leg: Leg, ox: number, oy: number, tries = 400): number {
  const sim = new LevelSim(def);
  let win = 0;
  for (let i = 0; i < tries; i++) if (attempt(sim, leg, ox, oy)) win++;
  return win / tries;
}

