import type { Light } from "@/game/lighting";
import type { Tint } from "@/game/palette";

/** Partículas pixel, destellos de luz, temblor de cámara y vibración. */

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  grav: number;
  size: number;
  /** Cómo se dibuja; sin nada, un cuadradito. */
  shape?: Shape;
  /** Va por encima de la oscuridad: brilla aunque no le llegue luz. */
  glow?: boolean;
  /** Vaivén de costado, en píxeles. */
  wob?: number;
  /** Colores de nueva a vieja; reemplaza a `color` a medida que se apaga. */
  fade?: string[];
};

export type Shape = "star" | "ring" | "coin" | "leaf" | "blink" | "twinkle";

type Flash = Light & { life: number; max: number };

export type Fx = {
  particles: Particle[];
  flashes: Flash[];
  puff: (x: number, y: number, color: string, n: number, spread: number, up?: number) => void;
  burst: (x: number, y: number, color: string, n: number, speed: number, grav?: number) => void;
  flash: (x: number, y: number, r: number, life: number, tint: Tint, a?: number) => void;
  shake: (amount: number) => void;
  hitstop: (sec: number) => void;
  haptic: (pattern: number | number[]) => void;
  update: (dt: number) => void;
  offset: () => { x: number; y: number };
  frozen: () => boolean;
  lights: () => Light[];
  clear: () => void;
  settings: { shake: boolean; haptics: boolean };
};

export function createFx(): Fx {
  const particles: Particle[] = [];
  const flashes: Flash[] = [];
  let trauma = 0;
  let freeze = 0;
  let t = 0;
  const settings = { shake: true, haptics: true };

  function cap() {
    if (particles.length > 260) particles.splice(0, particles.length - 260);
    if (flashes.length > 48) flashes.splice(0, flashes.length - 48);
  }

  return {
    particles,
    flashes,
    settings,
    puff(x, y, color, n, spread, up = 12) {
      for (let i = 0; i < n; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 4,
          y,
          vx: (Math.random() - 0.5) * spread,
          vy: -Math.random() * up,
          life: 0.25 + Math.random() * 0.25,
          max: 0.5,
          color,
          grav: 30,
          size: 1,
        });
      }
      cap();
    },
    burst(x, y, color, n, speed, grav = 120) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.35 + Math.random() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.3 + Math.random() * 0.4,
          max: 0.7,
          color,
          grav,
          size: Math.random() < 0.25 ? 2 : 1,
        });
      }
      cap();
    },
    flash(x, y, r, life, tint, a = 1) {
      flashes.push({ x, y, r, a, tint, life, max: life });
      cap();
    },
    shake(amount) {
      if (settings.shake) trauma = Math.min(1, trauma + amount);
    },
    hitstop(sec) {
      freeze = Math.max(freeze, sec);
    },
    haptic(pattern) {
      if (!settings.haptics) return;
      try {
        navigator.vibrate?.(pattern);
      } catch {
        /* algunos navegadores bloquean vibrate sin gesto previo */
      }
    },
    update(dt) {
      t += dt;
      if (freeze > 0) freeze -= dt;
      trauma = Math.max(0, trauma - dt * 1.8);
      stepParticles(particles, dt);
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].life -= dt;
        if (flashes[i].life <= 0) flashes.splice(i, 1);
      }
    },
    offset() {
      const k = trauma * trauma * 4;
      return {
        x: Math.round(Math.sin(t * 91) * k),
        y: Math.round(Math.cos(t * 73) * k),
      };
    },
    frozen: () => freeze > 0,
    lights() {
      return flashes.map((f) => {
        const k = Math.max(0, f.life / f.max);
        return { x: f.x, y: f.y, r: f.r * (0.6 + 0.4 * k), a: f.a * k, tint: f.tint };
      });
    },
    clear() {
      particles.length = 0;
      flashes.length = 0;
      trauma = 0;
      freeze = 0;
    },
  };
}

/** Mueve las partículas y saca las que se apagaron. */
export function stepParticles(particles: Particle[], dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
    p.vx *= Math.exp(-2 * dt);
    if (p.life <= 0) particles.splice(i, 1);
  }
}
