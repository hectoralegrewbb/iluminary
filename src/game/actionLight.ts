import type { Tint } from "@/game/palette";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";

/**
 * Cuánta luz suelta cada acción del robot. De esto dependen los cristales y el hollín,
 * por eso el juego y el validador de niveles leen la misma tabla.
 */
export type ActionFlash = { x: number; y: number; r: number; life: number; tint: Tint; a: number };

export function actionFlash(e: PhysEvent, p: Player): ActionFlash | null {
  const fx = p.x + HERO_W / 2;
  const fy = p.y + HERO_H;
  const cy = p.y + HERO_H / 2;
  switch (e.type) {
    case "jump":
      return { x: fx, y: fy - 4, r: 50, life: 0.55, tint: "ember", a: 0.95 };
    case "djump":
      return { x: fx, y: cy, r: 60, life: 0.65, tint: "spark", a: 1 };
    case "walljump":
      return { x: p.facing === 1 ? p.x : p.x + HERO_W, y: cy, r: 46, life: 0.5, tint: "gold", a: 0.9 };
    case "land":
      return { x: fx, y: fy - 2, r: e.impact > 230 ? 40 : 28, life: 0.4, tint: "ember", a: 0.6 };
    case "step":
      return { x: fx, y: fy - 2, r: 24, life: 0.35, tint: "ember", a: 0.5 };
    case "slide":
      return { x: p.wallL ? p.x : p.x + HERO_W, y: cy, r: 20, life: 0.3, tint: "gold", a: 0.55 };
    case "dash":
      return { x: fx, y: cy, r: 110, life: 1, tint: "spark", a: 1 };
    default:
      return null;
  }
}
