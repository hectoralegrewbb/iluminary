import type { CheckMessage } from "@/editor/check";
import { docToDef, type LevelDoc } from "@/game/levelDoc";
import type { Feet } from "@/game/levelTypes";
import { goalTarget, grade, gradeGoal, lampTarget, reaches, sparkTarget } from "@/sim/dificultad";
import { LevelSim, type Target } from "@/sim/simulador";

/** Juega el nivel tramo por tramo, de farol en farol, y después busca cada luciérnaga. */

const send = (m: CheckMessage) => (self as unknown as { postMessage: (m: CheckMessage) => void }).postMessage(m);

self.onmessage = (e: MessageEvent<LevelDoc>) => {
  const doc = e.data;
  const def = docToDef(doc);
  const sim = new LevelSim(def);
  const stops = [def.spawn, ...def.checkpoints];
  const straight = (a: Feet, b: Target) => [{ x: a.x * 8 + 4, y: a.y * 8 - 7 }, { x: b.x, y: b.y }];

  stops.forEach((from, i) => {
    const last = i + 1 === stops.length;
    const to = last ? goalTarget(def) : lampTarget(stops[i + 1]);
    const r = last ? gradeGoal(sim, from, doc.dash) : grade(sim, from, to, doc.dash);
    const label = `${i ? `Farol ${i}` : "Inicio"} → ${last ? "salida" : `farol ${i + 1}`}`;
    send({ type: "leg", leg: r ? { label, mark: r.mark, seconds: r.s.frames / 60, reach: r.s.reach, path: r.s.path } : { label, mark: null, seconds: 0, reach: 0, path: straight(from, to) } });
  });

  const hidden = (kind: "disc" | "tape") => (def.props ?? []).filter((p) => p.kind === kind);
  const goods: [string, Feet[]][] = [["Luciérnaga", def.sparks], ["Memoria", hidden("disc")], ["Cinta", hidden("tape")]];
  for (const [name, list] of goods) list.forEach((at, i) => {
    if (reaches(sim, stops, at, doc.dash)) return;
    send({ type: "leg", leg: { label: list.length > 1 ? `${name} ${i + 1}` : name, mark: null, seconds: 0, reach: 0, path: straight(stops[0], sparkTarget(at)) } });
  });
  send({ type: "done" });
};
