# Traducciones

Un archivo por idioma: `en.json`, `pt-BR.json`, `zh-CN.json`... Los códigos y sus nombres están en `../langs.ts`. El español no tiene archivo: es el del código más las correcciones de `../customTexts.json`.

## Empezar o poner al día un idioma

```bash
npm run validar -- plantilla en
```

Arma `en.json` con todos los textos del juego. Si ya existía, deja lo traducido y suma lo nuevo vacío.

Cada texto tiene:

- `id`: no se toca.
- `where`: dónde se lee en el juego, para saber el contexto.
- `from`: el español que se tradujo.
- `to`: la traducción. Vacío, el juego lo muestra en español.
- `ahora`: solo aparece si el español cambió después de traducirlo. Se corrige `to`, se copia `ahora` en `from` y se borra `ahora`.

Reglas:

- Las `{claves}` quedan tal cual (`{luz}`, `{n}`, `{nombre}`...): el juego las cambia por su valor.
- En lo que dicen los personajes, `|` separa un globo del siguiente.
- La letra del juego es de 5 píxeles y en mayúsculas. Tiene A a Z, números, Ñ y las letras latinas con marcas (Á À Â Ã Ä Ç Ę Ł Ö Š...). Cirílico, chino, japonés y coreano todavía no.

## Chequear

```bash
npm run validar -- idiomas       # todos
npm run validar -- idiomas en    # uno, texto por texto
```

Dice cuánto falta, qué quedó viejo, qué `{claves}` se perdieron y qué letras no tiene la fuente (en el juego salen como `?`).

## Probar en el juego

- El idioma se elige en Opciones, desde el inicio. La primera vez arranca en el de Steam o del sistema, si el juego lo tiene; si no, en inglés (cuando esté) o en español.
- `?idioma=en` abre en ese idioma sin guardarlo.
- `?idioma=prueba` abre la prueba larga: cada texto un tercio más largo y entre « ». Sirve para ver qué se sale de la pantalla y qué texto no pasa por la lista (queda sin « »).
