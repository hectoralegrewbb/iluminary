// Partituras chiptune en texto. Convierte una cancion escrita a mano en eventos listos para tocar.
// Sin Web Audio: se puede probar con node.
//
// Una cancion:
//   { bpm, meter, swing, voices, drums, sections, order, loopFrom }
//   meter: semicorcheas por compas (16 = 4/4, 12 = 6/8 o 3/4).
//   order: secciones en orden; al terminar vuelve a loopFrom (0 si no se dice). once: true no repite.
//
// Una seccion: chords (un acorde o mas por compas, compases separados por |) y una linea por voz.
//   Si la linea tiene menos compases que la seccion, se repite (sirve para patrones de bajo y arpegio).
//
// Notas de una linea, separadas por espacios:
//   e5:4    nota y duracion en semicorcheas (sin duracion usa el unit de la voz)
//   1 3 5 8 grado del acorde que suena (8 = octava, 10 = tercera de arriba, -5 = quinta de abajo)
//   .:4     silencio          _:4  estira la nota anterior
//   >e5     llega deslizando  e5!  acento   e5?  suave
//   e5~     tremolo de mandolina (repite la nota)      *:2  rasguido: las notas del acorde muy rapido
//
// Una seccion tambien puede llevar open: "0.2>1", que abre o cierra el filtro de toda la cancion mientras dura.

export type EnvelopeName = "pluck" | "short" | "hold" | "soft" | "bell" | "pad";
export type EnvelopeShape = { attack: number; decay: number; sustain: number; release: number };
export type WaveName = "p12" | "p25" | "p50" | OscillatorType;

export type VoiceSpec = {
  wave?: WaveName;
  volume?: number;
  env?: EnvelopeName;
  shape?: Partial<EnvelopeShape>;
  octave?: number;
  unit?: number;
  gate?: number;
  pan?: number;
  echo?: number;
  filter?: number;
  vibrato?: number;
  /** dos osciladores mas, desafinados esto (en cents) y abiertos a los lados */
  wide?: number;
  /** refuerzo una octava abajo, de 0 a 1 */
  sub?: number;
  /** el filtro se cierra en cada nota: de cuantos Hz a cuantos, en segundos. Con q alta suena acido */
  sweep?: { from: number; to: number; time: number; q?: number };
  /** campana de vidrio: un segundo oscilador que modula al primero y se apaga */
  fm?: { ratio: number; depth: number; decay: number };
  /** cuanto se agacha con cada bombo, de 0 a 1 */
  duck?: number;
  /** saturacion, de 0 a 1 */
  dirt?: number;
  /** lo que tarda en deslizarse a una nota con >, en segundos */
  glide?: number;
  /** la nota nace corrida, en semitonos, y llega en un instante: una gota (-9) o una burbuja */
  bend?: number;
  /** cuanto manda a la sala de la cancion (song.hall) */
  hall?: number;
  /** capa desde la que se escucha */
  at?: number;
  /** linea que se repite si la seccion no escribe otra */
  pattern?: string;
};
export type DrumLanes = Record<string, string>;
export type Section = { chords?: string; from?: string; drums?: DrumLanes | null; open?: string; [voice: string]: string | DrumLanes | null | undefined };
export type Song = {
  bpm: number;
  gain?: number;
  mix?: Record<string, number>;
  meter?: number;
  swing?: { unit: number; amount: number };
  order: string[];
  loopFrom?: number;
  once?: boolean;
  echoSteps?: number;
  echoFeedback?: number;
  /** segundos de cola de la sala; sin esto no hay sala */
  hall?: number;
  drumVolume?: number;
  drumsAt?: number | Record<string, number>;
  voices: Record<string, VoiceSpec>;
  drums?: DrumLanes;
  sections: Record<string, Section>;
};

export type Chord = { name: string; root: number; bass: number; shape: number[] };
type Token = { step: number; len: number; slide: boolean; what: string; marks: string };
type Span = { step: number; chord: Chord };
type LineEvent = { step: number; len: number; midi: number; vel: number; slide?: boolean; tight?: boolean };
export type NoteEvent = LineEvent & { voice: string; at: number };
export type HitEvent = { step: number; lane: string; vel: number; at: number };
export type Chunk = { notes: NoteEvent[]; hits: HitEvent[]; chords: (Span & { at: number })[]; /** apertura del filtro al empezar y al terminar */ open?: [number, number] };
export type CompiledSong = { total: number; loopChunk: number; sectionChunks: number[]; chunks: Chunk[] };

const letterSemis: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

