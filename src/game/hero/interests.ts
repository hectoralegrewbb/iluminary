import type { KindOf } from "@/game/elements";
import { isOut } from "@/game/nature/butterflies";
import { T_EMPTY, TILE, cellAt } from "@/game/levelTypes";
import type { Stage } from "@/game/stage";

/** Qué le llama la atención a b10s. Junta lo que tiene cerca y elige lo más interesante que no haya mirado recién. */

export type Interest = { key: string; x: number; y: number; /** Cuánto llama la atención. */ pull: number; sad?: boolean };

const REACH_X = 74;
const REACH_Y = 62;
/** Segundos antes de que algo ya visto vuelva a interesarle. */
const BORED = 14;

const LIFE_PULL = { flower: 1.5, mushroom: 1.3, bell: 1.7, coral: 1.3, lure: 1.8, mouse: 2.4, snail: 2.2, moth: 2, jelly: 2.4, fish: 2.3, grass: 0.4, sprout: 0.7, fern: 0.8, vine: 0.4 };

/** Decoración que se destaca, y a qué altura se la mira, en píxeles desde su apoyo. Lo que no está vale 0,8. */
const PROP_PULL: Partial<Record<KindOf<"decor">, [pull: number, up: number]>> = {
  glowtree: [2.4, 60], neon: [2.2, 8], brokenNeon: [2.4, -12], traffic: [2, 20], tv: [2.1, 8], hanging: [1.8, -24], billboard: [2.2, 26], teddy: [2.6, 5], keepsake: [3.2, 8], helmet: [2.6, 4],
  fallen: [3.2, 8], walker: [2.8, 24], digger: [2.2, 16], generator: [1.8, 10], vending: [2, 14], screens: [2, 12], gears: [1.5, 6], car: [1.4, 8], antenna: [1.5, 18],
  tree: [2.9, 44], wagon: [2.4, 22], booth: [1.8, 20], netmap: [2.2, 22], signal: [1.6, 34], desk: [2.3, 18], copier: [1.6, 14], lift: [2, 26], potplant: [2, 26],
  watertank: [2, 40], dish: [1.8, 20], vent: [1.6, 14], dovecote: [2.2, 24], bus: [2.4, 18], busstop: [1.7, 16], newsstand: [2, 18], lamppost: [1.8, 40], phone: [2.5, 18], streetclock: [2, 34],
  folk: [3.4, 9], note: [2.7, 10], cage: [3.6, 21],
  laptop: [2.6, 11], machine: [3, 50], reactor: [3, 24], holo: [2.8, 14], console: [1.8, 10], mural: [2.6, 14], campfire: [2.2, 5], radio: [2.2, 6], sapling: [1.2, 14], branch: [1.1, 0], cable: [0.6, -10],
};
const MUTE: KindOf<"decor">[] = ["tallgrass", "litter", "birds", "butterfly", "cat", "tube", "d33", "disc", "tape"];
const SAD: KindOf<"decor">[] = ["fallen", "teddy", "helmet", "keepsake"];

export function interestsNear(stage: Stage, hero: { x: number; y: number }, facing: 1 | -1): Interest[] {
  const out: Interest[] = [];
  const add = (key: string, x: number, y: number, pull: number, sad = false) => {
    if (Math.abs(x - hero.x) < REACH_X && Math.abs(y - hero.y) < REACH_Y) out.push({ key, x, y, pull, sad });
  };
  stage.life.forEach((l, i) => l.awake && add(`l${i}`, l.x + 2 + l.ox, l.y - 4, LIFE_PULL[l.kind]));
  stage.nature.butterflies.forEach((b, i) => isOut(b) && add(`b${i}`, b.x, b.y, 2.8));
  stage.nature.birds.forEach((b) => b.state === "perched" && add(`p${b.flock}`, b.x, b.y - 2, 2.3));
  stage.nature.cats.forEach((c, i) => add(`g${i}`, c.x, c.y - 5, 3.1));
  stage.props.forEach((p, i) => {
    const kind = p.kind as KindOf<"decor">;
    if (MUTE.includes(kind)) return;
    const [pull, up] = PROP_PULL[kind] ?? [0.8, 8];
    add(`d${i}`, p.px, p.py - up, pull, SAD.includes(kind));
  });
  const { flyer } = stage.cast;
  if (flyer) add("d33", flyer.x, flyer.y, 3.2);
  stage.sparks.forEach((s, i) => !s.taken && add(`s${i}`, s.x, s.y, 3));
  stage.checkpoints.forEach((c, i) => add(`c${i}`, c.x, c.y - 16, c.on ? 1.2 : 1.8));
  stage.tubes.forEach((c, i) => add(`t${i}`, c.x, c.y - c.h * 0.6, 2.6));
  stage.automata.forEach((a, i) => add(`a${i}`, a.x + a.ox, a.y + a.oy - 4, 1.5));
  add("goal", stage.goal.x, stage.goal.y, 2.4);
  // al borde de un pozo se asoma a mirar
  const [tx, ty] = [Math.floor((hero.x + facing * 9) / TILE), Math.floor((hero.y + 8) / TILE)];
  if ([0, 1, 2].every((k) => cellAt(stage.grid, tx, ty + k) === T_EMPTY)) add(`e${tx}`, hero.x + facing * 14, hero.y + 26, 2.9);
  return out;
}

export function pickInterest(list: Interest[], hero: { x: number; y: number }, seen: Map<string, number>, t: number): Interest | null {
  let best: Interest | null = null;
  let top = 0.45;
  for (const i of list) {
    const d = Math.hypot(i.x - hero.x, i.y - hero.y);
    const fresh = Math.min(1, (t - (seen.get(i.key) ?? -99)) / BORED);
    const score = (i.pull / (1 + d / 45)) * fresh;
    if (score > top) [best, top] = [i, score];
  }
  return best;
}
