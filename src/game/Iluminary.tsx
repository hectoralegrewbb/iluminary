import { useEffect, useRef, useState, type ReactNode } from "react";
import { Flame, Map, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { LEVELS } from "@/game/levels";
import { createGame, type GameApi, type Snapshot } from "@/game/engine";

const initial: Snapshot = {
  mode: "menu",
  levelIndex: 0,
  levelName: LEVELS[0].name,
  attempts: 1,
  hasCheckpoint: false,
  best: LEVELS.map(() => null),
  hint: "",
  shake: true,
  muted: false,
};

export function Iluminary() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<GameApi | null>(null);
  const [snap, setSnap] = useState<Snapshot>(initial);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createGame(canvas, setSnap);
    api.current = game;
    return () => game.destroy();
  }, []);

  const hold = (code: string, down: boolean) => api.current?.hold(code, down);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        aria-label="Iluminary, plataformas a oscuras"
      />

      {snap.mode === "play" && (
        <div className="pointer-events-none absolute inset-0 flex flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-xl leading-none text-fg">
                Nivel {snap.levelIndex + 1}
                <span className="text-muted"> / {LEVELS.length}</span>
              </p>
              <p className="mt-1 text-sm text-ember">{snap.levelName}</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-right">
                <p className="text-sm text-fg">Intentos {snap.attempts}</p>
                <p className="mt-1 text-sm text-spark">
                  {snap.hasCheckpoint ? "Punto de control" : "Sin control"}
                </p>
              </div>
              <button
                type="button"
                className="pointer-events-auto flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface/90 text-fg"
                onClick={() => api.current?.pause()}
                aria-label="Pausa"
              >
                <Pause className="size-5" />
              </button>
            </div>
          </div>
          {snap.hint && (
            <p className="rise mx-auto mt-4 max-w-lg rounded-lg border border-border bg-surface/90 px-4 py-3 text-center text-sm text-fg">
              {snap.hint}
            </p>
          )}
        </div>
      )}

      {snap.mode === "menu" && (
        <section className="rise absolute inset-x-0 bottom-0 flex justify-center p-4 md:inset-0 md:items-center md:p-8">
          <div className="w-full max-w-md rounded-lg border border-border bg-surface/95 p-6 shadow-none md:p-8">
            <p className="text-sm tracking-wide text-ember">Un mapa sin farol</p>
            <h1 className="mt-2 font-display text-5xl leading-none text-fg">Iluminary</h1>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Todo está a oscuras. La luz no te sigue: nace de cada paso, de cada salto y de
              cada golpe contra el muro. Muévete o el nivel se cierra.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-ember px-5 font-medium text-bg"
                onClick={() => api.current?.startLevel(0)}
              >
                <Play className="size-4" />
                Jugar
              </button>
              <button
                type="button"
                className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-bg px-5 text-fg"
                onClick={() => api.current?.showLevels()}
              >
                <Map className="size-4" />
                Niveles
              </button>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-muted">
              A D o flechas para correr. W, flecha arriba o espacio para saltar. Otro salto en
              el aire. Contra un muro te deslizas: salta para impulsarte. Abajo y salto suelta
              las plataformas finas.
            </p>
          </div>
        </section>
      )}

      {snap.mode === "levels" && (
        <section className="rise absolute inset-0 flex items-end justify-center p-4 md:items-center">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface/95 p-6">
            <h2 className="font-display text-3xl text-fg">Niveles</h2>
            <p className="mt-1 text-sm text-muted">Cinco claros. Todos abiertos.</p>
            <div className="mt-4 grid gap-2">
              {LEVELS.map((level, index) => {
                const best = snap.best[index];
                return (
                  <button
                    key={level.id}
                    type="button"
                    className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-border bg-bg px-4 text-left"
                    onClick={() => api.current?.startLevel(index)}
                  >
                    <span>
                      <span className="text-ember">{index + 1}</span>
                      <span className="ml-3 text-fg">{level.name}</span>
                    </span>
                    <span className="flex items-center gap-2 text-sm text-muted">
                      {best != null && <Flame className="size-4 text-ember" />}
                      {best != null ? `${best}` : "nuevo"}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="mt-4 min-h-11 text-sm text-muted"
              onClick={() => api.current?.menu()}
            >
              Volver
            </button>
          </div>
        </section>
      )}

      {snap.mode === "pause" && (
        <Overlay
          kicker="Pausa"
          title={snap.levelName}
          body={`Nivel ${snap.levelIndex + 1} · intento ${snap.attempts}`}
        >
          <button type="button" className="btn-ember" onClick={() => api.current?.resume()}>
            Continuar
          </button>
          <button type="button" className="btn-ghost" onClick={() => api.current?.restart()}>
            Reiniciar nivel
          </button>
          <button type="button" className="btn-ghost" onClick={() => api.current?.showLevels()}>
            Niveles
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => api.current?.toggleMute()}>
              {snap.muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              {snap.muted ? "Sonido off" : "Sonido"}
            </button>
            <button type="button" className="btn-ghost flex-1" onClick={() => api.current?.toggleShake()}>
              {snap.shake ? "Temblor" : "Sin temblor"}
            </button>
          </div>
        </Overlay>
      )}

      {snap.mode === "dead" && (
        <Overlay
          kicker="Caíste"
          title="La oscuridad cerró el paso"
          body={`Intento ${snap.attempts}. Reapareces en el último punto de control. Espacio para seguir.`}
        >
          <button type="button" className="btn-ember" onClick={() => api.current?.respawn()}>
            <RotateCcw className="size-4" />
            Reintentar
          </button>
          <button type="button" className="btn-ghost" onClick={() => api.current?.restart()}>
            Reiniciar nivel
          </button>
          <button type="button" className="btn-ghost" onClick={() => api.current?.showLevels()}>
            Niveles
          </button>
        </Overlay>
      )}

      {snap.mode === "win" && (
        <Overlay
          kicker="Claro"
          title={snap.levelIndex === LEVELS.length - 1 ? "El mapa se encendió" : snap.levelName}
          body={`Lo cruzaste en ${snap.attempts} ${snap.attempts === 1 ? "intento" : "intentos"}.`}
        >
          {snap.levelIndex < LEVELS.length - 1 ? (
            <button type="button" className="btn-ember" onClick={() => api.current?.next()}>
              Siguiente nivel
            </button>
          ) : (
            <button type="button" className="btn-ember" onClick={() => api.current?.menu()}>
              Volver al inicio
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={() => api.current?.showLevels()}>
            Niveles
          </button>
        </Overlay>
      )}

      {snap.mode === "play" && (
        <div className="touch-controls pointer-events-none absolute inset-x-0 bottom-0 items-end justify-between gap-3 p-4 pb-6">
          <div className="pointer-events-auto flex gap-3">
            <Pad label="Izquierda" code="ArrowLeft" hold={hold} />
            <Pad label="Derecha" code="ArrowRight" hold={hold} />
          </div>
          <div className="pointer-events-auto flex gap-3">
            <Pad label="Abajo" code="ArrowDown" hold={hold} />
            <Pad label="Saltar" code="Space" hold={hold} accent />
          </div>
        </div>
      )}
    </main>
  );
}

function Overlay({
  kicker,
  title,
  body,
  children,
}: {
  kicker: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <section className="rise absolute inset-0 flex items-end justify-center bg-bg/50 p-4 md:items-center">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6">
        <p className="text-sm text-ember">{kicker}</p>
        <h2 className="mt-2 font-display text-4xl leading-none text-fg">{title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-5 flex flex-col gap-3">{children}</div>
      </div>
    </section>
  );
}

function Pad({
  label,
  code,
  hold,
  accent = false,
}: {
  label: string;
  code: string;
  hold: (code: string, down: boolean) => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={
        accent
          ? "min-h-14 min-w-20 rounded-full bg-ember px-4 text-sm font-medium text-bg"
          : "min-h-14 min-w-16 rounded-full border border-border bg-surface/90 px-4 text-sm text-fg"
      }
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        hold(code, true);
      }}
      onPointerUp={() => hold(code, false)}
      onPointerCancel={() => hold(code, false)}
    >
      {label === "Saltar" ? "Salto" : label === "Izquierda" ? "←" : label === "Derecha" ? "→" : "↓"}
    </button>
  );
}
