import { FLOOD_SOUND, SEWER } from "@/game/campaign";
import type { LevelSpec } from "@/game/compose";
import { ADDED_UP } from "@/game/plansAddedUp";

/**
 * Los niveles que se suman para Steam, por id. A qué capítulo van y en qué orden lo dice CHAPTERS (campaign.ts).
 * El id no se reutiliza ni se cambia: con él se guardan las partidas.
 */
export const ADDED_PLAN: Record<number, LevelSpec> = {
  ...ADDED_UP,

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
    name: "Onda verde", zone: 2, mood: "spark", open: true,
    hint: "Las sendas están mientras se ve al caminante. Cuando titila, se van.",
    chunks: ["start", "ondaUna", "rest", "ondaVerde", "rest", "ondaSube", "rest", "ondaCruza", "end"],
    fresh: "sendas",
    idea: "senda",
    lamps: ["Se encienden una atrás de la otra. Si salís con la primera, no frenes.", "La onda también sube.", "Estas se turnan. Saltá antes de que aparezca la próxima."],
  },
  203: {
    name: "Toldos", zone: 2, mood: "ember", open: true,
    hint: "La lona devuelve todo. Caé encima y te tira para donde baja.",
    chunks: ["start", "toldoUno", "rest", "toldoZigzag", "rest", "toldoCadena", "rest", "toldoVuelta", "end"],
    fresh: "toldos",
    idea: "toldo",
    lamps: ["De vereda a vereda, y para arriba.", "El estallido vuelve en cada toldo. Usalo sin miedo.", "A veces conviene ir para atrás."],
  },
  204: {
    name: "Gomería", zone: 2, mood: "rose", open: true,
    hint: "Las ruedas tiemblan antes de soltarse. Lo que viene rodando no frena.",
    chunks: ["start", "ruedaCuesta", "rest", "ruedaGaleria", "rest", "ruedaPisos", "rest", "ruedaPuente", "end"],
    fresh: "ruedas sueltas",
    lamps: ["Techo bajo y vienen de a tres. Los balcones son para esperar.", "Cada piso tiene su mano. Mirá para dónde va.", "Donde la calle se corta, ellas caen."],
  },
  205: {
    name: "Hora pico", zone: 2, mood: "spark", open: true,
    hint: "Todos a la vez, como antes.",
    chunks: ["start", "picoOnda", "rest", "picoToldo", "rest", "picoRuedas", "rest", "picoPlaza", "end"],
    idea: "senda",
    lamps: ["El toldo te deja en la senda. Fijate que esté.", "Esperá el caminante, pero no arriba de la calle.", "Ya está. Caminá tranquilo."],
  },

  // Subterráneo. Los trenes siguen pasando, y se viaja arriba.
  206: {
    name: "Boletería", zone: 3, mood: "ember",
    hint: "El estallido va derecho: por abajo de un techo bajo llega donde el salto no.",
    chunks: ["start", "boletaHall", "rest", "boletaMolinetes", "rest", "boletaEscalera", "end"],
    lamps: ["Saltá, y a mitad de camino estallá. No al revés.", "La escalera mecánica se quedó esperando. Bajá tranquilo."],
  },
  207: {
    name: "Último vagón", zone: 3, mood: "rose", fresh: "trenes", idea: "tren",
    hint: "Subite al techo. Si algo cuelga, no saltes; si algo asoma, sí.",
    chunks: ["start", "vagonTecho", "rest", "vagonPostes", "rest", "vagonSaltos", "end"],
    lamps: ["Uno de abajo, uno de arriba. Mirá para adelante, no a tus pies.", "Este se mete en el túnel. Bajate en la columna y tomá el próximo."],
  },
  208: {
    name: "Andén cerrado", zone: 3, mood: "rose", idea: "recarga",
    hint: "No hay luz, pero hay esferas. Donde brilla una, hay camino.",
    chunks: ["start", "andenUna", "rest", "andenSube", "rest", "andenLargo", "end"],
    lamps: ["También hay para arriba.", "Desde cada una se ve la que sigue. Si no la ves, esperá."],
  },
  209: {
    name: "Cruce", zone: 3, mood: "ember", idea: "tren",
    hint: "Uno va y otro vuelve. Cambiate cuando se crucen.",
    chunks: ["start", "cruceUno", "rest", "cruceSube", "rest", "cruceAndenes", "end"],
    lamps: ["De ida, de vuelta, de ida. Cada uno pasa más arriba.", "Ganale al que viene en contra: caminá por el techo."],
  },
  210: {
    name: "Señales", zone: 3, mood: "spark", idea: "tren",
    hint: "La luz del tren llega antes que el tren.",
    chunks: ["start", "senalUna", "rest", "senalTres", "rest", "senalUltima", "end"],
    lamps: ["Dos vías, cuatro trenes. Elegí la que esté más lejos de los cables.", "El cartel tapa la vía. Soltate, rebotá en la viga y volvé a caer."],
  },

  // Cloacas.
  211: {
    name: "Remanso", zone: SEWER, mood: "moss", backdrop: "sewer",
    hint: "Acá el agua se quedó quieta, y algo aprendió a brillar.",
    chunks: ["start", "remansoOrilla", "rest", "remansoJardin", "rest", "remansoTecho", "end"],
    lamps: ["Está hondo, pero no hay apuro.", "De piedra en piedra. Las ranas ya saben."],
  },
  212: {
    name: "Dos válvulas", zone: SEWER, mood: "ember", backdrop: "sewer", idea: "valvula",
    hint: "Una baja el agua y la otra la sube. No da lo mismo cuál va primero.",
    chunks: ["start", "dosOrden", "rest", "dosIdaVuelta", "rest", "dosJuntas", "end"],
    lamps: ["La válvula está abajo del agua. Tocala y subite a la tabla.", "Dos relojes a la vez. El segundo empieza cuando vos quieras."],
  },
  213: {
    name: "Tablas", zone: SEWER, mood: "rose", backdrop: "sewer", idea: "flotador",
    hint: "El agua tiene corriente. La madera, no; pero se hunde.",
    chunks: ["start", "tablasDos", "rest", "tablasBajas", "rest", "tablasGotas", "end"],
    lamps: ["Techo bajo: saltos cortos y sin frenar.", "Una cascada te baja la luz y las ganas. Esperá que se corte."],
  },
  214: {
    name: "Segunda crecida", zone: SEWER, mood: "rose", backdrop: "sewer", sound: FLOOD_SOUND, tower: true,
    hint: "Otra vez sube. Esta vez el camino no va derecho.",
    chunks: ["desvioBase", "desvioCortado", "desvioTablas", "desvioSalida"],
    lamps: ["La corta tiene cables. La larga da la vuelta. Las dos llegan.", "Dejá que el agua te traiga la tabla. Arriba hay dónde descansar.", "Un piso más. Ya no te alcanza."],
  },

  // Avenida, lo que falta hasta Hora pico y el cierre.
  215: {
    name: "Siesta", zone: 2, mood: "ember", open: true, fresh: "sogas que ceden", idea: "contrapeso",
    hint: "Las sogas ceden con tu peso. Pisá y seguí.",
    chunks: ["start", "siestaFrente", "rest", "siestaPatio", "rest", "siestaPatios", "end"],
    lamps: ["De ventana a ventana. Alguien dejó la ropa colgada.", "Esta soga baja hasta el patio. Dejate llevar."],
  },
  216: {
    name: "Galería", zone: 2, mood: "rose", fresh: "persianas",
    hint: "Las persianas tiemblan antes de caer. Pasá cuando suben.",
    chunks: ["start", "galeriaEntrada", "rest", "galeriaVidrieras", "rest", "galeriaPisos", "end"],
    lamps: ["Entre vidriera y vidriera no hay piso.", "Tres pisos, y en cada uno se camina para el otro lado."],
  },
  217: {
    name: "Corte de luz", zone: 2, mood: "spark", open: true, idea: "senda",
    hint: "Los semáforos no tienen corriente. Saltá al lado de la caja y dales la tuya.",
    chunks: ["start", "corteUno", "rest", "corteAltura", "rest", "corteDos", "end"],
    lamps: ["La caja está arriba. La senda, abajo.", "Cada esquina prende la que sigue."],
  },
  218: {
    name: "Colectivo 10", zone: 2, mood: "ember", open: true, idea: "tren",
    hint: "El único que todavía anda. No para: hay que subirse.",
    chunks: ["start", "diezSube", "rest", "diezCarteles", "rest", "diezTransbordo", "end"],
    lamps: ["Carteles arriba, postes abajo. De a uno.", "Acá dobla. Bajate en el toldo y esperá el de vuelta."],
  },
  219: {
    name: "Autopista", zone: 2, mood: "rose", open: true,
    hint: "Se cortó por la mitad. Las ruedas no se enteraron.",
    chunks: ["start", "autopistaRampa", "rest", "autopistaCorte", "rest", "autopistaPilar", "rest", "autopistaBajada", "end"],
    lamps: ["Quedaron los pilares. Y los toldos de los que vendían abajo.", "Por adentro del pilar, para arriba.", "Ahora vienen de atrás. Corré con ellas."],
  },
  220: {
    name: "La última cuadra", zone: 2, mood: "spark", open: true,
    hint: "Todo lo que la calle sabe hacer, en una sola cuadra.",
    chunks: ["start", "ultimaSoga", "rest", "ultimaPersiana", "rest", "ultimaDiez", "rest", "ultimaPlaza", "end"],
    lamps: ["Soga, senda, soga, toldo.", "Dale corriente a la senda y tomá el diez.", "Llegaste a la puerta. Del otro lado hay escaleras."],
  },

  // Edificios en ruinas.
  221: {
    name: "Cuarto B", zone: 4, mood: "ember",
    hint: "No hay apuro. Mirá todo lo que quieras.",
    chunks: ["start", "cuartoPasillo", "rest", "cuartoAdentro", "rest", "cuartoBalcon", "end"],
    lamps: ["Pasillo, puerta, y adentro.", "El balcón da a la calle."],
  },
  222: {
    name: "Ascensor", zone: 4, mood: "spark", fresh: "contrapesos", idea: "contrapeso",
    hint: "Dos cabinas y una soga. La que pisás baja; la otra sube.",
    chunks: ["start", "ascensorUno", "rest", "ascensorPozo", "rest", "ascensorBaja", "end"],
    lamps: ["Bajá con una para que suba la otra. Después, cambiate rápido.", "Esta te lleva al sótano. La que subiste te espera del otro lado."],
  },
  223: {
    name: "Oficina 14", zone: 4, mood: "moss", idea: "cristal",
    hint: "El hollín tapa lo que hay atrás. Un salto cerca, y se ve.",
    chunks: ["start", "oficinaPasillo", "rest", "oficinaCristal", "rest", "oficinaArchivo", "end"],
    lamps: ["Los cristales aguantan lo que dura tu luz.", "El archivo llega hasta el techo."],
  },
  224: {
    name: "Escalera de incendio", zone: 5, mood: "rose", open: true, idea: "losa",
    hint: "Los peldaños se sueltan. No mires cuál.",
    chunks: ["start", "escaleraUna", "rest", "escaleraLarga", "rest", "escaleraMuro", "end"],
    lamps: ["Por afuera, de losa en losa.", "El último tramo está peor que los otros."],
  },
  225: {
    name: "Cuarto de máquinas", zone: 5, mood: "ember", idea: "contrapeso",
    hint: "Todas las sogas del edificio terminan acá.",
    chunks: ["start", "maquinasFila", "rest", "maquinasTorre", "rest", "maquinasJuntas", "end"],
    lamps: ["Pisá una, mirá la otra, saltá.", "Bajá, cruzá y volvé a subir. El rayo se corta."],
  },

  // Cima de los edificios.
  226: {
    name: "Terraza", zone: 5, mood: "ember", open: true, idea: "contrapeso",
    hint: "Corre un poco de aire. La ropa ya se secó.",
    chunks: ["start", "terrazaSoga", "rest", "terrazaBrisa", "rest", "terrazaPalomar", "end"],
    lamps: ["La brisa viene de los dos lados. En el medio, nada.", "Los palomares tienen lugar para uno más."],
  },
  227: {
    name: "Tanques", zone: 5, mood: "spark", open: true, idea: "contrapeso",
    hint: "Los tanques están flojos. Aguantan un paso, no dos.",
    chunks: ["start", "tanqueUno", "rest", "tanqueFila", "rest", "tanqueTorre", "end"],
    lamps: ["En fila y sin parar. En el medio hay dónde pisar.", "Para arriba es lo mismo, pero más rápido."],
  },
  228: {
    name: "Limpiavidrios", zone: 5, mood: "spark", open: true, idea: "contrapeso",
    hint: "Las góndolas bajan con vos. Mirá abajo antes de soltarte.",
    chunks: ["start", "gondolaBaja", "rest", "gondolaPar", "rest", "gondolaCaida", "end"],
    lamps: ["Dos góndolas y una misma soga.", "Caída larga. Buscá la próxima luz y apuntale."],
  },
  229: {
    name: "Pararrayos", zone: 5, mood: "rose", open: true, fresh: "rayos",
    hint: "Donde el piso hormiguea en rosa, cae. Un momento después.",
    chunks: ["start", "rayoUno", "rest", "rayoAntenas", "rest", "rayoTormenta", "rest", "rayoSubida", "end"],
    lamps: ["Uno por terraza. Pisá cuando recién cayó.", "Viene atrás tuyo. No frenes.", "El rayo pega en una losa y en la otra. Estate en la otra."],
  },
  230: {
    name: "Contraviento", zone: 5, mood: "spark", open: true, fresh: "viento que cambia",
    hint: "La veleta gira antes que el viento. Hacele caso.",
    chunks: ["start", "contraUno", "rest", "contraVigas", "rest", "contraTorre", "rest", "contraLargo", "end"],
    lamps: ["Las vigas son finas. Saltá en la calma.", "Para arriba, y siempre de costado.", "Todo lo de acá arriba, y además viento."],
  },
};
