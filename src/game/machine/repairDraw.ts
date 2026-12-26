import { dot, type Frame } from "@/game/decor/kit";
import type { Switch } from "@/game/devices";
import type { Light } from "@/game/lighting";
import { drawGem, drawPart, type SlotKind } from "@/game/machine/machineArt";
import { tally, type Repair } from "@/game/machine/repair";
import { NEON, PAL } from "@/game/palette";

/** Lo que viaja hacia la máquina, lo que espera en el piso y la cuenta de lo que falta. */

const ORB = { crystal: NEON.spark, key: NEON.life } as const;

/** Va por encima de la oscuridad: es luz. */
export function drawCargo(f: Frame, r: Repair | null) {
  for (const i of r?.items ?? []) {
    if (i.state === "away" || i.state === "in") continue;
    const x = Math.round(i.x - f.camX);
    const y = Math.round(i.y - f.camY + (i.state === "carried" ? Math.sin(f.t * 3 + i.slot) * 1.5 : 0));
    if (i.kind === "part") {
      drawPart(f.g, i.variant, x, y);
      continue;
    }
    const n = ORB[i.kind];
    dot(f.g, x - 2, y - 1, n[1], 5, 3);
    dot(f.g, x - 1, y - 2, n[1], 3, 5);
    dot(f.g, x - 1, y - 1, n[3], 3, 3);
  }
}

/** Un cristal en el piso, sobre su piedra. */
export function drawSleepingCrystal(f: Frame, s: Switch) {
  const x = Math.round(s.x - f.camX);
  const y = Math.round(s.y - f.camY);
  dot(f.g, x - 6, y - 3, PAL.void, 13, 3);
  dot(f.g, x - 5, y - 3, PAL.barkLight, 11, 2);
  dot(f.g, x - 5, y - 1, PAL.bark, 11, 1);
  drawGem(f.g, x, y - 11, s.on, f.t, 1.2);
}

export function drawLoosePart(f: Frame, s: Switch) {
  if (s.on) return;
  const x = Math.round(s.x - f.camX);
  const y = Math.round(s.y - f.camY - 13 + Math.sin(f.t * 2 + s.x) * 1.5);
  drawPart(f.g, s.variant, x, y);
  // un brillo que le da la vuelta
  const a = f.t * 2.2 + s.x;
  dot(f.g, x + Math.cos(a) * 13, y + Math.sin(a) * 13, PAL.emberHot);
  dot(f.g, x + Math.cos(a + 0.25) * 13, y + Math.sin(a + 0.25) * 13, PAL.emberLight);
}

/** La cuenta aparece recién en el taller. */
const SEEN_FROM = 620;
const ICON: Record<SlotKind, string> = { part: PAL.copper, crystal: NEON.spark[2], key: NEON.life[2] };
/** La cuenta, arriba al medio: nueve puntos que se van prendiendo. */
export function drawTally(g: CanvasRenderingContext2D, x: number, y: number, r: Repair | null, hero: { x: number; y: number }, t: number) {
  if (!r || r.since > 3 || Math.hypot(hero.x - r.x, hero.y - r.y) > SEEN_FROM) return;
  const kinds = (["part", "crystal", "key"] as const).map((k) => ({ k, ...tally(r, k) })).filter((k) => k.all);
  const wide = kinds.reduce((n, k) => n + k.all * 7 + 6, -6);
  let at = Math.round(x - wide / 2);
  dot(g, at - 5, y - 4, PAL.void, wide + 9, 11);
  for (const { k, done, all } of kinds) {
    for (let i = 0; i < all; i++) {
      const on = i < done && !(r.whole && Math.floor(t * 8) % 2);
      dot(g, at + i * 7, y, on ? ICON[k] : PAL.stone, 5, 3);
      dot(g, at + i * 7 + 1, y - 1, on ? ICON[k] : PAL.stone, 3, 5);
      if (on) dot(g, at + i * 7 + 1, y, PAL.bone);
      else dot(g, at + i * 7 + 1, y, PAL.night, 3, 3);
    }
    at += all * 7 + 6;
  }
}

/** Lo que viaja alumbra. La luz de la máquina la pone props.ts. */
export const repairLights = (r: Repair | null): Light[] =>
  (r?.items ?? []).flatMap((i) => (i.state === "carried" || i.state === "flying" ? [{ x: i.x, y: i.y, r: 24, a: 0.7, tint: i.kind === "part" ? ("gold" as const) : i.kind === "crystal" ? ("spark" as const) : ("life" as const) }] : []));
