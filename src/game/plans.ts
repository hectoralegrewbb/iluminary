import { ESCAPE_SOUND, GIANT_SOUND } from "@/game/campaign";
import type { LevelSpec } from "@/game/compose";
import type { ThemeId } from "@/game/levelTypes";

/**
 * Las naves, la ciudad en los cielos y el bosque. Cada nivel es una lista de salas (rooms7.ts a rooms10.ts) unidas por faroles.
 * Los textos explican los controles y las trampas; de lo que pasó en estos lugares no se dice nada.
 */

type Extra = Partial<Pick<LevelSpec, "fresh" | "idea" | "lamps" | "tower" | "dawn" | "sound" | "chase" | "chaser" | "open" | "backdrop">>;

const plan = (theme: ThemeId) => (name: string, zone: number, mood: LevelSpec["mood"], hint: string, chunks: string[], extra: Extra = {}): LevelSpec => ({ name, zone, mood, hint, chunks, theme, ...extra });
const C = plan("city");
const F = plan("forest");

export const CITY_PLAN: LevelSpec[] = [
  // Capítulo Naves (zona 6). Una amenaza nueva por nivel, siempre sobre apoyos cortos.
  C("Arriba", 6, "spark", "Los trepadores dan toda la vuelta. Mirá por dónde andan antes de caer.", ["start", "ciudadMuelle", "ciudadFila", "rest", "ciudadAscensor", "rest", "ciudadMirador", "end"], {
    open: true,
    fresh: "trepadores y paredes lisas",
    lamps: ["Acá la luz no se gasta. Y las paredes que brillan son lisas: no te vas a poder agarrar.", "Con el estallido llegás. Guardalo para el final del salto."],
  }),
  C("Cintas", 6, "ember", "Las prensas tiemblan antes de caer. Las flechas dicen para dónde te lleva el piso.", ["start", "cintaIda", "rest", "cintaContra", "rest", "cintaZigzag", "rest", "cintaMarana", "end"], {
    open: true,
    backdrop: "factory",
    fresh: "cintas y prensas",
    lamps: ["En contra, no te quedes quieto ni un segundo.", "Cada cinta te empuja hacia el borde.", "La cinta no espera: saltá cuando la prensa sube."],
  }),
  C("Luz dura", 6, "rose", "Los láseres titilan antes de encenderse. Los que no titilan no se apagan nunca.", ["start", "laserUno", "rest", "laserSaltos", "rest", "laserBajo", "rest", "laserPozo", "end"], {
    open: true,
    backdrop: "factory",
    fresh: "láseres",
    lamps: ["Saltá con el rayo prendido y llegás con el rayo apagado.", "De bloque en bloque, por encima del que no se apaga.", "De pared en pared. Esperá agarrado abajo de cada rayo."],
  }),
  C("Los que miran", 6, "rose", "Hacen siempre el mismo recorrido. Mirá una vuelta entera.", ["start", "vigiaHueco", "rest", "guardiaPasillo", "rest", "guardiaEscalera", "rest", "vigiaSubida", "end"], {
    open: true,
    backdrop: "watch",
    fresh: "vigías",
    lamps: ["Uno por abajo, otro por arriba. El hueco está en el medio.", "Caé detrás del guardia, no adelante.", "Subí cuando el trepador está del otro lado."],
  }),
  C("Llaves", 6, "spark", "Una compuerta cerrada tiene sus llaves cerca.", ["start", "llaveArriba", "rest", "llaveDoble", "rest", "llaveCinta", "rest", "llaveBoveda", "end"], {
    backdrop: "watch",
    fresh: "interruptores",
    lamps: ["Esta pide dos. Lo que ya tocaste queda tocado aunque te apagues.", "Contra la cinta no aflojes.", "Tres llaves. En el orden que quieras."],
  }),
  // Capítulo Ciudad en los cielos (zona 7). Todo lo anterior junto, y de a poco se ve qué guardan.
  C("Línea de montaje", 7, "ember", "La cinta te lleva hacia las prensas. Caminá en contra para esperar.", ["start", "lineaCinta", "rest", "lineaPisos", "rest", "lineaCorte", "end"], {
    open: true,
    backdrop: "factory",
    lamps: ["Tres pisos, cada uno para el otro lado.", "Láser, losa, prensa. Lo que pisás se cae."],
  }),
  C("Ronda", 7, "rose", "Los guardias no te buscan. Solo pasan.", ["start", "rondaPasillo", "rest", "rondaLlave", "rest", "rondaAlta", "end"], {
    backdrop: "watch",
    lamps: ["El interruptor está arriba de todo.", "Saltá cuando el vigía se va."],
  }),
  C("Archivo", 7, "spark", "Subí.", ["archivoBase", "archivoLuz", "archivoCae", "archivoCima"], {
    tower: true,
    backdrop: "vats",
    lamps: ["Esperá abajo del rayo y subí apenas se corta.", "Las losas no esperan. Los vigías sí.", "Estas ya estaban abiertas."],
  }),
  C("Núcleo", 7, "ember", "Todo lo que aprendiste acá arriba.", ["start", "nucleoAnillo", "rest", "nucleoLlave", "rest", "nucleoVacio", "rest", "nucleoPozo", "end"], {
    backdrop: "core",
    lamps: ["Una llave abajo, otra arriba.", "Losa, chapa, cinta, esfera.", "De pared en pared, por debajo del rayo."],
  }),
  C("Escape", 7, "rose", "¡Corré!", ["start", "escapeUno", "rest", "escapeDos", "rest", "escapeTres", "rest", "escapeCuatro", "end"], {
    open: true,
    backdrop: "burning",
    sound: ESCAPE_SOUND,
    chase: 60,
    lamps: ["", "", ""],
  }),
];

