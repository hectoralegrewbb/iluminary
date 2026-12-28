import { dot, type Frame } from "@/game/decor/kit";
import { foeSprites } from "@/game/foeArt";
import { CARGO_WARN, HATCH, isWarning, type Foe, type PatrolKind } from "@/game/foes";
import { TILE, type ThemeId } from "@/game/levelTypes";
import type { Light } from "@/game/lighting";
import { NEON, PAL } from "@/game/palette";
import { drawTire, tireLights } from "@/game/street/tireDraw";

/** Dibujo y luz de las máquinas de guardia. */

type DrawFoe = (f: Frame, e: Foe, x: number, y: number, theme: ThemeId) => void;

/** Cuánto se nota que lo va a soltar, de 0 a 1. */
const warning = (e: Foe) => {
  const left = e.period - e.fall - e.k * e.period;
  return e.air < 0 && left < CARGO_WARN ? 1 - left / CARGO_WARN : 0;
};
/** Cuánto recargó desde que soltó el anterior, de 0 a 1. */
const loaded = (e: Foe) => (e.air >= 0 ? 0 : Math.min(1, (e.k * e.period) / (e.period - e.fall - CARGO_WARN)));

/** Pedazos en el piso, justo después del golpe. */
function shatter(f: Frame, e: Foe, colors: string[]) {
  const since = e.k * e.period;
  if (e.air >= 0 || since > 0.28) return;
  const x = e.ox - f.camX;
  const y = e.oy + HATCH + e.amp - f.camY + 3;
  if (y > f.h + 12) return;
  for (let i = 0; i < 9; i++) {
    const v = (i - 4) * 17;
    dot(f.g, x + v * since, y - Math.abs(Math.sin(i * 7)) * 90 * since + 330 * since * since, colors[i % colors.length], i % 3 ? 2 : 3, 2);
  }
}

