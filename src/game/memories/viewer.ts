import type { Sfx } from "@/game/audio";
import { fade, span, type G } from "@/game/cutKit";
import { dot } from "@/game/decor/kit";
import { LINE_H, drawText, drawTextCentered, textWidth, wrapText } from "@/game/font";
import type { Input } from "@/game/input";
import { MEMORIES, textOf, type Memory } from "@/game/memories";
import { STAGE_H, STAGE_W, type Hand, type Play } from "@/game/memories/kit";
import { MEMORY_WORDS } from "@/game/memories/texts";
import { discNumber } from "@/game/logbook/places";
import { NEON, PAL } from "@/game/palette";
import { drawKnob, drawStick, inRect, type Rect } from "@/game/ui";
import type { SpriteBank } from "@/game/sprites";
import { put } from "@/game/texts/words";

/** Pasa una memoria en la pantalla de la laptop: lo que cuenta antes, el juego y cómo terminó. */

type Host = { audio: Sfx; touch: () => boolean; /** La terminó. */ done: (n: number) => void; close: () => void };
type Phase = "open" | "play" | "end";
const TYPE = 34;

export function createViewer(host: Host) {
  let n = 0;
  let mem: Memory | null = null;
  let play: Play | null = null;
  let phase: Phase = "open";
  let age = 0;
  let t = 0;
  let said = 0;
  let last: string[] = [];
  let off = { x: 0, y: 0 };
  let exit: Rect = { x: 0, y: 0, w: 0, h: 0 };
  let controls: Input | null = null;
  let gripped = false;

  function open(which: number) {
    const m = MEMORIES[which];
    if (!m) return false;
    n = which;
    mem = m;
    play = null;
    phase = "open";
    age = 0;
    said = 0;
    host.audio.tube();
    return true;
  }

  const lines = () => (phase === "end" || !mem ? last : [textOf(mem).open]);
  /** Cuándo está todo escrito, con una pausa entre renglón y renglón. */
  const written = () => lines().reduce((s, l) => s + l.length / TYPE + 0.9, 0) + (phase === "open" ? 1.1 : 0.6);

  function step(input: Input, dt: number) {
    t += dt;
    age += dt;
    controls = input;
    // volando, apoyar el dedo es a la vez agarrar la palanca y tocar
    const grip = input.stick.active && !gripped;
    gripped = input.stick.active;
    const raw = input.taps[0] ?? (grip ? { x: input.stick.ox, y: input.stick.oy } : undefined);
    const tap = raw ? { x: raw.x - off.x, y: raw.y - off.y } : null;
    if (input.pressed("back") || (raw && inRect(raw, exit))) {
      host.audio.ui();
      return host.close();
    }
    if (phase === "play" && play) {
      const hand: Hand = { pressed: input.pressed, held: input.held, tap: tap && tap.y >= 0 && tap.y < STAGE_H ? tap : null };
      play.step(hand, dt);
      const end = play.ending();
      if (!end) return;
      last = end;
      phase = "end";
      age = 0;
      said = 0;
      host.done(n);
      return;
    }
    const chars = Math.floor(age * 9);
    if (chars > said && age < written() - 0.9) host.audio.ui();
    said = chars;
    if (age < 0.4 || !(input.pressed("confirm") || input.pressed("jump") || tap)) return;
    // el primer toque completa lo que se está escribiendo; el segundo sigue
    if (age < written()) return void (age = written());
    host.audio.confirm();
    if (phase === "end") return host.close();
    phase = "play";
    age = 0;
    play = mem!.create({ audio: host.audio, touch: host.touch });
  }

  function drawPage(g: G) {
    if (!mem) return;
    const T = textOf(mem);
    dot(g, 0, 0, PAL.night, STAGE_W, STAGE_H);
    const start = phase === "open";
    if (start) {
      drawTextCentered(g, T.title, STAGE_W / 2, 24, PAL.gold, 2);
      drawTextCentered(g, T.who, STAGE_W / 2, 42, PAL.ash);
    }
    let y = start ? 62 : 34;
    let clock = age - (start ? 1.1 : 0.6);
    for (const l of lines()) {
      const shown = Math.max(0, Math.floor(clock * TYPE));
      clock -= l.length / TYPE + 0.9;
      let left = shown;
      for (const r of wrapText(l, 200)) {
        drawText(g, r.slice(0, Math.max(0, left)), 28, y, PAL.bone);
        left -= r.length + 1;
        y += LINE_H + 1;
      }
      y += 7;
    }
    if (age < written()) return;
    if (start) wrapText(host.touch() ? T.howTouch : T.how, 220).forEach((r, i) => drawTextCentered(g, r, STAGE_W / 2, 114 + i * LINE_H, PAL.sparkLight));
    if (Math.floor(t * 1.6) % 2) drawTextCentered(g, `${MEMORY_WORDS.next} >`, STAGE_W / 2, 136, PAL.gold);
  }

  function draw(g: G, w: number, h: number, sprites: SpriteBank) {
    dot(g, 0, 0, PAL.void, w, h);
    off = { x: Math.round((w - STAGE_W) / 2), y: Math.round((h - STAGE_H) / 2) + 3 };
    // el marco de la pantalla, con la luz de b10s de un lado
    dot(g, off.x - 3, off.y - 3, NEON.spark[0], STAGE_W + 6, STAGE_H + 6);
    dot(g, off.x - 1, off.y - 1, PAL.void, STAGE_W + 2, STAGE_H + 2);
    g.save();
    g.beginPath();
    g.rect(off.x, off.y, STAGE_W, STAGE_H);
    g.clip();
    g.translate(off.x, off.y);
    if (phase === "play" && play) play.draw(g, sprites);
    else drawPage(g);
    fade(g, STAGE_W, STAGE_H, 1 - span(age, 0, 0.5));
    // grabado hace mucho: una raya que baja, y las esquinas gastadas
    g.globalAlpha = 0.05;
    dot(g, 0, (t * 26) % (STAGE_H + 30) - 15, PAL.bone, STAGE_W, 9);
    g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) for (const y of [i, STAGE_H - 1 - i]) for (const x of [0, STAGE_W - 4 + i]) dot(g, x, y, PAL.void, 4 - i, 1);
    g.restore();
    const top = off.y - 11;
    drawText(g, put(MEMORY_WORDS.tag, { n: discNumber(n) }), off.x, top, PAL.sparkLight);
    const out = host.touch() ? MEMORY_WORDS.leaveTouch : MEMORY_WORDS.leave;
    const ow = textWidth(out);
    drawText(g, out, off.x + STAGE_W - ow, top, PAL.stoneEdge);
    exit = { x: off.x + STAGE_W - ow - 8, y: top - 8, w: ow + 14, h: 18 };
    if (phase !== "play" || !play?.flies || !controls) return;
    const size = Math.round(Math.min(w, h) * 0.22);
    const knob = { x: w - size - 8, y: h - size - 10, w: size, h: size };
    controls.setZones([{ action: "back", ...exit }, ...(play.button ? [{ action: "dash" as const, ...knob }] : [])], { x: 0, y: 0, w, h });
    if (!host.touch()) return;
    drawStick(g, controls.stick);
    if (play.button) drawKnob(g, knob, play.button, controls.held("dash"));
  }

  /** Lo que suena mientras se mira. */
  const song = () => (phase !== "open" && play?.song?.()) || mem!.song;

  return { open, step, draw, song };
}
