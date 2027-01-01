// 🔧 v289.147: کارگر محلی تشخیص گفتار — موتور TinyASR (متن‌باز، مجوز Apache-2.0، github.com/dkaraush/tinyasr)
// با مدل دوزبانهٔ «en-fa» (مدل‌های huggingface.co/TelegramMessenger/TinyASR) که فارسی و انگلیسی را با هم پوشش می‌دهد.
// همهٔ دارایی‌ها از همین پوشهٔ vendor/tinyasr بارگذاری می‌شوند؛ هیچ CDN یا سرور خارجی در کار نیست.
// فایل‌ها: tinyasr.manifest.json (تعریف کامل)، هستهٔ WASM (نسخهٔ relaxed در صورت پشتیبانی مرورگر وگرنه نسخهٔ ساده)،
// silero_vad.onnx.gz و مدل en-fa.tzf.gz که به تکه‌های ≤ ۵٬۰۰۰٬۰۰۰ بایت (en-fa.tzf.gz.part1..N) شکسته شده است.
// ورودی: {type:'load', model} یا {type:'run', id, model, audio:Float32Array(16k mono), language}
// خروجی: {type:'boot'}، {type:'progress', file, loaded, total, progress}، {type:'ready', ms, model, wasm, bytes}،
//        {type:'result', id, text, ms, model}، {type:'error', id, stage, message, stack}
// مسیر بارگذاری: manifest خوانده و سخت‌گیرانه اعتبارسنجی می‌شود؛ سپس WASM، VAD و تکه‌های مدل به ترتیب با بررسی
// اندازه و sha256 هر فایل/تکه گرفته می‌شوند؛ مدل فشرده به صورت جریانی با DecompressionStream باز می‌شود تا حافظه
// اضافه برای نسخهٔ فشرده و بازشده هم‌زمان گرفته نشود؛ سپس tinyasr_load یک‌بار صدا زده می‌شود. هر «run» یک
// tinyasr_file_new با زبان صریح (fa یا en) و beam=1 می‌سازد، صدا را در گام‌های ۸۰٬۰۰۰ نمونه می‌دهد و متن را برمی‌گرداند.
// هیچ URL/CDN خارجی در کد نیست (فقط آدرس نسبی همین پوشه).
// 🔧 v289.148 (الزام کاربر — ۲۰۲۷-۰۱-۰۱): ذخیره‌سازی دائمی و آفلاین — هر دارایی تأییدشده پس از دریافت
// در IndexedDB مستقل «yadavar_tinyasr_db» نسخهٔ ۱ ذخیره می‌شود (manifest، هستهٔ WASM، VAD، تکه‌های مدل و
// دو اسکریپت ورکر/ورک‌لت)؛ بارهای بعدی اول از حافظهٔ دستگاه می‌خوانند و در نبود اینترنت manifest از نسخهٔ
// ذخیره‌شده می‌آید؛ پیام {type:'cache-status'} وضعیت «آمادهٔ آفلاین» و {type:'clear-cache'} پاک‌سازی را می‌دهد.
// پیام {type:'config', base} هم آدرس پایه را برای اجرای آفلاین از Blob (ساختهٔ صفحه از همین IndexedDB) تنظیم می‌کند.

const ENGINE_MODEL = 'tinyasr-en-fa';
const MANIFEST_NAME = 'tinyasr.manifest.json';
const MANIFEST_FORMAT = 'yadavar-tinyasr-manifest-v1';
const CHUNK_MAX_BYTES = 10000000; // سقف هر فایل/تکه در پروژه (گیت‌هاب: هیچ فایلی > ۲۰MB)
const MAX_PARTS = 64;
const MAX_MODEL_RAW_BYTES = 512 * 1024 * 1024; // سقف ایمنی مدل باز‌شده
const MAX_MODEL_GZ_BYTES = 256 * 1024 * 1024; // سقف ایمنی مجموع تکه‌های فشردهٔ مدل (هر تکه ≤ ۱۰MB)
const BEAM = 1; // حریصانه (سریع‌ترین) مثل نسخهٔ دموی رسمی TinyASR
const PUSH_SAMPLES = 80000; // گام تغذیهٔ صدا به tinyasr_file_push
const LANGS = ['fa', 'en'];
// 🔧 v289.148: BASE_URL دیگر ثابت نیست؛ در اجرای آفلاین از Blob، import.meta.url آدرس blob: است و ساخت URL نسبی
// خطا می‌دهد؛ پس با try/catch مقداردهی می‌شود و آدرس واقعی با پیام config(base) از صفحه می‌آید (baseOverride).
let BASE_URL = null;
try { BASE_URL = new URL('./', import.meta.url); } catch (e) { BASE_URL = null; }
const CACHE_DB_NAME = 'yadavar_tinyasr_db'; // پایگاه‌دادهٔ مستقل حافظهٔ دائمی موتور (خارج از SW cache)
const CACHE_DB_VER = 1;
const CACHE_STORE = 'assets';      // رکوردهای کامل: {name, kind, size, sha256, data, savedAt}
const CACHE_INFO_STORE = 'info';   // فقط فراداده (برای وضعیت سریع بدون خواندن ۳۲MB داده)
const CODE_FILES = ['stt-worker.js', 'stt-worklet.js'];
const MANIFEST_TIMEOUT_MS = 8000;  // مهلت دریافت manifest از شبکه پیش از استفاده از نسخهٔ ذخیره‌شده
let baseOverride = null;           // 🔧 v289.148: آدرس پایهٔ جایگزین (وقتی صفحه کارگر را از Blob آفلاین اجرا می‌کند)
function assetUrl(name) {
  const base = baseOverride || BASE_URL;
  if (!base) throw new Error('آدرس پایهٔ دارایی‌های TinyASR تنظیم نشده است');
  return new URL(name, base).href;
}