/** Quién suelta lo que cae, según el lugar. Siempre está a la vista, con su aviso. */
const DROPPER: Record<ThemeId, (f: Frame, e: Foe) => void> = {
  city: (f, e) => {
    const { g, t } = f;
    const art = foeSprites("city");
    const w = warning(e);
    const x = Math.round(e.ox - f.camX);
    // al soltar se alivia y pega un saltito; justo antes tiembla
    const y = Math.round(e.oy - f.camY + Math.sin(t * 2.6 + e.ox) - (e.air >= 0 ? Math.max(0, 3 - e.air * 14) : 0));
    const sx = w > 0 ? Math.round(Math.sin(t * 60)) : 0;
    const s = Math.floor(t * 22) % 2 ? art.haulerA : art.haulerB;
    g.drawImage(s.right, x - 7 + sx, y - 5);
    // garras: abiertas al soltar, cerradas con carga
    const open = e.air >= 0 && e.air < 0.35 ? 3 : 0;
    for (const o of [-1, 1]) {
      dot(g, x + sx + o * (5 + open) - (o > 0 ? 1 : 0), y + 3, PAL.hullEdge, 2, 3);
      dot(g, x + sx + o * (5 + open) - (o > 0 ? 1 : 0), y + 6, PAL.void, 2, 2);
    }
    // la carga nueva baja de la bodega
    const k = loaded(e);
    if (e.air < 0 && k > 0) {
      const h = Math.max(1, Math.round(art.crate.h * k));
      g.drawImage(art.crate.right, 0, art.crate.h - h, art.crate.w, h, x - 4 + sx, y + 3, art.crate.w, h);
    }
    if (w > 0 && Math.floor(t * 16) % 2) dot(g, x - 1 + sx, y - 8, PAL.rose, 3, 2);
    if (e.air >= 0) {
      const cy = Math.round(e.y - f.camY);
      g.drawImage(art.crate.right, x - 4, cy - 4);
      for (let i = 1; i < 5; i++) if (e.air > i * 0.05) dot(g, x - 5 + (i % 2) * 9, cy - 5 - i * 5, i < 3 ? PAL.hullLight : PAL.hull, 1, 4);
    }
    shatter(f, e, [PAL.hullLight, PAL.hull, PAL.rose, PAL.hullEdge]);
  },
  forest: (f, e) => {
    const { g, t } = f;
    const w = warning(e);
    const x = Math.round(e.ox - f.camX);
    const y = Math.round(e.oy - f.camY);
    const swing = Math.sin(t * 1.2 + e.ox) * 1.5 + (w > 0 ? Math.sin(t * 40) * 1.2 : 0);
    // tallo que viene de la copa, con hojas
    for (let j = 0; j < 90 && y - j > -4; j++) {
      const bx = x + Math.sin(j * 0.09 + e.ox) * 3 + swing * Math.max(0, 1 - j / 30);
      dot(g, bx, y - 3 - j, j % 9 < 5 ? PAL.barkLight : PAL.bark, 2, 1);
      if (j % 17 === 9) dot(g, bx + (j % 2 ? 2 : -4), y - 3 - j, PAL.mossGlowDark, 4, 2);
    }
    // la vaina: se hincha, brilla y se abre en cuatro
    const k = loaded(e);
    const r = Math.round(3 + k * 3 + w * 1.5);
    const cx = Math.round(x + swing);
    const open = e.air >= 0 && e.air < 0.4 ? Math.round((1 - e.air / 0.4) * 4) : 0;
    for (const o of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        const half = Math.round(Math.sin(((j + 1.5) / 10) * Math.PI) * (r + 1));
        dot(g, cx + (o > 0 ? 0 : -half) + o * Math.round((open * j) / 8), y - 2 + j, PAL.void, half + (o > 0 ? 1 : 0), 1);
        if (half > 1) dot(g, cx + (o > 0 ? 0 : 1 - half) + o * Math.round((open * j) / 8), y - 2 + j, o < 0 ? PAL.barkLight : PAL.bark, half - 1, 1);
      }
    }
    if (!open) {
      dot(g, cx - 1, y, w > 0 && Math.floor(t * 18) % 2 ? PAL.bone : k > 0.4 ? PAL.violet : PAL.violetDark, 2, 5);
      for (let i = 0; i < 3; i++) dot(g, cx - r + 1 + i * r - (i === 2 ? 1 : 0), y + 7 + (i % 2), PAL.violetDark, 1, 2);
    }
    if (e.air >= 0) {
      // semilla con espinas, gira al caer
      const cy = Math.round(e.y - f.camY);
      const turn = Math.floor(t * 12) % 2;
      dot(g, x - 4, cy - 2, PAL.void, 9, 5);
      dot(g, x - 2, cy - 4, PAL.void, 5, 9);
      dot(g, x - 3, cy - 2, PAL.violetDark, 7, 5);
      dot(g, x - 2, cy - 3, PAL.violetDark, 5, 7);
      dot(g, x - 2, cy - 2, PAL.violet, 3, 3);
      dot(g, x - 1, cy - 2, PAL.bone);
      for (const [sx, sy] of turn ? [[-5, 0], [5, 0], [0, -5], [0, 5]] : [[-4, -4], [4, -4], [-4, 4], [4, 4]]) dot(g, x + sx, cy + sy, PAL.violet, 1, 1);
    }
    shatter(f, e, [PAL.violet, PAL.violetDark, PAL.mossGlowDark]);
  },
  ruins: (f, e) => dropRock(f, e, "ruins"),
  subway: (f, e) => dropRock(f, e, "subway"),
  sewer: (f, e) => dropRock(f, e, "sewer"),
  avenue: (f, e) => dropRock(f, e, "avenue"),
  office: (f, e) => dropRock(f, e, "office"),
  roof: (f, e) => dropRock(f, e, "roof"),
};

