import { standings, type Achievement } from "@/game/achievements/list";
import type { Sfx } from "@/game/audio";
import { ease, span } from "@/game/cutKit";
import { drawText, textWidth } from "@/game/font";
import { PAL } from "@/game/palette";
import type { SaveData } from "@/game/save";
import { WORDS, put } from "@/game/texts/words";
import { drawPanel } from "@/game/ui";
import { platform } from "@/platform";

/** Mira la partida cada tanto, anota los logros nuevos, los avisa a la plataforma y muestra el cartel. */

type Host = { save: SaveData; audio: Sfx; persist: () => void; icon: (g: CanvasRenderingContext2D, a: Achievement, x: number, y: number) => void };

const EVERY = 1.5;
const SHOWS = 4.2;
/** De una partida vieja pueden salir muchos juntos: más que esto va en un solo cartel. */
const MANY = 3;

export function createTracker({ save, audio, persist, icon }: Host) {
  let wait = 0;
  let age = 0;
  const queue: { title: string; text: string; of?: Achievement }[] = [];

  function check() {
    const fresh = standings(save).filter((a) => a.won && !save.achievements.includes(a.id));
    if (!fresh.length) return;
    save.achievements.push(...fresh.map((a) => a.id));
    fresh.forEach((a) => platform.unlock(a.id));
    persist();
    if (platform.showsUnlocks) return;
    if (fresh.length > MANY) queue.push({ title: WORDS.menu.achievements, text: put(WORDS.play.achievedMany, { n: fresh.length }), of: fresh[0] });
    else queue.push(...fresh.map((a) => ({ title: WORDS.play.achieved, text: a.name, of: a })));
  }

  // la plataforma puede no haberse enterado: jugó sin conexión, o ganó en la demo
  save.achievements.forEach((id) => platform.unlock(id));

  function step(dt: number) {
    wait -= dt;
    if (wait <= 0) {
      wait = EVERY;
      check();
    }
    if (!queue.length) return;
    if (!age) audio.chime(1);
    age += dt;
    if (age < SHOWS) return;
    queue.shift();
    age = 0;
  }

  /** Sube desde abajo, en el medio: no tapa la barra de luz ni los botones táctiles. */
  function draw(g: CanvasRenderingContext2D, w: number, h: number) {
    const [top] = queue;
    if (!top || !age) return;
    const wide = Math.max(textWidth(top.text), textWidth(top.title)) + 42;
    const up = ease(span(age, 0, 0.35)) * (1 - ease(span(age, SHOWS - 0.35, SHOWS)));
    const r = { x: Math.round(w / 2 - wide / 2), y: Math.round(h - up * 32), w: wide, h: 26 };
    drawPanel(g, r, PAL.gold);
    if (top.of) icon(g, top.of, r.x + 3, r.y + 3);
    drawText(g, top.title, r.x + 32, r.y + 6, PAL.ash);
    drawText(g, top.text, r.x + 32, r.y + 15, PAL.gold);
  }

  return { step, draw };
}