const state = {
  ex: null, MEM: null, model: 0, ready: false, loading: false,
  wasmKind: '', actualModel: ENGINE_MODEL, bytesLoaded: 0, bytesTotal: 0,
  offlineMode: false, manifestFromCache: false, netManifestBytes: null,
  cacheHits: 0, cacheMisses: 0, fromCacheBytes: 0, downloadedBytes: 0, cacheSaveError: ''
};

// ─── اعتبارسنجی manifest ──────────────────────────────────────────────
function validName(n) {
  return typeof n === 'string' && n.length > 0 && n.length <= 140 &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(n) && n.indexOf('..') < 0;
}
function validSha(s) {
  return typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
}
function validSize(n) {
  return typeof n === 'number' && isFinite(n) && n > 0 && Math.floor(n) === n && n <= CHUNK_MAX_BYTES;
}
function validTotalSize(n) {
  return typeof n === 'number' && isFinite(n) && n > 0 && Math.floor(n) === n && n <= MAX_MODEL_GZ_BYTES;
}
function validAsset(a, suffix, allowLarge) {
  if (!a || typeof a !== 'object') return false;
  if (!validName(a.name) || (suffix && !a.name.endsWith(suffix))) return false;
  if (!(allowLarge ? validTotalSize(a.size) : validSize(a.size))) return false;
  if (!validSha(a.sha256)) return false;
  return true;
}
function isValidManifest(man) {
  if (!man || typeof man !== 'object' || man.format !== MANIFEST_FORMAT) return false;
  if (man.model !== 'en-fa') return false;
  if (!Array.isArray(man.langs) || man.langs.indexOf('fa') < 0 || man.langs.indexOf('en') < 0) return false;
  if (!validAsset(man.vad, '.onnx.gz')) return false;
  if (!Array.isArray(man.wasm) || man.wasm.length < 1 || man.wasm.length > 4) return false;
  for (let i = 0; i < man.wasm.length; i++) if (!validAsset(man.wasm[i], '.wasm')) return false;
  if (!validAsset(man.modelFile, '.tzf.gz', true)) return false;
  if (!Array.isArray(man.parts) || man.parts.length < 1 || man.parts.length > MAX_PARTS) return false;
  if (man.count !== undefined && man.count !== man.parts.length) return false;
  let sum = 0;
  const seen = Object.create(null);
  for (let i = 0; i < man.parts.length; i++) {
    const p = man.parts[i];
    if (!p || typeof p !== 'object' || !validName(p.name) || !validSize(p.size) || !validSha(p.sha256)) return false;
    if (seen[p.name]) return false;
    seen[p.name] = true;
    sum += p.size;
  }
  if (sum !== man.modelFile.size) return false;
  return true;
}

// ─── ابزارهای بایت/هش/پیشرفت ─────────────────────────────────────────
function hexOf(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
  return s;
}
async function sha256Hex(bytes) {
  try {
    const st = (typeof crypto !== 'undefined' && crypto && crypto.subtle) ? crypto.subtle : null;
    if (!st || typeof st.digest !== 'function') return null;
    return hexOf(await st.digest('SHA-256', bytes));
  } catch (e) { return null; }
}
function reportProgress() {
  const total = state.bytesTotal || 0;
  const loaded = Math.min(state.bytesLoaded, total || state.bytesLoaded);
  self.postMessage({
    type: 'progress', file: ENGINE_MODEL, loaded: loaded, total: total,
    progress: total > 0 ? loaded / total : 0
  });
}
function advance(n) {
  if (!(n > 0)) return;
  state.bytesLoaded += n;
  reportProgress();
}

