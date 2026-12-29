import { CALMS, footing, teeterPose, type Teeter } from "@/game/hero/balance";
import { isSeated, noGuests, stepGuests, type Guests, type Seat, type Spot } from "@/game/hero/guests";
import { interestsNear, pickInterest, type Interest } from "@/game/hero/interests";
import type { Eye, HeroArt, Lean, Stance } from "@/game/hero/suit";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { Stage } from "@/game/stage";

/**
 * La personalidad de b10s. Quieto, mira lo que tiene alrededor, juega solo, recibe visitas, se sienta
 * y al final se duerme; al moverlo, se le pasa. Acá se decide qué hace; heroDraw.ts lo dibuja.
 */

export type Act = "tap" | "hum" | "stretch" | "wave" | "sit" | "nap";
export type Emote = "ask" | "heart" | "note" | "zzz" | "wow" | "sad";
export type MoodSound = "curious" | "happy" | "sleepy" | "startled" | "sad" | "hum";

export type Mood = {
  /** Segundos que lleva tranquilo. */
  calm: number;
  eye: Eye;
  lean: Lean;
  stance: Stance;
  /** Brazo: cuánto lo extendió, hacia qué lado del nivel y si saluda en vez de ofrecer. */
  arm: number;
  armSide: 1 | -1;
  waving: boolean;
  /** Estirón del cuerpo, 0 si nada. */
  stretch: number;
  /** Tiembla: se está por apagar. */
  cold: boolean;
  /** Hace equilibrio. */
  teeter: Teeter | null;
  emote: { kind: Emote; age: number } | null;
  act: Act | null;
  actT: number;
  /** Cuándo busca otra cosa para hacer. */
  next: number;
  look: Interest | null;
  lookT: number;
  seen: Map<string, number>;
  /** Segundos hasta que vuelve a comentar algo que ve. */
  quiet: number;
  guests: Guests;
};

export type MoodInput = {
  player: Player;
  stage: Stage;
  crown: HeroArt["crown"];
  /** Parado y sin que el jugador haga nada. */
  resting: boolean;
  /** Le queda poca luz. */
  cold: boolean;
  t: number;
  dt: number;
};

const ACT_TIME: Record<Act, number> = { tap: 1.8, hum: 3.2, stretch: 1.3, wave: 1.6, sit: Infinity, nap: Infinity };
/** Desde cuándo se anima a cada cosa, en segundos de calma. */
const PLAYS = 3.4;
const SITS = 11;
const NAPS = 20;
/** Lo que dudan de más las visitas si lo ven tambalear. */
const WARY = 1.4;
export const EMOTE_TIME = 1.3;
/** Lo mínimo entre dos comentarios. */
const CHATTY = 5;

export const createMood = (): Mood => ({ calm: 0, eye: "front", lean: 0, stance: "stand", arm: 0, armSide: 1, waving: false, stretch: 0, cold: false, teeter: null, emote: null, act: null, actT: 0, next: 0, look: null, lookT: 0, seen: new Map(), quiet: 0, guests: noGuests() });

/** Con alguien posado encima la luz le dura más. */
export const hasCompany = (m: Mood) => isSeated(m.guests.hand) || isSeated(m.guests.head);

const ARM = { x: 9, y: 11 };

/** Dónde se posan, en píxeles del nivel. Baja con él si se sienta. */
function seatsOf(m: Mood, p: Player, crown: HeroArt["crown"]): Record<Seat, Spot> {
  const x = p.x + HERO_W / 2;
  const feet = p.y + HERO_H - (m.stance === "sit" ? -2 : m.stance === "sunk" ? -1 : 0);
  return { hand: { x: x + m.armSide * ARM.x, y: feet - ARM.y }, head: { x: (p.facing === 1 ? x - 1 : x) + (crown.side + m.lean) * p.facing, y: feet - crown.up - 1 } };
}

/** Pose para mirar un punto: el ojo sigue la altura, la cabeza se asoma al costado. */
function gazeAt(m: Mood, p: Player, to: Spot) {
  const dx = to.x - (p.x + HERO_W / 2);
  const dy = to.y - (p.y + 4);
  const ahead = Math.abs(dx) < 4 || Math.sign(dx) === p.facing;
  const high = dy < -9 && Math.abs(dy) > Math.abs(dx) * 0.35;
  m.eye = ahead ? (high ? "up" : "front") : high ? "backUp" : "back";
  m.lean = Math.abs(dx) < 4 ? 0 : ahead ? 1 : -1;
  if (dy > 3 && Math.abs(dx) < 34 && m.stance === "stand") m.stance = "sunk";
}

function say(m: Mood, kind: Emote) {
  m.emote = { kind, age: 0 };
}

/** Se le cortó la liana. */
export const startle = (m: Mood) => say(m, "wow");

/** Se terminó la calma: suelta todo. */
function rouse(m: Mood, out: MoodSound[]) {
  if (m.calm <= 0) return;
  m.emote = null;
  if (m.act === "nap") {
    say(m, "wow");
    out.push("startled");
  }
  m.calm = 0;
  m.act = null;
  m.look = null;
  m.lookT = 0;
  m.next = 0.35;
}

function chooseAct(m: Mood): Act | null {
  if (m.calm > NAPS) return "nap";
  if (m.calm > SITS) return "sit";
  if (m.calm < PLAYS || m.guests.hand) return null;
  return (["tap", "hum", "stretch", "wave"] as const)[Math.floor(Math.random() * 4)];
}

