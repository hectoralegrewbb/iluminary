import type { LevelDef, ThemeId } from "@/game/levelTypes";
import { avenue } from "@/game/themes/avenue";
import { city } from "@/game/themes/city";
import { forest } from "@/game/themes/forest";
import type { Theme } from "@/game/themes/kit";
import { ruins } from "@/game/themes/ruins";

export type { Theme } from "@/game/themes/kit";

const THEMES: Record<ThemeId, Theme> = { ruins, avenue, city, forest };

export const themeOf = (def: LevelDef): Theme => THEMES[def.theme ?? "ruins"];
