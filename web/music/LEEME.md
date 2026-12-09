# Música de NES

La versión de DOS solo tiene música en el título y la intro. Estas pistas de
la versión de NES suenan encima del juego (ver `main.js`, sección «música de
NES»). Si falta un fichero, en ese momento suena lo que traiga el juego.

Prioridad, de mayor a menor:

1. **Música que suena dentro del juego.** El sonido de DOS que la dispara no
   se reproduce.

   | Fichero | Cuándo suena |
   |---|---|
   | `doo_dop_deep.mp3` | Radio antigua del salón encendida (sonido 20) |
   | `eddie_van_tentacle.mp3` | Equipo de música del tentáculo verde (sonido 20, sala 20) |
   | `radio_espacial.mp3` | Radio de Ed (sonido 20, sala 21) |
   | `tentaculo.mp3` | Disco en la Victrola (sonido 44) |
   | `arcade.mp3` | Lio de Meteoritos (sonido 11, sala 18) |
   | `fusion_nuclear.mp3` | Alarma del reactor (sonido 59) |
   | `explosion.mp3` | Explosión (sonido 69) |
   | `final.mp3` | Música de los finales (sonido 55) |

2. **Pista propia de la sala.**

   | Fichero | Salas |
   |---|---|
   | `titulo.mp3` | 45 título y selección, 33 intro (calla la música de DOS 56-58) |
   | `dr_fred.mp3` | 2 y 31, laboratorio del Dr. Fred |
   | `mark.mp3` | 40 anuncio y 41 oficina de la editorial |
   | `talk_show.mp3` | 42 plató de televisión |
   | `edsel.mp3` | 32, 46 y 48, el Edsel despega |
   | `arcade.mp3` | 39 récords de Lio de Meteoritos |

3. **`edison.mp3`** en las escenas «Mientras tanto…»: escena en curso (variable
   21 = 200) en una sala donde no está el chaval que controlas, durante más de
   1,5 s.

4. **Tema del chaval** que controlas (`VAR_EGO`): `syd`, `razor`, `dave`,
   `michael`, `bernard`, `wendy`, `jeff`.

`loops.json` indica en segundos dónde empieza y acaba el bucle de cada pista;
las que no aparecen suenan una vez. Las pistas se prepararon desde las
grabaciones originales (estéreo, 320 kbps, dos vueltas y fundido) en mono a
96 kbps, recortadas a una vuelta y con un fundido cruzado de 80 ms en el punto
de vuelta del bucle.
