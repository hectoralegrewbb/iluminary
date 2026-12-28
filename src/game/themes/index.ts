import type { LevelDef, ThemeId } from "@/game/levelTypes";
import { avenue } from "@/game/themes/avenue";
import { city } from "@/game/themes/city";
import { forest } from "@/game/themes/forest";
import type { Theme } from "@/game/themes/kit";
import { office } from "@/game/themes/office";
import { roof } from "@/game/themes/roof";
import { ruins } from "@/game/themes/ruins";
import { sewer } from "@/game/themes/sewer";
import { subway } from "@/game/themes/subway";

export type { Theme } from "@/game/themes/kit";

const THEMES: Record<ThemeId, Theme> = { ruins, subway, sewer, avenue, office, roof, city, forest };

export const themeOf = (def: LevelDef): Theme => THEMES[def.theme ?? "ruins"];
