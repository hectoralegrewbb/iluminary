import { dot } from "@/game/decor/kit";
import { T_SOLID, TILE, cellAt, type Grid, type LevelDef, type ThemeId } from "@/game/levelTypes";
import { avenueMid } from "@/game/street/avenueMid";
import { indoors, undersides, wall } from "@/game/structure";
import { hash, isLid } from "@/game/themes/kit";

/** Lo que hay entre el fondo y las plataformas en cada capítulo: paredes de adentro y de qué se sostiene cada cosa. */

type G = CanvasRenderingContext2D;
type Mid = (g: G, def: LevelDef, grid: Grid) => void;
type Span = { x0: number; w: number; y: number; foot: number; oneway: boolean; gap: number; n: number };

const spans = (grid: Grid): Span[] => undersides(grid).map((u) => ({ x0: u.x0 * TILE, w: (u.x1 - u.x0 + 1) * TILE, y: u.y * TILE, foot: u.gap === 999 ? grid.h * TILE : (u.y + u.gap + 1) * TILE, oneway: u.oneway, gap: u.gap, n: u.x0 * 3 + u.y }));

/** Borra lo que quedó delante de un bloque: el terreno se pinta encima. */
function clean(g: G, grid: Grid) {
  for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) if (cellAt(grid, tx, ty) === T_SOLID) g.clearRect(tx * TILE, ty * TILE, TILE, TILE);
}

/** Pisos firmes donde apoyar algo de fondo: la casilla de arriba y cuánto aire tiene. */
function floors(grid: Grid, every: number, seed: number, each: (x: number, y: number, n: number) => void) {
  let last = -every;
  for (let tx = 2; tx < grid.w - 3; tx++) for (let ty = 5; ty < grid.h; ty++) {
    if (tx - last < every) break;
    const flat = [0, 1, 2].every((k) => cellAt(grid, tx + k, ty) === T_SOLID && cellAt(grid, tx + k, ty - 1) !== T_SOLID && cellAt(grid, tx + k, ty - 4) !== T_SOLID);
    if (!flat || hash(tx + seed, ty) < 0.6) continue;
    each(tx * TILE, ty * TILE, hash(tx, ty + seed) * 1000);
    last = tx;
  }
}

