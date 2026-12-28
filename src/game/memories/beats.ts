/** Una escena paso a paso: cada paso espera, hace lo suyo y no deja seguir hasta que se cumple `until`. */

export type Beat = {
  /** Segundos de silencio antes de hacerlo. */
  wait?: number;
  run?: () => void;
  /** Cuándo termina; recibe los segundos desde que empezó. Si no está, cuando ya se leyó lo que se dijo. */
  until?: (since: number) => boolean;
};

export function createBeats(quiet: () => boolean) {
  let list: Beat[] = [];
  let at = 0;
  let since = 0;
  let ran = false;

  function start(beats: Beat[]) {
    list = beats;
    at = 0;
    since = 0;
    ran = false;
  }
  function step(dt: number) {
    const b = list[at];
    if (!b) return;
    since += dt;
    if (!ran) {
      if (since < (b.wait ?? 0)) return;
      ran = true;
      since = 0;
      b.run?.();
      // el paso pudo arrancar otra escena
      if (list[at] !== b) return;
    }
    if (!(b.until ? b.until(since) : quiet())) return;
    at++;
    since = 0;
    ran = false;
  }
  return { start, step, busy: () => at < list.length };
}
