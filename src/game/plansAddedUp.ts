import type { LevelSpec } from "@/game/compose";

/** Los que se suman de Naves para arriba: Naves, Ciudad en los cielos y Bosque. Sigue a plansAdded.ts. */
export const ADDED_UP: Record<number, LevelSpec> = {
  // Naves: el depósito, los vestuarios, el turno de la noche.
  231: {
    name: "Vestuario", zone: 6, mood: "spark", theme: "city", open: true,
    hint: "Hay un uniforme de tu talla. Hay cien.",
    chunks: ["start", "vestuarioFila", "rest", "vestuarioDuchas", "rest", "vestuarioSalida", "end"],
    lamps: ["El vapor de las duchas sube. Vos también, si querés.", "Uno solo de guardia, y mira para otro lado."],
  },
  232: {
    name: "Lavadero", zone: 6, mood: "spark", theme: "city", open: true, backdrop: "factory", idea: "corriente",
    hint: "El vapor te sostiene mientras estés adentro.",
    chunks: ["start", "lavaderoUno", "rest", "lavaderoTambor", "rest", "lavaderoDoble", "end"],
    lamps: ["Subí esquivando apenas. Salí por arriba.", "Dos columnas juntas: pasá de una a la otra."],
  },
  233: {
    name: "Depósito", zone: 6, mood: "ember", theme: "city", open: true, backdrop: "factory",
    hint: "Por arriba es corto. Por abajo es largo. Los dos salen al mismo lugar.",
    chunks: ["start", "depositoCaminos", "rest", "depositoCintas", "rest", "depositoPila", "end"],
    lamps: ["Lo que se cae, se cae siempre en el mismo lugar.", "Caja sobre caja. Los trepadores dan toda la vuelta."],
  },
  234: {
    name: "Turno noche", zone: 6, mood: "rose", theme: "city", backdrop: "watch",
    hint: "Cada guardia tiene su paso. Contalos antes de entrar.",
    chunks: ["start", "turnoPasillo", "rest", "turnoPisos", "rest", "turnoRelevo", "end"],
    lamps: ["Un piso cada uno. Subí por donde se van.", "Cambio de turno: hay un momento en que nadie mira."],
  },
  235: {
    name: "Reciclado", zone: 6, mood: "ember", theme: "city", open: true, backdrop: "factory",
    hint: "La cinta te lleva de vuelta. Las prensas también.",
    chunks: ["start", "recicladoFila", "rest", "recicladoHueco", "rest", "recicladoTriturador", "end"],
    lamps: ["Entre cinta y cinta no hay nada. Saltá antes del borde.", "Tres pisos para el mismo lado: el que no conviene."],
  },
  236: {
    name: "Montacargas", zone: 6, mood: "spark", theme: "city", backdrop: "factory", tower: true,
    hint: "Subí. El vapor hace la mitad.",
    chunks: ["montaBase", "montaVapor", "montaCima"],
    lamps: ["A un costado, vapor. Al otro, no.", "Queda un piso. Está vigilado."],
  },
  237: {
    name: "Control de calidad", zone: 6, mood: "rose", theme: "city", backdrop: "factory",
    hint: "Todo lo que pasa por la nave, pasa por acá.",
    chunks: ["start", "calidadCinta", "rest", "calidadVapor", "rest", "calidadLlave", "rest", "calidadFinal", "end"],
    lamps: ["Vapor, guardia, cinta, vapor.", "La puerta tiene su llave arriba.", "Lo último que revisan sos vos."],
  },

  // Ciudad en los cielos: todo anda, todo brilla, no hay nadie.
  238: {
    name: "Paseo", zone: 7, mood: "spark", theme: "city", open: true,
    hint: "Una calle perfecta.",
    chunks: ["start", "paseoCalle", "rest", "paseoFuente", "rest", "paseoMirador", "end"],
    lamps: ["La fuente anda. Nadie la mira.", "Desde acá se ve todo lo que no se ve desde abajo."],
  },
  239: {
    name: "Correo", zone: 7, mood: "ember", theme: "city", open: true, fresh: "tubos de correo", idea: "tubo",
    hint: "La boca celeste traga. La amarilla escupe.",
    chunks: ["start", "correoUno", "rest", "correoElige", "rest", "correoVuelo", "end"],
    lamps: ["Tres bocas. No todas van para adelante.", "Al salir tenés el salto y el estallido otra vez."],
  },
  240: {
    name: "Jardín de luz", zone: 7, mood: "moss", theme: "city", open: true, fresh: "plantas de holograma", idea: "senda",
    hint: "Las plantas con borde sostienen. Las otras son solo luz.",
    chunks: ["start", "jardinFirme", "rest", "jardinDudas", "rest", "jardinCristal", "end"],
    lamps: ["Desde lejos parecen iguales. Mirá cuál alumbra.", "Estas necesitan que les des un poco de la tuya."],
  },
  241: {
    name: "Vidriera", zone: 7, mood: "rose", theme: "city", fresh: "láseres que barren",
    hint: "El rayo va y viene. Cuando se corta, fijate de qué lado quedó.",
    chunks: ["start", "vidrieraUna", "rest", "vidrieraHuecos", "rest", "vidrieraAlta", "end"],
    lamps: ["Los pedestales son para esperar.", "Acá suben y bajan. No se cortan nunca: pasá por donde ya pasaron."],
  },
  242: {
    name: "Compuertas", zone: 7, mood: "spark", theme: "city", backdrop: "watch",
    hint: "La llave se suelta sola. Tocala y corré.",
    chunks: ["start", "compuertaUna", "rest", "compuertaCadena", "rest", "compuertaPozo", "end"],
    lamps: ["Tres seguidas. Cada una empieza cuando termina la otra.", "La llave está arriba y la puerta abajo. Lo más rápido es caer."],
  },
  243: {
    name: "Vigilancia", zone: 7, mood: "rose", theme: "city", backdrop: "watch",
    hint: "Te miran desde todos lados. Los tubos no.",
    chunks: ["start", "vigilanciaSala", "rest", "vigilanciaPisos", "rest", "vigilanciaSalida", "end"],
    lamps: ["Hay un tubo que saltea un piso entero.", "La de arriba no sostiene. No le creas."],
  },
  244: {
    name: "Doble fondo", zone: 7, mood: "ember", theme: "city", backdrop: "core",
    hint: "Por adentro de las paredes. Para abajo.",
    chunks: ["start", "fondoConducto", "rest", "fondoCables", "rest", "fondoTubos", "end"],
    lamps: ["Caé de a poco. Elegí el hueco antes de soltarte.", "Estos tubos van por adentro de la pared."],
  },

  // Bosque, antes de Copas.
  245: {
    name: "Claro", zone: 8, mood: "moss", theme: "forest", open: true,
    hint: "Nada te apura. Quedate un rato.",
    chunks: ["start", "claroEntrada", "rest", "claroLaguna", "rest", "claroRamas", "end"],
    lamps: ["El agua es bajita. Se puede cruzar caminando.", "Hay lugar para todos."],
  },
  246: {
    name: "Corona de hongos", zone: 8, mood: "moss", theme: "forest", open: true, idea: "resorte",
    hint: "Si no tocás el piso, no hay piso.",
    chunks: ["start", "coronaUna", "rest", "coronaSube", "rest", "coronaCadena", "end"],
    lamps: ["Hacia arriba. Cada hongo mira al próximo.", "Los huecos son anchos: el salto del aire guardalo para el final."],
  },
  247: {
    name: "Tres dormidos", zone: 8, mood: "moss", theme: "forest", open: true,
    hint: "Son tres. Con que se despierte uno, alcanza.",
    chunks: ["start", "tresHilera", "rest", "tresRamas", "rest", "tresNido", "end"],
    lamps: ["Saltá antes de llegar, no al lado.", "Bajá despacio. Abajo duermen los tres."],
  },
};
