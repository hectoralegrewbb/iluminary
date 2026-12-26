import type { Auto } from "@/game/automata";

/**
 * Los que tienen un trabajo. El juntador ordena los escombros sin prestarle atención a nadie; la
 * operadora vigila desde su consola, y cuando ve a b10s en la pantalla decide no avisar. Se extrañan
 * sin saber qué es eso: ella mira una cámara de más y él, cada tanto, para arriba.
 */

export type Job = {
  what: "walk" | "pick" | "stow" | "dust" | "gaze";
  /** Segundos en eso. */
  t: number;
  /** Segundos hasta que encuentra otra cosa para levantar. */
  next: number;
  /** Segundos hasta que puede volver a limpiar a b10s. */
  spared: number;
  /** Qué levantó: cambia la forma. */
  item: number;
};

export const newJob = (seed: number): Job => ({ what: "walk", t: 0, next: 1 + (seed % 3), spared: 0, item: 0 });

const SPEED = 13;
export const PICKS = 1.3;
const STOWS = 0.7;
const DUSTS = 1.8;
const SPARED = 9;
/** Cada tantas cosas, se queda mirando para arriba. */
const GAZES = 2.4;
const GAZE_EVERY = 3;

const turnTo = (j: Job, what: Job["what"]) => {
  j.what = what;
  j.t = 0;
};

export function stepCollector(a: Auto, hero: { x: number; y: number }, dt: number) {
  const j = a.job;
  j.t += dt;
  j.spared = Math.max(0, j.spared - dt);
  if (j.what === "pick" && j.t > PICKS) return turnTo(j, "stow");
  if ((j.what === "stow" && j.t > STOWS) || (j.what === "dust" && j.t > DUSTS)) {
    const stowed = j.what === "stow";
    j.item++;
    return turnTo(j, stowed && j.item % GAZE_EVERY === 0 ? "gaze" : "walk");
  }
  if (j.what === "gaze" && j.t > GAZES) return turnTo(j, "walk");
  if (j.what !== "walk") return;
  a.ox += a.dir * SPEED * dt;
  if (a.ox <= a.from || a.ox >= a.to) {
    a.ox = Math.max(a.from, Math.min(a.to, a.ox));
    a.dir = a.ox <= a.from ? 1 : -1;
  }
  // algo en el camino: si tiene polvo, se limpia
  const ahead = (hero.x - a.x - a.ox) * a.dir;
  if (!j.spared && ahead > 4 && ahead < 15 && Math.abs(hero.y + 7 - a.y) < 6) {
    j.spared = SPARED;
    return turnTo(j, "dust");
  }
  j.next -= dt;
  if (j.next > 0) return;
  j.next = 2.4 + ((a.seed * 7 + j.item * 1.7) % 3);
  turnTo(j, "pick");
}

/** `heed` ya mide si b10s está cerca; acá corre el tiempo de esa visita. */
export function stepOperator(a: Auto, dt: number) {
  const j = a.job;
  if (a.heed > 0.5) j.t += dt;
  else j.t = Math.max(0, j.t - dt * 0.6);
  if (j.t > 60) j.t = 60;
}
