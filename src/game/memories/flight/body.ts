/** Lo que vuela y lo que cuelga: choques contra rectángulos, en píxeles. Lo usan todas las memorias de D33. */

export type Solid = { x: number; y: number; w: number; h: number; /** Solo frena al que viene de arriba: techos y toldos. */ top?: boolean };
/** `x` e `y` son el centro. */
export type Body = { x: number; y: number; vx: number; vy: number; w: number; h: number };
export type Hit = { /** Con qué fuerza pegó. */ power: number; floor: boolean };

const over = (b: Body, s: Solid) => b.x + b.w / 2 > s.x && b.x - b.w / 2 < s.x + s.w && b.y + b.h / 2 > s.y && b.y - b.h / 2 < s.y + s.h;

/** Si quedó adentro de algo, lo saca por el lado más corto. */
export function freeBody(b: Body, solids: Solid[]) {
  for (const s of solids) {
    if (s.top || !over(b, s)) continue;
    const ways: [number, number][] = [[s.x - b.w / 2 - b.x, 0], [s.x + s.w + b.w / 2 - b.x, 0], [0, s.y - b.h / 2 - b.y], [0, s.y + s.h + b.h / 2 - b.y]];
    const [dx, dy] = ways.reduce((p, q) => (Math.abs(q[0] + q[1]) < Math.abs(p[0] + p[1]) ? q : p));
    b.x += dx;
    b.y += dy;
  }
}

/** Mueve de a un eje. `bounce` es cuánto devuelve el golpe. */
export function moveBody(b: Body, solids: Solid[], dt: number, bounce: number): Hit {
  const hit: Hit = { power: 0, floor: false };
  freeBody(b, solids);
  b.x += b.vx * dt;
  for (const s of solids) {
    if (s.top || !over(b, s)) continue;
    b.x = b.x < s.x + s.w / 2 ? s.x - b.w / 2 : s.x + s.w + b.w / 2;
    hit.power = Math.max(hit.power, Math.abs(b.vx));
    b.vx *= -bounce;
  }
  const foot = b.y + b.h / 2;
  b.y += b.vy * dt;
  for (const s of solids) {
    if (!over(b, s) || (s.top && (b.vy < 0 || foot > s.y + 1))) continue;
    const down = s.top || b.y < s.y + s.h / 2;
    b.y = down ? s.y - b.h / 2 : s.y + s.h + b.h / 2;
    hit.power = Math.max(hit.power, Math.abs(b.vy));
    hit.floor ||= down;
    b.vy *= Math.abs(b.vy) > 30 ? -bounce : 0;
  }
  return hit;
}
