import type { ThemeId } from "@/audio/themes";
import { createBus } from "@/game/memories/bus";
import { createDoorkeeper } from "@/game/memories/doorkeeper";
import { createFree } from "@/game/memories/free";
import type { Host, Play } from "@/game/memories/kit";
import { createPatio } from "@/game/memories/patio";
import { createRoutine } from "@/game/memories/routine";
import { createStars } from "@/game/memories/stars";
import { createSuitcase } from "@/game/memories/suitcase";
import { MEMORY_TEXTS } from "@/game/memories/texts";
import { createTicket } from "@/game/memories/ticket";
import { createUnit } from "@/game/memories/unit";
import { createWater } from "@/game/memories/water";

/**
 * Las diez memorias, por su número en `save.discs`. Para sumar una: su archivo con
 * `create`, sus textos en texts.ts y su renglón acá.
 */

export type MemoryKey = keyof typeof MEMORY_TEXTS;
export type Memory = { key: MemoryKey; song: ThemeId; create: (host: Host) => Play };

export const MEMORIES: Partial<Record<number, Memory>> = {
  0: { key: "doorkeeper", song: "apagon", create: createDoorkeeper },
  1: { key: "patio", song: "silencio", create: createPatio },
  2: { key: "ticket", song: "soloIda", create: createTicket },
  3: { key: "suitcase", song: "valija", create: createSuitcase },
  4: { key: "stars", song: "tapa", create: createStars },
  5: { key: "water", song: "bombeo", create: createWater },
  6: { key: "unit", song: "pisos", create: createUnit },
  7: { key: "routine", song: "rutina", create: createRoutine },
  8: { key: "bus", song: "ramal", create: createBus },
  9: { key: "free", song: "piedraLibre", create: createFree },
};
export const textOf = (m: Memory) => MEMORY_TEXTS[m.key];