/** Una viga rota que suelta bloques. */
function dropRock(f: Frame, e: Foe, theme: Exclude<ThemeId, "city" | "forest">) {
    const { g, t } = f;
    const w = warning(e);
    const art = foeSprites(theme);
    const x = Math.round(e.ox - f.camX);
    const y = Math.round(e.oy - f.camY);
    // viga rota con hierros a la vista
    dot(g, x - 9, y - 4, PAL.void, 18, 7);
    dot(g, x - 8, y - 3, PAL.stone, 16, 5);
    dot(g, x - 8, y - 3, PAL.stoneLight, 16, 1);
    for (const o of [-6, -1, 4]) dot(g, x + o, y + 2, PAL.rust, 1, 4 + ((o + 6) % 3));
    const k = loaded(e);
    if (e.air < 0 && k > 0.2) g.drawImage(art.rock.right, x - 4 + (w > 0 ? Math.round(Math.sin(t * 50)) : 0), y + 3);
    if (w > 0) for (let i = 0; i < 4; i++) dot(g, x - 5 + i * 3, y + 9 + ((t * 40 + i * 5) % 12), PAL.stoneEdge);
    if (e.air >= 0) g.drawImage(art.rock.right, x - 4, Math.round(e.y - f.camY) - 4);
    shatter(f, e, [PAL.stoneLight, PAL.stone, PAL.stoneEdge]);
}

const PRESS: Record<ThemeId, [string, string, string, string]> = {
  ruins: [PAL.rustLight, PAL.rustLight, PAL.rust, PAL.emberDeep],
  subway: [PAL.line, PAL.stripe, PAL.tileLight, PAL.tile],
  sewer: [PAL.lime, PAL.sewLight, PAL.sew, PAL.sewDark],
  avenue: [PAL.cream, PAL.paint, PAL.paint, PAL.paintDark],
  office: [PAL.paper, PAL.wood, PAL.wood, PAL.woodDark],
  roof: [PAL.roofEdge, PAL.roofLight, PAL.roof, PAL.roofDark],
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
    if (theme === "avenue" || theme === "office") {
      // una cortina metálica: baja de golpe y sube de a tirones
      const jolt = isWarning(e) ? Math.round(Math.sin(t * 70)) : 0;
      dot(g, x - 2, top - 7, PAL.void, e.w + 4, 6);
      dot(g, x - 1, top - 6, PAL.metalDark, e.w + 2, 4);
      dot(g, x + jolt, top - 1, PAL.void, e.w, y - top + 9);
      for (let j = top; j < y + 5; j += 3) {
        dot(g, x + 1 + jolt, j, PAL.metal, e.w - 2, 1);
        dot(g, x + 1 + jolt, j + 1, PAL.metalDark, e.w - 2, 1);
      }
      dot(g, x + jolt, y + 4, PAL.metalLight, e.w, 1);
      for (let i = 0; i < e.w; i++) dot(g, x + i + jolt, y + 5, (i >> 2) % 2 ? NEON.rose[1] : PAL.void, 1, 3);
      if (isWarning(e) || y > top + 2) dot(g, x + Math.floor(e.w / 2) - 1 + jolt, y + 2, PAL.rose, 3, 2);
      return;
    }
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
  debris: (f, e, _x, _y, theme) => DROPPER[theme](f, e),
  tire: (f, e) => drawTire(f, e),
};

export function drawFoes(f: Frame, foes: Foe[], theme: ThemeId) {
  for (const e of foes) {
    const x = Math.round(e.x - f.camX);
    const y = Math.round(e.y - f.camY);
    if (e.kind !== "tire" && (x < -30 - e.w || y < -30 - (e.kind === "debris" ? e.amp : 0) || x > f.w + 30 || y > f.h + 30 + e.amp)) continue;
    DRAW[e.kind](f, e, x, y, theme);
  }
}

/** El ojo se ve venir aunque el robot no lo alumbre. */
export function foeLights(foes: Foe[], t: number): Light[] {
  return foes.flatMap((e): Light[] => {
    if (e.kind === "tire") return tireLights(e, t);
    if (e.kind === "debris") return [{ x: e.ox, y: e.oy + 2, r: 20 + warning(e) * 10, a: 0.55, tint: "rose" }, ...(e.air >= 0 ? [{ x: e.x, y: e.y, r: 20, a: 0.6, tint: "rose" as const }] : [])];
    const at = e.kind === "guard" ? { x: e.x + e.dir * 3, y: e.y - 8 } : e.kind === "press" ? { x: e.x + e.w / 2, y: e.y + TILE / 2 } : { x: e.x, y: e.y };
    return [{ ...at, r: 20 + Math.sin(t * 6 + e.ox) * 1.5, a: e.kind === "press" && !isWarning(e) ? 0.45 : 0.6, tint: "rose" }];
  });
}
