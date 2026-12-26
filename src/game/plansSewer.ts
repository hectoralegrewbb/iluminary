import { FLOOD_SOUND, SEWER, WASTE_SOUND } from "@/game/campaign";
import type { LevelSpec } from "@/game/compose";

/**
 * Las cloacas (rooms11.ts). Cada nivel le pide otra cosa al agua; el último junta todo y sale al invernadero.
 * El lugar en esta lista da el id (101, 102...); en qué orden se juegan lo dice LEVEL_IDS (campaign.ts).
 */

type Extra = Partial<Pick<LevelSpec, "fresh" | "idea" | "lamps" | "tower" | "sound">>;
const W = (name: string, mood: LevelSpec["mood"], hint: string, chunks: string[], extra: Extra = {}): LevelSpec => ({ name, chapter: SEWER, mood, hint, chunks, backdrop: "sewer", ...extra });

export const SEWER_PLAN: LevelSpec[] = [
  W("Filtración", "spark", "Hasta la rodilla se camina. Donde hay puntitos rosas, el agua te tapa.", ["start", "aguaCharcos", "aguaPozo", "rest", "aguaSifon", "rest", "aguaCisterna", "end"], {
    fresh: "el agua",
    lamps: ["Tapado, tu luz aguanta un momento. Alcanza para pasar por abajo.", "Si caés, buscá una pared y trepá."],
  }),
  W("Válvulas", "ember", "Una válvula mueve el agua por un rato. Girala y corré.", ["start", "valvulaBaja", "rest", "valvulaSube", "rest", "valvulaCambia", "rest", "valvulaCorta", "end"], {
    fresh: "válvulas",
    idea: "valvula",
    lamps: ["Abajo hay una válvula y una tabla. Girala y subite: no dura.", "Lo que se vacía de un lado se llena del otro.", "La cascada también tiene su válvula. Está arriba, y vuelve rápido."],
  }),
  W("A la deriva", "spark", "Las tablas flotan, pero se hunden si te quedás arriba.", ["start", "derivaTablas", "rest", "derivaMarea", "rest", "derivaTecho", "rest", "derivaPozo", "end"], {
    fresh: "tablas que flotan",
    idea: "flotador",
    lamps: ["El agua respira. Saltá cuando esté arriba.", "Acá conviene lo contrario: con el agua baja no tocás el techo.", "El agua sube y baja. Andá con ella, a los saltitos."],
  }),
  W("Desagüe", "spark", "Una cascada te empuja para abajo. El estallido la cruza derecho.", ["start", "cascadaUna", "rest", "cascadaRitmo", "rest", "cascadaMuro", "rest", "cascadaSalto", "end"], {
    fresh: "cascadas",
    idea: "estallido",
    lamps: ["Estas se cortan. Un hilito avisa que vuelven.", "Donde cae agua no te podés agarrar. Cambiá de pared.", "Esfera, cascada, piedra. En ese orden."],
  }),
  W("Corto", "rose", "Un cable tocó el agua. Cuando chispea rosa, salí.", ["start", "cableCharco", "rest", "cableTablas", "rest", "cableSifon", "rest", "cableEscalera", "end"], {
    fresh: "agua con corriente",
    lamps: ["Las tablas están secas un momento, nada más.", "Entrá apenas se apaga.", "De borde en borde. Los charcos se turnan."],
  }),
  W("Crecida", "rose", "El agua sube. Vos también.", ["crecidaBase", "crecidaMuros", "crecidaTabla", "crecidaCima"], {
    fresh: "inundación",
    sound: FLOOD_SOUND,
    tower: true,
    lamps: ["De pared en pared. No mires abajo.", "Acá no hay de dónde trepar. Subí con la tabla, sin dejar de saltar."],
  }),
  W("Colector", "moss", "El último caño. Del otro lado huele a verde.", ["start", "colectorTablas", "rest", "colectorValvula", "rest", "colectorCrecida", "rest", "colectorSalida", "end"], {
    sound: FLOOD_SOUND,
    lamps: ["Bajá el agua, pero mirá el cable. Arriba hay otra válvula.", "Cuando caigas, el agua va a subir.", "Ya se ven las raíces."],
  }),
  W("Descarte", "moss", "Agua de color: con solo tocarla se te va la luz.", ["start", "descarteVado", "rest", "descarteIslas", "rest", "descarteValvula", "rest", "descarteMezcla", "end"], {
    fresh: "agua contaminada",
    sound: WASTE_SOUND,
    lamps: ["Las tablas también se hunden acá. De una a la otra, sin frenar.", "La válvula la baja, pero no la limpia. Pasá sin frenar.", "Se mezcló todo. No toques nada."],
  }),
];
