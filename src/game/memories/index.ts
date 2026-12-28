import type { ThemeId } from "@/audio/themes";
import { createDoorkeeper } from "@/game/memories/doorkeeper";
import type { Host, Play } from "@/game/memories/kit";
import { createSuitcase } from "@/game/memories/suitcase";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { createTicket } from "@/game/memories/ticket";

/**
 * Las memorias que ya se pueden abrir, por su número en `save.discs`. Para sumar una: su archivo con
 * `create`, sus textos en texts.ts y su renglón acá. Las que no están se guardan y esperan.
 */

export type MemoryKey = keyof typeof MEMORY_TEXTS;
export type Memory = { key: MemoryKey; song: ThemeId; create: (host: Host) => Play };

export const MEMORIES: Partial<Record<number, Memory>> = {
  0: { key: "doorkeeper", song: "apagon", create: createDoorkeeper },
  2: { key: "ticket", song: "soloIda", create: createTicket },
  3: { key: "suitcase", song: "valija", create: createSuitcase },
};
export const textOf = (m: Memory) => MEMORY_TEXTS[m.key];
