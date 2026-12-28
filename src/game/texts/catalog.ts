import { TAPES } from "@/audio/tapes";
import { CHAPTERS, GIANT_ID, LEVEL_IDS, levelNumber } from "@/game/campaign";
import { FOLK_NAMES } from "@/game/cast/folkArt";
import type { Voice } from "@/game/cast/talk";
import { WRITTEN } from "@/game/decor/placeRemains";
import { specOf, type ThingKind, type ThingProps } from "@/game/elements";
import { ENDINGS } from "@/game/finale/outcome";
import { ACHIEVEMENTS } from "@/game/achievements/list";
import { SKINS } from "@/game/hero/skins";
import { LAST_LEVEL, LEVELS } from "@/game/levels";
import { LIFE, MOMENTS, ROBOTS, TRACES, type Entry } from "@/game/logbook/entries";
import { MEMORY_TEXTS, MEMORY_WORDS } from "@/game/memories/texts";
import { ENDING_LINES, INTRO_LINES, WORDS } from "@/game/texts/words";

/**
 * Todos los textos del juego en una sola lista. Cada uno tiene un `id` que no cambia y sabe en qué objeto
 * vive: editarlo es escribir ahí, y como el juego lee siempre de ese objeto, se ve en el momento.
 */

export const GROUPS = { levels: "Niveles", cast: "Personajes", notes: "Carteles", story: "Historia", memories: "Memorias", log: "Bitácora", tapes: "Cintas", wardrobe: "Vestuario", achievements: "Logros", menu: "Menús y avisos" } as const;
export type GroupKey = keyof typeof GROUPS;

/** Cómo se muestra en el juego. Decide la vista previa y cuánto entra. */
export type Look = { as: "line" } | { as: "title" } | { as: "hint" } | { as: "talk"; voice: Voice } | { as: "page"; rows: number };

export type TextItem = {
  id: string;
  group: GroupKey;
  /** Dónde se lee, en palabras. */
  where: string;
  look: Look;
  /** Lugar del nivel en la lista, si es de un nivel. */
  level?: number;
  /** El texto que trae el código. */
  original: string;
  get: () => string;
  set: (v: string) => void;
};

const LINE: Look = { as: "line" };
const HINT: Look = { as: "hint" };
const PAGE: Look = { as: "page", rows: 5 };

type Place = Pick<TextItem, "id" | "group" | "where"> & { look?: Look; level?: number };

function item<K extends string>(holder: { [k in K]?: unknown }, key: K, place: Place): TextItem {
  const box = holder as Record<string, unknown>;
  const read = () => (typeof box[key] === "string" ? (box[key] as string) : "");
  const bare = box[key] === undefined;
  return { look: LINE, ...place, original: read(), get: read, set: (v) => void (box[key] = bare && !v ? undefined : v) };
}

const list = (lines: string[], place: (i: number) => Place) => lines.map((_, i) => item(lines as unknown as Record<string, string>, String(i), place(i)));

// ---------- niveles ----------

const NEEDS: Record<string, (n: number) => string> = {
  none: () => "", flies: (n) => `, con ${n} luciérnagas o más`, notes: (n) => `, con ${n} carteles leídos o más`, all: () => ", con todas las luciérnagas", freed: () => ", si D33 está libre",
};
const VOICES: Partial<Record<ThingKind, Voice>> = { d33: "d33", note: "note", folk: "folk", collector: "folk", operator: "folk" };
type Speaker = { kind: ThingKind } & ThingProps;

function speakerName(t: Speaker): string {
  return t.kind === "folk" ? FOLK_NAMES[t.variant ?? 0] : specOf(t.kind).label;
}

function levelTexts(): TextItem[] {
  return LEVELS.flatMap((def, level) => {
    const id = `nivel.${level <= LAST_LEVEL ? LEVEL_IDS[level] : `nuevo${level - LAST_LEVEL}`}`;
    const at = `${level + 1} ${def.name}`;
    const of = (key: string, where: string, look: Look, group: GroupKey = "levels"): Place => ({ id: `${id}.${key}`, group, where: `${at}: ${where}`, look, level });
    const seen = new Map<string, number>();
    const said = [...(def.props ?? []), ...(def.autos ?? [])].flatMap((raw) => {
      const t = raw as Speaker;
      const voice = VOICES[t.kind];
      if (!voice && !t.text) return [];
      const n = seen.get(t.kind) ?? 0;
      seen.set(t.kind, n + 1);
      const group: GroupKey = voice && voice !== "note" ? "cast" : "notes";
      const look: Look = voice ? { as: "talk", voice: t.kind === "folk" && t.variant === 6 ? "city" : voice } : LINE;
      const who = speakerName(t);
      const need = NEEDS[t.need ?? "none"](t.count ?? 0);
      return [
        item(t, "text", of(`${t.kind}${n}`, who + need, look, group)),
        ...(t.need && t.need !== "none" ? [item(t, "other", of(`${t.kind}${n}.si-no`, `${who}, si no`, look, group))] : []),
      ];
    });
    return [
      item(def, "name", of("nombre", "nombre", { as: "title" })),
      item(def, "hint", of("inicio", "al empezar", HINT)),
      item(def, "fresh", of("aprende", "qué se aprende", LINE)),
      ...list((def.lamps ??= []), (i) => of(`farol${i + 1}`, `farol ${i + 1}`, HINT)),
      ...said,
    ];
  });
}

// ---------- el resto ----------

