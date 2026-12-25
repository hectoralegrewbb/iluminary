import { allSwitched } from "@/game/devices";
import { backdropOf } from "@/game/themes/backdrops";
import type { Fx } from "@/game/fx";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import { PAL } from "@/game/palette";
import type { HeroPose, Sprite, SpriteBank } from "@/game/sprites";
import { T_SPIKE, T_THORN, TILE } from "@/game/levelTypes";
import { GOAL_TIME, type Stage } from "@/game/stage";

/** Dibujo del mundo en la resolución lógica. Todo en coordenadas enteras. */

export type View = {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  camX: number;
  camY: number;
  t: number;
  sprites: SpriteBank;
};

export type Ghost = { x: number; y: number; life: number; facing: 1 | -1 };

export type HeroLook = { sx: number; sy: number; blink: boolean; dashing: boolean; flicker: boolean; /** Mira arriba (-1), adelante o abajo (1). */ gaze: number };

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

export function drawBackground(v: View, stage: Stage) {
  const { g } = v;
  g.fillStyle = PAL.void;
  g.fillRect(0, 0, v.w, v.h);
  for (const [img, f] of [
    [stage.bgFar, 0.35],
    [stage.bgNear, 0.65],
  ] as const) {
    const x = -Math.round(v.camX * f);
    const y = Math.round(v.h - img.height + (stage.pxH - v.h - v.camY) * f);
    // en el juego una copia alcanza; el editor puede mostrar más que la pantalla
    for (let i = x > 0 ? x - img.width : x; i < v.w; i += img.width) {
      if (y > 0) g.drawImage(img, 0, 0, img.width, 1, i, 0, img.width, y);
      g.drawImage(img, i, y);
    }
  }
  const live = backdropOf(stage.def).live;
  if (!live) return;
  const f = 0.35;
  const tall = stage.bgFar.height;
  const top = Math.round(v.h - tall + (stage.pxH - v.h - v.camY) * f);
  live({ g, far: Math.round(v.camX * f), near: Math.round(v.camX * 0.65), top, tall, w: v.w, h: v.h, t: stage.t, hero: { x: stage.hero.x - v.camX, y: stage.hero.y - v.camY }, powered: allSwitched(stage.devices) });
}

export function drawTerrain(v: View, stage: Stage) {
  v.g.drawImage(stage.tiles, -v.camX, -v.camY);
}

export function drawMovers(v: View, stage: Stage) {
  const { g } = v;
  for (const m of stage.movers) {
    const x = Math.round(m.x - v.camX);
    const y = Math.round(m.y - v.camY);
    const [top, mid, low] = stage.theme.skin.mover;
    px(g, x, y, top, m.w, 1);
    px(g, x, y + 1, mid, m.w, 2);
    px(g, x, y + 3, low, m.w, 3);
    px(g, x, y + 6, PAL.void, m.w, 1);
    px(g, x, y + 1, PAL.void, 1, 6);
    px(g, x + m.w - 1, y + 1, PAL.void, 1, 6);
    const rune = Math.floor(v.t * 6) % 2 ? PAL.sparkLight : PAL.emberHot;
    px(g, x + Math.floor(m.w / 2) - 1, y + 3, rune, 2, 2);
  }
}

export function drawCrystals(v: View, stage: Stage) {
  const { g } = v;
  for (const c of stage.crystals) {
    if (c.energy <= 0) continue;
    if (c.energy < 0.2 && Math.sin(c.flicker) > 0.3) continue;
    const x = Math.round(c.x - v.camX);
    const y = Math.round(c.y - v.camY);
    px(g, x, y, PAL.bone, c.w, 1);
    px(g, x, y + 1, PAL.sparkLight, c.w, 1);
    px(g, x, y + 2, PAL.spark, c.w, 1);
    px(g, x, y + 3, PAL.sparkDark, c.w, 1);
    for (let i = 2; i < c.w; i += 5) px(g, x + i, y + 4, PAL.sparkDark, 1, 1 + ((i + Math.floor(v.t * 4)) % 2));
  }
}

/** Contorno punteado de los cristales apagados: se ve aun en la oscuridad. */
export function drawCrystalGhosts(v: View, stage: Stage) {
  const { g } = v;
  for (const c of stage.crystals) {
    if (c.energy > 0) continue;
    const x = Math.round(c.x - v.camX);
    const y = Math.round(c.y - v.camY);
    for (let i = 0; i < c.w; i += 2) px(g, x + i, y + ((i / 2) % 2 ? 1 : 0), PAL.sparkDark);
  }
}

