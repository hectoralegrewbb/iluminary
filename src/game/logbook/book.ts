import { TAPES } from "@/audio/tapes";
import { DISC_NAMES, LIFE, MOMENTS, ROBOTS, type Entry } from "@/game/logbook/entries";
import { LEVELS } from "@/game/levels";
import type { SaveData } from "@/game/save";
import type { Stage } from "@/game/stage";

/** Qué muestra cada solapa de la bitácora, según lo que hay en la partida. */

export type Cell = { id: string; known: boolean; name: string; text: string; /** Lo que se lee mientras falta. */ missing?: string; face: Entry["icon"] | { disc: true } | { tape: number } };
export type Row = { label: string; value: string; done: boolean };
export const TABS = ["Este lugar", "Vida", "Robots", "Lo que pasó", "Carteles", "Memorias", "Cintas"] as const;
export const TAPES_TAB = TABS.indexOf("Cintas");

const cell = (e: Entry, seen: string[]): Cell => ({ id: e.id, known: seen.includes(e.id), name: e.name, text: e.text, face: e.icon });

const allNotes = () => LEVELS.flatMap((l) => (l.props ?? []).filter((p) => p.kind === "note").map((p) => ({ id: `${l.id}:${p.x},${p.y}`, place: l.name, text: p.text ?? "" })));

export function cellsOf(tab: number, save: SaveData): Cell[] {
  switch (TABS[tab]) {
    case "Vida":
      return LIFE.map((e) => cell(e, save.seen));
    case "Robots":
      return ROBOTS.map((e) => cell(e, save.seen));
    case "Lo que pasó":
      return MOMENTS.map((e) => cell(e, save.seen));
    case "Carteles":
      return allNotes().map((n) => ({ id: n.id, known: save.notes.includes(n.id), name: n.place, text: n.text, face: { kind: "note" } }));
    case "Memorias":
      return DISC_NAMES.map((name, i) => ({ id: `disc${i}`, known: save.discs.includes(i), name, text: "Está entera. La laptop la reconoce, pero todavía no la puede abrir.", missing: "Falta. Las memorias no alumbran, pero se escuchan de cerca.", face: { disc: true } }));
    case "Cintas":
      return TAPES.map((t, i) => ({ id: `tape${i}`, known: save.tapes.includes(i), name: t.name, text: t.text, missing: "Falta. Las cintas no suenan, pero brillan un poco en los rincones.", face: { tape: i } }));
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
    row("Vida despierta", lifeFound, stage.lifeTotal),
    row("Luciérnagas", flies, stage.sparks.length),
    ...(notes.length ? [row("Carteles leídos hoy", read, notes.length)] : []),
    { label: "Memorias", value: left ? "Hay señal" : stage.discs.length ? "Ya la tenés" : "Sin señal", done: !left },
    ...(tape ? [{ label: "Cinta de música", value: tape.taken ? "Ya la tenés" : "Hay una", done: tape.taken }] : []),
  ];
}
