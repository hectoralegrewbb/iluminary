import type { Song, VoiceSpec } from "@/audio/chipSong";

/** Instrumentos y arreglos que comparten las canciones nuevas (songs/ y tapes/). */

/** Ajusta el volumen de la melodia y el del tema entero, medidos para que suenen parejos con el resto. */
export const levelled = (song: Song, lead: number, gain: number): Song => ({ ...song, mix: { ...song.mix, lead }, gain: Math.round((song.gain ?? 1) * gain * 1000) / 1000 });

export const kick4 = "x...x...x...x...";
export const claps = "....x.......x...";
export const off8 = "..x...x...x...x.";

// ---------- instrumentos ----------
export const synthPad = (degree: number, pan: number, volume: number, more: Partial<VoiceSpec> = {}): VoiceSpec => ({ wave: "sawtooth", volume, env: "pad", octave: 3, pan, gate: 1, filter: 1100, wide: 13, duck: 0.75, pattern: `${degree}:16`, ...more });
export const synthPads = (volume: number, more: Partial<VoiceSpec> = {}) => ({ padA: synthPad(1, -0.35, volume, more), padB: synthPad(3, 0.05, volume, more), padC: synthPad(5, 0.35, volume, more) });
export const glassPad = (degree: number, pan: number, volume: number, steps: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", octave: 4, pan, gate: 1, wide: 9, vibrato: 9, hall: 0.8, pattern: `${degree}:${steps}` });
export const glassPads = (volume: number, steps: number) => ({ padA: glassPad(1, -0.5, volume, steps), padB: glassPad(3, 0.1, volume, steps), padC: glassPad(5, 0.5, volume, steps) });
/** Campana de cristal: la voz del bosque. */
export const crystal: VoiceSpec = { wave: "sine", volume: 0.27, env: "bell", shape: { decay: 0.7, sustain: 0.05, release: 0.5 }, fm: { ratio: 3.5, depth: 1.5, decay: 0.16 }, echo: 0.4, hall: 0.85 };
export const chipLead: VoiceSpec = { wave: "p25", volume: 0.15, env: "soft", vibrato: 8, echo: 0.35 };
export const acid: VoiceSpec = { wave: "sawtooth", volume: 0.2, env: "pluck", shape: { decay: 0.16, sustain: 0.35 }, octave: 2, unit: 1, sub: 0.7, gate: 0.8 };
export const heart: VoiceSpec = { wave: "triangle", volume: 0.26, env: "soft", octave: 2, pattern: "1:14 ." };

export const siren: VoiceSpec = { wave: "p50", volume: 0.05, env: "hold", octave: 5, filter: 1700, pan: 0.3, echo: 0.2, glide: 0.05 };
/** Las capsulas: la misma melodia, casi quieta, con el latido de los que duermen. */
export const asleep = (bpm: number, order: string[], sections: Song["sections"]): Song => ({
  bpm, gain: 0.55, order, echoFeedback: 0.5, hall: 1.7, drumVolume: 0.26, drumsAt: { k: 0, z: 2 },
  voices: {
    lead: { ...crystal, volume: 0.25, fm: { ratio: 2, depth: 1.1, decay: 0.2 } },
    hum: { wave: "p50", volume: 0.03, env: "pad", octave: 3, filter: 700, wide: 8, hall: 0.6, pattern: "5:8 3:8" },
    drip: { wave: "p12", volume: 0.03, env: "short", octave: 6, unit: 1, at: 1, pan: 0.5, echo: 0.7, pattern: ".:5 8 .:6 5 .:3" },
    bass: heart, ...glassPads(0.05, 16),
  },
  drums: { k: "x..-............", z: "........-......." },
  sections,
});

/** Destapar el cielo: la misma melodia del bosque, que ahora camina hacia algo. */
export const toSky = (from: Song, bpm: number, order: string[], bassLine: string, run: string): Song => {
  const steps = from.meter ?? 16;
  const wide = steps === 12;
  return {
    bpm, meter: steps, gain: 0.52, order, echoFeedback: 0.4, hall: 1.3, drumVolume: 0.32, drumsAt: { k: 0, t: 0, r: 0, h: 1, o: 2 },
    voices: {
      lead: { ...from.voices.lead, volume: (from.voices.lead.volume ?? 0.2) * 0.85 }, brave: { wave: "p25", volume: 0.055, env: "soft", octave: 4, vibrato: 8, echo: 0.3, pan: 0.2, pattern: wide ? "5:6 8:6" : "5:8 8:8" },
      run: { wave: "triangle", volume: 0.13, env: "pluck", octave: 4, unit: 1, pan: -0.3, echo: 0.25, hall: 0.25, pattern: run }, glass: { ...crystal, volume: 0.07, octave: 6, at: 1, pan: 0.45, pattern: wide ? ".:4 8 .:4 5" : ".:6 8 .:6 5" },
      bass: { wave: "triangle", volume: 0.27, env: "hold", octave: 2, sub: 0.3, duck: 0.3, pattern: bassLine }, strA: { wave: "sawtooth", volume: 0.03, env: "pad", octave: 3, wide: 12, filter: 1500, hall: 0.4, pan: -0.4, pattern: `1:${steps}` }, strB: { wave: "sawtooth", volume: 0.03, env: "pad", octave: 4, wide: 12, filter: 1700, hall: 0.4, pan: 0.4, pattern: `5:${steps}` }, strC: { wave: "sawtooth", volume: 0.028, env: "pad", octave: 4, wide: 12, filter: 1500, hall: 0.4, pattern: `3:${steps}` },
    },
    drums: wide ? { k: "x.....x.....", t: "....-...x.xx", r: "..x..x..x..x", h: "x.x.x.x.x.x.", o: "..........x." } : { k: "x.....x.x.......", t: "...-......x...xx", r: "..x...x...x...x.", h: "x.x.x.x.x.x.x.x.", o: "..............x." },
    sections: Object.fromEntries(Object.entries(from.sections).map(([id, s]) => [id, { ...s, ...(id === order[0] ? { open: "0.5>1" } : {}) }])),
  };
};
