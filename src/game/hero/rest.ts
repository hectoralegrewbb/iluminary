import type { Stage } from "@/game/stage";

/**
 * Dónde la luz no se gasta por estar quieto. Un farol prendido es un lugar para descansar: ahí b10s
 * puede sentarse o dormirse. Y con alguien posado encima, se gasta más despacio.
 */
const REST_X = 44;
const REST_Y = 20;
/** Cuánto se gasta con compañía, sobre lo normal. */
export const COMPANY_DRAIN = 0.3;

export const restsAtLamp = (stage: Stage, feet: { x: number; y: number }) => stage.checkpoints.some((c) => c.on && Math.abs(c.x - feet.x) < REST_X && Math.abs(c.y - feet.y) < REST_Y);
