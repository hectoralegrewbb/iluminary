import type { ThemeId } from "@/game/levelTypes";
import { WORDS, put } from "@/game/texts/words";

/** Cómo se reparte el juego: capítulos, orden de los niveles, zonas (música, ambiente y restos) y escenas de paso. */

// ---------- Zonas ----------

/**
 * La zona de un nivel dice cómo suena y qué restos tiene. No es el capítulo: un capítulo puede pasar por
 * varias. Su número no cambia nunca, porque es lo que guardan los niveles del editor.
 */
export const SEWER = 11;
/** Las que suenan en niveles sueltos. */
export const ESCAPE_SOUND = 10;
export const WASTE_SOUND = 12;
export const FLOOD_SOUND = 13;
export const GIANT_SOUND = 14;
const ZONES: Record<number, string> = {
  1: "Despertar", 2: "Avenida", 3: "Subte", 4: "Invernadero", 5: "Ascenso", 6: "Ciudad aérea", 7: "Las cápsulas", 8: "Bosque adentro", 9: "Destapar el cielo",
  [ESCAPE_SOUND]: "Escape", [SEWER]: "Las cloacas", [WASTE_SOUND]: "Descarte", [FLOOD_SOUND]: "Crecida", [GIANT_SOUND]: "Gigante",
};
/** Músicas y ambientes que se pueden elegir en el editor: el lugar en la lista más uno es el número de zona. */
export const SOUNDS = Array.from({ length: GIANT_SOUND }, (_, i) => ZONES[i + 1]);

// ---------- Capítulos y orden de los niveles ----------

export type CutId = "city" | "forest" | "sky";
export type ChapterInfo = {
  /** Con esto se guardan las correcciones de texto: no cambia aunque el capítulo cambie de lugar. */
  key: string;
  name: string;
  /** Los id de sus niveles, en el orden en que se juegan. */
  levels: number[];
  /** Cómo se ve, salvo que el nivel pida otra cosa. Sin esto, escombros. */
  theme?: ThemeId;
  /** Escena que se ve al terminarlo. */
  cut?: CutId;
};

const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Las cloacas tienen id desde el 101; lo que se suma para Steam, desde el 201 (plansAdded.ts). */
export const SEWER_FROM = 101;
export const ADDED_FROM = 201;
/** El primero de Subterráneo: donde b10s recuerda el estallido. */
export const DASH_ID = 15;
/** La huida del gigante, que va justo antes del último. */
export const GIANT_ID = 54;

/**
 * El juego, en orden. El `id` de un nivel no cambia: con él se guardan las partidas y se ubican personajes,
 * laptops, memorias y cintas. El número que se ve es su lugar en el recorrido, así que para sumar uno
 * alcanza con poner su id donde va.
 */
export const CHAPTERS: ChapterInfo[] = [
  { key: "escombros", name: "Escombros", levels: [...run(1, 12), 201] },
  { key: "subterraneo", name: "Subterráneo", theme: "subway", levels: [15, 206, 17, 16, 208, 18, 207, 20, 209, 19, 210, 21] },
  { key: "cloacas", name: "Cloacas", theme: "sewer", levels: [101, 211, 102, 103, 104, 212, 105, 213, 108, 106, 214, 107] },
  { key: "avenida", name: "Avenida", theme: "avenue", levels: [13, 14, 202, 215, 203, 216, 204, 217, 218, 219, 205, 220] },
  { key: "edificios", name: "Edificios en ruinas", theme: "office", levels: [22, 221, 23, 222, 24, 25, 223, 26, 224, 27, 225, 28] },
  { key: "cima", name: "Cima de los edificios", theme: "roof", levels: [29, 226, 227, 30, 228, 31, 229, 32, 33, 230, 34, 35], cut: "city" },
  { key: "naves", name: "Naves", levels: [231, 36, 232, 37, 233, 38, 234, 39, 235, 236, 40, 237] },
  { key: "cielos", name: "Ciudad en los cielos", levels: [238, 41, 239, 240, 42, 241, 43, 242, 44, 243, 244, 45], cut: "forest" },
  { key: "bosque", name: "Bosque", levels: [46, 47, 245, 246, 48, 49, 247, 50, 51, 52, GIANT_ID, 53], cut: "sky" },
];
/** Los niveles nuevos hechos en el editor van aparte, al final. */
export const EXTRA_CHAPTER = CHAPTERS.length + 1;

export const LEVEL_IDS = CHAPTERS.flatMap((c) => c.levels);
export const indexOfLevel = (id: number) => LEVEL_IDS.indexOf(id);
export const levelNumber = (id: number) => indexOfLevel(id) + 1;

/** El número de capítulo de un nivel de la historia. */
export const chapterOf = (id: number) => CHAPTERS.findIndex((c) => c.levels.includes(id)) + 1;
const infoOf = (chapter: number): ChapterInfo | undefined => CHAPTERS[chapter - 1];
export const chapterName = (chapter: number) => infoOf(chapter)?.name ?? WORDS.play.newLevels;
export const chapterTitle = (chapter: number) => (infoOf(chapter) ? put(WORDS.play.chapter, { n: chapter }) : WORDS.play.chapterExtra);
/** El aspecto que le toca a un nivel por su capítulo. */
export const chapterTheme = (id: number) => infoOf(chapterOf(id))?.theme;
export const cutAfterChapter = (chapter: number): CutId | null => infoOf(chapter)?.cut ?? null;