/** Balizas: dos píxeles ámbar en el borde donde se cae después de un hueco. */
export function drawBeacons(v: View, stage: Stage) {
  for (const b of stage.beacons) {
    const x = b.x - v.camX;
    const y = b.y - v.camY;
    if (x < -4 || y < -4 || x > v.w + 4 || y > v.h + 4) continue;
    const [on, off, base] = stage.theme.skin.beacon;
    px(v.g, x, y - 2, Math.sin(v.t * 1.8 + b.x) > -0.4 ? on : off, 2, 1);
    px(v.g, x, y - 1, base, 2, 1);
  }
}

export function drawCheckpoints(v: View, stage: Stage) {
  const { g, sprites } = v;
  for (const c of stage.checkpoints) {
    const s = sprites.lamps[stage.theme.lamp][c.on ? 1 : 0];
    const x = Math.round(c.x - s.w / 2 - v.camX);
    const y = Math.round(c.y - s.h - v.camY);
    g.drawImage(s.right, x, y);
    if (stage.theme.lamp === "battery") {
      // un brillo que sube por las celdas
      if (c.on) px(g, x + 2, y + s.h - 5 - Math.floor((v.t * 9) % 9), PAL.bone, 7, 1);
      continue;
    }
    if (stage.theme.lamp === "lamp" && c.on && Math.sin(v.t * 9 + c.x) > 0.7) px(g, x + 3 + (Math.floor(v.t * 5) % 2), y - 1 - Math.floor((v.t * 8) % 3), PAL.emberHot);
  }
}

/** Luciérnagas: las que esperan titilan solas, las encontradas siguen al robot. */
export function drawFireflies(v: View, stage: Stage) {
  const { g, sprites } = v;
  for (const f of stage.sparks) {
    const frame: Sprite = sprites.firefly[Math.floor(v.t * (f.taken ? 9 : 4) + f.bob) % 2];
    const x = Math.round(f.x - 1 - v.camX);
    const y = Math.round(f.y - 1 - v.camY);
    g.globalAlpha = !f.taken && f.had ? 0.5 : 1;
    g.drawImage(frame.right, x, y);
    g.globalAlpha = 1;
  }
}

/** Chispas de los cables pelados: avisan dónde están aunque esté oscuro. */
export function drawCableSparks(v: View, stage: Stage) {
  const { g } = v;
  const tx0 = Math.max(0, Math.floor(v.camX / TILE));
  const tx1 = Math.min(stage.grid.w - 1, Math.ceil((v.camX + v.w) / TILE));
  const ty0 = Math.max(0, Math.floor(v.camY / TILE));
  const ty1 = Math.min(stage.grid.h - 1, Math.ceil((v.camY + v.h) / TILE));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const c = stage.grid.cells[ty * stage.grid.w + tx];
      if (c !== T_SPIKE && c !== T_THORN) continue;
      const beat = Math.sin(v.t * 13 + tx * 1.7 + ty * 3.1);
      if (beat < 0.75) continue;
      const x = tx * TILE + 1 + ((tx * 5 + Math.floor(v.t * 20)) % 6) - v.camX;
      const y = ty * TILE + (c === T_SPIKE ? 2 : 1 + ((ty + Math.floor(v.t * 17)) % 6)) - v.camY;
      px(g, x, y, stage.theme.spark);
      px(g, x + 1, y - 1, PAL.bone);
    }
  }
}

/** Luz de los cables: un parpadeo celeste cuando chispean. */
export function cableLights(stage: Stage, t: number, camX: number, camY: number, w: number, h: number) {
  const out: { x: number; y: number; r: number; a: number; tint: "spark" | "rose" }[] = [];
  const tx0 = Math.max(0, Math.floor(camX / TILE) - 2);
  const tx1 = Math.min(stage.grid.w - 1, Math.ceil((camX + w) / TILE) + 2);
  const ty0 = Math.max(0, Math.floor(camY / TILE) - 2);
  const ty1 = Math.min(stage.grid.h - 1, Math.ceil((camY + h) / TILE) + 2);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const c = stage.grid.cells[ty * stage.grid.w + tx];
      if (c !== T_SPIKE && c !== T_THORN) continue;
      if (Math.sin(t * 13 + tx * 1.7 + ty * 3.1) < 0.75) continue;
      out.push({ x: tx * TILE + 4, y: ty * TILE + 4, r: 14, a: 0.5, tint: stage.theme.id === "ruins" ? "spark" : "rose" });
    }
  }
  return out;
}

