import { ELEMENTS, KINDS, defaultsOf, specOf } from "@/game/elements";
import { blankDoc, defToDoc, docToDef, parseDoc, type LevelDoc } from "@/game/levelDoc";
import { LEVELS } from "@/game/levels";
import type { LevelDef } from "@/game/levelTypes";
import { TILES } from "@/game/tiles";
import { LevelSim } from "@/sim/simulador";

/**
 * Comprueba que todo lo que hay en los registros se pueda poner, guardar, abrir y jugar, y que los
 * niveles del juego pasen por el editor sin cambiar. Si algo nuevo rompe el editor, salta acá.
 */

const viaFile = (doc: LevelDoc) => parseDoc(JSON.parse(JSON.stringify(doc)));

/** El nivel sin el orden de las listas ni los datos que el editor completa. */
function shape(def: LevelDef): string {
  const cells = (list?: { x: number; y: number; w: number; h: number }[]) => (list ?? []).flatMap((r) => Array.from({ length: r.w * r.h }, (_, i) => `${r.x + (i % r.w)},${r.y + Math.floor(i / r.w)}`)).sort();
  const sorted = (n: unknown) => (n && typeof n === "object" && !Array.isArray(n) ? Object.fromEntries(Object.entries(n).sort(([a], [b]) => (a < b ? -1 : 1))) : n);
  const near = (v: unknown) => JSON.stringify(v, (_, n) => (typeof n === "number" ? Math.round(n * 1000) / 1000 : sorted(n)));
  return near([
    def.w, def.h, def.spawn, def.goal, def.checkpoints, def.sparks, def.springs ?? [], def.orbs ?? [], def.theme ?? "ruins", def.chase ?? 0, def.chaser ?? "fire", def.giants ?? [], !!def.dawn, !!def.bare,
    Object.values(TILES).map((t) => cells(t.get(def))),
    def.movers.map((m) => [m.x, m.y, m.w, m.axis, m.amp, m.period, Math.cos(m.phase ?? 0), Math.sin(m.phase ?? 0)]),
    def.foes ?? [], def.devices ?? [], def.waters ?? [], def.streets ?? [], def.rigs ?? [], def.plants ?? [], def.props ?? [],
  ]);
}

function trip(def: LevelDef): string | null {
  const back = docToDef(viaFile(defToDoc(def, true)));
  return shape(def) === shape(back) ? null : "cambia al pasar por el editor";
}

function plays(def: LevelDef): string | null {
  const sim = new LevelSim(def);
  let w = sim.start(def.spawn.x, def.spawn.y, 0);
  for (let i = 0; i < 40; i++) {
    const r = sim.play(w, { moveX: 1, up: false, down: false, jump: i % 8 < 3, press: i % 8 === 0, dash: i % 16 === 12 }, 6, 0, { x: -999, y: -999, r: 1 });
    if (!r) return null; // se lastimó: también es jugar
    w = r.w;
  }
  return null;
}

export function checkEditor(): boolean {
  const bad: string[] = [];
  const test = (name: string, run: () => string | null) => {
    try {
      const problem = run();
      if (problem) bad.push(`${name}: ${problem}`);
    } catch (e) {
      bad.push(`${name}: ${(e as Error).message}`);
    }
  };
  for (const kind of KINDS) {
    test(ELEMENTS[kind].label, () => {
      const doc = blankDoc(40, 24);
      doc.things = [...doc.things.filter((t) => t.kind !== kind), { kind, x: 20, y: 12, ...defaultsOf(kind) }];
      const keep = viaFile(doc).things.find((t) => t.kind === kind);
      if (!keep) return "se pierde al guardar";
      if (specOf(kind).fields.some((f) => keep[f.key] === undefined)) return "pierde datos al guardar";
      const def = docToDef(doc);
      return trip(def) ?? plays(def);
    });
  }
  for (const [ch, tile] of Object.entries(TILES)) {
    test(tile.label, () => {
      const doc = blankDoc(40, 24);
      doc.map[12] = doc.map[12].slice(0, 15) + ch.repeat(6) + doc.map[12].slice(21);
      const def = docToDef(doc);
      return (tile.get(def)?.length ? null : "no llega al juego") ?? trip(def) ?? plays(def);
    });
  }
  LEVELS.forEach((def, i) => test(`Nivel ${i + 1}`, () => trip(def)));
  bad.forEach((b) => console.log(`MAL ${b}`));
  console.log(bad.length ? `${bad.length} problemas` : `ok  ${KINDS.length} elementos, ${Object.keys(TILES).length} casillas y ${LEVELS.length} niveles pasan por el editor sin cambios`);
  return bad.length === 0;
}
