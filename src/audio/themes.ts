import type { Song, VoiceSpec } from "@/audio/chipSong";

// Temas de Iluminary. La seccion "a" de cada uno es la melodia que eligio Hector (dic 2026), nota por
// nota; "a2" es su repeticion una octava arriba. Lo nuevo es la seccion "b", el colchon y las capas:
//   capa 0  siempre                  capa 1  la segunda voz, cuando ya despertaste algo de vida
//   capa 2  brillos y ritmo pleno, cuando el nivel esta casi todo encendido
// El llamado que se repite en la historia: una nota larga que cae una tercera (re si, do la).


export type ThemeId = "titulo" | "despertar" | "avenida" | "subte" | "invernadero" | "ascenso" | "ciudad" | "capsulas" | "escape" | "bosque" | "final";

const pad = (degree: number, pan: number, volume: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", octave: 3, pan, gate: 1, filter: 1600, pattern: `${degree}:16` });
const pads = (volume: number) => ({ padA: pad(1, -0.4, volume), padB: pad(3, 0, volume), padC: pad(5, 0.4, volume) });
const bass: VoiceSpec = { wave: "triangle", volume: 0.248, env: "hold", octave: 2, gate: 0.85 };
const musicBox: VoiceSpec = { wave: "triangle", volume: 0.32, env: "bell", echo: 0.5, shape: { decay: 0.55, sustain: 0.16 }, vibrato: 7 };
const glow: VoiceSpec = { wave: "p25", volume: 0.06, env: "soft", octave: 4, at: 1, pan: 0.3, echo: 0.3, filter: 2600 };
const sparkle: VoiceSpec = { wave: "p12", volume: 0.035, env: "bell", octave: 6, at: 2, pan: -0.4, echo: 0.6 };

export const THEMES: Record<ThemeId, Song> = {
  titulo: {
    bpm: 64, gain: 0.62, mix: { lead: 1.10 }, order: ["a", "a2", "b", "a2"], echoFeedback: 0.42,
    voices: { lead: musicBox, harm: { ...glow, at: 0 }, arp: { wave: "triangle", volume: 0.15, env: "bell", octave: 3, echo: 0.25, pattern: "1 . 5 . 8 . 5 ." }, bass: { ...bass, env: "soft", pattern: "1:14 ." }, ...pads(0.07) },
    sections: {
      a: { chords: "Dm | Bdim | G | Am", lead: ".:16 | d5:8 b4:8 | .:16 | c5:8 a4:8" },
      a2: { from: "a", lead: ".:16 | d6:8 b5:8 | .:16 | c6:8 a5:8", harm: ".:8 a4:4 d5:4 | f5:16 | .:8 d5:4 b4:4 | e5:16" },
      b: {
        chords: "Dm | F | G | Am | Dm | F | G | Am",
        lead: "a4:6 d5 f5:8 | e5:4 c5:4 a4:8 | b4:6 d5 g5:8 | e5:12 .:4 | a5:6 g5 f5:4 d5:4 | c5:4 f5:4 a5:8 | g5:4 f5:4 d5:4 b4:4 | a4:12 .:4",
        harm: ". f4:14 | . a4:14 | . d4:14 | . c5:14 | . f4:14 | . a4:14 | . b4:14 | . e4:14",
      },
    },
  },

  // Despertar: notas sueltas de caja de musica, el robot todavia medio dormido.
  despertar: {
    bpm: 60, gain: 0.63, mix: { lead: 1.15 }, order: ["a", "a2", "b", "a", "c"], echoFeedback: 0.45, drumVolume: 0.158, drumsAt: 2,
    voices: { lead: musicBox, harm: { ...glow, pattern: "5:8 3:8" }, arp: { wave: "triangle", volume: 0.15, env: "bell", octave: 3, echo: 0.3, pattern: ". . 5 . . . 8 ." }, sparkle: { ...sparkle, pattern: ".:6 5 .:6 8" }, bass: { ...bass, env: "soft", pattern: "1:14 ." }, ...pads(0.075) },
    drums: { k: "x...............", h: "....-.......-..." },
    sections: {
      a: { chords: "Dm | Bb | Gm | C", lead: ".:4 a4:8 f4:4 | bb4:12 .:4 | .:4 d5:4 bb4:8 | c5:8 g4:8" },
      a2: { from: "a", lead: ".:4 a5:8 f5:4 | bb5:12 .:4 | .:4 d6:4 bb5:8 | c6:8 g5:8" },
      b: {
        chords: "Bb | F | Gm | Dm | Bb | F | Gm | A7",
        lead: "d5:6 f5 bb5:8 | a5:6 f5 c5:8 | bb4:4 d5:4 g5:8 | f5:12 .:4 | d5:6 f5 bb5:8 | c6:6 a5 f5:8 | g5:4 bb5:4 d6:8 | c#6:4 a5:4 e5:8",
      },
      c: { chords: "Dm | Bb | Gm | C", lead: ".:16 | .:8 f5:8 | .:16 | .:8 e5:8" },
    },
  },

  // Avenida: cables sueltos y carteles, camina con swing.
  avenida: {
    bpm: 118, gain: 0.71, mix: { lead: 1.55 }, order: ["a", "a2", "b", "a2", "c"], drumsAt: { k: 0, s: 0, h: 0, o: 1, r: 1 }, drumVolume: 0.302, swing: { unit: 2, amount: 0.12 },
    voices: {
      lead: { wave: "p25", volume: 0.17, env: "hold", vibrato: 8, echo: 0.3 }, harm: { ...glow, volume: 0.09, pattern: "3:8 5:8" },
      arp: { wave: "p50", volume: 0.055, env: "pluck", octave: 3, pan: -0.25, filter: 2800, pattern: ". 5 . 8 . 5 . 3" }, sparkle: { ...sparkle, pattern: ".:10 5 8 ." },
      bass: { ...bass, volume: 0.273, pattern: "1 . 3 . 5 . 3 ." },
    },
    drums: { k: "x.......x.......", s: "....x.......x...", h: "..x...x...x...x.", r: "...-......-...-." },
    sections: {
      a: { chords: "Am | D | Am | Em", drums: { h: "..-...-...-...-." }, lead: "a3 c4:4 a3:4 e3:6 | f#3:4 a3:4 d4:4 c4:4 | a3 c4:4 e4:4 c4 a3:4 | b3:6 g3:10" },
      a2: { chords: "Am | D | Am | Em", lead: "a4 c5:4 a4:4 e4:6 | f#4:4 a4:4 d5:4 c5:4 | a4 c5:4 e5:4 c5 a4:4 | b4:6 g4:10" },
      b: {
        chords: "D | D | Am | Am | D | E7 | Am | E7",
        lead: "f#4 a4 d5:4 c5:4 a4:4 | f#5:4 e5:4 d5:4 c5 a4 | c5 e5 a5:4 g5:4 e5:4 | d5:4 c5:4 a4:4 .:4 | f#4 a4 d5:4 f#5:4 d5:4 | e5:4 d5 b4 g#4:4 b4:4 | c5:4 a4 c5 e5:4 c5:4 | b4:4 g#4:4 e4:4 .:4",
      },
      c: { chords: "Am | D | Am | Em", lead: null, harm: ". c5 e5:4 . a5 g5:4 | . a4 d5:4 . f#5 e5:4 | . c5 e5:4 . a5 g5:4 | . b4 e5:4 .:8" },
    },
  },

  // Subte: un pulso grave que no para, como un tren que nunca llega.
  subte: {
    bpm: 72, gain: 0.78, mix: { lead: 0.87 }, order: ["a", "a2", "b", "a2"], echoFeedback: 0.5, drumsAt: { k: 0, h: 0, r: 1 }, drumVolume: 0.288,
    voices: {
      lead: { ...musicBox, volume: 0.32, echo: 0.6 }, harm: { ...glow, pattern: ".:8 1:8" }, sparkle: { ...sparkle, octave: 5, pattern: ".:12 5:4" },
      pulse: { wave: "p25", volume: 0.09, env: "pluck", filter: 700 }, bass: { ...bass, env: "pluck", volume: 0.285, shape: { sustain: 0.3 } }, ...pads(0.055),
    },
    drums: { k: "x.......x.......", h: "..-...-...-...-.", r: "x.x.....x.x....." },
    sections: {
      a: { chords: "Em | Em | F | Em", lead: ".:8 e4:8 | .:8 g4:4 e4:4 | .:8 c4:8 | b3:12 .:4", bass: "e2 e2 e2 e2 e2 e2 f2 e2 | e2 e2 e2 e2 e2 e2 f2 e2 | f2 f2 f2 f2 f2 f2 g2 f2 | e2 e2 e2 e2 e2 e2 f2 e2", pulse: "e3 e3 e3 e3 e3 e3 f3 e3 | e3 e3 e3 e3 e3 e3 f3 e3 | f3 f3 f3 f3 f3 f3 g3 f3 | e3 e3 e3 e3 e3 e3 f3 e3" },
      a2: { from: "a", lead: ".:8 e5:8 | .:8 g5:4 e5:4 | .:8 c5:8 | b4:12 .:4" },
      b: {
        from: "a", chords: "Em | F | Em | Dm | Em | F | Em | Em",
        lead: ".:8 b4:4 c5:4 | a4:12 .:4 | .:8 g4:4 a4:4 | f4:12 .:4 | .:8 b4:4 e5:4 | f5:8 e5:4 c5:4 | b4:12 .:4 | .:16",
        bass: "e2 e2 e2 e2 e2 e2 f2 e2 | f2 f2 f2 f2 f2 f2 g2 f2 | e2 e2 e2 e2 e2 e2 f2 e2 | d2 d2 d2 d2 d2 d2 e2 d2 | e2 e2 e2 e2 e2 e2 f2 e2 | f2 f2 f2 f2 f2 f2 g2 f2 | e2 e2 e2 e2 e2 e2 f2 e2 | e2 e2 e2 e2 e2 e2 f2 e2",
        pulse: "e3 e3 e3 e3 e3 e3 f3 e3 | f3 f3 f3 f3 f3 f3 g3 f3 | e3 e3 e3 e3 e3 e3 f3 e3 | d3 d3 d3 d3 d3 d3 e3 d3 | e3 e3 e3 e3 e3 e3 f3 e3 | f3 f3 f3 f3 f3 f3 g3 f3 | e3 e3 e3 e3 e3 e3 f3 e3 | e3 e3 e3 e3 e3 e3 f3 e3",
      },
    },
  },

  // Invernadero: vidrio, hojas y la primera melodia que se canta entera.
  invernadero: {
    bpm: 94, gain: 0.85, mix: { lead: 0.49 }, order: ["a", "a2", "b", "a", "a2"], echoFeedback: 0.4, drumsAt: 2, drumVolume: 0.187,
    voices: {
      lead: { wave: "triangle", volume: 0.33, env: "soft", vibrato: 9, echo: 0.4 }, harm: { ...glow, pattern: "3:6 5 8:4 5:4" },
      arp: { wave: "p25", volume: 0.05, env: "pluck", octave: 3, pan: -0.25, echo: 0.2, filter: 3200, pattern: "1 3 5 8 5 3 5 8" }, sparkle: { ...sparkle, pattern: ".:4 8 .:6 5 ." },
      bass: { ...bass, pattern: "1 . 5 . 1 . 5 ." }, ...pads(0.04),
    },
    drums: { k: "x.......x.......", r: "....-.....-.-...", h: "..-...-...-...-." },
    sections: {
      a: { chords: "F | Dm | Bb | C", lead: "c5:4 c5 d5 c5:4 a4:4 | d5:4 f5:4 a5:8 | bb4:4 d5:4 f5 g5 f5:4 | e5:8 c5:8" },
      a2: { from: "a", lead: "c6:4 c6 d6 c6:4 a5:4 | d6:4 f6:4 a6:8 | bb5:4 d6:4 f6 g6 f6:4 | e6:8 c6:8" },
      b: {
        chords: "Gm | C | Am | Dm | Gm | C | F | F",
        lead: "bb5:4 a5 g5 d5:4 g5:4 | a5:4 g5 e5 c5:8 | c5:4 e5 g5 a5:4 e5:4 | f5:12 .:4 | bb5:4 d6 bb5 a5:4 g5:4 | g5:4 c6:4 e6:4 d6 c6 | c6:6 a5 f5:8 | .:16",
      },
    },
  },

  // Ascenso: ya se ve algo de claridad arriba, todo empuja.
  ascenso: {
    bpm: 128, gain: 0.49, mix: { lead: 1.88 }, order: ["a", "a2", "b", "a2", "c"], drumsAt: { k: 0, s: 0, h: 0, o: 1, t: 1 }, drumVolume: 0.331,
    voices: {
      lead: { wave: "p25", volume: 0.19, env: "hold", vibrato: 9, echo: 0.3 }, harm: { ...glow, volume: 0.09, pattern: "3:6 5:6 8:4" },
      arp: { wave: "triangle", volume: 0.15, env: "pluck", octave: 3, pan: -0.25, pattern: "1 5 8 5 1 5 8 5" }, sparkle: { ...sparkle, unit: 1, pattern: "1 . 5 . 8 . 5 . 1 . 5 . 8 . 5 ." },
      bass: { ...bass, volume: 0.285, pattern: "1 1 1 1 1 1 8 8" }, ...pads(0.035),
    },
    drums: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", o: "..............x." },
    sections: {
      a: { chords: "Am | F | G | Em", drums: { k: "x.......x.......", h: "..-...-...-...-." }, lead: "a3:6 c4:6 e4:4 | f4:6 c4:6 a3:4 | g4:6 e4:6 b3:4 | e4:4 g4:4 b4:4 c5:4" },
      a2: { chords: "Am | F | G | Em", lead: "a4:6 c5:6 e5:4 | f5:6 c5:6 a4:4 | g5:6 e5:6 b4:4 | e5:4 g5:4 b5:4 c6:4" },
      b: {
        chords: "F | G | Am | C | F | G | E7 | E7",
        lead: "c5:4 f5:4 a5:6 g5 | b5:6 g5 d5:8 | c5:4 e5:4 a5:6 b5 | c6:6 g5 e5:8 | a5:4 c6:4 f6:6 e6 | d6:6 b5 g5:4 b5:4 | b5:6 g#5 e5:4 g#5:4 | b5:8~ e6:8~",
      },
      c: { chords: "Am | F | G | Em", lead: ".:16 | .:8 c5:4 f5:4 | d5:12 .:4 | .:8 g5:4 b5:4", drums: { k: "x.......x.......", t: "............x.x.", h: "..-...-...-...-." } },
    },
  },

  // Ciudad aerea: linda y fria. Un arpegio que no respira y una melodia larga que baja una tercera, como el llamado.
  ciudad: {
    bpm: 108, gain: 0.68, mix: { lead: 1.25 }, order: ["a", "a2", "b", "a2", "c"], echoFeedback: 0.42, drumsAt: { k: 0, s: 1, h: 0, o: 2 }, drumVolume: 0.26,
    voices: {
      lead: { wave: "p25", volume: 0.16, env: "soft", vibrato: 8, echo: 0.4 }, harm: { ...glow, volume: 0.08, pattern: "5:8 3:8" },
      arp: { wave: "p12", volume: 0.05, env: "pluck", octave: 4, unit: 1, pan: -0.25, echo: 0.25, filter: 3000, pattern: "1 3 5 8 5 3 5 8 1 3 5 8 5 8 5 3" }, sparkle: { ...sparkle, pattern: ".:6 8 .:4 5 ." },
      bass: { ...bass, volume: 0.27, pattern: "1 1 . 1 . 1 8 ." }, ...pads(0.05),
    },
    drums: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", o: "..............x." },
    sections: {
      a: { chords: "Fm | Db | Ab | Eb", drums: { k: "x.......x.......", h: "..-...-...-...-." }, lead: "c5:12 ab4:4 | f5:8 eb5:4 db5:4 | c5:12 ab4:4 | bb4:14 ." },
      a2: { chords: "Fm | Db | Ab | Eb", lead: "c6:12 ab5:4 | f6:8 eb6:4 db6:4 | c6:12 ab5:4 | bb5:14 ." },
      b: {
        chords: "Db | Eb | Fm | Fm | Db | Eb | Ab | C7",
        lead: "f5:6 ab5 db6:8 | eb6:6 c6 bb5:8 | c6:4 ab5:4 f5:8 | g5:4 ab5:4 c6:8 | db6:6 c6 ab5:8 | bb5:4 g5:4 eb5:8 | c6:6 bb5 ab5:8 | g5:8 e5:8",
      },
      c: { chords: "Fm | Db | Ab | Eb", lead: ".:16 | .:8 f5:8 | .:16 | .:8 g5:8", drums: { k: "x.......x.......", h: "..-...-...-...-." } },
    },
  },

  // Las capsulas: la melodia de la ciudad en caja de musica, despacio. Una cancion de cuna que alguien recuerda.
  capsulas: {
    bpm: 66, gain: 0.6, mix: { lead: 1.1 }, order: ["a", "a2", "b", "a"], echoFeedback: 0.5, drumsAt: 2, drumVolume: 0.16,
    voices: {
      lead: { ...musicBox, echo: 0.6 }, harm: { ...glow, pattern: "5:8 3:8" }, sparkle: { ...sparkle, pattern: ".:10 8 .:4" },
      arp: { wave: "triangle", volume: 0.13, env: "bell", octave: 3, echo: 0.35, pattern: "1 . 5 . . 8 . ." }, bass: { ...bass, env: "soft", pattern: "1:14 ." }, ...pads(0.07),
    },
    drums: { k: "x.........x.....", h: "....-.......-..." },
    sections: {
      a: { chords: "Fm | Db | Bbm | C7", lead: "c5:12 ab4:4 | f5:8 eb5:4 db5:4 | db5:12 bb4:4 | c5:8 e4:8" },
      a2: { from: "a", lead: "c6:12 ab5:4 | f6:8 eb6:4 db6:4 | db6:12 bb5:4 | c6:8 e5:8" },
      b: { chords: "Db | Ab | Bbm | Fm | Db | Ab | C7 | Fm", lead: ".:4 f5:4 ab5:8 | eb5:12 .:4 | .:4 db5:4 f5:8 | c5:12 .:4 | .:4 ab5:4 db6:8 | c6:8 ab5:8 | bb5:4 g5:4 e5:8 | f5:12 .:4" },
    },
  },

  // Escape: la misma melodia, corriendo.
  escape: {
    bpm: 168, gain: 0.62, mix: { lead: 1.5 }, order: ["a", "b", "a2", "b"], drumsAt: 0, drumVolume: 0.34,
    voices: {
      lead: { wave: "p25", volume: 0.18, env: "hold", vibrato: 8, echo: 0.2 }, harm: { ...glow, at: 0, volume: 0.085, env: "hold", pattern: "5:4 5:4 3:4 3:4" },
      arp: { wave: "p12", volume: 0.055, env: "pluck", octave: 4, unit: 1, pan: -0.3, filter: 3200, pattern: "1 5 8 5 1 5 8 5 1 5 8 5 3 5 8 5" }, bass: { ...bass, volume: 0.29, env: "pluck", pattern: "1 1 1 1 1 1 1 1" },
    },
    drums: { k: "x...x...x...x...", s: "....x.......x..x", h: "x.x.x.x.x.x.x.x.", o: "..............x." },
    sections: {
      a: { chords: "Fm | Fm | Db | Eb", lead: "c5:6 c5 ab4:4 c5:4 | f5:8 eb5:4 c5:4 | db5:6 db5 f5:4 ab5:4 | g5:8 eb5:8" },
      a2: { chords: "Fm | Fm | Db | Eb", lead: "c6:6 c6 ab5:4 c6:4 | f6:8 eb6:4 c6:4 | db6:6 db6 f6:4 ab6:4 | g6:8 eb6:8" },
      b: { chords: "Bbm | Fm | Db | C7 | Bbm | Fm | C7 | C7", lead: "db6:4 bb5:4 f5:4 bb5:4 | c6:8 ab5:8 | f5:4 ab5:4 db6:4 f6:4 | e6:8 c6:8 | db6:4 f6:4 db6:4 bb5:4 | ab5:4 c6:4 f6:8 | e6:4 g6:4 e6:4 c6:4 | e5 g5 bb5 c6 e6:8~" },
    },
  },

  // Bosque: seis por ocho, madera y agua. Lo mas parecido a estar a salvo.
  bosque: {
    bpm: 84, meter: 12, gain: 0.58, mix: { lead: 1.05 }, order: ["a", "a2", "b", "a", "c"], echoFeedback: 0.46, drumsAt: { k: 1, r: 1, h: 2 }, drumVolume: 0.19,
    voices: {
      lead: { ...musicBox, wave: "triangle", volume: 0.3, echo: 0.55 }, harm: { ...glow, pattern: "5:6 3:6" }, sparkle: { ...sparkle, pattern: ".:6 8 . 5" },
      arp: { wave: "triangle", volume: 0.15, env: "bell", octave: 3, pan: -0.25, echo: 0.3, pattern: "1 5 8 10 8 5" }, bass: { ...bass, env: "soft", pattern: "1:10 ." },
      padA: { ...pad(1, -0.4, 0.06), pattern: "1:12" }, padB: { ...pad(3, 0, 0.06), pattern: "3:12" }, padC: { ...pad(5, 0.4, 0.06), pattern: "5:12" },
    },
    drums: { k: "x.....x.....", r: "....-.....-.", h: "..-..-..-..-" },
    sections: {
      a: { chords: "Am | G | Dm | Am", lead: "e5:6 a5:4 g5 | d5:8 b4:4 | f5:6 e5:4 d5 | c5:8 a4:4" },
      a2: { from: "a", lead: "e6:6 a6:4 g6 | d6:8 b5:4 | f6:6 e6:4 d6 | c6:8 a5:4" },
      b: { chords: "F | C | G | Am | F | C | E7 | Am", lead: "a5:4 g5 f5:6 | e5:4 g5 c6:6 | b5:4 a5 g5:6 | a5:10 . | c6:4 a5 f5:6 | g5:4 e5 c5:6 | b4:4 d5 g#5:6 | a5:10 ." },
      c: { chords: "Am | G | Dm | Am", lead: ".:12 | .:6 d5:6 | .:12 | .:6 e5:6" },
    },
  },

  // Final: el sol. El llamado que caia ahora sube.
  final: {
    bpm: 96, gain: 0.64, mix: { lead: 1.24 }, order: ["a", "a2", "b", "a2", "b2"], echoFeedback: 0.36, drumVolume: 0.288,
    voices: {
      lead: { wave: "p25", volume: 0.18, env: "soft", vibrato: 10, echo: 0.3 }, harm: { ...glow, at: 0, volume: 0.085, pattern: "3:8 5:8" },
      arp: { wave: "triangle", volume: 0.15, env: "pluck", octave: 3, pan: -0.25, echo: 0.2, pattern: "1 3 5 8 5 3 5 8" }, sparkle: { ...sparkle, at: 0, pattern: ".:4 5 .:4 8 .:4" },
      bass: { ...bass, pattern: "1 . 5 . 1 5 8 5" }, ...pads(0.045),
    },
    drums: { k: "x.......x.......", s: "....x.......x...", h: "..x...x...x...x." },
    sections: {
      a: { chords: "G | C | D | G", drums: null, lead: "g4:4 b4:4 d5:4 b4:4 | c5:4 e5:4 g5:4 e5:4 | d5:4 f#5:4 a5 g5 f#5:4 | g5:14 ." },
      a2: { chords: "G | C | D | G", lead: "g5:4 b5:4 d6:4 b5:4 | c6:4 e6:4 g6:4 e6:4 | d6:4 f#6:4 a6 g6 f#6:4 | g6:14 ." },
      b: { chords: "Em | C | G | D | Em | C | D | G", lead: "g5:4 b5:4 e6:6 d6 | c6:4 e6 c6 g5:8 | b5:4 d6 b5 g5:4 d5:4 | a5:12 .:4 | g5:4 b5:4 e6:6 d6 | c6:4 e6:4 g6:6 e6 | d6:4 c6 a5 f#5:4 a5:4 | g5:12 .:4" },
      b2: { chords: "C | D | G | Em | C | D | G | G", lead: "e5:4 g5:4 c6:8 | d6:4 a5:4 f#5:8 | b4:8 d5:8 | g5:12 .:4 | e5:4 g5:4 c6:4 e6:4 | f#6:6 e6 d6:8 | b5:8 d6:8 | g6:14 ." },
    },
  },
};

/** Musica de cada capitulo; la ultima es la del escape. */
export const CHAPTER_THEMES: ThemeId[] = ["despertar", "avenida", "subte", "invernadero", "ascenso", "ciudad", "capsulas", "bosque", "bosque", "escape"];
