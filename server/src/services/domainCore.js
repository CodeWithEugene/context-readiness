import { WASM_BASE64 } from './wasmBundle.js';

let exportsPromise = null;

async function load() {
  if (exportsPromise) return exportsPromise;
  exportsPromise = (async () => {
    const bytes = Uint8Array.from(Buffer.from(WASM_BASE64, 'base64'));
    const { instance } = await WebAssembly.instantiate(bytes, {});
    return instance.exports;
  })();
  return exportsPromise;
}

function writeString(exports, text) {
  const bytes = new TextEncoder().encode(text);
  const ptr = exports.alloc(bytes.length);
  new Uint8Array(exports.memory.buffer, ptr, bytes.length).set(bytes);
  return { ptr, len: bytes.length };
}

function readString(exports, packed) {
  const len = Number(packed >> 32n);
  const ptr = Number(packed & 0xffffffffn);
  const view = new Uint8Array(exports.memory.buffer, ptr, len);
  return new TextDecoder().decode(view.slice());
}

export async function computeBrief(snapshot) {
  const exports = await load();
  const { ptr, len } = writeString(exports, JSON.stringify(snapshot));
  const packed = exports.compute_brief_wasm(ptr, len);
  return JSON.parse(readString(exports, packed));
}

export async function createTaskKey(input) {
  const exports = await load();
  const { ptr, len } = writeString(exports, input);
  const packed = exports.create_task_key_wasm(ptr, len);
  return readString(exports, packed);
}

export async function summariseRelease(briefs) {
  const exports = await load();
  const { ptr, len } = writeString(exports, JSON.stringify(briefs));
  return JSON.parse(readString(exports, exports.summarise_release_wasm(ptr, len)));
}
