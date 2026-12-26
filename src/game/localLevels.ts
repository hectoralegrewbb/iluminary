import { docProblems, parseDoc, type LevelDoc } from "@/game/levelDoc";

/**
 * Los niveles que se guardaron en el editor con "Guardar", para jugarlos en este mismo navegador sin
 * publicar nada. Para que los vean los demás hay que llevarlos a `customLevels.json`.
 */

/** Estante del editor en el navegador (editor/drafts.ts). */
export const SHELF_KEY = "iluminary-editor-v1";
const OFF_KEY = "iluminary-niveles-originales";

function saved(): LevelDoc[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(SHELF_KEY) ?? "null") as { drafts?: { live?: unknown }[] } | null;
    return (raw?.drafts ?? []).flatMap((d) => {
      if (!d.live) return [];
      try {
        const doc = parseDoc(d.live);
        // uno roto no puede dejar el juego sin arrancar
        return doc.slot === undefined || docProblems(doc).length ? [] : [doc];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

/** El editor trabaja siempre sobre los niveles del juego, no sobre los propios. */
const inEditor = () => typeof location !== "undefined" && location.pathname.includes("editor");
const isOff = () => {
  try {
    return localStorage.getItem(OFF_KEY) !== null;
  } catch {
    return false;
  }
};

const mine = inEditor() ? [] : saved();
export const hasLocal = mine.length > 0;
export const playsLocal = hasLocal && !isOff();
export const LOCAL: LevelDoc[] = playsLocal ? mine : [];

/** Cambia entre los niveles propios y los originales. La lista se arma al arrancar: hay que recargar. */
export function toggleLocal() {
  try {
    if (isOff()) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, "1");
  } catch {
    return;
  }
  location.reload();
}
