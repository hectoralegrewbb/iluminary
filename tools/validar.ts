import { LEVEL_IDS, levelNumber } from "@/game/campaign";
import { CHUNKS } from "@/game/chunks";
import { composeLevel } from "@/game/compose";
import { DASH_LEVEL, LEVELS, LEVEL_ROOMS } from "@/game/levels";
import { staticGrid, type LevelDef } from "@/game/levelTypes";
import { createWater, leaks } from "@/game/water/water";
import { goalTarget, grade, gradeGoal, lampTarget, reaches, sparkTarget } from "@/sim/dificultad";
import { checkClimbs } from "./trepar";
import { showCurve } from "./curva";
import { checkEditor } from "./editorCheck";
import { checkCast } from "./personajes";
import { checkTexts } from "./textos";
import { checkLanguages, writeTemplate } from "./idiomas";
import { checkJumps } from "./saltos";
import { LevelSim, without, type SolveOptions, type Target, type Use } from "@/sim/simulador";

/**
 * Valida los niveles jugándolos: cada tramo entre faroles y cada luciérnaga tienen que alcanzarse.
 *   npm run validar              todos los niveles
 *   npm run validar -- 12 20     del 12 al 20
 *   npm run validar -- sala X    una sala suelta de chunks.ts, con su dificultad
 *   npm run validar -- sala ciudad X  igual, con paredes lisas como en la ciudad y el bosque
 *   npm run validar -- curva 1 62  cuánto le cuesta cada salto a un jugador torpe, nivel por nivel
 *   npm run validar -- trepar 45 62  que ninguna pared suelta se pueda trepar entera
 *   npm run validar -- textos      que las correcciones de texto encuentren su lugar y se puedan leer
 *   npm run validar -- idiomas     cómo está cada traducción y qué letras le faltan a la fuente (idiomas.ts)
 *   npm run validar -- plantilla en  arma o completa el archivo de un idioma para traducirlo
 *   npm run validar -- personajes  que cada personaje esté en un lugar seguro
 *   npm run validar -- editor    que todo lo de los registros se pueda poner, guardar, abrir y jugar
 *   npm run validar -- saltos    cuántas veces de 100 le sale cada salto del 43 y 44 a un jugador torpe
 * Los números son los que ve el jugador, no los id (campaign.ts).
 */

/** Estos se quitan del mapa; los otros alcanzan con prohibir tocarlos. */
const REMOVABLE: Use[] = ["resorte", "recarga", "losa", "cristal", "chapa", "viento", "corriente", "flotador", "senda", "toldo", "tren", "contrapeso", "tubo"];
const TOUCHED: Use[] = ["resorte", "recarga", "losa", "hollin", "cristal", "chapa", "muro", "valvula", "flotador", "senda", "toldo", "tren", "contrapeso", "tubo"];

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
  if (def.waters?.some((w) => w.kind === "raft")) out.push("flotador");
  if (def.waters?.some((w) => w.channel)) out.push("valvula");
  if (def.streets?.some((s) => s.kind === "crossing")) out.push("senda");
  if (def.streets?.some((s) => s.kind === "awning")) out.push("toldo");
  for (const [kind, use] of [["train", "tren"], ["hoist", "contrapeso"], ["chute", "tubo"]] as const) if (def.rigs?.some((r) => r.kind === kind)) out.push(use);
  return out;
}

/** `ciudad`: con las paredes lisas de la ciudad y el bosque, donde una pared suelta no se trepa. */
function room(id: string, smooth = false): string {
  const def = composeLevel(1, { name: id, hint: "", mood: "ember", zone: 1, theme: smooth ? "city" : undefined, chunks: ["start", id, "end"] }, CHUNKS);
  const sim = new LevelSim(def);
  const col = (dash: boolean) => {
    const r = grade(sim, def.spawn, goalTarget(def), dash);
    if (!r) return "NO";
    const need = needs(def, def.spawn, goalTarget(def), dash, present(def, dash));
    return `${r.mark} ${(r.s.frames / 60).toFixed(1)}s aire ${r.s.reach.toFixed(1)} exige: ${need.join(" ")}`;
  };
  return `${id.padEnd(17)} sin estallido ${col(false).padEnd(50)} con ${col(true)}`;
}

