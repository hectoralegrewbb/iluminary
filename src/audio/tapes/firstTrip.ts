import type { Song } from "@/audio/chipSong";
import { bass, glow, musicBox, pad, pads, sparkle } from "@/audio/classicVoices";

/** La primera musica de la nave y del bosque, la que sono hasta que Hector eligio las nuevas (dic 2026). */
export const FIRST: Record<"ciudad" | "capsulas" | "escape" | "bosque", Song> = {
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
};

const line = (id: "a" | "a2" | "b") => FIRST.escape.sections[id].lead as string;
/** La melodia del primer escape, que tambien usa Alarma. */
export const firstEscape = { a: line("a"), a2: line("a2"), b: line("b") };
