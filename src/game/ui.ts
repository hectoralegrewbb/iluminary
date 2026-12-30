import { LINE_H, drawText, drawTextCentered, drawTicking, textWidth, wrapText } from "@/game/font";
import type { Stick, TouchZone } from "@/game/input";
import { keptCanvas } from "@/game/keptCanvas";
import { PAL } from "@/game/palette";
import { WORDS, put } from "@/game/texts/words";

/** Interfaz en pixel art: paneles, menús, HUD y controles táctiles, todo en el canvas lógico. */

export type Rect = { x: number; y: number; w: number; h: number };
export type MenuItem = { label: string; value?: string; disabled?: boolean; run: () => void };
/** `scroll`: no elige, corre la lista hasta ese renglón. */
export type Hit = Rect & { index: number; scroll?: boolean };
export const MENU_ROW = 14;

function px(g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawPanel(g: CanvasRenderingContext2D, r: Rect, accent: string = PAL.stoneLight) {
  px(g, r.x + 1, r.y + 1, PAL.void, r.w - 2, r.h - 2);
  px(g, r.x + 1, r.y, accent, r.w - 2, 1);
  px(g, r.x + 1, r.y + r.h - 1, PAL.stoneDark, r.w - 2, 1);
  px(g, r.x, r.y + 1, PAL.stone, 1, r.h - 2);
  px(g, r.x + r.w - 1, r.y + 1, PAL.stoneDark, 1, r.h - 2);
  px(g, r.x + 2, r.y + 2, PAL.night, r.w - 4, 1);
}

export function inRect(p: { x: number; y: number }, r: Rect) {
  return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
}

/**
 * Dibuja un menú vertical centrado y devuelve las zonas tocables de cada ítem. Si no entran todos, muestra
 * los que rodean al elegido y una flecha en cada punta donde sigue.
 */
export function drawMenu(
  g: CanvasRenderingContext2D,
  items: MenuItem[],
  selected: number,
  cx: number,
  y: number,
  t: number,
  width = 120,
  rows = items.length,
): Hit[] {
  const hits: Hit[] = [];
  const left = Math.round(cx - width / 2);
  const cut = rows < items.length;
  // las dos flechas ocupan un renglón cada una
  const shown = cut ? Math.max(1, rows - 2) : items.length;
  const from = cut ? Math.max(0, Math.min(items.length - shown, selected - Math.floor(shown / 2))) : 0;
  const arrow = (row: number, dir: -1 | 1, index: number) => {
    const r = { x: left, y: y + row * MENU_ROW, w: width, h: MENU_ROW - 2 };
    hits.push({ ...r, index, scroll: true });
    for (let k = 0; k < 4; k++) px(g, cx - k, r.y + 6 - dir * (k - 1), PAL.emberLight, k * 2 + 1);
  };
  if (from > 0) arrow(0, -1, Math.max(0, from - 1));
  if (from + shown < items.length) arrow(shown + 1, 1, Math.min(items.length - 1, from + shown));
  items.slice(from, from + shown).forEach((item, k) => {
    const i = from + k;
    const ry = y + (k + (cut ? 1 : 0)) * MENU_ROW;
    const r = { x: left, y: ry, w: width, h: MENU_ROW - 2, index: i };
    hits.push(r);
    const sel = i === selected;
    if (sel) {
      px(g, r.x, r.y, PAL.emberDeep, r.w, r.h);
      px(g, r.x, r.y, PAL.ember, 2, r.h);
      const bob = Math.floor(t * 6) % 2;
      drawText(g, ">", r.x + 5 + bob, r.y + 3, PAL.emberHot);
    }
    const color = item.disabled ? PAL.ashDark : sel ? PAL.emberHot : PAL.bone;
    drawText(g, item.label, r.x + 13, r.y + 3, color);
    if (item.value) {
      drawText(g, item.value, r.x + r.w - 6 - textWidth(item.value), r.y + 3, sel ? PAL.gold : PAL.ash);
    }
  });
  return hits;
}

export function drawTitle(g: CanvasRenderingContext2D, cx: number, y: number, t: number) {
  const text = "ILUMINARY";
  const s = 3;
  const w = textWidth(text, s);
  const x = Math.round(cx - w / 2);
  drawText(g, text, x + 1, y + 2, PAL.emberDeep, s);
  drawText(g, text, x, y + 1, PAL.emberDark, s);
  drawText(g, text, x, y, PAL.emberLight, s);
  const sweep = ((t * 60) % (w + 40)) - 20;
  g.save();
  g.beginPath();
  g.rect(x + sweep, y, 6, 5 * s);
  g.clip();
  drawText(g, text, x, y, PAL.emberHot, s);
  g.restore();
}

export type HudState = {
  level: number;
  total: number;
  name: string;
  life: number;
  lifeTotal: number;
  brasa: number;
  dashReady: boolean;
  sparks: boolean[];
  time: number;
};

export function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const d = Math.floor((sec * 10) % 10);
  return `${m}:${s.toString().padStart(2, "0")}.${d}`;
}