export function drawPortal(v: View, stage: Stage) {
  const { g } = v;
  const cx = Math.round(stage.goal.x - v.camX);
  const cy = Math.round(stage.goal.y - v.camY);
  const fill = stage.charge / GOAL_TIME;
  px(g, cx - 7, cy + 9, PAL.stoneLight, 14, 1);
  px(g, cx - 8, cy + 10, PAL.stone, 16, 2);
  px(g, cx - 2, cy - 2, PAL.void, 5, 5);
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const r = 7 + (i % 2 === 0 ? 0 : 0.6);
    const x = cx + Math.round(Math.cos(a) * r);
    const y = cy + Math.round(Math.sin(a) * r);
    const lit = i / steps < fill;
    const spin = (i + Math.floor(v.t * 14)) % 7 === 0;
    px(g, x, y, lit ? (spin ? PAL.emberHot : PAL.gold) : spin ? PAL.bone : i % 3 ? PAL.spark : PAL.sparkLight);
  }
  for (let k = 0; k < 3; k++) {
    const a = v.t * (2 + k) + k * 2;
    px(g, cx + Math.round(Math.cos(a) * (2 + k)), cy + Math.round(Math.sin(a) * (2 + k)), PAL.sparkLight);
  }
}

function poseFor(p: Player, look: HeroLook): HeroPose {
  if (look.dashing) return "jump";
  if (!p.grounded) return p.vy < -20 ? "jump" : "fall";
  if (Math.abs(p.vx) > 12) {
    const f = Math.floor(p.anim) % 4;
    return f === 0 ? "runA" : f === 2 ? "runC" : "runB";
  }
  if (look.gaze) return look.gaze < 0 ? "up" : "down";
  return look.blink ? "blink" : "idle";
}

export function drawGhosts(v: View, ghosts: Ghost[]) {
  const { g, sprites } = v;
  for (const gh of ghosts) {
    const s = sprites.hero.jump;
    g.globalAlpha = Math.max(0, gh.life / 0.22) * 0.55;
    g.drawImage(gh.facing === 1 ? s.right : s.left, Math.round(gh.x - 1 - v.camX), Math.round(gh.y + HERO_H - s.h - v.camY));
  }
  g.globalAlpha = 1;
}

/** `sink` lo baja lo que cede la viga que pisa. */
export function drawHero(v: View, p: Player, look: HeroLook, sink = 0) {
  if (look.flicker && Math.floor(v.t * 20) % 2 === 0) return;
  const { g, sprites } = v;
  const s = sprites.hero[poseFor(p, look)];
  const img = p.facing === 1 ? s.right : s.left;
  const w = Math.max(6, Math.round(s.w * look.sx));
  const h = Math.max(8, Math.round(s.h * look.sy));
  const feetX = Math.round(p.x + HERO_W / 2 - v.camX);
  const feetY = Math.round(p.y + HERO_H - v.camY) + sink;
  g.drawImage(img, feetX - Math.round(w / 2), feetY - h, w, h);
  if (p.sliding) {
    const wx = p.wallL ? feetX - 5 : feetX + 4;
    px(g, wx, feetY - 9 + (Math.floor(v.t * 20) % 3), PAL.emberLight);
  }
}

export function drawParticles(v: View, fx: Fx) {
  const { g } = v;
  for (const p of fx.particles) {
    const k = p.life / p.max;
    if (k < 0.25 && Math.floor(p.life * 40) % 2 === 0) continue;
    px(g, p.x - v.camX, p.y - v.camY, p.color, p.size, p.size);
  }
}

/** Polvo y luciérnagas que viven por encima de la oscuridad, para que el vacío no se sienta muerto. */
export function drawMotes(v: View, seed: number, colors: [string, string, string]) {
  const { g } = v;
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 97 + seed * 13) % 509) / 509;
    const sy = ((i * 53 + seed * 31) % 467) / 467;
    const x = Math.round(((sx * (v.w + 40) + v.t * (3 + (i % 4)) - v.camX * 0.2) % (v.w + 40) + v.w + 40) % (v.w + 40)) - 20;
    const y = Math.round(((sy * v.h + Math.sin(v.t * 0.7 + i) * 6 - v.camY * 0.2) % v.h + v.h) % v.h);
    const on = Math.sin(v.t * (1.2 + (i % 5) * 0.3) + i) > 0.2;
    if (on) px(g, x, y, colors[i % 6 === 0 ? 0 : i % 4 === 0 ? 1 : 2]);
  }
}
