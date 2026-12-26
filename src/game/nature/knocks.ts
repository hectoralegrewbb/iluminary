import { TOUGH, limitOf, pieceOf, type Stuff } from "@/game/decor/damage";
import type { Frame, Prop } from "@/game/decor/kit";
import { fallenLetter } from "@/game/decor/remains";
import { spriteOf } from "@/game/props";
import { specOf } from "@/game/elements";
import { T_EMPTY, TILE, cellAt, type Grid } from "@/game/levelTypes";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";
import { touches, type Touch } from "@/game/nature/touch";
import { HERO_SPEED, type PhysEvent, type Player } from "@/game/player";

/**
 * Golpes contra lo que no se dobla: semáforos, autos, carteles, máquinas. No se mueven de su lugar.
 * Pasar corriendo les saca chispas u óxido y los va gastando; un estallido o una caída encima les
 * arranca una parte, que queda en el piso y se puede patear.
 */

export type Piece = { img: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; /** Cuartos de vuelta. */ turn: number; spin: number; resting: boolean };

/** Desde esta velocidad pasar cuenta como golpe. */
const FAST = HERO_SPEED * 0.8;
const HEAVY_FALL = 210;
const COOL = 0.45;
/** Cuánto gasta cada golpe, y cuánto aguanta antes de perder algo. */
const WEAR = { brush: 1, slam: 3 };
const HOLDS = 3;
const ZAP = 0.7;
const GRAVITY = 460;
const MAX_PIECES = 36;

const EVENT: Record<Stuff, NatureEvent["type"]> = { electric: "zap", metal: "clang", wood: "splinter", cloth: "dust", stone: "dust" };

/** Lo que ocupa, en píxeles. */
function bounds(p: Prop) {
  const spec = specOf(p.kind);
  const half = (spec.size[0] * TILE) / 2;
  const top = spec.anchor === "hang" ? p.py + (p.len ?? 1) * TILE : p.py - spec.size[1] * TILE;
  return { x0: p.px - half, x1: p.px + half, y0: top, y1: spec.anchor === "hang" ? top + 18 : p.py };
}

export function stepKnocks(list: Prop[], pieces: Piece[], p: Player, touch: Touch, events: PhysEvent[], grid: Grid, dt: number, ev: NatureEvent[]) {
  const hx = (touch.x0 + touch.x1) / 2;
  const hy = (touch.y0 + touch.y1) / 2;
  const impact = events.reduce((n, e) => (e.type === "land" ? Math.max(n, e.impact) : n), 0);
  for (const o of list) {
    const tough = TOUGH[o.kind];
    if (!tough || Math.abs(o.px - hx) > NEAR_X || Math.abs(o.py - hy) > NEAR_Y) continue;
    o.cool = Math.max(0, o.cool - dt);
    o.zap = Math.max(0, o.zap - dt);
    const box = bounds(o);
    const inside = touches(touch, box);
    const entering = inside && !o.touched;
    o.touched = inside;
    if (!inside || o.cool > 0) continue;
    const slam = (p.dashT > 0 && entering) || events.some((e) => e.type === "dash") || impact > HEAVY_FALL || (entering && p.vy > HEAVY_FALL);
    const brush = entering && Math.abs(p.vx) > FAST;
    if (!slam && !brush) continue;
    o.cool = COOL;
    o.wear += slam ? WEAR.slam : WEAR.brush;
    if (tough.stuff === "electric") o.zap = ZAP;
    const x = Math.max(box.x0, Math.min(box.x1, hx + Math.sign(p.vx) * 4));
    ev.push({ type: EVENT[tough.stuff], x, y: Math.max(box.y0 + 2, Math.min(box.y1 - 2, hy)), power: slam ? 1 : 0.35 });
    if (o.wear < HOLDS || o.lost >= limitOf(o)) continue;
    o.wear = 0;
    const part = pieceOf(o, spriteOf(o), o.lost, fallenLetter);
    o.lost++;
    if (!part) continue;
    const dir = Math.sign(p.vx) || p.facing;
    pieces.push({ img: part.img, x: o.px + part.dx, y: o.py + part.dy, vx: dir * (30 + Math.random() * 45) + p.vx * 0.2, vy: -70 - Math.random() * 60, turn: 0, spin: 0, resting: false });
    if (pieces.length > MAX_PIECES) pieces.shift();
    ev.push({ type: "snap", x: o.px + part.dx, y: o.py + part.dy, power: 1 });
  }
  stepPieces(pieces, p, touch, grid, dt, ev);
}

const solid = (grid: Grid, x: number, y: number) => cellAt(grid, Math.floor(x / TILE), Math.floor(y / TILE)) !== T_EMPTY;

function stepPieces(pieces: Piece[], p: Player, touch: Touch, grid: Grid, dt: number, ev: NatureEvent[]) {
  for (const c of pieces) {
    const half = Math.min(c.img.width, c.img.height) / 2;
    if (c.resting) {
      // patearla
      if (Math.abs(p.vx) < 40 || !touches(touch, { x0: c.x - 3, x1: c.x + 3, y0: c.y - half, y1: c.y + half + 1 })) continue;
      Object.assign(c, { resting: false, vx: p.vx * (0.7 + Math.random() * 0.5), vy: -45 - Math.random() * 50 });
      ev.push({ type: "clink", x: c.x, y: c.y, power: 0.4 });
    }
    c.vy += GRAVITY * dt;
    if (solid(grid, c.x + Math.sign(c.vx) * half + c.vx * dt, c.y)) c.vx *= -0.4;
    c.x += c.vx * dt;
    c.spin += Math.abs(c.vx) * dt;
    if (c.spin > 9) {
      c.spin = 0;
      c.turn = (c.turn + 1) % 4;
    }
    const ny = c.y + c.vy * dt;
    if (c.vy > 0 && solid(grid, c.x, ny + half)) {
      c.y = Math.floor((ny + half) / TILE) * TILE - half;
      if (c.vy > 70) ev.push({ type: "clink", x: c.x, y: c.y, power: Math.min(1, c.vy / 300) });
      c.vy *= -0.35;
      c.vx *= 0.6;
      if (Math.abs(c.vy) < 24) {
        // acostada sobre su lado largo
        Object.assign(c, { vx: 0, vy: 0, resting: true, turn: c.img.height > c.img.width ? 1 : 0 });
      }
    } else c.y = ny;
  }
}

export function drawPieces(f: Frame, pieces: Piece[]) {
  const { g } = f;
  for (const c of pieces) {
    const x = Math.round(c.x - f.camX);
    const y = Math.round(c.y - f.camY);
    if (x < -12 || y < -12 || x > f.w + 12 || y > f.h + 12) continue;
    g.save();
    g.translate(x, y);
    g.rotate((c.turn * Math.PI) / 2);
    g.drawImage(c.img, -Math.floor(c.img.width / 2), -Math.floor(c.img.height / 2));
    g.restore();
  }
}
