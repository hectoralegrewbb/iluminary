import { TAPES, sideOf } from "@/audio/tapes";
import type { Sfx } from "@/game/audio";
import { EXTRA_CHAPTER, STAGES, chapterName, chapterNumber, chapterTitle } from "@/game/campaign";
import type { Fx } from "@/game/fx";
import { hasLocal, playsLocal, toggleLocal } from "@/game/localLevels";
import { wardrobe } from "@/game/hero/wardrobe";
import { LEVELS } from "@/game/levels";
import { countBits, type SaveData } from "@/game/save";
import { exitTrial } from "@/game/trial";
import type { MenuItem } from "@/game/ui";
import { canInstall, installApp } from "@/pwa";

/** Qué opciones tiene cada menú y a dónde lleva cada una. */

export type MenuMode = "title" | "levels" | "options" | "wardrobe" | "pause" | "win";

type Host = {
  save: SaveData;
  fx: Fx;
  audio: Sfx;
  trial: boolean;
  /** Nivel que se está jugando. */
  level: () => number;
  /** Cámara cerca, elegida o por ser táctil. */
  near: () => boolean;
  persist: () => void;
  play: (index: number, again?: boolean) => void;
  intro: () => void;
  /** Abre las cintas de música, sin un nivel detrás. Al cerrarlas vuelve al menú de donde salió. */
  tapes: () => void;
  resume: () => void;
  go: (mode: MenuMode) => void;
  wear: (id: string) => void;
  zoom: () => void;
  /** Vuelve el cursor al primero. */
  top: () => void;
};

const onOff = (v: boolean) => (v ? "SÍ" : "NO");

