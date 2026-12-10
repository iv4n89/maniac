//! Maniac Mansion V2 (SCUMM v2, DOS) en el navegador.
//!
//! El motor es scumm-rs (crate scumm-v2); aqui solo esta lo propio de este
//! juego: el titulo, los chavales, los nombres de las salas y los avisos de
//! callejon sin salida. El resto del port es web/game.js (datos, musica de
//! NES) y la plantilla web del motor (ver build.sh).

use scumm_v2::object::K_OBJECT_STATE_INTRINSIC as INTRINSIC;
use scumm_v2::{DeadEnd, Engine, GameProfile, Language};

static PROFILE: GameProfile = GameProfile {
    language: Language::Spanish,
    title: "MANIAC MANSION",
    party_label: "Chavales",
    party: &KIDS,
    room_name,
    dead_ends: DEAD_ENDS,
    on_start_script,
    on_stop_script,
};

scumm_v2::game!(PROFILE);

/// Actores de los chavales (VAR_EGO toma estos valores).
const KIDS: [u8; 7] = [1, 2, 3, 4, 5, 6, 7];

/// Nombres de las salas que se conocen con seguridad; el resto se muestra
/// como "sala N".
fn room_name(room: i32) -> Option<&'static str> {
    Some(match room {
        1 => "delante de la casa",
        7 => "cocina",
        8 => "sotano",
        10 => "vestibulo",
        14 => "estudio de pintura",
        16 => "garaje",
        17 => "sala de musica",
        18 => "sala de juegos",
        20 => "cuarto del Tentaculo Verde",
        23 => "cuarto oscuro",
        27 => "planta come-personas",
        28 => "observatorio",
        36 => "despensa",
        37 => "comedor",
        44 => "calle",
        _ => return None,
    })
}

// --- callejones sin salida ---------------------------------------------------
// Solo hay reglas comprobadas en el juego; para añadir una, mira con un
// volcado de `objs.owner` / `objs.state` que cambia al cometer el error y al
// hacerlo bien.

/// Dueño que pone el juego a un objeto gastado (ni en la sala ni en el
/// inventario de nadie).
const OWNER_USED_UP: u8 = 14;

const OBJ_PAINT_REMOVER: i32 = 200; // aguarras
const OBJ_PAINT_BLOTCH: i32 = 101; // mancha de pintura (sala 27)
const OBJ_TOOLS: i32 = 152; // herramientas (maletero del Edsel)
const OBJ_WIRES: i32 = 225; // cables electricos (sala 15)
/// Objetos sin nombre de la sala 16 que el juego enciende al despegar el
/// Edsel (el garaje pasa a ser el crater, sala 52).
const OBJ_EDSEL_GONE: [i32; 2] = [134, 186];

/// El aguarras solo sirve una vez y hace falta para destapar la puerta tras
/// la mancha de pintura: sin ella no se arreglan los cables, no hay luz en
/// la sala de juegos y no se consigue el codigo del laboratorio.
fn paint_remover_wasted(e: &Engine) -> bool {
    e.objs.get_owner(OBJ_PAINT_REMOVER) == OWNER_USED_UP && e.objs.get_state(OBJ_PAINT_BLOTCH) == 0
}

/// Las herramientas del maletero hacen falta para arreglar los cables
/// (sin luz no hay codigo del laboratorio). Si el Edsel despega con ellas
/// dentro y los cables siguen rotos, ya no se pueden recuperar. El guion de
/// los cables les enciende el estado intrinseco al arreglarlos.
fn edsel_left_with_tools(e: &Engine) -> bool {
    let gone = OBJ_EDSEL_GONE.iter().any(|&o| e.objs.get_state(o) & INTRINSIC != 0);
    gone && !KIDS.contains(&e.objs.get_owner(OBJ_TOOLS)) && e.objs.get_state(OBJ_WIRES) & INTRINSIC == 0
}

const DEAD_ENDS: &[DeadEnd] = &[
    DeadEnd {
        text: &[
            "Se ha gastado el aguarras y la mancha",
            "de pintura sigue ahi: ya no se puede",
            "terminar la partida.",
        ],
        check: paint_remover_wasted,
    },
    DeadEnd {
        text: &[
            "El coche ha despegado con las",
            "herramientas en el maletero y sin",
            "ellas no se arreglan los cables: ya no",
            "se puede terminar la partida.",
        ],
        check: edsel_left_with_tools,
    },
];

// --- fallos del juego original ----------------------------------------------
// Los mismos arreglos que trae ScummVM para Maniac Mansion (script_v2.cpp,
// MM_SCRIPT(n) = n + 5 en v1/v2). Sin ellos la partida puede quedar atascada.

/// Ted va a abrir la puerta (timbre).
const SCR_TED_DOORBELL: i32 = 87;
/// Captura y encierro en la mazmorra.
const SCR_CAPTURE: [i32; 2] = [88, 89];
/// Escena del tentaculo morado persiguiendo a Sandy en el laboratorio.
const SCR_LAB_CHASE: i32 = 155;
/// Variable que vale 1 cuando ya se ha asaltado el laboratorio.
const VAR_LAB_STORMED: usize = 120;
/// Guion del doctor Fred que corta la luz para reparar el Zom-B-Matic.
const SCR_POWER_OFF: i32 = 143;
/// Guion que lo para al entrar en la sala 4.
const SCR_ROOM4_STOPPER: i32 = 163;
/// Automaticos del sotano (sala 8); intrinseco = luz cortada.
const OBJ_BREAKERS: i32 = 157;
const ROOM_4: usize = 4;
/// Sala 26: su guion de salida no debe parar el 116 camino de la mazmorra.
const ROOM_26: usize = 26;
const SCR_116: i32 = 116;

fn on_start_script(e: &mut Engine, script: i32) -> bool {
    // Si suena el timbre (p. ej. el paquete) mientras Ted te captura, va a
    // abrir y te deja solo a medias de encerrarte. Ted ignora el timbre.
    if script == SCR_TED_DOORBELL && SCR_CAPTURE.iter().any(|&s| e.is_script_running(s)) {
        return false;
    }
    // ScummVM #4556: el tentaculo morado vuelve al laboratorio ya asaltado
    // y se queda alli para siempre.
    if script == SCR_LAB_CHASE && e.vars.read(VAR_LAB_STORMED) == 1 {
        return false;
    }
    true
}

fn on_stop_script(e: &mut Engine, script: i32) -> bool {
    // ScummVM #4112: entrar en la sala 4 mientras el doctor tiene la luz
    // cortada para el guion que la vuelve a dar, y la casa se queda sin luz
    // para siempre. Se da la luz aqui.
    if e.room == ROOM_4
        && script == SCR_POWER_OFF
        && e.is_script_running(SCR_POWER_OFF)
        && e.current_script() == SCR_ROOM4_STOPPER
    {
        let st = e.objs.get_state(OBJ_BREAKERS);
        e.objs.put_state(OBJ_BREAKERS, st & !INTRINSIC);
    }
    // ScummVM #1529: la salida de la sala 26 no para el guion 116 cuando te
    // llevan a la mazmorra.
    if e.room == ROOM_26
        && e.current_script() == scumm_v2::support::SCRIPT_NUM_EXCD
        && script == SCR_116
        && e.is_script_running(SCR_CAPTURE[1])
    {
        return false;
    }
    true
}
