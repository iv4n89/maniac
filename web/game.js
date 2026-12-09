// Maniac Mansion V2 (DOS) sobre la plantilla web de scumm-rs: lo que main.js
// necesita saber de este juego.
'use strict';

const GAME = {
  id: 'mmv2',
  title: 'Maniac Mansion',
  wasm: 'maniac_web.wasm',
  lastLfl: 53,
  noAutosaveRooms: [45, 33, 50],   // titulo, intro, menu de guardar
  // Mismo formato que antes de separar el motor: valen las exportaciones viejas.
  exportFormat: 'maniac-mansion-v2-partidas',
  exportName: 'maniac-mansion-partidas',
  music: nesMusic(),
};

// --- musica de NES --------------------------------------------------------
// La version de DOS solo tiene musica en el titulo y la intro. Encima del
// juego suena la banda sonora de NES (music/LEEME.md). Prioridad, de mayor
// a menor:
//   1. musica que suena dentro del juego (radio, Victrola, arcade...): sale
//      de los sonidos de DOS que la disparan, que entonces no se reproducen;
//   2. pista propia de la sala (titulo, plato de TV, editorial, Edsel...);
//   3. escenas "Mientras tanto..." sin el chaval actual: tema de los Edison;
//   4. tema del chaval que se controla (VAR_EGO).
function nesMusic() {
  const VAR_EGO = 0;
  const VAR_CURSORSTATE = 21;      // vale 200 durante una escena (o2_cutscene)
  const CUTSCENE_DELAY = 1500;     // ms de escena antes de pasar al tema Edison

  // VAR_EGO -> tema del chaval.
  const KID_TRACK = {
    1: 'syd', 2: 'razor', 3: 'dave', 4: 'michael', 5: 'bernard', 6: 'wendy', 7: 'jeff',
  };
  // Salas con pista propia.
  const ROOM_TRACK = {
    45: 'titulo', 33: 'titulo',              // titulo/seleccion e intro
    2: 'dr_fred', 31: 'dr_fred',             // laboratorio del Dr. Fred
    40: 'mark', 41: 'mark',                  // anuncio y oficina de la editorial
    42: 'talk_show',                         // plato de television
    32: 'edsel', 46: 'edsel', 48: 'edsel',   // el Edsel despega
    39: 'arcade',                            // records de Lio de Meteoritos
  };
  let cutsceneSince = 0;

  return {
    // Musica de DOS de la intro: calla si suena el titulo de NES.
    gameMusic: [56, 57, 58],
    roomTrack: (room) => ROOM_TRACK[room],
    // Sonido de DOS -> pista de NES que lo sustituye (o null si se deja).
    soundTrack(id, room) {
      switch (id) {
        case 20: // radio o equipo de musica encendidos
          if (room === 20) return 'eddie_van_tentacle';
          if (room === 21) return 'radio_espacial';
          return 'doo_dop_deep';
        case 44: return 'tentaculo';                       // disco en la Victrola
        case 11: return room === 18 ? 'arcade' : null;      // Lio de Meteoritos
        case 59: return 'fusion_nuclear';                  // alarma del reactor
        case 69: return 'explosion';
        case 55: return 'final';
        default: return null;
      }
    },
    track(g) {
      const ego = g.var(VAR_EGO);
      const meanwhile = g.var(VAR_CURSORSTATE) === 200 && g.actorRoom(ego) !== g.room;
      if (!meanwhile) cutsceneSince = 0;
      else if (cutsceneSince === 0) cutsceneSince = performance.now();
      if (meanwhile && performance.now() - cutsceneSince >= CUTSCENE_DELAY && g.available('edison')) {
        return 'edison';
      }
      return KID_TRACK[ego];
    },
  };
}
