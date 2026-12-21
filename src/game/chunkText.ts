import type { Chunk } from "@/game/compose";

/** Convierte una pieza dibujada en texto (con sangría) en filas parejas. */
export function ch(text: string, moves?: Chunk["moves"]): Chunk {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const indent = Math.min(...lines.map((l) => l.length - l.trimStart().length));
  const rows = lines.map((l) => l.slice(indent).trimEnd());
  const w = Math.max(...rows.map((r) => r.length));
  return { rows: rows.map((r) => r.padEnd(w, ".")), moves };
}
