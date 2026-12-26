import type { Song } from "@/audio/chipSong";
import { sideOf, type TapeSong } from "@/audio/tapes";
import { THEMES, type ThemeId } from "@/audio/themes";

/** Todo lo que puede sonar: los temas de los niveles y las canciones de las cintas. */
export type SongId = ThemeId | TapeSong;

export const isTapeSong = (id: SongId | null): id is TapeSong => !!id && id.startsWith("cinta");

/** Las de las cintas dan la vuelta siempre, también las que en una escena sonarían una sola vez. */
export function songOf(id: string): Song | null {
  const tape = sideOf(id);
  if (tape) return { ...tape.song, once: false };
  return Object.hasOwn(THEMES, id) ? THEMES[id as ThemeId] : null;
}
