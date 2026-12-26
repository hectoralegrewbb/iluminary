/** Algo que vuela y puede dejar su lugar para ir a otro, como la mano de b10s. */
export type Pull = {
  /** A dónde va, en píxeles del nivel. */
  x: number;
  y: number;
  /** Cuánto se acercó: 0 en su lugar, 1 llegó. */
  k: number;
};

export type Flier = { x: number; y: number; pull: Pull | null };

const ease = (k: number) => k * k * (3 - 2 * k);

/** Dónde se dibuja: entre su lugar y su destino, con un vuelo que ondula en el medio. */
export function flownTo(home: { x: number; y: number }, pull: Pull | null, t: number, seed: number) {
  if (!pull || pull.k <= 0) return home;
  const k = ease(Math.min(1, pull.k));
  const air = Math.sin(k * Math.PI);
  return { x: home.x + (pull.x - home.x) * k + Math.sin(t * 7 + seed) * 5 * air, y: home.y + (pull.y - home.y) * k - air * 9 + Math.sin(t * 11 + seed) * 2 * air };
}
