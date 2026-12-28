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
};
