import type { Thing } from "@/game/levelDoc";

/**
 * Quién aparece en cada nivel y qué dice.
 *
 * D33 no acompaña: se cruza con b10s un momento en cada nivel, siempre en otra cosa, y sigue viaje. Su
 * hilo: jugaba a las escondidas con una nena. Ella subió en un tren y le dijo "contá, y después buscame".
 * Al volador no lo dejaron subir, y desde entonces cuenta. Nunca se cuenta a sí mismo, hasta que alguien
 * lo encuentra a él. No se explica todo junto: cada encuentro suelta una parte, o nada.
 *
 * Su voz: frases cortas; cuenta todo y a veces pierde la cuenta; se tapa el miedo con números; si algo
 * le duele, lo dice de costado. Un encuentro sin texto es un saludo.
 *
 * Las frases van separadas con |. Se pueden usar {luces} (luciérnagas que tiene), {faltan} (las que le
 * faltan) y {carteles} (los que leyó). Con `need` la frase depende de lo que hizo, y `other` es lo que
 * dice si no. En el bosque, D33 aparece solo si lo rescataron.
 *
 * `y` es la fila donde se apoya; en D33 volando, la altura a la que flota.
 */

const folk = (variant: number, x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "folk", variant, x, y, text, flip: true, ...more });
const d33 = (x: number, y: number, text: string, more: Partial<Thing> = {}): Thing => ({ kind: "d33", x, y, text, ...more });
/** D33 haciendo algo: sentado, dormido o contando. */
const sit = (x: number, y: number, text = "", more: Partial<Thing> = {}) => d33(x, y, text, { variant: 1, ...more });
const sleep = (x: number, y: number, text = "") => d33(x, y, text, { variant: 2 });
const count = (x: number, y: number, text = "") => d33(x, y, text, { variant: 3 });
const note = (x: number, y: number, text: string): Thing => ({ kind: "note", x, y, text });

/**
 * El juntador (abajo) y la operadora (arriba) hablan solos y nunca se cruzan. Lo que dice uno contesta
 * al otro: él mira para arriba en el 28 y ella lo cuenta en el 41; el 6 y el 44 terminan igual.
 */
const collector = (x: number, y: number, text: string): Thing => ({ kind: "collector", x, y, text });
const operator = (x: number, y: number, text: string): Thing => ({ kind: "operator", x, y, text });

const SWEEPER = 0, POSTMAN = 1, GARDENER = 2, GUARD = 3, LOOKOUT = 4, MUSICIAN = 5, CITY = 6, MOSSY = 7, KEEPER = 8;

