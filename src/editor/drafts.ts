import { parseDoc, type LevelDoc } from "@/game/levelDoc";
import { EDITED } from "@/game/levels";

/** Borradores guardados en este navegador, y los archivos que salen del editor. */

const KEY = "iluminary-editor-v1";

type Draft = { doc: LevelDoc; updated: number };
type Shelf = { drafts: Draft[]; last: string | null };

function load(): Shelf {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as { drafts?: { doc: unknown; updated?: unknown }[]; last?: unknown } | null;
    const drafts = (raw?.drafts ?? []).flatMap((d) => {
      try {
        return [{ doc: parseDoc(d.doc), updated: Number(d.updated) || 0 }];
      } catch {
        return [];
      }
    });
    return { drafts, last: typeof raw?.last === "string" ? raw.last : null };
  } catch {
    return { drafts: [], last: null };
  }
}

export function createDrafts() {
  const shelf = load();

  function store(): boolean {
    try {
      localStorage.setItem(KEY, JSON.stringify(shelf));
      return true;
    } catch {
      return false;
    }
  }

  return {
    list: () => [...shelf.drafts].sort((a, b) => b.updated - a.updated),
    last: () => shelf.drafts.find((d) => d.doc.key === shelf.last)?.doc ?? null,
    /** Devuelve false si el navegador no deja guardar. */
    save(doc: LevelDoc): boolean {
      const found = shelf.drafts.find((d) => d.doc.key === doc.key);
      if (found) {
        if (found.doc !== doc) Object.assign(found, { doc, updated: Date.now() });
      } else shelf.drafts.push({ doc, updated: Date.now() });
      shelf.last = doc.key;
      return store();
    },
    remove(key: string) {
      shelf.drafts = shelf.drafts.filter((d) => d.doc.key !== key);
      store();
    },
    /** Los niveles que van al juego: los borradores con lugar asignado y los que ya estaban. */
    gameLevels(): LevelDoc[] {
      const keys = new Set(shelf.drafts.map((d) => d.doc.key));
      const mine = this.list().map((d) => d.doc);
      const all = [...mine, ...EDITED.filter((d) => !keys.has(d.key))].filter((d) => d.slot !== undefined);
      const seen = new Set<number>();
      return all
        .filter((d) => {
          if (!d.slot) return true;
          if (seen.has(d.slot)) return false;
          seen.add(d.slot);
          return true;
        })
        .sort((a, b) => (a.slot || 1000) - (b.slot || 1000));
    },
  };
}

export type Drafts = ReturnType<typeof createDrafts>;

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(data, null, 1)}\n`], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileName = (doc: LevelDoc) =>
  `${doc.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "nivel"}.json`;

/** Solo con `npm run dev`: escribe `src/game/customLevels.json`. */
export async function saveToProject(levels: LevelDoc[]): Promise<boolean> {
  const res = await fetch("/__niveles", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ levels }) });
  return res.ok;
}