// ─── حافظهٔ دائمی آفلاین (IndexedDB) — v289.148 ─────────────────────────
// پایگاه‌دادهٔ مستقل از yadavar_db/yadavar_meeting_db و از کش سرویس‌ورکر؛ اگر IndexedDB در دسترس نباشد
// (مثلاً محیط‌های آزمایشی بدون IDB) همهٔ توابع بی‌صدا null/false برمی‌گردانند و موتور مثل قبل فقط از شبکه کار می‌کند.
let _cacheDbPromise = null;
function cacheOpen() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (_cacheDbPromise) return _cacheDbPromise;
  _cacheDbPromise = new Promise(function (resolve) {
    let req;
    try { req = indexedDB.open(CACHE_DB_NAME, CACHE_DB_VER); } catch (e) { resolve(null); return; }
    req.onupgradeneeded = function () {
      const db = req.result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) db.createObjectStore(CACHE_STORE, { keyPath: 'name' });
      if (!db.objectStoreNames.contains(CACHE_INFO_STORE)) db.createObjectStore(CACHE_INFO_STORE, { keyPath: 'name' });
    };
    req.onsuccess = function () {
      const db = req.result;
      try { db.onversionchange = function () { try { db.close(); } catch (e) {} _cacheDbPromise = null; }; } catch (e) {}
      resolve(db);
    };
    req.onerror = function () { _cacheDbPromise = null; resolve(null); };
    req.onblocked = function () { _cacheDbPromise = null; resolve(null); };
  });
  return _cacheDbPromise;
}
function cacheGet(name) {
  return cacheOpen().then(function (db) {
    if (!db) return null;
    return new Promise(function (resolve) {
      let tx;
      try { tx = db.transaction([CACHE_STORE], 'readonly'); } catch (e) { resolve(null); return; }
      let r;
      try { r = tx.objectStore(CACHE_STORE).get(name); } catch (e) { resolve(null); return; }
      r.onsuccess = function () { resolve(r.result || null); };
      r.onerror = function () { resolve(null); };
      tx.onerror = function () { resolve(null); };
      tx.onabort = function () { resolve(null); };
    });
  }).catch(function () { return null; });
}
function cachePut(rec) {
  return cacheOpen().then(function (db) {
    if (!db) return false;
    return new Promise(function (resolve) {
      let tx;
      try { tx = db.transaction([CACHE_STORE, CACHE_INFO_STORE], 'readwrite'); } catch (e) { resolve(false); return; }
      try {
        tx.objectStore(CACHE_STORE).put(rec);
        tx.objectStore(CACHE_INFO_STORE).put({ name: rec.name, kind: rec.kind || 'asset', size: rec.size, sha256: rec.sha256 || '', savedAt: rec.savedAt || Date.now() });
      } catch (e) { resolve(false); return; }
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { resolve(false); };
      tx.onabort = function () { resolve(false); };
    });
  }).catch(function () { return false; });
}
function cacheDelete(name) {
  return cacheOpen().then(function (db) {
    if (!db) return false;
    return new Promise(function (resolve) {
      let tx;
      try { tx = db.transaction([CACHE_STORE, CACHE_INFO_STORE], 'readwrite'); } catch (e) { resolve(false); return; }
      try { tx.objectStore(CACHE_STORE).delete(name); tx.objectStore(CACHE_INFO_STORE).delete(name); } catch (e) { resolve(false); return; }
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { resolve(false); };
      tx.onabort = function () { resolve(false); };
    });
  }).catch(function () { return false; });
}
function cacheInfoList() {
  return cacheOpen().then(function (db) {
    if (!db) return [];
    return new Promise(function (resolve) {
      let tx;
      try { tx = db.transaction([CACHE_INFO_STORE], 'readonly'); } catch (e) { resolve([]); return; }
      let r;
      try { r = tx.objectStore(CACHE_INFO_STORE).getAll(); } catch (e) { resolve([]); return; }
      r.onsuccess = function () { resolve(Array.isArray(r.result) ? r.result : []); };
      r.onerror = function () { resolve([]); };
      tx.onerror = function () { resolve([]); };
      tx.onabort = function () { resolve([]); };
    });
  }).catch(function () { return []; });
}
function cacheClear() {
  return cacheOpen().then(function (db) {
    if (!db) return false;
    return new Promise(function (resolve) {
      let tx;
      try { tx = db.transaction([CACHE_STORE, CACHE_INFO_STORE], 'readwrite'); } catch (e) { resolve(false); return; }
      try { tx.objectStore(CACHE_STORE).clear(); tx.objectStore(CACHE_INFO_STORE).clear(); } catch (e) { resolve(false); return; }
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { resolve(false); };
      tx.onabort = function () { resolve(false); };
    });
  }).catch(function () { return false; });
}

