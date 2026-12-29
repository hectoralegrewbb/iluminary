import { drawJets, jetLights } from "@/game/structure";
import { automataLights, drawAutomata } from "@/game/automataDraw";
import { castLights, drawCast, drawCastCue, drawCastFront, drawCastTalk } from "@/game/cast/castDraw";
import { circuitLights, drawCircuits } from "@/game/circuits";
import { drawFireflyGlow } from "@/game/fireflyGlow";
import { drawGiant, drawGiantFront, drawGiantGlow, giantLights } from "@/game/giant/giantDraw";
import { drawCargo, repairLights } from "@/game/machine/repairDraw";
import { discLights, drawDiscs } from "@/game/logbook/discs";
import { drawTapes, tapeLights } from "@/game/logbook/tapes";
import { drawLaptopCue, drawLaptops, laptopLights } from "@/game/logbook/laptop";
import { chaseLights, deviceLights, drawBeams, drawBelts, drawChase, drawDevices, drawSentinels, drawTimer } from "@/game/devicesDraw";
import { drawCrumbles, drawCurtains, drawOrbs, drawSprings, drawWind, gadgetLights } from "@/game/gadgetsDraw";
import { drawLife, lifeLights } from "@/game/life";
import { drawLianas } from "@/game/nature/lianas";
import type { Light } from "@/game/lighting";
import { drawNature, drawNatureFront } from "@/game/nature";
import { drawEffects, drawProps, propLights, type Frame } from "@/game/props";
import { drawFoes, foeLights } from "@/game/foeDraw";
import * as draw from "@/game/render";
import { GOAL_TIME, goalAwake, type Stage } from "@/game/stage";
import { drawWater, drawWaterGlow, drawWaterThings, waterLights } from "@/game/water/waterDraw";
import { drawRigs, rigLights } from "@/game/rigs/rigsDraw";
import { drawStreet, drawStreetGlow, streetLights } from "@/game/street/streetDraw";
import { drawTubes, tubeLights } from "@/game/tubesDraw";

/** Dibujo completo de un nivel, sin robot ni menús. Lo comparten el juego y el editor. */

/** El reloj es el del nivel, para que lo que se ve coincida con lo que lastima. */
const frameOf = (v: draw.View, stage: Stage): Frame => ({ g: v.g, camX: v.camX, camY: v.camY, w: v.w, h: v.h, t: stage.t, machine: stage.repair?.state, hero: stage.hero });

/** Todo lo que la oscuridad tapa. */
export function drawScene(v: draw.View, stage: Stage) {
  const f = frameOf(v, stage);
  if (stage.mid) v.g.drawImage(stage.mid, -v.camX, -v.camY);
  drawJets(f, stage.jets);
  drawGiant(f, stage.giant, stage.chase);
  drawProps(f, stage.props);
  drawTubes(f, stage.tubes);
  drawCast(f, stage.cast);
  // los trenes pasan por túneles: el terreno los tapa
  drawRigs(f, stage.rigs, stage.theme.id);
  draw.drawTerrain(v, stage);
  drawCircuits(f, stage.circuits);
  drawNature(f, stage.nature);
  drawAutomata(f, stage.automata);
  drawBelts(f, stage.gadgets);
  drawLaptops(f, stage.laptops, stage.theme.id);
  drawDiscs(f, stage.discs, stage.hero);
  drawTapes(f, stage.tapes);
  drawDevices(f, stage.devices, stage.theme);
  drawWaterThings(f, stage.water);
  drawStreet(f, stage.street, stage.theme.id);
  draw.drawMovers(v, stage);
  draw.drawCrystals(v, stage);
  drawCrumbles(v.g, stage.gadgets, v.camX, v.camY, v.w, v.h, v.t, stage.theme);
  drawSprings(v.g, stage.gadgets, v.camX, v.camY, v.w, v.h, stage.theme);
  drawOrbs(v.g, stage.gadgets, v.camX, v.camY, v.w, v.h, v.t);
  draw.drawBeacons(v, stage);
  draw.drawCheckpoints(v, stage);
  draw.drawPortal(v, stage);
  drawLife(v.g, stage.life, v.sprites, v.camX, v.camY, v.t, v.w, v.h);
  drawLianas(f, stage.life, stage.nature.lianas);
  draw.drawFireflies(v, stage);
  drawFoes(f, stage.foes, stage.theme.id);
  drawSentinels(f, stage.sentinels);
  drawGiantFront(f, stage.giant, stage.chase, stage.fists);
}

