import { BELT_SPEED, type Gadgets } from "@/game/gadgets";
import { laserState, timeLeft, type Devices } from "@/game/devices";
import { TILE } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { bake, type Sprite } from "@/game/pixelArt";
import type { Frame } from "@/game/props";
import { ASLEEP, WAKING, type Sentinel } from "@/game/sentinels";
import type { Theme } from "@/game/themes";
import type { Chase } from "@/game/chase";
import { drawLoosePart, drawSleepingCrystal } from "@/game/machine/repairDraw";

/** Dibujo y luz de láseres, compuertas, interruptores, cintas, Dormidos y el derrumbe. */

const CIRCUIT = [NEON.ember, NEON.spark, NEON.life, NEON.rose];
const circuit = (n: number) => CIRCUIT[(n - 1) % 4];
const TINT_OF = ["ember", "spark", "life", "rose"] as const;

const dot = (g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export function drawBelts(f: Frame, gd: Gadgets) {
  const x0 = Math.max(0, Math.floor(f.camX / TILE));
  const x1 = Math.min(gd.w - 1, Math.ceil((f.camX + f.w) / TILE));
  const rows = gd.belt.length / gd.w;
  const y0 = Math.max(0, Math.floor(f.camY / TILE));
  const y1 = Math.min(rows - 1, Math.ceil((f.camY + f.h) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const v = gd.belt[ty * gd.w + tx];
      if (!v) continue;
      const x = tx * TILE - f.camX;
      const y = ty * TILE - f.camY;
      dot(f.g, x, y, PAL.hullVoid, TILE, TILE);
      dot(f.g, x, y, PAL.hullEdge, TILE, 1);
      dot(f.g, x, y + 5, PAL.hullLight, TILE, 1);
      const move = Math.floor(f.t * BELT_SPEED * (v === 1 ? -1 : 1));
      for (let i = 0; i < TILE; i++) {
        const k = (((tx * TILE + i - move) % 8) + 8) % 8;
        // flechitas que corren con la cinta
        if (k < 3) dot(f.g, x + i, y + 2, NEON.gold[2]);
        if (k === (v === 1 ? 0 : 2)) dot(f.g, x + i, y + 1, NEON.gold[1], 1, 3);
      }
      dot(f.g, x + 3 + (Math.floor(f.t * 8) % 2), y + 6, PAL.hullEdge, 2, 2);
    }
  }
}

/** Válvula: una rueda sobre un caño. Al tocarla gira; si se cierra sola, desanda la vuelta mientras corre el tiempo (`left`, de 1 a 0). */
function drawValve(g: CanvasRenderingContext2D, x: number, y: number, on: boolean, left: number, t: number, [off, mid, glow, white]: readonly string[]) {
  dot(g, x - 5, y - 2, PAL.metalDark, 11, 2);
  dot(g, x - 1, y - 7, PAL.metalDark, 3, 6);
  dot(g, x - 1, y - 7, PAL.metal, 1, 6);
  const cy = y - 9;
  const spin = left > 0 ? left * Math.PI * 1.5 : on ? 0.6 : 0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dot(g, x + Math.cos(a) * 5, cy + Math.sin(a) * 5, i < 9 ? PAL.rust : PAL.rustLight);
  }
  for (let i = 0; i < 4; i++) for (let k = 2; k < 5; k++) dot(g, x + Math.cos((i * Math.PI) / 2 + spin) * k, cy + Math.sin((i * Math.PI) / 2 + spin) * k, PAL.rustLight);
  dot(g, x - 1, cy - 1, off, 3, 3);
  dot(g, x, cy, on ? white : Math.floor(t * 3) % 2 ? glow : mid);
  if (on) dot(g, x - 1, cy, glow), dot(g, x + 1, cy, glow);
}

