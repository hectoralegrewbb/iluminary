import { indexOfLevel, levelNumber } from "@/game/campaign";
import { SKINS, skinOf, type Need, type Skin } from "@/game/hero/skins";
import { countBits } from "@/game/bits";
import type { SaveData } from "@/game/save";
import { WORDS, put } from "@/game/texts/words";

/** Qué apariencias ganó el jugador. Sale del progreso guardado, así que lo ya jugado también cuenta. */

export type Status = { skin: Skin; open: boolean; have: number; goal: number; /** Lo que falta, en palabras. */ ask: string };

const ASKS: Record<Need["kind"], (n: number) => string> = {
  always: () => "",
  fireflies: () => WORDS.wardrobe.flies,
  life: () => WORDS.wardrobe.life,
  perfect: () => WORDS.wardrobe.perfect,
  memories: () => WORDS.wardrobe.memories,
  level: (id) => put(WORDS.wardrobe.level, { n: levelNumber(id) }),
};

function measure(need: Need, save: SaveData): [have: number, goal: number] {
  switch (need.kind) {
    case "always": return [1, 1];
    case "fireflies": return [save.levels.reduce((n, l) => n + countBits(l.sparks), 0), need.n];
    case "life": return [save.levels.reduce((n, l) => n + l.life, 0), need.n];
    case "perfect": return [save.levels.filter((l) => l.sparks === 7).length, need.n];
    case "memories": return [save.memories.length, need.n];
    case "level": return [save.levels[indexOfLevel(need.n)]?.bestAttempts != null ? 1 : 0, 1];
  }
}

export function wardrobe(save: SaveData): Status[] {
  return SKINS.map((skin) => {
    const [have, goal] = measure(skin.need, save);
    return { skin, open: have >= goal, have: Math.min(have, goal), goal, ask: ASKS[skin.need.kind]("n" in skin.need ? skin.need.n : 0) };
  });
}

/** La que lleva puesta; si la guardada no está ganada, la original. */
export function wornSkin(save: SaveData): Skin {
  const skin = skinOf(save.skin);
  return wardrobe(save).find((s) => s.skin === skin)?.open ? skin : SKINS[0];
}

/** Apariencias recién ganadas entre dos momentos. */
export const newSkins = (before: Status[], after: Status[]) => after.filter((s, i) => s.open && !before[i].open).map((s) => s.skin);