// ─── دریافت فایل با بررسی دقیق اندازه (مستقل از هدر content-length پاسخ) ───
async function downloadInto(url, label, expectedSize, onChunk) {
  let res;
  try { res = await fetch(url); } catch (e) { throw new Error(label + ' دریافت نشد (خطای شبکه)'); }
  if (!res || !res.ok) throw new Error(label + ' دریافت نشد (HTTP ' + (res ? res.status : '?') + ')');
  const out = new Uint8Array(expectedSize);
  let got = 0;
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      const chunk = step.value;
      if (!chunk || !chunk.length) continue;
      if (got + chunk.length > expectedSize) {
        try { await reader.cancel(); } catch (e) {}
        throw new Error(label + ' بزرگ‌تر از اندازهٔ اعلام‌شده (' + expectedSize + ' بایت) است');
      }
      out.set(chunk, got);
      got += chunk.length;
      if (onChunk) onChunk(chunk.length);
    }
  } else {
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > expectedSize) throw new Error(label + ' بزرگ‌تر از اندازهٔ اعلام‌شده (' + expectedSize + ' بایت) است');
    out.set(buf, 0);
    got = buf.length;
    if (onChunk) onChunk(got);
  }
  if (got !== expectedSize) {
    throw new Error(label + ' ناقص است: ' + got + ' بایت به‌جای ' + expectedSize + ' بایت');
  }
  return out;
}
function bytesOf(data) {
  if (!data) return null;
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return null;
}
// دریافت تازه (با no-cache) و در صورت عدم پذیرش گزینهٔ cache در محیط، دریافت ساده
async function fetchFresh(url) {
  try { return await fetch(url, { cache: 'no-cache' }); } catch (e) {
    try { return await fetch(url); } catch (e2) { return null; }
  }
}
// 🔧 v289.148: اول حافظهٔ دائمی دستگاه (اندازه + sha256 با manifest تطبیق داده می‌شود)،
// بعد شبکه؛ هر فایل/تکهٔ تازه پس از بررسی کامل در IndexedDB ذخیره می‌شود.
async function loadVerified(asset, label, onChunk) {
  let rec = null;
  try { rec = await cacheGet(asset.name); } catch (e) { rec = null; }
  if (rec && rec.size === asset.size && rec.sha256 === asset.sha256) {
    const cached = bytesOf(rec.data);
    if (cached && cached.length === asset.size) {
      const chex = await sha256Hex(cached);
      if (chex === null || chex === asset.sha256) {
        state.cacheHits++;
        state.fromCacheBytes += cached.length;
        if (onChunk) onChunk(cached.length);
        return cached;
      }
    }
    // رکورد ذخیره‌شده خراب/ناقص است → پاک و دریافت مجدد از شبکه
    try { await cacheDelete(asset.name); } catch (e) {}
  }
  state.cacheMisses++;
  let bytes = null;
  try {
    bytes = await downloadInto(assetUrl(asset.name), label, asset.size, onChunk);
  } catch (e) {
    if (state.offlineMode) throw new Error(String((e && e.message) || e) + '؛ این فایل در حافظهٔ آفلاین دستگاه ذخیره نشده است');
    throw e;
  }
  const hex = await sha256Hex(bytes);
  if (hex !== null && hex !== asset.sha256) {
    throw new Error(label + ' با چکیدهٔ SHA-256 مطابقت ندارد');
  }
  const saved = await cachePut({ name: asset.name, kind: 'asset', size: asset.size, sha256: asset.sha256, data: bytes, savedAt: Date.now() });
  if (!saved) state.cacheSaveError = 'ذخیرهٔ آفلاین روی دستگاه ناموفق بود (شاید فضای حافظه کافی نباشد یا ذخیره‌سازی دائمی مجاز نشده باشد)';
  state.downloadedBytes += bytes.length;
  return bytes;
}
// 🔧 v289.148: دو اسکریپت کوچک ورکر/ورک‌لت هم در حافظهٔ دائمی ذخیره می‌شوند تا راه‌اندازی آفلاین
// (حتی وقتی صفحه از کش SW بالا می‌آید و اینترنت نیست یا کش HTTP پاک شده) ممکن باشد؛ خطای شبکه مانع بارگذاری آنلاین نمی‌شود.
async function cacheScripts() {
  const offlineHint = (typeof navigator !== 'undefined' && navigator && navigator.onLine === false);
  if (offlineHint) return; // آفلاین: نسخهٔ ذخیره‌شدهٔ قبلی دست‌نخورده می‌ماند
  for (let i = 0; i < CODE_FILES.length; i++) {
    const n = CODE_FILES[i];
    try {
      const r = await fetchFresh(assetUrl(n));
      if (!r || !r.ok) continue;
      const buf = new Uint8Array(await r.arrayBuffer());
      if (!buf.length || buf.length > 2000000) continue;
      const hex = await sha256Hex(buf);
      await cachePut({ name: n, kind: 'code', size: buf.length, sha256: hex || '', data: buf, savedAt: Date.now() });
    } catch (e) {}
  }
}

// ─── گشودن gzip ───────────────────────────────────────────────────────
async function gunzipBytes(u8, label) {
  if (!(u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b)) return u8;
  if (typeof DecompressionStream !== 'function') {
    throw new Error('مرورگر شما از باز کردن فشرده‌سازی gzip (DecompressionStream) پشتیبانی نمی‌کند');
  }
  try {
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) {
    throw new Error('باز کردن فایل فشردهٔ ' + label + ' ناموفق بود');
  }
}

// ─── مدل تکه‌ای: هر تکه جداگانه بررسی و به جریان gzip داده می‌شود ─────────
async function downloadModel(man, onChunk) {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('مرورگر شما از باز کردن فشرده‌سازی gzip (DecompressionStream) پشتیبانی نمی‌کند');
  }
  const parts = man.parts;
  const totalRaw = man.modelFile.size;
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  const readPromise = (async function () {
    const reader = ds.readable.getReader();
    const pieces = [];
    let got = 0;
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      const c = step.value;
      if (!c || !c.length) continue;
      got += c.length;
      if (got > MAX_MODEL_RAW_BYTES) {
        try { await reader.cancel(); } catch (e) {}
        throw new Error('حجم مدل باز‌شدهٔ TinyASR غیرمنتظره بزرگ است');
      }
      pieces.push(c);
    }
    const out = new Uint8Array(got);
    let off = 0;
    for (let i = 0; i < pieces.length; i++) { out.set(pieces[i], off); off += pieces[i].length; }
    return out;
  })();
  readPromise.catch(function () {});
  function gzErr() {
    return new Error('باز کردن فایل فشردهٔ مدل (' + man.modelFile.name + ') ناموفق بود؛ فایل ناقص یا خراب است');
  }
  try {
    let off = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const label = 'تکهٔ ' + (i + 1) + ' از ' + parts.length + ' مدل (' + p.name + ')';
      const pb = await loadVerified(p, label, onChunk);
      off += p.size;
      if (off > totalRaw) {
        throw new Error('مجموع تکه‌های مدل از اندازهٔ اعلام‌شده (' + totalRaw + ' بایت) بزرگ‌تر است');
      }
      try { await writer.write(pb); } catch (we) { throw gzErr(); }
    }
    if (off !== totalRaw) {
      throw new Error('مجموع تکه‌های مدل کامل نیست: ' + off + ' بایت به‌جای ' + totalRaw + ' بایت');
    }
    try { await writer.close(); } catch (ce) { throw gzErr(); }
    try { return await readPromise; } catch (re) { throw gzErr(); }
  } catch (e) {
    try { await writer.abort(e); } catch (e2) {}
    try { await readPromise; } catch (e2) {}
    throw e;
  }
}

