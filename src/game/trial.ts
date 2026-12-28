import { storage } from "@/platform";
import { docToDef, parseDoc, type LevelDoc } from "@/game/levelDoc";
import type { Feet, LevelDef } from "@/game/levelTypes";

/** Prueba de un nivel desde el editor: el nivel viaja por el navegador y se juega en `?prueba`. */

const KEY = "iluminary-prueba";

export type Trial = { def: LevelDef; dash: boolean; start?: Feet };

/** Mensajes del juego al editor cuando corre adentro de su ventana. */
export type TrialMessage = { from: "iluminary"; type: "exit" };

export function storeTrial(doc: LevelDoc, start?: Feet) {
  storage.set(KEY, JSON.stringify({ doc, start }));
}

export function readTrial(): Trial | null {
  if (!new URLSearchParams(location.search).has("prueba")) return null;
  try {
    const raw = JSON.parse(storage.get(KEY) ?? "null") as { doc: unknown; start?: Partial<Feet> } | null;
    if (!raw) return null;
    const doc = parseDoc(raw.doc);
    const at = raw.start;
    const start = typeof at?.x === "number" && typeof at?.y === "number" ? { x: at.x, y: at.y } : undefined;
    return { def: docToDef(doc), dash: doc.dash, start };
  } catch {
    return null;
  }
}

/** Vuelve al editor: cierra la ventana de prueba o, si se abrió suelta, va a la página. */
export function exitTrial() {
  if (window.parent !== window) {
    const msg: TrialMessage = { from: "iluminary", type: "exit" };
    window.parent.postMessage(msg, location.origin);
  } else location.href = "./editor.html";
}
