import { BARKS, TALKS, type Bond, type Moment } from "@/game/cast/barks";
import type { Cast, CastEvent, Scene } from "@/game/cast/cast";
import { setMode, type Flyer } from "@/game/cast/flyer";
import { fillIn } from "@/game/cast/story";
import { startTalk } from "@/game/cast/talk";
import type { Life } from "@/game/life";

/**
 * D33 como compañero, mientras vuela con b10s: reacciona a lo que pasa, señala luciérnagas, le presta
 * luz cuando se está por apagar y cada tanto se distrae solo. Lo que dice sale de barks.ts.
 */

export type Buddy = {
  /** Lo que pasó y todavía no comentó. */
  heard: Moment[];
  /** Segundos hasta que puede volver a comentar. */
  cool: number;
  /** Frases que le quedan por decir de cada tema: no repite hasta agotarlas. */
  bag: Map<string, string[]>;
  /** A dónde fue a mirar o a señalar. */
  target: { x: number; y: number; left: number; spark: number } | null;
  pointed: Set<number>;
  admired: Set<Life>;
  /** Segundos hasta que se distrae y hasta que puede volver a prestar luz. */
  drift: number;
  lends: number;
  rested: boolean;
};

const COOL = 13;
const LENDS_EVERY = 18;
const LOW = 0.28;
const SEES_SPARK = 125;
const SEES_LIFE = 80;
/** Más lejos que esto deja lo que miraba y vuelve. */
const TETHER = 165;
const RESTS = 7;
const PRETTY: Life["kind"][] = ["flower", "mushroom", "bell", "lure", "coral", "snail", "mouse"];

export const createBuddy = (): Buddy => ({ heard: [], cool: 4, bag: new Map(), target: null, pointed: new Set(), admired: new Set(), drift: 14, lends: 0, rested: false });

const bondOf = (c: Cast, s: Scene): Bond => (s.story.freed || c.freed ? 2 : (s.stage.def.chapter ?? 1) >= 3 ? 1 : 0);

/** Comenta, si tiene ganas y nadie está hablando. */
function remark(c: Cast, s: Scene, what: Moment, ev: CastEvent[], urgent = false) {
  const b = c.buddy;
  // si todavía no dijo lo suyo, primero eso
  if (!(c.escort || c.freed || c.staying)) return;
  if (c.talk || s.hush || (b.cool > 0 && !urgent) || Math.random() > TALKS[what]) return;
  const bond = bondOf(c, s);
  const key = `${what}${bond}`;
  let left = b.bag.get(key);
  if (!left?.length) b.bag.set(key, (left = [...BARKS[what][bond]].sort(() => Math.random() - 0.5)));
  c.talk = startTalk("d33", [fillIn(left.pop()!, s.story)]);
  c.speaker = "flyer";
  b.cool = COOL;
  ev.push({ type: "say", voice: "d33" });
}

export function stepBuddy(c: Cast, f: Flyer, s: Scene, ev: CastEvent[]) {
  const b = c.buddy;
  const { hero, stage, dt } = s;
  b.cool = Math.max(0, b.cool - dt);
  b.lends = Math.max(0, b.lends - dt);
  b.drift -= dt;
  const heard = b.heard.splice(0);
  if (f.mode !== "follow" && f.mode !== "visit") return;

  if (s.light < LOW && !b.lends) {
    b.lends = LENDS_EVERY;
    comeBack(b, f);
    ev.push({ type: "lend", x: f.x, y: f.y });
    remark(c, s, "dark", ev, true);
  }
  for (const what of heard) {
    if (what === "answer") {
      if (Math.hypot(f.x - hero.x, f.y - hero.y) > 150) continue;
      f.cheer = 0.7;
      ev.push({ type: "answer", x: f.x, y: f.y });
    }
    remark(c, s, what, ev, what === "stuck" || what === "firefly");
  }
  if (hero.calm > RESTS && !b.rested) remark(c, s, "rest", ev);
  b.rested = hero.calm > RESTS;

  if (b.target) {
    b.target.left -= dt;
    const { spark } = b.target;
    const met = spark >= 0 && (stage.sparks[spark].taken || Math.hypot(b.target.x - hero.x, b.target.y - hero.y) < 34);
    if (b.target.left <= 0 || met || Math.hypot(f.x - hero.x, f.y - hero.y) > TETHER) comeBack(b, f);
    return;
  }
  const reach = (x: number, y: number) => Math.hypot(x - hero.x, y - hero.y);
  const spark = stage.sparks.findIndex((q, i) => !q.taken && !b.pointed.has(i) && reach(q.x, q.y) < SEES_SPARK);
  if (spark >= 0) {
    b.pointed.add(spark);
    goSee(b, f, stage.sparks[spark].x, stage.sparks[spark].y - 9, 5, spark);
    return remark(c, s, "spot", ev, true);
  }
  if (b.drift > 0 || hero.calm > RESTS) return;
  b.drift = 20 + Math.random() * 16;
  const life = stage.life.find((l) => l.awake && PRETTY.includes(l.kind) && !b.admired.has(l) && reach(l.x, l.y) < SEES_LIFE);
  if (!life) return;
  b.admired.add(life);
  goSee(b, f, life.x + 2, life.y - 17, 2.8, -1);
  remark(c, s, "sight", ev);
}

function goSee(b: Buddy, f: Flyer, x: number, y: number, left: number, spark: number) {
  b.target = { x, y, left, spark };
  f.home = { x, y };
  setMode(f, "visit");
}

function comeBack(b: Buddy, f: Flyer) {
  b.target = null;
  if (f.mode === "visit") setMode(f, "follow");
}
