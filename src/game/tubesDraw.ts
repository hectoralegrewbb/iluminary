import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";
import type { TubeInside } from "@/game/elements";
import type { Frame } from "@/game/props";
import { BURST_AT, type Tube } from "@/game/tubes";

/** Dibujo de las cápsulas: tapas de metal, vidrio, líquido que se mueve y lo que flota adentro. */

const CAP = 5;
const WALL = 2;

/** Siluetas: s cuerpo, h borde que toma luz. Se tiñen con el color oscuro de cada líquido. */
const SHAPES: Record<Exclude<TubeInside, "none" | "shadow">, string[]> = {
  curled: [
    "...hhhh....",
    "..hssssh...",
    ".hssssss...",
    ".hsssssss..",
    "..ssssss...",
    "...sssshh..",
    ".hsssssssh.",
    "hssssssssss",
    "hsssssssss.",
    "hssssss.sss",
    ".sssssssss.",
    ".hssssssss.",
    "..sssssss..",
    "...sss.....",
    "..ss.......",
  ],
  standing: [
    "....hhh....",
    "...hssss...",
    "...sssss...",
    "...sssss...",
    "....sss....",
    ".....s.....",
    "..hsssssh..",
    ".hsssssssh.",
    ".s.sssss.s.",
    ".s.sssss.s.",
    ".s.sssss.s.",
    ".s..sss..s.",
    ".s.sssss.s.",
    ".s.sssss.s.",
    "...ss.ss...",
    "...ss.ss...",
    "...ss.ss...",
    "...ss.ss...",
    "...s...s...",
    "..ss...ss..",
  ],
  hand: ["s.s.s..", "s.s.s..", "s.s.s.s", "ssssss.", "sssss..", ".ssss..", ".sss...", "..ss...", "..ss...", "..ss..."],
};

const cache = new Map<string, Sprite>();

function shape(kind: keyof typeof SHAPES, body: string, rim: string): Sprite {
  const key = `${kind}${body}${rim}`;
  let s = cache.get(key);
  if (!s) cache.set(key, (s = bake(SHAPES[kind], { s: body, h: rim })));
  return s;
}

const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function drawInside(g: CanvasRenderingContext2D, k: Tube, x: number, y: number, t: number) {
  if (k.inside === "none") return;
  const [dark, base] = NEON[k.tint];
  const bob = Math.round(Math.sin(t * 0.7 + k.seed) * 2);
  const alpha = 0.35 + k.power * 0.6;
  if (k.inside === "shadow") {
    // algo grande y sin forma, apenas más oscuro que el líquido
    g.globalAlpha = alpha * 0.6;
    g.fillStyle = dark;
    const h = Math.min(k.h - 22, 26);
    for (let i = 0; i < h; i++) {
      const half = Math.max(2, Math.round((k.w / 2 - 5) * Math.sin(((i + 3) / (h + 5)) * Math.PI) * (0.8 + Math.sin(i * 0.5 + t) * 0.08)));
      g.fillRect(x - half, Math.round(y - k.h / 2 - h / 2 + i + bob), half * 2, 1);
    }
    g.globalAlpha = 1;
    return;
  }
  const s = shape(k.inside, dark, base);
  g.globalAlpha = alpha;
  if (k.inside === "hand") {
    const reachT = Math.sin(t * 0.4 + k.seed) > -0.3 ? 0 : 2;
    g.drawImage(k.seed % 2 ? s.left : s.right, x - 3 + reachT, Math.round(y - k.h / 2 - 6));
  } else g.drawImage(k.seed % 2 ? s.left : s.right, x - Math.floor(s.w / 2), Math.round(y - k.h / 2 - s.h / 2 + bob + 1));
  g.globalAlpha = 1;
}

