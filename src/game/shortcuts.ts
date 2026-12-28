import { endingFor, isEnding, type Ending } from "@/game/finale/outcome";
import { discAt } from "@/game/logbook/places";
import { MEMORIES } from "@/game/memories";

/**
 * Atajos para probar, en la dirección de la página: ?final=gift muestra un final (gift, shared, alone, fallen),
 * ?escena=city una escena de paso y ?memoria=1 una memoria por su número, sin haberla encontrado.
 */
export type Shortcut = { kind: "finale"; ending: Ending } | { kind: "cut"; id: "city" | "forest" } | { kind: "memory"; n: number };

export function shortcutIn(query: URLSearchParams, freed: boolean, allFlies: () => boolean): Shortcut | null {
  const final = query.get("final");
  if (final !== null) return { kind: "finale", ending: isEnding(final) ? final : endingFor(freed, allFlies()) };
  const passage = query.get("escena");
  if (passage === "city" || passage === "forest") return { kind: "cut", id: passage };
  const n = discAt(Number(query.get("memoria")));
  return MEMORIES[n] ? { kind: "memory", n } : null;
}
