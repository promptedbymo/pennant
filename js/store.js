// Everything is kept in this browser's IndexedDB. Nothing is sent anywhere.
import { assets } from './render.js';
import { uid, FONTS } from './state.js';
const db = new Promise((ok, no) => {
  const r = indexedDB.open('sariya-canvas', 1); // storage key from the first version: renaming it would hide designs people already saved
  r.onupgradeneeded = () => { for (const s of ['designs', 'assets', 'fonts']) r.result.createObjectStore(s, { keyPath: 'id' }); r.result.createObjectStore('kv'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (store, mode, f) => { const t = (await db).transaction(store, mode), q = f(t.objectStore(store)); return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const get = (s, k) => run(s, 'readonly', o => o.get(k));
export const all = s => run(s, 'readonly', o => o.getAll());
export const put = (s, v, k) => run(s, 'readwrite', o => k === undefined ? o.put(v) : o.put(v, k));
export const del = (s, k) => run(s, 'readwrite', o => o.delete(k));

export const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file could not be read as an image.')); i.src = src; });
export async function hydrate(ids) {
  await Promise.all([...new Set(ids)].filter(i => i && !assets.has(i)).map(async id => {
    const a = await get('assets', id); if (a) try { assets.set(id, { img: await loadImg(a.data), w: a.w, h: a.h, data: a.data }); } catch { /* leave the frame empty */ }
  }));
}
export const docAssets = d => d.pages.flatMap(p => p.els.map(e => e.asset)).filter(Boolean);
export async function addAsset(data, name = 'Image', extra = {}) {
  const img = await loadImg(data), a = { id: uid(), name, data, w: img.naturalWidth, h: img.naturalHeight, added: Date.now(), ...extra };
  await put('assets', a); assets.set(a.id, { img, w: a.w, h: a.h, data }); return a;
}
const MAX = 2600;
export async function importFile(file, extra) {
  if (!/^image\//.test(file.type)) throw new Error(`${file.name} is not an image.`);
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url); let w = img.naturalWidth || 1200, h = img.naturalHeight || 1200;
    if (file.type === 'image/svg+xml' && Math.max(w, h) < 1200) { const k = 1200 / Math.max(w, h); w *= k; h *= k; }
    const k = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return await addAsset(file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', .92) : c.toDataURL('image/png'), file.name.replace(/\.[^.]+$/, ''), extra);
  } finally { URL.revokeObjectURL(url); }
}
export async function loadFonts() {
  for (const f of await all('fonts')) try { document.fonts.add(await new FontFace(f.name, f.buf).load()); if (!FONTS.includes(f.name)) FONTS.unshift(f.name); } catch { /* skip a broken font */ }
}
export async function addFont(file) {
  const name = file.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} -]/gu, ' ').trim() || 'My font', buf = await file.arrayBuffer();
  document.fonts.add(await new FontFace(name, buf).load()); await put('fonts', { id: name, name, buf }); if (!FONTS.includes(name)) FONTS.unshift(name); return name;
}
const BRAND = { colors: ['#12211D', '#1746D1', '#FFC629', '#E5402F', '#F4F7F6'], head: 'Bahnschrift', body: 'Segoe UI', logos: [] };
export const loadBrand = async () => ({ ...BRAND, ...(await get('kv', 'brand')) });
export const saveBrand = b => put('kv', b, 'brand');
