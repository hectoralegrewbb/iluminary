import { ESCAPE_SOUND } from "@/game/campaign";
import type { LevelSpec } from "@/game/compose";
import type { ThemeId } from "@/game/levelTypes";

/**
 * Etapas 2 y 3. Cada nivel es una lista de salas (rooms7.ts a rooms10.ts) unidas por faroles.
 * Los textos explican los controles y las trampas; de lo que pasó en estos lugares no se dice nada.
 */

type Extra = Partial<Pick<LevelSpec, "fresh" | "idea" | "lamps" | "tower" | "dawn" | "sound" | "chase" | "open">>;

const plan = (theme: ThemeId) => (name: string, chapter: number, mood: LevelSpec["mood"], hint: string, chunks: string[], extra: Extra = {}): LevelSpec => ({ name, chapter, mood, hint, chunks, theme, ...extra });
const C = plan("city");
const F = plan("forest");

export const CITY_PLAN: LevelSpec[] = [
  // Capítulo 6: Ciudad aérea. Una idea nueva por nivel, sobre el vacío.
  C("Arriba", 6, "spark", "Acá la luz no se gasta.", ["start", "ciudadMuelle", "ciudadFila", "rest", "ciudadAscensor", "ciudadMirador", "end"], {
    open: true,
    fresh: "baterías",
    lamps: ["Las baterías guardan tu lugar, como los faroles."],
  }),
  C("Cintas", 6, "ember", "El piso se mueve. A favor llegás más lejos; en contra, no te quedes quieto.", ["start", "cintaIda", "cintaContra", "rest", "cintaZigzag", "cintaMarana", "end"], {
    open: true,
    fresh: "cintas",
    lamps: ["Fijate para dónde corren las flechas antes de saltar."],
  }),
  C("Luz dura", 6, "rose", "Los láseres titilan antes de encenderse. Esperá y pasá.", ["start", "laserUno", "laserSaltos", "rest", "laserBajo", "laserViaje", "end"], {
    open: true,
    fresh: "láseres",
    lamps: ["Los que no titilan no se apagan nunca. Por arriba."],
  }),
  C("Los que miran", 6, "rose", "Hacen siempre el mismo recorrido. Mirá una vuelta entera.", ["start", "vigiaHueco", "guardiaPasillo", "rest", "guardiaEscalera", "vigiaSubida", "end"], {
    open: true,
    fresh: "vigías",
    lamps: ["Caé detrás del guardia, no adelante."],
  }),
  C("Llaves", 6, "spark", "Una compuerta cerrada tiene su interruptor cerca.", ["start", "llaveArriba", "rest", "llaveDoble", "rest", "llaveCinta", "end"], {
    fresh: "interruptores",
    lamps: ["Esta pide dos. Lo que ya tocaste queda tocado aunque te apagues.", "Contra la cinta no aflojes."],
  }),
  // Capítulo 7: Las cápsulas. Todo lo anterior combinado, y de a poco se ve qué guardan.
  C("Línea de montaje", 7, "ember", "La cinta te lleva hacia la luz. Caminá en contra para esperar.", ["start", "lineaCinta", "rest", "lineaPisos", "rest", "lineaCorte", "end"], {
    open: true,
    lamps: ["Tres pisos. Uno para cada lado.", "Láser, losa, láser. No te apures."],
  }),
  C("Ronda", 7, "rose", "Los guardias no te ven. Solo pasan.", ["start", "rondaPasillo", "rest", "rondaLlave", "rest", "rondaAlta", "end"], {
    lamps: ["El interruptor está arriba de todo.", "Saltá cuando el vigía se va."],
  }),
  C("Archivo", 7, "spark", "Subí.", ["archivoBase", "archivoLuz", "archivoCae", "archivoCima"], {
    tower: true,
    lamps: ["Esperá abajo del rayo y subí apenas se corta.", "Las losas no esperan. Los vigías sí.", "Esta ya estaba abierta."],
  }),
  C("Núcleo", 7, "ember", "Todo lo que aprendiste acá arriba.", ["start", "nucleoAnillo", "rest", "nucleoLlave", "rest", "nucleoVacio", "rest", "nucleoPozo", "end"], {
    lamps: ["Bajá, tocá, volvé.", "Losa, chapa, cinta, esfera.", "De pared en pared, por debajo del rayo."],
  }),
  C("Escape", 7, "rose", "¡Corré!", ["start", "escapeUno", "rest", "escapeDos", "rest", "escapeTres", "end"], {
    open: true,
    sound: ESCAPE_SOUND,
    chase: 62,
    lamps: ["", ""],
  }),
];

export const FOREST_PLAN: LevelSpec[] = [
  // Capítulo 8: Bosque adentro. La luz vuelve a gastarse, y acá no siempre conviene hacerla.
  F("Rocío", 8, "moss", "Los hongos rosados rebotan.", ["start", "rocioClaro", "rocioHongos", "rest", "rocioRamas", "rocioCueva", "end"], {
    open: true,
    lamps: ["En el bosque tu luz vuelve a gastarse. No te quedes quieto."],
  }),
  F("No despertar", 8, "moss", "Duermen. Un salto cerca los despierta; caminando, no.", ["start", "dormidoUno", "dormidoPozo", "rest", "dormidoRamas", "dormidoNido", "end"], {
    open: true,
    fresh: "dormidos",
    lamps: ["Si despertaste a uno, alejate. Se cansa enseguida."],
  }),
  F("Bulbos", 8, "moss", "Los bulbos abren las raíces.", ["start", "bulboUno", "rest", "bulboDos", "rest", "bulboPozo", "end"], {
    fresh: "bulbos",
    lamps: ["Hay dos: uno abajo y otro arriba.", "Esta raíz cierra el pozo por arriba."],
  }),
  F("Fogones", 8, "ember", "Por acá pasó alguien.", ["start", "fogonLlegada", "fogonPozo", "rest", "fogonRefugio", "end"], {
    lamps: ["Saltá contra lo oscuro para abrirlo."],
  }),
  // Capítulo 9: Destapar el cielo. De las copas a la máquina.
  F("Copas", 9, "spark", "Hacia arriba, entre las ramas.", ["copaRaiz", "copaCristal", "copaViento", "copaNido"], {
    tower: true,
    idea: "cristal",
    lamps: ["Prendé el cristal con el segundo salto y caé encima.", "El viento empuja hacia la derecha. Contá con eso.", "Ya casi."],
  }),
  F("Ciénaga", 9, "moss", "Las hojas se hunden. No frenes.", ["start", "cienagaHojas", "rest", "cienagaGotas", "rest", "cienagaTronco", "end"], {
    open: true,
    idea: "losa",
    lamps: ["De gota en gota, sin tocar el agua.", "El tronco va y viene. Esperalo."],
  }),
  F("Andamios", 9, "ember", "Quedó a medio hacer.", ["start", "andamioCarga", "rest", "andamioBulbo", "rest", "andamioRedes", "rest", "andamioMuro", "end"], {
    lamps: ["Dos bulbos. El de abajo está detrás de lo oscuro.", "Hoja, hoja, y arriba hay uno durmiendo.", "De pared en pared."],
  }),
  F("El cielo", 9, "spark", "Tres bulbos.", ["start", "cieloSendero", "rest", "cieloMaquina", "end"], {
    lamps: ["Uno abajo, uno en el andamio, uno entre las copas. En el orden que quieras."],
  }),
];
