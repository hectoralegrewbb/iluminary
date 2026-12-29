import { TAPES } from "@/audio/tapes";
import type { Sfx } from "@/game/audio";
import { drawText } from "@/game/font";
import type { Fx } from "@/game/fx";
import type { NatureEvent } from "@/game/nature/events";
import type { Mood } from "@/game/hero/mood";
import { discover } from "@/game/logbook/discover";
import { stepDiscs } from "@/game/logbook/discs";
import { discName, LIFE, MOMENTS, ROBOTS } from "@/game/logbook/entries";
import { stepTapes } from "@/game/logbook/tapes";
import { BOOTS, laptopAt, stepLaptops, type Laptop } from "@/game/logbook/laptop";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_W, type Player } from "@/game/player";
import type { SaveData } from "@/game/save";
import type { Stage } from "@/game/stage";
import { SOFT } from "@/game/strongLight";
import { WORDS, put } from "@/game/texts/words";

/**
 * Lo que b10s va anotando mientras juega: mira alrededor, junta memorias y prende laptops. La pantalla
 * que lo muestra está en logbookView.ts.
 */

type Host = { save: SaveData; fx: Fx; audio: Sfx; trial: boolean; persist: () => void; say: (text: string) => void; open: () => void };

const NAMES = new Map([...LIFE, ...ROBOTS, ...MOMENTS].map((e) => [e.id, e.name]));
/** Cada cuánto mira alrededor, en segundos. */
const LOOKS = 0.3;
const SHOWS = 2.2;
/** Lo que le pasa con las plantas y merece una ficha. */
const FELT: Partial<Record<NatureEvent["type"], string>> = { yield: "m:branch", grab: "m:liana" };
/** Con esto en `seen` ya sabe cómo se prende. */
const KNOWS = "laptop";

export function createNotebook(host: Host) {
  const { save, fx, audio } = host;
  let look = 0;
  let booting: { lap: Laptop; left: number } | null = null;
  let told = false;
  let toldLiana = false;
  let toast: { text: string; color: string; left: number }[] = [];

  /** Anota algo, si es nuevo. En una prueba del editor no se guarda nada. */
  function note(id: string) {
    if (host.trial || save.seen.includes(id)) return;
    save.seen.push(id);
    const name = NAMES.get(id);
    if (name) toast.push({ text: `+ ${name}`, color: PAL.sparkLight, left: SHOWS });
  }

  function reset() {
    booting = null;
    told = false;
    toast = [];
  }

  /** Pasó algo con una planta. La primera vez que roza una liana sin agarrarse, le cuenta cómo. */
  function felt(type: NatureEvent["type"]) {
    const id = FELT[type];
    if (id) note(id);
    if (type !== "brush" || toldLiana || save.seen.includes("m:liana")) return;
    toldLiana = true;
    host.say(WORDS.play.liana);
  }

  /** b10s hace fuerza con su luz. Devuelve si la usó una laptop. */
  function charge(stage: Stage, p: Player): boolean {
    const x = p.x + HERO_W / 2;
    const y = p.y + HERO_H;
    const lap = p.grounded && !booting ? laptopAt(stage.laptops, { x, y }) : null;
    if (!lap) return false;
    lap.on = true;
    lap.age = 0;
    booting = { lap, left: BOOTS + 0.15 };
    note(KNOWS);
    fx.flash(lap.x, lap.y - 11, 46, 0.6, "spark", SOFT);
    fx.burst(x, y - 7, PAL.emberLight, 8, 46, 0);
    fx.burst(lap.x, lap.y - 11, PAL.sparkLight, 7, 40, 0);
    fx.haptic(14);
    audio.switch();
    return true;
  }

  function step(stage: Stage, p: Player, mood: Mood, dt: number) {
    const feet = { x: p.x + HERO_W / 2, y: p.y + HERO_H };
    stepLaptops(stage.laptops, feet, dt);
    if (toast.length && (toast[0].left -= dt) <= 0) toast.shift();
    for (const e of stepDiscs(stage.discs, stage.hero, dt)) {
      if (e.type === "ping") {
        audio.ping(e.near * 0.8);
        continue;
      }
      const { n, x, y } = e.disc;
      fx.flash(x, y, 80, 1, "spark", SOFT);
      fx.burst(x, y, PAL.violet, 16, 80, 20);
      fx.haptic([12, 20, 30]);
      audio.check();
      toast.unshift({ text: discName(n), color: PAL.gold, left: SHOWS * 1.6 });
      if (host.trial || save.discs.includes(n)) continue;
      save.discs.push(n);
      host.persist();
    }
    for (const { n, x, y } of stepTapes(stage.tapes, stage.hero)) {
      fx.flash(x, y, 80, 1, "gold", SOFT);
      fx.burst(x, y, PAL.gold, 16, 80, 20);
      fx.haptic([12, 20, 30]);
      audio.check();
      toast.unshift({ text: put(WORDS.play.tapeToast, { nombre: TAPES[n].name }), color: PAL.gold, left: SHOWS * 1.6 });
      if (host.trial || save.tapes.includes(n)) continue;
      if (!save.tapes.length) host.say(WORDS.play.tapeFound);
      save.tapes.push(n);
      host.persist();
    }
    look -= dt;
    if (look <= 0) {
      look = LOOKS;
      discover(stage, mood).forEach(note);
    }
    if (!told && !save.seen.includes(KNOWS) && laptopAt(stage.laptops, feet)) {
      told = true;
      host.say(WORDS.play.laptop);
    }
    if (!booting || (booting.left -= dt) > 0) return;
    booting = null;
    host.open();
  }

  /** Aviso chiquito, abajo de la barra de luz. */
  function draw(g: CanvasRenderingContext2D) {
    const [top] = toast;
    if (!top || (top.left < 0.3 && Math.floor(top.left * 30) % 2)) return;
    drawText(g, top.text, 6, 25, top.color, 1, PAL.void);
  }

  return { note, felt, reset, charge, step, draw, isBooting: () => booting !== null };
}