function stepAct(m: Mood, out: MoodSound[]) {
  switch (m.act) {
    case "tap": m.stance = Math.floor(m.actT * 6) % 2 ? "tap" : "stand"; break;
    case "hum":
      m.lean = Math.sin(m.actT * 5) > 0 ? 1 : 0;
      m.eye = "happy";
      if (!m.emote) say(m, "note");
      break;
    case "stretch":
      m.stretch = Math.sin((m.actT / ACT_TIME.stretch) * Math.PI) * 0.16;
      m.eye = "closed";
      break;
    case "wave":
      m.eye = "camera";
      m.waving = true;
      break;
    case "nap":
      m.stance = "sit";
      m.eye = "closed";
      m.lean = 0;
      if (!m.emote) {
        say(m, "zzz");
        if (Math.random() < 0.3) out.push("sleepy");
      }
      break;
  }
}

/** Elige algo para mirar y lo mira un rato. */
function stepLook(m: Mood, c: MoodInput, hero: Spot, out: MoodSound[]) {
  if (m.look && (m.lookT -= c.dt) > 0) return;
  if (m.look) {
    m.seen.set(m.look.key, c.t);
    m.look = null;
    m.next = 0.35 + Math.random() * 0.6;
    return;
  }
  if ((m.next -= c.dt) > 0) return;
  const found = pickInterest(interestsNear(c.stage, hero, c.player.facing), hero, m.seen, c.t);
  if (!found) {
    m.next = 0.8;
    return;
  }
  const first = !m.seen.has(found.key);
  m.look = found;
  m.lookT = 1.1 + Math.random() * 0.9 + (found.sad ? 0.8 : 0);
  // a lo que ve por primera vez le hace un comentario, sin ponerse pesado
  if (first && found.pull >= 2 && !m.emote && m.quiet <= 0 && m.act !== "nap") {
    m.quiet = CHATTY;
    say(m, found.sad ? "sad" : "ask");
    out.push(found.sad ? "sad" : "curious");
  }
}

export function stepMood(m: Mood, c: MoodInput): MoodSound[] {
  const out: MoodSound[] = [];
  const { player: p, dt } = c;
  const hero = { x: p.x + HERO_W / 2, y: p.y + HERO_H / 2 };
  m.quiet -= dt;
  if (m.emote && (m.emote.age += dt) > EMOTE_TIME) m.emote = null;
  Object.assign(m, { eye: "front", lean: 0, stance: m.act === "sit" || m.act === "nap" ? "sit" : "stand", waving: false, stretch: 0, cold: false } satisfies Partial<Mood>);

  if (!c.resting) rouse(m, out);
  else m.calm += dt;
  const landed = stepGuests(m.guests, c.stage, hero, seatsOf(m, p, c.crown), m.teeter && !m.teeter.out ? m.calm - WARY : m.calm, dt);
  if (landed) {
    say(m, "heart");
    out.push("happy");
  }
  const { hand, head } = m.guests;
  if (hand && m.arm < 0.05) m.armSide = hand.x < hero.x ? -1 : 1;

  // en un borde hace equilibrio hasta que se sienta o alguien se le posa; en una ramita, siempre
  const foot = c.resting || p.rideId ? footing(c.stage, p) : null;
  const shaky = foot && (foot.twig || (c.resting && !isSeated(hand) && m.calm < SITS && m.act !== "sit"));
  const was = m.teeter;
  // al calmarse baja los brazos de a poco
  const fades = was && p.grounded && was.out + dt < CALMS;
  m.teeter = shaky ? { ...foot, t: was?.twig === foot.twig ? was.t + dt : 0, out: 0 } : fades ? { ...was, t: was.t + dt, out: was.out + dt } : null;
  if (m.teeter && !m.teeter.out) {
    m.act = m.look = null;
    Object.assign(m, teeterPose(m.teeter, p.facing));
    if (c.cold && c.resting) m.cold = true;
  } else if (c.resting) {
    if (m.act && (m.actT += dt) > ACT_TIME[m.act]) m.act = null;
    if (m.act === "sit" && m.calm > NAPS) m.act = null;
    stepLook(m, c, hero, out);
    if (!m.act && !m.look && !c.cold) {
      const act = chooseAct(m);
      if (act) {
        m.act = act;
        m.actT = 0;
        if (act === "hum") out.push("hum");
      }
    }
    // con una visita en la mano reparte la atención: la mira, se alegra y vuelve a curiosear
    const beat = m.guests.held % 5.5;
    if (hand && m.act !== "nap" && !(beat > 3.6 && m.look)) {
      gazeAt(m, p, isSeated(hand) ? { x: hero.x + m.armSide * 12, y: p.y + 3 } : { x: hand.x, y: hand.y });
      if (isSeated(hand) && beat > 1.8) m.eye = "happy";
    } else if (m.look && (!m.act || m.act === "sit")) gazeAt(m, p, m.look);
    else if (isSeated(head) && !m.act) m.eye = "up";
    stepAct(m, out);
    if (c.cold && !hasCompany(m)) {
      m.cold = true;
      m.eye = Math.floor(c.t * 3) % 2 ? "closed" : "front";
    }
  } else if (p.grounded) glance(m, c, hero);

  const reach = m.waving || (c.resting && hand) ? 1 : 0;
  m.arm += (reach - m.arm) * Math.min(1, dt * 9);
  if (m.waving && m.arm < 0.1) m.armSide = p.facing;
  return out;
}

/** Corriendo no se detiene: apenas mueve el ojo hacia lo que pasa cerca. */
function glance(m: Mood, c: MoodInput, hero: Spot) {
  if ((m.lookT -= c.dt) <= 0) {
    m.lookT = 0.45;
    m.look = pickInterest(interestsNear(c.stage, hero, c.player.facing).filter((i) => i.pull >= 1.4 && Math.hypot(i.x - hero.x, i.y - hero.y) < 46), hero, m.seen, c.t);
  }
  if (!m.look) return;
  gazeAt(m, c.player, m.look);
  m.lean = 0;
  m.stance = "stand";
}
