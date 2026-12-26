import { cageCore, createCage, stepCage, type Cage } from "@/game/cast/cage";
import { DOINGS, createFlyer, setMode, stepFlyer, type Flyer, type Guide } from "@/game/cast/flyer";
import { folkTall } from "@/game/cast/folkArt";
import { linesOf, type Story } from "@/game/cast/story";
import { startTalk, stepTalk, type Talk, type Voice } from "@/game/cast/talk";
import type { Auto } from "@/game/automata";
import { TILE, type AutoDef, type LevelDef, type PropDef } from "@/game/levelTypes";

/**
 * Los personajes de un nivel. Hablan de a uno, sin frenar el juego, y lo que dicen depende de lo que
 * el jugador hizo (story.ts). No tocan la física: a lo sumo, al lado de ellos la luz no se gasta.
 */

export type Spot = {
  kind: "d33" | "folk" | "note" | "worker";
  def: PropDef | AutoDef;
  /** El que habla mientras trabaja: el lugar se mueve con él. */
  body: Auto | null;
  /** Apoyo en el piso (o centro, si vuela), en píxeles. */
  x: number;
  y: number;
  /** Ya habló y el jugador todavía no se alejó. */
  told: boolean;
  /** D33 ya vio a b10s y se le arrimó: habla apenas pueda. */
  met: boolean;
  /** D33 ya pasó por acá, o el cartel ya se leyó en este nivel. */
  done: boolean;
  /** Nombre fijo del cartel en la partida guardada. */
  id: string;
};

export type Cast = {
  spots: Spot[];
  cage: Cage | null;
  flyer: Flyer | null;
  talk: Talk | null;
  /** Quién habla: un lugar, D33 o la jaula. */
  speaker: Spot | "flyer" | "cage" | null;
  /** Hacia dónde queda la salida: para ahí se va D33. */
  ahead: 1 | -1;
  /** D33 puede aparecer en este nivel. En el bosque, solo si lo rescataron. */
  around: boolean;
  /** Lo soltaron en este nivel. */
  freed: boolean;
  /** Arriba hay un cartel del juego: el globo tiene que quedar más abajo. */
  crowded: boolean;
};

export type CastEvent = { type: "blip"; voice: Voice } | { type: "say"; voice: Voice } | { type: "read"; id: string; x: number; y: number } | { type: "fill" | "freed" | "lost"; x: number; y: number } | { type: "leave" | "greet"; x: number; y: number };

export type Scene = {
  hero: Guide;
  story: Story;
  /** Hay otro texto en pantalla: mejor esperar. */
  hush: boolean;
  /** Dónde va el derrumbe, si hay. */
  front: number | null;
  clock: number;
  dt: number;
};

const HEARS: Record<Spot["kind"], { x: number; y: number }> = { d33: { x: 62, y: 60 }, folk: { x: 40, y: 34 }, note: { x: 13, y: 22 }, worker: { x: 46, y: 34 } };
/** Alejarse esto corta la charla y deja que vuelva a empezar. */
const LEAVES = 120;
/** Un cartel sigue abierto lo que tarda en leerse aunque b10s se vaya; al lado, no se cierra. */
const LEAVES_NOTE = 150;
const READS = 24;
/** Desde dónde se vuelve a escuchar algo con la luz. */
const AGAIN = { x: 16, y: 24 };
const LEAVES_FLYER = 104;
const CALLS = 190;
/** En qué aspecto D33 aparece solo si está libre. */
const AFTER_RESCUE = "forest";
/** Lo que dura un saludo sin palabras. */
const GREETS = 1.5;

export const KINDS_OF_CAST = ["d33", "folk", "note", "cage"] as const;

export function createCast(def: LevelDef, automata: Auto[] = []): Cast {
  const spots = (def.props ?? []).flatMap((p): Spot[] => {
    if (p.kind !== "d33" && p.kind !== "folk" && p.kind !== "note") return [];
    return [{ kind: p.kind, def: p, body: null, x: p.x * TILE + TILE / 2, y: p.kind === "d33" ? p.y * TILE + TILE / 2 : (p.y + 1) * TILE, told: false, met: false, done: false, id: `${def.id}:${p.x},${p.y}` }];
  });
  for (const d of def.autos ?? []) {
    if (!d.text) continue;
    const [x, y] = [d.x * TILE + TILE / 2, (d.y + 1) * TILE];
    spots.push({ kind: "worker", def: d, body: automata.find((a) => a.kind === d.kind && a.x === x && a.y === y) ?? null, x, y, told: false, met: false, done: false, id: `${def.id}:${d.x},${d.y}` });
  }
  const cage = (def.props ?? []).find((p) => p.kind === "cage");
  return { spots, cage: cage ? createCage(cage.x * TILE + TILE / 2, (cage.y + 1) * TILE) : null, flyer: null, talk: null, speaker: null, ahead: def.goal.x < def.spawn.x ? -1 : 1, around: true, freed: false, crowded: false };
}

