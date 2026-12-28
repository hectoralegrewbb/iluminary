import type { G } from "@/game/cutKit";
import { createLighting, type Light } from "@/game/lighting";
import { STAGE_H, STAGE_W } from "@/game/memories/kit";

/** La cámara de las memorias de vuelo: sigue, no se sale del mapa, y ordena el fondo y la luz. */

const lighting = createLighting();
export type Paint = {
  /** En la medida de la pantalla: el cielo y lo que está lejos, que se mueve menos. */
  far: (g: G, camX: number, camY: number) => void;
  /** En la medida del mapa. */
  world: (g: G) => void;
  lights: Light[];
  ambient: number;
};

export function createCamera(w: number, h: number) {
  const at = { x: 0, y: 0 };
  const inside = (x: number, y: number) => ({ x: Math.max(0, Math.min(w - STAGE_W, x)), y: Math.max(0, Math.min(h - STAGE_H, y)) });

  /** `ahead`: mira un poco para donde va. `rate`: qué tan rápido llega. */
  function follow(x: number, y: number, dt: number, rate = 4) {
    const to = inside(x - STAGE_W / 2, y - STAGE_H / 2);
    const k = 1 - Math.exp(-rate * dt);
    at.x += (to.x - at.x) * k;
    at.y += (to.y - at.y) * k;
  }
  const jump = (x: number, y: number) => void Object.assign(at, inside(x - STAGE_W / 2, y - STAGE_H / 2));

  function draw(g: G, p: Paint) {
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    p.far(g, x, y);
    g.save();
    g.translate(-x, -y);
    p.world(g);
    g.restore();
    lighting.resize(STAGE_W, STAGE_H);
    const near = p.lights.filter((l) => l.x + l.r > x && l.x - l.r < x + STAGE_W && l.y + l.r > y && l.y - l.r < y + STAGE_H);
    g.drawImage(lighting.render(near, x, y, p.ambient), 0, 0);
  }
  return { at, follow, jump, draw };
}
