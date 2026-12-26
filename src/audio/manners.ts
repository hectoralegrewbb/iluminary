import { softly } from "@/audio/synth";

/**
 * Quién puede sonar. Lo que ayuda a jugar (saltos, golpes, faroles, luciérnagas) suena siempre. Lo que
 * acompaña (hojas, vigas, bichos) espera su turno: tiene un descanso propio y otro compartido, y va más
 * bajito. Así un piso lleno de plantas no se convierte en ruido.
 */

/** Segundos mínimos entre dos iguales. */
const REST = {
  bloom: 2.5,
  rustle: 1.8,
  creak: 1.2,
  chime: 2.5,
  flutter: 2,
  clink: 1.6,
  clang: 0.8,
  zap: 0.8,
  crystal: 0.5,
  chirp: 7,
  wade: 0.9,
} as const;
export type Extra = keyof typeof REST;

/** Entre dos cualquiera de la lista. */
const SHARED = 0.7;
const VOLUME = 0.55;

export function createManners() {
  const last: Partial<Record<Extra, number>> = {};
  let lastAny = -99;
  /** Fuera del juego (escenas, el despertar) cada sonido está puesto a mano: ahí no se frena nada. */
  let strict = false;

  function ask(name: Extra): boolean {
    if (!strict) return true;
    const now = performance.now() / 1000;
    if (now - lastAny < SHARED || now - (last[name] ?? -99) < REST[name]) return false;
    last[name] = lastAny = now;
    return true;
  }

  return {
    setStrict: (on: boolean) => (strict = on),
    /** Toca si le toca. */
    let(name: Extra, sound: () => void) {
      if (ask(name)) softly(strict ? VOLUME : 1, sound);
    },
  };
}