const subwayMid: Mid = (g, def, grid) => {
  const seed = def.id * 17;
  // arcadas abiertas al túnel: por ahí se ve pasar el tren
  const arch = (tx: number, ty: number) => {
    const [ax, ay] = [Math.abs((tx % 22) - 13.5), ty % 15];
    return ax < 6 && ay > 4 && ay < 13 && ay > 3 + (ax > 4.6 ? 3 : ax > 3.4 ? 2 : ax > 2 ? 1.2 : 0);
  };
  wall(g, grid, indoors(grid), seed, (x, y, tx, ty) => {
    if (arch(tx, ty)) {
      if (!arch(tx, ty - 1)) dot(g, x, y, "#35595a", TILE, 2);
      if (!arch(tx - 1, ty)) dot(g, x, y, "#35595a", 2, TILE);
      if (!arch(tx + 1, ty)) dot(g, x + 6, y, "#0a1416", 2, TILE);
      if (!arch(tx, ty + 1)) dot(g, x, y + 6, "#24403f", TILE, 2);
      return;
    }
    dot(g, x, y, "#0a1416", TILE, TILE);
    for (let j = 0; j < TILE; j += 4) for (let i = (ty * 2 + j / 4) % 2 ? 0 : -3; i < TILE; i += 6) {
      const v = hash((x + i) >> 1, y + j + seed);
      if (v > 0.16) dot(g, Math.max(x, x + i), y + j, v > 0.86 ? "#1a3032" : "#101f21", Math.min(5, i + 5), 3);
      else dot(g, Math.max(x, x + i), y + j, "#0a1416", Math.min(5, i + 5), 3);
    }
    if (ty % 12 === 5) {
      dot(g, x, y + 1, "#15403c", TILE, 6);
      dot(g, x, y + 1, "#1f5a53", TILE, 1);
    }
    if (tx % 22 === 2) {
      dot(g, x, y, "#0b1719", 6, TILE);
      dot(g, x, y, "#20393b", 1, TILE);
    }
  });
  for (const s of spans(grid)) {
    // los rieles cuelgan de tensores; lo firme se apoya en columnas de estación
    if (s.oneway) {
      for (const x of [s.x0 + 2, s.x0 + s.w - 4]) {
        for (let j = 1; j < 60; j++) {
          if (cellAt(grid, Math.floor(x / TILE), Math.floor((s.y - j) / TILE)) === T_SOLID) break;
          dot(g, x, s.y - j, j % 5 ? "#16282a" : "#294345", 2, 1);
        }
      }
    } else if (s.gap > 4) {
      const cx = Math.round(s.x0 + s.w / 2);
      dot(g, cx - 6, s.y + TILE, "#0b1719", 12, s.foot - s.y);
      dot(g, cx - 6, s.y + TILE, "#22403f", 1, s.foot - s.y);
      for (let j = s.y + 30; j < s.foot; j += 60) dot(g, cx - 6, j, "#17433f", 12, 5);
      for (let i = 0; i < 12; i++) for (const k of [-1, 1]) dot(g, cx + (k > 0 ? 6 + i : -7 - i), s.y + TILE, "#0b1719", 1, 12 - i);
    }
  }
  // avisos enmarcados con el nombre de una estación que ya nadie lee
  floors(grid, 26, seed, (x, y) => {
    dot(g, x, y - 31, "#24403f", 24, 15);
    dot(g, x + 1, y - 30, "#081011", 22, 13);
    for (let k = 0; k < 6; k++) if (hash(k, x) > 0.35) dot(g, x + 3 + k * 3, y - 26, "#3c5148", 2, 5);
    dot(g, x + 3, y - 19, "#6b5320", 9, 1);
  });
  clean(g, grid);
};

const officeMid: Mid = (g, def, grid) => {
  const seed = def.id * 17;
  wall(g, grid, indoors(grid), seed, (x, y, tx, ty) => {
    const room = Math.floor(tx / 13);
    // de cada dos cuartos, a uno le falta la pared y se ve el resto del edificio
    if (hash(room, seed + 4) > 0.46 && tx % 13) {
      const rim = tx % 13 === 1 || tx % 13 === 12;
      if (rim) for (let j = 0; j < TILE; j++) {
        const bite = Math.floor(hash(tx, (y + j) >> 1) * 7);
        dot(g, tx % 13 === 1 ? x : x + TILE - bite, y + j, "#170c0f", bite, 1);
      }
      return;
    }
    const tone = ["#1e1014", "#1b1310", "#17121a"][Math.floor(hash(room, seed) * 3)];
    dot(g, x, y, tone, TILE, TILE);
    dot(g, x + 2, y, "#00000038", 2, TILE);
    if ((tx + ty) % 2 === 0) dot(g, x + 5, y + 3, "#3a2222", 1, 2);
    if (hash(tx >> 1, (ty >> 1) + seed) > 0.9) {
      dot(g, x, y, "#120a0b", TILE, TILE);
      for (let j = 1; j < TILE; j += 3) dot(g, x, y + j, "#2c1a12", TILE, 1);
    }
    if (tx % 13 === 0) {
      dot(g, x, y, "#0d0608", 5, TILE);
      dot(g, x, y, "#3a2020", 1, TILE);
    }
  });
  for (const s of spans(grid)) if (!s.oneway && s.gap > 4) {
    // lo que flota era un piso: abajo le quedan los tabiques
    for (const x of [s.x0 + 3, s.x0 + s.w - 8]) {
      for (let j = s.y + TILE; j < s.foot; j++) {
        const eaten = hash(x, j >> 2) * 3;
        if (j - s.y > 70 && hash(x, j >> 3) > 0.72) continue;
        dot(g, x + eaten * 0.5, j, "#170c0f", 5 - eaten * 0.5, 1);
        dot(g, x + eaten * 0.5, j, "#3a2020", 1, 1);
      }
    }
  }
  floors(grid, 17, seed, (x, y, n) => {
    const kind = Math.floor(n) % 3;
    if (kind === 0) {
      // puerta con su número
      dot(g, x, y - 31, "#3b2317", 18, 31);
      dot(g, x + 2, y - 29, "#24130f", 14, 29);
      dot(g, x + 4, y - 26, "#2e1a13", 10, 9);
      dot(g, x + 4, y - 14, "#2e1a13", 10, 11);
      dot(g, x + 13, y - 15, "#a9813f", 1, 2);
      dot(g, x + 7, y - 23, "#8a7048", 4, 3);
    } else if (kind === 1) {
      // cuadro torcido
      for (let i = 0; i < 20; i++) {
        dot(g, x + i, y - 32 + Math.round(i * 0.18), "#5a3d22", 1, 14);
        if (i > 1 && i < 18) dot(g, x + i, y - 30 + Math.round(i * 0.18), i % 5 ? "#1c2531" : "#2b3646", 1, 10);
      }
    } else {
      // reloj parado y zócalo marcado
      dot(g, x + 4, y - 32, "#7d6f5c", 8, 8);
      dot(g, x + 5, y - 31, "#cdbb96", 6, 6);
      dot(g, x + 8, y - 30, "#180d11", 1, 3);
      dot(g, x + 8, y - 28, "#180d11", 2, 1);
    }
  });
  clean(g, grid);
};