export function drawHud(g: CanvasRenderingContext2D, w: number, hud: HudState, t: number): Rect {
  drawText(g, hud.level ? `${hud.level}/${hud.total} ${hud.name}` : `Prueba: ${hud.name}`, 6, 6, PAL.ash, 1, PAL.void);
  const segs = 12;
  const lit = Math.ceil(hud.brasa * segs);
  const low = hud.brasa < 0.3;
  for (let i = 0; i < segs; i++) {
    const on = i < lit;
    let c: string = on ? (i > segs * 0.66 ? PAL.emberHot : i > segs * 0.33 ? PAL.emberLight : PAL.ember) : PAL.stoneDark;
    if (on && low) c = Math.floor(t * 10) % 2 ? PAL.rose : PAL.ember;
    px(g, 6 + i * 4, 15, PAL.void, 4, 5);
    px(g, 7 + i * 4, 16, c, 3, 3);
  }
  const dx = 6 + segs * 4 + 4;
  const dc = hud.dashReady ? PAL.sparkLight : PAL.stoneDark;
  px(g, dx + 2, 14, dc, 1, 1);
  px(g, dx + 1, 15, dc, 3, 1);
  px(g, dx, 16, dc, 5, 1);
  px(g, dx + 1, 17, dc, 3, 1);
  px(g, dx + 2, 18, dc, 1, 1);

  const pause: Rect = { x: w - 20, y: 2, w: 18, h: 18 };
  px(g, pause.x + 6, pause.y + 5, PAL.bone, 2, 8);
  px(g, pause.x + 10, pause.y + 5, PAL.bone, 2, 8);
  // arriba hay lugares donde no crece nada: ahí no se cuenta
  const att = hud.lifeTotal ? put(WORDS.play.life, { n: `${hud.life}/${hud.lifeTotal}` }) : "";
  drawText(g, att, w - 24 - textWidth(att), 6, PAL.leaf, 1, PAL.void);
  hud.sparks.forEach((got, i) => {
    const sx = w - 24 - 3 * 7 + i * 7;
    const c = got ? PAL.firefly : PAL.stoneDark;
    px(g, sx + 2, 14, c);
    px(g, sx + 1, 15, c, 3, 1);
    px(g, sx + 2, 16, c);
  });
  const time = formatTime(hud.time);
  drawTicking(g, time, w - 24 - textWidth(time), 20, PAL.ashDark);
  return pause;
}

export function drawHint(g: CanvasRenderingContext2D, w: number, text: string, alpha: number) {
  if (alpha <= 0) return;
  const maxW = Math.min(w - 24, 220);
  const lines = wrapText(text, maxW - 12);
  const h = lines.length * LINE_H + 8;
  const r = { x: Math.round(w / 2 - maxW / 2), y: 30, w: maxW, h };
  if (alpha < 1 && Math.floor(alpha * 20) % 2 === 0) return;
  drawPanel(g, r, PAL.ember);
  lines.forEach((line, i) => drawTextCentered(g, line, w / 2, r.y + 5 + i * LINE_H, PAL.bone));
}

const circles = new Map<string, HTMLCanvasElement>();

function circle(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string, ring = false) {
  const key = `${r}${c}${ring}`;
  let img = circles.get(key);
  if (!img) {
    img = keptCanvas();
    img.width = img.height = r * 2 + 1;
    const own = img.getContext("2d")!;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = x * x + y * y;
        if (d > r * r + r * 0.6 || (ring && d < (r - 1.4) * (r - 1.4))) continue;
        px(own, r + x, r + y, c);
      }
    }
    circles.set(key, img);
  }
  g.drawImage(img, Math.round(cx) - r, Math.round(cy) - r);
}

export type TouchLayout = { zones: TouchZone[]; stickArea: Rect; jump: Rect; dash: Rect };