export function drawTubes(f: Frame, tubes: Tube[]) {
  const { g, t } = f;
  for (const k of tubes) {
    const x = Math.round(k.x - f.camX);
    const y = Math.round(k.y - f.camY);
    if (x + k.w < -60 || x - k.w > f.w + 60 || y < -10 || y - k.h > f.h + 10) continue;
    const [dark, base, light, white] = NEON[k.tint];
    const left = x - Math.floor(k.w / 2);
    const top = y - k.h;
    const dot = (px: number, py: number, c: string, w = 1, h = 1) => {
      g.fillStyle = c;
      g.fillRect(Math.round(px), Math.round(py), w, h);
    };
    const gx = left + WALL;
    const gw = k.w - WALL * 2;
    const gTop = top + CAP;
    const gBottom = y - CAP;
    const full = gBottom - gTop - 3;
    const burst = k.crack >= BURST_AT;

    dot(gx, gTop, PAL.hullVoid, gw, gBottom - gTop);
    if (k.level > 0) {
      // se enciende de abajo hacia arriba
      const surface = gBottom - full * k.level;
      const lit = gBottom - full * k.power;
      for (let i = 0; i < gw; i++) {
        const wave = Math.round(Math.sin(i * 0.5 + t * 2.2 + k.seed) * 1.1 + Math.sin(i * 0.23 - t * 1.4) * (burst ? 1.6 : 0.6));
        const s = surface + wave;
        dot(gx + i, s, dark, 1, gBottom - s);
        const l = Math.max(s, lit + wave);
        if (k.power > 0 && l < gBottom) {
          dot(gx + i, l, base, 1, gBottom - l);
          // franjas de luz que suben despacio por el líquido
          for (let yy = gBottom - 2; yy > l; yy -= 1) if (Math.sin(yy * 0.35 + t * 1.6 + Math.sin(i * 0.4 + t) * 1.3) > 0.82) dot(gx + i, yy, light);
          if (l <= s + 1) dot(gx + i, s, white);
        } else dot(gx + i, s, PAL.hullLight);
      }
      if (k.level > 0.5) drawInside(g, k, x, y, t);
      for (let b = 0; b < 5; b++) {
        const rise = (t * (0.16 + rand(b + k.seed) * 0.2) + rand(b * 3 + k.seed)) % 1;
        const by = gBottom - 2 - rise * (full * k.level - 4);
        if (k.power > 0.1) dot(gx + 2 + rand(b + 9 + k.seed) * (gw - 5) + Math.sin(t * 3 + b) * 1.2, by, white, b % 2 ? 1 : 2, b % 2 ? 1 : 2);
      }
    }
    // vidrio
    const glass = burst || k.mode === "broken";
    if (glass) {
      for (let i = 0; i < gw + 2; i++) {
        const jag = Math.floor(rand(i * 5 + k.seed) * 9);
        if (i < 3 || i > gw - 2) dot(left + 1 + i, gBottom - 6 - jag, PAL.hullEdge, 1, 6 + jag);
        dot(left + 1 + i, gTop, PAL.hullEdge, 1, Math.floor(jag / 2));
      }
    } else {
      dot(left + 1, gTop, PAL.hullEdge, 1, gBottom - gTop);
      dot(left + k.w - 2, gTop, PAL.hullLight, 1, gBottom - gTop);
      dot(gx + 2, gTop + 4, white, 1, Math.max(4, Math.floor(full * 0.3)));
      dot(gx + 4, gTop + 4, light, 1, 4);
      if (k.crack >= 0) {
        // la rajadura corre antes de reventar
        const n = Math.floor((k.crack / BURST_AT) * 26);
        let cx = x;
        let cy = Math.round(y - k.h * 0.45);
        for (let i = 0; i < n; i++) {
          cx += rand(i + k.seed) > 0.5 ? 1 : -1;
          cy += rand(i + 7 + k.seed) > 0.4 ? 1 : -1;
          dot(cx, cy, PAL.bone);
        }
      }
    }
    if (burst && k.mode !== "broken" && k.level > 0) {
      // chorro por el agujero
      for (let i = 0; i < 14; i++) {
        const a = (t * 1.8 + i / 14) % 1;
        const side = i % 2 ? 1 : -1;
        dot(x + side * (k.w / 2 - 2 + a * 9), gBottom - 12 + a * a * 15, i % 3 ? base : light, 2, 2);
      }
    }
    if (burst || k.mode === "broken") {
      const spread = k.mode === "broken" ? 1 : 1 - k.level;
      for (const [side, max] of [[-1, k.spill[0]], [1, k.spill[1]]] as const) {
        const n = Math.round(max * spread);
        for (let i = 0; i < n; i++) dot(x + side * i, y - 1, Math.sin(i * 0.5 + t * 2) > 0.7 ? light : base);
      }
    }
    // tapas
    for (const [cy, flipY] of [[top, false], [gBottom, true]] as const) {
      dot(left, cy, PAL.hullVoid, k.w, CAP);
      dot(left + 1, cy, PAL.hullLight, k.w - 2, CAP - 1);
      dot(left + 1, flipY ? cy : cy + CAP - 2, PAL.hullEdge, k.w - 2, 1);
      const on = k.power > 0.05 && k.level > 0.05;
      for (let i = 4; i < k.w - 4; i += 4) dot(left + i, cy + 2, on ? (Math.floor(t * 3 + i + k.seed) % 5 ? light : white) : PAL.hullDark, 2, 1);
    }
  }
}

export function tubeLights(tubes: Tube[], t: number): Light[] {
  const out: Light[] = [];
  for (const k of tubes) {
    const glow = k.power * (0.35 + k.level * 0.65);
    if (k.level > 0 && glow > 0.05) {
      const step = 22;
      for (let d = 10; d < k.h * k.level; d += step) out.push({ x: k.x, y: k.y - d, r: (k.w * 0.8 + 22) * (0.75 + glow * 0.3) + Math.sin(t * 1.7 + k.seed + d) * 2, a: 0.75 * glow, tint: k.tint });
    }
    if (k.crack >= BURST_AT && k.spill[0] + k.spill[1] > 0) out.push({ x: k.x, y: k.y - 2, r: 30 * (1.1 - k.level), a: k.mode === "broken" ? 0.3 : 0.5, tint: k.tint });
  }
  return out;
}
