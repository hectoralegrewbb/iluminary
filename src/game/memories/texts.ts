/**
 * Todo lo que se lee en las memorias. Se edita también desde ?textos (texts/catalog.ts).
 * `who` es de quién es la memoria; `open`, lo que cuenta antes de empezar. Cada una suma además los suyos.
 * Está vacío: los guiones los escribe Hector, uno por memoria.
 */

export type MemoryText = { title: string; who: string; open: string; how: string; howTouch: string } & Record<string, string>;
export const MEMORY_TEXTS: Record<string, MemoryText> = {};

export const MEMORY_WORDS = { next: "Seguir", leave: "Esc: salir", leaveTouch: "Salir", tag: "Memoria {n}" };
