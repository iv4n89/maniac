// Juega una secuencia de acciones contra el modulo WASM en Node.
//
// Uso: node tools/play.mjs <dir_gamedata> <accion>...
//   f:N          ejecuta N ticks de 1/60 s
//   c:X,Y        clic izquierdo en (X, Y) de pantalla 320x200
//   r:X,Y        clic derecho
//   m:X,Y        mueve el cursor
//   k:CODE       tecla (27 = ESC, o un caracter: k:a)
//   png:RUTA     guarda una captura x2
//   s            imprime el estado
// Variable WASM=ruta para usar otro modulo.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const [gamedata, ...actions] = process.argv.slice(2);
const wasmPath = process.env.WASM
  || new URL('../web/target/wasm32-unknown-unknown/release/maniac_web.wasm', import.meta.url);
const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
const ex = instance.exports;

for (let n = 0; n <= 53; n++) {
  const bytes = new Uint8Array(readFileSync(gamedata + '/' + String(n).padStart(2, '0') + '.LFL'));
  const ptr = ex.mm_alloc(bytes.length);
  new Uint8Array(ex.memory.buffer, ptr, bytes.length).set(bytes);
  if (ex.mm_load_lfl(n) !== 0) throw new Error('mm_load_lfl ' + n);
}
if (ex.mm_init() !== 0) throw new Error('mm_init');
ex.mm_start_game();

let tick = 0;
const VARS = { CAMX: 2, TNEXT: 25, CHARCNT: 7, EGO: 0, ROOM: 4, HAVE_MSG: 3, CURSOR: 21, CLICK_AREA: 32, SENT_VERB: 26, SENT_OBJ1: 27 };
function state() {
  const v = Object.entries(VARS).map(([n, i]) => n + '=' + ex.mm_var(i)).join(' ');
  console.log(`[t=${tick}] sala=${ex.mm_current_room()} guiones=${ex.mm_live_scripts()} ${v}`);
  const ego = ex.mm_var(0);
  if (ex.mm_actor_box) console.log(`  ego ${ego}: pos=${ex.mm_actor_x(ego)},${ex.mm_actor_y(ego)} caja=${ex.mm_actor_box(ego)}`);
}

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ -1) >>> 0;
}
function chunk(tag, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(tag), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(out) {
  const W = 320, H = 200, S = 2;
  const ptr = ex.mm_render();  // puede hacer crecer la memoria: leerla despues
  const rgba = new Uint8Array(ex.memory.buffer, ptr, W * H * 4);
  const row = W * S * 4 + 1;
  const raw = Buffer.alloc(row * H * S);
  for (let y = 0; y < H * S; y++) {
    for (let x = 0; x < W * S; x++) {
      const s = ((y / S | 0) * W + (x / S | 0)) * 4;
      raw.set(rgba.subarray(s, s + 4), y * row + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W * S, 0); ihdr.writeUInt32BE(H * S, 4); ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(out, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
  console.log('escrito ' + out);
}

for (const a of actions) {
  const [cmd, arg = ''] = a.split(/:(.*)/s);
  const [x, y] = arg.split(',').map(Number);
  switch (cmd) {
    case 'f': for (let i = 0; i < Number(arg); i++) { ex.mm_tick(); tick++; } break;
    case 'c': ex.mm_mouse_down(x, y, 1); ex.mm_mouse_up(x, y, 1); break;
    case 'r': ex.mm_mouse_down(x, y, 2); ex.mm_mouse_up(x, y, 2); break;
    case 'm': ex.mm_mouse_move(x, y); break;
    case 'k': ex.mm_key(/^\d+$/.test(arg) ? Number(arg) : arg.charCodeAt(0)); break;
    case 'png': png(arg); break;
    case 's': state(); break;
    case 'new': ex.mm_start_game(); break;
    case 'room': ex.mm_start_room(Number(arg)); break;
    case 'tab': ex.mm_hotspot(Number(arg || 1)); break;
    case 'enter': console.log('enter', ex.mm_hotspot_click() ? 'clic' : 'sin objetivo'); break;
    case 'hints': ex.mm_key_hints(Number(arg)); break;
    case 'sv': console.log('guardar', arg, ex.mm_save_state(Number(arg)) === 0 ? 'ok' : 'FALLO'); break;
    case 'ld': console.log('cargar', arg, ex.mm_load_state(Number(arg)) === 0 ? 'ok' : 'FALLO'); break;
    case 'h': {
      const p = ex.mm_render();
      const fb = new Uint8Array(ex.memory.buffer, p, 320 * 200 * 4);
      console.log(`[t=${tick}] crc=${(crc32(fb) >>> 0).toString(16)}`);
      break;
    }
    default: throw new Error('accion desconocida: ' + a);
  }
}
