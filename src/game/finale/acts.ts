import type { Ending } from "@/game/finale/outcome";
import type { Sfx } from "@/game/audio";

/**
 * El guion de cada final: qué hace cada uno en cada segundo. Acá no se dibuja nada; finaleDraw.ts
 * recibe este estado y lo muestra.
 */

export type Pose = "stand" | "run" | "sit" | "off" | "up" | "back";

export type Beat = {
  /** Cuánta energía juntó la máquina, 0 a 1. Con 1 dispara. */
  charge: number;
  /** Falla y se come la luz de quien la toca. */
  failing: boolean;
  powered: boolean;
  /** Cuánto se corrió la tapa del cielo. */
  open: number;
  /** Posiciones en píxeles desde el centro de la máquina; la altura, desde el piso. */
  hero: { x: number; pose: Pose; light: number; gives: number };
  d33: { x: number; up: number; light: number; eye: "open" | "closed" | "happy" | "wide"; gives: number; smoke: boolean } | null;
  /** Luciérnagas que siguen dando vueltas. */
  flies: number;
  say: string | null;
  /** Se va a blanco. */
  white: number;
};

type Cue = { at: number; sound: keyof Sfx };
/** Un plano: desde cuándo, cuánto se acerca y a qué punto mira, medido como las posiciones. */
export type Shot = { from: number; zoom: 1 | 2 | 3; x: number; up: number };
type Act = { length: number; cues: Cue[]; shots: Shot[]; beat: (t: number) => Beat };

/** El plano general no necesita punto: muestra todo. */
const wide = (from: number): Shot => ({ from, zoom: 1, x: 0, up: 0 });
const shot = (from: number, zoom: 2 | 3, x: number, up: number): Shot => ({ from, zoom, x, up });

export const span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const ease = (k: number) => k * k * (3 - 2 * k);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const during = (t: number, a: number, b: number) => (t >= a && t < b ? Math.min(1, (t - a) * 4, (b - t) * 4) : 0);
const saying = (t: number, lines: [number, number, string][]) => lines.find(([a, b]) => t >= a && t < b)?.[2] ?? null;

const START = -112;
const POST = -46;
/** Entra caminando y se planta frente a la máquina. */
const walkIn = (t: number) => mix(START, POST, ease(span(t, 0.8, 2.8)));
const walking = (t: number) => t > 0.8 && t < 2.8;
/** La máquina titubea cuando no le alcanza. */
const stutter = (t: number) => Math.sin(t * 23) * 0.012;

const steps = (from: number, to: number, sound: keyof Sfx, every = 0.32): Cue[] => Array.from({ length: Math.floor((to - from) / every) }, (_, i) => ({ at: from + i * every, sound }));
const fire = (at: number): Cue[] => [{ at, sound: "gate" }, { at: at + 0.1, sound: "blast" }, { at: at + 1.4, sound: "win" }];