// ─── دسترسی به حافظهٔ WASM ────────────────────────────────────────────
function memU8() { return new Uint8Array(state.MEM.buffer); }
function str(p) {
  if (!p) return '';
  const m = memU8();
  let e = p;
  const lim = Math.min(m.length, p + 65536);
  while (e < lim && m[e]) e++;
  return new TextDecoder().decode(m.subarray(p, e));
}
function put(bytes) {
  const ex = state.ex;
  const p = ex.tinyasr_alloc(bytes.length);
  if (!p) throw new Error('حافظهٔ موتور TinyASR کافی نیست');
  new Uint8Array(ex.memory.buffer).set(bytes, p);
  return [p, bytes.length];
}
function free(pair) {
  try { if (pair && state.ex) state.ex.tinyasr_dealloc(pair[0], pair[1]); } catch (e) {}
}
function cstr(s) {
  return put(new TextEncoder().encode(s + '\0'));
}
function withPcm(a, fn) {
  const ex = state.ex;
  const n = a.length * 4;
  const p = ex.tinyasr_alloc(n);
  if (!p) throw new Error('حافظهٔ موتور TinyASR کافی نیست');
  new Float32Array(ex.memory.buffer, p, a.length).set(a);
  try { return fn(p); } finally { try { ex.tinyasr_dealloc(p, n); } catch (e) {} }
}

