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
