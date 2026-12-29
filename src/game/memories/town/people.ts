import { person } from "@/game/memories/kit";
import { PAL } from "@/game/palette";

/** La gente del barrio, que vuelve de una memoria a otra. De la nena nunca se dice si D33 es suyo o de su mamá. */
export const PEOPLE = {
  girl: () => person("kid", { hair: PAL.woodDark, coat: PAL.gold, low: PAL.paint, x: PAL.emberHot }),
  clerk: () => person("man", { hair: PAL.void, coat: PAL.kiosk, x: PAL.gold, low: PAL.stoneDark }),
  granny: () => person("old", { hair: PAL.ash, coat: PAL.petalDark, x: PAL.cream, low: PAL.stoneDark }),
  gardener: () => person("woman", { hair: PAL.rust, coat: PAL.barkLight, x: PAL.cream, low: PAL.woodDark }),
  mechanic: () => person("man", { hair: PAL.woodDark, coat: PAL.brickLight, x: PAL.cream, low: PAL.stoneDark, skin: PAL.wood }),
  /** Cualquiera de la calle: ropa gastada, uno distinto por número. */
  anyone: (i: number) => person((["man", "woman", "man", "old", "woman", "kid"] as const)[i % 6], {
    hair: [PAL.void, PAL.woodDark, PAL.ash, PAL.rust][(i * 7) % 4], coat: [PAL.stone, PAL.cobble, PAL.roadLight, PAL.kioskDark, PAL.room, PAL.metalDark][(i * 5) % 6],
    low: [PAL.stoneDark, PAL.road, PAL.roomDark][i % 3], x: [PAL.creamDark, PAL.stoneEdge, PAL.cobbleLight][(i * 3) % 3], skin: i % 4 ? PAL.woodLight : PAL.wood,
  }),
  baker: () => person("woman", { hair: PAL.void, coat: PAL.paint, x: PAL.gold, low: PAL.cobble }),
};