// ─── manifest: اول شبکه (با مهلت کامل شامل خواندن بدنه)، در نبود شبکه نسخهٔ ذخیره‌شده روی دستگاه ───
// خروجی: { failed: true } برای خطای شبکه/تایم‌اوت، یا { failed: false, ok, status, raw } برای پاسخ HTTP
async function fetchManifestNetwork() {
  const url = assetUrl(MANIFEST_NAME);
  let ctl = null, timer = null;
  if (typeof AbortController === 'function') {
    try {
      ctl = new AbortController();
      timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, MANIFEST_TIMEOUT_MS);
    } catch (e) { ctl = null; timer = null; }
  }
  function reqOpts(noCache) {
    const o = {};
    if (noCache) o.cache = 'no-cache';
    if (ctl) o.signal = ctl.signal;
    return o;
  }
  try {
    let res = null;
    try { res = await fetch(url, reqOpts(true)); }
    catch (e) {
      if (ctl && ctl.signal && ctl.signal.aborted) return { failed: true };
      if (e && e.name === 'AbortError') return { failed: true };
      try { res = await fetch(url, reqOpts(false)); } catch (e2) { return { failed: true }; }
    }
    if (!res) return { failed: true };
    if (!res.ok) return { failed: false, ok: false, status: res.status };
    try {
      const raw = new Uint8Array(await res.arrayBuffer());
      return { failed: false, ok: true, status: res.status, raw: raw };
    } catch (e) {
      return { failed: true };
    }
  } finally {
    if (timer) clearTimeout(timer);
  }
}
async function loadManifest() {
  const mres = await fetchManifestNetwork();
  let netMan = null, netBytes = null;
  if (mres && !mres.failed && mres.ok && mres.raw) {
    try {
      const man = JSON.parse(new TextDecoder().decode(mres.raw));
      if (isValidManifest(man)) { netMan = man; netBytes = mres.raw; }
    } catch (e) { netMan = null; netBytes = null; }
  }
  if (netMan) {
    state.offlineMode = false;
    state.manifestFromCache = false;
    state.netManifestBytes = netBytes;
    return netMan;
  }
  const rec = await cacheGet(MANIFEST_NAME);
  if (rec) {
    try {
      const raw = bytesOf(rec.data);
      const man = raw ? JSON.parse(new TextDecoder().decode(raw)) : null;
      if (isValidManifest(man)) {
        state.offlineMode = !!(mres && mres.failed); // خطای شبکه/تایم‌اوت → حالت آفلاین
        state.manifestFromCache = true;
        return man;
      }
    } catch (e) {}
  }
  if (mres && !mres.failed && mres.ok) throw new Error('فایل تعریف موتور TinyASR (tinyasr.manifest.json) نامعتبر یا ناقص است');
  if (mres && !mres.failed && !mres.ok) throw new Error('فایل تعریف موتور TinyASR دریافت نشد (HTTP ' + mres.status + ')');
  throw new Error('فایل تعریف موتور TinyASR دریافت نشد (خطای شبکه)؛ برای استفادهٔ آفلاین یک‌بار با اینترنت متصل شوید و دکمهٔ «ذخیره برای استفادهٔ آفلاین» را بزنید');
}
function cacheSummary() {
  return {
    offline: !!state.offlineMode, manifestFromCache: !!state.manifestFromCache,
    hits: state.cacheHits, misses: state.cacheMisses,
    fromCacheBytes: state.fromCacheBytes, downloadedBytes: state.downloadedBytes,
    saved: !state.cacheSaveError, note: state.cacheSaveError || ''
  };
}
// فقط رکوردهای به‌جامانده از نسخهٔ قدیمی‌تر مدل (خارج از manifest فعلی و اسکریپت‌ها) پاک می‌شوند
async function pruneCache(man) {
  try {
    const items = await cacheInfoList();
    const keep = Object.create(null);
    keep[MANIFEST_NAME] = true;
    for (let i = 0; i < CODE_FILES.length; i++) keep[CODE_FILES[i]] = true;
    keep[man.vad.name] = true;
    for (let i = 0; i < man.wasm.length; i++) keep[man.wasm[i].name] = true;
    for (let i = 0; i < man.parts.length; i++) keep[man.parts[i].name] = true;
    for (let i = 0; i < items.length; i++) {
      const nm = items[i] && items[i].name;
      if (nm && !keep[nm]) await cacheDelete(nm);
    }
  } catch (e) {}
}
// 🔧 v289.148: وضعیت «آمادهٔ آفلاین» بر اساس رکوردهای تأییدشدهٔ همان manifest ذخیره‌شده
async function cacheStatusNow() {
  const items = await cacheInfoList();
  const have = Object.create(null);
  let bytes = 0, savedAt = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || !it.name) continue;
    have[it.name] = it;
    bytes += Number(it.size) || 0;
    if ((Number(it.savedAt) || 0) > savedAt) savedAt = Number(it.savedAt) || 0;
  }
  let complete = false, haveManifest = false, haveScripts = false, haveVad = false, wasmOk = false;
  let partsHave = 0, partsTotal = 0, requiredBytes = 0, note = '';
  let persisted = null, usage = null, quota = null;
  try {
    if (typeof navigator !== 'undefined' && navigator && navigator.storage && typeof navigator.storage.persisted === 'function') persisted = !!(await navigator.storage.persisted());
  } catch (e) {}
  try {
    if (typeof navigator !== 'undefined' && navigator && navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      if (est) { usage = est.usage || 0; quota = est.quota || 0; }
    }
  } catch (e) {}
  const mrec = await cacheGet(MANIFEST_NAME);
  if (mrec) {
    try {
      const raw = bytesOf(mrec.data);
      const man = raw ? JSON.parse(new TextDecoder().decode(raw)) : null;
      if (isValidManifest(man)) {
        haveManifest = true;
        requiredBytes = man.wasm[0].size + man.vad.size + man.modelFile.size;
        haveVad = !!(have[man.vad.name] && have[man.vad.name].size === man.vad.size && have[man.vad.name].sha256 === man.vad.sha256);
        partsTotal = man.parts.length;
        for (let i = 0; i < man.parts.length; i++) {
          const p = man.parts[i];
          const h = have[p.name];
          if (h && h.size === p.size && h.sha256 === p.sha256) partsHave++;
        }
        for (let i = 0; i < man.wasm.length; i++) {
          const w = man.wasm[i];
          const h = have[w.name];
          if (h && h.size === w.size && h.sha256 === w.sha256) { wasmOk = true; break; }
        }
      }
    } catch (e) {}
  }
  haveScripts = CODE_FILES.every(function (n) { return !!have[n] && (Number(have[n].size) || 0) > 0; });
  complete = !!(haveManifest && haveVad && wasmOk && partsTotal > 0 && partsHave === partsTotal && haveScripts);
  if (!complete) {
    if (!haveManifest) note = 'فایل تعریف موتور روی دستگاه ذخیره نشده است';
    else if (!wasmOk) note = 'هستهٔ WASM روی دستگاه کامل ذخیره نشده است';
    else if (!haveVad) note = 'فایل VAD روی دستگاه کامل ذخیره نشده است';
    else if (partsHave !== partsTotal) note = 'تکه‌های مدل کامل ذخیره نشده‌اند';
    else if (!haveScripts) note = 'اسکریپت‌های ورکر/ورک‌لت ذخیره نشده‌اند';
  }
  return {
    type: 'cache-status', id: 0, model: ENGINE_MODEL, complete: complete, offlineReady: complete,
    count: items.length, bytes: bytes, requiredBytes: requiredBytes,
    haveManifest: haveManifest, haveScripts: haveScripts, wasmOk: wasmOk, haveVad: haveVad,
    partsHave: partsHave, partsTotal: partsTotal, savedAt: savedAt, persisted: persisted,
    usage: usage, quota: quota, note: note
  };
}

