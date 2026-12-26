import type { Thing } from "@/game/levelDoc";

/**
 * Quién aparece en cada nivel y qué dice. Es el único lugar con los textos de los personajes.
 *
 * Las frases van separadas con |. Se pueden usar {luces} (luciérnagas que tiene), {faltan} (las que le
 * faltan) y {carteles} (los que leyó). Con `need` la frase depende de lo que hizo, y `other` es lo que
 * dice si no. En el bosque, los lugares de D33 son frases que dice mientras acompaña: solo si está libre.
 *
 * `y` es la fila donde se apoya; en D33, la altura a la que flota.
 */

const folk = (variant: number, x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "folk", variant, x, y, text, flip: true, ...more });
const d33 = (x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "d33", x, y, text, ...more });
const note = (x: number, y: number, text: string): Thing => ({ kind: "note", x, y, text });

const SWEEPER = 0, POSTMAN = 1, GARDENER = 2, GUARD = 3, LOOKOUT = 4, MUSICIAN = 5, CITY = 6, MOSSY = 7, KEEPER = 8;

export const SCRIPT: Record<number, Thing[]> = {
  // ---------- Los escombros ----------
  2: [folk(SWEEPER, 30, 22, "Barro todos los días. El polvo vuelve todos los días. Nos entendemos.|Si se te va la luz, pará al lado de un farol. O de alguien. Sirve igual.")],
  3: [d33(10, 40, "¡Una luz que camina! Esperá, esperá que te cuento.|Uno. Listo. Soy D33. Cuento cosas, es lo que sé hacer.|Donde pisás vos, crece algo. Eso no lo tenía anotado.")],
  5: [note(58, 27, "AVISO: baje al refugio. Volverá a ver el sol en 3 días.")],
  6: [folk(MUSICIAN, 56, 15, "Esta canción tenía letra. La cantaba la gente del edificio.|Ahora la toco bajito, por si alguno duerme.")],
  8: [note(51, 23, "Volverá a ver el sol en 3 días. (Alguien tachó el 3 y escribió 30. Después, 300.)")],
  9: [d33(13, 17, "Llevás {luces} luciérnagas. A mí nunca me siguió ninguna.|Cuidalas. La última luz siempre es la que falta.", { need: "flies", count: 12, other: "En cada lugar hay tres luciérnagas. Las conté.|Si ves una, andá a buscarla. La última luz siempre es la que falta." })],
  10: [folk(POSTMAN, 83, 25, "Tengo una carta para el cuarto B. Ya no hay cuarto. Ya no hay B.|Igual la llevo. Una carta se entrega.")],
  12: [note(87, 30, "SE BUSCAN VOLUNTARIOS para la ciudad de arriba. Hay luz. Hay agua. No hay preguntas.")],
  13: [folk(LOOKOUT, 106, 27, "Desde acá se veían las estrellas. Después pusieron la tapa.|Anoto todas las noches: sin novedad.")],
  15: [d33(13, 10, "Leíste los carteles. Entonces ya sabés que mentían.|Primero eran tres días. Después dejaron de poner el número.", { need: "notes", count: 2, other: "Hay carteles viejos por ahí. Acercate y leelos.|Yo me los sé de memoria, pero no es lo mismo." })],
  16: [note(88, 14, "ANDÉN 2. Solo ida.")],
  17: [folk(GUARD, 71, 17, "Boleto, por favor. Es un chiste. El último lo corté hace cuarenta años.|Decían que arriba había lugar para todos.")],
  19: [note(120, 15, "Mamá: me tocó subir. Te dejo las macetas. Echales agua aunque no haya sol.")],
  21: [d33(121, 34, "Los trenes subían llenos y bajaban vacíos. 412 viajes.|Nunca conté una vuelta.")],
  23: [note(53, 25, "PROYECTO SEMILLA. Si algo vivo responde a la luz, no la apaguen.")],
  24: [folk(GARDENER, 86, 13, "Planté seiscientas semillas. Hoy salió una. Justo cuando pasaste.|¿Te quedás un ratito? Les hace bien.")],
  26: [note(83, 16, "SEMILLA. Unidades 1 a 9: apagadas. Unidad 10: no despertar todavía.")],
  27: [d33(10, 47, "{luces} luciérnagas. Con vos cerca, hasta yo veo más lejos.|Las plantas que dejaste atrás siguen prendidas. Fui a mirar.", { need: "flies", count: 50, other: "Las plantas que dejaste atrás siguen prendidas. Fui a mirar.|También vi luciérnagas que no encontraste. Te esperan." })],
  29: [folk(SWEEPER, 67, 22, "¿Sentís el viento? Viene de arriba. Quiere decir que arriba hay agujeros.|Donde hay un agujero entra algo. Capaz que entra el sol.")],
  30: [note(116, 12, "La tapa se cierra hoy. Dicen que es por el humo.")],
  32: [folk(LOOKOUT, 80, 24, "Pasó un volador con números pintados. Preguntó por una luz que camina.|Le dije que no te había visto. Mentí mal.")],
  33: [note(80, 16, "Si leés esto, estás más arriba que todos nosotros.")],
  34: [d33(171, 42, "Arriba hay una ciudad que nunca se apaga. Yo salí de ahí.|No quiero volver. Pero no vas a subir sin alguien que cuente.")],

  // ---------- La ciudad aérea ----------
  36: [folk(CITY, 160, 36, "BIENVENIDO. SU LUGAR YA ESTÁ ASIGNADO.|QUÉDESE QUIETO Y SONRÍA.")],
  37: [d33(160, 41, "Acá nadie mira para abajo. Vos caminá normal.|Bueno, normal no. Caminá como vos.")],
  39: [folk(CITY, 170, 49, "NO MIRE ADENTRO.|GRACIAS POR NO PREGUNTAR.")],
  40: [d33(70, 34, "Me vieron. No frenes. No mires.|Si no vuelvo, seguí contando vos.")],
  41: [note(89, 45, "LÍNEA 4. Ocupación: completa. Novedades: ninguna. Ninguna. Ninguna.")],
  42: [folk(CITY, 90, 33, "YO CUIDO. YO CUIDO. ¿A QUIÉN CUIDO?|SI LO SABE, NO ME LO DIGA.")],
  44: [note(278, 41, "UNIDAD D33. Cuenta lo que no debe. Retenida en la nave, pasando la segunda batería.")],
  45: [{ kind: "cage", x: 256, y: 48 }],

  // ---------- El bosque ----------
  46: [d33(10, 45, "Volviste por mí. Nadie vuelve por un contador.|Voy con vos. Hasta donde me dé la batería.")],
  47: [folk(MOSSY, 75, 40, "Shh. Acá duermen los grandes.|Los que vinieron de arriba prendieron treinta y un fogones. Un día no prendieron más.")],
  48: [d33(75, 38, "Treinta y un fogones. Los conté apagados.|No me gusta contar cosas apagadas.")],
  49: [folk(KEEPER, 195, 25, "Shh. Recién se durmió.|Lloraba entre los fierros. Yo armaba puentes. Ahora hago esto.|No sé si lo hago bien. Pero no la suelto.")],
  51: [
    d33(13, 31, "Cuando se duermen las luciérnagas, vos seguís prendido. Me fijé.|Yo me hago el que duerme. Es para que descanses."),
    folk(MOSSY, 176, 25, "Ese que vuela con vos habla mucho. Cuidalo.", { need: "freed", other: "Cayó un volador, echando humo. Preguntaba por una luz que camina.|Le dije que siguiera el pasto prendido." }),
  ],
  52: [note(176, 51, "Le dimos todo lo que teníamos y no alcanzó. La máquina no quiere cables. Quiere algo que esté vivo.")],
  53: [
    note(98, 73, "Si llegás y falta luz, no estés solo."),
    d33(204, 70, "Están todas. {luces}. Las conté dos veces.|Y sin embargo esa máquina me da mala espina.", { need: "all", other: "Faltan {faltan} luciérnagas. No importa.|Ahora somos dos para empujar." }),
  ],
};
