import { box, type Metal } from "@/game/decor/forge";
import { dot, rand, type Draw, type Frame, type Prop } from "@/game/decor/kit";
import type { Tint } from "@/game/palette";
import { PAL } from "@/game/palette";

/**
 * Los rastros: cosas de la gente de las memorias que quedaron en los mapas. Cuando b10s se acerca, cada una hace
 * un rato lo que hacía antes (`load` va de 0 a 1, en nature/bloom.ts). Qué anota de cada una: logbook/entries.ts.
 */

type G = Frame["g"];
type Paint = (g: G, x: number, y: number, load: number, t: number, seed: number) => void;
type Keepsake = { draw: Paint; light: [r: number, tint: Tint, up: number] };

const WOOD: Metal = [PAL.woodLight, PAL.wood, PAL.woodDark];
const DARK: Metal = [PAL.stoneEdge, PAL.stone, PAL.stoneDark];
const LEATHER: Metal = [PAL.woodLight, PAL.rust, PAL.woodDark];

/** Un osito de frente, sentado. */
function bear(g: G, x: number, y: number) {
  dot(g, x - 5, y - 13, PAL.void, 11, 13);
  for (const k of [-4, 2]) dot(g, x + k, y - 13, PAL.wood, 3, 3);
  dot(g, x - 4, y - 11, PAL.woodLight, 9, 6);
  for (const k of [-2, 2]) dot(g, x + k, y - 9, PAL.void, 1, 2);
  dot(g, x - 1, y - 7, PAL.paper, 3, 1);
  dot(g, x - 4, y - 5, PAL.wood, 9, 5);
}