/** Lo que tapa al robot. Va después de dibujarlo y antes de la oscuridad. */
export function drawSceneFront(v: draw.View, stage: Stage) {
  const f = frameOf(v, stage);
  drawNatureFront(f, stage.nature);
  drawWater(f, stage.water);
  drawCastFront(f, stage.cast);
}

/** Lo que se ve por encima de la oscuridad. */
export function drawSceneGlow(v: draw.View, stage: Stage) {
  const f = frameOf(v, stage);
  drawCurtains(v.g, stage.gadgets, v.camX, v.camY, v.w, v.h, v.t, stage.theme);
  drawWaterGlow(f, stage.water);
  drawStreetGlow(f, stage.street, stage.theme.id);
  drawWind(v.g, stage.gadgets, v.camX, v.camY, v.w, v.h, v.t);
  draw.drawCrystalGhosts(v, stage);
  draw.drawCableSparks(v, stage);
  drawEffects(f, stage.props);
  drawBeams(f, stage.devices, stage.theme);
  if (stage.giant) drawGiantGlow(f, stage.giant, stage.chase, stage.fists);
  else drawChase(f, stage.chase);
  drawCargo(f, stage.repair);
  drawFireflyGlow(v, stage);
  drawLaptopCue(f, stage.laptops);
  drawCastCue(f, stage.cast);
  drawCastTalk(f, stage.cast);
  drawTimer(f, stage.devices);
}

/** Luz propia del nivel, sin la del robot. */
export function sceneLights(stage: Stage, t: number, camX: number, camY: number, w: number, h: number): Light[] {
  const lights: Light[] = [];
  if (stage.def.dawn) {
    for (let i = 0; i < 3; i++) lights.push({ x: stage.pxW / 2 + Math.sin(t * 0.4 + i) * 6, y: 12 + i * 26, r: 70 - i * 10, a: 0.9, tint: "gold" });
  }
  for (const c of stage.checkpoints) {
    if (c.on) lights.push({ x: c.x, y: c.y - 8, r: 40 + Math.sin(t * 3) * 2, a: 0.75, tint: "gold" });
    else if (Math.sin(t * 2 + c.x) > 0) lights.push({ x: c.x, y: c.y - 8, r: 16, a: 0.4, tint: "gold" });
  }
  const pulse = Math.sin(t * 2.2) * 0.5 + 0.5;
  lights.push({ x: stage.goal.x, y: stage.goal.y, r: goalAwake(stage) ? 30 + pulse * 10 + (stage.charge / GOAL_TIME) * 30 : 14, a: goalAwake(stage) ? 0.8 : 0.4, tint: "spark" });
  for (const m of stage.movers) lights.push({ x: m.x + m.w / 2, y: m.y + 3, r: 22, a: 0.45, tint: "spark" });
  for (const s of stage.sparks) lights.push({ x: s.x, y: s.y, r: s.taken ? 20 : 14 + Math.sin(t * 5 + s.bob) * 3, a: s.taken ? 0.7 : 0.6, tint: "life" });
  for (const b of stage.beacons) lights.push({ x: b.x + 1, y: b.y - 1, r: 15 + Math.sin(t * 1.8 + b.x) * 1.5, a: 0.55, tint: "gold" });
  lights.push(...lifeLights(stage.life, t), ...gadgetLights(stage.gadgets, t), ...propLights(stage.props, stage.t, stage.repair?.state), ...foeLights(stage.foes, t));
  lights.push(...tubeLights(stage.tubes, stage.t), ...deviceLights(stage.devices, stage.sentinels, stage.t), ...(stage.giant ? giantLights(stage.giant, stage.chase, stage.fists, stage.t) : chaseLights(stage.chase, camY, h)), ...repairLights(stage.repair), ...jetLights(stage.jets), ...castLights(stage.cast), ...laptopLights(stage.laptops), ...discLights(stage.discs), ...tapeLights(stage.tapes, stage.t), ...automataLights(stage.automata), ...circuitLights(stage.circuits));
  lights.push(...streetLights(stage.street, stage.t), ...rigLights(stage.rigs));
  lights.push(...waterLights(stage.water, stage.hero, stage.t));
  lights.push(...draw.cableLights(stage, t, camX, camY, w, h));
  for (const c of stage.crystals) if (c.energy > 0) lights.push({ x: c.x + c.w / 2, y: c.y + 2, r: 24, a: Math.min(1, c.energy * 2) * 0.6, tint: "spark" });
  return lights;
}
