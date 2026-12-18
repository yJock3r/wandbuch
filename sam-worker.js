/* KI-Griff-Erkennung (MobileSAM) in eigenen Threads: role=enc analysiert Kacheln, role=dec erkennt Griffe.
   encode: analysiert eine Wandkachel (1024x682) und speichert das Ergebnis (auch dauerhaft in IndexedDB).
   decode: Tippstelle -> Maske des Objekts darunter. */
'use strict';
importScripts('vendor/ort.wasm.min.js');

// Modell laden: bevorzugt als .onnx, sonst als base64-Textdatei (für Hosts ohne .onnx-Unterstützung)
async function loadModel(name) {
  try {
    const r = await fetch('models/' + name + '.onnx');
    if (r.ok && !(r.headers.get('content-type') || '').includes('text/html')) return new Uint8Array(await r.arrayBuffer());
  } catch (e) {}
  const r = await fetch('models/' + name + '.onnx.b64.txt');
  if (!r.ok) throw new Error('Modell fehlt: ' + name);
  const b = atob((await r.text()).replace(/\s+/g, ''));
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}
ort.env.wasm.wasmPaths = new URL('vendor/', self.location).href;
ort.env.wasm.numThreads = self.crossOriginIsolated && !/role=dec/.test(self.location.search) ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;

const TW = 1024, TH = 682, ROLE = new URL(self.location).searchParams.get('role') || 'all';
let enc = null, dec = null;
const mem = new Map(); // key -> Float32Array (zuletzt benutzte Kacheln)

// ---- IndexedDB: Ergebnisse als float16 (halber Platz) ----
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise(res => {
    try {
      const r = indexedDB.open('wandbuch-ki', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('emb');
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  return dbp;
}
async function idb(mode, fn) {
  const d = await db(); if (!d) return undefined;
  return new Promise(res => {
    try { const tx = d.transaction('emb', mode), q = fn(tx.objectStore('emb')); tx.oncomplete = () => res(q?.result); tx.onerror = () => res(undefined); }
    catch (e) { res(undefined); }
  });
}
const f32b = new Float32Array(1), u32b = new Uint32Array(f32b.buffer);
function toHalf(f) {
  const out = new Uint16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    f32b[0] = f[i]; const x = u32b[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
    out[i] = e <= 0 ? s : e >= 31 ? s | 0x7c00 : s | (e << 10) | ((m + 0x1000) >>> 13);
  }
  return out;
}
function fromHalf(h) {
  const out = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) {
    const v = h[i], s = v & 0x8000 ? -1 : 1, e = (v >> 10) & 0x1f, m = v & 0x3ff;
    out[i] = e === 0 ? s * m * 5.960464477539063e-8 : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  return out;
}
function remember(key, emb) { mem.set(key, emb); while (mem.size > 6) mem.delete(mem.keys().next().value); }
async function getEmb(key) {
  if (mem.has(key)) { const e = mem.get(key); mem.delete(key); mem.set(key, e); return e; }
  const h = await idb('readonly', s => s.get(key));
  if (!h) return null;
  const e = fromHalf(h); remember(key, e); return e;
}

async function init() {
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  if (ROLE !== 'dec') enc = await ort.InferenceSession.create(await loadModel('sam-encoder'), opt);
  if (ROLE !== 'enc') dec = await ort.InferenceSession.create(await loadModel('sam-decoder'), opt);
}
async function encode(key, rgba) {
  if (mem.has(key)) return;
  const have = await idb('readonly', s => s.count(key));
  if (have) return;
  const px = new Uint8ClampedArray(rgba), f = new Float32Array(TW * TH * 3);
  for (let i = 0, j = 0; i < px.length; i += 4) { f[j++] = px[i]; f[j++] = px[i + 1]; f[j++] = px[i + 2]; }
  const out = await enc.run({ input_image: new ort.Tensor('float32', f, [TH, TW, 3]) });
  const emb = out.image_embeddings.data;
  remember(key, emb);
  await idb('readwrite', s => s.put(toHalf(emb), key));
}
async function decode(key, x, y) {
  const emb = await getEmb(key); if (!emb) throw new Error('missing');
  const T = (d, a, s) => new ort.Tensor('float32', a instanceof Float32Array ? a : new Float32Array(a), s);
  const r = await dec.run({
    image_embeddings: T(0, emb, [1, 256, 64, 64]),
    point_coords: T(0, [x, y, 0, 0], [1, 2, 2]),
    point_labels: T(0, [1, -1], [1, 2]),
    mask_input: T(0, new Float32Array(256 * 256), [1, 1, 256, 256]),
    has_mask_input: T(0, [0], [1]),
    orig_im_size: T(0, [TH, TW], [2]),
  });
  const m = r.masks.data, bin = new Uint8Array(TW * TH);
  for (let i = 0; i < bin.length; i++) bin[i] = m[i] > 0 ? 1 : 0;
  return { mask: bin, iou: r.iou_predictions.data[0] };
}
async function clearExcept(prefix) {
  const keys = await idb('readonly', s => s.getAllKeys()) || [];
  for (const k of keys) if (!String(k).startsWith(prefix)) await idb('readwrite', s => s.delete(k));
  for (const k of [...mem.keys()]) if (!k.startsWith(prefix)) mem.delete(k);
}
async function have(keys) {
  const all = new Set(await idb('readonly', s => s.getAllKeys()) || []);
  return keys.filter(k => mem.has(k) || all.has(k));
}

// Nachrichten der Reihe nach abarbeiten (Encoder und Decoder nicht gleichzeitig)
let chain = Promise.resolve();
self.onmessage = e => {
  const { id, type } = e.data;
  chain = chain.then(async () => {
    try {
      let result = null, transfer = [];
      if (type === 'init') await init();
      else if (type === 'encode') await encode(e.data.key, e.data.rgba);
      else if (type === 'decode') { result = await decode(e.data.key, e.data.x, e.data.y); transfer = [result.mask.buffer]; }
      else if (type === 'clear') await clearExcept(e.data.prefix);
      else if (type === 'have') result = await have(e.data.keys);
      self.postMessage({ id, ok: true, result }, transfer);
    } catch (err) { self.postMessage({ id, ok: false, error: String(err && err.message || err) }); }
  });
};
