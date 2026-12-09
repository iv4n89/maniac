# Maniac Mansion en el navegador

Port de *Maniac Mansion* (versión mejorada V2 para DOS/EGA, datos en español)
a Rust/WebAssembly. Se juega en el navegador con ratón, teclado o pantalla
táctil.

El motor es una traducción a Rust del intérprete SCUMM v2 de
[ScummVM](https://www.scummvm.org/), por eso el proyecto tiene licencia
GPL-2.0-or-later (ver `LICENSE`).

## Estructura

| Ruta | Contenido |
|---|---|
| `web/src/` | Motor: intérprete de guiones, salas, objetos, actores, texto, entrada, render, sonido y guardado |
| `web/ports/` | Crates independientes con sus propias pruebas: `charset` (fuente), `costume` (disfraces), `objimage` (imágenes de objeto), `actor` (cajas y caminar), `sound` (altavoz y PCjr) |
| `web/index.html`, `web/main.js` | Página y pegamento con WebAudio, entrada y `localStorage`, sin dependencias |
| `web/src/menu.rs`, `web/src/layout.rs`, `web/src/kids.rs`, `web/src/hotspots.rs`, `web/src/deadends.rs`, `web/src/rewind.rs` | Mejoras que no están en el original: menú y ayuda dentro del juego, pantalla alta, panel de chavales, ayudas de teclado, avisos de callejón sin salida y máquina del tiempo |
| `web/crt.js` | Presentación con WebGL (píxeles cuadrados, alto variable) y efecto CRT opcional |
| `web/data/` | Ficheros `.LFL` del juego que sirve la web |
| `web/music/` | Música de NES opcional que sustituye a la de DOS (ver `LEEME.md`) |
| `gamedata/` | Copia original de los datos (no se modifica) |
| `tools/play.mjs` | Ejecuta el motor en Node con una secuencia de acciones y saca capturas |
| `tools/opcodes_v2_reference.md` | Referencia de opcodes v2 transcrita de ScummVM |

## El port de SCUMM

Los crates de `web/ports/` no dependen del juego, del navegador ni entre sí:
cada uno porta una parte de ScummVM a Rust puro sin dependencias externas y
tiene pruebas contra datos reales.

* `charset`: fuente de v2 (con los glifos de la versión española).
* `objimage`: bitmaps de sala y objeto y su zplane.
* `costume`: cargador y renderizador clásico de disfraces (v1/v2).
* `actor`: cajas de paseo, rutas, movimiento y animación de actores.
* `sound`: altavoz de PC y PCjr, generan PCM.

`web/src/` es el intérprete SCUMM v2 (máquina virtual, opcodes, salas,
objetos, actores, texto, entrada, render y guardado). Solo `lib.rs`
contiene los exports para wasm; el resto es Rust sin dependencias de
plataforma.

## Compilar y probar

Hace falta Rust con el objetivo `wasm32-unknown-unknown`
(`rustup target add wasm32-unknown-unknown`).

```sh
cd web
./build.sh                       # genera web/dist/
python3 -m http.server -d dist   # y abrir http://localhost:8000
```

`?sala=N` en la URL arranca directamente en la sala `N` (depuración).

Pruebas de los crates: `cargo test` dentro de cada carpeta de `web/ports/`.

`tools/play.mjs` reproduce partidas sin navegador:

```sh
node tools/play.mjs gamedata f:500 c:80,118 f:30 png:/tmp/sel.png s
```

Acciones: `f:N` avanza N ticks (60 por segundo), `c:X,Y` clic, `r:X,Y` clic
derecho, `m:X,Y` mover el ratón, `k:CÓDIGO` tecla, `png:RUTA` captura,
`s` estado, `sv:N`/`ld:N` guardar/cargar hueco, `h` crc del fotograma,
`new` partida nueva.

## Controles

La página es solo el juego: no hay barra de botones. Todo lo demás está en un
menú dibujado por el motor con la fuente y los colores del juego
(`web/src/menu.rs`). Se abre con el icono `≡` de la esquina superior derecha,
con `Esc` cuando no hay escena que saltar o, en pantalla alta, con el botón
«Menu» de abajo. Mientras está abierto, el juego se detiene.

* Clic en un verbo y luego en un objeto: compone la frase. Un segundo clic en
  el objeto (o en la línea de frase) la ejecuta, como en el original.
* En pantalla táctil, el clic se hace al soltar y una pulsación larga es el
  botón derecho.
* El menú tiene: saltar escena, guardar o cargar (el menú del propio juego),
  volver atrás, chavales (dónde está cada uno y qué lleva), velocidad x4,
  sonido, música, efecto CRT, exportar e importar partidas, ayuda de teclado
  y partida nueva (pide confirmación).
* «Volver atrás» (en el menú, el botón «Atras» de la pantalla alta o la
  tecla `Retroceso`) abre un deslizador para retroceder hasta 20 segundos:
  el motor guarda una instantánea por segundo y, al moverlo, la sala enseña
  ese momento. «Volver aqui» (o `Enter`) se queda en él y «Cancelar» (o
  `Esc`) vuelve a donde estabas. Con teclado, `←` / `→` lo mueven.
* Si haces algo que deja la partida sin solución, sale un aviso al acabar la
  escena. Por ahora hay dos casos comprobados en el juego: gastar el aguarrás
  fuera de la mancha de pintura y que el coche despegue con las herramientas
  en el maletero sin haber arreglado los cables. Las reglas están en
  `web/src/deadends.rs`.

**Pantalla alta.** Si la pantalla es más estrecha que 16:10 (un móvil cuadrado,
una tableta 4:3, un móvil en vertical), la sala no puede crecer porque ya
ocupa todo el ancho, así que el alto que sobra se usa abajo
(`web/src/layout.rs`): los verbos se separan (más fáciles de tocar), el
inventario muestra hasta 4 filas (8 objetos) y al pie hay botones rápidos:
«Menu», «Atras» y «Rapido x4».

**Teclado** (`F1` o el `?` de la esquina enseñan esta lista):

* `q w e r t` / `a s d f g` / `z x c v b` eligen los verbos por posición,
  `i o k l` los objetos del inventario y `u` / `j` lo desplazan (son las
  teclas del original). Mantén `Mayús` para verlas en pantalla.
* `Tab` / `Mayús+Tab` recorren lo que se puede tocar en la sala (recuadro y
  nombre) y `Enter` hace clic ahí: se puede jugar sin ratón.
* `Ctrl` mantenido acelera el juego 4x.
* `Esc` salta las escenas o abre el menú; `Espacio` pausa.
* `F5` abre el menú de guardar/cargar del propio juego; `F8` reinicia.

Las partidas se guardan en el `localStorage` del navegador. Además hay un
autoguardado (al ocultar o cerrar la página y cada minuto) y al abrir la web
se continúa desde él; «Nueva partida» lo descarta. El formato guarda el estado
completo (guiones en curso, escenas, texto, actores y sonidos), así que una
partida cargada continúa exactamente donde se guardó. «Exportar» descarga un
archivo con todas y «Importar» las recupera, para pasarlas de un dispositivo a
otro.

## Datos del juego

Los `.LFL` son propiedad de sus titulares (Lucasfilm Games / LucasArts). Se
incluyen en el repositorio para poder servir la versión web.
