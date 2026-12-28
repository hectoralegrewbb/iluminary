import { bakeMid } from "@/game/structure";
import { docToDef, type LevelDoc } from "@/game/levelDoc";
import { TILE, staticGrid, type LevelDef } from "@/game/levelTypes";
import { showNature } from "@/game/nature";
import { bakeStage, createStage, type Stage, type StageArt } from "@/game/stage";
import { drawTiles } from "@/game/terrain";
import { themeOf } from "@/game/themes";

/** Convierte el nivel abierto en un escenario del juego y rehace solo las casillas que cambiaron. */

type Baked = { key: string; map: string[]; art: StageArt };

const artKey = (d: LevelDoc) => `${d.map[0].length}x${d.map.length}/${d.seed}/${d.theme}/${d.backdrop}`;

function changedCells(a: string[], b: string[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < b.length; y++) {
    if (a[y] === b[y]) continue;
    y0 = Math.min(y0, y);
    y1 = y;
    for (let x = 0; x < b[y].length; x++) {
      if (a[y][x] === b[y][x]) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
    }
  }
  return y1 < 0 ? null : { x0, y0, x1, y1 };
}

/** El dibujo de un bloque depende de sus vecinos y sobresale un poco: se rehace un margen. */
function repaint(art: StageArt, def: LevelDef, c: { x0: number; y0: number; x1: number; y1: number }) {
  const g = art.tiles.getContext("2d")!;
  const zone = { x0: Math.max(0, c.x0 - 2), y0: Math.max(0, c.y0 - 2), x1: Math.min(def.w, c.x1 + 3), y1: Math.min(def.h, c.y1 + 4) };
  const box = [zone.x0 * TILE, zone.y0 * TILE, (zone.x1 - zone.x0) * TILE, (zone.y1 - zone.y0) * TILE] as const;
  g.save();
  g.beginPath();
  g.rect(...box);
  g.clip();
  g.clearRect(...box);
  drawTiles(g, themeOf(def), staticGrid(def), Math.max(0, zone.x0 - 1), Math.max(0, zone.y0 - 1), Math.min(def.w, zone.x1 + 1), Math.min(def.h, zone.y1 + 1));
  g.restore();
}

export function createPreview() {
  let baked: Baked | null = null;
  let stage: Stage | null = null;

  return {
    stage: () => stage!,
    update(doc: LevelDoc) {
      const def = docToDef(doc);
      const key = artKey(doc);
      if (!baked || baked.key !== key) baked = { key, map: doc.map, art: bakeStage(def) };
      else {
        const diff = changedCells(baked.map, doc.map);
        if (diff) {
          repaint(baked.art, def, diff);
          Object.assign(baked.art, bakeMid(def, staticGrid(def)));
        }
        baked.map = doc.map;
      }
      const t = stage?.t ?? 0;
      stage = createStage(def, 0, 0, baked.art);
      stage.t = t;
      // en el editor todo se muestra encendido
      for (const l of stage.life) {
        l.awake = true;
        l.grow = 1;
      }
      showNature(stage.nature, stage.props);
      for (const c of stage.crystals) c.energy = 1;
      for (const c of stage.checkpoints) c.on = true;
    },
  };
}

export type Preview = ReturnType<typeof createPreview>;
