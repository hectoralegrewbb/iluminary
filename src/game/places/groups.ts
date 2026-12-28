import type { GroupId } from "@/game/elements";
import type { ThemeId } from "@/game/levelTypes";

/** En qué lugar se muestra cada grupo de elementos, en las miniaturas del editor y en la bitácora. */
export const PLACE_OF: Partial<Record<GroupId, ThemeId>> = { avenida: "avenue", calle: "avenue", subte: "subway", edificios: "office", techos: "roof", agua: "sewer", aparejos: "subway" };