export function drawDevices(f: Frame, d: Devices, theme: Theme) {
  const { g, t } = f;
  const [light, base, dark] = theme.skin.gate;
  for (const k of d.gates) {
    const x = k.tx * TILE - f.camX;
    const y = k.ty * TILE - f.camY;
    const w = k.w * TILE;
    const full = k.h * TILE;
    const h = Math.round(full * (1 - k.slide));
    const [, , glow] = circuit(k.channel);
    if (h > 0) {
      if (theme.id === "forest") {
        // raíces trenzadas que se retraen
        for (let j = 0; j < h; j++) for (let r = 0; r < Math.max(2, k.w * 2); r++) dot(g, x + w / 2 + Math.sin(j * 0.22 + r * 2.1) * (w / 2 - 1), y + j, r % 2 ? light : base, 2, 1);
        for (let j = 6; j < h; j += 12) dot(g, x + w / 2 + Math.sin(j * 0.22) * (w / 2 - 1), y + j, glow, 2, 2);
      } else {
        dot(g, x, y, PAL.void, w, h);
        dot(g, x + 1, y, base, w - 2, h);
        dot(g, x + 1, y, light === NEON.ember[2] ? PAL.hullEdge : light, 1, h);
        dot(g, x + w - 2, y, dark, 1, h);
        for (let j = 5; j < h - 2; j += 8) dot(g, x + 2, y + j, dark, w - 4, 2);
        dot(g, x + 1, y + h - 2, glow, w - 2, 1);
      }
    }
    dot(g, x, y - 1, k.open ? circuit(k.channel)[3] : glow, w, 1);
  }
  for (const s of d.switches) {
    const x = Math.round(s.x - f.camX);
    const y = Math.round(s.y - f.camY);
    const [off, mid, glow, white] = circuit(s.channel);
    if (s.kind !== "switch") {
      if (s.kind === "part") drawLoosePart(f, s);
      else drawSleepingCrystal(f, s);
      continue;
    }
    if (s.valve) {
      drawValve(g, x, y, s.on, s.hold > 0 && s.on ? s.left / s.hold : 0, t, [off, mid, glow, white]);
      continue;
    }
    if (theme.id === "forest") {
      // bulbo que se abre
      dot(g, x, y - 6, PAL.mossGlowDark, 1, 6);
      const r = s.on ? 4 : 2;
      for (let j = -r; j <= r; j++) dot(g, x - (r - Math.abs(j)), y - 9 + j, s.on ? (j < 0 ? white : glow) : mid, (r - Math.abs(j)) * 2 + 1, 1);
    } else {
      dot(g, x - 4, y - 2, PAL.hullVoid, 9, 2);
      dot(g, x - 3, y - 10, PAL.hullLight, 7, 8);
      dot(g, x - 3, y - 10, PAL.hullEdge, 7, 1);
      dot(g, x - 2, y - 8, off, 5, 4);
      const on = s.on || Math.floor(t * 3) % 2 === 0;
      dot(g, x - 1, y - 7, s.on ? white : on ? glow : mid, 3, 2);
    }
  }
  for (const l of theme.id === "roof" ? [] : d.lasers) {
    const x = Math.round(l.x - f.camX);
    const y = Math.round(l.y - f.camY);
    const vertical = l.dir === "up" || l.dir === "down";
    const s = l.dir === "down" || l.dir === "right" ? 1 : -1;
    const hot = laserState(l, t) !== "off";
    if (vertical) {
      dot(g, x - 3, s > 0 ? y : y - 3, PAL.hullLight, 7, 3);
      dot(g, x - 1, s > 0 ? y + 2 : y - 4, hot ? NEON.rose[3] : NEON.rose[1], 3, 2);
    } else {
      dot(g, s > 0 ? x : x - 3, y - 3, PAL.hullLight, 3, 7);
      dot(g, s > 0 ? x + 2 : x - 4, y - 1, hot ? NEON.rose[3] : NEON.rose[1], 2, 3);
    }
  }
}

/** Cuánto falta para que una válvula se cierre: puntos sobre la cabeza de b10s, que se van apagando. */
const TIMER_DOTS = 7;
export function drawTimer(f: Frame, d: Devices) {
  const left = timeLeft(d);
  if (left === null) return;
  const n = Math.ceil(left * TIMER_DOTS);
  // al final titila
  if (n <= 2 && Math.floor(f.t * 9) % 2) return;
  const x = Math.round(f.hero.x - f.camX) - TIMER_DOTS;
  const y = Math.round(f.hero.y - f.camY) - 20;
  dot(f.g, x - 2, y - 1, PAL.void, TIMER_DOTS * 2 + 3, 3);
  for (let i = 0; i < TIMER_DOTS; i++) dot(f.g, x + i * 2, y, i < n ? (n <= 2 ? PAL.emberLight : PAL.gold) : PAL.stone);
}

