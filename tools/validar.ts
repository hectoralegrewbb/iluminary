import { CHUNKS } from "@/game/chunks";
import { composeLevel } from "@/game/compose";
import { DASH_LEVEL, LEVELS, LEVEL_ROOMS } from "@/game/levels";
import { TILE, type LevelDef } from "@/game/levelTypes";
import { checkJumps } from "./saltos";
import { LevelSim, without, type Solution, type SolveOptions, type Target, type Use } from "./simulador";

/**
 * Valida los niveles jugándolos: cada tramo entre faroles y cada luciérnaga tienen que alcanzarse.
 *   npm run validar              los 35 niveles
 *   npm run validar -- 12 20     del 12 al 20
 *   npm run validar -- sala X    una sala suelta de chunks.ts, con su dificultad
 *   npm run validar -- saltos    cuántas veces de 100 le sale cada salto del 34 y 35 a un jugador torpe
 */

const goalTarget = (d: LevelDef): Target => ({ x: d.goal.x * TILE + TILE / 2, y: d.goal.y * TILE - 10, r: 12 });
const lampTarget = (c: { x: number; y: number }): Target => ({ x: c.x * TILE + TILE / 2, y: c.y * TILE - 6, r: 9 });
const sparkTarget = (s: { x: number; y: number }): Target => ({ x: s.x * TILE + TILE / 2, y: s.y * TILE + TILE / 2, r: 8 });

/** Estos se quitan del mapa; los otros alcanzan con prohibir tocarlos. */
const REMOVABLE: Use[] = ["resorte", "recarga", "losa", "cristal", "chapa", "viento", "corriente"];
const TOUCHED: Use[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "muro"];

/**
 * Elementos que hacen falta para terminar el tramo. Se prueba como una persona, no con precisión
 * de máquina, y sin contar la escalada de paredes: trepar para saltearse un resorte es maestría,
 * no el camino que la sala enseña.
 */
function needs(def: LevelDef, from: { x: number; y: number }, to: Target, dash: boolean, list: Use[]): Use[] {
  const opt: SolveOptions = { hold: 8, grow: 1, maxNodes: 30000, dash };
  const can = (d: LevelDef, o: SolveOptions) => new LevelSim(d).solve(from, to, { ...opt, ...o }) !== null;
  const wall = !can(def, { ban: ["muro"] });
  const base: Use[] = wall ? [] : ["muro"];
  return list.filter((u) => {
    if (u === "muro") return wall;
    if (u === "estallido") return !can(def, { dash: false, ban: base });
    if (TOUCHED.includes(u) && !can(def, { ban: [...base, u] })) return true;
    return REMOVABLE.includes(u) && !can(without(def, u), { ban: base });
  });
}

function present(def: LevelDef, dash: boolean): Use[] {
  const out: Use[] = ["muro"];
  if (dash) out.push("estallido");
  if (def.springs?.length) out.push("resorte");
  if (def.orbs?.length) out.push("recarga");
  if (def.crumbles?.length) out.push("losa");
  if (def.curtains?.length) out.push("hollin");
  if (def.lightPlats?.length) out.push("cristal");
  if (def.movers.length) out.push("chapa");
  if (def.winds?.some((w) => w.dir !== "up")) out.push("viento");
  if (def.winds?.some((w) => w.dir === "up")) out.push("corriente");
  return out;
}

/** Del más torpe al más preciso: el primero que alcanza dice cuánto exige el tramo. */
const SKILLS: { mark: string; opt: SolveOptions }[] = [
  { mark: "1", opt: { hold: 18, grow: 5, maxNodes: 20000 } },
  { mark: "2", opt: { hold: 15, grow: 4, maxNodes: 25000 } },
  { mark: "3", opt: { hold: 12, grow: 3, maxNodes: 30000 } },
  { mark: "4", opt: { hold: 9, grow: 2, maxNodes: 40000 } },
  { mark: "5", opt: { hold: 6, grow: 1, maxNodes: 80000 } },
  { mark: "6", opt: { hold: 5, grow: 0, maxNodes: 160000 } },
];

