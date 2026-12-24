import type { LevelDoc, Thing } from "@/game/levelDoc";
import type { TRect } from "@/game/levelTypes";

/** El nivel abierto, lo seleccionado y la historia para deshacer. */

const MAX_UNDO = 200;

/** Lo que devuelve un cambio que al final no se puede hacer: no queda en la historia. */
export const CANCEL = Symbol("cancelar");

export type Selection = { type: "none" } | { type: "thing"; index: number } | { type: "area"; rect: TRect };

export type Store = ReturnType<typeof createStore>;

const clone = (d: LevelDoc): LevelDoc => ({ ...d, map: [...d.map], things: d.things.map((t) => ({ ...t })) });

export function createStore(initial: LevelDoc) {
  let doc = initial;
  let selection: Selection = { type: "none" };
  let undo: LevelDoc[] = [];
  let redo: LevelDoc[] = [];
  let stroke: string | null = null;
  const listeners = new Set<(what: "doc" | "selection" | "open") => void>();
  const tell = (what: "doc" | "selection" | "open") => listeners.forEach((fn) => fn(what));

  function setSelection(next: Selection) {
    selection = next;
    tell("selection");
  }

  function travel(from: LevelDoc[], to: LevelDoc[]) {
    const next = from.pop();
    if (!next) return;
    to.push(doc);
    doc = next;
    stroke = null;
    selection = { type: "none" };
    tell("doc");
    tell("selection");
  }

  return {
    doc: () => doc,
    selection: () => selection,
    selectedThing: (): Thing | null => (selection.type === "thing" ? (doc.things[selection.index] ?? null) : null),
    select: setSelection,
    clearSelection: () => setSelection({ type: "none" }),
    /**
     * Cambia el nivel. Los cambios seguidos con el mismo `group` (un trazo, un texto que se escribe)
     * se deshacen juntos.
     */
    change(edit: (draft: LevelDoc) => unknown, group: string | null = null) {
      const next = clone(doc);
      if (edit(next) === CANCEL) return;
      if (group === null || group !== stroke) {
        undo.push(doc);
        if (undo.length > MAX_UNDO) undo.shift();
      }
      stroke = group;
      redo = [];
      doc = next;
      tell("doc");
    },
    endGroup: () => (stroke = null),
    undo: () => travel(undo, redo),
    redo: () => travel(redo, undo),
    canUndo: () => undo.length > 0,
    canRedo: () => redo.length > 0,
    open(next: LevelDoc) {
      doc = next;
      undo = [];
      redo = [];
      stroke = null;
      selection = { type: "none" };
      tell("open");
    },
    onChange(fn: (what: "doc" | "selection" | "open") => void) {
      listeners.add(fn);
    },
  };
}
