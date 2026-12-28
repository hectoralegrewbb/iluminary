import { storage } from "@/platform";
import { levelNumber } from "@/game/campaign";
import { parseDoc, type LevelDoc } from "@/game/levelDoc";
import { EDITED } from "@/game/levels";
import { SHELF_KEY as KEY } from "@/game/localLevels";

/** Borradores guardados en este navegador, y los archivos que salen del editor. */

/** `live`: la versión que se guardó con "Guardar", la que se juega. Lo que se edita después no la toca. */
type Draft = { doc: LevelDoc; live?: LevelDoc; updated: number };
type Shelf = { drafts: Draft[]; last: string | null };

function load(): Shelf {
  try {
    const raw = JSON.parse(storage.get(KEY) ?? "null") as { drafts?: { doc: unknown; live?: unknown; updated?: unknown }[]; last?: unknown } | null;
    const drafts = (raw?.drafts ?? []).flatMap((d) => {
      try {
        return [{ doc: parseDoc(d.doc), ...(d.live ? { live: parseDoc(d.live) } : {}), updated: Number(d.updated) || 0 }];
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
      storage.set(KEY, JSON.stringify(shelf));
      return true;
    } catch {
      return false;
    }
  }

  return {
    list: () => [...shelf.drafts].sort((a, b) => b.updated - a.updated),
    has: (key: string) => shelf.drafts.some((d) => d.doc.key === key),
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
    /** Pasa el nivel al juego de este navegador. Si otro ocupaba ese lugar, lo reemplaza. */
    publish(doc: LevelDoc): boolean {
      if (!this.save(doc)) return false;
      if (doc.slot) for (const d of shelf.drafts) if (d.live?.slot === doc.slot) delete d.live;
      shelf.drafts.find((d) => d.doc.key === doc.key)!.live = doc;
      return store();
    },
    /** Deja de jugarse; el borrador queda. */
    withdraw(key: string) {
      delete shelf.drafts.find((d) => d.doc.key === key)?.live;
      store();
    },
    /** `new`: nunca se guardó. `changed`: hay cambios desde la última vez. */
    state(doc: LevelDoc): "new" | "changed" | "saved" {
      const live = shelf.drafts.find((d) => d.doc.key === doc.key)?.live;
      return !live ? "new" : JSON.stringify(live) === JSON.stringify(doc) ? "saved" : "changed";
    },
    /** El borrador más nuevo que ocupa ese lugar del juego. */
    forSlot(slot: number): LevelDoc | null {
      const own = this.list().filter((d) => d.doc.slot === slot);
      return (own.find((d) => d.live) ?? own[0])?.doc ?? null;
    },
    remove(key: string) {
      shelf.drafts = shelf.drafts.filter((d) => d.doc.key !== key);
      store();
    },
    /** Los niveles que van al juego de todos: los guardados y los que ya estaban. */
    gameLevels(): LevelDoc[] {
      const keys = new Set(shelf.drafts.flatMap((d) => (d.live ? [d.live.key] : [])));
      const mine = this.list().flatMap((d) => d.live ?? []);
      const all = [...mine, ...EDITED.filter((d) => !keys.has(d.key))].filter((d) => d.slot !== undefined);
      const seen = new Set<number>();
      return all
        .filter((d) => {
          if (!d.slot) return true;
          if (seen.has(d.slot)) return false;
          seen.add(d.slot);
          return true;
        })
        .sort((a, b) => (levelNumber(a.slot || 0) || 1000) - (levelNumber(b.slot || 0) || 1000));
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
