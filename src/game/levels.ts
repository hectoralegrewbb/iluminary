import { ADDED_FROM, DASH_ID, EXTRA_CHAPTER, LEVEL_IDS, LEVEL_SOUNDS, SEWER_FROM, chapterOf, chapterTheme, indexOfLevel } from "@/game/campaign";
import { CHUNKS } from "@/game/chunks";
import { CITY_PLAN, FOREST_PLAN } from "@/game/plans";
import { ADDED_PLAN } from "@/game/plansAdded";
import { SEWER_PLAN } from "@/game/plansSewer";
import { composeLevel, type LevelSpec } from "@/game/compose";
import custom from "@/game/customLevels.json";
import { LEGACY } from "@/game/legacyLevels";
import { SCRIPT } from "@/game/cast/script";
import { logbookThings } from "@/game/logbook/places";
import { LEAKS } from "@/game/decor/leaks";
import { LOCAL } from "@/game/localLevels";
import { docToDef, parseDoc, placeThings } from "@/game/levelDoc";
import type { LevelDef } from "@/game/levelTypes";

export * from "@/game/levelTypes";

/**
 * Los niveles de la campaña. Acá están los de la ciudad en ruinas; las cloacas, en plansSewer.ts; las naves, los
 * cielos y el bosque, en plans.ts, y los que se suman para Steam, en plansAdded.ts. El orden en que se juegan y
 * a qué capítulo van lo da CHAPTERS (campaign.ts). Cada nivel enseña una idea (`idea`): la primera sala la presenta,
 * la segunda la practica y, después del farol, vuelve con una vuelta más. El último de cada zona
 * es el examen y usa salas propias. `npm run validar` comprueba que todo se alcance, que haya tres
 * luciérnagas, que la idea haga falta de verdad y que ninguna sala se repita.
 */

/** Niveles hechos en el editor (`customLevels.json`): reemplazan a uno del juego o se suman al final. */
export const EDITED = (custom.levels as unknown[]).map(parseDoc);
/** Con los guardados en este navegador, que van primero. */
const IN_PLAY = [...LOCAL, ...EDITED.filter((d) => !LOCAL.some((l) => l.key === d.key || (!!d.slot && l.slot === d.slot)))];


/** Índice del nivel donde el robot recuerda el estallido. Antes, el botón de luz solo late. */
export const DASH_LEVEL = indexOfLevel(DASH_ID);

type PlanEntry = number | LevelSpec;

type Extra = Pick<LevelSpec, "fresh" | "idea" | "lamps" | "tower" | "dawn">;

const S = (name: string, zone: number, mood: LevelDef["mood"], hint: string, chunks: string[], extra: Extra = {}): LevelSpec => ({ name, zone, mood, hint, chunks, ...extra });

