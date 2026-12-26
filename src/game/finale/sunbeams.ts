import type { G } from "@/game/cutKit";
import { dot, rand } from "@/game/decor/kit";
import { PAL } from "@/game/palette";
import { shaft } from "@/game/themes/backdrops/kit";

/** El sol que entra desde arriba, con su polvo. */
export function sunbeams(g: G, x: number, h: number, sun: number, t: number) {
  for (let i = 0; i < 4; i++) shaft(g, x - 50 + i * 34, -4, h, 8, 46, 26, i % 2 ? PAL.sun : PAL.skyWarm, sun * (0.1 + 0.05 * Math.sin(t + i * 2)));
  for (let i = 0; i < 30; i++) {
    const a = (t * (0.05 + rand(i) * 0.06) + rand(i + 4)) % 1;
    if (sun > rand(i + 7)) dot(g, x - 90 + rand(i + 8) * 190 + Math.sin(t + i) * 6, a * h, i % 3 ? PAL.sun : PAL.gold);
  }
}
