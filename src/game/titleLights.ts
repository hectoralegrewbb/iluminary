import type { Fx } from "@/game/fx";
import type { Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import type { View } from "@/game/render";

/** La luz que pasea por la pantalla de inicio, como si b10s anduviera por ahí. */
export function titleLights(view: View, t: number, fx: Fx): Light[] {
  const x = view.camX + view.w / 2 + Math.sin(t * 0.7) * view.w * 0.35;
  const y = view.camY + view.h * 0.62 + Math.sin(t * 1.9) * 14;
  if (Math.random() < 0.08) fx.puff(x, y, PAL.emberLight, 1, 8, 10);
  return [
    { x, y, r: 60, a: 0.95, tint: "ember" },
    { x: view.camX + view.w / 2, y: view.camY + 34, r: 90, a: 0.55, tint: "ember" },
  ];
}
