# Iluminary

Plataformas cozy en pixel art. La guerra terminó hace tanto que nadie recuerda quién ganó, y la ciudad quedó tapada por sus escombros. Un pequeño robot se enciende en la oscuridad: cada paso, salto y estallido ilumina el camino y despierta la vida que sobrevivió (plantas, hongos, ratones, caracoles, polillas). Arriba de los escombros hay una ciudad que nadie esperaba, y más abajo un bosque. En algún lado, el sol todavía brilla.

## Probarlo

```bash
npm install
npm run dev
```

Build estático: `npm run build` (sale en `dist/`). `npm run build:docs` deja una copia jugable en `docs/` para GitHub Pages o raw.githack. `npm run build:prueba` deja en `docs/prueba/` una versión de prueba con su propia partida guardada; `build:docs` vacía la carpeta, así que mientras dure la prueba va después.

## Controles

- Mover: flechas o WASD. Celular: stick flotante en la mitad izquierda.
- Saltar: Z, K o espacio. Mantené para saltar más alto. Otro salto en el aire.
- Luz: X, J, C o Shift. Al principio late y alumbra más lejos. Desde el nivel 14 es el estallido: en el aire te impulsa a la izquierda o a la derecha, derecho y sin caer. Colgado de una pared, te despega de ella. Se recarga al pisar o deslizar.
- Muro: pegate para deslizar, saltá para impulsarte.
- Tablas finas: abajo + salto para caer.
- Mirar: parado, sostené arriba o abajo y la cámara se corre. En celular, con el stick.
- Cámara cerca o lejos: en Opciones. En pantallas táctiles arranca cerca.
- Pausa: Esc. Reiniciar nivel: R. Joystick compatible.

## Mecánicas

- **Nada cae de la nada:** en la ciudad sueltan celdas unos cargadores; en el bosque se abren vainas que cuelgan. Se los ve recargar y temblar antes. Conviene ponerlos hasta 10 casillas arriba del camino, para que entren en pantalla.
- **Luz del robot:** se carga moviéndote y baja si te quedás quieto. Si se apaga, el robot se reinicia en el último farol.
- **Vida escondida:** despierta cuando la iluminás y sigue brillando. Cada nivel cuenta cuánta descubriste.
- **Luciérnagas:** tres por nivel. Cuando las encontrás te siguen, suman luz y mantienen encendidos los cristales.
- **Cristales de luz:** solo son sólidos mientras luz viva (pasos, saltos, estallidos, luciérnagas) los toca.
- **Cables pelados:** chispean y te reinician en el último farol.
- **9 capítulos.** La lista está en `CHAPTERS` (`campaign.ts`). Son 109 niveles: 12 por capítulo, más el que cierra Escombros.

| Capítulo | Niveles |
| --- | --- |
| 1 Escombros (la demo) | 1 a 13 |
| 2 Subterráneo | 14 a 25 |
| 3 Cloacas | 26 a 37 |
| 4 Avenida | 38 a 49 |
| 5 Edificios en ruinas | 50 a 61 |
| 6 Cima de los edificios | 62 a 73 |
| 7 Naves | 74 a 85 |
| 8 Ciudad en los cielos | 86 a 97 |
| 9 Bosque | 98 a 109 |

- **La ciudad en ruinas (1 a 73):** cada capítulo suma un elemento (resortes, recargas de luz, losas, agua, hollín y viento) y cada nivel tiene una idea propia: subir, bajar, techos bajos, ritmo, caída. El último, Superficie, es una torre de siete pisos que junta todo lo aprendido y sube hacia la luz del sol.

- **Cada capítulo tiene su lugar.** Se elige con `theme` en `CHAPTERS`:

| Capítulo | Tema | Cómo se reconoce | Propio |
| --- | --- | --- | --- |
| Escombros | `ruins` | hormigón violeta y ladrillo, edificios caídos | excavadora, carteleras, neones rotos |
| Subterráneo | `subway` | azulejo crema, verde petróleo, línea amarilla; trenes que pasan sin parar | vagón, boletería, molinetes, plano, señales, murciélagos |
| Cloacas | `sewer` | piedra pizarra con sarro pálido, bocas de desagüe | caños, rejas, ranas |
| Avenida | `avenue` | asfalto, balcones, cúpulas | colectivos, árboles mutados, gatos |
| Edificios en ruinas | `office` | parquet y empapelado bordó; pisos de oficinas partidos | escritorios, ficheros, ascensor, tubos de luz |
| Cima de los edificios | `roof` | fachadas azul acero, niebla, llovizna y la tapa del cielo muy cerca | tanques, palomares, antenas, ropa tendida |
| Naves, Ciudad en los cielos | `city` | cascos azules y neón | cápsulas, hologramas |
| Bosque | `forest` | tierra, raíces y luz propia | árboles de luz, murales |

