import type { Thing } from "@/game/levelDoc";

/**
 * Quién aparece en cada nivel y qué dice. Lo que D33 comenta solo está en barks.ts.
 *
 * El hilo de D33: jugaba a las escondidas con una nena. Ella subió en un tren y le dijo "contá, y
 * después buscame". Al volador no lo dejaron subir, y desde entonces cuenta. Nunca se cuenta a sí mismo,
 * hasta que alguien lo encuentra a él. No se explica todo junto: cada nivel suelta una parte.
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
  2: [folk(SWEEPER, 30, 22, "Barro. El polvo vuelve. Nos llevamos bien.|¿Te quedás sin luz? Arrimate a un farol. O a alguien. Es lo mismo.")],
  3: [d33(10, 40, "¡Uno! Acá hay uno. Hacía mucho que no me daba uno.|Soy D33. Cuento cosas. Es un trabajo. O era.|¿Te molesta si voy con vos? Es para no perder la cuenta.")],
  5: [note(58, 27, "AVISO: baje al refugio. Volverá a ver el sol en 3 días.")],
  6: [folk(MUSICIAN, 56, 15, "Antes la bailaba todo el edificio.|Ahora la toco bajito, por si alguno duerme.")],
  8: [note(51, 23, "Volverá a ver el sol en 3 días. (Alguien tachó el 3 y escribió 30. Después, 300.)")],
  9: [d33(13, 17, "Te siguen {luces} luciérnagas. A mí me sigue una hélice que hace ruido.|Cuidalas. La última luz es siempre la que falta.", { need: "flies", count: 12, other: "Hay tres luciérnagas por lugar. Las vi escondidas.|Juntalas. La última luz es siempre la que falta." })],
  10: [folk(POSTMAN, 83, 25, "Carta para el cuarto B. Ya no hay cuarto. Ya no hay B.|La llevo igual. Una carta se entrega.")],
  12: [note(87, 30, "SE BUSCAN VOLUNTARIOS para la ciudad de arriba. Hay luz. Hay agua. No hay preguntas.")],
  13: [folk(LOOKOUT, 106, 27, "Acá se veían las estrellas. Después pusieron la tapa.|Igual subo todas las noches. Por las dudas.")],
  15: [d33(13, 10, "¿Leíste los carteles? A mí me los leía una nena.|Después jugábamos a las escondidas. Yo siempre contaba.", { need: "notes", count: 2, other: "Hay carteles viejos por ahí. A mí me los leía una nena.|Después jugábamos a las escondidas. Yo siempre contaba." })],
  16: [note(88, 14, "ANDÉN 2. Solo ida.")],
  17: [folk(GUARD, 71, 17, "Boleto, por favor. Es un chiste. El último lo corté hace cuarenta años.|Era una nena con un volador. Al volador no lo dejé subir. Era la regla.")],
  19: [note(120, 15, "D33: no vale espiar. Contá bien. (Está escrito con crayón.)")],
  21: [d33(121, 34, "Ella subió acá. Me dijo: vos contá, y después buscame.|Voy por mil cuatrocientos millones. Más o menos.")],
  23: [note(53, 25, "PROYECTO SEMILLA. Si algo vivo responde a la luz, no la apaguen.")],
  24: [folk(GARDENER, 86, 13, "Seiscientas semillas. Hoy salió una. Justo cuando pasaste vos.|¿Te quedás un ratito? No es por mí. Es por ella.")],
  26: [note(83, 16, "SEMILLA. Unidades 1 a 9: apagadas. Unidad 10: no despertar todavía.")],
  27: [d33(10, 47, "{luces} luciérnagas. Hace rato que no pierdo la cuenta. Es raro.|Fui a mirar atrás: lo que hiciste crecer sigue prendido.", { need: "flies", count: 50, other: "Fui a mirar atrás: lo que hiciste crecer sigue prendido.|También quedaron luciérnagas. No es un reto. Bueno, un poco." })],
  29: [folk(SWEEPER, 67, 22, "¿Sentís el viento? Si entra aire, hay un agujero.|Y si hay un agujero, capaz que entra el sol.")],
  30: [note(116, 12, "La tapa se cierra hoy. Dicen que es por el humo.")],
  32: [folk(LOOKOUT, 80, 24, "El volador ese pasa siempre por acá. Pregunta si volvió alguien.|Nunca sé cómo decirle.")],
  33: [note(80, 16, "Si leés esto, estás más arriba que todos nosotros.")],
  34: [d33(171, 42, "Arriba hay una ciudad que no se apaga. Ya la busqué ahí. Me sacaron a escobazos.|Pero si subís vos, sube uno más. No me hagas repetirlo.")],

  // ---------- La ciudad aérea ----------
  36: [folk(CITY, 160, 36, "BIENVENIDO. SU LUGAR YA ESTÁ ASIGNADO.|QUÉDESE QUIETO Y SONRÍA.")],
  37: [d33(160, 41, "No mires adentro de los tubos. Yo miré. Buscaba a alguien.|Sigamos. ¿Podemos seguir?")],
  39: [folk(CITY, 170, 49, "NO MIRE ADENTRO.|GRACIAS POR NO PREGUNTAR.")],
  40: [d33(70, 34, "Me vieron. A vos no. Vos seguí.|Contá hasta cien. Después te busco.", { stays: false })],
  41: [note(89, 45, "LÍNEA 4. Ocupación: completa. Novedades: ninguna. Ninguna. Ninguna.")],
  42: [folk(CITY, 90, 33, "YO CUIDO. YO CUIDO. ¿A QUIÉN CUIDO?|SI LO SABE, NO ME LO DIGA.")],
  44: [note(278, 41, "UNIDAD D33. Cuenta lo que no debe. Retenida en la nave, pasando la segunda batería.")],
  45: [{ kind: "cage", x: 256, y: 48 }],

  // ---------- El bosque ----------
  46: [d33(10, 45, "Nunca me habían encontrado. Siempre me tocaba contar.|Dos. Somos dos. Qué número lindo.")],
  47: [folk(MOSSY, 75, 40, "Shh. Acá duermen los grandes.|Los que vinieron de arriba prendieron treinta y un fogones. Un día no prendieron más.")],
  48: [d33(75, 38, "Treinta y un fogones. Los revisé todos. Ninguno era de ella.|Igual me senté un rato en cada uno.")],
  49: [folk(KEEPER, 195, 25, "Shh. Recién se durmió.|Lloraba entre los fierros. Yo armaba puentes. Ahora hago esto.|No sé si lo hago bien. Pero no la suelto.")],
  51: [
    d33(13, 31, "Dejé de contar. ¿Te diste cuenta? Desde la nave.|Se me pasó. Estaba con vos."),
    folk(MOSSY, 176, 25, "El que vuela con vos habla dormido. Dice números.|Anoche no dijo ninguno.", { need: "freed", other: "Cayó un volador echando humo. Iba por el noventa.|Le dije que siguiera el pasto prendido." }),
  ],
  52: [note(176, 51, "Le dimos todo lo que teníamos y no alcanzó. La máquina no quiere cables. Quiere algo que esté vivo.")],
  53: [
    note(98, 73, "Si llegás y falta luz, no estés solo."),
    d33(204, 70, "Las tenés todas. {luces}. A ella le hubieras caído bien.|Esa máquina pide mucho. No me gusta cómo nos mira.", { need: "all", other: "Faltan {faltan} luciérnagas. Por una vez no me importa la cuenta.|Somos dos. Con eso se empuja." }),
  ],
};
