import { drawText, drawTextCentered, textWidth } from "@/game/font";
import type { wardrobe } from "@/game/hero/wardrobe";
import { drawWardrobe } from "@/game/hero/wardrobeView";
import type { MenuMode } from "@/game/menus";
import { PAL } from "@/game/palette";
import { IS_TEST } from "@/game/save";
import { MENU_ROW, drawMenu, drawPanel, drawTitle, type Hit, type MenuItem } from "@/game/ui";
import { WORDS } from "@/game/texts/words";
import { builtAt } from "@/pwa";

/** Dibujo de los menús: inicio, niveles, opciones, pausa, vestuario y el cartel de nivel terminado. */

type Result = { level: string; life: string; flies: string; time: string; gained: string[] };
export type MenuView = {
  w: number;
  h: number;
  t: number;
  sel: number;
  mode: MenuMode;
  items: MenuItem[];
  touch: boolean;
  /** Título del menú de niveles. */
  title: string;
  skins: () => ReturnType<typeof wardrobe>;
  worn: () => string;
  result: () => Result;
};

const TITLES: Partial<Record<MenuMode, keyof typeof WORDS.menu>> = { options: "options", pause: "pause", win: "levelDone" };

function drawFront(g: CanvasRenderingContext2D, v: MenuView): Hit[] {
  const { w, h, t } = v;
  const top = Math.round(h * 0.16);
  drawTitle(g, w / 2, top, t);
  drawTextCentered(g, IS_TEST ? "Versión de prueba" : WORDS.menu.slogan, w / 2, top + 22, PAL.ash, 1, PAL.void);
  const hits = drawMenu(g, v.items, v.sel, w / 2, Math.min(Math.round(h * 0.5), h - 18 - v.items.length * MENU_ROW), t);
  drawTextCentered(g, v.touch ? WORDS.menu.controlsTouch : WORDS.menu.controls, w / 2, h - 12, PAL.ashDark);
  return hits;
}

/** Devuelve lo que se puede tocar. */
export function drawMenuScreen(g: CanvasRenderingContext2D, v: MenuView): Hit[] {
  const { w, h, t, mode, items, sel } = v;
  if (mode === "title") return drawFront(g, v);
  if (mode === "wardrobe") return drawWardrobe(g, w, h, v.skins(), sel, v.worn(), t);
  const cx = w / 2;
  const win = mode === "win" ? v.result() : null;
  const width = mode === "levels" ? Math.min(w - 16, 220) : mode === "options" ? 176 : 150;
  const extra = win ? 34 + win.gained.length * 8 : 0;
  const rows = Math.min(items.length, Math.max(3, Math.floor((h - 8 - 32 - extra) / MENU_ROW)));
  const tall = 26 + extra + rows * MENU_ROW + 6;
  const panel = { x: Math.round(cx - width / 2 - 8), y: Math.max(4, Math.round(h / 2 - tall / 2)), w: width + 16, h: tall };
  if (mode === "pause" || win) {
    g.globalAlpha = 0.55;
    g.fillStyle = PAL.void;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }
  drawPanel(g, panel, win ? PAL.gold : PAL.ember);
  drawTextCentered(g, mode === "levels" ? v.title : WORDS.menu[TITLES[mode] ?? "options"], cx, panel.y + 7, win ? PAL.gold : PAL.emberLight, 1);
  if (win) {
    const rows = [[WORDS.menu.doneLevel, win.level], [WORDS.menu.doneLife, win.life], [WORDS.menu.doneFlies, win.flies], [WORDS.menu.doneTime, win.time], ...win.gained.map((name) => [WORDS.menu.doneSkin, name])];
    rows.forEach(([k, value], i) => {
      const y = panel.y + 18 + i * 8;
      drawText(g, k, panel.x + 12, y, PAL.ash);
      drawText(g, value, panel.x + panel.w - 12 - textWidth(value), y, i > 3 ? PAL.gold : PAL.bone);
    });
  }
  if (mode === "options" && builtAt) drawTextCentered(g, `${WORDS.menu.version} ${builtAt}`, cx, panel.y + panel.h + 5, PAL.ash);
  return drawMenu(g, items, sel, cx, panel.y + 20 + extra, t, width, rows);
}
