/**
 * Lo que se dobla en el juego es un resorte: una fuerza lo empuja, y al soltarlo vuelve y se pasa un
 * poco. Las fuerzas son ráfagas: zonas de aire movido que dejan el robot y las máquinas al pasar.
 */

export type Bend = {
  /** Cuánto está doblado: 0 derecho, -1 o 1 acostado. */
  bend: number;
  vel: number;
};

export type Gust = {
  x: number;
  y: number;
  r: number;
  /** Empuje hacia un lado, en el sentido del movimiento. */
  push: number;
  /** Empuje hacia afuera desde el centro, como al caer. */
  burst: number;
  /** Empuje hacia abajo (positivo) o hacia arriba. */
  lift: number;
  /** Segundos que le quedan. */
  life: number;
};

export type Stiff = { hold: number; damp: number };
/** Un tallo: firme, se sacude un par de veces. */
export const STEM: Stiff = { hold: 95, damp: 5.5 };
/** Algo que cuelga: lento, se hamaca un buen rato. */
export const ROPE: Stiff = { hold: 26, damp: 1.5 };
/** Una rama: vibra rápido y se calma. */
export const TWIG: Stiff = { hold: 130, damp: 6 };

export const still = (): Bend => ({ bend: 0, vel: 0 });

const reach = (g: Gust, x: number, y: number) => {
  const dx = x - g.x;
  const dy = y - g.y;
  const d2 = dx * dx + dy * dy;
  return d2 >= g.r * g.r ? 0 : 1 - Math.sqrt(d2) / g.r;
};

/** Fuerza de costado que recibe algo en ese punto. */
export function sideForce(gusts: Gust[], x: number, y: number): number {
  let f = 0;
  for (const g of gusts) {
    const k = reach(g, x, y);
    if (k > 0) f += k * (g.push + (x < g.x ? -g.burst : g.burst));
  }
  return f;
}

/** Fuerza hacia abajo que recibe algo en ese punto. */
export function downForce(gusts: Gust[], x: number, y: number): number {
  let f = 0;
  for (const g of gusts) f += reach(g, x, y) * g.lift;
  return f;
}

/** Lo que cuelga entre `y0` y `y1` recibe la ráfaga a la altura en que lo roza. */
export function hangForce(gusts: Gust[], x: number, y0: number, y1: number): number {
  let f = 0;
  for (const g of gusts) f += sideForce([g], x, Math.max(y0, Math.min(y1, g.y)));
  return f;
}

export function stepBend(b: Bend, force: number, dt: number, s: Stiff) {
  b.vel += (force - b.bend * s.hold - b.vel * s.damp) * dt;
  b.bend += b.vel * dt;
  // al final se queda quieto del todo, sin temblar de a un píxel
  if (force === 0 && Math.abs(b.bend) < 0.01 && Math.abs(b.vel) < 0.08) b.bend = b.vel = 0;
  if (Math.abs(b.bend) > 1) {
    b.bend = Math.sign(b.bend);
    b.vel *= -0.2;
  }
}
