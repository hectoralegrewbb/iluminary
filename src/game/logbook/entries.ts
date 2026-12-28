import { WORDS, put } from "@/game/texts/words";
import { discNumber } from "@/game/logbook/places";
import type { ThingKind, ThingProps } from "@/game/elements";

/**
 * Todo lo que puede quedar anotado en la bitácora. El `id` es lo que se guarda: el tipo del elemento,
 * `folk:n` para los robots que hablan, o `m:` y un nombre para lo que pasó una sola vez.
 *
 * Para sumar una ficha alcanza con agregarla acá; si es de un elemento, se anota sola al verlo de cerca.
 */

export type Icon = { kind: ThingKind } & ThingProps;
export type Entry = { id: string; name: string; text: string; icon: Icon };

const of = (kind: ThingKind, name: string, text: string, props: ThingProps = {}): Entry => ({ id: kind, name, text, icon: { kind, ...props } });
const folk = (variant: number, name: string, text: string): Entry => ({ id: `folk:${variant}`, name, text, icon: { kind: "folk", variant } });
const moment = (id: string, name: string, text: string, kind: ThingKind, props: ThingProps = {}): Entry => ({ id: `m:${id}`, name, text, icon: { kind, ...props } });

export const LIFE: Entry[] = [
  of("grass", "Pasto", "Creció donde pisé. Creo que fui yo."),
  of("sprout", "Brote", "Mide lo mismo que mi mano. Puede más que una baldosa."),
  of("flower", "Flor", "Roja, ámbar o celeste. No sirve para nada. La miré un rato largo."),
  of("mushroom", "Hongo", "Da su propia luz. Nos llevamos bien."),
  of("fern", "Helecho", "Se desenrosca despacio, como quien se despierta."),
  of("vine", "Enredadera", "Cuelga de los techos rotos. Baja a ver quién vino."),
  of("mouse", "Ratón", "Se asusta si corro. Si me quedo quieto, el curioso es él."),
  of("snail", "Caracol", "Lleva la casa encima. Buena idea."),
  of("moth", "Polilla", "Vino por la luz. Se quedó por la charla."),
  of("birds", "Pajaritos", "Se van todos juntos y vuelven todos juntos."),
  of("butterfly", "Mariposa", "Si espero sin moverme, se posa."),
  of("fish", "Pececito", "Vino a ver la luz. Yo fui a ver el agua. Nos entendimos."),
  of("bell", "Campana", "Flor del bosque. Se enciende, pero no suena. Probé."),
  of("coral", "Coral", "No sabe que el mar está lejos."),
  of("lure", "Señuelo", "Una gota de luz en la punta. No me la comí."),
  of("tree", "Árbol de la calle", "Sin sol, casi todos se secaron. Este aprendió a esperar a que pase alguien con luz.", { variant: 1 }),
  of("cat", "Gato", "Me miró, bostezó y siguió. No sé qué hice bien."),
  of("bat", "Murciélago", "Dormía al revés. Le di luz sin querer. Se enojó un rato."),
  of("frog", "Rana", "Casi no ve. Me escuchó llegar igual."),
  of("jelly", "Medusa", "Nada en el aire. Nadie le avisó."),
];

export const ROBOTS: Entry[] = [
  of("d33", "D33", "Cuenta todo. De él no dice nada."),
  folk(0, "Barrendero", "Barre lo mismo todos los días. No parece triste."),
  of("collector", "Juntador", "Ordena los escombros. Extraña a alguien y no sabe a quién. Lleva una luz violeta en el pecho."),
  folk(1, "Cartero", "Le falta la dirección. Le sobran ganas."),
  folk(5, "Músico", "Toca bajito, por si alguno duerme."),
  folk(4, "Vigía", "Mira para arriba. Todavía."),
  folk(3, "Guarda", "Me pidió boleto. Era un chiste."),
  folk(2, "Jardinera", "Seiscientas semillas y una maceta en la cabeza."),
  folk(6, "De la ciudad", "Sonríe. No tiene con qué, pero sonríe."),
  of("operator", "Operadora", "Me vio por la cámara y no avisó. Siempre deja prendida la misma pantalla. Lleva una luz verde en el pecho."),
  of("sweeper", "Barredor", "Chiquito. Si me acerco, me mira y se corre."),
  of("mender", "Reparador", "Baja del techo, suelda y se esconde.", { len: 2 }),
  of("lens", "Cámara", "Me sigue con la mirada. Yo también la miro."),
  of("courier", "Mensajero", "Lleva una cápsula. No pregunté de quién."),
  of("drone", "Dron", "No es malo. Tiene una sola idea."),
  of("guard", "Guardia", "Va y viene. Conviene pasar cuando va."),
  of("crawler", "Trepador", "Le da lo mismo piso que techo."),
  of("sentinel", "Dormido", "Que siga así."),
  folk(7, "Musgoso", "Se sentó un rato hace mucho."),
  folk(8, "Cuidador", "Armaba puentes. Ahora cuida a alguien. Le queda bien."),
];