export const ACTS: Record<Ending, Act> = {
  // Rescatado y con todas: falta un poco, y ese poco lo pone D33.
  gift: {
    length: 22.5,
    shots: [wide(0), shot(2.9, 2, -28, 34), shot(6.4, 3, -52, 16), shot(9.2, 2, -20, 44), shot(11.6, 3, -6, 58), wide(13.8), shot(15.3, 3, -30, 14), wide(17.9)],
    cues: [...steps(3.2, 6, "portal"), { at: 6.3, sound: "low" }, { at: 7.4, sound: "low" }, { at: 9.6, sound: "flutter" }, ...steps(11, 13.4, "crystal", 0.4), ...fire(13.8), { at: 14.7, sound: "land" }],
    beat: (t) => {
      const lift = ease(span(t, 9.4, 10.8));
      const drop = ease(span(t, 13.8, 14.7)) ** 2;
      const last = span(t, 11, 13.6);
      return {
        charge: t < 6.2 ? 0.86 * ease(span(t, 3.2, 6)) : t < 11 ? 0.86 + stutter(t) : mix(0.86, 1, last),
        failing: false,
        powered: t > 13.8,
        open: ease(span(t, 15.2, 19.8)),
        hero: { x: mix(walkIn(t), -36, ease(span(t, 15.2, 16.6))), pose: walking(t) || (t > 15.2 && t < 16.6) ? "run" : t > 17 ? "sit" : t > 9.6 && t < 14 ? "up" : "stand", light: mix(1, 0.45, span(t, 3.2, 6)), gives: during(t, 3.2, 6.2) },
        d33: { x: mix(mix(walkIn(t) - 17, -4, lift), -22, drop), up: mix(mix(24, 62, lift), 5, drop) + (t < 13.8 ? Math.sin(t * 2.6) * 2 : 0), light: mix(1, 0, span(t, 11, 13.8)), eye: t > 9.4 && t < 11 ? "happy" : t > 13 ? "closed" : "open", gives: during(t, 11, 13.7), smoke: false },
        flies: Math.round(12 * (1 - span(t, 3.2, 6))),
        say: saying(t, [[6.6, 9, "Falta poco. Siempre falta la última."], [9.2, 11.4, "Esa la tengo yo."], [11.8, 13.8, "Gracias por contarme a mí."]]),
        white: span(t, 21, 22.3),
      };
    },
  },

  // Rescatado, pero faltan luciérnagas: la mitad cada uno.
  shared: {
    length: 20.5,
    shots: [wide(0), shot(2.9, 2, -28, 34), shot(6.4, 3, -54, 16), shot(9, 2, -28, 34), wide(12.4), shot(14.3, 3, -54, 14), wide(17.2)],
    cues: [...steps(3.2, 6, "portal"), { at: 6.3, sound: "low" }, { at: 7, sound: "flutter" }, ...steps(9, 12, "crystal", 0.36), ...fire(12.4)],
    beat: (t) => {
      const both = ease(span(t, 9, 12.2));
      const seat = ease(span(t, 13, 14));
      return {
        charge: t < 6.2 ? 0.5 * ease(span(t, 3.2, 6)) : t < 9 ? 0.5 + stutter(t) : mix(0.5, 1, both),
        failing: false,
        powered: t > 12.4,
        open: ease(span(t, 13.6, 18)),
        hero: { x: walkIn(t), pose: walking(t) ? "run" : t > 13 ? "sit" : t > 6.8 && t < 9 ? "back" : "stand", light: mix(mix(1, 0.7, span(t, 3.2, 6)), 0.32, both), gives: Math.max(during(t, 3.2, 6.2), during(t, 9, 12.3)) },
        d33: { x: walkIn(t) - 17, up: mix(mix(24, 11, ease(span(t, 6.8, 7.8))), 5, seat) + (t < 13 ? Math.sin(t * 2.6) * 1.5 : 0), light: mix(1, 0.32, both), eye: t > 7 && t < 9 ? "happy" : t > 14 ? "happy" : "open", gives: during(t, 9, 12.3), smoke: false },
        flies: Math.round(6 * (1 - span(t, 3.2, 6))),
        say: saying(t, [[6.8, 9.2, "¿Mitad y mitad?"], [14.6, 17.4, "Uno. Dos. Listo. Estamos todos."]]),
        white: span(t, 19, 20.3),
      };
    },
  },

  // Sin D33, pero con todas: b10s pone lo que falta, que es todo.
  alone: {
    length: 22.5,
    shots: [wide(0), shot(2.9, 2, -28, 34), shot(6.4, 3, -46, 14), shot(9.2, 2, -28, 30), shot(11.8, 3, -22, 16), wide(13.8), shot(15.6, 3, -22, 16), wide(18.4)],
    cues: [...steps(3.2, 6, "portal"), { at: 6.3, sound: "low" }, { at: 7.6, sound: "low" }, ...steps(10.6, 13.4, "crystal", 0.4), ...fire(13.8)],
    beat: (t) => {
      const last = span(t, 10.6, 13.6);
      return {
        charge: t < 6.2 ? 0.86 * ease(span(t, 3.2, 6)) : t < 10.6 ? 0.86 + stutter(t) : mix(0.86, 1, last),
        failing: false,
        powered: t > 13.8,
        open: ease(span(t, 15.2, 19.8)),
        hero: { x: mix(walkIn(t), -22, ease(span(t, 9.2, 10.4))), pose: walking(t) || (t > 9.2 && t < 10.4) ? "run" : t > 13.8 ? "off" : t > 8 && t < 9.2 ? "back" : t > 6.4 && t < 8 ? "up" : "stand", light: t < 10.6 ? mix(1, 0.6, span(t, 3.2, 6)) : mix(0.6, 0, last), gives: Math.max(during(t, 3.2, 6.2), during(t, 10.6, 13.7)) },
        d33: null,
        // dieron su luz y vuelven a él: no lo dejan solo
        flies: t < 14 ? Math.round(12 * (1 - span(t, 3.2, 6))) : Math.round(12 * span(t, 15, 18)),
        say: null,
        white: span(t, 21, 22.3),
      };
    },
  },

  // Sin D33 y sin todas: la máquina falla y se lleva a b10s. D33 llega igual.
  fallen: {
    length: 28.5,
    shots: [wide(0), shot(2.9, 2, -28, 34), shot(7.4, 3, -46, 14), wide(9.6), shot(12.2, 3, -54, 14), shot(15.8, 2, -20, 44), shot(18.4, 3, -6, 56), wide(20.2), shot(21.4, 3, -54, 14), wide(24)],
    cues: [...steps(3.2, 6, "portal"), { at: 6.4, sound: "zap" }, { at: 6.9, sound: "zap" }, { at: 7.5, sound: "low" }, { at: 8.6, sound: "die" }, { at: 11.4, sound: "flutter" }, { at: 12, sound: "zap" }, { at: 16, sound: "flutter" }, ...steps(17.4, 19.8, "crystal", 0.4), ...fire(20.2), { at: 21.1, sound: "land" }],
    beat: (t) => {
      const come = ease(span(t, 11, 13));
      const lift = ease(span(t, 15.8, 17.2));
      const drop = ease(span(t, 20.2, 21.1)) ** 2;
      const last = span(t, 17.4, 20);
      return {
        charge: t < 6.4 ? 0.62 * ease(span(t, 3.2, 6)) : t < 17.4 ? mix(0.62, 0.7, span(t, 6.4, 8.6)) + stutter(t) * 3 : mix(0.7, 1, last),
        failing: t > 6.4 && t < 17.4,
        powered: t > 20.2,
        open: ease(span(t, 21.6, 26)),
        hero: { x: walkIn(t), pose: walking(t) ? "run" : t > 8.6 ? "off" : "stand", light: t < 6.4 ? mix(1, 0.75, span(t, 3.2, 6)) : mix(0.75, 0, span(t, 6.4, 8.6)), gives: Math.max(during(t, 3.2, 6.2), during(t, 6.4, 8.8)) },
        d33: t < 11 ? null : { x: mix(mix(mix(-230, POST - 15, come), -4, lift), POST - 16, drop), up: mix(mix(mix(70, 14, come), 60, lift), 5, drop) + (t < 20.2 ? Math.sin(t * 9) * 1.5 : 0), light: t < 17.4 ? 0.7 : mix(0.7, 0, span(t, 17.4, 20.2)), eye: t < 13 ? "wide" : t > 19.4 ? "closed" : "open", gives: during(t, 17.4, 20.1), smoke: t < 20 },
        flies: Math.round(6 * (1 - span(t, 3.2, 6))),
        say: saying(t, [[13.2, 15.6, "Uno. Falta uno."], [16, 18.6, "Llegué tarde. Pero llegué."]]),
        white: span(t, 27, 28.3),
      };
    },
  },
};
