// Prueba de arranque del juego en Node: carga los .LFL, arranca una partida
// nueva (bootscript) y ejecuta varios frames, mostrando el estado.
// Uso: node tools/game_smoke.mjs <dir_gamedata> [frames] [salida.png]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const [gamedata, framesArg, out] = process.argv.slice(2);
const frames = Number(framesArg || 60);

const wasm = readFileSync(new URL('../web/target/wasm32-unknown-unknown/release/maniac_web.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(wasm, {});
const ex = instance.exports;

for (let n = 0; n <= 53; n++) {
  const name = String(n).padStart(2, '0') + '.LFL';
  const bytes = new Uint8Array(readFileSync(gamedata + '/' + name));
  const ptr = ex.mm_alloc(bytes.length);
  new Uint8Array(ex.memory.buffer, ptr, bytes.length).set(bytes);
  if (ex.mm_load_lfl(n) !== 0) throw new Error('mm_load_lfl ' + n);
}
if (ex.mm_init() !== 0) throw new Error('mm_init fallo');

ex.mm_start_game();

const NAMES = { 0: 'VAR_EGO', 4: 'VAR_ROOM', 3: 'VAR_HAVE_MSG', 21: 'VAR_CURSORSTATE', 36: 'VAR_ROOM_RESOURCE' };
for (let f = 0; f < frames; f++) {
  ex.mm_tick();
  if (f % 10 === 0 || f === frames - 1) {
    const vars = Object.entries(NAMES).map(([i, n]) => n + '=' + ex.mm_var(Number(i))).join(' ');
    console.log('frame ' + f + ': sala=' + ex.mm_current_room() + ' guiones=' + ex.mm_live_scripts() + ' ' + vars);
  }
}
for (let a = 0; a < 8; a++) {
  console.log('actor ' + a + ': x=' + ex.mm_actor_x(a) + ' y=' + ex.mm_actor_y(a) + ' sala=' + ex.mm_actor_room(a));
}

if (out) {
  const W = ex.mm_screen_width(), H = ex.mm_screen_height();
  const ptr = ex.mm_render();
  const rgba = new Uint8Array(ex.memory.buffer, ptr, W * H * 4);
  let table = null;
  function crc32(buf) {
    if (!table) {
      table = new Int32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c;
      }
    }
    let c = -1;
    for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    return c ^ -1;
  }
  function chunk(tag, data) {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(tag), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  }
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(out, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]));
  console.log('escrito ' + out);
}