- **Avenida (38 a 49):** la calle después de la guerra, con tema visual propio. Suma tres cosas: **sendas** (un paso peatonal de luz que está mientras se ve al caminante y titila antes de irse), **toldos** (la lona tira para arriba y para donde baja, y devuelve salto y estallido) y **ruedas sueltas** (tiemblan, ruedan con la pendiente y se caen donde se corta la calle). Sin sol, los árboles de la calle se secaron de pie; algunos mutaron y beben la luz de b10s: cada vaina brilla según lo cerca que pasa, un salto las llena de golpe y después se vacían despacio (`nature/pods.ts`). Los faroles quedan prendidos a su paso; hay gatos y teléfonos que suenan.
- **Naves y Ciudad en los cielos (74 a 97):** la luz no se gasta y las baterías guardan el lugar. Arranca con la dificultad del final de Cima de los edificios. Suma trepadores, cintas, prensas, láseres, vigías, guardias, interruptores con compuertas y, al final, un escape en cuatro corridas con el derrumbe detrás. De lo que hay en las cápsulas no se dice nada.
- **Transporte (`rigs/`):** cuatro cosas que mueven a b10s, en el editor bajo "Transporte". **Trenes** (se viaja en el techo; en la avenida son el colectivo 10; siempre salen de un túnel y se meten en otro: el bloque macizo más cercano a cada punta de su recorrido o el borde del nivel, y si no llegan se estiran solos. Una vía que cruza dos salas se pone una sola vez, en la primera), **contrapesos** (la cabina que se pisa baja y la otra sube; sola, es una soga de ropa, un tanque o una góndola que cede), **tubos de correo** (una boca traga y la otra dispara) y **veleta** (el viento de costado cambia de lado, y ella gira antes).
- **Variantes por lugar:** en la Cima el láser es un rayo que marca el piso antes de caer; en Avenida y Edificios la prensa es una persiana; en la ciudad la senda es una planta de holograma, y la que no tiene borde no sostiene. Una senda con circuito no anda hasta que un cristal le da corriente. Un láser puede barrer de costado.
- **Rosa es lo que lastima:** también las chispas de los cables, en todos los capítulos.
- **Bosque (98 a 109):** la luz vuelve a gastarse. Suma hongos que rebotan y máquinas dormidas que se despiertan con la luz fuerte. En el 108 el guardián de la nave persigue a b10s: corre, trepa detrás y pega por adelante, hasta que un abismo lo frena. El 109 termina en la máquina que destapa el cielo, rota: hay que encontrar tres piezas, tres cristales y tres pulsadores. La salida está debajo y no anda hasta que queda entera.
- **Agua (21 a 28):** hasta la rodilla se camina normal; hasta el pecho frena y se salta menos; con la cabeza tapada la luz de b10s se va en dos segundos (`HOLDS`) y vuelve al salir. La superficie se ve siempre, y donde tapa lleva puntitos rosas. Mojado, todo pesa un poco más y cuesta trepar. Las válvulas llenan o vacían piletas y cortan cascadas por unos segundos (`hold` en el interruptor; los puntos sobre b10s muestran cuánto falta) y vuelven a cero si b10s se apaga. El agua de color está contaminada: con solo tocarla se va la luz (`TAINTED`), y tapado se suman las dos cosas; viene de las cápsulas que descarta la ciudad de arriba. Las cascadas empujan para abajo y no dejan agarrarse: se cruzan con el estallido o cuando se cortan. Las tablas suben y bajan con el agua y se hunden con b10s arriba: medio segundo en seco, y al segundo y medio lo tapa (`dipOf`); libres, vuelven a flotar. `npm run validar` avisa si alguna pileta, en su punto más alto, no tiene paredes que la contengan. Un cable en el agua le da corriente por momentos, con aviso rosa. En una inundación el agua sube sola y se apura si b10s le saca mucha ventaja; al volver a un farol le deja aire. En la Ciénaga (60) el fondo sigue siendo de pinches.
- **Vida artificial:** la ciudad no crece, trabaja. Barredores, reparadores, cámaras, fibra óptica y hologramas de lo que ya no está aparecen solos según el tema y reaccionan al robot. No cuentan como vida, porque no lo son.
- **Circuitos y raíces:** el piso guarda el calor de cada paso y cada salto manda un pulso que despierta a las máquinas que toca.
- **Paredes lisas:** en la ciudad y el bosque, las paredes que brillan no se trepan. Quedan con agarre los pozos (dos paredes enfrentadas) y el borde de arriba de cada paredón. Las pone solo `grip.ts` en las salas del juego; en el editor está el bloque liso.
- **Árboles sin sol:** en la ciudad no hay sol hace siglos. Árboles, arbolitos y ramas están secos, o mutaron para vivir de otra luz. El pasto, los brotes y los helechos crecen solo donde b10s los despierta. El bosque creció con luz propia.
- **Entorno vivo:** el pasto brota al paso del robot, se contagia y se abre al caminar adentro; flores, hongos, campanas, ramas y árboles están quietos y solo se mueven si el robot los toca (`touch.ts`); lianas, cadenas y cables se hamacan; las ramas del bosque ceden; las hojas vuelan y los pajaritos se espantan. Las máquinas también mueven el aire. Es solo dibujo y sonido: no cambia ningún salto.
- **El despertar:** el juego empieza adentro del nivel 1. Una cápsula se abre, b10s cae dormido y derrama luz; cada planta cercana recibe su gota, brota y se inclina hacia él; los bichitos se acercan, lo despiertan y se asustan. Lo que despierta ahí ya cuenta como vida. Se saltea con salto o un toque y no se repite al reiniciar el nivel.
- **Ramas que ceden:** las que salen de las paredes se pisan, pero aguantan menos de un segundo; después vuelven (`nature/branches.ts`). Donde la pared es lisa, no crece ninguna que regale un atajo.
- **Lo rígido no se dobla:** semáforos, autos, carteles y máquinas quedan firmes. Pasar corriendo les saca chispas u óxido; tres pasadas, un estallido o una caída encima les arrancan una parte, que queda en el piso y se puede patear. De qué está hecha cada cosa y qué pierde está en `TOUGH` (`decor/damage.ts`); los golpes, en `nature/knocks.ts`.
- **b10s tiene carácter:** quieto un rato, mira lo que tiene cerca (árboles, luces, escombros, flores, animales), estira el brazo para que se pose una mariposa o una polilla, deja que otra le suba a la cabeza, tararea, se sienta y se duerme. Los animales se le acercan si no los asusta. Todo se corta apenas se aprieta una tecla.
- **D33:** un robot volador que cuenta cosas. No sigue a b10s: se lo encuentra casi en cada nivel haciendo algo distinto (contando, sentado, dormido), saluda, dice una frase o ninguna y sigue viaje. En el nivel 97 está atrapado: se lo suelta quedándose al lado casi un segundo, con el derrumbe atrás. En el bosque aparece solo si está libre. Vale lo que pasó la última vez que se terminó el 97.
- **El juntador y la operadora:** él ordena los escombros (6, 11 y 37) y no le presta atención a nadie; si b10s se le cruza, lo limpia y sigue. Ella vigila la ciudad desde su consola (47, 50 y 53): ve a b10s por la pantalla y no avisa. Hablan solos, se extrañan sin saber qué es eso y nunca se cruzan. Cada uno lleva en el pecho una luz del color del otro, y laten a la vez.
- **Luciérnagas:** las que faltan tienen un halo, sueltan polvo de luz y destellan en cruz. Con b10s cerca, laten más rápido y le mandan chispas; él hace un sonido la primera vez. Las que ya se juntaron en otra partida se ven también, más tranquilas. Es solo dibujo (`fireflyGlow.ts`): no alumbra ni despierta plantas. Ese verde no se usa para el polvo de los escombros.
- **Botones táctiles:** miden una parte fija del lado corto del teléfono (`touchLayout` en `ui.ts`), con tope para no tapar el juego en pantallas muy bajas. No dependen de `devicePixelRatio`, que en Android cambia con el zoom.
- **Carteles:** se abren solos la primera vez y quedan lo que se tarda en leerlos, aunque b10s se mueva. Después, quieto al lado y con el botón de luz, se releen (también lo que dijo un robot). La lucecita celeste avisa dónde sirve.
- **Sonido:** lo que ayuda a jugar suena siempre; lo que acompaña (hojas, vigas, bichos) va más bajo y espera su turno. Los descansos están en `src/audio/manners.ts`. Pasto, brotes, helechos, enredaderas, flores y corales se encienden en silencio (`HUSHED` en `life.ts`). Opciones > Ambiente apaga todo lo que acompaña.
- **Laptop:** hay una por nivel, cerca de un farol. Se enciende con el botón de luz y muestra la bitácora: lo que falta en ese nivel, los bichos, robots y momentos que b10s fue viendo, los carteles leídos y las memorias. Un aviso chico bajo la barra de luz dice cuando se anota algo nuevo.
- **Memorias:** mini juegos con D33 de protagonista, con guion de Hector, una por disco (niveles 5, 10, 18, 31, 47, 51, 62, 80, 96 y 109). Hechas las ocho primeras; faltan la 9 y la 10. En orden: `parcels` (reparto con peso), `launch` (subir con la nena y el despegue), `remedy` (contrarreloj hasta la farmacia), `raid` (avance solo entre explosiones; el golpe final no se esquiva), `flood` (vuelo a tramos, el agua sube), `chase` (velocidad), `factory` (sigilo: apagar la luz) y `rescue` (la cápsula de b10s, que se pierde donde empieza el nivel 1). Nunca se dice si D33 es de la nena o de su mamá, ni que ella murió. Perder es acordarse mal: "No. No fue así." y se retoma un poco antes (`flight/retake.ts`). Lo que comparten está en `town/` (fachadas, calle, gente, la ciudad aérea) y en `war/` (peligros con aviso rosa, robots, naves, la cápsula). Las que faltan se encuentran igual, y la laptop avisa que todavía no las puede leer. Para sumar una: su archivo con `create`, sus textos en `texts.ts` y su renglón en `index.ts`. Las diez versiones descartadas están en el commit `c389ec1`.
- **Edificios de las memorias:** en `town/`. Un edificio es un `paint` (color) y un `made` (material: ladrillo, revoque, panel, vidrio, déco o galpón); de ahí salen pared (`walls.ts`), ventanas (`windows.ts`), remate, murales y escaleras (`details.ts`), locales (`shops.ts`) y ruina (`ruin.ts`). `styleAt(i)` reparte estilos en una cuadra larga. Los de lejos y las ciudades aéreas usan las nueve siluetas de `shapes.ts`; las filas del horizonte (`drawRow`) se repiten sin costura. La fábrica se arma por tramos en `factory/hall.ts` y el cráter por capas en `flood/strata.ts`. Nada de esto toca los choques.
- **Vuelo de D33:** `src/game/memories/flight/`, compartido por todas: `body.ts` (choques), `flyer.ts` (inercia y carga colgando de un cable, con peso), `camera.ts` (mapas más grandes que la pantalla, fondo y luz). Con `flies: true`, en el teléfono toda la pantalla es la palanca; `button` suma un botón redondo.
- **Escondites (`vaults.ts`):** cada disco está en un lugar cavado en el nivel ya armado, con la mecánica de su capítulo, algo que lastima en el medio y, al final, un cuarto con algunas cosas. Cavar no corre nada de lo que ya estaba: si hace falta lugar, el mapa crece para abajo. El disco se escucha desde unas 24 casillas y con cada pitido salen unos puntos de b10s hacia donde está. `npm run validar` comprueba que se llegue y que se pueda volver.
- **Arte de las memorias:** el lugar se arma con `createSet` (`set.ts`), que es una sala de verdad: mismos temas, suelos, adornos y luz en bandas que los niveles. Lo que se dibuja aparte usa `PAL` y los biseles de `forge.ts`; hablan con los globos de los personajes. La gente se arma con `person` (`kit.ts`), y los pasos de una escena, con `createBeats` (`beats.ts`).
- **Cintas:** quince cintas de música escondidas (`TAPES_AT` en `places.ts`), con los temas que no quedaron en el juego. No suenan: brillan apenas. Se escuchan en la laptop, pestaña Cintas, desde el menú de inicio o desde Opciones > Cinta. La que se deja puesta sigue sonando en los niveles; en las escenas vuelve la música de la historia. Se guardan en `save.tapes`, y la que quedó puesta en `save.tape`.
- **Logros:** veinte, en `achievements/list.ts`. Salen de la partida guardada, así que lo ya jugado cuenta. Los que adelantan la historia no dicen su nombre hasta ganarlos. Se miran desde el inicio (aparecen con el primero) o en la laptop. No hay por final, por velocidad ni por no caerse. Para sumar uno alcanza con una línea en `ACHIEVEMENTS`.
- **Personajes y carteles:** robots que siguen con lo suyo y cuentan algo al pasar, sin frenar el juego, y carteles que quedan anotados al leerlos. Lo que dicen puede depender de las luciérnagas, los carteles leídos o D33.
- **Finales:** según si D33 está libre y si están todas las luciérnagas (tres por nivel). La tabla está en `finale/outcome.ts`.
- **Descanso:** al lado de un farol encendido la luz no baja, se recarga. Con un bichito posado baja al 30 % de lo normal. Así se lo puede ver quieto en las etapas donde la luz se gasta.
- **Vestuario:** doce apariencias que se abren con luciérnagas, vida descubierta, niveles perfectos y finales de capítulo. No cambian la física. Se calculan desde la partida guardada, así que lo ya jugado cuenta. Cada una tiene su efecto propio: el color y el ritmo de su luz, luces chicas que la acompañan (sin agrandar el alcance, y la vida despierta con la luz de siempre), lo que suelta al moverse (escamas de óxido, burbujas, monedas, estrellas) y un brillo sobre el cuerpo que se ve a oscuras; en el vestuario se ven en grande. Con poca luz todas vuelven a las chispas rosadas del aviso.
- **Restos del mundo anterior:** excavadoras, robots caídos, generadores, expendedoras, pantallas y neones rotos en los niveles 1 a 44. Los pone solo `placeRemains.ts`, detrás de todo: no se pisan, no tapan y su luz no despierta vida.
- **El rosa lastima:** todo lo que daña tiene rosa o rojo; nada inofensivo los usa.
- **Balizas:** una luz ámbar muy tenue marca el borde donde se cae después de un hueco.
- **Faroles que enseñan:** cada farol, al encenderse, dice algo sobre el tramo que sigue. Si caés tres veces en el mismo tramo, el consejo vuelve a aparecer.

