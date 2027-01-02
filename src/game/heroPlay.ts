import type { Sfx } from "@/game/audio";
import type { Fx } from "@/game/fx";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";
import type { HeroLook } from "@/game/hero/heroDraw";
import type { Aura, Origin } from "@/game/hero/auras";
import type { Light } from "@/game/lighting";

/** Desde dónde suelta lo suyo la apariencia puesta. */
function originOf(p: Player): Origin {
  const feet = p.y + HERO_H;
  return { x: p.x + HERO_W / 2, chest: p.y + 7, feet, top: feet - 14, facing: p.facing, grounded: p.grounded };
}

/** Lo que deja al moverse, según la apariencia. Con poca luz son siempre chispas rosadas: es un aviso. */
export function heroTrail(p: Player, brasa: number, aura: Aura, fx: Fx) {
  const moving = Math.abs(p.vx) > 30 || !p.grounded;
  if (brasa < 0.3) {
    if (moving) fx.particles.push({ x: p.x + HERO_W / 2 - p.facing * 3, y: p.y + 7, vx: -p.facing * 10, vy: -12, life: 0.35, max: 0.4, color: PAL.rose, grav: -10, size: 1 });
    return;
  }
  if (Math.random() > (moving ? aura.rate : aura.idle ? aura.rate * 0.15 : 0)) return;
  const bit = aura.bit(originOf(p));
  if (bit) fx.particles.push(bit);
}

/** La luz de b10s con el ritmo de su apariencia, más sus luces chicas. Con poca luz (rosada) queda pelada: es el aviso. */
export function heroLights(base: Light, aura: Aura, p: Player, t: number): Light[] {
  if (base.tint === "rose") return [base];
  const feet = p.y + HERO_H;
  const lit = { ...base, a: base.a * (aura.beat?.(t) ?? 1) };
  const lamps = aura.lamps?.({ x: base.x, y: base.y, feet, facing: p.facing, moving: Math.abs(p.vx) > 30, grounded: p.grounded, t, reach: base.r }) ?? [];
  return [lit, ...lamps.map((l) => ({ ...l, a: l.a * Math.min(1, base.a) }))];
}

/** Un puñado de lo suyo, de golpe, en el doble salto. */
function auraPop(p: Player, aura: Aura, fx: Fx) {
  const o = originOf(p);
  for (let i = 0; i < 6; i++) {
    const bit = aura.bit({ ...o, grounded: false });
    if (!bit) continue;
    const a = (i / 6) * Math.PI * 2;
    bit.vx += Math.cos(a) * 35;
    bit.vy += Math.sin(a) * 25 - 10;
    fx.particles.push(bit);
  }
}

/** Partículas, sonido, vibración y estirón del robot en cada acción. Devuelve la luz que gana. */
export function heroFeedback(e: PhysEvent, p: Player, fx: Fx, audio: Sfx, look: HeroLook, aura?: Aura): number {
  const x = p.x + HERO_W / 2;
  const y = p.y + HERO_H;
  const cy = p.y + HERO_H / 2;
  const squash = (sx: number, sy: number) => {
    look.sx = sx;
    look.sy = sy;
  };
  switch (e.type) {
    case "jump":
      fx.puff(x, y, PAL.ash, 5, 40);
      audio.jump(false);
      fx.haptic(8);
      squash(0.72, 1.3);
      return 0.06;
    case "djump":
      fx.burst(x, y, PAL.sparkLight, 10, 60, 60);
      if (aura) auraPop(p, aura, fx);
      audio.jump(true);
      fx.haptic(12);
      squash(0.7, 1.35);
      return 0.08;
    case "walljump":
      fx.puff(p.facing === 1 ? p.x : p.x + HERO_W, cy, PAL.gold, 5, 30, 20);
      audio.walljump();
      fx.haptic(10);
      squash(0.75, 1.25);
      return 0;
    case "land": {
      const hard = e.impact > 230;
      fx.puff(x, y, PAL.ash, hard ? 8 : 4, hard ? 70 : 40, 8);
      audio.land(hard);
      if (hard) {
        fx.shake(0.18);
        fx.haptic(14);
      }
      squash(hard ? 1.4 : 1.2, hard ? 0.65 : 0.82);
      return 0;
    }
    case "step":
      fx.puff(x - p.facing * 3, y, PAL.ashDark, 1, 12, 6);
      audio.step();
      return 0;
    case "slide":
      fx.puff(p.wallL ? p.x : p.x + HERO_W, cy + 3, PAL.gold, 1, 10, 4);
      audio.slide();
      return 0;
    case "dash":
      fx.burst(x, cy, PAL.sparkLight, 18, 110, 20);
      audio.dash();
      fx.shake(0.22);
      fx.hitstop(0.035);
      fx.haptic(22);
      squash(1.35, 0.75);
      return 0.15;
    case "drop":
      fx.puff(x, y, PAL.ashDark, 3, 20, 4);
      return 0;
  }
}
