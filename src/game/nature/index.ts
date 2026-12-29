import type { Frame, Prop } from "@/game/decor/kit";
import type { Foe } from "@/game/foes";
import { TILE, canGrip, cellAt, T_SOLID, type Grid, type LevelDef } from "@/game/levelTypes";
import { createBeams, drawBeams, stepBeams, type Beam } from "@/game/nature/beams";
import type { Gust } from "@/game/nature/bend";
import { createBirds, drawBirds, stepBirds, type Bird } from "@/game/nature/birds";
import { createButterflies, drawButterflies, stepButterflies, type Butterfly } from "@/game/nature/butterflies";
import type { Life } from "@/game/life";
import type { NatureEvent } from "@/game/nature/events";
import { foeGusts, heroGusts } from "@/game/nature/gusts";
import { showBlooms, stepBlooms } from "@/game/nature/bloom";
import type { Shine } from "@/game/nature/pods";
import { createBats, drawBats, stepBats, type Bat } from "@/game/nature/bats";
import { createCats, drawCats, stepCats, type Cat } from "@/game/nature/cats";
import { createFrogs, drawFrogs, stepFrogs, type Frog } from "@/game/nature/frogs";
import { stepBranches } from "@/game/nature/branches";
import { drawStrand, noLianas, stepLianas, type Lianas } from "@/game/nature/lianas";
import { stepProps } from "@/game/nature/hanging";
import { drawPieces, stepKnocks, type Piece } from "@/game/nature/knocks";
import { createLitter, drawLitter, stepLitter, type Flake } from "@/game/nature/litter";
import { createMeadow, drawMeadow, stepMeadow, type Tuft } from "@/game/nature/meadow";
import { stepPlants } from "@/game/nature/plants";
import { heroTouch } from "@/game/nature/touch";
import { HERO_H, HERO_W, type PhysEvent, type Player } from "@/game/player";
import type { Stage } from "@/game/stage";
import { themeOf } from "@/game/themes";

export type { NatureEvent } from "@/game/nature/events";

/**
 * El entorno que responde al robot. Todo es dibujo y sonido, salvo ramas y lianas, que nunca hacen falta
 * para pasar: los niveles se juegan igual. Cada cosa vive en su archivo; acá se juntan.
 */
export type Nature = {
  meadow: Tuft[];
  beams: Beam[];
  litter: Flake[];
  birds: Bird[];
  butterflies: Butterfly[];
  cats: Cat[];
  bats: Bat[];
  frogs: Frog[];
  /** De cuál cuelga b10s, y lo que se cortó. */
  lianas: Lianas;
  /** Partes que se les cayeron a las cosas. */
  pieces: Piece[];
  gusts: Gust[];
  seen: Map<Foe, { x: number; y: number }>;
  /** Cuánto baja el robot por estar parado en una viga que cede, en píxeles. */
  sink: number;
};

export function createNature(def: LevelDef, still: Grid, life: Life[]): Nature {
  return { meadow: createMeadow(def, still), beams: createBeams(still, themeOf(def)), litter: createLitter(def, still), birds: createBirds(def, still), butterflies: createButterflies(def, life), cats: createCats(def), bats: createBats(def, still), frogs: createFrogs(def, still), lianas: noLianas(), pieces: [], gusts: [], seen: new Map(), sink: 0 };
}

/** Todo crecido, como lo muestra el editor. */
export function showNature(n: Nature, props: Prop[]) {
  showBlooms(props);
  for (const m of n.meadow) m.grow = 1;
}

/** ¿El robot empuja en el aire contra una pared lisa? */
function slipsOn(p: Player, grid: Grid, moveX: number): boolean {
  if (p.grounded || p.vy < 0 || Math.abs(moveX) < 0.3) return false;
  const tx = Math.floor((moveX > 0 ? p.x + HERO_W + 1 : p.x - 2) / TILE);
  const ty = Math.floor((p.y + HERO_H / 2) / TILE);
  return cellAt(grid, tx, ty) === T_SOLID && !canGrip(grid, tx, ty);
}

export function stepNature(stage: Stage, p: Player, events: PhysEvent[], steer: { x: number; y: number }, calm: number, shine: Shine, dt: number): NatureEvent[] {
  const n = stage.nature;
  const ev: NatureEvent[] = [];
  const hero = { x: p.x + HERO_W / 2, y: p.y + HERO_H / 2, calm };
  for (const g of n.gusts) g.life -= dt;
  n.gusts = n.gusts.filter((g) => g.life > 0).concat(heroGusts(p, events), foeGusts(stage.foes, n.seen, hero, dt));
  const { wind, w } = stage.gadgets;
  const steady = (x: number, y: number) => {
    const v = wind[Math.floor(y / TILE) * w + Math.floor(x / TILE)];
    return v === 2 ? -48 : v === 3 ? 48 : 0;
  };
  stepMeadow(n.meadow, n.gusts, { x: hero.x, y: p.y + HERO_H }, steady, dt, ev);
  const touch = heroTouch(p, events);
  stepPlants(stage.life, n.gusts, touch, hero, steady, dt, ev);
  stepProps(stage.props, touch, hero, steady, dt, ev);
  stepLianas(n.lianas, stage.life, p, events, steer, stage.grid, dt, ev);
  stepBlooms(stage.props, hero, shine, dt, ev);
  stepCats(n.cats, hero, Math.hypot(p.vx, p.vy), stage.grid, dt);
  stepBats(n.bats, hero, shine, dt);
  stepFrogs(n.frogs, hero, Math.hypot(p.vx, p.vy), stage.grid, dt);
  stepKnocks(stage.props, n.pieces, p, touch, events, stage.grid, dt, ev);
  stepLitter(n.litter, n.gusts, hero, steady, stage.t, dt);
  stepBirds(n.birds, n.gusts, hero, stage.grid, dt, ev);
  stepButterflies(n.butterflies, hero, Math.hypot(p.vx, p.vy), stage.t, dt);
  n.sink = stepBeams(n.beams, p, events, stage.theme.id === "forest", dt, ev) || stepBranches(stage.props, p, dt, ev);
  if (slipsOn(p, stage.grid, steer.x)) ev.push({ type: "slip", x: steer.x > 0 ? p.x + HERO_W : p.x, y: hero.y, power: 1 });
  return ev;
}

/** Detrás del robot. */
export function drawNature(f: Frame, n: Nature) {
  drawBeams(f, n.beams);
  drawPieces(f, n.pieces);
  drawLitter(f, n.litter);
  drawBirds(f, n.birds);
  drawCats(f, n.cats);
  drawFrogs(f, n.frogs);
  drawBats(f, n.bats);
  drawMeadow(f, n.meadow, false);
  drawButterflies(f, n.butterflies, false);
}

/** Delante del robot: el pasto donde camina y las mariposas que se le posan. */
export function drawNatureFront(f: Frame, n: Nature) {
  drawStrand(f, n.lianas.strand);
  drawMeadow(f, n.meadow, true);
  drawButterflies(f, n.butterflies, true);
}