/**
 * Diámetro de los botones, como parte del lado corto del teléfono. No se usa la densidad que informa el
 * navegador: con el zoom de Android o el modo escritorio da la mitad y los botones quedan chiquitos.
 */
const JUMP_PART = 0.235;
const DASH_PART = 0.2;
/** Lado corto de un teléfono acostado, según el largo: las barras del navegador le comen alto a la pantalla. */
const PHONE_ASPECT = 0.45;

/** Zonas táctiles en coordenadas lógicas. La zona de toque es más grande que el botón. */
export function touchLayout(w: number, h: number, safeBottom: number, screenW = w): TouchLayout {
  const short = h > w ? w : Math.max(h, screenW * PHONE_ASPECT);
  // en pantallas muy bajas mandan los topes, para no tapar el juego
  const fit = (part: number, top: number) => Math.round(Math.min(short * part, h * top));
  const big = fit(JUMP_PART, 0.36);
  const small = fit(DASH_PART, 0.31);
  const by = h - safeBottom - big - (h > 300 ? 18 : 4);
  const jump = { x: w - big - 6, y: by, w: big, h: big };
  const dash = { x: jump.x - small - 5, y: by + big - small - Math.round(big * 0.28), w: small, h: small };
  const zones: TouchZone[] = [
    { action: "jump", x: jump.x - 8, y: jump.y - 10, w: w - jump.x + 8, h: h - jump.y + 10 },
    { action: "dash", x: dash.x - 10, y: dash.y - 12, w: jump.x - 8 - (dash.x - 10), h: h - dash.y + 12 },
  ];
  return { zones, stickArea: { x: 0, y: 24, w: Math.floor(w * 0.5), h: h - 24 }, jump, dash };
}

export function drawTouch(g: CanvasRenderingContext2D, lay: TouchLayout, stick: Stick, jumpHeld: boolean, dashHeld: boolean, dashReady: boolean) {
  const j = lay.jump;
  const d = lay.dash;
  // el relleno es transparente: son grandes y atrás se sigue viendo el nivel
  const knob = (r: Rect, label: string, held: boolean, fill: [string, string], edge: string, ink: string) => {
    const [cx, cy, radius] = [r.x + r.w / 2, r.y + r.h / 2, Math.floor(r.w / 2) - 1];
    g.globalAlpha = held ? 0.8 : 0.42;
    circle(g, cx, cy, radius, held ? fill[1] : fill[0]);
    g.globalAlpha = 0.85;
    circle(g, cx, cy, radius, edge, true);
    const s = textWidth(label, 2) < r.w - 10 ? 2 : 1;
    drawTextCentered(g, label, cx, cy - (s === 2 ? 5 : 2), ink, s);
  };
  knob(j, WORDS.play.jumpButton, jumpHeld, [PAL.emberDeep, PAL.ember], PAL.emberLight, PAL.emberHot);
  knob(d, WORDS.play.lightButton, dashHeld, [PAL.sparkDark, PAL.spark], dashReady ? PAL.sparkLight : PAL.stone, dashReady ? PAL.bone : PAL.ashDark);
  g.globalAlpha = 1;
  drawStick(g, stick);
}

/** Un botón redondo suelto, con los colores de la luz. */
export function drawKnob(g: CanvasRenderingContext2D, r: Rect, label: string, held: boolean) {
  const [cx, cy, radius] = [Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2), Math.floor(r.w / 2) - 1];
  g.globalAlpha = held ? 0.8 : 0.42;
  circle(g, cx, cy, radius, held ? PAL.spark : PAL.sparkDark);
  g.globalAlpha = 0.85;
  circle(g, cx, cy, radius, PAL.sparkLight, true);
  drawTextCentered(g, label, cx, cy - 2, PAL.bone);
  g.globalAlpha = 1;
}

/** La palanca flotante, donde se apoyó el dedo. */
export function drawStick(g: CanvasRenderingContext2D, stick: Stick) {
  if (!stick.active) return;
  g.globalAlpha = 0.75;
  circle(g, stick.ox, stick.oy, 16, PAL.stone, true);
  const dx = Math.max(-14, Math.min(14, stick.x - stick.ox));
  const dy = Math.max(-14, Math.min(14, stick.y - stick.oy));
  circle(g, stick.ox + dx, stick.oy + dy, 6, PAL.stoneLight);
  g.globalAlpha = 1;
}
