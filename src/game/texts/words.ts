/**
 * Los textos sueltos del juego: menús, avisos y datos en pantalla. Lo que tiene su propia lista (niveles,
 * personajes, bitácora, cintas) sigue en ella; catalog.ts junta todo para poder editarlo.
 *
 * Se leen siempre desde acá, sin copiarlos antes, así un cambio se ve en el momento.
 */

export const WORDS = {
  menu: {
    play: "Jugar", resumeGame: "Seguir", levels: "Niveles", wardrobe: "Vestuario", tapes: "Cintas", achievements: "Logros", options: "Opciones", install: "Instalar app", back: "Volver",
    slogan: "La luz nace de cada paso", controls: "Flechas: mover  Z: salto  X: luz  Esc: pausa", controlsTouch: "Stick a la izquierda. Salto y luz a la derecha",
    music: "Música", tape: "Cinta", noTapes: "Todavía ninguna", levelMusic: "La del nivel", sounds: "Sonidos", ambient: "Ambiente", haptics: "Vibración", shake: "Temblor",
    camera: "Cámara", near: "Cerca", far: "Lejos", ownLevels: "Mis niveles", yes: "SÍ", no: "NO",
    pause: "Pausa", continue: "Continuar", restart: "Reiniciar nivel", exit: "Salir al inicio", quit: "Salir", full: "Pantalla completa",
    levelDone: "Un rincón encendido", next: "Siguiente", again: "Repetir", backToTitle: "Volver al inicio",
    doneLevel: "Nivel", doneLife: "Vida descubierta", doneFlies: "Luciérnagas", doneTime: "Tiempo", doneSkin: "Apariencia nueva",
    levelNew: "nuevo", levelLife: "vida {n}",
  },
  play: {
    achieved: "Logro", achievedMany: "{n} ya eran tuyos",
    level: "Nivel {n}", chapter: "Capítulo {n}", chapterExtra: "Capítulo extra", newLevels: "Nuevos", learn: "Aprendés: {idea}", life: "vida {n}",
    skip: "Salto: saltear", skipTouch: "Tocá para saltear", jumpButton: "SALTO", lightButton: "LUZ",
    slick: "Esa pared brilla: es lisa y no hay de dónde agarrarse.",
    laptop: "Todavía tiene batería para un rato. Con {luz} le das energía.", tapeFound: "Una cinta de música. Se escucha en la laptop.", tapeToast: "Cinta: {nombre}",
    part: "Una pieza. Llevala hasta la máquina.", whole: "Está entera. Ahora le falta luz.",
  },
  death: { short: "Cortocircuito", dark: "Tu luz se apagó", giant: "El gigante te alcanzó", fire: "El derrumbe te alcanzó", fall: "Caíste a la oscuridad", water: "El agua te apagó" },
  log: {
    here: "Este lugar", life: "Vida", robots: "Robots", moments: "Lo que pasó", notes: "Carteles", traces: "Rastros", discs: "Memorias", tapes: "Cintas", achievements: "Logros",
    awake: "Vida despierta", flies: "Luciérnagas", notesToday: "Carteles leídos hoy", tapeHere: "Cinta de música",
    signal: "Hay señal", noSignal: "Sin señal", have: "Ya la tenés", oneHere: "Hay una",
    disc: "Memoria {n}", discText: "Está entera. La laptop la reconoce, pero todavía no la puede abrir.", discReady: "Es de otra persona: {quien}. Todavía tiene algo para contar.", discSeen: "Es de {quien}. Ya la viste. Se puede volver a mirar.", remember: "Recordar", keysDiscs: "Flechas: mirar  Z: recordar  X: apagar",
    traceMissing: "Falta. Es algo de la gente que vivía acá.",
    discMissing: "Falta. Las memorias no alumbran, pero se escuchan de cerca.",
    tapeMissing: "Falta. Las cintas no suenan, pero brillan un poco en los rincones.", unseen: "Todavía no lo viste.", stillPlaying: "Sigue sonando mientras jugás.",
    keys: "Flechas: mirar  Z: otra solapa  X: apagar", keysTapes: "Flechas: mirar  Z: escuchar  X: apagar", keysAlone: "Flechas: mirar  X: volver",
    achievementHidden: "Este no dice cómo se gana.",
  },
  wardrobe: { worn: "Puesta.", flies: "Luciérnagas", life: "Vida descubierta", perfect: "Niveles con las 3 luciérnagas", memories: "Memorias vistas", level: "Terminá el nivel {n}" },
  story: {
    start: "Tocá o apretá salto para empezar", thanks: "Gracias por iluminar. Tocá para volver",
    ending: "Final: {nombre}", totals: "Luciérnagas {luces}   Vida {vida}   Carteles {carteles}",
  },
  guardian: { first: "VOS TIRASTE MI NAVE.", last: "YO TAMBIÉN CUIDABA ALGO." },
  cage: { far: "¡Ciento cuatro! ¡Ciento cinco! ¡Acá!", near: "¡Un segundo! ¡Quedate un segundo!", free: "¡Piedra libre! ¡Corré, corré!" },
  finale: { giftMissing: "Falta una. Siempre falta una.", giftGives: "Esta vez me cuento.", sharedAsks: "¿Mitad y mitad?", sharedDone: "Uno. Dos. Listo.", fallenNear: "Noventa y nueve.", fallenFound: "Cien. Te encontré." },
};

/** La introducción y el cierre, renglón por renglón. */
export const INTRO_LINES = [
  "La guerra terminó hace tanto que nadie recuerda quién ganó.",
  "La ciudad quedó tapada por sus propios escombros y la luz dejó de entrar.",
  "Abajo, en el silencio, algo quedó esperando.",
];

export const ENDING_LINES = [
  "Más allá de los escombros de una guerra antigua,",
  "el sol todavía brilla en el cielo.",
];

/** Cambia cada {clave} por su valor. */
export const put = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all));