const roofMid: Mid = (g, _def, grid) => {
  for (const s of spans(grid)) {
    if (s.oneway) {
      // andamio hasta abajo, con diagonales
      if (s.gap < 2) continue;
      const end = Math.min(s.foot, s.y + 150);
      for (const x of [s.x0 + 1, s.x0 + s.w - 3]) dot(g, x, s.y + 6, "#1d2b3a", 2, end - s.y - 6);
      for (let j = s.y + 6; j < end; j += 24) dot(g, s.x0, j, "#1d2b3a", s.w, 1);
      for (let j = 0; j < end - s.y - 6; j++) dot(g, s.x0 + (((j * s.w) / 24) % s.w), s.y + 6 + j, "#16222f", 1, 1);
    } else if (s.gap > 4 && !isLid(grid, Math.floor((s.x0 + s.w / 2) / TILE), s.y / TILE)) {
      // cada techo es la punta de un edificio que baja y se pierde en la niebla
      const inset = Math.min(6, s.w / 6);
      const x0 = s.x0 + inset;
      const w = s.w - inset * 2;
      for (let j = s.y + TILE; j < s.foot; j++) {
        g.globalAlpha = Math.max(0.25, 1 - (j - s.y) / 260);
        dot(g, x0, j, (j >> 0) % 24 === 0 ? "#22364a" : "#0e1824", w, 1);
        dot(g, x0, j, "#2a4055", 1, 1);
      }
      for (let y = s.y + TILE + 7; y < s.foot - 12; y += 24) for (let k = 5; k < w - 9; k += 15) {
        g.globalAlpha = Math.max(0.25, 1 - (y - s.y) / 260);
        const v = hash(k + s.n, y);
        dot(g, x0 + k, y, v > 0.95 ? "#6b532e" : "#070c14", 7, 12);
        dot(g, x0 + k + 3, y, "#16222f", 1, 12);
        dot(g, x0 + k - 1, y + 12, "#22364a", 9, 1);
      }
      g.globalAlpha = 1;
    }
  }
  clean(g, grid);
};

/** Escombros y cloacas no tienen: ahí se ve directo el fondo. */
export const MIDS: Partial<Record<ThemeId, Mid>> = { avenue: avenueMid, subway: subwayMid, office: officeMid, roof: roofMid };
