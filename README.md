# Iluminary

Plataformas cozy en pixel art. La guerra terminó hace tanto que nadie recuerda quién ganó, y la ciudad quedó tapada por sus escombros. Un pequeño robot se enciende en la oscuridad: cada paso, salto y estallido ilumina el camino y despierta la vida que sobrevivió (plantas, hongos, ratones, caracoles, polillas). Al final, si cruzás toda la destrucción, el sol todavía brilla.

## Probarlo

```bash
npm install
npm run dev
```

Build estático: `npm run build` (sale en `dist/`). `npm run build:docs` deja una copia jugable en `docs/` para GitHub Pages o raw.githack.

## Controles

- Mover: flechas o WASD. Celular: stick flotante en la mitad izquierda.
- Saltar: Z, K o espacio. Mantené para saltar más alto. Otro salto en el aire.
- Estallido (luz): X, J, C o Shift. En el aire te impulsa hacia donde apuntes e ilumina todo. Se recarga al pisar o deslizar.
- Muro: pegate para deslizar, saltá para impulsarte.
- Tablas finas: abajo + salto para caer.
- Pausa: Esc. Reiniciar nivel: R. Joystick compatible.

## Mecánicas

- **Luz del robot:** se carga moviéndote y baja si te quedás quieto. Si se apaga, el robot se reinicia en el último farol.
- **Vida escondida:** despierta cuando la iluminás y sigue brillando. Cada nivel cuenta cuánta descubriste.
- **Luciérnagas:** tres por nivel. Cuando las encontrás te siguen, suman luz y mantienen encendidos los cristales.
- **Cristales de luz:** solo son sólidos mientras luz viva (pasos, saltos, estallidos, luciérnagas) los toca.
- **Cables pelados:** chispean y te reinician en el último farol.
- **35 niveles en 5 capítulos:** Despertar, Avenida, Subte, Invernadero y Ascenso. Cada capítulo suma un elemento (resortes, recargas de luz, losas, hollín y viento) y cada nivel tiene una idea propia: subir, bajar, techos bajos, ritmo, caída. El último, Superficie, sube hacia la luz del sol.

Para probar: `?nivel=N` abre un nivel, `?final` muestra el final, `?tactil` fuerza los controles táctiles.

## Código

`src/game/`: `game.ts` (estados y bucle), `life.ts` (vida que despierta), `story.ts` (intro y final), `player.ts` (física), `stage.ts` (nivel vivo), `levels.ts` (plan de los 35 niveles), `compose.ts` (une salas dibujadas en texto), `chunks.ts` y `rooms1.ts` a `rooms5.ts` (salas por capítulo), `gadgets.ts` (lógica de los elementos), `lighting.ts` (luz en bandas con tramado), `render.ts`, `terrain.ts`, `sprites.ts`, `font.ts`, `ui.ts`, `input.ts`, `fx.ts`, `audio.ts`, `save.ts`, `palette.ts`.

`src/audio/`: todo el sonido por código. `engine.ts` (buses, eco y limitador), `chipSong.ts` (formato de las partituras), `chipPlayer.ts` (canales fijos, como el chip de una consola), `themes.ts` (partituras de título, 5 capítulos y final), `music.ts` (qué tema suena; si hay un archivo en `public/music` anotado en `FILES`, suena ese), `sfx.ts` (efectos) y `ambience.ts` (ambiente de cada zona). Para escuchar un tema solo: `?tema=subte`.

### La música sigue a la luz

- Las melodías son las elegidas para cada capítulo. Cada tema suma una segunda parte y ya no da vueltas sobre cuatro compases.
- Con la vida que despertás se abren capas: 30% suma una segunda voz y 70% los brillos y el ritmo pleno.
- Si te quedás quieto y la luz baja de la mitad, la música se va tapando con el robot y vuelve al moverte.
- Despertar vida, cristales, luciérnagas y faroles usan las notas del acorde que está sonando.