export const SCRIPT: Record<number, Thing[]> = {
  // ---------- Los escombros ----------
  2: [folk(SWEEPER, 30, 22, "Barro. El polvo vuelve. Nos llevamos bien.|¿Te quedás sin luz? Arrimate a un farol. O a alguien. Es lo mismo.")],
  3: [d33(10, 40, "¡Uno! Acá hay uno. Hacía mucho que no me daba uno.|Soy D33. Cuento cosas. Es un trabajo. O era.|Yo voy por arriba. Si me ves, saludá.")],
  4: [d33(9, 3, "¡Otra vez uno! ¿Sos el mismo?")],
  5: [count(10, 19, "Shh. Ladrillos. Voy por la mitad."), note(58, 27, "AVISO: baje al refugio. Volverá a ver el sol en 3 días.")],
  6: [collector(8, 23, "Extraño a mi amada.|No sé qué significa eso."), folk(MUSICIAN, 56, 15, "Antes la bailaba todo el edificio.|Ahora la toco bajito, por si alguno duerme.")],
  7: [sleep(160, 21, "¡No dormía! Contaba para adentro.")],
  8: [note(51, 23, "Volverá a ver el sol en 3 días. (Alguien tachó el 3 y escribió 30. Después, 300.)")],
  9: [d33(13, 17, "Te siguen {luces} luciérnagas. A mí me sigue una hélice que hace ruido.|Cuidalas. La última luz es siempre la que falta.", { need: "flies", count: 12, other: "Hay tres luciérnagas por lugar. Las vi escondidas.|Juntalas. La última luz es siempre la que falta." })],
  10: [folk(POSTMAN, 83, 25, "Carta para el cuarto B. Ya no hay cuarto. Ya no hay B.|La llevo igual. Una carta se entrega.")],
  11: [collector(44, 30, "Esta tuerca brilla. La guardo para ella.|No sé quién es ella."), sit(136, 19, "Trescientos cuatro resortes. Ninguno me devolvió el saludo.")],
  12: [count(8, 28), note(87, 30, "SE BUSCAN VOLUNTARIOS para la ciudad de arriba. Hay luz. Hay agua. No hay preguntas.")],
  13: [folk(LOOKOUT, 106, 27, "Acá se veían las estrellas. Después pusieron la tapa.|Igual subo todas las noches. Por las dudas.")],
  14: [d33(192, 15, "¿Sabés cuántas luces había en esta avenida? Yo sí.|Ahora hay una. Me gusta más.")],
  15: [d33(13, 10, "¿Leíste los carteles? A mí me los leía una nena.|Después jugábamos a las escondidas. Yo siempre contaba.", { need: "notes", count: 2, other: "Hay carteles viejos por ahí. A mí me los leía una nena.|Después jugábamos a las escondidas. Yo siempre contaba." })],
  16: [note(88, 14, "ANDÉN 2. Solo ida.")],
  17: [folk(GUARD, 71, 17, "Boleto, por favor. Es un chiste. El último lo corté hace cuarenta años.|Era una nena con un volador. Al volador no lo dejé subir. Era la regla.")],
  18: [sleep(9, 15, "Cinco minutos más. ¿Qué? ¿Quién habló?")],
  19: [note(120, 15, "D33: no vale espiar. Contá bien. (Está escrito con crayón.)")],
  20: [sit(57, 58, "Se cayó todo. Lo anoté así: todo.")],
  21: [d33(121, 34, "Ella subió acá. Me dijo: vos contá, y después buscame.|Voy por mil cuatrocientos millones. Más o menos.")],

  // cierra Escombros: de acá se baja al subte
  201: [
    folk(SWEEPER, 111, 10, "Desde acá se ve todo lo que falta barrer.|Tranquilo. Empiezo el lunes."),
    note(257, 34, "SUBTE. Bajada clausurada. (La reja está abierta. Desde adentro.)"),
    d33(253, 31, "Abajo hay vías. Y oscuridad de la buena.|No es miedo. Es que ahí perdí la cuenta una vez."),
  ],

  // la avenida: lo que la calle sigue haciendo aunque no quede nadie
  202: [
    folk(GUARD, 165, 42, "El diez pasa cada diez minutos. Lo dice el cartel.|Hace cuarenta años que lo dice. Alguna vez va a acertar."),
    sit(222, 17, "El muñequito dice que espere. Espero.|¿Vos sabías que se puede cruzar en rojo si no hay nadie?"),
  ],
  203: [
    count(74, 69, "Shh. Rayas. Amarilla, blanca, amarilla.|Siempre gana la amarilla."),
    folk(GARDENER, 219, 36, "Cuando taparon el cielo se secaron todos. Este no: este cambió.|No tiene hojas. Tiene hambre de luz. Prestale un poco."),
  ],
  204: [
    note(107, 23, "GOMERÍA. Abierto las 24 horas. (Las ruedas se lo tomaron en serio.)"),
    d33(350, 25, "Ciento doce vueltas dio esa. La seguí hasta que se cayó.|No vuelven. Las ruedas no saben volver."),
  ],
  205: [
    folk(POSTMAN, 101, 24, "Con tanto tránsito no llego nunca.|No hay tránsito, ya sé. Pero suena mejor."),
    note(330, 21, "PLAZA. Prohibido pisar el césped. (El césped tachó el cartel.)"),
    sit(372, 21, "Cuatro árboles. Dos se murieron de pie. Los cuento igual.|Los otros dos no sé si son árboles. Los anoté aparte."),
  ],

  // las cloacas: a dónde va a parar lo que tira la ciudad de arriba
  101: [count(34, 14, "Shh. Gotas. Una. Una. Una.|Son todas la misma, ¿no?"), note(222, 19, "DESAGÜE 7. Agua de la ciudad de arriba. No beber. No preguntar.")],
  102: [folk(SWEEPER, 92, 23, "Un día la calle se hizo río. Bajé con ella.|Acá abajo también hay polvo. Pero flota."), note(232, 18, "Cuanto más se bañan arriba, más llueve acá abajo.")],
  103: [sit(171, 23, "Pasó un barquito de papel. Lo seguí tres cuadras.|Adentro decía: contá conmigo.")],
  104: [folk(MUSICIAN, 166, 42, "La cascada toca mejor que yo.|Eso sí: siempre la misma.")],
  105: [note(247, 26, "PELIGRO: AGUA CON CORRIENTE. Se repara el lunes. (Nadie anotó de qué año.)")],
  108: [note(169, 17, "DESCARTE. Lote 4. Cápsulas usadas. Vacías. Contadas dos veces."), sit(228, 17, "Cuarenta y dos tubos rotos. Adentro no hay nadie.|Los conté igual. Por si alguno se escondía.")],
  106: [note(12, 117, "MARCA DE CRECIDA: hasta acá. (Hay otra más arriba. Y otra. Y otra.)")],
  107: [d33(184, 16, "¿Olés eso? Es verde.|No sé contar olores. Voy a intentar."), note(316, 16, "Las raíces bajaron a buscar agua. No las corten.")],

  22: [count(9, 19)],
  23: [note(53, 25, "PROYECTO SEMILLA. Si algo vivo responde a la luz, no la apaguen.")],
  24: [folk(GARDENER, 86, 13, "Seiscientas semillas. Hoy salió una. Justo cuando pasaste vos.|¿Te quedás un ratito? No es por mí. Es por ella.")],
  25: [d33(74, 7, "Las raíces van todas para el mismo lado.|Están buscando algo. Como yo.")],
  26: [note(83, 16, "SEMILLA. Unidades 1 a 9: apagadas. Unidad 10: no despertar todavía.")],
  27: [d33(10, 47, "Fui a mirar atrás. Lo que hiciste crecer sigue prendido.")],
  28: [collector(175, 25, "Cuando termino, miro para arriba.|No está en mis instrucciones."), sit(129, 40, "Te esperé un ratito. Treinta y dos minutos. Un ratito.")],
  29: [folk(SWEEPER, 67, 22, "¿Sentís el viento? Si entra aire, hay un agujero.|Y si hay un agujero, capaz que entra el sol.")],
  30: [note(116, 12, "La tapa se cierra hoy. Dicen que es por el humo.")],
  31: [sleep(17, 83, "Soñé que éramos dos. Qué número raro.")],
  32: [folk(LOOKOUT, 80, 24, "El volador ese pasa siempre por acá. Pregunta si volvió alguien.|Nunca sé cómo decirle.")],
  33: [note(80, 16, "Si leés esto, estás más arriba que todos nosotros.")],
  34: [d33(171, 42, "Arriba hay una ciudad que no se apaga. Ya la busqué ahí. Me sacaron a escobazos.|Pero si subís vos, sube uno más. No me hagas repetirlo.")],
  35: [d33(9, 18, "¡El cielo! Esperá. No. ¿Qué es todo eso?")],

  // ---------- La ciudad aérea ----------
  36: [folk(CITY, 160, 36, "BIENVENIDO. SU LUGAR YA ESTÁ ASIGNADO.|QUÉDESE QUIETO Y SONRÍA.")],
  37: [d33(160, 41, "No mires adentro de los tubos. Yo miré. Buscaba a alguien.|Me voy. Vos tampoco te quedes.")],
  38: [operator(253, 42, "Cámara 6. Uno con sombrero junta cosas.|La miro más que a las otras. No sé por qué."), d33(152, 38, "Hablá bajito. Acá hasta el techo mira.")],
  39: [folk(CITY, 170, 49, "NO MIRE ADENTRO.|GRACIAS POR NO PREGUNTAR.")],
  40: [d33(70, 34, "Me vieron. A vos no. Vos seguí.|Contá hasta cien. Después te busco.")],
  41: [operator(101, 45, "Hoy miró para arriba. Justo a la cámara.|Se me saltó un fusible. No lo reporté."), note(89, 45, "LÍNEA 4. Ocupación: completa. Novedades: ninguna. Ninguna. Ninguna.")],
  42: [folk(CITY, 90, 33, "YO CUIDO. YO CUIDO. ¿A QUIÉN CUIDO?|SI LO SABE, NO ME LO DIGA.")],
  44: [operator(97, 46, "El informe pide un motivo. Puse: extraño.|No sé qué significa eso."), note(278, 41, "UNIDAD D33. Cuenta lo que no debe. Retenida en la nave, pasando la segunda batería.")],
  45: [{ kind: "cage", x: 256, y: 48 }],

  // ---------- El bosque ----------
  46: [d33(10, 45, "Nunca me habían encontrado. Siempre me tocaba contar.|Dos. Somos dos. Qué número lindo.")],
  47: [folk(MOSSY, 75, 40, "Shh. Acá duermen los grandes.|Los que vinieron de arriba prendieron treinta y un fogones. Un día no prendieron más."), sit(256, 34, "Los grandes roncan. Conté cuatro ronquidos.")],
  48: [d33(75, 38, "Treinta y un fogones. Ninguno era de ella.|Igual me senté un rato en cada uno.")],
  49: [sit(88, 53), folk(KEEPER, 195, 25, "Shh. Se está por dormir.|Yo armaba puentes. Una noche la escuché llorar entre los fierros.|No sé si lo hago bien. Pero no la suelto."), note(206, 25, "Un dibujo con crayón: uno grande, uno chiquito y un puente. El grande no le suelta la mano.")],
  50: [sit(22, 25, "Subiste todo eso a los saltos. Yo lo subí silbando.")],
  51: [
    d33(13, 31, "Dejé de contar. ¿Te diste cuenta? Desde la nave."),
    folk(MOSSY, 176, 25, "El volador que soltaste habla dormido. Dice números.|Anoche no dijo ninguno.", { need: "freed", other: "Cayó un volador echando humo. Iba por el noventa.|Le dije que siguiera el pasto prendido." }),
  ],
  52: [d33(270, 40, "Falta poco. No lo digo por los números."), note(176, 51, "Le dimos todo lo que teníamos y no alcanzó. La máquina no quiere cables. Quiere algo que esté vivo.")],
  53: [
    note(168, 37, "Si llegás y falta luz, no estés solo."),
    d33(196, 33, "Las tenés todas. {luces}. A ella le hubieras caído bien.|Esa máquina pide mucho. No me gusta cómo nos mira.", { need: "all", other: "Faltan {faltan} luciérnagas. Por una vez no me importa la cuenta.|Somos dos. Con eso se empuja." }),
  ],
};
