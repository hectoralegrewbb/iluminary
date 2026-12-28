import { chordTone, tone, noise, vary } from "@/audio/synth";

/**
 * Efectos del juego, todos sintetizados en estilo 8 bits: onda cuadrada y triangular, ruido filtrado
 * y un poco de eco para que la ciudad a oscuras suene grande. Cada efecto varía apenas en cada uso.
 * Lo que ilumina o despierta usa las notas del acorde que está sonando: encender algo es tocar con la música.
 */
export const sfx = {
  jump(double: boolean) {
    if (double) {
      tone(vary(523), 0.16, { type: "triangle", gain: 0.1, slide: 300, echo: 0.25 });
      tone(vary(1046), 0.1, { type: "p50", gain: 0.025, slide: 200, at: 0.03, filter: 3000 });
      noise(0.08, { gain: 0.03, freq: 3000, type: "highpass" });
    } else {
      tone(vary(220), 0.09, { type: "p50", gain: 0.035, slide: 170, filter: 1800 });
      tone(vary(392), 0.13, { type: "triangle", gain: 0.08, slide: 220 });
    }
  },
  walljump() {
    noise(0.05, { gain: 0.08, freq: 900, type: "bandpass", q: 1.2 });
    tone(vary(330), 0.12, { type: "triangle", gain: 0.07, slide: 260, echo: 0.15 });
  },
  land(hard: boolean) {
    noise(hard ? 0.12 : 0.07, { gain: hard ? 0.2 : 0.12, freq: hard ? 260 : 420, type: "lowpass", brown: true });
    tone(hard ? 70 : 95, hard ? 0.14 : 0.08, { type: "sine", gain: hard ? 0.16 : 0.07, slide: -25 });
    if (hard) noise(0.05, { gain: 0.04, freq: 1800, at: 0.01, echo: 0.3 });
  },
  step() {
    noise(0.03, { gain: 0.018 + Math.random() * 0.01, freq: vary(700, 200), type: "bandpass", q: 1.5 });
  },
  slide() {
    noise(0.06, { gain: 0.025, freq: vary(2400, 150), type: "bandpass", q: 2 });
  },
  dash() {
    noise(0.22, { gain: 0.14, freq: 600, sweep: 3200, type: "bandpass", q: 0.9, echo: 0.35 });
    tone(140, 0.2, { type: "p50", gain: 0.05, slide: 600, filter: 2500 });
    tone(vary(880), 0.18, { type: "triangle", gain: 0.04, slide: -300, at: 0.04, echo: 0.3 });
  },
  /** Latido de luz: el estallido antes de que el robot recuerde cómo empujar. */
  pulse() {
    tone(chordTone(0, 4), 0.26, { type: "triangle", gain: 0.06, attack: 0.02, echo: 0.4 });
    tone(chordTone(2, 5), 0.2, { type: "sine", gain: 0.03, at: 0.05, echo: 0.5 });
    noise(0.16, { gain: 0.03, freq: 900, sweep: 900, type: "bandpass", attack: 0.03, echo: 0.3 });
  },
  die() {
    tone(392, 0.12, { type: "p50", gain: 0.05, slide: -120, filter: 2200 });
    tone(294, 0.14, { type: "p50", gain: 0.05, slide: -120, at: 0.1, filter: 1800 });
    tone(196, 0.45, { type: "triangle", gain: 0.09, slide: -110, at: 0.2, echo: 0.4 });
    noise(0.35, { gain: 0.08, freq: 400, sweep: -300, type: "lowpass", at: 0.05, brown: true });
  },
  respawn() {
    [0, 1, 2].forEach((i) => tone(chordTone(i, 4), 0.2, { type: "triangle", gain: 0.05, at: i * 0.06, echo: 0.35 }));
  },
  check() {
    [0, 1, 2, 3].forEach((i) => tone(chordTone(i, 5), 0.24, { type: i % 2 ? "p25" : "triangle", gain: i % 2 ? 0.03 : 0.05, at: i * 0.07, filter: 3500, echo: 0.45 }));
    noise(0.25, { gain: 0.025, freq: 2500, sweep: 3000, type: "bandpass", attack: 0.05, echo: 0.3 });
  },
  win() {
    [0, 1, 2, 3, 2, 3, 5].forEach((i, k) => tone(chordTone(i, 5), 0.26, { type: "p25", gain: 0.045, at: k * 0.09, filter: 3400, echo: 0.4 }));
    [0, 1, 2].forEach((i) => tone(chordTone(i, 4), 1.2, { type: "triangle", gain: 0.055, at: 0.27, attack: 0.06, echo: 0.2 }));
    tone(chordTone(0, 3), 1.2, { type: "triangle", gain: 0.08, at: 0.27, attack: 0.02 });
  },
  portal() {
    tone(chordTone(Math.floor(Math.random() * 4), 5), 0.14, { type: "sine", gain: 0.022, echo: 0.45 });
  },
  collect(n: number) {
    const i = Math.min(2, Math.max(0, n));
    tone(chordTone(i, 5), 0.07, { type: "p25", gain: 0.04, filter: 4000 });
    tone(chordTone(i + 1, 5), 0.24, { type: "triangle", gain: 0.06, at: 0.06, echo: 0.5 });
    tone(chordTone(i + 3, 5), 0.2, { type: "sine", gain: 0.03, at: 0.13, echo: 0.5, vibrato: 0.01 });
  },
  crystal() {
    tone(chordTone(1, 6), 0.34, { type: "triangle", gain: 0.03, echo: 0.55 });
    tone(chordTone(2, 6), 0.26, { type: "sine", gain: 0.018, at: 0.04, echo: 0.55 });
  },
  low() {
    tone(110, 0.18, { type: "p50", gain: 0.035, filter: 600 });
    tone(98, 0.22, { type: "sine", gain: 0.08, at: 0.16 });
  },
  ui() {
    tone(660, 0.04, { type: "p50", gain: 0.025, filter: 3000 });
  },
  confirm() {
    tone(523, 0.06, { type: "p50", gain: 0.03, filter: 3000 });
    tone(784, 0.1, { type: "p50", gain: 0.03, at: 0.05, filter: 3000, echo: 0.2 });
  },
  bloom() {
    const i = Math.floor(Math.random() * 5);
    tone(chordTone(i, 5), 0.6, { type: "triangle", gain: 0.032, attack: 0.02, echo: 0.55 });
    tone(chordTone(i, 6), 0.3, { type: "sine", gain: 0.01, at: 0.05, echo: 0.6 });
  },
  spring() {
    tone(150, 0.26, { type: "p50", gain: 0.05, slide: 760, filter: 2600 });
    tone(vary(300), 0.22, { type: "triangle", gain: 0.06, slide: 900, vibrato: 0.04 });
    noise(0.04, { gain: 0.06, freq: 1500, type: "bandpass", q: 3 });
  },
  /** Lona tirante: un golpe blando y el latigazo que lo devuelve. */
  awning() {
    noise(0.09, { gain: 0.12, freq: 420, type: "lowpass" });
    tone(120, 0.2, { type: "triangle", gain: 0.08, slide: 330 });
    noise(0.12, { gain: 0.04, freq: 1500, sweep: 900, type: "bandpass", q: 1.5, at: 0.06 });
  },
  orb() {
    tone(chordTone(0, 5), 0.08, { type: "triangle", gain: 0.06 });
    tone(chordTone(2, 5), 0.16, { type: "triangle", gain: 0.05, at: 0.05, echo: 0.4 });
    tone(chordTone(3, 5), 0.28, { type: "sine", gain: 0.03, at: 0.1, echo: 0.5 });
    noise(0.08, { gain: 0.04, freq: 4000 });
  },
  crumble(fall: boolean) {
    if (fall) {
      noise(0.3, { gain: 0.18, freq: 500, sweep: -350, type: "lowpass", brown: true, echo: 0.2 });
      noise(0.16, { gain: 0.07, freq: 900, sweep: -500, type: "lowpass", crunch: true });
      tone(65, 0.25, { type: "sine", gain: 0.1, slide: -20 });
      for (let i = 0; i < 3; i++) noise(0.03, { gain: 0.05, freq: vary(1400, 300), type: "bandpass", q: 4, at: 0.08 + i * 0.07 });
    } else {
      for (let i = 0; i < 3; i++) noise(0.025, { gain: 0.04, freq: vary(900, 300), type: "bandpass", q: 3, at: i * 0.05 });
    }
  },
  crumbleBack() {
    noise(0.12, { gain: 0.04, freq: 700, type: "bandpass", q: 2 });
    tone(220, 0.08, { type: "triangle", gain: 0.03, slide: 60 });
  },
  curtain() {
    noise(0.4, { gain: 0.08, freq: 2500, sweep: -1800, type: "bandpass", q: 0.8, echo: 0.3 });
    tone(196, 0.3, { type: "sine", gain: 0.04, slide: 200 });
  },
  /** La cápsula se enciende: un acorde que sube desde el fondo del tubo. */
  tube() {
    [0, 1, 2, 3].forEach((i) => tone(chordTone(i, 3 + (i >> 1)), 0.9, { type: "sine", gain: 0.04, at: i * 0.13, attack: 0.08, echo: 0.55 }));
    noise(0.9, { gain: 0.02, freq: 300, sweep: 1500, type: "bandpass", q: 2, attack: 0.3 });
  },
  crack() {
    for (let i = 0; i < 5; i++) noise(0.02, { gain: 0.07, freq: vary(5200, 400), type: "highpass", at: i * 0.07 + Math.random() * 0.03 });
  },
  glass() {
    noise(0.35, { gain: 0.12, freq: 4200, sweep: -1800, type: "highpass", echo: 0.3 });
    for (let i = 0; i < 7; i++) tone(vary(2600, 900), 0.16, { type: "triangle", gain: 0.025, at: 0.03 + i * 0.035, echo: 0.4 });
    noise(1.1, { gain: 0.07, freq: 700, sweep: -350, type: "bandpass", q: 0.8, at: 0.08, attack: 0.05 });
  },
  switch() {
    tone(vary(330), 0.07, { type: "p50", gain: 0.04, filter: 2000 });
    [0, 2, 4].forEach((i, k) => tone(chordTone(i, 4), 0.3, { type: "triangle", gain: 0.06, at: 0.06 + k * 0.07, echo: 0.35 }));
  },
  gate() {
    noise(0.6, { gain: 0.09, freq: 220, sweep: 260, type: "lowpass", brown: true, attack: 0.05 });
    tone(98, 0.5, { type: "p25", gain: 0.035, slide: 60, filter: 700, echo: 0.3 });
    noise(0.06, { gain: 0.12, freq: 500, type: "bandpass", at: 0.45 });
  },
  wake() {
    tone(110, 0.35, { type: "p50", gain: 0.05, slide: 130, filter: 1100 });
    tone(880, 0.08, { type: "p25", gain: 0.03, at: 0.22 });
    tone(880, 0.08, { type: "p25", gain: 0.03, at: 0.34 });
  },
  /** La voz de b10s: bips cortos que suben, bajan o cantan según cómo se siente. */
  chirp(mood: "curious" | "happy" | "sleepy" | "startled" | "sad" | "hum" = "curious") {
    const bip = (freq: number, at: number, slide: number, len = 0.07) => tone(vary(freq, freq * 0.03), len, { type: "p25", gain: 0.02, slide, at, filter: 3200, echo: 0.3 });
    if (mood === "curious") [bip(620, 0, 40), bip(780, 0.09, 220, 0.1)];
    else if (mood === "happy") [0, 2, 3].forEach((n, i) => bip(chordTone(n, 5), i * 0.07, 30));
    else if (mood === "startled") [bip(980, 0, 300, 0.05), bip(1180, 0.06, -200, 0.08)];
    else if (mood === "sad") [bip(440, 0, -40, 0.14), bip(350, 0.17, -70, 0.2)];
    else if (mood === "sleepy") tone(vary(300, 20), 0.5, { type: "triangle", gain: 0.018, slide: -90, attack: 0.12, echo: 0.2 });
    else [0, 1, 2, 1, 3, 2].forEach((n, i) => bip(chordTone(n, 5), i * 0.42, 0, 0.16));
  },
  /** Una sílaba de quien habla: D33 es agudo y rápido, los demás más graves, la ciudad siempre igual. */
  babble(voice: "d33" | "folk" | "city" | "note") {
    if (voice === "note") noise(0.015, { gain: 0.012, freq: vary(2600, 400), type: "bandpass", q: 2 });
    else if (voice === "city") tone(440, 0.05, { type: "sine", gain: 0.022, echo: 0.3 });
    else if (voice === "d33") tone(vary(860, 170), 0.045, { type: "p25", gain: 0.014, slide: vary(0, 120), filter: 3400, echo: 0.2 });
    else tone(vary(300, 70), 0.055, { type: "p50", gain: 0.018, slide: vary(0, 50), filter: 1500, echo: 0.15 });
  },
  /** Pasto y hojas al pasar. */
  rustle(power = 1) {
    noise(0.09, { gain: 0.012 + power * 0.02, freq: vary(3600, 700), sweep: -900, type: "bandpass", q: 0.8, attack: 0.02 });
  },
  /** Una viga o una rama que cede. */
  creak(metal = true, power = 1) {
    if (metal) {
      tone(vary(196, 30), 0.2, { type: "triangle", gain: 0.02 + power * 0.03, slide: -40, echo: 0.3 });
      noise(0.05, { gain: 0.03 * power, freq: 1500, type: "bandpass", q: 4 });
    } else {
      tone(vary(150, 25), 0.16, { type: "p25", gain: 0.012 + power * 0.014, slide: -45, filter: 700 });
      noise(0.12, { gain: 0.02 + power * 0.02, freq: 2800, type: "bandpass", q: 0.8, at: 0.03 });
    }
  },
  /** Campanas y señuelos del bosque: una nota del acorde que suena. */
  chime(power = 1) {
    tone(chordTone(Math.floor(Math.random() * 4), 6), 0.7, { type: "sine", gain: 0.012 + power * 0.016, attack: 0.005, echo: 0.6 });
  },
  flutter() {
    for (let i = 0; i < 5; i++) noise(0.025, { gain: 0.03 - i * 0.005, freq: vary(1700, 300), type: "bandpass", q: 1.4, at: i * 0.05 });
  },
  clink(power = 1) {
    tone(vary(1500, 250), 0.09, { type: "triangle", gain: 0.012 + power * 0.016, echo: 0.35 });
    tone(vary(2300, 300), 0.06, { type: "triangle", gain: 0.01, at: 0.04, echo: 0.35 });
  },
  /** Cortocircuito: un zumbido roto con chasquidos. */
  zap(power = 1) {
    for (let i = 0; i < 2 + Math.round(power * 3); i++) noise(0.02, { gain: 0.03 + power * 0.04, freq: vary(5200, 1200), type: "highpass", at: i * 0.045 + Math.random() * 0.02 });
    tone(vary(118, 10), 0.08 + power * 0.14, { type: "p25", gain: 0.012 + power * 0.022, filter: 2400, vibrato: 0.08 });
  },
  /** Chapa golpeada. */
  clang(power = 1) {
    tone(vary(410, 50), 0.12 + power * 0.2, { type: "triangle", gain: 0.014 + power * 0.03, slide: -20, echo: 0.35 });
    tone(vary(1130, 90), 0.08 + power * 0.1, { type: "triangle", gain: 0.008 + power * 0.014, echo: 0.4 });
    noise(0.04, { gain: 0.02 + power * 0.06, freq: 900, type: "bandpass", q: 2 });
  },
  /** Una parte que se arranca. */
  snap() {
    noise(0.05, { gain: 0.12, freq: 1700, type: "bandpass", q: 1.4 });
    tone(vary(260, 30), 0.1, { type: "p25", gain: 0.03, slide: -120, filter: 1800, echo: 0.2 });
  },
  /** La válvula que vuelve: tictac corto. */
  tick() {
    tone(vary(1250, 40), 0.03, { type: "p50", gain: 0.018, filter: 2600 });
    noise(0.015, { gain: 0.02, freq: 2400, type: "bandpass", q: 3 });
  },
  /** Entrar al agua. */
  splash(power = 1) {
    noise(0.12 + power * 0.14, { gain: 0.03 + power * 0.06, freq: 700, sweep: 1500, type: "bandpass", q: 0.8, echo: 0.3 });
    tone(vary(250, 40), 0.12 + power * 0.08, { type: "sine", gain: 0.03 + power * 0.05, slide: -130, echo: 0.25 });
  },
  /** Caminar con el agua a las rodillas. */
  wade() {
    noise(0.09, { gain: 0.03, freq: vary(850, 250), sweep: 500, type: "bandpass", q: 1.2, attack: 0.02 });
  },
  /** Una pileta que se llena o se vacía. */
  drain() {
    noise(1.8, { gain: 0.1, freq: 240, sweep: 240, type: "lowpass", brown: true, attack: 0.25 });
    noise(1.4, { gain: 0.022, freq: 900, sweep: -500, type: "bandpass", q: 0.8, attack: 0.3, echo: 0.3 });
    for (let i = 0; i < 5; i++) tone(vary(260, 120), 0.08, { type: "sine", gain: 0.022, slide: 160, at: 0.3 + i * 0.21 + Math.random() * 0.08, echo: 0.4 });
  },
  /** Resbalar por una pared lisa. */
  slip() {
    noise(0.07, { gain: 0.018, freq: vary(5200, 400), sweep: -1500, type: "bandpass", q: 3 });
  },
  /** La cápsula vieja destraba las compuertas y suelta el aire. */
  hatch() {
    noise(0.05, { gain: 0.14, freq: 420, type: "bandpass", q: 2 });
    tone(82, 0.2, { type: "p25", gain: 0.05, slide: -20, filter: 500, echo: 0.3 });
    noise(0.7, { gain: 0.07, freq: 3400, sweep: -2200, type: "bandpass", q: 0.7, at: 0.05, attack: 0.03, echo: 0.3 });
  },
  /** La energía de b10s que se derrama: un acorde que cae en gotas. */
  spill() {
    [4, 3, 5, 2, 3, 1, 2, 0].forEach((n, i) => tone(chordTone(n, 5), 0.5, { type: i % 2 ? "sine" : "triangle", gain: 0.04 - i * 0.003, at: 0.05 + i * 0.075, echo: 0.6 }));
    tone(chordTone(0, 3), 1.4, { type: "triangle", gain: 0.08, attack: 0.02, echo: 0.3 });
    noise(0.9, { gain: 0.04, freq: 500, sweep: 2400, type: "bandpass", q: 0.8, attack: 0.08, echo: 0.4 });
  },
  /** Patitas en el piso. */
  skitter() {
    for (let i = 0; i < 9; i++) noise(0.012, { gain: 0.018 + Math.random() * 0.012, freq: vary(4200, 900), type: "bandpass", q: 3, at: i * 0.055 + Math.random() * 0.03 });
  },
  blast(near: boolean) {
    noise(0.8, { gain: near ? 0.2 : 0.1, freq: 240, sweep: -190, type: "lowpass", brown: true, echo: 0.25 });
    noise(0.12, { gain: near ? 0.09 : 0.04, freq: 1400, type: "bandpass", q: 0.7 });
  },
  /** Un pie de toneladas. */
  stomp(power: number) {
    tone(62, 0.24, { type: "sine", gain: 0.2 * power, slide: -34 });
    noise(0.22, { gain: 0.12 * power, freq: 190, sweep: -120, type: "lowpass", brown: true });
    tone(vary(118, 40), 0.1, { type: "p25", gain: 0.018 * power, slide: -50, filter: 500 });
  },
  /** El gigante, al levantarse. */
  roar() {
    tone(92, 1.3, { type: "sawtooth", gain: 0.11, slide: -44, filter: 620, attack: 0.12, echo: 0.35 });
    tone(97, 1.2, { type: "p25", gain: 0.06, slide: -50, filter: 900, attack: 0.1 });
    noise(1.2, { gain: 0.1, freq: 420, sweep: -260, type: "bandpass", q: 0.8, echo: 0.3 });
  },
  // ---------- memorias ----------
  /** Dos golpes en una puerta de madera. */
  knock() {
    for (const at of [0, 0.16]) {
      noise(0.04, { gain: 0.13, freq: 420, type: "bandpass", q: 2.4, at });
      tone(150, 0.07, { type: "triangle", gain: 0.09, slide: -50, at });
    }
  },
  /** Sirena lejana: sube, se queda y baja. */
  siren() {
    tone(330, 2.2, { type: "triangle", gain: 0.022, slide: 170, attack: 0.5, filter: 900, echo: 0.6 });
    tone(500, 2.4, { type: "triangle", gain: 0.02, slide: -190, attack: 0.3, filter: 900, echo: 0.6, at: 2 });
  },
  /** Una tecla del piano viejo. `semis` desde el la del medio; apagada si `soft`. */
  key(semis: number, soft: boolean = false) {
    const f = 440 * 2 ** (semis / 12);
    tone(f, soft ? 0.5 : 1.3, { type: "triangle", gain: soft ? 0.035 : 0.1, attack: 0.004, filter: soft ? 700 : 2600, echo: 0.35 });
    if (!soft) tone(f * 2, 0.5, { type: "sine", gain: 0.022, attack: 0.004, echo: 0.3 });
  },
  /** El timbre del colectivo. */
  bell() {
    for (const [f, at] of [[1320, 0], [1056, 0.16]]) tone(f, 0.9, { type: "triangle", gain: 0.05, attack: 0.003, at, echo: 0.4 });
  },
  /** Ya pasó: la misma sirena, en una sola nota larga. */
  allClear() {
    tone(440, 3, { type: "triangle", gain: 0.024, attack: 0.7, filter: 900, echo: 0.6 });
  },
  /** Aviones altos: un zumbido que llega, pasa por encima y se va. */
  planes() {
    for (const f of [58, 61, 87]) tone(f, 13, { type: "sawtooth", gain: 0.034, slide: -9, attack: 6, filter: 260 });
    noise(13, { gain: 0.08, freq: 160, sweep: -60, type: "lowpass", brown: true, attack: 6 });
  },
  /** El guarda marca el boleto. */
  punch() {
    noise(0.03, { gain: 0.12, freq: 2600, type: "bandpass", q: 1.6 });
    noise(0.05, { gain: 0.1, freq: 900, type: "bandpass", q: 2, at: 0.07 });
  },
  /** El tren que arranca y se va. */
  leave() {
    for (let i = 0; i < 12; i++) noise(0.07, { gain: 0.09 * (1 - i / 14), freq: 260, type: "lowpass", brown: true, at: i * (0.42 - i * 0.022) });
    noise(4, { gain: 0.06, freq: 300, sweep: 380, type: "bandpass", q: 0.6, attack: 1, echo: 0.3 });
  },
  chapter() {
    [196, 294, 392, 587].forEach((f, i) => tone(f, 1.1 - i * 0.15, { type: "triangle", gain: 0.05, at: i * 0.18, attack: 0.04, echo: 0.55 }));
  },
};

export type SfxName = keyof typeof sfx;