/** En la cima caen de la tapa: primero marcan el lugar con un hormigueo rosa, después el relámpago. */
function drawBolts(f: Frame, d: Devices) {
  for (const l of d.lasers) {
    const state = laserState(l, f.t);
    if (state === "off") continue;
    const x = Math.round(l.x - f.camX);
    const y0 = Math.round(l.y - f.camY);
    const foot = y0 + l.len;
    if (state === "warn") {
      for (let i = 0; i < 7; i++) dot(f.g, x + Math.sin(f.t * 31 + i * 2.1) * 8, foot - 1 - ((f.t * 40 + i * 5) % 14), i % 2 ? NEON.rose[2] : NEON.rose[1], 1, 2);
      dot(f.g, x - 7, foot - 1, NEON.rose[1], 15, 1);
      continue;
    }
    const n = Math.floor(f.t * 20);
    // quiebres cada 7 píxeles, distintos en cada chispazo; el pie cae siempre donde marcó
    const knee = (q: number, k: number) => (q * 7 >= l.len - 7 ? 0 : (((q * 53 + n * 29 + k * 17) % 11) - 5) * (k ? 1.6 : 0.9));
    const at = (row: number, k: number) => knee(Math.floor(row / 7), k) + (knee(Math.floor(row / 7) + 1, k) - knee(Math.floor(row / 7), k)) * ((row % 7) / 7);
    for (const [w, c, k] of [[7, NEON.rose[0], 0], [1, NEON.rose[1], 3], [3, NEON.rose[2], 0], [1, PAL.bone, 0]] as const) {
      for (let row = 0; row < l.len; row++) if (!k || row % 40 < 17) dot(f.g, x + Math.round(at(row, k)) - (w >> 1), y0 + row, c, w, 1);
    }
    for (let i = 0; i < 6; i++) dot(f.g, x + (((n * 7 + i * 5) % 23) - 11), foot - 1 - ((n + i * 3) % 7), NEON.rose[3]);
  }
}

/** Los rayos van por encima de la oscuridad. */
export function drawBeams(f: Frame, d: Devices, theme?: Theme) {
  if (theme?.id === "roof") return drawBolts(f, d);
  for (const l of d.lasers) {
    const state = laserState(l, f.t);
    if (state === "off") continue;
    const vertical = l.dir === "up" || l.dir === "down";
    const s = l.dir === "down" || l.dir === "right" ? 1 : -1;
    const a = (vertical ? l.y : l.x) - (vertical ? f.camY : f.camX);
    const from = Math.min(a, a + s * l.len);
    const c = (vertical ? l.x : l.y) - (vertical ? f.camX : f.camY);
    const bar = (o: number, w: number, color: string, gap = 0) => {
      if (!gap) return vertical ? dot(f.g, c + o, from, color, w, l.len) : dot(f.g, from, c + o, color, l.len, w);
      for (let i = 0; i < l.len; i += gap) vertical ? dot(f.g, c + o, from + i, color, w, 2) : dot(f.g, from + i, c + o, color, 2, w);
    };
    if (state === "warn") {
      if (Math.floor(f.t * 24) % 2) bar(0, 1, NEON.rose[1], 6);
      continue;
    }
    bar(-2, 5, NEON.rose[0]);
    bar(-1, 3, NEON.rose[2]);
    bar(0, 1, Math.floor(f.t * 30) % 2 ? NEON.rose[3] : PAL.bone);
    const end = a + s * l.len;
    for (let i = 0; i < 4; i++) {
      const o = Math.sin(f.t * 40 + i * 2) * 4;
      const back = -s * (1 + ((f.t * 30 + i * 3) % 6));
      if (vertical) dot(f.g, c + o, end + back, NEON.rose[3]);
      else dot(f.g, end + back, c + o, NEON.rose[3]);
    }
  }
}

const SENTINEL = {
  // una caja vieja comida por el musgo; al despertar saca patas y abre el ojo
  sleep: ["...tt..t....", "..tTTttTt...", ".kkkkkkkkkk.", "kRTTrrrrrTuk", "kRrkkkkkkruk", "kTrkkkkkkruk", "krrrrrTTrruk", "kkkkkkkkkkkk", ".tT..t...Tt."],
  wake: ["....tt.t....", ".kkkkkkkkkk.", "kRTTrrrrrTuk", "kRrkkppkkruk", "kTrkkppkkruk", "krrrrrTTrruk", "kkkkkkkkkkkk", ".kk......kk.", "kk........kk"],
  runA: ["....tt.t....", ".kkkkkkkkkk.", "kRTTrrrrrTuk", "kRrkkkppkruk", "kTrkkkppkruk", "krrrrrTTrruk", "kkkkkkkkkkkk", ".kk.kk..kk..", "kk...kk..kk.", "k.....k...k."],
  runB: ["....tt.t....", ".kkkkkkkkkk.", "kRTTrrrrrTuk", "kRrkkkppkruk", "kTrkkkppkruk", "krrrrrTTrruk", "kkkkkkkkkkkk", "..kk.kk.kk..", ".kk.kk...kk.", ".k..k.....k."],
};
let sentinelArt: Record<keyof typeof SENTINEL, Sprite> | null = null;

