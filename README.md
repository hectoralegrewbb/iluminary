# Iluminary

Plataformas en pixel art en un mapa a oscuras. La luz no es un farol: nace de cada paso, salto y golpe. Tu brasa se apaga si te quedás quieto.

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

- **Brasa:** se carga moviéndote y baja si te quedás quieto. Si se apaga, volvés al último cristal.
- **Cristales de luz:** solo son sólidos mientras luz viva (pasos, saltos, estallidos) los toca.
- **Chispas:** tres por nivel. Recargan la brasa y quedan guardadas.

## Código

`src/game/`: `game.ts` (estados y bucle), `player.ts` (física), `stage.ts` (nivel vivo), `levels.ts` (mapas en tiles), `lighting.ts` (luz en bandas con tramado), `render.ts`, `terrain.ts`, `sprites.ts`, `font.ts`, `ui.ts`, `input.ts`, `fx.ts`, `audio.ts`, `save.ts`, `palette.ts`.
