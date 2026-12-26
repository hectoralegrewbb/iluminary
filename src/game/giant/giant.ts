import { RISE_TIME, type Chase } from "@/game/chase";
import { FIST, type Fist } from "@/game/giant/fists";
import { UPRIGHT, coreOf, type HandPose, type Turn } from "@/game/giant/handArt";
import { TILE, type LevelDef } from "@/game/levelTypes";

/**
 * El guardián: dos manos enormes unidas por extensores a una cabeza que se asoma de a ratos. Las manos
 * se turnan para agarrarse del piso, o de las paredes si hay que trepar, y dan los puñetazos. Acá no
 * hay reglas: lo que lastima está en chase.ts y fists.ts.
 */

export type Hand = {
  /** Punto de apoyo. */
  x: number;
  y: number;
  pose: HandPose;
  turn: Turn;
  /** De dónde viene, a dónde va y cuánto lleva del viaje, 0 a 1. En 1 está agarrada. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  k: number;
  /** Se fue a pegar: no se la ve hasta que vuelva. */
  busy: boolean;
  /** Está del otro lado de la tierra. */
  buried: boolean;
};
export type Giant = {
  hands: [Hand, Hand];
  /** De donde salen los extensores: ahí está la cabeza. */
  root: { x: number; y: number };
  buried: boolean;
  /** Cuánto se asoma la cabeza, 0 a 1. */
  peek: number;
  /** Último piso donde pisó b10s: por ahí viene. */
  floor: number;
  /** Segundos que lleva en escena. */
  t: number;
  /** Entró despacio: es la primera vez que se lo ve. */
  intro: boolean;
  /** Dónde estaba el borde en el cuadro anterior. */
  edge: number;
  say: string | null;
};
export type GiantEvent = { type: "stomp" | "roar" | "grab" | "crash"; x: number; y: number };
export type Solid = (x: number, y: number) => boolean;

/** Momentos de la caída: resbala, se agarra, afloja una mano, se suelta y toca fondo. */
export const FALL = { grab: 0.5, slips: 3.3, lets: 4.4, crash: 6 };
/** Las dos manos aparecen de a una, y después la cabeza. */
const SHOWS = [0.25, 1];
const HEAD_AT = 1.5;
/** Se asoma cada tanto. */
const PEEK = { every: 8, lasts: 3.4 };
const SWING = 0.26;
/** Cuánto avanza cada manotazo, corriendo y trepando. */
const GRIP = 46;
const CLIMB_GRIP = 32;
/** Los dedos quedan un poco atrás del borde que lastima. */
const TIPS = 22;
/** Más lejos que esto no se estira: aparece de nuevo desde la cabeza. */
const LOST = 190;

const WORDS = { first: "VOS TIRASTE MI NAVE.", last: "YO TAMBIÉN CUIDABA ALGO." };

const newHand = (): Hand => ({ x: -400, y: 0, pose: "open", turn: UPRIGHT, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, k: 1, busy: true, buried: false });
export const createGiant = (def: LevelDef): Giant | null =>
  def.chase && def.chaser === "giant" ? { hands: [newHand(), newHand()], root: { x: -500, y: 0 }, buried: false, peek: 0, floor: 0, t: 0, intro: false, edge: 0, say: null } : null;

const near = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

/** Dónde se apoya: el piso más cercano a la altura de b10s. Sobre un pozo, manotea en el aire. */
function footing(solid: Solid, x: number, floor: number): number | null {
  for (let d = 0; d <= 5; d++) for (const s of d ? [-1, 1] : [1]) {
    const y = Math.round(floor / TILE) * TILE + d * s * TILE;
    if (solid(x, y + 2) && !solid(x, y - 4) && !solid(x, y - 20)) return y;
  }
  return null;
}

function wall(solid: Solid, x: number, y: number, side: -1 | 1): number {
  for (let d = 0; d < 200; d += 2) if (solid(x + side * d, y)) return x + side * d;
  return x + side * 70;
}

function launch(h: Hand, to: Hand["to"], pose: HandPose, turn: Turn = UPRIGHT) {
  Object.assign(h, { from: { x: h.x, y: h.y }, to, k: 0, pose, turn });
}

