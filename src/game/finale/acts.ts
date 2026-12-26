import type { Sfx } from "@/game/audio";
import { ease, mix, span } from "@/game/cutKit";
import type { Ending } from "@/game/finale/outcome";
import { EMOTE_TIME, type Emote } from "@/game/hero/mood";
import { WORDS } from "@/game/texts/words";

/**
 * El guion de cada final. Los cuatro comparten el tiempo (la música es una sola pieza de una vez) y
 * cambian quién da qué. Acá no se dibuja nada; finaleDraw.ts recibe este estado y lo muestra.
 *
 *   llega · mira · da su luz · no alcanza · la última · todo se apaga · se abre el cielo · la luz baja · amanece
 */

export const TIMES = { arrive: 1, look: 5, give: 8.6, lack: 13.6, last: 19.6, dark: 29.8, fire: 32.4, opens: 33.8, opened: 40.4, down: 41, dawn: 53, wide: 59.4, end: 64 };
const T = TIMES;

/** `half`: abatido, con la cabeza baja. */
export type Mood = "open" | "half" | "wide" | "happy" | "closed";
export type Look = { x: number; y: number };
export type Stand = "stand" | "run" | "sit" | "off";
export type HeroBeat = { x: number; stand: Stand; mood: Mood; look: Look; light: number; reach: Look | null; gives: number; emote: { kind: Emote; age: number } | null };
export type MateBeat = { x: number; up: number; mood: Mood; look: Look; light: number; gives: number; smoke: boolean };
export type Beat = {
  /** Cuánta energía juntó la máquina, 0 a 1. */
  charge: number;
  failing: boolean;
  powered: boolean;
  /** La flor, la tapa y la luz que recorre el valle, 0 a 1. */
  bloom: number;
  open: number;
  sweep: number;
  /** Claridad del lugar. */
  ambient: number;
  /** Posiciones en píxeles del mundo, desde el centro de la máquina y desde el piso. */
  hero: HeroBeat;
  d33: MateBeat | null;
  /** Luciérnagas alrededor de b10s, y cuántas van camino al corazón. */
  flies: number;
  sent: number;
  say: string | null;
  /** Flores donde se apagó alguien, 0 a 1. */
  flowers: number;
  white: number;
};

type Cue = { at: number; sound: keyof Sfx };
type Spot = { x: number; up: number };
/** Un plano: desde cuándo, cuánto se acerca, y a dónde mira al empezar y al terminar. `memory`: un lugar por donde pasó. */
export type Shot = { from: number; zoom: 1 | 2 | 3; a: Spot; b: Spot; memory?: number };
export type Act = { cues: Cue[]; shots: Shot[]; beat: (t: number) => Beat };

const during = (t: number, a: number, b: number) => (t >= a && t < b ? Math.min(1, (t - a) * 3, (b - t) * 3) : 0);
const at = <V>(t: number, base: V, list: [number, V][]): V => list.filter(([from]) => t >= from).pop()?.[1] ?? base;
const feels = (t: number, list: [number, Emote][]): HeroBeat["emote"] => {
  const on = list.find(([from]) => t >= from && t < from + EMOTE_TIME);
  return on ? { kind: on[1], age: t - on[0] } : null;
};
const saying = (t: number, lines: [number, number, string][]) => lines.find(([a, b]) => t >= a && t < b)?.[2] ?? null;
const look = (x: number, y: number): Look => ({ x, y });

/** La penumbra del bosque, la misma del nivel. */
const DIM = 0.46;
/** Donde se planta: justo debajo del corazón. */
const START = -170;
const POST = -3;
/** El corazón de la máquina. */
const HEART = 66;
const MATE_GAP = 18;
const walkIn = (t: number) => mix(START, POST, ease(span(t, T.arrive, T.look - 0.4)));
const walking = (t: number) => t > T.arrive + 0.1 && t < T.look - 0.5;
const stutter = (t: number) => Math.sin(t * 23) * 0.014;