function grade(sim: LevelSim, from: { x: number; y: number }, to: Target, dash: boolean): { mark: string; s: Solution } | null {
  for (const k of SKILLS) {
    for (const t0 of sim.def.movers.length ? [0, 1.1] : [0]) {
      const s = sim.solve(from, to, { ...k.opt, dash, t0 });
      if (s) return { mark: k.mark, s };
    }
  }
  return null;
}

function room(id: string): string {
  const def = composeLevel(1, { name: id, hint: "", mood: "ember", chapter: 1, chunks: ["start", id, "end"] }, CHUNKS);
  const sim = new LevelSim(def);
  const col = (dash: boolean) => {
    const r = grade(sim, def.spawn, goalTarget(def), dash);
    if (!r) return "NO";
    const need = needs(def, def.spawn, goalTarget(def), dash, present(def, dash));
    return `${r.mark} ${(r.s.frames / 60).toFixed(1)}s aire ${r.s.reach.toFixed(1)} exige: ${need.join(" ")}`;
  };
  return `${id.padEnd(17)} sin estallido ${col(false).padEnd(50)} con ${col(true)}`;
}

function level(i: number): boolean {
  const def = LEVELS[i];
  const sim = new LevelSim(def);
  const dash = i >= DASH_LEVEL;
  const stops = [def.spawn, ...def.checkpoints];
  const uses = new Set<Use>();
  const notes: string[] = [];
  let reach = 0;
  const parts: string[] = [];
  let ok = true;
  stops.forEach((from, k) => {
    const to = k + 1 < stops.length ? lampTarget(stops[k + 1]) : goalTarget(def);
    const r = grade(sim, from, to, dash);
    if (!r) ok = false;
    else {
      r.s.uses.forEach((u) => uses.add(u));
      reach = Math.max(reach, r.s.reach);
    }
    parts.push(r ? `${r.mark}:${(r.s.frames / 60).toFixed(0)}s` : "NO LLEGA");
  });
  const flies = def.sparks.map((sp) => {
    const near = stops.map((s) => ({ s, d: Math.hypot(s.x - sp.x, s.y - sp.y) })).sort((a, b) => a.d - b.d);
    const r = near.some(({ s }) => sim.solve(s, sparkTarget(sp), { hold: 5, dash, maxNodes: 90000 }));
    if (!r) ok = false;
    return r ? "*" : "x";
  });
  if (def.sparks.length !== 3) notes.push(`${def.sparks.length} luciérnagas`);
  if ((def.lamps ?? []).length !== def.checkpoints.length && def.checkpoints.length > 0 && i > 0) notes.push("faroles sin texto");
  const idea = def.idea;
  if (idea) {
    const asks = stops.some((from, k) => needs(def, from, k + 1 < stops.length ? lampTarget(stops[k + 1]) : goalTarget(def), dash, [idea]).length > 0);
    if (!asks) notes.push(`se termina sin ${idea}`);
  }
  for (const id of LEVEL_ROOMS[i]) {
    const other = LEVEL_ROOMS.findIndex((list, k) => k !== i && list.includes(id));
    if (other >= 0) notes.push(`${id} se repite en el ${other + 1}`);
  }
  if (notes.length) ok = false;
  console.log(`${ok ? "ok " : "MAL"} ${String(i + 1).padStart(2)} ${def.name.padEnd(16)} ${parts.join(" ").padEnd(28)} aire ${reach.toFixed(1)} ${flies.join("").padEnd(3)} ${idea ? `idea: ${idea} ` : ""}| ${[...uses].join(" ")}${notes.length ? ` | ${notes.join(", ")}` : ""}`);
  return ok;
}

const args = process.argv.slice(2);
if (args[0] === "saltos") process.exitCode = checkJumps() ? 0 : 1;
else if (args[0] === "sala") (args.length > 1 ? args.slice(1) : Object.keys(CHUNKS)).filter((id) => !["start", "end", "rest"].includes(id)).forEach((id) => console.log(room(id)));
else {
  const from = Number(args[0] ?? 1);
  const to = Number(args[1] ?? args[0] ?? LEVELS.length);
  let bad = 0;
  for (let i = from - 1; i < to; i++) if (!level(i)) bad++;
  console.log(bad ? `${bad} niveles con problemas` : "Todos los tramos y luciérnagas se alcanzan");
  process.exitCode = bad ? 1 : 0;
}