### Cómo enseña cada nivel

La primera sala presenta la idea, la segunda la practica y, después del farol, vuelve con una vuelta más. El último nivel de cada capítulo es el examen y usa salas propias: ninguna sala se repite en dos niveles.

Para probar: `?nivel=N` abre un nivel, `?escena=city` o `forest` muestra una escena de paso, `?final=gift`, `shared`, `alone` o `fallen` muestra un final (solo `?final`, el que toca según la partida), `?memoria=N` abre una memoria, `?tactil` fuerza los controles táctiles. Los atajos están en `shortcuts.ts`.

## Editor de niveles

Está en `editor.html` (con `npm run dev`: http://localhost:8080/editor.html). Se maneja con mouse y teclado; el botón `?` muestra los atajos.

**Guardar** (Ctrl+S) deja el nivel en el juego de ese navegador: si tiene lugar asignado reemplaza a ese nivel, y si no, entra al final en Niveles > Nuevos. Lo que se edita después es un borrador hasta volver a guardar. En el juego, Opciones > Mis niveles alterna entre los propios y los originales. Para que lo jueguen todos, Exportar baja `customLevels.json`, que va en `src/game/`. Lo lee `src/game/localLevels.ts`.

- **Qué se puede poner:** todo lo que tiene el juego: bloques, mecánicas, enemigos, cápsulas, vida, decoración de las tres etapas, efectos y las salas ya dibujadas del juego para pegarlas enteras.
- **Probar** abre el juego de verdad con ese nivel, desde el inicio, desde un farol o desde una casilla (tecla `O`). **Comprobar** lo juega solo y marca los tramos y luciérnagas que no se alcanzan.
- **Borradores:** se guardan solos en el navegador. En Niveles se abre una copia de cualquiera del juego.
- **Aspecto:** en el panel Nivel se elige uno de los ocho lugares, uno de los 17 fondos, la música y, si se quiere, la velocidad de algo que persigue: un derrumbe o el robot gigante, con sus puñetazos y las zonas donde trepa o se cae.
- **Llevarlo al juego:** en el panel Nivel se elige el lugar (reemplazar a uno o ir al final como nuevo) y en Exportar sale `customLevels.json`, que va en `src/game/`. Con `npm run dev` hay un botón que lo guarda ahí directo. Después: `npm run validar` y `npm run build:docs`.

Los niveles nuevos aparecen en un capítulo aparte, "Nuevos", después del final. Los enemigos dependen solo del reloj del nivel, como las chapas: siempre se les puede aprender el ritmo.

### Sumar un elemento

La única lista es `src/game/elements.ts` (cosas) y `src/game/tiles.ts` (casillas). De ahí salen la paleta, el panel de propiedades, las miniaturas, la lectura de archivos y el formato del juego: lo que se agrega ahí aparece solo en el editor.

1. Una línea en `ELEMENTS` con su nombre, grupo y datos (rangos, opciones, textos).
2. Su dibujo o su lógica. Si falta, el proyecto no compila y dice cuál es.
3. `npm run validar -- editor` pone cada elemento en un nivel, lo guarda, lo abre, lo juega y comprueba que todos los niveles pasen por el editor sin cambiar.

Un archivo de nivel viejo o con algo que ya no existe se abre igual, sin eso.


## Editor de textos

Se abre con `?textos` (https://hectoralegrewbb.github.io/iluminary/?textos). Quien lo abrió una vez lo encuentra después en Opciones > Textos; desde la pausa muestra primero los del nivel. Están todos: niveles, faroles, personajes, carteles, memorias, historia, bitácora, cintas, vestuario y menús. Cada uno se ve como sale en el juego, y avisa si no entra, si falta una clave como `{luces}` o si la letra no tiene algún signo.

Los cambios quedan en ese navegador. Para publicarlos, Copiar o Bajar cambios da el contenido de `src/game/texts/customTexts.json` (con `npm run dev` se guarda ahí directo). "Bajar todos los textos" da un archivo para corregir en otro programa e importar.

`src/game/texts/`: `words.ts` (menús y avisos), `catalog.ts` (la lista de todos los textos, cada uno con su `id` y el objeto donde vive) y `store.ts` (qué corrección se aplica). Cada corrección recuerda el texto que reemplaza (`from`) y, si se retocó al publicarla, cómo había venido (`was`): si ese cambió por otro lado, no se aplica y queda aparte. El panel está en `src/texts/`. `npm run validar -- textos` revisa las correcciones. **Un texto nuevo del código va en `words.ts` o en la lista que corresponda**, no suelto, para que se pueda editar.

## Idiomas

El español es el del código. Cada traducción es un archivo en `src/game/texts/lang/` (`en.json`, `pt-BR.json`...) con los mismos `id` del editor de textos; lo que falta se lee en español. Los idiomas del plan, con su nombre y cómo los llama Steam, están en `langs.ts`; cargarlos y elegir cuál va es `language.ts`. En Opciones aparece Idioma (desde el inicio) apenas hay un archivo; la primera vez arranca en el de Steam o del sistema. `?idioma=en` abre uno sin guardarlo y `?idioma=prueba` estira todos los textos para ver qué no entra. La fuente tiene las letras latinas con marcas (À Â Ã Ä Ç Ę Ł Š...); cirílico y CJK todavía no. `npm run validar -- plantilla en` arma el archivo para traducir y `npm run validar -- idiomas` dice cuánto falta y qué letras no tiene la fuente. Detalle en `src/game/texts/lang/README.md`.

## Validar los niveles

`npm run validar` juega todos los niveles sin dibujarlos, con la misma física que el juego, y avisa si un tramo o una luciérnaga no se alcanza, si no hay tres luciérnagas, si el nivel se termina sin usar la idea que enseña (sin contar trepar paredes) o si una sala se repite. `npm run validar -- saltos` mide otra cosa: cuántas veces de 100 le sale cada salto de los niveles 43 y 44 a un jugador torpe, con tiempos al azar.

- `npm run validar -- 12 20`: solo esos niveles.
- `npm run validar -- curva 38 62`: repite el recorrido de cada nivel con errores de persona (aprieta tarde, suelta antes) y cuenta cuántos intentos lleva cada tramo. "Por tramo" es el promedio en escala doble: 1 son unos 2 intentos por tramo, 2 unos 4 y 3 unos 8. Cada salto se prueba 80 veces con la misma suerte, y parado sobre una tabla, un tren o una chapa cuenta como apoyo. Sirve para comparar un nivel con otro. La curva buscada: cada capítulo arranca un poco más abajo de donde terminó el anterior y sube hasta su último nivel, sin niveles que se hundan a la mitad. No mide lo que cuesta leer un patrón ni esperar a un guardia o a un Dormido, así que con láseres, prensas y sigilo se queda corto.
- `npm run validar -- trepar 45 62`: un robot que solo sabe trepar prueba cada pared suelta. Avisa si alguna deja subir más que un salto doble.
- `npm run validar -- textos`: que las correcciones de texto encuentren su original y que la letra del juego tenga todos los signos.
- `npm run validar -- personajes`: que cada personaje tenga piso y esté lejos de trampas y enemigos.
- `npm run validar -- sala ciudad correoUno`: igual, con las paredes lisas de la ciudad y el bosque.
- `npm run validar -- sala resorteIsla`: una sala suelta, con la dificultad (1 a 6), el tramo más largo sin suelo firme y los elementos que exige.

El código está en `src/sim/simulador.ts`, `src/sim/dificultad.ts` (los usa también el editor) y `tools/validar.ts`. No mide si algo se ve o se entiende: eso se prueba jugando.

## Versión de escritorio (Steam)

En `desktop/`, con su propio `package.json`. Es la misma web adentro de Electron, sin internet.

```
cd desktop
npm install
npm start            # compila el juego y lo abre
npm run empaquetar   # deja la carpeta para subir en desktop/salida
```

- El paquete de Windows hay que armarlo en Windows: la conexión con Steam instala una pieza distinta por sistema.
- La partida va a `partida.json`, con el respaldo de la anterior, en `%APPDATA%/Iluminary/partida` (Windows) o `~/.config/Iluminary/partida` (Linux y Steam Deck). Esa carpeta es la que se declara en Steam Cloud.
- F11 o Alt+Enter cambian la pantalla completa; también está en Opciones.
- Para conectar Steam: el App ID en `desktop/steam.json` y la carpeta `redistributable_bin` del SDK de Steamworks en `desktop/steamworks_sdk/` (no se sube al repo). Sin eso el juego anda igual. Los nombres de los logros en Steamworks son los `id` de `src/game/achievements/list.ts`.

## Código

`src/game/`: `game.ts` (estados y bucle), `life.ts` (vida que despierta), `story.ts` (intro y final), `player.ts` (física), `stage.ts` (nivel vivo), `levels.ts` y `plans.ts` (plan de los niveles), `campaign.ts` (capítulos, orden, zonas y escenas), `compose.ts` (une salas dibujadas en texto), `chunks.ts` y `rooms1.ts` a `rooms5.ts` (salas por capítulo) y `rooms6.ts` (la torre), `sketch.ts` y `rooms7.ts` a `rooms12.ts` (salas de la ciudad, el bosque, las cloacas y el final, dibujadas con trazos), `rooms13.ts` a `rooms22.ts`, `plansAdded.ts` y `plansAddedUp.ts` (lo que se suma para Steam: una hoja de salas por capítulo), `gadgets.ts` (lógica de los elementos), `actionLight.ts` y `strongLight.ts` (cuánta luz suelta cada acción), `hazards.ts`, `beacons.ts`, `lighting.ts` (luz en bandas con tramado), `render.ts`, `terrain.ts`, `sprites.ts`, `font.ts`, `ui.ts`, `input.ts`, `fx.ts`, `audio.ts`, `save.ts`, `palette.ts`.

`src/game/levelDoc.ts` es el formato de los niveles del editor; `scene.ts`, el dibujo del nivel que comparten juego y editor; `foes.ts`, los enemigos; `props.ts`, decoración y efectos; `trial.ts`, la prueba desde el editor; `themes/` y `decor/`, el aspecto y la decoración de cada etapa; `tubes.ts`, las cápsulas; `devices.ts`, láseres, interruptores y compuertas; `sentinels.ts`, los Dormidos; `chase.ts`, lo que persigue; `camera.ts` y `screenFit.ts`, la cámara y las dos escalas (mundo y menús); `foeArt.ts` y `foeDraw.ts`, los robots; `automata.ts` y `circuits.ts`, la vida artificial y los circuitos; `structure.ts`, lo que sostiene las plataformas; `themes/backdrops/`, los fondos; `cutscenes.ts`, las escenas de paso.

**Rendimiento:** `display.ts` muestra el juego en lienzos de su tamaño lógico y el navegador los agranda; no volver a pintar uno del tamaño del monitor, que era lo más caro de cada cuadro. `stamps.ts` guarda las formas que se repiten (discos, haces de luz) y `brush.ts` hornea el piso en memoria: solo entiende colores lisos y rectángulos enteros, y si un tema usa otra cosa se hornea como antes, más lento. Para textos que cambian todo el tiempo, `drawTicking` (relojes) y `drawTyped` (lo que se va escribiendo), de `font.ts`.

`src/game/water/`: el agua. `water.ts` (lógica, la misma para el juego y el validador), `waterDraw.ts`, `waterPlay.ts` (salpicones, burbujas y sonido) y `fauna.ts` (los peces). Cuánto pesa está en `player.ts`. Las salas de las cloacas van en `rooms11.ts` y su plan en `plansSewer.ts`.

**Números y id:** el número de un nivel es su lugar en `CHAPTERS` (`campaign.ts`) y puede cambiar; su `id`, no. Con el id se guardan las partidas y se ubican personajes (`script.ts` y `scriptAdded.ts`; las voces, en `voices.ts`), laptops, memorias y cintas (`places.ts`). Para sumar un nivel: su plan en `plansAdded.ts` con un id nuevo (desde el 201) y ese id en su capítulo de `CHAPTERS`. **Zona** es otra cosa: dice con qué música, ambiente y restos va, y un capítulo puede pasar por varias.

`src/game/nature/`: el entorno que responde. `bend.ts` (resortes y ráfagas), `gusts.ts` (el aire que mueven el robot y las máquinas), `meadow.ts` (pasto), `plants.ts` (plantas y bichitos), `hanging.ts` (lo que cuelga, ramas y arbolitos), `beams.ts` (vigas que ceden), `litter.ts` (hojas sueltas), `birds.ts`, `butterflies.ts`, `pull.ts` (cómo se acercan los que vuelan), `wild.ts` (lo que crece solo) y `feedback.ts` (partículas y sonido). Para sumar algo que se mueva alcanza con darle un `bend` y pasarle las ráfagas.

`src/game/cast/`: los personajes. `script.ts` (**lo que dicen**, por nivel, y el hilo de la historia), `flyer.ts` (cómo se mueve D33), `cast.ts` (quién habla y cuándo), `story.ts` (de qué depende cada frase), `talk.ts` (el globo), `flyer.ts` y `flyerArt.ts` (D33), `folkArt.ts` (los robots del mundo), `cage.ts` (el rescate) y `castPlay.ts` (sonido). Para cambiar lo que dicen alcanza con `script.ts`.

`src/game/logbook/`: laptop y bitácora. `entries.ts` (**todas las fichas y sus textos**), `places.ts` (dónde va cada laptop, cada memoria y cada cinta), `tapes.ts` y `tapeDeck.ts` (la cinta en el nivel y su reproductor), `discover.ts` (qué se anota al verlo), `logbookView.ts` (la pantalla), `portrait.ts` (los retratos salen del dibujo del juego). Una ficha nueva se agrega solo en `entries.ts`.

`src/game/workers/`: el juntador y la operadora.

`src/game/crash/`: la caída de la nave. `crash.ts` (tiempos y sonidos), `sky.ts` (la nave se parte y la caída), `landing.ts` (b10s clavado y cómo sale) y `wreck.ts` (los pedazos y las explosiones). Para verla: `?escena=forest&libre=1` o `&libre=0`.

`src/game/giant/`: el guardián, dos manos unidas por extensores a una cabeza que se asoma de a ratos. `giant.ts` (cómo se turnan las manos para correr, trepar y agarrarse, y qué dice), `fists.ts` (los puñetazos, misma lógica en el juego y el validador), `touch.ts` (cuándo te agarra: solo si te toca una mano o la cabeza), `handArt.ts` y `headArt.ts` (los dibujos, hechos con `decor/forge.ts` como toda la chatarra), `giantDraw.ts` y `giantPlay.ts` (temblor y sonido).

`src/game/machine/`: la máquina del cielo. `machineArt.ts` (el dibujo, en el nivel y en el final), `repair.ts` (qué falta y a dónde va) y `repairDraw.ts`.

`src/game/finale/`: los finales, dibujados sobre niveles de verdad con los sprites del juego. `outcome.ts` (cuál toca), `acts.ts` (qué pasa en cada segundo y con qué plano; los tiempos coinciden con `audio/songs/lastLight.ts`), `finaleDraw.ts`, `grounds.ts` (el claro y el pozo, dibujados como salas), `place.ts` (un nivel usado de escenario), `heaven.ts` (la tapa que se abre y el cielo), `memories.ts` y `litPlace.ts` (los lugares por donde baja la luz). `theater.ts` pasa las escenas y `menus.ts` y `menuScreen.ts` tienen los menús.

`src/game/awakening/`: el comienzo. `awakening.ts` (los tiempos y quién hace qué), `pod.ts` (la cápsula), `spill.ts` (la energía que se derrama) y `bugs.ts` (los bichitos). Los tiempos están juntos en `HATCH` y `WAKE`.

`src/game/hero/`: b10s. `suit.ts` (arma las poses desde un dibujo de cabeza, torso y patas), `skins.ts` (las apariencias y qué pide cada una), `wardrobe.ts` y `wardrobeView.ts` (qué está abierto y su pantalla), `mood.ts` (qué hace cuando está quieto), `interests.ts` (qué le llama la atención), `guests.ts` (quién se le posa), `rest.ts` (descanso) y `heroDraw.ts`; `auras.ts` (el efecto propio de cada apariencia) y `auraDraw.ts` (su brillo sobre el cuerpo). Para sumar una apariencia alcanza con una entrada en `SKINS` y su efecto en `AURAS`.

`src/game/decor/`: `forge.ts` (pinceles de metal), `remainsArt.ts` y `remains.ts` (los restos) y `placeRemains.ts` (dónde van, según el capítulo). `avenueArt.ts` y `avenue.ts`: lo de la calle (colectivos acribillados y quemados, parada, puesto, farola, teléfono) y `streetTree.ts` (los árboles, secos o mutados).

`src/game/themes/`: un archivo por lugar (suelo, colores y qué crece) y, en `backdrops/`, su fondo. `src/game/places/mids.ts`: lo que va entre el fondo y las plataformas en cada uno (arcadas del subte, cuartos, andamios). Los adornos del subte, los edificios y la cima están en `decor/subwayArt.ts`, `officeArt.ts` y `roofArt.ts`; `decor/sites.ts` tiene lo que se mueve y alumbra. Qué restos salen solos en cada lugar: `BY_THEME` en `placeRemains.ts`. Los murciélagos y las ranas, en `nature/bats.ts` y `nature/frogs.ts`. Para sumar un lugar: su `ThemeId`, un tema, un fondo y su línea en esas tablas; si falta algo, no compila.

`src/game/street/`: la calle. `street.ts` (sendas y toldos), `tires.ts` (por dónde rueda cada rueda, calculado una vez para que el juego y el validador vean lo mismo), `streetPlay.ts` (sonido y partículas), `streetDraw.ts`, `tireDraw.ts` y `avenueMid.ts` (fachadas y galerías). El tema está en `themes/avenue.ts` y su fondo en `themes/backdrops/avenue.ts`.

`src/game/rigs/`: lo que mueve a b10s. `rigs.ts` (trenes, contrapesos, tubos y veleta; la misma lógica para el juego y el validador), `rigsDraw.ts` y `rigsPlay.ts` (sonido y partículas).

`src/game/achievements/`: `list.ts` (reglas), `tracker.ts` (revisa la partida, avisa y muestra el cartel) e `icon.ts` (dibujos). `src/platform/`: dónde corre el juego. Guardar y avisar logros pasan por ahí: ningún otro archivo toca `localStorage`.

`src/editor/`: `store.ts` (nivel abierto y deshacer), `ops.ts` (pintar, pegar, cambiar tamaño), `tools.ts` (mouse), `viewport.ts` (vista), `panels.ts`, `dialogs.ts`, `report.ts`, `drafts.ts`.

`src/audio/`: todo el sonido por código. `engine.ts` (buses de efectos, música y ambiente con eco y limitador), `sfx.ts` (efectos 8 bits), `ambience.ts` (ambiente de cada zona), `chipSong.ts` (formato de las partituras, explicado arriba del archivo), `chipPlayer.ts` (toca una partitura con un oscilador fijo por voz), `themes.ts` (qué tema va en cada etapa), `songs/` (cloacas, nave, caída, bosque, gigante, final y memorias), `instruments.ts` y `classicVoices.ts` (los instrumentos), `tapes/` (las cintas: una nueva se suma en `TAPES`, al final, y se ubica en `TAPES_AT`) y `music.ts` (qué suena; si hay un archivo en `public/music` anotado en `FILES`, suena ese). Para escuchar un tema solo, con todas sus capas: `?tema=subte`. Los temas propuestos que todavía no están en el juego viven en `tools/escucha/candidates.ts`; `npm run escucha` arma la página para compararlos.

### Música y luz

- La melodía de cada tema es la elegida; cada uno suma una sección nueva para que no canse en capítulos de siete niveles.
- Al despertar el 30% de la vida del nivel entra una segunda voz; con el 70% entran los brillos y el ritmo completo.
- Si la luz del robot baja de la mitad, la música se va tapando con él. Al moverte vuelve.
- Encender vida, faroles, cristales y luciérnagas suena con las notas del acorde que está tocando.
- Al pasar de nivel el tema retoma en la sección siguiente, no arranca siempre del comienzo.