// ---------- lo que pasa en todos ----------
/** Lo más bajo que mira: el piso queda siempre a la vista, con un poco de tierra. */
const LOW = { 2: 32, 3: 20 };
const shotAt = (from: number, zoom: 2 | 3, x: number, up: number, tx = x, tup = up): Shot => ({ from, zoom, a: { x, up: Math.max(LOW[zoom], up) }, b: { x: tx, up: Math.max(LOW[zoom], tup) } });
const wide = (from: number): Shot => ({ from, zoom: 1, a: { x: 0, up: 0 }, b: { x: 0, up: 0 } });

/** Llega, y la cámara sube por la máquina hasta el pimpollo. */
const OPENING = [wide(0), shotAt(T.look, 2, 0, 25, 0, 108), shotAt(T.give, 2, 0, 26, 0, 29)];
const MEMORIES = 5;
const EACH_MEMORY = (T.dawn - T.down) / MEMORIES;
const CLOSING: Shot[] = [
  wide(T.fire),
  ...Array.from({ length: MEMORIES }, (_, memory): Shot => ({ ...wide(T.down + memory * EACH_MEMORY), memory })),
  shotAt(T.dawn, 3, -2, 12, -5, 13), wide(T.wide),
];

const every = (from: number, to: number, sound: keyof Sfx, gap: number): Cue[] => Array.from({ length: Math.floor((to - from) / gap) }, (_, i) => ({ at: from + i * gap, sound }));
const COMMON: Cue[] = [
  ...every(T.arrive + 0.2, T.look - 0.6, "step", 0.34),
  ...every(T.give + 0.4, T.lack - 0.6, "portal", 0.4),
  { at: T.dark, sound: "drain" }, { at: T.fire - 1.1, sound: "low" },
  { at: T.fire, sound: "gate" }, { at: T.fire + 0.08, sound: "blast" }, { at: T.opens, sound: "roar" },
];

type Part = Partial<Omit<Beat, "hero" | "d33">> & { feels?: [number, Emote][]; hero: Partial<HeroBeat>; d33: MateBeat | null };

/** Arma el estado completo con lo que cada final cambia. */
function beatOf(t: number, all: boolean, part: Part): Beat {
  const { feels: _, ...rest } = part;
  const first = ease(span(t, T.give + 0.4, T.lack - 0.6));
  const lit = t > T.fire;
  const reach0 = during(t, T.give, T.lack - 0.2);
  const hero: HeroBeat = {
    x: walkIn(t),
    stand: walking(t) ? "run" : "stand",
    mood: "open",
    look: t < T.look ? look(0.6, 0) : t < T.lack ? look(0.2, -1) : look(0, 0),
    light: 1,
    reach: reach0 > 0 ? look(1.4, -4.6 * reach0) : null,
    gives: during(t, T.give + 0.4, T.lack - 0.5),
    ...part.hero,
    emote: feels(t, [[T.look + 0.5, "ask"], ...(part.feels ?? [])]),
  };
  return {
    charge: first * (all ? 0.76 : 0.5),
    failing: false,
    powered: lit,
    bloom: ease(span(t, T.fire - 0.1, T.fire + 1.1)),
    open: ease(span(t, T.opens, T.opened)),
    sweep: ease(span(t, T.opens + 1.4, T.opened + 0.4)),
    ambient: t < T.dark ? DIM : t < T.fire ? mix(DIM, 0.1, span(t, T.dark, T.dark + 0.8)) : mix(DIM, 1, span(t, T.opens, T.opened - 1)),
    flies: Math.round((all ? 12 : 5) * (1 - first)),
    sent: first > 0 && first < 1 ? (all ? 10 : 4) : 0,
    say: null,
    flowers: span(t, T.dawn + 0.6, T.dawn + 7),
    white: Math.max(1 - span(t, T.fire + 0.02, T.fire + 0.5) - (t < T.fire ? 1 : 0), span(t, T.end - 1.3, T.end - 0.2)),
    ...rest,
    hero,
    d33: part.d33,
  };
}

/** D33 mientras acompaña: al costado, flotando. */
const mateAt = (t: number, more: Partial<MateBeat> = {}): MateBeat => ({
  x: walkIn(t) - MATE_GAP, up: 21 + Math.sin(t * 2.3) * 1.4, mood: "open", look: t < T.look ? look(0.7, 0) : look(0.6, -0.8), light: 1, gives: 0, smoke: false, ...more,
});