export function createMenus(host: Host) {
  const { save, fx, audio, persist, go, play } = host;
  /** Dónde está parado el menú de niveles: etapa y capítulo, o -1 si todavía no eligió. */
  let stage = -1;
  let chapter = -1;
  let optionsBack: MenuMode = "title";

  const at = (s: number, c: number) => {
    stage = s;
    chapter = c;
    host.top();
  };

  /** Abre el menú de niveles en el capítulo del nivel actual. */
  function showChapter(of: number) {
    stage = of === EXTRA_CHAPTER ? STAGES.length : STAGES.findIndex((e) => e.chapters.includes(of));
    chapter = of - 1;
  }

  function openOptions(from: MenuMode) {
    optionsBack = from;
    go("options");
  }

  /** Un paso atrás. Devuelve falso si ya no hay a dónde volver. */
  function back(mode: MenuMode): boolean {
    if (mode === "pause") host.resume();
    else if (mode === "options") go(optionsBack);
    else if (mode === "levels" && stage >= 0) {
      if (chapter >= 0 && STAGES[stage]) at(stage, -1);
      else at(-1, -1);
    } else if (mode === "levels" || mode === "wardrobe") go("title");
    else return false;
    return true;
  }

  function levelItems(): MenuItem[] {
    const count = (chapters: number[]) => {
      const ids = LEVELS.map((l, i) => (chapters.includes(l.chapter ?? 0) ? i : -1)).filter((i) => i >= 0);
      return { ids, value: `${ids.filter((i) => save.levels[i].bestAttempts !== null).length}/${ids.length}` };
    };
    if (stage < 0) {
      const extra = { name: "Nuevos", chapters: [EXTRA_CHAPTER] };
      return [...STAGES, extra].flatMap((info, n) => {
        const { ids, value } = count(info.chapters);
        if (!ids.length) return [];
        // no se cuenta a dónde lleva hasta llegar
        const seen = n === 0 || info === extra || save.unlocked > ids[0];
        return [{ label: seen ? info.name : "???", value: seen ? value : "", disabled: !seen, run: seen ? () => at(n, info.chapters.length === 1 ? info.chapters[0] - 1 : -1) : () => audio.ui() }];
      });
    }
    if (chapter < 0) return STAGES[stage].chapters.map((c) => ({ label: `${chapterNumber(c)} ${chapterName(c)}`, value: count([c]).value, run: () => at(stage, c - 1) }));
    return LEVELS.flatMap((l, i) => {
      if (l.chapter !== chapter + 1) return [];
      const rec = save.levels[i];
      return [{ label: `${i + 1} ${l.name}`, value: rec.bestAttempts === null ? "nuevo" : `vida ${rec.life}  ${countBits(rec.sparks)}/3`, run: () => play(i) }];
    });
  }

  const toggle = (label: string, now: boolean, run: () => void): MenuItem => ({ label, value: onOff(now), run: () => { run(); persist(); } });

  function items(mode: string): MenuItem[] {
    switch (mode) {
      case "title": {
        const next = save.levels.findIndex((l) => l.bestAttempts === null);
        return [
          { label: next > 0 ? "Seguir" : "Jugar", run: () => (next === 0 ? host.intro() : play(Math.max(0, next))) },
          { label: "Niveles", run: () => go("levels") },
          { label: "Vestuario", run: () => go("wardrobe") },
          ...(save.tapes.length ? [{ label: "Cintas", value: `${save.tapes.length}/${TAPES.length}`, run: host.tapes }] : []),
          { label: "Opciones", run: () => openOptions("title") },
          ...(canInstall() ? [{ label: "Instalar app", run: () => void installApp() }] : []),
        ];
      }
      case "levels":
        return [...levelItems(), { label: "Volver", run: () => void back("levels") }];
      case "wardrobe":
        return [...wardrobe(save).map(({ skin, open }) => ({ label: skin.name, run: () => (open ? host.wear(skin.id) : audio.ui()) })), { label: "Volver", run: () => go("title") }];
      case "options":
        return [
          toggle("Música", save.music, () => audio.setMusic((save.music = !save.music))),
          // la cinta puesta reemplaza la música de los niveles hasta que se saca
          { label: "Cinta", value: !save.tapes.length ? "Todavía ninguna" : save.tape ? sideOf(save.tape)!.name : "La del nivel", disabled: !save.tapes.length, run: () => (save.tapes.length ? host.tapes() : audio.ui()) },
          toggle("Sonidos", save.sfx, () => audio.setSfx((save.sfx = !save.sfx))),
          toggle("Ambiente", save.ambient, () => audio.setAmbient((save.ambient = !save.ambient))),
          toggle("Vibración", fx.settings.haptics, () => { fx.settings.haptics = !fx.settings.haptics; fx.haptic(20); }),
          toggle("Temblor", fx.settings.shake, () => { fx.settings.shake = !fx.settings.shake; fx.shake(0.3); }),
          { label: "Cámara", value: host.near() ? "Cerca" : "Lejos", run: () => { save.near = !host.near(); persist(); host.zoom(); } },
          ...(hasLocal && optionsBack === "title" ? [{ label: "Mis niveles", value: onOff(playsLocal), run: toggleLocal }] : []),
          { label: "Volver", run: () => go(optionsBack) },
        ];
      case "pause":
        return [
          { label: "Continuar", run: host.resume },
          { label: "Reiniciar nivel", run: () => play(host.level(), true) },
          { label: "Opciones", run: () => openOptions("pause") },
          host.trial ? { label: "Volver al editor", run: exitTrial } : { label: "Salir al inicio", run: () => go("title") },
        ];
      case "win": {
        if (host.trial) return [{ label: "Volver al editor", run: exitTrial }, { label: "Repetir", run: () => play(0) }];
        const index = host.level();
        return [
          index === LEVELS.length - 1 ? { label: "Volver al inicio", run: () => go("title") } : { label: "Siguiente", run: () => play(index + 1) },
          { label: "Repetir", run: () => play(index, true) },
          { label: "Niveles", run: () => go("levels") },
        ];
      }
      default:
        return [];
    }
  }

  const levelsTitle = () => (chapter < 0 ? "Niveles" : chapterNumber(chapter + 1) ? `${chapterTitle(chapter + 1)}  ${chapterName(chapter + 1)}` : chapterName(chapter + 1));

  return { items, back, showChapter, levelsTitle, fromPause: () => optionsBack === "pause" };
}
