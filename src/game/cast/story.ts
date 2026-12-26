import type { Need } from "@/game/elements";

/** Lo que el mundo sabe del jugador. De acá salen las frases que cambian según lo que hizo. */
export type Story = {
  /** Luciérnagas encontradas en todo el juego, y cuántas hay. */
  flies: number;
  allFlies: number;
  /** Carteles leídos. */
  notes: number;
  /** D33 está libre. */
  freed: boolean;
  /** Prueba desde el editor: todo lo que depende de D33 se puede ver. */
  rehearsal: boolean;
};

type Spoken = { text?: string; need?: Need; count?: number; other?: string };

const MET: Record<Need, (s: Story, count: number) => boolean> = {
  none: () => true,
  flies: (s, n) => s.flies >= n,
  notes: (s, n) => s.notes >= n,
  all: (s) => s.flies >= s.allFlies,
  freed: (s) => s.freed || s.rehearsal,
};

/** Cambia {luces}, {faltan} y {carteles} por sus números. */
export function fillIn(text: string, s: Story): string {
  const fill: Record<string, number> = { luces: s.flies, faltan: s.allFlies - s.flies, carteles: s.notes };
  return text.replace(/\{(\w+)\}/g, (all, key: string) => (key in fill ? String(fill[key]) : all));
}

/** Las frases que tocan, ya cortadas. Vacío si en este momento no tiene nada para decir. */
export function linesOf(p: Spoken, s: Story): string[] {
  const raw = MET[p.need ?? "none"](s, p.count ?? 0) ? p.text : p.other;
  return fillIn(raw ?? "", s).split("|").map((l) => l.trim()).filter(Boolean);
}
