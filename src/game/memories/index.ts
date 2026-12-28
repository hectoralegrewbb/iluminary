import type { ThemeId } from "@/audio/themes";
import type { Host, Play } from "@/game/memories/kit";
import { createLaunch } from "@/game/memories/launch";
import { createParcels } from "@/game/memories/parcels";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * Las memorias, por su número en `save.discs`. Para sumar una: su archivo con `create`, sus textos en texts.ts y
 * su renglón acá. Un disco sin memoria se encuentra igual, y la laptop avisa que todavía no la puede abrir.
 */

export type Memory = { /** Su lugar en MEMORY_TEXTS. */ key: string; song: ThemeId; create: (host: Host) => Play };

export const MEMORIES: Partial<Record<number, Memory>> = {
  0: { key: "parcels", song: "vecinos", create: createParcels },
  1: { key: "launch", song: "piedraLibre", create: createLaunch },
};
export const textOf = (m: Memory) => MEMORY_TEXTS[m.key];
