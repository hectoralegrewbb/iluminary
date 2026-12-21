import { CHUNKS } from "@/game/chunks";
import { composeLevel, type LevelSpec } from "@/game/compose";
import { LEGACY } from "@/game/legacyLevels";
import type { LevelDef } from "@/game/levelTypes";

export * from "@/game/levelTypes";

/**
 * Los 35 niveles en 5 capítulos, con curva estilo Celeste: cada capítulo presenta un elemento,
 * lo combina con lo anterior y cierra con un examen más largo. Los números son los de la
 * primera versión hechos a mano; el resto se arma con piezas de chunks.ts.
 */

export const CHAPTERS = ["Despertar", "Avenida", "Subte", "Invernadero", "Ascenso"];

type PlanEntry = number | LevelSpec;

const S = (name: string, chapter: number, mood: LevelDef["mood"], hint: string, chunks: string[]): LevelSpec => ({ name, chapter, mood, hint, chunks });

const PLAN: PlanEntry[] = [
  // Capítulo 1: Despertar
  0,
  1,
  S("Escalones", 1, "ember", "Los escalones esperan. No frenes arriba.", ["start", "stepUp3", "gap4", "stepUp3", "rest", "pillars", "stepDown3", "gap7", "end"]),
  2,
  S("Grietas", 1, "moss", "Entre dos paredes, saltá de una a otra para subir.", ["start", "gap7", "wall7", "rest", "shaftUp", "gap11", "pillars", "end"]),
  S("Vigas", 1, "ember", "Abajo y salto te deja caer de una viga.", ["start", "girders", "dropThrough", "rest", "zigzag", "gap4", "girders", "end"]),
  S("Sótano", 1, "moss", "Todo lo que aprendiste, junto. Tomate tu tiempo.", ["start", "pillars", "gap11", "wall7", "rest", "shaftUp", "dropThrough", "zigzag", "rest", "wall9", "gap11", "end"]),
  // Capítulo 2: Avenida
  4,
  3,
  S("Resortes", 2, "spark", "Los resortes viejos todavía saltan. Pisalos.", ["start", "springUp", "cablePit", "rest", "springPit", "flat", "springUp", "end"]),
  S("Rebote largo", 2, "spark", "Corré antes de pisar el resorte para llegar más lejos.", ["start", "cableField", "springChain", "rest", "springPit", "tangleCeiling", "end"]),
  S("Semáforos", 2, "spark", "Las chapas tienen su ritmo. Esperá el momento.", ["start", "moverX", "cablePit", "rest", "moverY", "moverX", "cableSteps", "end"]),
  S("Tendido", 2, "rose", "Los cables cuelgan de las paredes. Deslizate con cuidado.", ["start", "cableSteps", "slideTangle", "rest", "shaftTangle", "gap11Cables", "tangleCeiling", "end"]),
  S("Avenida", 2, "spark", "La avenida entera. Cada farol es un respiro.", ["start", "cableField", "moverChain", "rest", "springCeiling", "slideTangle", "shaftTangle", "rest", "springChain", "moverY", "gap11Cables", "end"]),
  // Capítulo 3: Subte
  5,
  S("Recargas", 3, "rose", "Las esferas de luz te devuelven el estallido en el aire.", ["start", "dashGap", "orbGap", "rest", "orbClimb", "dashUp", "end"]),
  S("Andén", 3, "rose", "Las losas se desmoronan si te quedás arriba. Seguí.", ["start", "crumbleBridge", "crumbleStairs", "rest", "cablePit", "crumbleBridge", "end"]),
  S("Túnel", 3, "spark", "Bajo el techo de cables, el estallido va derecho.", ["start", "dashCables", "orbWall", "rest", "crumbleDash", "orbGap", "end"]),
  S("Vías", 3, "rose", "Losas, chapas y cables. Mirá antes de saltar.", ["start", "dashGap", "crumbleWall", "rest", "dashCables", "moverX", "crumbleStairs", "end"]),
  S("Derrumbe", 3, "rose", "Todo se cae. Subí rápido.", ["start", "crumbleStairs", "shaftTangle", "rest", "crumbleDash", "crumbleWall", "orbClimb", "end"]),
  S("Subte", 3, "spark", "El último andén antes del invernadero.", ["start", "orbChain", "crumbleBridge", "rest", "dashUp", "dashCables", "orbWall", "rest", "crumbleDash", "springCeiling", "orbGap", "end"]),
  // Capítulo 4: Invernadero
  6,
  S("Hollín", 4, "moss", "El hollín es sólido en la oscuridad. Saltá cerca para abrirlo; caminando no se abre.", ["start", "curtainWall", "curtainFloor", "rest", "curtainMaze", "flat", "end"]),
  S("Vitrales", 4, "spark", "Los cristales lejanos necesitan un estallido para encenderse.", ["start", "crystalBridge", "crystalStairs", "rest", "crystalDash", "dashGap", "end"]),
  S("Raíces", 4, "moss", "Sobre el hollín, no saltes: tu luz lo abre bajo tus pies.", ["start", "curtainWall", "shaftTangle", "rest", "hollinPit", "curtainMaze", "end"]),
  S("Penumbra", 4, "moss", "Cristales que necesitan luz y hollín que la odia.", ["start", "crystalDash", "hollinPit", "rest", "orbGap", "curtainFloor", "crystalStairs", "end"]),
  S("Brotes", 4, "moss", "Resortes, cristales y hollín: todo crece junto.", ["start", "sproutSprings", "crystalBridge", "rest", "springPit", "curtainWall", "sproutSprings", "end"]),
  S("Invernadero", 4, "moss", "El invernadero roto. Respirá en cada farol.", ["start", "crystalStairs", "curtainMaze", "rest", "hollinPit", "orbChain", "rest", "crystalDash", "sproutSprings", "crumbleWall", "curtainFloor", "end"]),
  // Capítulo 5: Ascenso
  S("Ventilación", 5, "ember", "Las corrientes de aire te suben. Dejate llevar.", ["start", "updraftPit", "flat", "chimney", "rest", "updraftChain", "end"]),
  S("Corriente", 5, "spark", "El viento empuja de costado. A favor, volás; en contra, estallá.", ["start", "windHelp", "rest", "windAgainst", "windCables", "end"]),
  S("Chimenea", 5, "ember", "Arriba se siente un aire distinto.", ["start", "chimney", "shaftTangle", "rest", "updraftChain", "finalClimb", "end"]),
  S("Tormenta", 5, "rose", "Viento, losas y cables. La ciudad no te la hace fácil.", ["start", "windCables", "crumbleDash", "rest", "windAgainst", "crumbleBridge", "updraftPit", "end"]),
  S("Grúa", 5, "spark", "Las grúas todavía se mueven solas.", ["start", "moverChain", "windHelp", "rest", "orbChain", "finalClimb", "end"]),
  S("Último tramo", 5, "ember", "Todo lo que sabés, una última vez. El sol está cerca.", ["start", "updraftChain", "crystalDash", "rest", "windCables", "hollinPit", "springCeiling", "rest", "orbChain", "chimney", "finalClimb", "dashUp", "end"]),
  7,
];

const LEGACY_CHAPTER: Record<number, number> = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5 };

export const LEVELS: LevelDef[] = PLAN.map((entry, i) => {
  if (typeof entry === "number") return { ...LEGACY[entry], id: i + 1, chapter: LEGACY_CHAPTER[entry] };
  return composeLevel(i + 1, entry, CHUNKS);
});