/** Al entrar al nivel: ¿D33 anda por acá? */
export function gatherCast(c: Cast, def: LevelDef, story: Story) {
  c.around = def.theme !== AFTER_RESCUE || story.freed || story.rehearsal;
}

const near = (s: Spot, h: Guide, r = HEARS[s.kind]) => Math.abs(s.x - h.x) < r.x && Math.abs((s.kind === "d33" ? s.y : s.y - 8) - h.y) < r.y;

/** Alguien está contando algo al lado: ahí la luz no se gasta. */
export const isChatting = (c: Cast) => c.talk !== null;

function begin(c: Cast, who: Cast["speaker"], voice: Voice, lines: string[], ev: CastEvent[], stays = false) {
  c.talk = startTalk(voice, lines, stays);
  c.speaker = who;
  ev.push({ type: "say", voice });
}

function hush(c: Cast) {
  c.talk = null;
  c.speaker = null;
}

export function stepCast(c: Cast, s: Scene): CastEvent[] {
  const ev: CastEvent[] = [];
  c.crowded = s.hush;
  stepPrison(c, s, ev);
  callFlyer(c, s);
  if (c.talk) {
    const { blip, over } = stepTalk(c.talk, s.dt);
    if (blip) ev.push({ type: "blip", voice: c.talk.voice });
    if ((over && !lingers(c, s.hero)) || walkedOff(c, s.hero)) hush(c);
  }
  for (const spot of c.spots) {
    if (spot.body) spot.x = mouthX(spot.body);
    // un cartel se abre solo una vez por nivel: después, con la luz
    if (spot.told && spot.kind !== "note" && !near(spot, s.hero, { x: LEAVES, y: LEAVES })) spot.told = false;
    if (spot.kind === "d33") greet(c, spot, s, ev);
    if (!c.talk && !s.hush) speak(c, spot, s, ev);
  }
  if (c.flyer) {
    bidFarewell(c, c.flyer, ev);
    stepFlyer(c.flyer, s.hero, c.speaker === "flyer", s.clock, s.dt);
    if (c.flyer.gone) c.flyer = null;
  }
  return ev;
}

/** Ya se pudo leer, pero todavía no hay que cerrarlo. */
function lingers(c: Cast, hero: Guide): boolean {
  if (!c.talk?.stays) return false;
  return typeof c.speaker !== "object" || !c.speaker || near(c.speaker, hero, { x: READS, y: READS });
}

/** Lo que tiene b10s al lado y ya se dijo: se puede volver a escuchar. */
export const canRepeat = (c: Cast, hero: Guide): Spot | null => (c.talk ? null : (c.spots.find((s) => s.kind !== "d33" && s.told && near(s, hero, AGAIN)) ?? null));

/** b10s lo ilumina para leerlo de nuevo. Devuelve si había algo. */
export function repeat(c: Cast, hero: Guide, story: Story): boolean {
  const spot = canRepeat(c, hero);
  const lines = spot ? linesOf(spot.def, story) : [];
  if (!spot || !lines.length) return false;
  const note = spot.kind === "note";
  begin(c, spot, note ? "note" : spot.def.variant === 6 && spot.kind === "folk" ? "city" : "folk", note ? [lines.join(" ")] : lines, [], note);
  return true;
}

/** La operadora se sienta a un costado de su consola. */
const mouthX = (a: Auto) => a.x + (a.kind === "operator" ? -a.variant * 7 : a.ox);

/** b10s siguió de largo: nadie habla solo. */
function walkedOff(c: Cast, hero: Guide): boolean {
  const at = c.speaker === "flyer" ? c.flyer : c.speaker === "cage" ? null : c.speaker;
  const far = c.speaker === "flyer" ? LEAVES_FLYER : typeof c.speaker === "object" && c.speaker?.kind === "note" ? LEAVES_NOTE : LEAVES;
  return !!at && Math.hypot(at.x - hero.x, at.y - hero.y) > far;
}

/** Está ahí si tiene algo que decir, o si no dice nada nunca: entonces solo saluda. */
const isAround = (c: Cast, spot: Spot, s: Scene) => c.around && (!spot.def.text || linesOf(spot.def, s.story).length > 0);

