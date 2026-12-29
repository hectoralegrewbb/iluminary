import type { G } from "@/game/cutKit";
import { box } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** Lo que reparte: cuánto mide, cuánto pesa, qué tan largo es el cable y cómo se ve. */

export type CargoKind = "box" | "plant" | "radio" | "cake" | "gift" | "remedy";
type Cargo = { w: number; h: number; mass: number; len: number; draw: (g: G, lean: number) => void };

const WOOD: [string, string, string] = [PAL.woodLight, PAL.wood, PAL.woodDark];

/** Se dibujan con el centro abajo, en 0,0. `lean` es para dónde se le va lo de arriba. */
export const CARGO: Record<CargoKind, Cargo> = {
  box: { w: 12, h: 10, mass: 0.2, len: 14, draw: (g) => {
    box(g, -6, -10, 12, 10, WOOD, 0);
    dot(g, -1, -9, PAL.cream, 2, 8);
  } },
  plant: { w: 10, h: 16, mass: 0.45, len: 16, draw: (g, lean) => {
    const s = Math.round(lean * -3);
    dot(g, -1, -11, PAL.bark, 2, 5);
    for (const [x, y, w, h, c] of [[-5, -13, 5, 4, PAL.barkLight], [0, -14, 5, 4, PAL.barkLight], [-3, -16, 6, 4, PAL.kiosk], [-4, -11, 3, 2, PAL.bark], [2, -11, 3, 2, PAL.bark]] as const) dot(g, x + s, y, c, w, h);
    dot(g, s, -16, PAL.gold, 2, 2);
    box(g, -5, -7, 10, 7, [PAL.brickLight, PAL.rust, PAL.brick], 0);
  } },
  radio: { w: 16, h: 13, mass: 1.15, len: 20, draw: (g, lean) => {
    dot(g, 5 - lean * 3, -19, PAL.metalLight, 1, 7);
    box(g, -8, -13, 16, 13, WOOD, 0);
    dot(g, -6, -10, PAL.woodDark, 7, 7);
    for (const y of [-9, -7, -5]) dot(g, -6, y, PAL.creamDark, 7, 1);
    dot(g, 2, -10, PAL.gold, 4, 3);
    dot(g, 2, -5, PAL.cream, 2, 2);
    dot(g, 5, -5, PAL.cream, 2, 2);
  } },
  cake: { w: 16, h: 12, mass: 0.6, len: 26, draw: (g, lean) => {
    const s = Math.round(lean * -3);
    dot(g, -8, -1, PAL.metalLight, 16, 1);
    box(g, -7, -7, 14, 6, [PAL.cream, PAL.cream, PAL.creamDark], 0);
    dot(g, -6, -4, PAL.paint, 12, 1);
    box(g, -4 + s, -11, 8, 5, [PAL.bone, PAL.cream, PAL.creamDark], 0);
    dot(g, s, -14, PAL.sparkLight, 1, 3);
    dot(g, s, -15, PAL.emberHot);
  } },
  remedy: { w: 9, h: 7, mass: 0.08, len: 9, draw: (g) => {
    box(g, -4, -7, 9, 7, [PAL.bone, PAL.cream, PAL.creamDark], 0);
    dot(g, 0, -6, PAL.paint, 1, 5);
    dot(g, -2, -4, PAL.paint, 5, 1);
  } },
  gift: { w: 11, h: 9, mass: 0.1, len: 14, draw: (g) => {
    box(g, -5, -9, 11, 9, [PAL.sparkLight, PAL.spark, PAL.sparkDark], 0);
    dot(g, 0, -8, PAL.gold, 1, 7);
    dot(g, -4, -5, PAL.gold, 9, 1);
    for (const x of [-2, 1]) dot(g, x, -11, PAL.gold, 2, 2);
  } },
};