export function drawSentinels(f: Frame, list: Sentinel[]) {
  if (!list.length) return;
  const colors = { k: PAL.void, r: PAL.rust, R: PAL.rustLight, u: PAL.emberDeep, p: PAL.rose, t: PAL.mossGlow, T: PAL.mossGlowDark };
  sentinelArt ??= Object.fromEntries(Object.entries(SENTINEL).map(([k, rows]) => [k, bake(rows, colors)])) as Record<keyof typeof SENTINEL, Sprite>;
  for (const s of list) {
    const art = s.state === ASLEEP ? sentinelArt.sleep : s.state === WAKING ? sentinelArt.wake : Math.floor(f.t * 12) % 2 ? sentinelArt.runA : sentinelArt.runB;
    const shake = s.state === WAKING ? Math.round(Math.sin(f.t * 60)) : 0;
    const breathe = s.state === ASLEEP && Math.sin(f.t * 1.4 + s.y) > 0.6 ? 1 : 0;
    f.g.drawImage(s.dir === 1 ? art.right : art.left, Math.round(s.x - f.camX - art.w / 2) + shake, Math.round(s.y - f.camY - art.h) + breathe);
    if (s.state === ASLEEP) {
      const k = (f.t * 0.5 + (s.y % 7) / 7) % 1;
      dot(f.g, s.x - f.camX + 5 + k * 4, s.y - f.camY - 12 - k * 8, PAL.mossGlowDark, k > 0.5 ? 2 : 1, 1);
    }
  }
}

export function deviceLights(d: Devices, sentinels: Sentinel[], t: number): Light[] {
  const out: Light[] = [];
  for (const s of d.switches) if (!(s.kind === "part" && s.on)) out.push({ x: s.x, y: s.y - 8, r: s.on ? 40 : 18 + Math.sin(t * 4) * 2, a: s.on ? 0.75 : 0.5, tint: s.kind === "part" ? "gold" : s.kind === "crystal" ? "spark" : TINT_OF[(s.channel - 1) % 4] });
  for (const k of d.gates) if (!k.open) out.push({ x: (k.tx + k.w / 2) * TILE, y: (k.ty + k.h) * TILE - 4, r: 18, a: 0.4, tint: TINT_OF[(k.channel - 1) % 4] });
  for (const l of d.lasers) {
    if (laserState(l, t) !== "on") continue;
    const vertical = l.dir === "up" || l.dir === "down";
    const s = l.dir === "down" || l.dir === "right" ? 1 : -1;
    for (let i = 8; i < l.len; i += 26) out.push({ x: l.x + (vertical ? 0 : s * i), y: l.y + (vertical ? s * i : 0), r: 22, a: 0.6, tint: "rose" });
  }
  for (const s of sentinels) if (s.state !== ASLEEP) out.push({ x: s.x, y: s.y - 6, r: 24, a: 0.65, tint: "rose" });
  return out;
}

/** El derrumbe: todo lo que quedó atrás es fuego, humo y pedazos que caen. */
export function drawChase(f: Frame, c: Chase | null) {
  if (!c) return;
  const edge = c.x - f.camX;
  if (edge < -30) return;
  const { g, t } = f;
  for (let y = 0; y < f.h; y += 3) {
    const wob = Math.sin(y * 0.09 + t * 9) * 6 + Math.sin(y * 0.031 - t * 5) * 9;
    const x = edge + wob;
    if (x <= 0) continue;
    dot(g, 0, y, PAL.void, Math.max(0, x - 16), 3);
    dot(g, x - 16, y, PAL.emberDeep, 9, 3);
    dot(g, x - 8, y, NEON.ember[1], 5, 3);
    dot(g, x - 3, y, NEON.gold[2], 2, 3);
  }
  for (let i = 0; i < 26; i++) {
    const k = (t * (0.7 + (i % 5) * 0.16) + i * 0.37) % 1;
    const x = edge - 10 + Math.sin(i * 7.3) * 34 + k * 26;
    const y = ((i * 53) % f.h) - 20 + k * k * 90;
    dot(g, x, y, i % 3 ? PAL.hullLight : NEON.ember[2], 1 + (i % 3), 1 + (i % 3));
  }
}

export function chaseLights(c: Chase | null, camY: number, h: number): Light[] {
  if (!c) return [];
  return [0.15, 0.5, 0.85].map((k) => ({ x: c.x - 6, y: camY + h * k, r: 80, a: 0.85, tint: "ember" as const }));
}