const chordShapes: Record<string, number[]> = {
  "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7], "7sus4": [0, 5, 7, 10],
  add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 9: [0, 4, 10, 14], m9: [0, 3, 10, 14], "7b9": [0, 4, 10, 13], 5: [0, 7, 12],
};

const degreeSlots: Record<number, [number, number]> = { 1: [0, 0], 3: [1, 0], 5: [2, 0], 7: [3, 0], 8: [0, 12], 10: [1, 12], 12: [2, 12], 15: [0, 24], 17: [1, 24] };
const passingSemis: Record<number, number> = { 2: 2, 4: 5, 6: 9 };

export function parseNote(text: string): number | null {
  const match = /^([a-g])([#b]?)(\d)$/.exec(text);
  if (!match) return null;
  const accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  return 12 * (Number(match[3]) + 1) + letterSemis[match[1]] + accidental;
}

export function parseChord(text: string): Chord {
  const match = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(text);
  if (!match || !chordShapes[match[3]]) throw new Error("Acorde desconocido: " + text);
  const semis = (letter: string, acc: string) => (letterSemis[letter.toLowerCase()] + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + 12) % 12;
  const root = semis(match[1], match[2]);
  return { name: text, root, bass: match[4] ? semis(match[4], match[5]) : root, shape: chordShapes[match[3]] };
}

function degreeToMidi(degree: number, chord: Chord, octave: number) {
  const base = 12 * (octave + 1) + chord.root;
  const size = Math.abs(degree);
  const drop = degree < 0 ? -12 : 0;
  if (size === 1 && degree > 0) {
    const bass = 12 * (octave + 1) + chord.bass;
    return bass;
  }
  if (passingSemis[size] !== undefined) return base + passingSemis[size] + drop;
  const slot = degreeSlots[size];
  if (!slot) throw new Error("Grado desconocido: " + degree);
  const semis = chord.shape[slot[0]];
  return base + (semis === undefined ? 12 : semis) + slot[1] + drop;
}

const splitBars = (text: string) => text.split("|").map((bar) => bar.trim()).filter(Boolean);

function parseChords(text: string, meter: number) {
  const spans: Span[] = [];
  splitBars(text).forEach((bar, barIndex) => {
    const names = bar.split(/\s+/);
    names.forEach((name, i) => spans.push({ step: barIndex * meter + (i * meter) / names.length, chord: parseChord(name) }));
  });
  return spans;
}

const tokenShape = /^(>?)(\.|_|\*|[a-g][#b]?\d|-?\d+)(?::([\d.]+))?([!?~]*)$/;

function parseBar(text: string, unit: number, meter: number, where: string) {
  let step = 0;
  const tokens = text.split(/\s+/).map((raw) => {
    const match = tokenShape.exec(raw);
    if (!match) throw new Error(`${where}: no entiendo "${raw}"`);
    const token: Token = { step, len: match[3] ? Number(match[3]) : unit, slide: Boolean(match[1]), what: match[2], marks: match[4] };
    step += token.len;
    return token;
  });
  if (Math.abs(step - meter) > 0.001) throw new Error(`${where}: el compas suma ${step} y deberia sumar ${meter} ("${text}")`);
  return tokens;
}

function chordAt(spans: Span[], step: number) {
  let found = spans[0].chord;
  for (const span of spans) if (span.step <= step + 0.001) found = span.chord;
  return found;
}

function expandToken(token: Token, step: number, chord: Chord, voice: VoiceSpec): LineEvent[] {
  const loud = token.marks.includes("!") ? 1.3 : token.marks.includes("?") ? 0.6 : 1;
  if (token.what === "*") {
    const pulse = 0.5;
    const degrees = [1, 3, 5];
    return Array.from({ length: Math.max(1, Math.round(token.len / pulse)) }, (_, i) => ({
      step: step + i * pulse, len: pulse, midi: degreeToMidi(degrees[i % 3], { ...chord, bass: chord.root }, voice.octave || 4), vel: loud, tight: true,
    }));
  }
  const midi = parseNote(token.what) ?? degreeToMidi(Number(token.what), chord, voice.octave || 4);
  if (token.marks.includes("~")) {
    return Array.from({ length: Math.round(token.len) }, (_, i) => ({ step: step + i, len: 1, midi, vel: loud * (i % 2 ? 0.75 : 1) }));
  }
  return [{ step, len: token.len, midi, vel: loud, slide: token.slide }];
}

function compileLine(text: string, voice: VoiceSpec, chords: Span[], bars: number, meter: number, where: string) {
  const lines = splitBars(text);
  if (bars % lines.length) throw new Error(`${where}: ${lines.length} compases no entran justo en ${bars}`);
  const parsed = lines.map((bar, i) => parseBar(bar, voice.unit || 2, meter, `${where} compas ${i + 1}`));
  const events: LineEvent[] = [];
  for (let bar = 0; bar < bars; bar += 1) {
    for (const token of parsed[bar % lines.length]) {
      const step = bar * meter + token.step;
      if (token.what === ".") continue;
      if (token.what === "_") {
        const last = events[events.length - 1];
        if (last) last.len += token.len;
        continue;
      }
      events.push(...expandToken(token, step, chordAt(chords, step), voice));
    }
  }
  return events;
}

function compileDrums(lanes: DrumLanes, total: number, where: string) {
  const events: Omit<HitEvent, "at">[] = [];
  for (const [lane, text] of Object.entries(lanes)) {
    const grid = text.replace(/[\s|]/g, "");
    if (total % grid.length) throw new Error(`${where} ${lane}: ${grid.length} pasos no entran justo en ${total}`);
    for (let step = 0; step < total; step += 1) {
      const mark = grid[step % grid.length];
      if (mark !== ".") events.push({ step, lane, vel: mark === "X" ? 1.25 : mark === "-" ? 0.45 : 0.85 });
    }
  }
  return events;
}

// Devuelve { total, loopChunk, sectionChunks, chunks }: chunks agrupa todo de a 4 semicorcheas para
// agendar barato; sectionChunks dice donde empieza cada seccion (para retomar un tema sin cortarlo feo).
export function compileSong(song: Song, name = "tema"): CompiledSong {
  const meter = song.meter || 16;
  const notes: Omit<NoteEvent, "at">[] = [];
  const hits: Omit<HitEvent, "at">[] = [];
  const chordSpans: Span[] = [];
  const starts: number[] = [];
  const opens: { from: number; steps: number; a: number; b: number }[] = [];
  let offset = 0;
  for (const id of song.order) {
    const base = song.sections[id];
    if (!base) throw new Error(`${name}: falta la seccion ${id}`);
    const section = base.from ? { ...song.sections[base.from], ...base } : base;
    const chordText = section.chords ?? "";
    const chords = parseChords(chordText, meter);
    const bars = splitBars(chordText).length;
    starts.push(offset);
    chords.forEach((span) => chordSpans.push({ step: offset + span.step, chord: span.chord }));
    for (const [voiceId, voice] of Object.entries(song.voices)) {
      const line = section[voiceId] === undefined ? voice.pattern : section[voiceId];
      if (typeof line !== "string" || !line) continue;
      for (const event of compileLine(line, voice, chords, bars, meter, `${name}/${id}/${voiceId}`)) notes.push({ ...event, step: offset + event.step, voice: voiceId });
    }
    const drums = section.drums === undefined ? song.drums : section.drums;
    if (drums) for (const hit of compileDrums(drums, bars * meter, `${name}/${id}/bateria`)) hits.push({ ...hit, step: offset + hit.step });
    if (section.open) {
      const [from, to] = section.open.split(">").map(Number);
      opens.push({ from: offset, steps: bars * meter, a: from, b: to ?? from });
    }
    offset += bars * meter;
  }
  const chunks = Array.from({ length: Math.ceil(offset / 4) }, (): Chunk => ({ notes: [], hits: [], chords: [] }));
  const place = <E extends { step: number }>(list: E[], into: (chunk: Chunk) => (E & { at: number })[]) =>
    list.forEach((event) => {
      const index = Math.floor(event.step / 4 + 0.0001);
      into(chunks[index]).push({ ...event, at: event.step - index * 4 });
    });
  place(notes, (chunk) => chunk.notes);
  place(hits, (chunk) => chunk.hits);
  place(chordSpans, (chunk) => chunk.chords);
  if (opens.length) {
    chunks.forEach((chunk, i) => {
      const o = opens.find((item) => i * 4 >= item.from && i * 4 < item.from + item.steps);
      const at = (step: number) => (o ? o.a + ((o.b - o.a) * (step - o.from)) / o.steps : 1);
      chunk.open = [at(i * 4), at(i * 4 + 4)];
    });
  }
  const loopStep = song.loopFrom ? starts[song.loopFrom] : 0;
  return { total: offset, loopChunk: Math.round(loopStep / 4), sectionChunks: starts.map((step) => Math.round(step / 4)), chunks };
}

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