export const KEEPSAKES: Keepsake[] = [
  // La radio de la noche de la primera ciudad
  { light: [26, "gold", 6], draw(g, x, y, load, t) {
    box(g, x - 8, y - 10, 17, 10, WOOD, 0.08);
    dot(g, x - 6, y - 8, PAL.void, 8, 6);
    for (let i = 0; i < 8; i += 2) dot(g, x - 6 + i, y - 8, PAL.woodLight, 1, 6);
    dot(g, x + 3, y - 8, load > 0.1 ? PAL.emberHot : PAL.woodDark, 5, 2);
    dot(g, x + 3 + ((t * 3) % 4), y - 8, PAL.void, 1, 2);
    dot(g, x + 4, y - 4, PAL.gold, 2, 2);
    for (let i = 0; i < 8; i++) dot(g, x - 6 - i * 0.5, y - 11 - i, PAL.metalLight);
    if (load > 0.4) for (let i = 1; i < 4; i++) if ((t * 1.4) % 4 > i) for (const s of [-2, 0, 2]) dot(g, x + 9 + i * 3 - Math.abs(s) * 0.5, y - 7 + s * i * 0.6, PAL.gold);
  } },
  // El piano del patio, con la tapa levantada
  { light: [30, "ember", 14], draw(g, x, y, load, t) {
    box(g, x - 13, y - 22, 18, 22, DARK, 0.08);
    box(g, x + 4, y - 12, 9, 4, DARK, 0);
    dot(g, x + 4, y - 13, PAL.bone, 9, 1);
    for (const k of [6, 9]) dot(g, x + k, y - 13, PAL.void);
    // la que falta
    dot(g, x + 11, y - 13, load > 0.2 && Math.sin(t * 3) > 0.4 ? PAL.emberHot : PAL.void, 1, 1);
    dot(g, x + 10, y - 8, PAL.void, 2, 8);
    dot(g, x - 14, y - 27, PAL.stoneDark, 2, 6);
    dot(g, x - 8, y - 26, PAL.paper, 8, 4);
    if (load > 0.4) {
      const k = (t * 0.4) % 1;
      dot(g, x + 8 + Math.sin(k * 7) * 3, y - 16 - k * 16, PAL.gold, 2, 2);
      dot(g, x + 9 + Math.sin(k * 7) * 3, y - 20 - k * 16, PAL.gold, 1, 4);
    }
  } },
  // Un aparato como D33, el que no llegó al andén
  { light: [20, "spark", 7], draw(g, x, y, load, t) {
    dot(g, x - 9, y - 9, PAL.void, 18, 9);
    dot(g, x - 8, y - 8, PAL.metal, 16, 7);
    dot(g, x - 8, y - 8, PAL.metalLight, 16, 1);
    dot(g, x - 5, y - 6, PAL.void, 9, 4);
    if (load > 0.1 && Math.sin(t * 17) + Math.sin(t * 5.3) > 0.5) dot(g, x - 2, y - 5, PAL.spark, 3, 2);
    // la hélice doblada, y el palo que lo tiró
    for (let i = 0; i < 9; i++) dot(g, x - 3 - i, y - 10 - i * 0.6, PAL.metalDark, 2, 1);
    for (let i = 0; i < 17; i++) dot(g, x + 3 + i * 0.7, y - 8 - i, i > 14 ? PAL.rust : PAL.wood, 2, 1);
    // le pintaron una cruz encima
    for (let i = 0; i < 5; i++) {
      dot(g, x + 3 + i, y - 7 + i, PAL.paint);
      dot(g, x + 7 - i, y - 7 + i, PAL.paint);
    }
    for (const [a, b] of [[-14, 1], [12, 2], [-11, 2]]) dot(g, x + a, y - b, PAL.metalDark, 2, b);
  } },
  // El osito del cuarto B, tapado hasta la nariz
  { light: [28, "gold", 9], draw(g, x, y) {
    box(g, x - 15, y - 8, 31, 5, WOOD, 0.06);
    for (const k of [-14, 13]) dot(g, x + k, y - 4, PAL.void, 2, 4);
    dot(g, x - 13, y - 10, PAL.cream, 27, 2);
    dot(g, x - 12, y - 12, PAL.bone, 9, 3);
    bear(g, x - 4, y - 10);
    dot(g, x - 11, y - 16, PAL.void, 26, 7);
    dot(g, x - 10, y - 15, PAL.paint, 24, 5);
    for (const k of [-6, 0, 6, 12]) dot(g, x + k, y - 15, PAL.rustLight, 1, 5);
  } },
  // La lata del abuelo: con luz adentro, vuelve a haber estrellas
  { light: [44, "gold", 22], draw(g, x, y, load, t, seed) {
    box(g, x - 5, y - 12, 11, 12, [PAL.metalLight, PAL.metal, PAL.metalDark], 0.04);
    for (let i = 0; i < 7; i++) dot(g, x - 3 + ((i * 5) % 8), y - 9 + ((i * 3) % 7), load > 0.2 ? PAL.emberHot : PAL.void);
    if (load <= 0.05) return;
    const turn = Math.sin(t * 0.3) * 3;
    for (let i = 0; i < 22; i++) {
      const up = 18 + rand(i + seed) * 34;
      if (rand(i + 40) < load) dot(g, x + (rand(i + 9) - 0.5) * 62 + turn, y - up, Math.sin(t * 2 + i) > -0.4 ? PAL.gold : PAL.goldDark);
    }
    // una es más grande que las demás
    const [a, b] = [x + 13 + turn, y - 38];
    if (load > 0.7) {
      dot(g, a - 2, b, PAL.bone, 5, 1);
      dot(g, a, b - 2, PAL.bone, 1, 5);
    }
  } },
  // El balde de la fila, con las rayitas de los turnos
  { light: [22, "spark", 6], draw(g, x, y, load, t) {
    dot(g, x - 7, y - 11, PAL.void, 14, 11);
    dot(g, x - 6, y - 10, PAL.metal, 12, 9);
    dot(g, x - 6, y - 10, PAL.metalLight, 1, 9);
    for (let i = 0; i < 4; i++) dot(g, x - 3 + i * 2, y - 7, PAL.bone, 1, 4);
    for (let i = 0; i < 7; i++) dot(g, x - 4 + i * 1.3, y - 7 + (i % 2 ? 1 : 1), PAL.bone, 1, 1);
    for (let i = 0; i <= 12; i++) dot(g, x - 6 + i, y - 12 - Math.sin((i / 12) * Math.PI) * 4, PAL.metalDark);
    if (load <= 0.1) return;
    dot(g, x - 5, y - 11, PAL.spark, 10, 2);
    const k = (t * 0.8) % 1;
    if (k < 0.6) dot(g, x, y - 34 + k * 36, PAL.sparkLight, 1, 2);
    else for (const s of [-1, 1]) dot(g, x + s * (k - 0.6) * 12, y - 12 - Math.sin((k - 0.6) * 7) * 2, PAL.sparkLight);
  } },
  // El guardapolvo del puesto 36, con un dibujo en el bolsillo
  { light: [24, "gold", 16], draw(g, x, y, load) {
    dot(g, x, y - 30, PAL.metalDark, 2, 30);
    dot(g, x - 4, y - 2, PAL.metalDark, 10, 2);
    dot(g, x - 6, y - 28, PAL.metal, 14, 1);
    dot(g, x - 7, y - 27, PAL.void, 16, 20);
    dot(g, x - 6, y - 26, PAL.bone, 14, 18);
    dot(g, x - 1, y - 26, PAL.cream, 1, 18);
    for (const k of [-6, 7]) dot(g, x + k, y - 24, PAL.creamDark, 1, 14);
    dot(g, x - 5, y - 22, PAL.spark, 3, 2);
    // dos figuras y un volador, con crayón
    const lift = load > 0.3 ? 2 : 0;
    dot(g, x + 2, y - 19 - lift, PAL.paper, 6, 6);
    dot(g, x + 3, y - 17 - lift, PAL.brickLight, 1, 3);
    dot(g, x + 5, y - 16 - lift, PAL.gold, 1, 2);
    dot(g, x + 6, y - 18 - lift, PAL.ember);
    dot(g, x + 1, y - 14, PAL.creamDark, 7, 5);
  } },
  // La mesa puesta de todas las mañanas
  { light: [26, "gold", 12], draw(g, x, y, load, t) {
    dot(g, x - 12, y - 12, PAL.void, 25, 4);
    dot(g, x - 11, y - 11, PAL.cream, 23, 2);
    for (const k of [-9, 8]) dot(g, x + k, y - 9, PAL.creamDark, 2, 9);
    dot(g, x - 8, y - 14, PAL.bone, 8, 2);
    dot(g, x - 6, y - 15, PAL.copper, 4, 1);
    dot(g, x + 3, y - 16, PAL.emberLight, 5, 4);
    dot(g, x + 8, y - 15, PAL.emberLight, 1, 2);
    if (load > 0.2) for (let i = 0; i < 5; i++) {
      const k = (t * 0.5 + i / 5) % 1;
      dot(g, x + 5 + Math.sin(k * 6 + i) * 2, y - 17 - k * 10, k < 0.5 ? PAL.ash : PAL.ashDark);
    }
  } },
  // El cartel del 10
  { light: [30, "ember", 9], draw(g, x, y, load, t) {
    dot(g, x - 13, y - 13, PAL.void, 27, 13);
    dot(g, x - 12, y - 12, PAL.paint, 25, 11);
    dot(g, x - 12, y - 12, PAL.rustLight, 25, 1);
    dot(g, x - 9, y - 10, PAL.night, 19, 8);
    const c = load > 0.1 && Math.sin(t * 13) > -0.8 ? PAL.emberHot : PAL.emberDark;
    dot(g, x - 5, y - 9, c, 2, 6);
    dot(g, x - 6, y - 8, c);
    dot(g, x + 1, y - 9, c, 5, 6);
    dot(g, x + 3, y - 7, PAL.night, 1, 2);
    dot(g, x + 13, y - 3, PAL.metalDark, 4, 1);
    dot(g, x + 16, y - 6, PAL.gold, 2, 2);
  } },
  // El abrigo amarillo, colgado de una rama
  { light: [30, "gold", 14], draw(g, x, y, load, t) {
    dot(g, x + 5, y - 24, PAL.bark, 2, 24);
    for (let i = 0; i < 9; i++) dot(g, x + 5 - i, y - 24 + i * 0.3, PAL.barkLight, 2, 1);
    const sway = load > 0.3 ? Math.round(Math.sin(t * 1.6)) : 0;
    dot(g, x - 5 + sway, y - 21, PAL.void, 10, 14);
    dot(g, x - 4 + sway, y - 20, PAL.gold, 8, 12);
    dot(g, x - 2 + sway, y - 22, PAL.goldDark, 4, 3);
    for (const k of [-5, 4]) dot(g, x + k + sway, y - 18, PAL.goldDark, 1, 7);
    dot(g, x + sway, y - 19, PAL.goldDark, 1, 11);
    for (const j of [17, 13]) dot(g, x + 1 + sway, y - j, PAL.emberHot);
  } },
  // La única valija, abierta por otros
  { light: [24, "ember", 8], draw(g, x, y, load) {
    box(g, x - 13, y - 8, 27, 8, LEATHER, 0.05);
    box(g, x - 13, y - 20, 27, 11, [PAL.rust, PAL.woodDark, PAL.roomDark], 0.03);
    dot(g, x - 11, y - 18, PAL.roomDark, 23, 8);
    for (const k of [-9, 8]) dot(g, x + k, y - 7, PAL.goldDark, 3, 3);
    dot(g, x - 10, y - 10, PAL.roofLight, 9, 3);
    dot(g, x, y - 10, PAL.creamDark, 6, 2);
    // el hueco donde iba la luz de noche
    dot(g, x + 7, y - 11, load > 0.4 ? PAL.emberDeep : PAL.void, 5, 4);
    dot(g, x - 6, y - 16, PAL.gold, 5, 5);
    dot(g, x - 5, y - 15, PAL.roofLight, 3, 3);
  } },
];

const of = (p: Prop) => KEEPSAKES[(p.variant ?? 0) % KEEPSAKES.length];
export const drawKeepsake: Draw = (f, p, x, y) => {
  if (!p.flip) return of(p).draw(f.g, x, y, p.load, f.t, p.seed);
  f.g.save();
  f.g.translate(x * 2 + 1, 0);
  f.g.scale(-1, 1);
  of(p).draw(f.g, x, y, p.load, f.t, p.seed);
  f.g.restore();
};
/** Apagados casi no se ven; al lado de b10s, alumbran. */
export const keepsakeLight = (p: Prop) => {
  const [r, tint, up] = of(p).light;
  return { r: 12 + (r - 12) * p.load, a: 0.35 + p.load * 0.45, tint, up: -up };
};