/** Con el disco en la mano, seguir hasta algún farol o hasta la salida. */
function returns(sim: LevelSim, stops: { x: number; y: number }[], disc: { x: number; y: number }, dash: boolean): boolean {
  for (const from of [...stops].reverse()) {
    const got = grade(sim, from, sparkTarget(disc), dash);
    if (got && [...stops.slice(1).map(lampTarget), goalTarget(sim.def)].some((to) => grade(sim, got.s.end, to, dash))) return true;
  }
  return false;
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
    const r = k + 1 < stops.length ? grade(sim, from, lampTarget(stops[k + 1]), dash) : gradeGoal(sim, from, dash);
    if (!r) ok = false;
    else {
      r.s.uses.forEach((u) => uses.add(u));
      reach = Math.max(reach, r.s.reach);
    }
    parts.push(r ? `${r.mark}:${(r.s.frames / 60).toFixed(0)}s` : "NO LLEGA");
  });
  const flies: string[] = def.sparks.map((sp) => {
    const got = reaches(sim, stops, sp, dash);
    if (!got) ok = false;
    return got ? "*" : "x";
  });
  // las memorias y las cintas también
  for (const d of (def.props ?? []).filter((p) => p.kind === "disc" || p.kind === "tape")) {
    const got = reaches(sim, stops, d, dash);
    if (!got) ok = false;
    // de un escondite también hay que poder volver, a un farol o a la salida
    if (got && d.kind === "disc" && !returns(sim, stops, d, dash)) notes.push("de la memoria no se vuelve");
    notes.push(...(got ? [] : [`no se llega a la ${d.kind === "disc" ? "memoria" : "cinta"}`]));
    if (got) flies.push(d.kind === "disc" ? "D" : "C");
  }
  for (const k of leaks(createWater(def.waters, staticGrid(def)))) notes.push(`el agua se escapa por ${k.x},${k.y}`);
  if (def.sparks.length !== 3) notes.push(`${def.sparks.length} luciérnagas`);
  if ((def.lamps ?? []).length !== def.checkpoints.length && def.checkpoints.length > 0 && i > 0) notes.push("faroles sin texto");
  const idea = def.idea;
  if (idea) {
    const asks = stops.some((from, k) => needs(def, from, k + 1 < stops.length ? lampTarget(stops[k + 1]) : goalTarget(def), dash, [idea]).length > 0);
    if (!asks) notes.push(`se termina sin ${idea}`);
  }
  for (const id of LEVEL_ROOMS[i] ?? []) {
    const other = LEVEL_ROOMS.findIndex((list, k) => k !== i && list.includes(id));
    if (other >= 0) notes.push(`${id} se repite en el ${other + 1}`);
  }
  if (notes.length) ok = false;
  console.log(`${ok ? "ok " : "MAL"} ${String(i + 1).padStart(2)} ${def.name.padEnd(16)} ${parts.join(" ").padEnd(28)} aire ${reach.toFixed(1)} ${flies.join("").padEnd(3)} ${idea ? `idea: ${idea} ` : ""}| ${[...uses].join(" ")}${notes.length ? ` | ${notes.join(", ")}` : ""}`);
  return ok;
}

const args = process.argv.slice(2);
if (args[0] === "saltos") process.exitCode = checkJumps() ? 0 : 1;
else if (args[0] === "curva") showCurve(Number(args[1] ?? 1), Number(args[2] ?? LEVELS.length));
else if (args[0] === "trepar") process.exitCode = checkClimbs(Number(args[1] ?? levelNumber(36)), Number(args[2] ?? args[1] ?? LEVEL_IDS.length)) ? 0 : 1;
else if (args[0] === "personajes") process.exitCode = checkCast() ? 0 : 1;
else if (args[0] === "textos") process.exitCode = checkTexts() ? 0 : 1;
else if (args[0] === "idiomas") process.exitCode = checkLanguages(args[1]) ? 0 : 1;
else if (args[0] === "plantilla") process.exitCode = writeTemplate(args[1] ?? "") ? 0 : 1;
else if (args[0] === "editor") process.exitCode = checkEditor() ? 0 : 1;
else if (args[0] === "sala" && args[1] === "ciudad") args.slice(2).forEach((id) => console.log(room(id, true)));
else if (args[0] === "sala") (args.length > 1 ? args.slice(1) : Object.keys(CHUNKS)).filter((id) => !["start", "end", "rest"].includes(id)).forEach((id) => console.log(room(id)));
else {
  const from = Number(args[0] ?? 1);
  const to = Number(args[1] ?? args[0] ?? LEVELS.length);
  let bad = 0;
  for (let i = from - 1; i < to; i++) if (!level(i)) bad++;
  console.log(bad ? `${bad} niveles con problemas` : "Todos los tramos, luciérnagas, memorias y cintas se alcanzan");
  process.exitCode = bad ? 1 : 0;
}
