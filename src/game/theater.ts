import type { Sfx } from "@/game/audio";
import type { CutId } from "@/game/campaign";
import { CUTSCENES } from "@/game/cutscenes";
import { ACTS, TIMES } from "@/game/finale/acts";
import { drawFinale } from "@/game/finale/finaleDraw";
import type { Ending } from "@/game/finale/outcome";
import type { SpriteBank } from "@/game/sprites";
import type { Input } from "@/game/input";
import { createViewer } from "@/game/memories/viewer";
import { drawEnding, drawIntro } from "@/game/story";

/** Lo que pasa afuera de los niveles: la introducción, las escenas de paso, los finales y las memorias. */

type Show = { kind: "intro" } | { kind: "cut"; id: Exclude<CutId, "sky"> } | { kind: "finale"; ending: Ending } | { kind: "credits"; ending: Ending } | { kind: "memory"; n: number };

type Host = {
  audio: Sfx;
  /** A dónde se va cuando termina cada cosa. */
  firstLevel: () => void;
  nextLevel: () => void;
  title: () => void;
  /** Vio este final. */
  seen: (e: Ending) => void;
  stats: (e: Ending) => string[];
  /** D33 está libre. */
  freed: () => boolean;
  touch: () => boolean;
  /** Terminó una memoria, y cerró la pantalla donde la miraba. */
  remembered: (n: number) => void;
  leaveMemory: () => void;
};

export type Theater = ReturnType<typeof createTheater>;

export function createTheater(host: Host) {
  let show: Show = { kind: "intro" };
  let t = 0;
  const viewer = createViewer({ audio: host.audio, touch: host.touch, done: host.remembered, close: host.leaveMemory });

  const open = (next: Show) => {
    show = next;
    if (next.kind === "memory") viewer.open(next.n);
    t = 0;
  };

  function step(dt: number, skip: boolean, input: Input) {
    if (show.kind === "memory") return viewer.step(input, dt);
    const was = t;
    t += dt;
    if (show.kind === "finale") {
      const act = ACTS[show.ending];
      for (const c of act.cues) if (was < c.at && t >= c.at) (host.audio[c.sound] as () => void)();
      // un toque suelto no puede tirar abajo el final: hay que esperar un momento
      if (t < TIMES.end && !(skip && t > 2)) return;
      host.seen(show.ending);
      return open({ kind: "credits", ending: show.ending });
    }
    if (show.kind === "cut") {
      for (const c of CUTSCENES[show.id].cues(host.freed())) if (was < c.at && t >= c.at) (host.audio[c.sound] as () => void)();
      if (t >= CUTSCENES[show.id].length || (skip && t > 1)) host.nextLevel();
      return;
    }
    if (!skip || t < 0.5) return;
    if (show.kind === "intro") {
      if (t < 5.5) t = 5.5;
      else host.firstLevel();
    } else if (t > 6) host.title();
    else t = 6;
  }

  function draw(g: CanvasRenderingContext2D, w: number, h: number, sprites: SpriteBank) {
    if (show.kind === "memory") viewer.draw(g, w, h, sprites);
    else if (show.kind === "intro") drawIntro(g, w, h, t);
    else if (show.kind === "cut") CUTSCENES[show.id].draw(g, w, h, t, sprites, host.freed());
    else if (show.kind === "finale") drawFinale(g, w, h, t, sprites, show.ending);
    else drawEnding(g, w, h, t, sprites, host.stats(show.ending), show.ending);
  }

  /** Cómo se llama esta escena para la música. */
  const sound = () => (show.kind === "memory" ? `memory:${viewer.song()}` : show.kind === "intro" ? "story" : show.kind === "cut" ? `cut:${show.id}` : show.kind === "finale" ? "cut:sky" : "ending");

  return { open, step, draw, sound };
}