export const ACTS: Record<Ending, Act> = {
  // Rescatado y con todas: falta un poco, y ese poco lo pone D33.
  gift: {
    shots: [...OPENING, shotAt(T.lack, 3, -11, 14), shotAt(17.4, 3, -14, 15, -12, 16), shotAt(T.last, 2, 0, 28, 0, 58), shotAt(23, 3, -1, 65), shotAt(25.4, 3, -2, 13), shotAt(27.4, 3, -3, 64), shotAt(29.6, 2, -4, 25), ...CLOSING],
    cues: [...COMMON, { at: 14, sound: "low" }, { at: T.last, sound: "flutter" }, ...every(23, 29, "crystal", 0.75), { at: 30.5, sound: "land" }],
    beat: (t) => {
      const lift = ease(span(t, T.last, 22.4));
      const last = span(t, 22.8, 29.2);
      const drop = span(t, 29.7, 30.5) ** 2;
      const held = t > 30.5;
      return beatOf(t, true, {
        feels: [[18.1, "ask"], [25.6, "wow"], [31.2, "sad"], [T.dawn + 4.8, "heart"]],
        ...(t > T.lack ? { charge: t < 22.8 ? 0.76 + stutter(t) : t < T.dark ? mix(0.76, 1, ease(last)) : t < T.fire ? 1 - span(t, T.dark, T.dark + 0.7) : 1 } : {}),
        hero: {
          ...(t > T.lack ? { light: mix(0.6, 0.72, span(t, T.dawn, T.wide)) } : {}),
          stand: walking(t) ? "run" : held ? "sit" : "stand",
          mood: at<Mood>(t, "open", [[T.lack, "half"], [16.4, "open"], [25.4, "wide"], [27, "half"], [30.5, "half"], [T.dawn + 2.6, "closed"], [T.dawn + 3.1, "half"], [T.dawn + 4.6, "open"]]),
          look: at(t, look(0.4, t < T.look ? 0 : -1), [[T.lack, look(0.1, 0.9)], [15.6, look(-1, -0.3)], [T.last, look(-0.2, -1)], [30.5, look(-0.9, 0.8)], [T.dawn + 3.4, look(0.6, -1)], [T.dawn + 5.4, look(-0.9, 0.7)]]),
          reach: t > T.give && t < T.lack ? look(1.4, -4.6 * during(t, T.give, T.lack - 0.2)) : t > 23.4 && t < 30.5 ? look(0.6, -5 * Math.min(1, t - 23.4)) : null,
        },
        d33: mateAt(t, t < T.lack ? {} : {
          x: mix(mix(POST - MATE_GAP, -6, lift), POST - 11, drop),
          up: mix(mix(21, HEART - 4, lift), 6, drop) + (t < 29.5 ? Math.sin(t * 2.3) * 1.4 : 0),
          mood: at<Mood>(t, "open", [[17.4, "happy"], [T.last, "open"], [25, "half"], [27.6, "happy"], [28.8, "closed"]]),
          look: t < 17.4 ? look(0.8, 0.2) : t < T.last ? look(0.9, 0.6) : t < 25.4 ? look(0.7, 0) : look(0.2, 1),
          light: mix(1, 0, span(t, 23, 29.4)),
          gives: during(t, 22.8, 29.3),
        }),
        say: saying(t, [[14.1, 17, WORDS.finale.giftMissing], [17.5, T.last, WORDS.finale.giftGives]]),
      });
    },
  },

  // Rescatado, pero faltan luciérnagas: la mitad cada uno.
  shared: {
    shots: [...OPENING, shotAt(T.lack, 3, -11, 14), shotAt(T.last, 2, -4, 27, -4, 29), shotAt(24, 3, -11, 14, -9, 14), shotAt(27.6, 2, 0, 46), shotAt(29.6, 2, -4, 25), ...CLOSING],
    cues: [...COMMON, { at: 14, sound: "low" }, { at: 14.4, sound: "flutter" }, ...every(20.4, 29, "crystal", 0.75)],
    beat: (t) => {
      const both = ease(span(t, 20.4, 29.2));
      const sit = span(t, 30.2, 30.8);
      return beatOf(t, false, {
        feels: [[17.6, "heart"], [T.dawn + 3.4, "heart"]],
        ...(t > T.lack ? { charge: t < 20.4 ? 0.5 + stutter(t) : t < T.dark ? mix(0.5, 1, both) : t < T.fire ? 1 - span(t, T.dark, T.dark + 0.7) : 1 } : {}),
        hero: {
          light: t < T.give ? 1 : mix(mix(1, 0.75, span(t, T.give, T.lack)), 0.4, both) + (t > T.dawn ? 0.35 * span(t, T.dawn, T.wide) : 0),
          stand: walking(t) ? "run" : sit ? "sit" : "stand",
          mood: at<Mood>(t, "open", [[T.lack, "half"], [15.4, "open"], [17.6, "happy"], [T.last, "open"], [26, "half"], [T.dawn, "open"], [T.dawn + 2.4, "happy"]]),
          look: at(t, look(0.4, t < T.look ? 0 : -1), [[T.lack, look(0.1, 0.9)], [15.2, look(-1, -0.2)], [T.last, look(0, -1)], [30.2, look(-0.8, 0)], [T.dawn, look(0.5, -1)], [T.dawn + 2.4, look(-1, 0)]]),
          reach: t > T.give && t < T.lack ? look(1.4, -4.6 * during(t, T.give, T.lack - 0.2)) : t > T.last && t < 29.8 ? look(1.2, -4.6 * during(t, T.last, 29.8)) : null,
          gives: Math.max(during(t, T.give + 0.4, T.lack - 0.5), during(t, 20.4, 29.4)),
        },
        d33: mateAt(t, t < T.lack ? {} : {
          up: mix(mix(21, 13, ease(span(t, 14.2, 15.4))), 6, sit) + (sit < 1 ? Math.sin(t * 2.3) * 1.2 : 0),
          x: mix(POST - MATE_GAP, POST - 14, sit),
          mood: at<Mood>(t, "open", [[15.4, "happy"], [T.last, "open"], [27, "half"], [T.dawn, "open"], [T.dawn + 2, "happy"]]),
          look: t < T.last ? look(0.9, 0) : t < 30 ? look(0.7, -1) : t < T.dawn + 2 ? look(0.7, -0.8) : look(0.9, 0),
          light: mix(1, 0.4, both) + (t > T.dawn ? 0.35 * span(t, T.dawn, T.wide) : 0),
          gives: during(t, 20.4, 29.4),
        }),
        say: saying(t, [[15.4, 18.4, WORDS.finale.sharedAsks], [T.dawn + 2, T.dawn + 5, WORDS.finale.sharedDone]]),
      });
    },
  },

  // Sin D33, pero con todas: b10s pone lo que falta, que es todo.
  alone: {
    shots: [...OPENING, shotAt(T.lack, 3, -3, 13), shotAt(16.6, 2, -14, 26, -6, 26), shotAt(T.last, 2, 0, 26, 0, 29), shotAt(23.4, 3, -2, 13, -2, 14), shotAt(26.6, 2, 0, 60, 0, 28), shotAt(29.6, 3, -3, 11), ...CLOSING],
    cues: [...COMMON, { at: 14, sound: "low" }, { at: 16.8, sound: "low" }, ...every(20.4, 29, "crystal", 0.75), { at: 30.3, sound: "land" }],
    beat: (t) => {
      const last = span(t, 20.4, 29.4);
      const down = t > 30.2;
      return beatOf(t, true, {
        feels: [[15.3, "ask"], [17.2, "sad"]],
        ...(t > T.lack ? { charge: t < 20.4 ? 0.76 + stutter(t) : t < T.dark ? mix(0.76, 1, ease(last)) : t < T.fire ? 1 - span(t, T.dark, T.dark + 0.7) : 1 } : {}),
        hero: {
          light: t < T.lack ? mix(1, 0.7, span(t, T.give, T.lack)) : mix(0.7, 0, last),
          stand: walking(t) ? "run" : down ? "off" : "stand",
          mood: at<Mood>(t, "open", [[T.lack, "half"], [16.6, "open"], [23.4, "half"], [28.4, "closed"]]),
          // busca a alguien atrás, se mira las manos, y levanta la vista
          look: at(t, look(0.4, t < T.look ? 0 : -1), [[T.lack, look(0.1, 0.9)], [15.2, look(-1, 0)], [16.8, look(-1, -0.6)], [18.2, look(0, 0.9)], [T.last, look(0.1, -1)]]),
          reach: t > T.give && t < T.lack ? look(1.4, -4.6 * during(t, T.give, T.lack - 0.2)) : t > T.last && t < 30 ? look(0.8, -5 * during(t, T.last, 30)) : null,
          gives: Math.max(during(t, T.give + 0.4, T.lack - 0.5), during(t, 20.4, 29.4)),
        },
        d33: null,
        // dieron su luz y vuelven a él: no lo dejan solo
        ...(t > T.dawn ? { flies: Math.round(12 * span(t, T.dawn + 0.8, T.dawn + 4)) } : {}),
      });
    },
  },

  // Sin D33 y sin todas: la máquina falla y se lleva a b10s. D33 llega igual.
  fallen: {
    shots: [...OPENING, shotAt(T.lack, 2, 0, 44, 0, 26), shotAt(15.6, 3, -3, 12), shotAt(18.6, 2, -26, 24, -14, 22), shotAt(21.2, 3, -11, 11, -10, 12), shotAt(24.6, 2, -4, 28, 0, 56), shotAt(26.4, 3, -2, 64), shotAt(29.6, 2, -4, 25), ...CLOSING],
    cues: [...COMMON, { at: 13.7, sound: "zap" }, { at: 14.3, sound: "zap" }, { at: 15.2, sound: "low" }, { at: 17.2, sound: "die" }, { at: 18.8, sound: "flutter" }, { at: 20, sound: "zap" }, { at: 24.7, sound: "flutter" }, ...every(26, 29.3, "crystal", 0.6), { at: 30.5, sound: "land" }],
    beat: (t) => {
      const come = ease(span(t, 18.6, 21));
      const lift = ease(span(t, 24.5, 26));
      const last = span(t, 26, 29.3);
      const drop = span(t, 29.7, 30.5) ** 2;
      return beatOf(t, false, {
        feels: [[T.lack + 0.2, "wow"]],
        ...(t > T.lack ? { charge: t < 26 ? mix(0.5, 0.68, span(t, T.lack, 17)) + stutter(t) * 3 : t < T.dark ? mix(0.68, 1, ease(last)) : t < T.fire ? 1 - span(t, T.dark, T.dark + 0.7) : 1 } : {}),
        failing: t > T.lack && t < 26,
        hero: {
          light: t < T.lack ? mix(1, 0.75, span(t, T.give, T.lack)) : mix(0.75, 0, span(t, T.lack, 17)),
          stand: walking(t) ? "run" : t > 17.1 ? "off" : "stand",
          mood: at<Mood>(t, "open", [[T.lack, "wide"], [15.6, "half"], [16.7, "closed"]]),
          look: at(t, look(0.4, t < T.look ? 0 : -1), [[T.lack, look(0, -1)], [15.6, look(0, 0.6)]]),
          reach: t > T.give && t < 16.8 ? look(1.4, -4.6 * during(t, T.give, 16.8)) : null,
          gives: Math.max(during(t, T.give + 0.4, T.lack - 0.5), during(t, T.lack, 17)),
        },
        d33: t < 18.6 ? null : mateAt(t, {
          x: mix(mix(mix(-190, POST - 15, come), -6, lift), POST - 13, drop),
          up: mix(mix(mix(70, 12, come), HEART - 4, lift), 6, drop) + (t < 29.5 ? Math.sin(t * 8) * 1.1 : 0),
          mood: at<Mood>(t, "wide", [[21.4, "half"], [23, "happy"], [24.5, "open"], [28, "half"], [28.9, "closed"]]),
          look: t < 24.5 ? look(0.8, 0.6) : look(0.4, 0.8),
          light: t < 26 ? 0.75 : mix(0.75, 0, last),
          gives: during(t, 26, 29.4),
          smoke: t < 29.6,
        }),
        say: saying(t, [[21.3, 22.8, WORDS.finale.fallenNear], [23, 25, WORDS.finale.fallenFound]]),
      });
    },
  },
};