/** Por id: el primero es el 1. */
const PLAN: PlanEntry[] = [
  // Zona 1: Despertar. Correr, saltar, paredes y vigas. Cada nivel cambia la dirección del recorrido.
  0,
  1,
  S("Escalones", 1, "ember", "La ciudad sube. Mirá arriba: no todo está en el camino.", ["start", "escalinata", "saltoEscalon", "rest", "torreEscalones", "cornisas", "end"], {
    lamps: ["Subí en zigzag. El segundo salto también sirve para corregir."],
  }),
  2,
  S("Grietas", 1, "moss", "Rebotá entre dos paredes para subir: saltá apenas toques cada una.", ["start", "shaftUp", "grieta", "rest", "zanja", "caida", "chimeneaDoble", "end"], {
    fresh: "subir por las paredes",
    idea: "muro",
    lamps: ["Bajar también es camino. Lo que se ve oscuro puede tener piso."],
  }),
  S("Vigas", 1, "ember", "Las vigas se atraviesan desde abajo. Saltá sin miedo a golpearte.", ["start", "girders", "andamio", "rest", "bajada", "zigzag", "torreVigas", "end"], {
    fresh: "vigas",
    lamps: ["Parado en una viga, {abajo} y {salto} te deja caer."],
  }),
  S("Sótano", 1, "moss", "Techos bajos: tocá el salto apenas, no lo mantengas.", ["start", "sotanoEntrada", "pasilloBajo", "rest", "dropThrough", "sotanoSalida", "rest", "wall9", "sotanoFinal", "end"], {
    lamps: ["Paredes y vigas en el mismo cuarto. Ya sabés las dos.", "Una pared sola también se sube: saltá, volvé y agarrate más arriba."],
  }),
  // Zona 2: Avenida. Cables, chapas y resortes a cielo abierto.
  4,
  3,
  S("Resortes", 2, "spark", "Los resortes viejos todavía saltan. Caé encima y dejate llevar.", ["start", "resorteMuro", "resorteIsla", "rest", "resorteTecho", "springChain", "end"], {
    fresh: "resortes",
    idea: "resorte",
    lamps: ["Después del rebote te queda el salto en el aire. Guardalo para el final."],
  }),
  S("Rebote largo", 2, "spark", "Corré antes de pisar el resorte: la carrera se va con vos.", ["start", "reboteSubida", "rest", "rebotesCalle", "rest", "reboteMaranas", "end"], {
    idea: "resorte",
    lamps: ["Cada rebote deja más alto el que sigue.", "Bajo las marañas, no uses el segundo salto arriba de todo."],
  }),
  S("Semáforos", 2, "spark", "Las chapas tienen su ritmo. Miralas una vuelta antes de saltar.", ["start", "chapaSola", "chapasDesfasadas", "rest", "moverY", "ascensor", "end"], {
    idea: "chapa",
    lamps: ["Las que suben te dejan más alto si saltás cuando llegan arriba."],
  }),
  S("Tendido", 2, "rose", "Las marañas cuelgan de las paredes. Elegí dónde apoyarte.", ["start", "cableSteps", "slideTangle", "rest", "posteMaranas", "rest", "paredCables", "bajadaCables", "end"], {
    lamps: ["Soltate de la pared antes de la maraña y volvé a agarrarte abajo.", "Ahora hacia arriba: rebotá en los tramos limpios."],
  }),
  S("Avenida", 2, "spark", "La avenida entera. Cada farol es un respiro.", ["start", "avenidaA", "avenidaC", "rest", "avenidaB", "rest", "springCeiling", "avenidaD", "end"], {
    idea: "resorte",
    lamps: ["Las chapas van desfasadas: esperá a que se acerquen.", "Último tramo. No pares de rebotar."],
  }),
  // Zona 3: Subte. Estallido, recargas y losas, casi todo bajo techo.
  S("Estallido", 3, "ember", "Tu luz recordó cómo empujar. En el aire, {luz} te lanza de costado, derecho y sin caer.", ["start", "estallidoPozo", "estallidoVentana", "rest", "estallidoTecho", "estallidoHuecos", "end"], {
    fresh: "el estallido",
    idea: "estallido",
    lamps: ["Bajo los cables va derecho: no cae mientras dura. Se recarga al pisar o deslizar."],
  }),
  S("Recargas", 3, "rose", "Las esferas te devuelven el estallido y el salto. Pasá por el medio.", ["start", "recargaUna", "recargaAlta", "rest", "recargaZigzag", "orbChain", "end"], {
    fresh: "recargas",
    idea: "recarga",
    lamps: ["Una esfera atrás de la otra: estallá recién cuando tengas la próxima a la vista."],
  }),
  S("Andén", 3, "rose", "Las losas se desmoronan si te quedás arriba. No frenes.", ["start", "andenLosas", "crumbleStairs", "rest", "andenEscalera", "andenTecho", "end"], {
    fresh: "losas",
    idea: "losa",
    lamps: ["Si dudás, volvé: la losa se rehace en unos segundos."],
  }),
  S("Túnel", 3, "spark", "Con el techo electrificado no hay salto alto que valga. Estallá derecho.", ["start", "dashCables", "tunelRecto", "rest", "tunelSube", "tunelOrbes", "end"], {
    idea: "estallido",
    lamps: ["Las esferas están a mitad de camino: saltá, estallá, recargá, estallá."],
  }),
  S("Vías", 3, "rose", "La chapa viene y se va, la losa no espera. Contá antes de saltar.", ["start", "viasCruce", "rest", "viasChapa", "rest", "crumbleDash", "rest", "viasFinal", "end"], {
    idea: "losa",
    lamps: ["La chapa vuelve. Siempre vuelve.", "Sin chapas de por medio: de losa en losa con un estallido.", "La última vía. Contá una vuelta y salí."],
  }),
  S("Derrumbe", 3, "rose", "Todo se cae y el camino es hacia arriba. Subí rápido.", ["start", "derrumbeTorre", "crumbleWall", "rest", "orbClimb", "rest", "derrumbeOrbes", "derrumbeFinal", "end"], {
    idea: "losa",
    lamps: ["Colgado de una pared, el estallido te despega hacia el otro lado.", "Dos esferas y ningún piso. Mirá la segunda antes de saltar."],
  }),
  S("Subte", 3, "spark", "La última estación. Más allá, las vías se hunden.", ["start", "subteA", "subteC", "rest", "subteB", "subteD", "rest", "subteE", "end"], {
    idea: "recarga",
    lamps: ["Chapa, esfera, losa. Uno por vez.", "La salida está arriba. Todo lo del subte, junto."],
  }),
  // Zona 4: Invernadero. Cristales que piden luz y hollín que la teme.
  6,
  S("Hollín", 4, "moss", "El hollín es sólido en la oscuridad. Saltá cerca para abrirlo. Caminando no se abre.", ["start", "hollinPuerta", "curtainWall", "rest", "hollinEscalera", "curtainMaze", "hollinTecho", "end"], {
    fresh: "hollín",
    idea: "hollin",
    lamps: ["Se vuelve a cerrar enseguida. Abrí y pasá en el mismo salto."],
  }),
  S("Vitrales", 4, "spark", "Los cristales lejanos necesitan una luz más fuerte que tus pasos.", ["start", "vitralPuente", "vitralTorre", "rest", "crystalDash", "vitralLejos", "end"], {
    idea: "cristal",
    lamps: ["Estallá hacia el cristal: la luz llega antes que vos y lo encuentra listo."],
  }),
  S("Raíces", 4, "moss", "Sobre el hollín no saltes: tu luz lo abre bajo tus pies.", ["start", "raicesPiso", "curtainFloor", "rest", "raicesSotano", "hollinPit", "end"], {
    lamps: ["¿Y si abajo hubiera algo? Acá sí podés saltar."],
  }),
  S("Penumbra", 4, "moss", "Un cristal pide luz, el hollín se abre con ella. Pensá qué te conviene.", ["start", "crystalStairs", "penumbraB", "rest", "penumbraA", "penumbraC", "end"], {
    idea: "cristal",
    lamps: ["La misma luz que te sostiene te abre la pared."],
  }),
  S("Brotes", 4, "moss", "Resortes entre cristales. El rebote no alumbra: el salto en el aire, sí.", ["start", "brotesA", "brotesB", "rest", "sproutSprings", "brotesC", "end"], {
    idea: "cristal",
    lamps: ["Encendé el cristal mientras caés, no antes."],
  }),
  S("Invernadero", 4, "moss", "El invernadero roto. Respirá en cada farol.", ["start", "invernaderoA", "invernaderoC", "rest", "invernaderoB", "rest", "invernaderoD", "end"], {
    idea: "cristal",
    lamps: ["Rebote, cristal, rebote. El hollín guarda la salida.", "Hacia arriba, de luz en luz."],
  }),
  // Zona 5: Ascenso. El aire empuja hacia la superficie.
  S("Ventilación", 5, "ember", "Las corrientes de aire te suben. Entrá y dejate llevar.", ["start", "ventilaUna", "updraftPit", "rest", "ventilaHueco", "updraftChain", "end"], {
    fresh: "corrientes",
    idea: "corriente",
    lamps: ["La corriente te devuelve el salto en el aire. Usalo al salir por arriba."],
  }),
  S("Corriente", 5, "spark", "El viento empuja de costado. A favor llegás más lejos.", ["start", "vientoAFavor", "rest", "windHelp", "rest", "vientoEnContra", "rest", "windAgainst", "rest", "vientoCruzado", "end"], {
    fresh: "viento de costado",
    idea: "viento",
    lamps: ["Con el viento atrás, soltá la dirección antes de caer.", "En contra, saltá más tarde y estallá para no perder terreno.", "De a tramos cortos. El viento no se cansa; vos tampoco.", "Ahora de los dos lados."],
  }),
  S("Chimenea", 5, "ember", "Arriba se siente un aire distinto. No pares de subir.", ["start", "chimney", "chimeneaAlta", "rest", "chimeneaParedes", "chimeneaFinal", "end"], {
    idea: "corriente",
    lamps: ["De corriente en corriente. Esquivá las marañas moviéndote apenas."],
  }),
  S("Tormenta", 5, "rose", "Viento, losas y cables. La ciudad no te la hace fácil.", ["start", "crumbleBridge", "tormentaLosas", "rest", "windCables", "tormentaSube", "end"], {
    idea: "losa",
    lamps: ["Con viento a favor pasás de largo: soltá la dirección antes de caer."],
  }),
  S("Grúa", 5, "spark", "Las grúas todavía se mueven solas, y el viento las empuja.", ["start", "moverChain", "gruaAlta", "rest", "gruaViento", "gruaFinal", "end"], {
    idea: "chapa",
    lamps: ["Parado en la chapa el viento también te corre. Caminá en contra para quedarte."],
  }),
  S("Último tramo", 5, "ember", "Todo lo que sabés, una última vez. Arriba hay luz.", ["start", "ultimoA", "rest", "ultimoB", "ultimoC", "rest", "ultimoD", "rest", "finalClimb", "end"], {
    lamps: ["Resorte, cristal, viento y losa, en ese orden.", "Corriente, chapa, hollín, esfera, cristal. Confiá en tu luz.", "Un aire tibio baja desde arriba."],
  }),
  S("Superficie", 5, "ember", "Arriba se filtra una luz que no es tuya. Subí.", ["solCristales", "solHollin", "solViento", "solChapas", "solPozo", "solEsferas", "solSalida"], {
    tower: true,
    dawn: true,
    lamps: [
      "El rebote te lleva hasta el hollín. La luz la ponés vos.",
      "Cada losa aguanta un suspiro. No te quedes a mirar.",
      "La corriente te suelta alto. Buscá la chapa.",
      "Bajo la maraña, derecho. Después, de pared en pared.",
      "Sin piso. De esfera en esfera.",
      "Ya casi.",
    ],
  }),
  ...CITY_PLAN,
  ...FOREST_PLAN,
];

