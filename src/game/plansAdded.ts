import type { LevelSpec } from "@/game/compose";

/**
 * Los niveles que se suman para Steam, por id. A qué capítulo van y en qué orden lo dice CHAPTERS (campaign.ts).
 * El id no se reutiliza ni se cambia: con él se guardan las partidas.
 */
export const ADDED_PLAN: Record<number, LevelSpec> = {
  // Cierra Escombros y la demo. Solo mecánicas anteriores al estallido.
  201: {
    name: "Boca de subte", zone: 2, mood: "rose",
    hint: "Lo que aprendiste, de a dos.",
    chunks: ["start", "bocaTransito", "rest", "bocaObra", "rest", "bocaVigas", "rest", "bocaRebotes", "bocaBajada", "end"],
    idea: "resorte",
    lamps: ["De pared en pared. Arriba te espera una chapa.", "Mirá qué cuelga abajo antes de soltarte.", "Último tramo a cielo abierto. Después, para abajo."],
  },

  // Avenida. Cada nivel presenta una cosa que la calle todavía sabe hacer; Hora pico las junta.
  202: {
    name: "Onda verde", zone: 2, mood: "spark", theme: "avenue", open: true,
    hint: "Las sendas están mientras se ve al caminante. Cuando titila, se van.",
    chunks: ["start", "ondaUna", "rest", "ondaVerde", "rest", "ondaSube", "rest", "ondaCruza", "end"],
    fresh: "sendas",
    idea: "senda",
    lamps: ["Se encienden una atrás de la otra. Si salís con la primera, no frenes.", "La onda también sube.", "Estas se turnan. Saltá antes de que aparezca la próxima."],
  },
  203: {
    name: "Toldos", zone: 2, mood: "ember", theme: "avenue", open: true,
    hint: "La lona devuelve todo. Caé encima y te tira para donde baja.",
    chunks: ["start", "toldoUno", "rest", "toldoZigzag", "rest", "toldoCadena", "rest", "toldoVuelta", "end"],
    fresh: "toldos",
    idea: "toldo",
    lamps: ["De vereda a vereda, y para arriba.", "El estallido vuelve en cada toldo. Usalo sin miedo.", "A veces conviene ir para atrás."],
  },
  204: {
    name: "Gomería", zone: 2, mood: "rose", theme: "avenue", open: true,
    hint: "Las ruedas tiemblan antes de soltarse. Lo que viene rodando no frena.",
    chunks: ["start", "ruedaCuesta", "rest", "ruedaGaleria", "rest", "ruedaPisos", "rest", "ruedaPuente", "end"],
    fresh: "ruedas sueltas",
    lamps: ["Techo bajo y vienen de a tres. Los balcones son para esperar.", "Cada piso tiene su mano. Mirá para dónde va.", "Donde la calle se corta, ellas caen."],
  },
  205: {
    name: "Hora pico", zone: 2, mood: "spark", theme: "avenue", open: true,
    hint: "Todos a la vez, como antes.",
    chunks: ["start", "picoOnda", "rest", "picoToldo", "rest", "picoRuedas", "rest", "picoPlaza", "end"],
    idea: "senda",
    lamps: ["El toldo te deja en la senda. Fijate que esté.", "Esperá el caminante, pero no arriba de la calle.", "Ya está. Caminá tranquilo."],
  },
};
