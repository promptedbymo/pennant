// Shared editor state, undo history and a tiny event bus.
export const S = { doc: null, designId: null, page: 0, sel: new Set(), view: { z: 1, x: 0, y: 0 }, mode: 'select', reframe: null, editing: null,
  pen: { color: '#1746D1', width: 10, alpha: 1 }, brand: null };
const subs = {};
export const on = (e, f) => (subs[e] ??= []).push(f);
export const emit = (e, x) => (subs[e] || []).forEach(f => f(x));

let hist = [], at = -1;
export const page = () => S.doc.pages[S.page];
export const els = () => page().els;
export const selected = () => els().filter(e => S.sel.has(e.id));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

export function openDoc(doc, id) {
  Object.assign(S, { doc, designId: id, page: 0, sel: new Set(), mode: 'select', reframe: null, editing: null });
  hist = [JSON.stringify(doc)]; at = 0;
}
// keepPanel: the inspector control that made the change keeps focus instead of being rebuilt
export function commit(keepPanel = false) {
  const j = JSON.stringify(S.doc);
  if (j === hist[at]) return;
  hist = hist.slice(Math.max(0, at - 99), at + 1); hist.push(j); at = hist.length - 1;
  emit('doc', keepPanel); emit('save');
}
function travel(d) {
  if (!hist[at + d]) return;
  at += d; S.doc = JSON.parse(hist[at]);
  S.page = Math.min(S.page, S.doc.pages.length - 1); S.reframe = null;
  const ids = new Set(els().map(e => e.id)); S.sel = new Set([...S.sel].filter(i => ids.has(i)));
  emit('doc'); emit('sel'); emit('save');
}
export const undo = () => travel(-1), redo = () => travel(1);
export const canUndo = () => at > 0, canRedo = () => at < hist.length - 1;

export function select(ids, add = false) {
  const next = add ? new Set(S.sel) : new Set();
  const groups = new Set();
  for (const id of ids) { next.add(id); const g = els().find(e => e.id === id)?.group; if (g) groups.add(g); }
  if (groups.size) els().forEach(e => { if (groups.has(e.group)) next.add(e.id); });
  S.sel = next; if (S.reframe && !next.has(S.reframe)) S.reframe = null;
  emit('sel');
}

export const SIZES = [
  ['Square post', 1080, 1080, 'Social'], ['Portrait post', 1080, 1350, 'Social'], ['Story or Short', 1080, 1920, 'Social'],
  ['Video thumbnail', 1280, 720, 'Video'], ['Channel banner', 2560, 1440, 'Video'], ['Slides 16:9', 1920, 1080, 'Slides'],
  ['A4 page', 1240, 1754, 'Print'], ['A4 landscape', 1754, 1240, 'Print'], ['Invitation 5 x 7', 1500, 2100, 'Print'],
  ['Business card', 1050, 600, 'Print'], ['Logo', 1000, 1000, 'Brand'] ];

export const FONTS = ['Bahnschrift', 'Segoe UI', 'Segoe UI Black', 'Arial', 'Arial Black', 'Impact', 'Franklin Gothic Medium', 'Trebuchet MS', 'Verdana', 'Candara', 'Corbel',
  'Georgia', 'Palatino Linotype', 'Constantia', 'Cambria', 'Sitka Text', 'Times New Roman', 'Gabriola', 'Ink Free', 'Segoe Print', 'Segoe Script', 'Courier New', 'Consolas'];

const base = { x: 0, y: 0, w: 200, h: 200, rot: 0, opacity: 1 };
export const make = {
  text: o => ({ ...base, id: uid(), type: 'text', name: 'Text', text: 'Your text', font: 'Bahnschrift', size: 60, weight: 400, italic: false, underline: false, upper: false,
    align: 'left', color: '#12211D', ls: 0, lh: 1.15, fx: 'none', fxColor: '#FFC629', curve: 0, ...o }),
  shape: o => ({ ...base, id: uid(), type: 'shape', name: 'Shape', kind: 'rect', fill: '#1746D1', stroke: '#12211D', strokeW: 0, radius: 0, ...o }),
  image: o => ({ ...base, id: uid(), type: 'image', name: 'Image', asset: null, mask: 'rect', radius: 0, zoom: 1, px: .5, py: .5,
    adj: { brightness: 100, contrast: 100, saturate: 100, warmth: 0, blur: 0, grayscale: 0 }, ...o }),
  pattern: o => ({ ...base, id: uid(), type: 'pattern', name: 'Pattern', kind: 'dots', c1: '#F4F7F6', c2: '#1746D1', n: 14, ...o }),
  path: o => ({ ...base, id: uid(), type: 'path', name: 'Drawing', pts: [], stroke: '#1746D1', strokeW: 10, ...o }) };
export const newPage = (o = {}) => ({ id: uid(), bg: '#FFFFFF', els: [], ...o });
export const newDoc = (title, w, h, pages) => ({ v: 1, title, w, h, pages: pages || [newPage()] });

// Anything read from a file or the clipboard goes through here before it reaches the editor.
export function cleanEl(e) {
  if (!e || !make[e.type]) return null;
  const d = make[e.type]({}), out = { ...d };
  for (const k of [...Object.keys(d), 'flipX', 'flipY', 'locked', 'hidden', 'group', 'shadow', 'dash']) {
    const v = e[k]; if (v === undefined || k === 'id') continue;
    if (typeof d[k] === 'number') { if (Number.isFinite(v)) out[k] = v; }
    else if (k === 'pts') out.pts = Array.isArray(v) ? v.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(p => [p[0], p[1]]) : [];
    else if (k === 'adj') { for (const a in d.adj) if (Number.isFinite(v?.[a])) out.adj = { ...out.adj, [a]: v[a] }; }
    else if (k === 'shadow') { if (v && Number.isFinite(v.blur)) out.shadow = { color: String(v.color), blur: v.blur, x: +v.x || 0, y: +v.y || 0 }; }
    else if (k === 'fill') out.fill = cleanFill(v);
    else if (['flipX', 'flipY', 'locked', 'hidden', 'italic', 'underline', 'upper'].includes(k)) out[k] = !!v;
    else if (v === null || typeof v === 'string' || typeof v === 'number') out[k] = v;
  }
  out.w = Math.max(1, out.w); out.h = Math.max(1, out.h);
  return out;
}
export const cleanFill = v => v && typeof v === 'object' ? { from: String(v.from), to: String(v.to), angle: +v.angle || 0 } : String(v ?? '#FFFFFF');
export function cleanDoc(d) {
  const n = v => Math.round(Math.min(8000, Math.max(40, +v || 1080)));
  if (!d || !Array.isArray(d.pages) || !d.pages.length) throw new Error('This file is not a Sariya Canvas design.');
  return { v: 1, title: String(d.title || 'Untitled design').slice(0, 120), w: n(d.w), h: n(d.h),
    pages: d.pages.map(p => newPage({ bg: cleanFill(p.bg), els: (Array.isArray(p.els) ? p.els : []).map(cleanEl).filter(Boolean) })) };
}
