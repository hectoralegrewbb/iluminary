/**
 * Lo que D33 comenta solo, sin que haya un lugar marcado en el nivel. Crece con el vínculo:
 *   0 · recién se conocen: formal, curioso, se tapa el miedo con números
 *   1 · ya confía: se ríe de sí mismo, pide menos permiso
 *   2 · lo rescataron: habla de "nosotros"
 *
 * Reglas de su voz: frases cortas; cuenta todo y a veces pierde la cuenta; nunca se cuenta a sí mismo
 * hasta que lo rescatan; nunca se queja del jugador; si algo le duele, lo dice de costado.
 */

export type Moment =
  | "firefly" // el jugador juntó una luciérnaga
  | "fall" // volvió después de caerse
  | "stuck" // se cayó varias veces en el mismo lugar
  | "dark" // le presta luz
  | "spot" // le señala una luciérnaga
  | "sight" // se distrae con algo que creció
  | "answer" // le contesta al botón de luz
  | "rest" // el jugador se quedó quieto
  | "branch" // cedió una rama
  | "lamp"; // prendió un farol

export type Bond = 0 | 1 | 2;

/** Con qué frecuencia dice algo cuando pasa, de 0 a 1. Callarse también es tener carácter. */
export const TALKS: Record<Moment, number> = { firefly: 0.75, fall: 0.45, stuck: 1, dark: 1, spot: 0.9, sight: 0.6, answer: 0.35, rest: 0.7, branch: 0.6, lamp: 0.4 };

export const BARKS: Record<Moment, [string[], string[], string[]]> = {
  firefly: [
    ["¡Esa va a la lista!", "Una más. Anotada.", "¿Viste cómo te miró?"],
    ["{luces}. No, pará. Sí, {luces}.", "Me faltan dedos para contar. Y manos.", "Brilla casi como vos. Casi."],
    ["¡La vimos los dos! Vale doble. No, vale una.", "{luces}. Estamos imparables.", "Esa te estaba esperando."],
  ],
  fall: [
    ["Eso no lo anoto.", "¿Te apagaste? Ah, no. Estás.", "Uno. Sigue habiendo uno. Bien."],
    ["Yo no vi nada.", "Me asusté por dentro. Por fuera soy de cobre.", "Casi. Eso fue casi."],
    ["Acá estoy. No me moví.", "Dale, que te espero.", "Dos. Seguimos siendo dos."],
  ],
  stuck: [
    ["Es difícil. Lo medí.", "Miralo una vuelta entera. Yo hago eso."],
    ["Respirá. O lo que hagas vos.", "Yo una vez conté mal tres años. Se arranca de nuevo."],
    ["No hay apuro. No tengo que ir a ningún lado.", "La próxima es. Y si no, la otra."],
  ],
  dark: [["Tomá un poco de la mía. Un poco."], ["Tomá. Después me la devolvés. O no."], ["Tomá. Para eso somos dos."]],
  spot: [
    ["¡Ahí hay una! La vi primero.", "Disculpá. Creo que eso brilla."],
    ["Psst. Por acá.", "¿Ves eso? Eso no es una estrella."],
    ["¡Mirá, mirá, mirá!", "Vení, vení. Por acá."],
  ],
  sight: [
    ["Una flor. No la tenía anotada.", "Esto antes no crecía."],
    ["Dejame ver esto un segundo.", "Catorce pétalos. Quince. Se movió."],
    ["Esta la hiciste vos. Que lo sepas.", "Si algún día paramos, que sea por acá."],
  ],
  answer: [["¿Eso fue un hola?", "Hola. ¿Así se hace?"], ["¡Hola, hola!", "¡Te vi!"], ["¡Acá, acá!", "Sí. Sigo acá."]],
  rest: [
    ["¿Estamos descansando? Nunca descansé acompañado.", "Me quedo cerca. Es por vos, no por la oscuridad."],
    ["Si te quedás quieto se escucha crecer el pasto.", "Qué silencio lindo."],
    ["Cinco minutos más.", "Así me lo imaginaba."],
  ],
  branch: [["Esa rama no quería visitas."], ["Las ramas no son de fiar.", "La anoto como rama enojada."], ["Te iba a avisar. Bueno, no."]],
  lamp: [["Un farol. Uno."], ["Me gustan los faroles. No se van.", "Descansá. Yo miro."], ["Otro farol. Otro lugar donde estuvimos."]],
};
