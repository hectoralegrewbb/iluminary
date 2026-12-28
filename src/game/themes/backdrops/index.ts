import type { LevelDef, ThemeId } from "@/game/levelTypes";
import { AVENUE_BACKDROPS } from "@/game/themes/backdrops/avenue";
import { CITY_BACKDROPS } from "@/game/themes/backdrops/city";
import { FOREST_BACKDROPS } from "@/game/themes/backdrops/forest";
import { SEWER_BACKDROPS } from "@/game/themes/backdrops/sewer";
import { OFFICE_BACKDROPS } from "@/game/themes/backdrops/offices";
import { ROOFTOP_BACKDROPS } from "@/game/themes/backdrops/rooftops";
import { TUNNEL_BACKDROPS } from "@/game/themes/backdrops/tunnel";
import type { Backdrop } from "@/game/themes/backdrops/kit";
import { drawRuinsBack } from "@/game/themes/ruins";

export type { Backdrop, Live } from "@/game/themes/backdrops/kit";

/** Todos los fondos. Los que se agregan acá aparecen solos en el editor. */
export const BACKDROPS = {
  ruins: { label: "Ciudad caída", theme: "ruins", paint: drawRuinsBack } as Backdrop,
  ...TUNNEL_BACKDROPS,
  ...SEWER_BACKDROPS,
  ...AVENUE_BACKDROPS,
  ...OFFICE_BACKDROPS,
  ...ROOFTOP_BACKDROPS,
  ...CITY_BACKDROPS,
  ...FOREST_BACKDROPS,
};
export type BackdropId = keyof typeof BACKDROPS;

const BASE: Record<ThemeId, BackdropId> = { ruins: "ruins", subway: "tunnel", sewer: "sewer", avenue: "boulevard", office: "offices", roof: "rooftops", city: "skyline", forest: "woods" };

export const isBackdrop = (id: unknown): id is BackdropId => typeof id === "string" && Object.hasOwn(BACKDROPS, id);
export const backdropId = (def: Pick<LevelDef, "backdrop" | "theme">): BackdropId => def.backdrop ?? BASE[def.theme ?? "ruins"];
export const backdropOf = (def: Pick<LevelDef, "backdrop" | "theme">): Backdrop => BACKDROPS[backdropId(def)];
