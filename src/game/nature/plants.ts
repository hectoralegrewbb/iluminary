import type { Life } from "@/game/life";
import { ROPE, STEM, downForce, hangForce, sideForce, stepBend, type Gust, type Stiff } from "@/game/nature/bend";
import type { NatureEvent } from "@/game/nature/events";
import { NEAR_X, NEAR_Y } from "@/game/nature/gusts";

/** Cómo responde cada planta y cada bichito cuando el robot pasa, cae cerca o le salta encima. */

/** Empujón a partir del cual una flor suelta pétalos, una campana suena o un hongo larga esporas. */
const SHOVE = 95;
/** Segundos antes de volver a sonar o soltar algo. */
const COOL = 0.7;
const HIDE = 1.6;
/** Lo que flota se corre y vuelve despacio. */
const FLOAT: Stiff = { hold: 9, damp: 2.2 };

const REACT: Partial<Record<Life["kind"], NatureEvent["type"]>> = { flower: "petals", mushroom: "spores", bell: "chime", lure: "chime", coral: "spores", grass: "rustle", fern: "rustle", sprout: "rustle", vine: "leaves" };

export function stepPlants(list: Life[], gusts: Gust[], hero: { x: number; y: number }, wind: (x: number, y: number) => number, dt: number, ev: NatureEvent[]) {
  for (const l of list) {
    if (!l.awake || Math.abs(l.x - hero.x) > NEAR_X || Math.abs(l.y - hero.y) > NEAR_Y) continue;
    l.cool = Math.max(0, l.cool - dt);
    l.hide = Math.max(0, l.hide - dt);
    const hangs = l.kind === "vine";
    const floats = l.kind === "moth" || l.kind === "jelly";
    const x = l.x + 2 + l.ox;
    const f = hangs ? hangForce(gusts, x, l.y, l.y + l.len) : sideForce(gusts, x, l.y - 4);
    stepBend(l, (hangs ? f * 0.5 : floats ? f * 0.35 : f) + wind(x, l.y - 4), dt, hangs ? ROPE : floats ? FLOAT : STEM);
    // que le caigan encima la aplasta un momento
    const press = downForce(gusts, x, l.y - 2);
    l.squash = Math.max(l.squash - dt * 4, press > 120 && !hangs && !floats ? Math.min(0.55, press / 320) : 0);
    if (Math.abs(f) < SHOVE && press < 120) continue;
    if (l.kind === "snail") l.hide = HIDE;
    const type = REACT[l.kind];
    if (!type || l.cool > 0) continue;
    l.cool = COOL;
    ev.push({ type, x: x + l.bend * 4, y: hangs ? Math.min(l.y + l.len, Math.max(l.y, hero.y)) : l.y - 6, power: Math.min(1, Math.max(Math.abs(f), press) / 320) });
  }
}
