import { TAPES } from "@/audio/tapes";
import { discName, LIFE, MOMENTS, ROBOTS, type Entry } from "@/game/logbook/entries";
import { LEVELS } from "@/game/levels";
import type { SaveData } from "@/game/save";
import type { Stage } from "@/game/stage";
import { DISC_COUNT } from "@/game/logbook/places";
import { WORDS } from "@/game/texts/words";

/** Qué muestra cada solapa de la bitácora, según lo que hay en la partida. */

export type Cell = { id: string; known: boolean; name: string; text: string; /** Lo que se lee mientras falta. */ missing?: string; face: Entry["icon"] | { disc: true } | { tape: number } };
export type Row = { label: string; value: string; done: boolean };
/** Cada solapa es una clave de WORDS.log: de ahí sale su nombre. */
export const TABS = ["here", "life", "robots", "moments", "notes", "discs", "tapes"] as const;
export const TAPES_TAB = TABS.indexOf("tapes");

const cell = (e: Entry, seen: string[]): Cell => ({ id: e.id, known: seen.includes(e.id), name: e.name, text: e.text, face: e.icon });

const allNotes = () => LEVELS.flatMap((l) => (l.props ?? []).filter((p) => p.kind === "note").map((p) => ({ id: `${l.id}:${p.x},${p.y}`, place: l.name, text: p.text ?? "" })));

export function cellsOf(tab: number, save: SaveData): Cell[] {
  switch (TABS[tab]) {
    case "life":
      return LIFE.map((e) => cell(e, save.seen));
    case "robots":
      return ROBOTS.map((e) => cell(e, save.seen));
    case "moments":
      return MOMENTS.map((e) => cell(e, save.seen));
    case "notes":
      return allNotes().map((n) => ({ id: n.id, known: save.notes.includes(n.id), name: n.place, text: n.text, face: { kind: "note" } }));
    case "discs":
      return Array.from({ length: DISC_COUNT }, (_, i) => ({ id: `disc${i}`, known: save.discs.includes(i), name: discName(i), text: WORDS.log.discText, missing: WORDS.log.discMissing, face: { disc: true } }));
    case "tapes":
      return TAPES.map((t, i) => ({ id: `tape${i}`, known: save.tapes.includes(i), name: t.name, text: t.text, missing: WORDS.log.tapeMissing, face: { tape: i } }));
    default:
      return [];
  }
}

/** Lo que falta en este nivel: la razón para prender la laptop. */
export function rowsHere(stage: Stage, lifeFound: number): Row[] {
  const flies = stage.sparks.filter((s) => s.taken || s.had).length;
  const notes = stage.cast.spots.filter((s) => s.kind === "note");
  const read = notes.filter((s) => s.done).length;
  const row = (label: string, have: number, all: number): Row => ({ label, value: `${have}/${all}`, done: have >= all });
  const left = stage.discs.find((d) => !d.taken);
  const [tape] = stage.tapes;
  return [
    row(WORDS.log.awake, lifeFound, stage.lifeTotal),
    row(WORDS.log.flies, flies, stage.sparks.length),
    ...(notes.length ? [row(WORDS.log.notesToday, read, notes.length)] : []),
    { label: WORDS.log.discs, value: left ? WORDS.log.signal : stage.discs.length ? WORDS.log.have : WORDS.log.noSignal, done: !left },
    ...(tape ? [{ label: WORDS.log.tapeHere, value: tape.taken ? WORDS.log.have : WORDS.log.oneHere, done: tape.taken }] : []),
  ];
}
