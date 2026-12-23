/** Solo los destellos fuertes (salto, doble salto, estallido) abren el hollín. Caminar no alcanza. */
export function strongLightOf(flashes: { x: number; y: number; r: number; a: number; life: number; max: number }[]): (x: number, y: number) => number {
  const strong = flashes.filter((f) => f.a >= 0.85);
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