/** Viaja en arco y se clava. Devuelve si acaba de llegar. */
function travel(h: Hand, dt: number, arc: { x: number; y: number }): boolean {
  if (h.k >= 1) return false;
  h.k = Math.min(1, h.k + dt / SWING);
  const e = h.k * h.k * (3 - 2 * h.k);
  const lift = Math.sin(h.k * Math.PI);
  h.x = h.from.x + (h.to.x - h.from.x) * e + arc.x * lift;
  h.y = h.from.y + (h.to.y - h.from.y) * e + arc.y * lift;
  return h.k >= 1;
}

/** Cada puñetazo lo da una mano: la otra sigue sola hasta que vuelve. */
function lendHands(q: Giant, fists: Fist[]) {
  const up = fists.flatMap((f, i) => (f.t >= 0 && f.t < FIST.end ? [i % 2] : []));
  q.hands.forEach((h, i) => {
    const away = up.includes(i);
    if (away) h.busy = true;
    // vuelve desde atrás
    else if (h.busy && q.t > SHOWS[i]) Object.assign(h, { busy: false, x: q.root.x - 40, y: q.root.y, k: 1 });
  });
  return up.length > 0;
}

export type Prey = { x: number; y: number; /** El piso que pisa, o null en el aire. */ floor: number | null };

export function stepGiant(q: Giant, c: Chase, fists: Fist[], solid: Solid, hero: Prey, dt: number): GiantEvent[] {
  const ev: GiantEvent[] = [];
  if (hero.floor !== null) q.floor = hero.floor;
  if (!q.t) enter(q, c, hero);
  const was = q.t;
  q.t += dt;
  if (c.gone) return fall(q, c, ev, dt);
  const hitting = lendHands(q, fists);
  if (q.intro && was < HEAD_AT && q.t >= HEAD_AT) ev.push({ type: "roar", x: q.root.x, y: q.root.y });
  const showing = q.intro && q.t < HEAD_AT ? false : (q.intro && q.t < RISE_TIME + 1.4) || q.t % PEEK.every < PEEK.lasts || hitting || (c.y !== null && hero.y + 40 > c.y);
  q.peek = near(q.peek, showing ? 1 : 0, dt * 3.4);
  q.say = q.intro && q.t > HEAD_AT + 0.3 && q.t < RISE_TIME + 1 ? WORDS.first : null;
  if (c.y !== null) climb(q, c, c.y, solid, ev, dt);
  else run(q, c, solid, ev, dt);
  for (const h of q.hands) h.buried = hides(solid, h.x + coreOf(h.pose, h.turn).x, h.y + coreOf(h.pose, h.turn).y);
  q.buried = hides(solid, q.root.x, q.root.y);
  q.edge = c.x;
  return ev;
}

/** Fuera del mapa no hay tierra que tape. */
const hides = (solid: Solid, x: number, y: number) => x > 0 && y > 0 && solid(x, y);

function enter(q: Giant, c: Chase, hero: Prey) {
  q.intro = c.wait > 1;
  // después de un farol ya viene corriendo
  if (!q.intro) q.t = PEEK.lasts + 0.1;
  q.floor ||= hero.y + 7;
  q.root = { x: c.x - 150, y: q.floor - 60 };
  q.edge = c.x;
}

function run(q: Giant, c: Chase, solid: Solid, ev: GiantEvent[], dt: number) {
  const back = c.x - 158 + q.peek * 88;
  q.root.x = Math.abs(back - q.root.x) > 300 ? back : near(q.root.x, back, dt * 9);
  q.root.y = near(q.root.y, q.floor - 66 + Math.sin(q.t * 2.3) * 5, dt * 4);
  const went = Math.max(0, c.x - q.edge);
  q.hands.forEach((h, i) => {
    if (h.busy) return;
    if (h.k < 1) {
      // el borde no espera: mientras viaja, sigue adelantándose
      h.to.x += went;
      if (travel(h, dt, { x: 0, y: -26 })) ev.push({ type: "stomp", x: h.x, y: h.y });
      return;
    }
    const other = q.hands[1 - i];
    const alone = other.busy;
    if (!alone && other.k < 1) return;
    const behind = c.x - h.x;
    const mine = alone || h.x <= other.x;
    if (!(mine && (alone ? behind : c.x - other.x) > TIPS + GRIP) && behind < LOST) return;
    // si la otra ya está adelante, se apoya un poco más atrás
    const x = c.x - TIPS - (!alone && c.x - other.x < TIPS + 20 ? GRIP + 8 : 0);
    const y = footing(solid, x, q.floor);
    if (behind > LOST) Object.assign(h, { x: q.root.x - 40, y: q.root.y });
    if (y === null) launch(h, { x: x + 14, y: q.floor - 24 }, h.pose === "open" ? "shut" : "open");
    else launch(h, { x, y }, h.pose === "stepA" ? "stepB" : "stepA");
  });
}

