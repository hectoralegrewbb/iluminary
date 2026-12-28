/**
 * Todo lo que se lee en las memorias. Se edita también desde ?textos (texts/catalog.ts).
 * `who` es de quién es la memoria; `open`, lo que cuenta antes de empezar. Cada una suma además los suyos.
 * Los guiones los escribe Hector, uno por memoria.
 */

export type MemoryText = { title: string; who: string; open: string; how: string; howTouch: string } & Record<string, string>;
export const MEMORY_TEXTS: Record<string, MemoryText> = {
  parcels: {
    title: "Reparto",
    who: "D33",
    open: "Esto es de antes. De cuando había luz en todas las ventanas.",
    how: "Flechas: volar. Apoyá cada paquete despacio, donde marca la luz.",
    howTouch: "Arrastrá el dedo para volar. Apoyá cada paquete despacio, donde marca la luz.",
    start: "¡D33! Cinco paquetes y a casa. Este es para enfrente.",
    n1: "¡Uno!",
    box: "¡Gracias, lindo!",
    plant: "¿Me subís esta planta a la terraza más alta? Que le dé la luz.",
    n2: "¡Dos!",
    roof: "Acá va a crecer. Mirá, a la nave tampoco le falta tanto.",
    radio: "Esta radio ya anda. Es para abajo, por el pasaje. Ojo, que pesa.",
    n3: "¡Tres!",
    works: "¡Anda! Mi hermano trabaja ahí arriba. Dice que va a haber lugar para todos.",
    cake: "Llevá esta torta enfrente. Derechita, eh.",
    n4: "¡Cuatro!",
    party: "¡Entera! Sos el mejor.",
    bent: "Un poco torcida. Va a estar rica igual.",
    gift: "Y este es para tu casa. Te están esperando en la terraza.",
    n5: "¡Cinco!",
    home: "¡Viniste! ¿Cuántos hoy?",
    five: "¡Cinco! Los conté.",
    wait: "No lo abras todavía. Es para cuando despegue.",
    ask: "¿Cuántas luces tiene?",
    all: "Uno. Dos. Tres. Cuatro...",
    end1: "Todas las noches la mirábamos crecer.",
    end2: "Yo contaba las luces. Ella contaba los días.",
  },
};

export const MEMORY_WORDS = { next: "Seguir", leave: "Esc: salir", leaveTouch: "Salir", tag: "Memoria {n}" };