export const MOMENTS: Entry[] = [
  moment("wake", "La cápsula", "Se abrió sola. O alguien la abrió. Me desperté rodeado de bichos.", "tube", { mode: "lit", inside: "standing" }),
  of("fallen", "Uno igual a mí", "El mismo molde. Le hablé un rato. Un poco se le prendió el visor."),
  of("teddy", "Un osito", "Alguien lo dejó para volver a buscarlo."),
  of("helmet", "Un casco", "Le creció una flor adentro."),
  of("bus", "El 10", "Tiene agujeros de los dos lados. Nadie llegó a tocar el timbre."),
  of("phone", "Un teléfono", "Sonó. Atendí. Del otro lado también esperaban a alguien."),
  of("tire", "Una rueda", "Sigue de viaje. El auto no."),
  of("wagon", "Un vagón", "Se bajaron todos en la misma estación. No tenía nombre."),
  of("train", "El que sigue andando", "No lleva a nadie y no se detiene. Viajé en el techo. No me cobraron.", { w: 8 }),
  of("hoist", "Dos cabinas", "Si una baja, la otra sube. Nunca se cruzan más que en el medio."),
  of("desk", "Un escritorio", "El monitor seguía esperando que alguien terminara la frase."),
  of("clothes", "Ropa tendida", "Ya se secó. Hace rato."),
  of("vane", "Una veleta", "Se da vuelta un ratito antes que el viento. Se lo agradecí."),
  of("watertank", "Un tanque", "Le queda una gota. La va soltando de a poco."),
  of("walker", "Máquina de guerra", "Era enorme. Ahora anidan pájaros.", { flip: false }),
  moment("branch", "Una rama", "Aguantó hasta que no aguantó más. Ella volvió a su lugar. Yo caí.", "branch"),
  moment("company", "Visita", "Se me posó una mariposa. No me moví por las dudas.", "butterfly"),
  moment("sewer", "Las cloacas", "Toda el agua de arriba termina acá. Nadie bajó a preguntar si sobraba.", "pipe"),
  moment("spill", "Agua de color", "Brillaba lindo y me apagaba. Las dos cosas a la vez.", "tube", { mode: "broken", tint: "life" }),
  moment("city", "Arriba", "Pensé que era el cielo. Era una ciudad.", "holo"),
  of("chute", "Correo", "Me tragó por un lado y me escupió por el otro. Creo que me mandaron a mí."),
  moment("tube", "Los tubos", "Hay alguien adentro. Hay alguien en cada uno.", "tube", { mode: "lit", inside: "curled" }),
  of("phantom", "Un recuerdo", "Un árbol hecho de luz. Lo atravesé y pedí perdón."),
  moment("rescue", "Piedra libre", "Un segundo quieto con todo cayéndose atrás. Valió la pena.", "cage"),
  moment("crash", "De cabeza", "Del aterrizaje recuerdo el cielo, las ramas y tierra.", "fallen", { variant: 1 }),
  of("tent", "Una carpa", "Alguien durmió acá. Dejó la entrada abierta."),
  of("mural", "Un dibujo", "Contaron todo en una piedra. Se entiende."),
  moment("giant", "El guardián", "Vino por su nave. Le grité perdón. No sé si escuchó.", "walker", { flip: true }),
  of("machine", "La máquina", "Mira para arriba. Le faltaban cosas. Las encontré todas menos una."),
];

/** Los rastros (decor/keepsakes.ts), en su orden. Con la memoria ya vista, b10s entiende qué está mirando. */
type Trace = Entry & { /** La memoria, por su número en la partida. */ memory: number; after: string };
const trace = (n: number, memory: number, name: string, text: string, after: string): Trace => ({ id: keepId(n), memory, name, text, after, icon: { kind: "keepsake", variant: n } });
export const TRACES: Trace[] = [
  trace(0, 0, "Una radio", "Cuenta para atrás. Llega a dos y vuelve a empezar.", "Es la noche de la primera ciudad. Acá todavía no subió."),
  trace(1, 1, "Un piano", "Tiene la tapa levantada. Le falta tocar una nota.", "Ocho compases y una promesa. Le hice compañía un rato."),
  trace(2, 2, "Un robot roto", "Lo rompieron a golpes. No sé qué hizo.", "Traía una lámpara. Miré dos veces que no fuera D33."),
  trace(3, 3, "El osito tapado", "Alguien lo arropó hasta la nariz.", "Tenía que avisar que subieron. Le dije que ya avisé yo."),
  trace(4, 4, "Una lata con agujeros", "Me acerqué y se llenó de estrellas.", "La más grande no tiene nombre. Le puse el mío."),
  trace(5, 5, "Un balde", "Tiene rayitas marcadas. Las conté: treinta y una.", "Una raya por noche. Ninguna se quedó sin alguien."),
  trace(6, 6, "Un guardapolvo", "Puesto 36. En el bolsillo hay un dibujo: dos personas y un volador.", "Es de la que me puso la luz. Le acomodé el cuello."),
  trace(7, 7, "Una mesa puesta", "El desayuno está caliente. No hay nadie.", "Nadie tiene hambre. Alba igual lo sirve."),
  trace(8, 8, "El cartel del 10", "Me vio y se prendió.", "Tarda, pero pasa. Le hice señas."),
  trace(9, 9, "Un abrigo amarillo", "Es chiquito. Está colgado para que alguien lo vea.", "Se lo dejó puesto al árbol, por si él la buscaba por el color."),
  trace(10, 3, "Una valija", "Abierta. Una sola, para dos.", "Falta la luz de noche. Ya sé quién la tiene."),
];

/** Lo que alcanza con ver de cerca para anotarlo. */
export const ON_SIGHT: ReadonlySet<string> = new Set([...LIFE, ...ROBOTS, ...MOMENTS].map((e) => e.id).filter((id) => !id.includes(":")));

/** Un rastro, por su número. */
export function keepId(n: number) {
  return `keep:${n}`;
}

/** Lo que se anota al escuchar al juntador o a la operadora en un nivel. */
export const meetId = (kind: string, level: number) => `${kind}@${level}`;

export const discName = (n: number) => put(WORDS.log.disc, { n: discNumber(n) });