/** Trepa con una mano en cada pared y la cabeza abajo, en el medio. */
function climb(q: Giant, c: Chase, low: number, solid: Solid, ev: GiantEvent[], dt: number) {
  const zone = c.climbs.find((z) => low > z.y0 - 60 && low < z.y1 + 90);
  const mid = zone ? (zone.x0 + zone.x1) / 2 : q.root.x;
  const from = low + 128 - q.peek * 62;
  if (Math.abs(q.root.x - mid) > 90) q.root = { x: mid, y: from + 60 };
  q.root.x = near(q.root.x, mid + Math.sin(q.t * 1.7) * 6, dt * 5);
  q.root.y = near(q.root.y, from, dt * 6);
  q.hands.forEach((h, i) => {
    if (h.busy) return;
    const side = i ? 1 : -1;
    if (h.k < 1) {
      if (travel(h, dt, { x: -side * 14, y: 0 })) ev.push({ type: "stomp", x: h.x, y: h.y });
      return;
    }
    const other = q.hands[1 - i];
    const far = Math.abs(h.x - mid) > 130 || Math.abs(h.y - low) > LOST;
    if (!far && ((!other.busy && other.k < 1) || h.y < other.y || h.y - low < CLIMB_GRIP)) return;
    const y = low + 12;
    if (far) Object.assign(h, { x: mid + side * 20, y: low + 110 });
    launch(h, { x: wall(solid, mid, y, side), y }, h.pose === "stepA" ? "stepB" : "stepA", side < 0 ? { quarters: 1, flip: true } : { quarters: 3, flip: false });
  });
}

/** Una mano en el borde y la otra clavada en el piso: esa resbala, lo mira y se suelta. */
function fall(q: Giant, c: Chase, ev: GiantEvent[], dt: number): GiantEvent[] {
  const t = c.gone;
  const at = (k: number) => t >= k && t - dt < k;
  q.say = null;
  if (c.edge === null || t > 90) {
    for (const h of q.hands) h.busy = true;
    q.root.x = -9999;
    return ev;
  }
  const { edge } = c;
  q.hands.forEach((h, i) => {
    if (t - dt <= 0) launch(h, i ? { x: edge - 40, y: q.floor } : { x: edge, y: q.floor }, i ? "stepB" : "hook");
    h.busy = h.buried = false;
    travel(h, dt, { x: 26, y: -30 });
    const free = t - (i ? FALL.slips : FALL.lets);
    if (free <= 0) return;
    // la de arriba resbala hasta el borde antes de caer
    if (i && h.x < edge + 34) h.x += (40 + free * 160) * dt;
    else h.y += 420 * free * dt;
  });
  q.peek = 1;
  q.buried = false;
  q.root.x = near(q.root.x, edge + 40, dt * 5);
  if (t < FALL.lets) q.root.y = near(q.root.y, q.floor + (t < FALL.slips ? 46 : 58) + Math.sin(t * 2) * 2, dt * 6);
  else q.root.y += (t - FALL.lets) * 420 * dt;
  if (at(FALL.grab)) ev.push({ type: "grab", x: edge, y: q.floor });
  if (at(FALL.crash)) ev.push({ type: "crash", x: edge + 30, y: q.floor });
  q.say = t > 1.3 && t < 4.1 ? WORDS.last : null;
  return ev;
}

/** Cuánto se corre la cámara para que se lo vea venir: mucho al aparecer, y hacia abajo si trepa. */
export function lookBack(q: Giant | null, c: Chase | null): { x: number; y: number } {
  if (!q || !c || c.gone > FALL.crash) return { x: 0, y: 0 };
  if (c.gone) return { x: -60, y: 24 };
  if (c.y !== null) return { x: 0, y: 26 };
  return { x: c.wait > 1 ? -92 : -34, y: -10 };
}

/** Cuánta luz le queda en el ojo. */
export const giantLight = (c: Chase) => (!c.gone ? 1 : Math.max(0, 1 - Math.max(0, c.gone - 2.4) / (FALL.crash - 2.8)));