export const FOREST_PLAN: LevelSpec[] = [
  // Capítulo Bosque (zona 8). La luz vuelve a gastarse, y acá no siempre conviene hacerla.
  F("Rocío", 8, "moss", "Los hongos rosados rebotan.", ["start", "rocioClaro", "rest", "rocioHongos", "rest", "rocioRamas", "rest", "rocioCueva", "end"], {
    open: true,
    lamps: ["El rebote guarda tu carrera.", "Ramas finas. Apuntá al medio.", "Abajo hay techo bajo: tocá el salto apenas."],
  }),
  F("No despertar", 8, "moss", "Duermen. Un salto cerca los despierta; caminando, no.", ["start", "dormidoUno", "rest", "dormidoPozo", "rest", "dormidoRamas", "rest", "dormidoNido", "end"], {
    open: true,
    fresh: "dormidos",
    lamps: ["Tardan un momento en despertarse. Usalo.", "Por las ramas no te alcanzan.", "Pisá y salí. No te quedes a mirar."],
  }),
  F("Bulbos", 8, "moss", "Los bulbos abren las raíces.", ["start", "bulboUno", "rest", "bulboDos", "rest", "bulboPozo", "end"], {
    fresh: "bulbos",
    lamps: ["Hay dos: uno abajo y otro arriba.", "Esta raíz cierra el pozo por arriba."],
  }),
  F("Fogones", 8, "ember", "Por acá pasó alguien.", ["start", "fogonLlegada", "rest", "fogonPozo", "rest", "fogonRefugio", "end"], {
    backdrop: "camp",
    lamps: ["El aire te sube. Esquivá apenas.", "Dejaron las trampas armadas."],
  }),
  // Capítulo Bosque (zona 9). De las copas a la máquina.
  F("Copas", 9, "spark", "Hacia arriba, entre las ramas.", ["copaRaiz", "copaCristal", "copaViento", "copaNido"], {
    tower: true,
    backdrop: "canopy",
    idea: "cristal",
    lamps: ["Prendé el cristal con el segundo salto y caé encima.", "El viento empuja hacia la derecha. Contá con eso.", "Ya casi."],
  }),
  F("Ciénaga", 9, "moss", "Las hojas se hunden. No frenes.", ["start", "cienagaHojas", "rest", "cienagaGotas", "rest", "cienagaTronco", "end"], {
    open: true,
    backdrop: "swamp",
    idea: "losa",
    lamps: ["De gota en gota, sin tocar el agua.", "El tronco va y viene. Esperalo."],
  }),
  F("Andamios", 9, "ember", "Quedó a medio hacer.", ["start", "andamioCarga", "rest", "andamioBulbo", "rest", "andamioRedes", "rest", "andamioMuro", "end"], {
    backdrop: "lid",
    lamps: ["Dos bulbos. El de abajo está detrás de lo oscuro.", "Hoja, hoja, y arriba hay uno durmiendo.", "De pared en pared."],
  }),
  F("El cielo", 9, "spark", "Falta poco.", ["start", "cieloSendero", "rest", "cieloAscenso", "rest", "cieloTaller"], {
    backdrop: "lid",
    fresh: "a reparar",
    lamps: ["El aire de arriba empuja. Dejate llevar.", "La mitad. El aire de arriba ya no es de acá.", "Ahí está. Rota, pero ahí está.", "Tres piezas, tres cristales, tres pulsadores. En el orden que quieras."],
  }),
  // id 54: se juega antes que El cielo (campaign.ts)
  F("El guardián", 9, "rose", "", ["giganteCampo", "giganteRaices", "rest", "gigantePunos", "rest", "giganteTronco", "rest", "giganteCopas", "rest", "giganteCaida", "rest", "giganteUltimo", "end"], {
    open: true,
    backdrop: "canopy",
    sound: GIANT_SOUND,
    chase: 60,
    chaser: "giant",
    lamps: ["Cuando la tierra se marca, no estés ahí.", "Trepa. Trepá vos también.", "", "", "Un poco más."],
  }),
];
