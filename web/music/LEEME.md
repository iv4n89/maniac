# Música de NES

Pistas en MP3 que suenan encima del juego (ver `main.js`, sección «música de
NES»). Si falta un fichero, en ese momento suena lo que traiga la versión de
DOS.

| Fichero | Cuándo suena |
|---|---|
| `titulo.mp3` | Título, selección de chavales e intro |
| `dave.mp3` | Controlando a Dave |
| `bernard.mp3` | Controlando a Bernard |
| `michael.mp3` | Controlando a Michael |
| `wendy.mp3` | Controlando a Wendy |
| `jeff.mp3` | Controlando a Jeff |
| `razor.mp3` | Controlando a Razor |
| `syd.mp3` | Controlando a Syd |

Cada pista se repite en bucle. Lo ideal es que sea una sola vuelta sin
fundido. Si trae introducción o fundido, `loops.json` (opcional) indica en
segundos dónde empieza y acaba el bucle:

```json
{ "dave": [2.5, 61.0], "titulo": [0, 45.2] }
```
