import type { Particle } from "@/game/fx";

/** Dibujo de una partícula según su forma. `x`, `y` ya en pantalla; `zoom` agranda cada píxel (vestuario). */

type G = CanvasRenderingContext2D;

const PLUS = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const RING = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

export function drawParticle(g: G, p: Particle, x: number, y: number, zoom = 1) {
  const k = p.life / p.max;
  if (k < 0.25 && Math.floor(p.life * 40) % 2 === 0) return;
  const age = p.max - p.life;
  const color = p.fade ? p.fade[Math.min(p.fade.length - 1, Math.floor((1 - k) * p.fade.length))] : p.color;
  const ox = Math.round(x + (p.wob ? Math.sin(age * 7 + p.max * 40) * p.wob : 0));
  const oy = Math.round(y);
  const put = (dx: number, dy: number, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(ox * zoom + Math.round(dx * zoom), oy * zoom + Math.round(dy * zoom), w * zoom, h * zoom);
  };
  switch (p.shape) {
    case "star":
      // nace en cruz y se achica a un punto
      put(0, 0);
      if (k > 0.55) for (const [dx, dy] of PLUS) put(dx, dy);
      return;
    case "twinkle":
      // titila entre punto y cruz
      put(0, 0);
      if (Math.floor(age * 7 + p.max * 20) % 3 === 0) for (const [dx, dy] of PLUS) put(dx, dy);
      return;
    case "ring":
      // burbuja: anillo de 3x3 que al final revienta en un punto
      if (k > 0.3) for (const [dx, dy] of RING) put(dx, dy);
      else put(0, 0);
      return;
    case "coin":
      // gira: de frente, de canto, de frente
      if (Math.floor(age * 14) % 3 === 1) put(0, 0, 1, 2);
      else put(-1, 0, 2, 2);
      return;
    case "leaf":
      if (Math.floor(age * 8) % 2) put(0, 0, 1, 2);
      else put(0, 0, 2, 1);
      return;
    case "blink":
      if (Math.sin(age * 9 + p.max * 30) > -0.35) put(0, 0, p.size, p.size);
      return;
    default:
      put(0, 0, p.size, p.size);
  }
}
