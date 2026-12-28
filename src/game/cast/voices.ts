import type { Thing } from "@/game/levelDoc";

/** Cómo se escribe a cada personaje en script.ts y scriptAdded.ts: qué cosa es, dónde se para y qué dice. */

export const folk = (variant: number, x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "folk", variant, x, y, text, flip: true, ...more });
export const d33 = (x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "d33", x, y, text, ...more });
/** D33 haciendo algo: sentado, dormido o contando. */
export const sit = (x: number, y: number, text = "", more: Partial<Thing> = {}) => d33(x, y, text, { variant: 1, ...more });
export const sleep = (x: number, y: number, text = "") => d33(x, y, text, { variant: 2 });
export const count = (x: number, y: number, text = "") => d33(x, y, text, { variant: 3 });
export const note = (x: number, y: number, text: string): Thing => ({ kind: "note", x, y, text });

/**
 * El juntador (abajo) y la operadora (arriba) hablan solos y nunca se cruzan. Lo que dice uno contesta
 * al otro: él mira para arriba en el 28 y ella lo cuenta en el 41; el 6 y el 44 terminan igual.
 */
export const collector = (x: number, y: number, text: string): Thing => ({ kind: "collector", x, y, text });
export const operator = (x: number, y: number, text: string): Thing => ({ kind: "operator", x, y, text });

export const SWEEPER = 0, POSTMAN = 1, GARDENER = 2, GUARD = 3, LOOKOUT = 4, MUSICIAN = 5, CITY = 6, MOSSY = 7, KEEPER = 8;
