import { WORDS, put } from "@/game/texts/words";

/** Cómo se reparte el juego: etapas, capítulos, orden de los niveles, músicas y escenas de paso. */

/**
 * Cada capítulo tiene un `id` que no cambia nunca: de él salen su música, su ambiente y sus restos, y es
 * lo que guardan los niveles del editor. El número que ve el jugador es su lugar en el recorrido, así que
 * se puede sumar uno en el medio sin correr a los demás.
 */
export const SEWER = 11;
export const NAMES: Record<number, string> = {
  1: "Despertar", 2: "Avenida", 3: "Subte", [SEWER]: "Las cloacas", 4: "Invernadero", 5: "Ascenso",
  6: "Ciudad aérea", 7: "Las cápsulas",
  8: "Bosque adentro", 9: "Destapar el cielo",
};

/** `chapters` lleva los id, en orden. */
export type StageInfo = { name: string; chapters: number[] };

/** Las etapas 4 y 5 todavía no existen: se agregan acá, con sus capítulos. */
export const STAGES: StageInfo[] = [
  { name: "Los escombros", chapters: [1, 2, 3, SEWER, 4, 5] },
  { name: "La ciudad aérea", chapters: [6, 7] },
  { name: "El bosque", chapters: [8, 9] },
];

/** Capítulo de los niveles nuevos hechos en el editor. */
export const EXTRA_CHAPTER = 10;
/** Como música, el 10 es la del escape. */
export const ESCAPE_SOUND = 10;

const ORDER = STAGES.flatMap((s) => s.chapters);
/** El número que ve el jugador, o 0 si no es de la historia. */
export const chapterNumber = (id: number) => ORDER.indexOf(id) + 1;
export const chapterName = (id: number) => NAMES[id] ?? WORDS.play.newLevels;
export const chapterTitle = (id: number) => (chapterNumber(id) ? put(WORDS.play.chapter, { n: chapterNumber(id) }) : WORDS.play.chapterExtra);

/** Las que suenan en niveles sueltos. */
export const WASTE_SOUND = 12;
export const FLOOD_SOUND = 13;
export const GIANT_SOUND = 14;
const OWN_SOUNDS: Record<number, string> = { [ESCAPE_SOUND]: "Escape", [WASTE_SOUND]: "Descarte", [FLOOD_SOUND]: "Crecida", [GIANT_SOUND]: "Gigante" };

/** Músicas y ambientes que se pueden elegir. El lugar en la lista más uno es el `sound` de un nivel; hasta el 11 coincide con el id del capítulo. */
export const SOUNDS = Array.from({ length: GIANT_SOUND }, (_, i) => OWN_SOUNDS[i + 1] ?? NAMES[i + 1]);

export type CutId = "city" | "forest" | "sky";
/** Escena que se ve al terminar cada capítulo final. */
export const CUT_AFTER: Record<number, CutId> = { 5: "city", 7: "forest", 9: "sky" };

// ---------- Orden de los niveles ----------

const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Los niveles de las cloacas se sumaron después de publicar el juego: sus id arrancan en 101. El 108 llegó último y va antes de los dos finales. */
export const SEWER_FROM = 101;
/** La huida del gigante se sumó al final, pero va justo antes del último. */
const GIANT_LEVEL = 54;
const SEWER_IDS = [101, 102, 103, 104, 105, 108, 106, 107];

/**
 * Los niveles de la historia, en orden. El `id` no cambia: con él se guardan las partidas y se ubican
 * personajes, laptops, memorias y cintas. El número que se ve es el lugar en esta lista.
 */
export const LEVEL_IDS = [...run(1, 21), ...SEWER_IDS, ...run(22, 52), GIANT_LEVEL, 53];
export const indexOfLevel = (id: number) => LEVEL_IDS.indexOf(id);
export const levelNumber = (id: number) => indexOfLevel(id) + 1;
