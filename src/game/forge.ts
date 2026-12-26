import { PAL } from "@/game/palette";

/**
 * Fragua: arma piezas de metal con volumen, píxel por píxel. Cada forma se sombrea según hacia dónde
 * mira su superficie, con la luz arriba a la izquierda, y deja un borde oscuro del lado de la sombra
 * para separarse de lo que tiene detrás. Al final todo el dibujo recibe un contorno. Se hornea una vez.
 */

/** De la sombra a la luz. */
export type Ramp = readonly string[];
export const STEEL: Ramp = ["#1b1e2a", "#2c3040", PAL.metalDark, "#5f6577", PAL.metal, PAL.metalLight];
export const COPPER: Ramp = ["#2e1210", PAL.emberDeep, PAL.rust, PAL.rustLight, PAL.copper, PAL.emberLight];
export const HULL: Ramp = [PAL.hullVoid, PAL.hullDeep, PAL.hullDark, PAL.hull, PAL.hullLight, PAL.hullEdge];
export const DARK: Ramp = ["#0a0b12", "#12141e", "#1b1e2a", "#262a38", "#343949", PAL.metalDark];
export const MOSS: Ramp = [PAL.barkDark, PAL.bark, PAL.mossGlowDark, PAL.barkLight, PAL.mossGlow];

type Point = readonly [number, number];
type Shade = (x: number, y: number) => number | null;

/** Hacia dónde viene la luz. */
const LIGHT = { x: -0.55, y: -0.83 };
const TURN = Math.PI * 2;

export type Forge = {
  /** Cualquier forma: devuelve la luz que recibe cada punto (0 a 1), o null si queda afuera. */
  shape: (x0: number, y0: number, x1: number, y1: number, ramp: Ramp, shade: Shade, edge?: boolean) => void;
  /** Caño o miembro entre dos puntos, más ancho o más fino en cada punta. */
  tube: (a: Point, b: Point, r0: number, r1: number, ramp: Ramp) => void;
  ball: (x: number, y: number, r: number, ramp: Ramp) => void;
  /** Aro de sección redonda. */
  ring: (x: number, y: number, radius: number, thick: number, ramp: Ramp) => void;
  /** Chapa plana con bisel. */
  plate: (points: Point[], ramp: Ramp, light?: number) => void;
  /** Tambor visto de costado: la luz corre a lo ancho. */
  drum: (x: number, y: number, w0: number, w1: number, h: number, ramp: Ramp) => void;
  gear: (x: number, y: number, r: number, teeth: number, ramp: Ramp) => void;
  dot: (x: number, y: number, color: string, w?: number, h?: number) => void;
  /** Deja un agujero con el fondo a la vista. */
  cut: (x: number, y: number, r: number) => void;
};

const inside = (points: Point[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
  }
  return odd;
};

/** `outline`: contorno de todo el dibujo; en null no lleva. */
export function forge(w: number, h: number, draw: (f: Forge) => void, outline: string | null = PAL.void): HTMLCanvasElement {
  const cells: (string | null)[] = new Array(w * h).fill(null);
  const set = (x: number, y: number, c: string | null) => {
    if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = c;
  };
  const shape: Forge["shape"] = (x0, y0, x1, y1, ramp, shade, edge = true) => {
    const [ax, ay] = [Math.floor(x0), Math.floor(y0)];
    const [bx, by] = [Math.ceil(x1), Math.ceil(y1)];
    const at = (x: number, y: number) => shade(x + 0.5, y + 0.5);
    for (let y = ay; y <= by; y++) {
      for (let x = ax; x <= bx; x++) {
        const v = at(x, y);
        if (v === null) continue;
        const shadow = edge && (at(x + 1, y) === null || at(x, y + 1) === null);
        const k = Math.max(1, Math.min(ramp.length - 1, Math.floor(1 + v * (ramp.length - 1))));
        set(x, y, ramp[shadow ? 0 : k]);
      }
    }
  };
  /** Luz de una superficie que mira hacia (nx, ny), más o menos de frente. */
  const facing = (nx: number, ny: number) => Math.max(0, Math.min(0.999, 0.42 + (nx * LIGHT.x + ny * LIGHT.y) * 0.58));
  const tool: Forge = {
    shape,
    tube([ax, ay], [bx, by], r0, r1, ramp) {
      const len = Math.max(0.01, Math.hypot(bx - ax, by - ay));
      const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
      const r = Math.max(r0, r1) + 1;
      shape(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, ramp, (x, y) => {
        const along = (x - ax) * ux + (y - ay) * uy;
        const side = (x - ax) * -uy + (y - ay) * ux;
        const k = Math.max(0, Math.min(1, along / len));
        const half = r0 + (r1 - r0) * k;
        if (along < 0 || along > len || Math.abs(side) > half) return null;
        const n = side / half;
        return facing(-uy * n, ux * n);
      });
    },
    ball: (cx, cy, r, ramp) => shape(cx - r, cy - r, cx + r, cy + r, ramp, (x, y) => {
      const [nx, ny] = [(x - cx) / r, (y - cy) / r];
      return nx * nx + ny * ny > 1 ? null : facing(nx, ny);
    }),
    ring: (cx, cy, radius, thick, ramp) => shape(cx - radius - thick, cy - radius - thick, cx + radius + thick, cy + radius + thick, ramp, (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      const n = (d - radius) / thick;
      if (Math.abs(n) > 1) return null;
      return facing(((x - cx) / d) * n, ((y - cy) / d) * n);
    }),
    plate(points, ramp, light = 0.5) {
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      shape(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), ramp, (x, y) => {
        if (!inside(points, x, y)) return null;
        return !inside(points, x - 1, y) || !inside(points, x, y - 1) ? Math.min(0.99, light + 0.34) : light;
      });
    },
    drum: (cx, top, w0, w1, tall, ramp) => shape(cx - Math.max(w0, w1) / 2, top, cx + Math.max(w0, w1) / 2, top + tall, ramp, (x, y) => {
      const k = (y - top) / tall;
      if (k < 0 || k >= 1) return null;
      const half = (w0 + (w1 - w0) * k) / 2;
      const n = (x - cx) / half;
      return Math.abs(n) > 1 ? null : facing(n, -0.25);
    }),
    gear: (cx, cy, r, teeth, ramp) => shape(cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2, ramp, (x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx);
      const tooth = Math.cos(a * teeth) > 0.1 ? 2 : 0;
      if (d > r + tooth) return null;
      const rim = d > r - 2.5;
      return facing(((x - cx) / r) * (rim ? 1 : 0.35), ((y - cy) / r) * (rim ? 1 : 0.35));
    }),
    dot(x, y, color, dw = 1, dh = 1) {
      for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) set(Math.round(x) + i, Math.round(y) + j, color);
    },
    cut(cx, cy, r) {
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) set(x, y, null);
    },
  };
  draw(tool);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && cells[y * w + x] !== null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const own = cells[y * w + x];
      const color = own ?? (outline && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) ? outline : null);
      if (!color) continue;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

/** Puntos a lo largo de un aro: remaches, luces. */
export const around = (x: number, y: number, r: number, n: number, turn = 0): Point[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TURN + turn) * r, y + Math.sin((i / n) * TURN + turn) * r] as const);
