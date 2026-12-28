import { standings, type Achievement } from "@/game/achievements/list";
import { TAPES } from "@/audio/tapes";
import { discName, LIFE, MOMENTS, ROBOTS, TRACES, type Entry } from "@/game/logbook/entries";
import { LEVELS } from "@/game/levels";
import type { SaveData } from "@/game/save";
import type { Stage } from "@/game/stage";
import { DISC_COUNT, discAt } from "@/game/logbook/places";
import { MEMORIES, textOf } from "@/game/memories";
import { WORDS, put } from "@/game/texts/words";

/** Qué muestra cada solapa de la bitácora, según lo que hay en la partida. */

export type Cell = { id: string; known: boolean; name: string; text: string; /** Lo que se lee mientras falta, y con qué nombre. */ missing?: string; title?: string; /** Avance, si se cuenta. */ part?: string; /** Memoria que se puede abrir desde acá. */ memory?: number; face: Entry["icon"] | { disc: true } | { tape: number } | { won: Achievement } };
export type Row = { label: string; value: string; done: boolean };
/** Cada solapa es una clave de WORDS.log: de ahí sale su nombre. */
export const TABS = ["here", "life", "robots", "moments", "notes", "traces", "discs", "tapes", "achievements"] as const;
export const TAPES_TAB = TABS.indexOf("tapes");
export const DISCS_TAB = TABS.indexOf("discs");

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
    case "traces":
      return TRACES.map((e) => ({ ...cell(e, save.seen), text: save.memories.includes(e.memory) ? e.after : e.text, missing: WORDS.log.traceMissing }));
    case "notes":
      return allNotes().map((n) => ({ id: n.id, known: save.notes.includes(n.id), name: n.place, text: n.text, face: { kind: "note" } }));
    case "discs":
      return Array.from({ length: DISC_COUNT }, (_, i) => {
        const n = discAt(i + 1);
        const m = MEMORIES[n];
        const about = m && textOf(m);
        const text = about ? put(save.memories.includes(n) ? WORDS.log.discSeen : WORDS.log.discReady, { quien: about.who }) : WORDS.log.discText;
        return { id: `disc${n}`, known: save.discs.includes(n), name: about ? `${discName(n)}: ${about.title}` : discName(n), text, missing: WORDS.log.discMissing, memory: m ? n : undefined, face: { disc: true } };
      });
    case "tapes":
      return TAPES.map((t, i) => ({ id: `tape${i}`, known: save.tapes.includes(i), name: t.name, text: t.text, missing: WORDS.log.tapeMissing, face: { tape: i } }));
    case "achievements":
      // los escondidos dicen que están, y nada más
      return standings(save).map((a) => ({ id: a.id, known: a.won, name: a.name, text: a.tip, title: a.hidden ? undefined : a.name, missing: a.hidden ? WORDS.log.achievementHidden : a.tip, part: !a.won && !a.hidden && a.goal > 1 ? `${a.have}/${a.goal}` : undefined, face: { won: a } }));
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
