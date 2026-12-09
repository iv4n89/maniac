// Traza los opcodes ejecutados durante el arranque y los primeros frames.
// Uso: node tools/trace_boot.mjs <dir_gamedata> [frames] [registros_a_mostrar]
import { readFileSync } from 'node:fs';
const gamedata = process.argv[2];
const frames = Number(process.argv[3] || 200);
const show = Number(process.argv[4] || 60);
const wasm = readFileSync(new URL('../web/target/wasm32-unknown-unknown/release/maniac_web.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(wasm, {});
const ex = instance.exports;
for (let n = 0; n <= 53; n++) {
  const b = new Uint8Array(readFileSync(gamedata + '/' + String(n).padStart(2, '0') + '.LFL'));
  const p = ex.mm_alloc(b.length);
  new Uint8Array(ex.memory.buffer, p, b.length).set(b);
  ex.mm_load_lfl(n);
}
ex.mm_init();
ex.mm_set_trace(true);
ex.mm_start_game();
for (let f = 0; f < frames; f++) ex.mm_tick();
const len = ex.mm_trace_len();
const buf = new Uint8Array(ex.memory.buffer, ex.mm_trace_ptr(), len);
const dv = new DataView(buf.buffer, buf.byteOffset, len);
const out = [];
for (let i = 0; i + 9 <= len; i += 9) {
  out.push(`${dv.getInt32(i, true)}:${buf[i + 4].toString(16).padStart(2, '0')}@${dv.getUint32(i + 5, true)}`);
}
console.log('registros', out.length, 'sala', ex.mm_current_room(), 'vivos', ex.mm_live_scripts(), 'ego', ex.mm_var(0), 'haveMsg', ex.mm_var(3));
for (let a = 0; a < 8; a++) console.log('actor', a, ex.mm_actor_x(a), ex.mm_actor_y(a), 'sala', ex.mm_actor_room(a));
console.log('--- ultimos', show, '---');
console.log(out.slice(-show).join(' '));
