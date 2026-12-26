import type { VoiceSpec } from "@/audio/chipSong";

/** Los instrumentos chiptune de los primeros temas. */

export const pad = (degree: number, pan: number, volume: number): VoiceSpec => ({ wave: "triangle", volume, env: "pad", octave: 3, pan, gate: 1, filter: 1600, pattern: `${degree}:16` });
export const pads = (volume: number) => ({ padA: pad(1, -0.4, volume), padB: pad(3, 0, volume), padC: pad(5, 0.4, volume) });
export const bass: VoiceSpec = { wave: "triangle", volume: 0.248, env: "hold", octave: 2, gate: 0.85 };
export const musicBox: VoiceSpec = { wave: "triangle", volume: 0.32, env: "bell", echo: 0.5, shape: { decay: 0.55, sustain: 0.16 }, vibrato: 7 };
export const glow: VoiceSpec = { wave: "p25", volume: 0.06, env: "soft", octave: 4, at: 1, pan: 0.3, echo: 0.3, filter: 2600 };
export const sparkle: VoiceSpec = { wave: "p12", volume: 0.035, env: "bell", octave: 6, at: 2, pan: -0.4, echo: 0.6 };
