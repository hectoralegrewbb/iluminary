import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import type { NatureEvent } from "@/game/nature/events";
import { PAL } from "@/game/palette";
import type { Theme } from "@/game/themes";

/** Partículas, sonido y vibración de lo que se mueve al pasar. */

/** Lo mínimo entre dos sonidos iguales, en segundos. */
const PAUSE: Record<NatureEvent["type"], number> = { rustle: 0.13, petals: 0.1, spores: 0.1, chime: 0.12, leaves: 0.12, beam: 0.05, flutter: 0.07, clink: 0.15, slip: 0.09 };

/** Lo que sueltan las vigas al recibir un golpe. */
const SHED: Record<Theme["id"], string[]> = { ruins: [PAL.rust, PAL.ashDark], city: [PAL.sparkLight, PAL.hullEdge], forest: [PAL.mossGlowDark, PAL.mossGlow, PAL.barkLight] };

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function createNatureFeedback(fx: Fx, audio: Sfx) {
  const last: Partial<Record<NatureEvent["type"], number>> = {};

  /** Pedacitos livianos que caen hamacándose. */
  const drift = (x: number, y: number, colors: string[], n: number, spread: number, grav: number) => {
    for (let i = 0; i < n; i++) {
      const life = 0.8 + Math.random() * 0.9;
      fx.particles.push({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 46, vy: -Math.random() * 26, life, max: life, color: pick(colors), grav, size: 1 });
    }
  };

  return (e: NatureEvent, theme: Theme, t: number) => {
    if (t >= (last[e.type] ?? -1) && t < (last[e.type] ?? -1) + PAUSE[e.type]) return;
    last[e.type] = t;
    switch (e.type) {
      case "rustle":
        audio.rustle(e.power);
        if (e.power > 0.8) drift(e.x, e.y - 8, theme.grass?.tones ?? SHED[theme.id], 1, 10, 40);
        break;
      case "petals":
        drift(e.x, e.y, [PAL.gold, PAL.sparkLight, PAL.bone], 2 + Math.round(e.power * 4), 6, 22);
        audio.rustle(0.4);
        break;
      case "spores":
        drift(e.x, e.y, [PAL.sparkLight, PAL.spark], 3 + Math.round(e.power * 5), 8, -14);
        audio.chime(0.4);
        break;
      case "chime":
        drift(e.x, e.y, [PAL.mossGlow, PAL.bone], 2, 6, 10);
        audio.chime(e.power);
        fx.haptic(4);
        break;
      case "leaves":
        drift(e.x, e.y, theme.litter, 2 + Math.round(e.power * 5), 16, 24);
        audio.rustle(0.6 + e.power * 0.4);
        break;
      case "beam":
        drift(e.x, e.y + 5, SHED[theme.id], 2 + Math.round(e.power * 5), 22, theme.id === "forest" ? 26 : 110);
        audio.creak(theme.id !== "forest", e.power);
        break;
      case "flutter":
        audio.flutter();
        break;
      case "clink":
        if (theme.id === "city") fx.burst(e.x, e.y, PAL.sparkLight, 2, 30, 90);
        audio.clink(e.power);
        break;
      case "slip":
        fx.puff(e.x, e.y + 5, PAL.sparkLight, 1, 8, -10);
        audio.slip();
        break;
    }
  };
}