const LEGACY_ZONE: Record<number, number> = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 6: 4 };

const entryOf = (id: number): PlanEntry => (id >= ADDED_FROM ? ADDED_PLAN[id] : id >= SEWER_FROM ? SEWER_PLAN[id - SEWER_FROM] : PLAN[id - 1]);

/** Salas de cada nivel armado con piezas (vacío si se hizo en el editor), para que el validador revise que no se repitan. */
export const LEVEL_ROOMS: string[][] = LEVEL_IDS.map(entryOf).map((entry) => (typeof entry === "number" ? [] : entry.chunks.filter((c) => !["start", "rest", "end"].includes(c))));

/** Suma los personajes del guion (cast/script.ts), la laptop y la memoria sin tocar el nivel original. */
function withCast(def: LevelDef): LevelDef {
  const cast = [...(SCRIPT[def.id] ?? []), ...logbookThings(def.id), ...(LEAKS[def.id] ?? [])];
  if (!cast.length) return def;
  const out = { ...def, props: [...(def.props ?? [])] };
  placeThings(out, cast);
  return out;
}

const CAMPAIGN: LevelDef[] = LEVEL_IDS.map((id) => {
  const entry = entryOf(id);
  const def = typeof entry === "number" ? { ...LEGACY[entry], id, zone: LEGACY_ZONE[entry] } : composeLevel(id, entry, CHUNKS);
  return withCast({ ...def, theme: def.theme ?? chapterTheme(id), chapter: chapterOf(id), sound: def.sound ?? LEVEL_SOUNDS[id] });
});

/** El último nivel de la historia. Los nuevos del editor vienen después. */
export const LAST_LEVEL = CAMPAIGN.length - 1;

export const LEVELS: LevelDef[] = [
  ...CAMPAIGN.map((def, i) => {
    const doc = IN_PLAY.find((d) => d.slot === def.id);
    if (!doc) return def;
    LEVEL_ROOMS[i] = [];
    return { ...docToDef(doc), chapter: def.chapter, zone: def.zone, sound: doc.chapter };
  }),
  ...IN_PLAY.filter((d) => !d.slot).map((doc) => ({ ...docToDef(doc), chapter: EXTRA_CHAPTER })),
];
