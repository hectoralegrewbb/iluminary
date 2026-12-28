import { drawFlyer } from "@/game/cast/flyerArt";
import { ease, span, type G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot, rand } from "@/game/decor/kit";
import type { Light } from "@/game/lighting";
import { drawNight, drawPerson, type Person } from "@/game/memories/kit";
import { createSet, type SetSpec } from "@/game/memories/set";
import { PAL } from "@/game/palette";
import type { SpriteBank } from "@/game/sprites";

/** La noche que subió la primera ciudad, vista desde la terraza del edificio de la portera. */

export const ROOF = 128;
const MOON = { x: 178, y: 40 };
/** Lo que tarda en subir. */
export const RISES = 17;
const HULL: Metal = [PAL.roomLight, PAL.room, PAL.roomDark];

const TERRACE: SetSpec = {
  look: { theme: "roof", seed: 63 },
  draw: (p) => {
    p.ground(0, 31, 16);
    p.on("antenna", 2, 16);
    p.on("bench", 28, 16);
  },
};

/** Las torres de la ciudad: dónde, ancho y alto. */
const TOWERS = [[-46, 9, 13], [-35, 12, 24], [-21, 8, 17], [-11, 14, 34], [5, 10, 26], [17, 13, 19], [32, 8, 28], [41, 9, 11]] as const;

function drawCity(g: G, x: number, y: number, t: number) {
  // el casco, más angosto abajo, con los motores
  for (let i = 0; i < 9; i++) dot(g, x - 52 + i * 5, y + i, i ? PAL.room : PAL.roomLight, 104 - i * 10, 1);
  dot(g, x - 53, y - 1, PAL.void, 106, 1);
  for (const k of [-24, -8, 8, 24]) {
    const h = 5 + Math.sin(t * 13 + k) * 2;
    dot(g, x + k - 2, y + 7, PAL.roomDark, 6, 3);
    dot(g, x + k - 1, y + 10, PAL.emberHot, 4, h * 0.5);
    dot(g, x + k, y + 10 + h * 0.5, PAL.ember, 2, h);
  }
  for (const [a, w, h] of TOWERS) {
    box(g, x + a, y - h, w, h, HULL, 0);
    for (let i = 2; i < w - 2; i += 3) for (let j = 3; j < h - 1; j += 4) if (rand(a + i * 7 + j * 3) > 0.3) dot(g, x + a + i, y - h + j, rand(i + j + a) > 0.8 ? PAL.sparkLight : PAL.gold, 1, 2);
  }
  // los árboles del borde, y las luces que titilan
  for (const k of [-50, 27, 50]) {
    dot(g, x + k, y - 4, PAL.woodDark, 1, 4);
    dot(g, x + k - 2, y - 7, PAL.mossLight, 5, 4);
  }
  for (const k of [-52, 51]) if (Math.sin(t * 4 + k) > 0) dot(g, x + k, y - 1, PAL.emberHot, 2, 1);
}

export type Watcher = { p: Person; x: number };

export function createLaunch(watchers: Watcher[], flyerX: number) {
  const set = createSet(TERRACE);
  const cityY = (age: number) => 158 - ease(span(age, 0.4, RISES)) * 119;
  const cityX = (age: number) => 116 + span(age, 0.4, RISES) * 52;

  /** `age`: segundos desde que se la empieza a ver. */
  function draw(g: G, age: number, t: number, sprites: SpriteBank) {
    const [x, y] = [cityX(age), cityY(age)];
    // con la ciudad delante, la luna se apaga
    const hidden = span(age, RISES * 0.62, RISES * 0.92);
    const lights: Light[] = [
      { x: MOON.x, y: MOON.y, r: 66, a: 0.8 * (1 - hidden), tint: "spark" },
      { x, y: y - 14, r: 86, a: 1, tint: "gold" }, { x, y: y + 16, r: 60, a: 0.9, tint: "ember" },
      ...[52, 128, 204].map((k) => ({ x: k, y: ROOF - 12, r: 58, a: 0.95 - hidden * 0.25, tint: "gold" as const })),
      { x: flyerX, y: ROOF - 24, r: 26, a: 0.7, tint: "spark" },
    ];
    set.draw(g, t, sprites, {
      ambient: 0.34, lights,
      behind: (c) => {
        drawNight(c, 0, 0, 256, ROOF, PAL.skyTop, PAL.skyMid);
        for (let i = 0; i < 80; i++) dot(c, rand(i + 3) * 256, rand(i + 51) * 92, Math.sin(t * (0.5 + rand(i)) + i) > 0.2 ? PAL.sparkLight : PAL.skyMid);
        for (let j = -9; j <= 9; j++) {
          const half = Math.round(Math.sqrt(90 - j * j));
          dot(c, MOON.x - half, MOON.y + j, PAL.bone, half * 2, 1);
        }
        for (const [a, b, w] of [[-4, -3, 4], [2, 2, 3], [-2, 5, 3]]) dot(c, MOON.x + a, MOON.y + b, PAL.creamDark, w, 2);
        drawCity(c, x, y, t);
        // el humo que deja
        for (let i = 0; i < 26; i++) {
          const k = (t * 0.22 + rand(i)) % 1;
          dot(c, x - 34 + rand(i + 9) * 68 + Math.sin(i + t) * 5, y + 18 + k * 58, i % 3 ? PAL.roomLight : PAL.stoneLight, 2 + k * 4, 2 + k * 2);
        }
        // la cuadra, a oscuras
        for (let i = 0; i < 15; i++) dot(c, i * 18 - 4, ROOF - 14 - rand(i + 20) * 26, PAL.roomVoid, 17, 60);
      },
      among: (c) => {
        watchers.forEach((w, i) => drawPerson(c, w.p, w.x, ROOF - 1 - (w.p.shape === "kid" && Math.sin(t * 6 + i * 2) > 0.5 && age < 9 ? 2 : 0), w.x < x ? 1 : -1, t + i));
        drawFlyer(c, { x: flyerX, y: ROOF - 24 + Math.sin(t * 3) * 2, lookX: Math.sign(x - flyerX) * 0.5, lookY: -0.7, eye: "wide", light: 0.8, drag: 0, rotors: true }, t);
      },
    });
  }
  return { draw };
}
