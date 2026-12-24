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
- Luz: X, J, C o Shift. Al principio late y alumbra más lejos. Desde el nivel 15 es el estallido: en el aire te impulsa hacia donde apuntes. Se recarga al pisar o deslizar.
- Muro: pegate para deslizar, saltá para impulsarte.
- Tablas finas: abajo + salto para caer.
- Pausa: Esc. Reiniciar nivel: R. Joystick compatible.

## Mecánicas

- **Luz del robot:** se carga moviéndote y baja si te quedás quieto. Si se apaga, el robot se reinicia en el último farol.
- **Vida escondida:** despierta cuando la iluminás y sigue brillando. Cada nivel cuenta cuánta descubriste.
- **Luciérnagas:** tres por nivel. Cuando las encontrás te siguen, suman luz y mantienen encendidos los cristales.
- **Cristales de luz:** solo son sólidos mientras luz viva (pasos, saltos, estallidos, luciérnagas) los toca.
- **Cables pelados:** chispean y te reinician en el último farol.
- **35 niveles en 5 capítulos:** Despertar, Avenida, Subte, Invernadero y Ascenso. Cada capítulo suma un elemento (resortes, recargas de luz, losas, hollín y viento) y cada nivel tiene una idea propia: subir, bajar, techos bajos, ritmo, caída. El último, Superficie, es una torre de siete pisos que junta todo lo aprendido y sube hacia la luz del sol.

- **Balizas:** una luz ámbar muy tenue marca el borde donde se cae después de un hueco.
- **Faroles que enseñan:** cada farol, al encenderse, dice algo sobre el tramo que sigue. Si caés tres veces en el mismo tramo, el consejo vuelve a aparecer.

### Cómo enseña cada nivel

La primera sala presenta la idea, la segunda la practica y, después del farol, vuelve con una vuelta más. El último nivel de cada capítulo es el examen y usa salas propias: ninguna sala se repite en dos niveles.

Para probar: `?nivel=N` abre un nivel, `?final` muestra el final, `?tactil` fuerza los controles táctiles.

## Validar los niveles

`npm run validar` juega los 35 niveles sin dibujarlos, con la misma física que el juego, y avisa si un tramo o una luciérnaga no se alcanza, si no hay tres luciérnagas, si el nivel se termina sin usar la idea que enseña (sin contar trepar paredes) o si una sala se repite. `npm run validar -- saltos` mide otra cosa: cuántas veces de 100 le sale cada salto de los niveles 34 y 35 a un jugador torpe, con tiempos al azar.

- `npm run validar -- 12 20`: solo esos niveles.
- `npm run validar -- sala resorteIsla`: una sala suelta, con la dificultad (1 a 6), el tramo más largo sin suelo firme y los elementos que exige.

El código está en `tools/simulador.ts` y `tools/validar.ts`. No mide si algo se ve o se entiende: eso se prueba jugando.

## Código

`src/game/`: `game.ts` (estados y bucle), `life.ts` (vida que despierta), `story.ts` (intro y final), `player.ts` (física), `stage.ts` (nivel vivo), `levels.ts` (plan de los 35 niveles), `compose.ts` (une salas dibujadas en texto), `chunks.ts` y `rooms1.ts` a `rooms5.ts` (salas por capítulo) y `rooms6.ts` (la torre final), `gadgets.ts` (lógica de los elementos), `actionLight.ts` y `strongLight.ts` (cuánta luz suelta cada acción), `hazards.ts`, `beacons.ts`, `lighting.ts` (luz en bandas con tramado), `render.ts`, `terrain.ts`, `sprites.ts`, `font.ts`, `ui.ts`, `input.ts`, `fx.ts`, `audio.ts`, `save.ts`, `palette.ts`.

`src/audio/`: todo el sonido por código. `engine.ts` (buses de efectos, música y ambiente con eco y limitador), `sfx.ts` (efectos 8 bits), `ambience.ts` (ambiente de cada zona), `chipSong.ts` (formato de las partituras, explicado arriba del archivo), `chipPlayer.ts` (toca una partitura con un oscilador fijo por voz), `themes.ts` (los siete temas) y `music.ts` (qué suena; si hay un archivo en `public/music` anotado en `FILES`, suena ese). Para escuchar un tema solo, con todas sus capas: `?tema=subte`.

### Música y luz

- La melodía de cada tema es la elegida; cada uno suma una sección nueva para que no canse en capítulos de siete niveles.
- Al despertar el 30% de la vida del nivel entra una segunda voz; con el 70% entran los brillos y el ritmo completo.
- Si la luz del robot baja de la mitad, la música se va tapando con él. Al moverte vuelve.
- Encender vida, faroles, cristales y luciérnagas suena con las notas del acorde que está tocando.
- Al pasar de nivel el tema retoma en la sección siguiente, no arranca siempre del comienzo.