// ─── بارگذاری کامل موتور (یک‌بار) ──────────────────────────────────────
async function doLoad() {
  state.ex = null; state.MEM = null; state.model = 0; state.ready = false;
  state.bytesLoaded = 0; state.bytesTotal = 0; state.wasmKind = '';
  state.offlineMode = false; state.manifestFromCache = false; state.netManifestBytes = null;
  state.cacheHits = 0; state.cacheMisses = 0; state.fromCacheBytes = 0; state.downloadedBytes = 0; state.cacheSaveError = '';

  const man = await loadManifest();
  state.bytesTotal = man.wasm[0].size + man.vad.size + man.modelFile.size;
  state.bytesLoaded = 0;
  reportProgress();
  await cacheScripts();

  // ۱) هستهٔ WASM: نسخهٔ relaxed در صورت پشتیبانی مرورگر، وگرنه نسخهٔ ساده
  let wasmBytes = null, wasmErr = null;
  try { wasmBytes = await loadVerified(man.wasm[0], 'هستهٔ WASM موتور TinyASR (' + man.wasm[0].name + ')', advance); }
  catch (e) { wasmErr = e; }
  let wasmKind = 'relaxed';
  let okWasm = false;
  if (wasmBytes) { try { okWasm = WebAssembly.validate(wasmBytes); } catch (e) { okWasm = false; } }
  if (!okWasm && man.wasm.length > 1) {
    const netFail = !!wasmErr && /دریافت نشد \(خطای شبکه\)/.test(String(wasmErr.message || ''));
    if (wasmErr && !state.offlineMode && !netFail) throw wasmErr;
    const plain = man.wasm[1];
    const topUp = wasmErr ? Math.max(0, man.wasm[0].size - state.bytesLoaded) : 0;
    state.bytesTotal += plain.size + topUp;
    if (topUp > 0) advance(topUp);
    try {
      wasmBytes = await loadVerified(plain, 'هستهٔ WASM موتور TinyASR (' + plain.name + ')', advance);
      wasmKind = 'plain';
    } catch (e2) { if (wasmErr) throw wasmErr; throw e2; }
    try { okWasm = WebAssembly.validate(wasmBytes); } catch (e) { okWasm = false; }
  } else if (wasmErr) { throw wasmErr; }
  if (!okWasm) throw new Error('هستهٔ WASM موتور TinyASR در این مرورگر قابل اجرا نیست');
  let ex = null;
  try {
    ex = new WebAssembly.Instance(new WebAssembly.Module(wasmBytes), {
      env: { now: function () { return performance.now() / 1000; } }
    }).exports;
  } catch (e) {
    throw new Error('راه‌اندازی هستهٔ WASM موتور TinyASR ناموفق بود');
  }
  if (!ex || typeof ex.tinyasr_load !== 'function' || typeof ex.tinyasr_file_new !== 'function' || !ex.memory) {
    throw new Error('هستهٔ WASM موتور TinyASR ناقص است (صادرات tinyasr_load/tinyasr_file_new/memory پیدا نشد)');
  }
  state.ex = ex; state.MEM = ex.memory;

  // ۲) فایل VAD (gzip → Silero VAD v5/v6)
  const vadGz = await loadVerified(man.vad, 'فایل VAD موتور TinyASR (' + man.vad.name + ')', advance);
  const vadRaw = await gunzipBytes(vadGz, man.vad.name);

  // ۳) مدل تکه‌ای (en-fa.tzf.gz.part1..N) → جریان gzip → مدل خام
  const modelRaw = await downloadModel(man, advance);

  // ۴) tinyasr_load (مدل و VAD را کپی می‌کند؛ پس از آن بافرهای موقت آزاد می‌شوند)
  const a = put(modelRaw), v = put(vadRaw);
  const err = ex.tinyasr_alloc(512);
  if (!err) { free(a); free(v); throw new Error('حافظهٔ موتور TinyASR کافی نیست'); }
  new Uint8Array(ex.memory.buffer)[err] = 0;
  const m = ex.tinyasr_load(a[0], a[1], v[0], v[1], err, 512);
  const em = str(err);
  free(a); free(v);
  try { ex.tinyasr_dealloc(err, 512); } catch (e) {}
  if (!m) throw new Error('بارگذاری مدل TinyASR ناموفق بود' + (em ? ': ' + em : ''));

  state.model = m;
  state.wasmKind = wasmKind;
  state.actualModel = ENGINE_MODEL;
  state.ready = true;

  // 🔧 v289.148: manifest تازه فقط پس از بارگذاری کامل و موفق ذخیره می‌شود تا با دارایی‌های ذخیره‌شده سازگار بماند
  if (!state.manifestFromCache && state.netManifestBytes) {
    const raw = state.netManifestBytes;
    const mhex = await sha256Hex(raw);
    const msaved = await cachePut({ name: MANIFEST_NAME, kind: 'manifest', size: raw.length, sha256: mhex || '', data: raw, savedAt: Date.now() });
    if (!msaved) state.cacheSaveError = 'ذخیرهٔ آفلاین روی دستگاه ناموفق بود (شاید فضای حافظه کافی نباشد یا ذخیره‌سازی دائمی مجاز نشده باشد)';
  }
  await pruneCache(man);
}
async function loadEngine() {
  if (state.ready && state.ex && state.model) return;
  state.loading = true;
  try { await doLoad(); }
  catch (e) {
    state.ex = null; state.MEM = null; state.model = 0; state.ready = false;
    throw e;
  } finally { state.loading = false; }
}

