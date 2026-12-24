import { dot, type Frame } from "@/game/decor/kit";
import { foeSprites } from "@/game/foeArt";
import { isWarning, type Foe, type PatrolKind } from "@/game/foes";
import { TILE, type ThemeId } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";

/** Dibujo y luz de las máquinas de guardia. */

type DrawFoe = (f: Frame, e: Foe, x: number, y: number, theme: ThemeId) => void;

const PRESS: Record<ThemeId, [string, string, string, string]> = {
  ruins: [PAL.rustLight, PAL.rustLight, PAL.rust, PAL.emberDeep],
  city: [PAL.hullEdge, PAL.hullLight, PAL.hull, PAL.hullDark],
  forest: [PAL.mossGlow, PAL.barkLight, PAL.bark, PAL.barkDark],
};

const DRAW: Record<PatrolKind, DrawFoe> = {
  drone: ({ g, t }, e, x, y, theme) => {
    const art = foeSprites(theme);
    const s = Math.floor(t * 20) % 2 ? art.droneA : art.droneB;
    g.drawImage(e.dir === 1 ? s.right : s.left, x - 6, y - 6);
  },
  guard: ({ g, t }, e, x, y, theme) => {
    const art = foeSprites(theme);
    const s = Math.floor(t * 7) % 2 ? art.guardA : art.guardB;
    g.drawImage(e.dir === 1 ? s.right : s.left, x - 6, y - s.h);
  },
  crawler: ({ g, t }, e, x, y, theme) => {
    const art = foeSprites(theme);
    const s = Math.floor(t * 10) % 2 ? art.crawlerA : art.crawlerB;
    g.save();
    g.translate(x, y);
    g.rotate((e.turn * Math.PI) / 2);
    g.drawImage(e.dir === 1 ? s.right : s.left, -5, -s.h);
    g.restore();
  },
  press: (f, e, x, y, theme) => {
    const { g, t } = f;
    const top = Math.round(e.oy - f.camY);
    const [edge, light, base, dark] = PRESS[theme];
    const shake = isWarning(e) ? Math.round(Math.sin(t * 70)) : 0;
    const cx = x + Math.floor(e.w / 2);
    // vástago por tramos
    for (let i = top; i < y; i += 4) {
      dot(g, cx - 3, i, PAL.void, 7, 4);
      dot(g, cx - 2, i, i % 8 < 4 ? light : dark, 5, 3);
    }
    dot(g, x + shake, y - 4, PAL.void, e.w, 12);
    dot(g, x + 1 + shake, y - 3, base, e.w - 2, 10);
    dot(g, x + 1 + shake, y - 3, edge, e.w - 2, 1);
    dot(g, x + 1 + shake, y - 3, light, 1, 9);
    // franjas de peligro
    for (let i = 0; i < e.w - 3; i++) if ((i >> 1) % 3 === 0) dot(g, x + 1 + i + shake, y + 5, NEON.rose[1], 1, 2);
    // la misma pantalla con un ojo: abierto cuando va a caer
    const hot = isWarning(e) || y > top + 2;
    dot(g, cx - 5 + shake, y - 1, PAL.void, 10, 5);
    if (hot) dot(g, cx - 2 + shake, y, PAL.rose, 4, 3);
    else dot(g, cx - 2, y + 2, PAL.roseDark, 4, 1);
  },
  debris: ({ g, t }, e, x, y, theme) => {
    const falling = e.k >= 0.45;
    if (!falling) {
      // polvo donde se va a soltar
      if (e.k > 0.2) for (let i = 0; i < 4; i++) dot(g, x - 6 + ((i * 5 + Math.floor(t * 9)) % 13), y + ((t * 30 + i * 7) % 14), i % 2 ? NEON.ember[2] : PAL.hullLight);
      return;
    }
    const art = foeSprites(theme);
    const s = Math.floor(e.ox / 8) % 2 ? art.chunkA : art.chunkB;
    for (let i = 1; i < 6; i++) dot(g, x - 1 + Math.sin(t * 30 + i) * 2, y - 6 - i * 5, i < 3 ? NEON.gold[2] : NEON.ember[i < 5 ? 1 : 0], i < 3 ? 3 : 2, 4);
    g.save();
    g.translate(x, y);
    g.rotate((Math.floor(t * 8) % 4) * (Math.PI / 2));
    g.drawImage(s.right, -5, -4);
    g.restore();
  },
};

export function drawFoes(f: Frame, foes: Foe[], theme: ThemeId) {
  for (const e of foes) {
    const x = Math.round(e.x - f.camX);
    const y = Math.round(e.y - f.camY);
    if (x < -30 - e.w || y < -30 || x > f.w + 30 || y > f.h + 30 + e.amp) continue;
    DRAW[e.kind](f, e, x, y, theme);
  }
}

/** El ojo se ve venir aunque el robot no lo alumbre. */
export function foeLights(foes: Foe[], t: number): Light[] {
  return foes.flatMap((e): Light[] => {
    if (e.kind === "debris") return e.k > 0.45 ? [{ x: e.x, y: e.y - 6, r: 26, a: 0.7, tint: "ember" }] : [];
    const at = e.kind === "guard" ? { x: e.x + e.dir * 3, y: e.y - 8 } : e.kind === "press" ? { x: e.x + e.w / 2, y: e.y + TILE / 2 } : { x: e.x, y: e.y };
    return [{ ...at, r: 20 + Math.sin(t * 6 + e.ox) * 1.5, a: e.kind === "press" && !isWarning(e) ? 0.45 : 0.6, tint: "rose" }];
  });
}
