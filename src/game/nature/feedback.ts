import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import type { NatureEvent } from "@/game/nature/events";
import { PAL } from "@/game/palette";
import { SOFT } from "@/game/strongLight";
import type { Theme } from "@/game/themes";

/** Partículas, sonido y vibración de lo que se mueve al pasar. */

/** Lo mínimo entre dos sonidos iguales, en segundos. */
const PAUSE: Record<NatureEvent["type"], number> = { rustle: 0.13, petals: 0.1, spores: 0.1, chime: 0.12, leaves: 0.12, beam: 0.05, flutter: 0.07, clink: 0.15, slip: 0.09, zap: 0.08, clang: 0.1, splinter: 0.1, dust: 0.1, snap: 0.05, yield: 0.05, fill: 0.2, glow: 0.2, brush: 0, grab: 0.05, cut: 0.05 };

/** Lo que sueltan las vigas al recibir un golpe. */
const SHED: Record<Theme["id"], string[]> = { ruins: [PAL.rust, PAL.ashDark], subway: [PAL.metal, PAL.rust], sewer: [PAL.limeDark, PAL.metalDark], avenue: [PAL.metal, PAL.ashDark], office: [PAL.wood, PAL.woodDark], roof: [PAL.metal, PAL.rust], city: [PAL.sparkLight, PAL.hullEdge], forest: [PAL.mossGlowDark, PAL.mossGlow, PAL.barkLight] };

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
      case "fill":
        drift(e.x, e.y + 14, [PAL.petal, PAL.petalLight], 14, 54, -8);
        fx.flash(e.x, e.y, 58, 1.2, "spark", SOFT);
        fx.haptic(8);
        audio.bloom();
        break;
      case "glow":
        fx.flash(e.x, e.y, 50, 0.5, "gold", SOFT);
        audio.check();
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
        if (theme.id === "forest") audio.creak(false, e.power);
        else audio.clang(e.power * 0.7);
        break;
      case "flutter":
        audio.flutter();
        break;
      case "clink":
        if (theme.id === "city") fx.burst(e.x, e.y, PAL.sparkLight, 2, 30, 90);
        audio.clink(e.power);
        break;
      case "zap":
        fx.burst(e.x, e.y, PAL.sparkLight, 4 + Math.round(e.power * 10), 50 + e.power * 70, 190);
        fx.burst(e.x, e.y, PAL.bone, 2 + Math.round(e.power * 4), 40 + e.power * 50, 160);
        audio.zap(e.power);
        if (e.power > 0.8) fx.haptic(8);
        break;
      case "clang":
        drift(e.x, e.y, [PAL.rust, PAL.rustLight, PAL.ashDark], 2 + Math.round(e.power * 6), 8, 150);
        if (e.power > 0.8) fx.burst(e.x, e.y, PAL.emberLight, 4, 70, 180);
        audio.clang(e.power);
        break;
      case "splinter":
        drift(e.x, e.y, [PAL.brickLight, PAL.brick, PAL.ash], 2 + Math.round(e.power * 5), 8, 120);
        audio.creak(false, e.power);
        break;
      case "dust":
        fx.puff(e.x, e.y, PAL.ash, 2 + Math.round(e.power * 5), 30, 14);
        audio.rustle(e.power);
        break;
      case "yield":
        drift(e.x, e.y, theme.litter, 9, 20, 30);
        audio.creak(false, 1);
        audio.rustle(1);
        fx.haptic(10);
        break;
      case "brush":
        break;
      case "grab":
        drift(e.x, e.y, theme.litter, 3, 8, 24);
        audio.rustle(0.8);
        fx.haptic(6);
        break;
      case "cut":
        drift(e.x, e.y, [PAL.moss, PAL.mossLight, PAL.leaf], 10, 8, 60);
        audio.snap();
        audio.rustle(1);
        fx.haptic(12);
        break;
      case "snap":
        fx.burst(e.x, e.y, PAL.metalLight, 4, 60, 160);
        fx.shake(0.12);
        audio.snap();
        break;
      case "slip":
        fx.puff(e.x, e.y + 5, PAL.sparkLight, 1, 8, -10);
        audio.slip();
        break;
    }
  };
}