// ─── تبدیل گفتار به متن (یک زبان صریح در هر اجرا) ──────────────────────
function wordsToText(words) {
  let s = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const t = (w && typeof w.text === 'string') ? w.text : '';
    if (!t) continue;
    if (t === '\n' || t === '\n\n') { s += t; continue; }
    if (s && !w.join && s.charAt(s.length - 1) !== '\n') s += ' ';
    s += t;
  }
  return s.replace(/\n{3,}/g, '\n\n').trim();
}
function toFloat32(a) {
  if (a instanceof Float32Array) return a;
  if (a instanceof ArrayBuffer) return new Float32Array(a);
  if (a && a.buffer instanceof ArrayBuffer && typeof a.length === 'number') {
    return new Float32Array(a.buffer, a.byteOffset || 0, a.length);
  }
  return null;
}
function transcribe(audio, lang) {
  const ex = state.ex;
  const l = cstr(lang);
  const err = ex.tinyasr_alloc(512);
  if (!l[0] || !err) {
    free(l);
    if (err) { try { ex.tinyasr_dealloc(err, 512); } catch (e) {} }
    throw new Error('حافظهٔ موتور TinyASR کافی نیست');
  }
  new Uint8Array(ex.memory.buffer)[err] = 0;
  let f = 0, em = '';
  try {
    f = ex.tinyasr_file_new(state.model, l[0], BEAM, err, 512);
    em = str(err);
  } finally {
    free(l);
    try { ex.tinyasr_dealloc(err, 512); } catch (e) {}
  }
  if (!f) throw new Error('شروع تشخیص TinyASR ناموفق بود' + (em ? ': ' + em : ''));
  const words = [];
  function drain() {
    for (;;) {
      const r = ex.tinyasr_file_next(f);
      if (!r) break;
      try {
        const ws = JSON.parse(str(r));
        if (Array.isArray(ws)) for (let i = 0; i < ws.length; i++) words.push(ws[i]);
      } catch (e) {}
    }
  }
  try {
    for (let off = 0; off < audio.length; off += PUSH_SAMPLES) {
      const end = Math.min(off + PUSH_SAMPLES, audio.length);
      const ch = (off === 0 && end === audio.length) ? audio : audio.subarray(off, end);
      withPcm(ch, function (p) { ex.tinyasr_file_push(f, p, ch.length); });
      drain();
    }
    ex.tinyasr_file_finish(f);
    drain();
  } finally {
    try { ex.tinyasr_file_free(f); } catch (e) {}
  }
  return wordsToText(words);
}

// ─── پیام‌ها (پردازش سریالی: run تا پایان load صبر می‌کند) ───────────────
async function handleMessage(m) {
  try {
    if (m.type === 'config') {
      const b = (m && typeof m.base === 'string') ? m.base : '';
      if (/^https?:\/\//i.test(b)) {
        try { baseOverride = new URL(b.endsWith('/') ? b : b + '/'); } catch (e) {}
      }
    } else if (m.type === 'load') {
      const t0 = performance.now();
      await loadEngine();
      self.postMessage({
        type: 'ready', ms: Math.round(performance.now() - t0), model: state.actualModel,
        wasm: state.wasmKind, bytes: state.bytesLoaded, offline: cacheSummary()
      });
    } else if (m.type === 'run') {
      const t0 = performance.now();
      await loadEngine();
      const audio = toFloat32(m.audio);
      if (!audio || !audio.length) {
        self.postMessage({ type: 'result', id: m.id || 0, text: '', ms: 0, model: state.actualModel });
        return;
      }
      const lang = String(m.language || 'fa').toLowerCase();
      if (LANGS.indexOf(lang) < 0) {
        throw new Error('زبان درخواستی برای موتور TinyASR پشتیبانی نمی‌شود (فقط fa یا en)');
      }
      const text = transcribe(audio, lang);
      self.postMessage({
        type: 'result', id: m.id || 0, text: text,
        ms: Math.round(performance.now() - t0), model: state.actualModel
      });
    } else if (m.type === 'cache-status') {
      const st = await cacheStatusNow();
      st.id = m.id || 0;
      self.postMessage(st);
    } else if (m.type === 'clear-cache') {
      const cleared = await cacheClear();
      self.postMessage({ type: 'cache-cleared', id: m.id || 0, ok: !!cleared });
    }
  } catch (e) {
    self.postMessage({
      type: 'error', id: m.id || 0, stage: m.type || 'unknown',
      message: (e && e.message) ? String(e.message) : String(e),
      stack: String((e && e.stack) || '').slice(0, 800)
    });
  }
}
let chain = Promise.resolve();
self.onmessage = function (ev) {
  const m = (ev && ev.data) || {};
  chain = chain.then(function () { return handleMessage(m); }).catch(function (e) {
    self.postMessage({
      type: 'error', id: m.id || 0, stage: m.type || 'unknown',
      message: (e && e.message) ? String(e.message) : String(e),
      stack: String((e && e.stack) || '').slice(0, 800)
    });
  });
};

self.postMessage({ type: 'boot' });
