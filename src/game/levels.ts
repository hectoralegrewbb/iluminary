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
  // Capítulo 1: Despertar. Correr y saltar; cada nivel cambia la dirección del recorrido.
  0,
  1,
  S("Escalones", 1, "ember", "La ciudad sube. Mirá arriba: no todo está en el camino.", ["start", "escalinata", "saltoEscalon", "rest", "torreEscalones", "cornisas", "end"]),
  2,
  S("Grietas", 1, "moss", "Para bajar, deslizate por la pared. Para subir, rebotá entre dos.", ["start", "zanja", "grieta", "rest", "chimeneaDoble", "caida", "shaftUp", "end"]),
  S("Vigas", 1, "ember", "Las vigas se atraviesan desde abajo. Abajo y salto te deja caer.", ["start", "andamio", "bajada", "rest", "girders", "torreVigas", "zigzag", "end"]),
  S("Sótano", 1, "moss", "Techos bajos: saltos cortos y precisos.", ["start", "sotanoEntrada", "pasilloBajo", "rest", "dropThrough", "sotanoSalida", "rest", "wall9", "cornisas", "end"]),
  // Capítulo 2: Avenida. Cables, chapas y resortes a cielo abierto.
  4,
  3,
  S("Resortes", 2, "spark", "Los resortes viejos todavía saltan. Después del rebote te queda el doble salto.", ["start", "resorteMuro", "resorteIsla", "rest", "resorteTecho", "springChain", "end"]),
  S("Rebote largo", 2, "spark", "Corré antes de pisar el resorte para llegar más lejos.", ["start", "rebotesCalle", "rest", "reboteSubida", "reboteMaranas", "end"]),
  S("Semáforos", 2, "spark", "Las chapas tienen su ritmo. Esperá el momento justo.", ["start", "chapaSola", "chapasDesfasadas", "rest", "ascensor", "moverY", "end"]),
  S("Tendido", 2, "rose", "Las marañas cuelgan de las paredes. Elegí dónde apoyarte.", ["start", "paredCables", "bajadaCables", "rest", "posteMaranas", "slideTangle", "cableSteps", "end"]),
  S("Avenida", 2, "spark", "La avenida entera. Cada farol es un respiro.", ["start", "avenidaA", "resorteIsla", "rest", "avenidaB", "posteMaranas", "rest", "springCeiling", "end"]),
  // Capítulo 3: Subte. Estallido, recargas y losas, casi todo bajo techo.
  5,
  S("Recargas", 3, "rose", "Las esferas de luz te devuelven el estallido y el salto en el aire.", ["start", "recargaUna", "recargaAlta", "rest", "recargaZigzag", "orbChain", "end"]),
  S("Andén", 3, "rose", "Las losas se desmoronan si te quedás arriba. No frenes.", ["start", "andenLosas", "andenEscalera", "rest", "andenTecho", "crumbleStairs", "end"]),
  S("Túnel", 3, "spark", "Bajo el techo de cables, el estallido va derecho.", ["start", "tunelRecto", "tunelSube", "rest", "tunelOrbes", "dashCables", "end"]),
  S("Vías", 3, "rose", "Losas y chapas. Mirá el ritmo antes de saltar.", ["start", "viasChapa", "viasCruce", "rest", "crumbleDash", "chapasDesfasadas", "end"]),
  S("Derrumbe", 3, "rose", "Todo se cae y el camino es hacia arriba. Subí rápido.", ["start", "derrumbeTorre", "derrumbeOrbes", "rest", "crumbleWall", "crumbleBridge", "orbClimb", "end"]),
  S("Subte", 3, "spark", "La última estación antes del invernadero.", ["start", "subteA", "recargaZigzag", "rest", "subteB", "tunelOrbes", "rest", "andenTecho", "viasCruce", "end"]),
  // Capítulo 4: Invernadero. Cristales que piden luz y hollín que la teme.
  6,
  S("Hollín", 4, "moss", "El hollín es sólido en la oscuridad. Saltá cerca para abrirlo. Caminando no se abre.", ["start", "hollinPuerta", "hollinEscalera", "rest", "hollinTecho", "curtainWall", "curtainMaze", "end"]),
  S("Vitrales", 4, "spark", "Los cristales lejanos necesitan un estallido para encenderse.", ["start", "vitralPuente", "vitralTorre", "rest", "vitralLejos", "crystalDash", "end"]),
  S("Raíces", 4, "moss", "Sobre el hollín no saltes: tu luz lo abre bajo tus pies. O sí, si querés bajar.", ["start", "raicesPiso", "raicesSotano", "rest", "hollinPit", "curtainWall", "curtainFloor", "end"]),
  S("Penumbra", 4, "moss", "Cristales que necesitan luz y hollín que se abre con ella.", ["start", "penumbraA", "rest", "penumbraB", "crystalStairs", "hollinEscalera", "end"]),
  S("Brotes", 4, "moss", "Resortes entre cristales y hollín. Todo crece junto.", ["start", "brotesA", "sproutSprings", "rest", "brotesB", "resorteTecho", "end"]),
  S("Invernadero", 4, "moss", "El invernadero roto. Respirá en cada farol.", ["start", "vitralTorre", "hollinTecho", "rest", "penumbraA", "brotesB", "rest", "raicesSotano", "vitralLejos", "end"]),
  // Capítulo 5: Ascenso. El aire empuja hacia la superficie.
  S("Ventilación", 5, "ember", "Las corrientes de aire te suben. Dejate llevar.", ["start", "ventilaUna", "ventilaHueco", "rest", "updraftPit", "updraftChain", "end"]),
  S("Corriente", 5, "spark", "El viento empuja de costado. A favor volás, en contra estallá.", ["start", "vientoAFavor", "rest", "vientoEnContra", "vientoCruzado", "windHelp", "end"]),
  S("Chimenea", 5, "ember", "Arriba se siente un aire distinto. No pares de subir.", ["start", "chimeneaAlta", "rest", "chimeneaParedes", "shaftTangle", "chimney", "updraftChain", "end"]),
  S("Tormenta", 5, "rose", "Viento, losas y cables. La ciudad no te la hace fácil.", ["start", "tormentaLosas", "tormentaSube", "rest", "windCables", "crumbleBridge", "windAgainst", "end"]),
  S("Grúa", 5, "spark", "Las grúas todavía se mueven solas, y el viento las empuja.", ["start", "gruaViento", "gruaAlta", "rest", "moverChain", "vientoCruzado", "end"]),
  S("Último tramo", 5, "ember", "Todo lo que sabés, una última vez. El sol está cerca.", ["start", "ultimoA", "rest", "ultimoB", "chimeneaParedes", "rest", "tormentaSube", "gruaAlta", "rest", "finalClimb", "end"]),
  7,
];

const LEGACY_CHAPTER: Record<number, number> = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5 };

export const LEVELS: LevelDef[] = PLAN.map((entry, i) => {
  if (typeof entry === "number") return { ...LEGACY[entry], id: i + 1, chapter: LEGACY_CHAPTER[entry] };
  return composeLevel(i + 1, entry, CHUNKS);
});
