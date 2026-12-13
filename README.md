# Iluminary

Plataformas en un mapa a oscuras. La luz no es un farol: nace de cada paso, salto y golpe. Si te quedas quieto, el nivel se cierra.

## Probarlo

```bash
npm install
npm run dev
```

Abre la dirección que imprime Vite (por defecto `http://127.0.0.1:8080`).

## Controles

- Correr: A D o flechas
- Saltar: W, flecha arriba o espacio. Mantén para saltar más alto.
- Doble salto: vuelve a saltar en el aire
- Deslizar: pégate a un muro. Salta mientras deslizas para impulsarte
- Plataformas finas: abajo y salto para caer
- Reiniciar nivel: R
- Pausa: Esc

En el móvil hay botones táctiles.

## Niveles

1. Primer destello — correr y saltar
2. Segundo aliento — doble salto
3. Muro vivo — deslizar y saltar desde el muro
4. Deriva — plataformas móviles
5. Espinas — púas, plataformas finas y un último muro

Cada nivel tiene puntos de control. Al caer reapareces en el último. El contador de intentos sube con cada caída. El portal giratorio cierra el nivel cuando te quedas dentro un instante.

El mejor número de intentos se guarda en este navegador.