const entries = (rows: Entry[], title: string) => rows.flatMap((e) => [
  item(e, "name", { id: `ficha.${e.id}.nombre`, group: "log", where: `${title}: nombre` }),
  item(e, "text", { id: `ficha.${e.id}.texto`, group: "log", where: `${title}: ${e.name}`, look: PAGE }),
]);

const MEMORY_LOOK: Record<string, Look> = { title: { as: "title" }, open: { as: "page", rows: 6 }, names: { as: "page", rows: 12 } };
const memoryTexts = () => Object.entries(MEMORY_TEXTS).flatMap(([id, m]) => Object.keys(m).map((key) => item(m as Record<string, string>, key, { id: `memoria.${id}.${key}`, group: "memories", where: `${m.title}: ${key}`, look: MEMORY_LOOK[key] ?? (key.startsWith("end") ? PAGE : LINE) })));

type Section = keyof typeof WORDS;
const SECTIONS: Record<Section, { group: GroupKey; where: string }> = {
  menu: { group: "menu", where: "Menú" }, play: { group: "menu", where: "Mientras se juega" }, death: { group: "menu", where: "Al apagarse" }, log: { group: "log", where: "Laptop" },
  wardrobe: { group: "wardrobe", where: "Vestuario" }, story: { group: "story", where: "Inicio y créditos" }, guardian: { group: "cast", where: `${levelNumber(GIANT_ID)}: el guardián` }, cage: { group: "cast", where: "D33 en la jaula" }, finale: { group: "story", where: "D33 en el final" },
};
/** Los que no son un renglón suelto. */
const LOOKS: Record<string, Look> = {
  "play.slick": HINT, "play.laptop": HINT, "play.tapeFound": HINT, "play.part": HINT, "play.whole": HINT, "log.discText": PAGE, "log.discMissing": PAGE, "log.discReady": PAGE, "log.discSeen": PAGE, "log.tapeMissing": PAGE, "log.unseen": PAGE,
  "cage.far": { as: "talk", voice: "d33" }, "cage.near": { as: "talk", voice: "d33" }, "cage.free": { as: "talk", voice: "d33" },
};
const words = () => (Object.keys(WORDS) as Section[]).flatMap((s) => Object.keys(WORDS[s]).map((key) => item(WORDS[s] as Record<string, string>, key, { id: `${s}.${key}`, ...SECTIONS[s], look: LOOKS[`${s}.${key}`] ?? LINE })));

function build(): TextItem[] {
  return [
    ...CHAPTERS.map((c, i) => item(c, "name", { id: `capitulo.${c.key}`, group: "levels", where: `Capítulo ${i + 1}` })),
    ...levelTexts(),
    ...list(INTRO_LINES, (i) => ({ id: `intro.${i + 1}`, group: "story", where: `Introducción ${i + 1}`, look: PAGE })),
    ...list(ENDING_LINES, (i) => ({ id: `cierre.${i + 1}`, group: "story", where: `Créditos ${i + 1}`, look: PAGE })),
    ...Object.entries(ENDINGS).flatMap(([id, e]) => [item(e, "name", { id: `final.${id}.nombre`, group: "story", where: "Un final: nombre" }), item(e, "line", { id: `final.${id}.frase`, group: "story", where: `Un final: ${e.name}`, look: PAGE })]),
    ...entries(LIFE, "Vida"), ...entries(ROBOTS, "Robots"), ...entries(MOMENTS, "Lo que pasó"), ...entries(TRACES, "Rastros"), ...TRACES.map((e) => item(e, "after", { id: `ficha.${e.id}.despues`, group: "log", where: `Rastros: ${e.name}, con la memoria vista`, look: PAGE })),
    ...memoryTexts(), ...Object.keys(MEMORY_WORDS).map((key) => item(MEMORY_WORDS as Record<string, string>, key, { id: `memoria.${key}`, group: "memories", where: "Al mirar una memoria" })),
    ...TAPES.flatMap((t, i) => [
      item(t, "name", { id: `cinta.${i}.nombre`, group: "tapes", where: `Cinta ${i + 1}: nombre` }),
      item(t, "text", { id: `cinta.${i}.texto`, group: "tapes", where: `Cinta ${i + 1}: ${t.name}`, look: { as: "page", rows: 2 } }),
      ...t.sides.map((s, k) => item(s, "name", { id: `cinta.${i}.lado${k + 1}`, group: "tapes", where: `Cinta ${i + 1}: ${t.name}, lado ${k ? "B" : "A"}` })),
    ]),
    ...ACHIEVEMENTS.flatMap((a) => [item(a, "name", { id: `logro.${a.id}.nombre`, group: "achievements", where: "Logro: nombre" }), item(a, "tip", { id: `logro.${a.id}.frase`, group: "achievements", where: `Logro: ${a.name}`, look: { as: "page", rows: 2 } })]),
    ...SKINS.flatMap((s) => [item(s, "name", { id: `ropa.${s.id}.nombre`, group: "wardrobe", where: "Apariencia: nombre" }), item(s, "tip", { id: `ropa.${s.id}.frase`, group: "wardrobe", where: `Apariencia: ${s.name}`, look: { as: "page", rows: 2 } })]),
    ...WRITTEN.map((r, i) => item(r, "text", { id: `calle.${i + 1}`, group: "notes", where: r.kind === "billboard" ? "Cartelera de la calle" : "Neón roto" })),
    ...words(),
  ];
}

let all: TextItem[] | null = null;
export const allTexts = (): TextItem[] => (all ??= build());
