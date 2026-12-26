import { isChatting } from "@/game/cast/cast";
import type { Stage } from "@/game/stage";

/**
 * Dónde la luz no se gasta por estar quieto. Un farol prendido es un lugar para descansar: ahí b10s
 * puede sentarse o dormirse. Y con alguien posado encima, se gasta más despacio.
 */
const REST_X = 44;
const REST_Y = 20;
/** Cuánto se gasta con compañía, sobre lo normal. */
export const COMPANY_DRAIN = 0.3;

/** Al lado de alguien tampoco se gasta: los robots del mundo comparten su luz. */
const besideFolk = (stage: Stage, feet: { x: number; y: number }) => isChatting(stage.cast) || stage.cast.spots.some((s) => s.kind === "folk" && Math.abs(s.x - feet.x) < REST_X && Math.abs(s.y - feet.y) < REST_Y);

export const restsAtLamp = (stage: Stage, feet: { x: number; y: number }) => besideFolk(stage, feet) || stage.checkpoints.some((c) => c.on && Math.abs(c.x - feet.x) < REST_X && Math.abs(c.y - feet.y) < REST_Y);
