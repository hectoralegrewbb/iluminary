const STRONG = 0.85;
/** Brillo de los destellos de adorno: se ven casi igual, pero no abren hollín ni despiertan a nadie. */
export const SOFT = 0.84;

/** Hasta dónde llega el brillo de b10s con la luz entera, en píxeles. */
const REACH = 72;

/** Lo que recibe algo que bebe luz: el brillo que lleva b10s más los destellos de lo que hace. */
export const shineOf = (hero: { x: number; y: number }, glow: number, strong: (x: number, y: number) => number) => (x: number, y: number) =>
  Math.max(0, Math.min(1, Math.max(glow * (1.15 - Math.hypot(x - hero.x, y - hero.y) / REACH), strong(x, y) * 1.8)));

/** Solo los destellos fuertes (salto, doble salto, estallido) abren el hollín. Caminar no alcanza. */
export function strongLightOf(flashes: { x: number; y: number; r: number; a: number; life: number; max: number }[]): (x: number, y: number) => number {
  const strong = flashes.filter((f) => f.a >= STRONG);
  return (x, y) => {
    let best = 0;
    for (const f of strong) {
      const k = Math.max(0, f.life / f.max);
      const r = f.r * (0.6 + 0.4 * k);
      const d2 = (x - f.x) ** 2 + (y - f.y) ** 2;
      if (d2 < r * r) best = Math.max(best, f.a * k * (1 - d2 / (r * r)));
    }
    return best;
  };
}
