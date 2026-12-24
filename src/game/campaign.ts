/** Cómo se reparte el juego: etapas, capítulos, músicas y escenas de paso. */

/** El número de capítulo es su lugar en la lista más uno. */
export const CHAPTER_NAMES = ["Despertar", "Avenida", "Subte", "Invernadero", "Ascenso", "Ciudad aérea", "Las cápsulas", "Bosque adentro", "Destapar el cielo"];

export type StageInfo = { name: string; chapters: number[] };

/** Las etapas 4 y 5 todavía no existen: se agregan acá, con sus capítulos. */
export const STAGES: StageInfo[] = [
  { name: "Los escombros", chapters: [1, 2, 3, 4, 5] },
  { name: "La ciudad aérea", chapters: [6, 7] },
  { name: "El bosque", chapters: [8, 9] },
];

/** Capítulo de los niveles nuevos hechos en el editor. */
export const EXTRA_CHAPTER = CHAPTER_NAMES.length + 1;

/** Músicas que se pueden elegir. La 10 es la del escape. */
export const SOUNDS = [...CHAPTER_NAMES, "Escape"];
export const ESCAPE_SOUND = SOUNDS.length;

export type CutId = "city" | "forest" | "sky";
/** Escena que se ve al terminar cada capítulo final. */
export const CUT_AFTER: Record<number, CutId> = { 5: "city", 7: "forest", 9: "sky" };
