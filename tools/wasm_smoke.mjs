// Prueba de humo del modulo WASM en Node: carga los .LFL, arranca una sala,
// renderiza un frame y lo escribe como PNG.
// Uso: node tools/wasm_smoke.mjs <dir_gamedata> <sala> <salida.png>
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const [gamedata, roomArg, out] = process.argv.slice(2);
const room = Number(roomArg || 1);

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
if (ex.mm_start_room(room) !== 0) throw new Error('mm_start_room ' + room + ' fallo');

const W = ex.mm_screen_width(), H = ex.mm_screen_height();
const ptr = ex.mm_render();
const rgba = new Uint8Array(ex.memory.buffer, ptr, W * H * 4);
console.log('sala ' + room + ': ' + ex.mm_room_width() + 'x' + ex.mm_room_height() + ', pantalla ' + W + 'x' + H);

function chunk(tag, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(tag), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}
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

const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  Buffer.from(rgba.buffer, rgba.byteOffset + y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8 bits, RGBA
writeFileSync(out, Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]));
console.log('escrito ' + out);
