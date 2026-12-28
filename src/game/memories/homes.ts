import type { G } from "@/game/cutKit";
import { box, type Metal } from "@/game/decor/forge";
import { dot } from "@/game/decor/kit";
import { PAL } from "@/game/palette";

/** Las seis casas del edificio de la portera. */

export type Kind = "couple" | "old" | "music" | "kids" | "seeds" | "girl";

const WOOD: Metal = [PAL.woodLight, PAL.wood, PAL.woodDark];
const DARK: Metal = [PAL.stoneEdge, PAL.stone, PAL.stoneDark];

/** Lo que cambia en una casa durante la noche. */
export type Home = { /** Platos en la mesa. */ plates: number; /** Se abrió el brote. */ bloom: boolean };

/** Los muebles de cada casa: alcanzan para saber quién vive. `x` es donde empieza el cuarto, de 64 píxeles. */
export function drawHome(g: G, kind: Kind, x: number, y: number, home: Home) {
  const legs = (...at: number[]) => at.forEach((k) => dot(g, x + k, y - 7, PAL.void, 2, 7));
  switch (kind) {
    case "couple":
      legs(24, 38);
      box(g, x + 21, y - 10, 22, 4, WOOD, 0.05);
      for (const k of home.plates > 2 ? [23, 31, 38] : home.plates ? [25, 36] : []) dot(g, x + k, y - 11, PAL.bone, 3, 1);
      return;
    case "old":
      // el sillón, frente al televisor
      box(g, x + 38, y - 15, 5, 14, [PAL.room, PAL.roomLight, PAL.roomDark], 0.06);
      box(g, x + 28, y - 8, 14, 8, [PAL.roomLight, PAL.room, PAL.roomDark], 0.06);
      return;
    case "music":
      // piano de pared
      box(g, x + 8, y - 21, 16, 21, DARK, 0.03);
      box(g, x + 22, y - 12, 9, 4, DARK, 0);
      dot(g, x + 23, y - 12, PAL.bone, 7, 1);
      dot(g, x + 26, y - 8, PAL.void, 2, 8);
      dot(g, x + 11, y - 25, PAL.paper, 8, 4);
      return;
    case "kids":
      // la cama de arriba y la de abajo
      for (const k of [6, 28]) dot(g, x + k, y - 24, PAL.void, 2, 24);
      for (const [k, c] of [[21, PAL.spark], [8, PAL.paint]] as const) {
        box(g, x + 6, y - k, 24, 5, WOOD, 0.04);
        dot(g, x + 13, y - k - 2, c, 15, 3);
        dot(g, x + 8, y - k - 2, PAL.bone, 5, 2);
      }
      return;
    case "seeds":
      legs(6, 27);
      box(g, x + 4, y - 10, 27, 4, WOOD, 0.05);
      for (let i = 0; i < 4; i++) {
        box(g, x + 5 + i * 6, y - 15, 6, 5, [PAL.rustLight, PAL.rust, PAL.brick], 0);
        dot(g, x + 8 + i * 6, y - 18 - (i % 2), PAL.mossLight, 1, 3 + (i % 2));
        if (i % 2) dot(g, x + 9 + i * 6, y - 19, PAL.leaf);
      }
      if (!home.bloom) return;
      // el brote de la punta, abierto
      dot(g, x + 26, y - 22, PAL.mossLight, 1, 7);
      for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) dot(g, x + 25 + a, y - 24 + b, PAL.gold, 3, 2);
      dot(g, x + 26, y - 24, PAL.emberHot, 1, 2);
      return;
    case "girl":
      box(g, x + 4, y - 7, 18, 7, WOOD, 0.04);
      dot(g, x + 5, y - 9, PAL.bone, 5, 2);
      dot(g, x + 10, y - 9, PAL.goldDark, 11, 3);
  }
}

/** Quien duerme: se le ve la cabeza en la almohada. */
export function drawAsleep(g: G, kind: Kind, x: number, y: number) {
  const beds = kind === "kids" ? [[8, 23, PAL.emberDeep], [8, 10, PAL.woodDark]] as const : [[5, 10, PAL.woodDark]] as const;
  for (const [a, b, hair] of beds) {
    dot(g, x + a, y - b - 3, PAL.void, 6, 4);
    dot(g, x + a + 1, y - b - 2, hair, 4, 1);
    dot(g, x + a + 1, y - b - 1, PAL.woodLight, 4, 2);
  }
}