/** Lo ve, deja lo que estaba haciendo y se arrima, aunque todavía no sea momento de hablar. */
function greet(c: Cast, spot: Spot, s: Scene, ev: CastEvent[]) {
  if (spot.met || spot.done || !c.flyer || c.flyer.mode !== "wait" || !near(spot, s.hero) || !isAround(c, spot, s)) return;
  spot.met = true;
  spot.done = !spot.def.text;
  setMode(c.flyer, "meet");
  ev.push({ type: "greet", x: c.flyer.x, y: c.flyer.y });
}

/** Ya dijo lo suyo: sigue viaje. */
function bidFarewell(c: Cast, f: Flyer, ev: CastEvent[]) {
  const owes = c.spots.some((p) => p.kind === "d33" && p.met && !p.done);
  if (f.mode !== "meet" || f.t < GREETS || c.speaker === "flyer" || owes) return;
  setMode(f, "leave");
  ev.push({ type: "leave", x: f.x, y: f.y });
}

function speak(c: Cast, spot: Spot, s: Scene, ev: CastEvent[]) {
  if (spot.told || !(spot.met || near(spot, s.hero))) return;
  const lines = linesOf(spot.def, s.story);
  if (!lines.length) return;
  if (spot.kind === "d33") {
    if (spot.done || !spot.met || !c.flyer) return;
    spot.done = true;
    return begin(c, "flyer", "d33", lines, ev);
  }
  spot.told = true;
  if (spot.kind === "worker") return begin(c, spot, "folk", lines, ev);
  if (spot.kind === "folk") return begin(c, spot, spot.def.variant === 6 ? "city" : "folk", lines, ev);
  begin(c, spot, "note", [lines.join(" ")], ev, true);
  if (!spot.done) ev.push({ type: "read", id: spot.id, x: spot.x, y: spot.y - 12 });
  spot.done = true;
}

/** Donde todavía no pasó, espera flotando a que b10s se acerque. */
function callFlyer(c: Cast, s: Scene) {
  if (c.flyer) return;
  const spot = c.spots.find((p) => p.kind === "d33" && !p.done && Math.hypot(p.x - s.hero.x, p.y - s.hero.y) < 420 && isAround(c, p, s));
  if (!spot) return;
  const doing = DOINGS[spot.def.variant ?? 0] ?? "fly";
  // sentado o dormido se apoya en el piso de su casilla
  const rests = doing === "sit" || doing === "sleep";
  c.flyer = createFlyer(spot.x, rests ? spot.y + TILE / 2 - 5 : spot.y, doing, c.ahead);
}

/** Seguía contando: en el nivel 40 le pidió a b10s que contara hasta cien. */
const CRIES = { far: "¡Ciento cuatro! ¡Ciento cinco! ¡Acá!", near: "¡Un segundo! ¡Quedate un segundo!", free: ["¡Piedra libre! ¡Corré, corré!"] };

function stepPrison(c: Cast, s: Scene, ev: CastEvent[]) {
  const { cage } = c;
  if (!cage) return;
  const was = cage.fill;
  const core = cageCore(cage);
  const e = stepCage(cage, s.hero, s.front, s.dt);
  if (e === "fill" && Math.floor(was * 12) !== Math.floor(cage.fill * 12)) ev.push({ type: "fill", ...core });
  if (e === "open") {
    c.freed = true;
    c.flyer = createFlyer(core.x, core.y, "fly", c.ahead);
    setMode(c.flyer, "meet");
    begin(c, "flyer", "d33", CRIES.free, ev);
    ev.push({ type: "freed", ...core });
  } else if (e === "lost") {
    if (c.speaker === "cage") hush(c);
    ev.push({ type: "lost", ...core });
  }
  if (cage.open || cage.lost) return;
  const dx = Math.abs(s.hero.x - cage.x);
  if (dx > CALLS || Math.abs(s.hero.y - cage.y) > 120) {
    if (c.speaker === "cage") hush(c);
    return;
  }
  const cry = dx < 46 ? CRIES.near : CRIES.far;
  if (c.speaker !== "cage" || (c.talk && c.talk.lines[0] !== cry)) begin(c, "cage", "d33", [cry], ev, true);
}

/** Lo más alto del que habla. */
export const topOf = (s: Spot) => s.y - (s.kind === "worker" ? 22 : s.kind === "folk" ? folkTall(s.def.variant ?? 0) + 3 : 17);

/** Desde dónde sale el globo. */
export function mouthOf(c: Cast): { x: number; y: number } | null {
  if (c.speaker === "flyer") return c.flyer && { x: c.flyer.x, y: c.flyer.y - 9 };
  if (c.speaker === "cage") return c.cage && { x: c.cage.x, y: c.cage.y - 44 };
  return c.speaker && { x: c.speaker.x, y: topOf(c.speaker) };
}
