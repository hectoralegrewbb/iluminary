import type { ThemeId } from "@/audio/themes";
import type { Host, Play } from "@/game/memories/kit";
import { createLaunch } from "@/game/memories/launch";
import { createParcels } from "@/game/memories/parcels";
import { createChase } from "@/game/memories/chase";
import { createFactory } from "@/game/memories/factory";
import { createFlood } from "@/game/memories/flood";
import { createRaid } from "@/game/memories/raid";
import { createRemedy } from "@/game/memories/remedy";
import { createRescue } from "@/game/memories/rescue";
import { MEMORY_TEXTS } from "@/game/memories/texts";

/**
 * Las memorias, por su número en `save.discs`. Para sumar una: su archivo con `create`, sus textos en texts.ts y
 * su renglón acá. Un disco sin memoria se encuentra igual, y la laptop avisa que todavía no la puede abrir.
 */

export type Memory = { /** Su lugar en MEMORY_TEXTS. */ key: string; song: ThemeId; create: (host: Host) => Play };

export const MEMORIES: Partial<Record<number, Memory>> = {
  0: { key: "parcels", song: "vecinos", create: createParcels },
  1: { key: "launch", song: "piedraLibre", create: createLaunch },
  2: { key: "remedy", song: "semaforo", create: createRemedy },
  5: { key: "raid", song: "escape", create: createRaid },
  8: { key: "flood", song: "bombeo", create: createFlood },
  3: { key: "chase", song: "gigante", create: createChase },
  4: { key: "factory", song: "capsulas", create: createFactory },
  6: { key: "rescue", song: "compuerta", create: createRescue },
};
export const textOf = (m: Memory) => MEMORY_TEXTS[m.key];
