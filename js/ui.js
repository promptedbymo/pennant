// Small DOM helpers: elements, icons, popovers, dialogs, toasts and the colour picker.
import { S, emit, SIZES } from './state.js';
export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), n = document.createElement(t || 'div'); if (cls.length) n.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v); else if (k in n && !['list', 'form'].includes(k) && !k.startsWith('aria')) n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat(9).filter(k => k != null && k !== false)); return n;
}
const I = {
  template: 'M3 3h6v14H3zM11 3h6v5h-6zM11 10h6v7h-6z', text: 'M4 6V4h12v2M10 4v12M7.5 16h5', shape: 'M3 17 8 6l5 11zM13 3.5a3.5 3.5 0 1 1 0 7', image: 'M3 4h14v12H3zM3 13l4-4 4 4 2-2 4 4M13 7.5h.1',
  pattern: 'M3 7c2.3-3 4.7 3 7 0s4.7 3 7 0M3 13c2.3-3 4.7 3 7 0s4.7 3 7 0', draw: 'M4 16c4 1 3-5 6-4s1 4 6 2M9 10l6-7 2 2-7 6', brand: 'M5 18V2M5 3h11l-3 3.5 3 3.500H5',
  undo: 'M7 4 3 8l4 4M3 8h9a5 4.5 0 0 1 0 9H8', redo: 'm13 4 4 4-4 4M17 8H8a5 4.5 0 0 0 0 9h4', plus: 'M10 4v12M4 10h12', minus: 'M4 10h12', copy: 'M7 7h10v10H7zM4 13H3V3h10v1', trash: 'M4 6h12M8 6V3h4v3M5.5 6l1 11h7l1-11',
  eye: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5zM10 8a2 2 0 1 0 .1 0', eyeoff: 'M3 3l14 14M5 6.500C3 8 2 10 2 10s3 5 8 5c1.5 0 2.8-.4 4-1M9 5h1c5 0 8 5 8 5l-1.5 2', lock: 'M5 9h10v8H5zM7 9V6a3 3 0 0 1 6 0v3', unlock: 'M5 9h10v8H5zM7 9V5a3 3 0 0 1 5.7-1',
  up: 'M10 16V4M5 9l5-5 5 5', down: 'M10 4v12M5 11l5 5 5-5', top: 'M4 3h12M10 17V7M6 11l4-4 4 4', bottom: 'M4 17h12M10 3v10M6 9l4 4 4-4', flipx: 'M10 2v16M8 5v10H2zM12 5v10h6z', flipy: 'M2 10h16M5 8h10V2zM5 12h10v6z',
  al: 'M3 2v16M6 5h11v3H6zM6 12h6v3H6z', ac: 'M10 2v16M4 5h12v3H4zM7 12h6v3H7z', ar: 'M17 2v16M3 5h11v3H3zM8 12h6v3H8z', at: 'M2 3h16M5 6h3v11H5zM12 6h3v6h-3z', am: 'M2 10h16M5 4h3v12H5zM12 7h3v6h-3z', ab: 'M2 17h16M5 3h3v11H5zM12 8h3v6h-3z',
  dh: 'M3 3v14M17 3v14M8 6h4v8H8z', dv: 'M3 3h14M3 17h14M6 8h8v4H6z', tl: 'M3 5h14M3 10h8M3 15h11', tc: 'M3 5h14M6 10h8M4.5 15h11', tr: 'M3 5h14M9 10h8M6 15h11', close: 'M5 5l10 10M15 5 5 15', group: 'M3 3h9v9H3zM8 8h9v9H8z', back: 'M12 4l-6 6 6 6', fit: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4' };
export const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n]); s.append(p); return s; };
export const ib = (i, label, onclick, o = {}) => h('button.ib' + (o.on ? '.on' : ''), { type: 'button', title: label, 'aria-label': label, 'aria-pressed': o.on == null ? null : String(!!o.on), disabled: !!o.disabled, onclick }, icon(i));
export const mark = () => { const d = h('span.mark', { 'aria-hidden': 'true' }); d.innerHTML = '<svg viewBox="0 0 32 32"><path d="M14 3h2.600v26H14z" fill="currentColor"/><path d="M18.5 5C25 11 28 17 28.5 24h-10z" fill="#FFC629"/><path d="M12 11C8 15 5 19.5 4 24h8z" fill="#E5402F"/><path d="M4 27h25l-2.5 3h-20z" fill="currentColor"/></svg>'; return d; };

let tt; export function toast(msg) { document.querySelector('.toast')?.remove(); const t = h('div.toast', { role: 'status' }, msg); document.body.append(t); clearTimeout(tt); tt = setTimeout(() => t.remove(), 3800); }
export const guard = f => async (...a) => { try { return await f(...a); } catch (e) { console.error(e); toast(e.message || 'That did not work. Please try again.'); } };

let pop; export const closePop = () => { if (!pop) return; const p = pop; pop = null; p.remove(); p.done?.(); };
export function popover(anchor, body, done) {
  closePop(); const p = h('div.pop', body); p.done = done; (anchor.closest('dialog') || document.body).append(p); const r = anchor.getBoundingClientRect(), b = p.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, r.right - b.width)) + 'px'; p.style.top = Math.max(8, r.bottom + 6 + b.height > innerHeight ? Math.max(8, r.top - b.height - 6) : r.bottom + 6) + 'px'; pop = p; return p;
}
addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target)) closePop(); }, true);
addEventListener('keydown', e => { if (pop && e.key === 'Escape') { e.stopPropagation(); closePop(); } }, true);

export function dialog(title, body, cls = '') {
  const d = h('dialog' + (cls && '.' + cls), h('header', h('h2', title), ib('close', 'Close', () => d.close())), body);
  d.addEventListener('close', () => { closePop(); d.remove(); }); document.body.append(d); d.showModal(); return d;
}
export const confirmBox = (title, text, yes) => new Promise(ok => { let r = false; const d = dialog(title, h('div', h('p', text), h('div.row.end', h('button.btn', { onclick: () => d.close() }, 'Keep it'), h('button.btn.danger', { onclick: () => { r = true; d.close(); } }, yes))), 'small'); d.addEventListener('close', () => ok(r)); });

export const pick = (accept, multiple = false) => new Promise(ok => { const i = h('input', { type: 'file', accept, multiple }); i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click(); });
const BASIC = ['#12211D', '#5E6F69', '#B9C6C1', '#FFFFFF', '#1746D1', '#19A7CE', '#0E8F6E', '#8BC34A', '#FFC629', '#FF7A1A', '#E5402F', '#F26CA7', '#7B2D8B', '#6B4226'];
export const css = f => !f || f === 'none' ? 'none' : typeof f === 'string' ? f : `linear-gradient(${f.angle + 90}deg, ${f.from}, ${f.to})`;
export function docColours() { const s = new Set(); const a = f => f && f !== 'none' && (typeof f === 'string' ? s.add(f.toUpperCase()) : (s.add(f.from.toUpperCase()), s.add(f.to.toUpperCase())));
  S.doc?.pages.forEach(p => { a(p.bg); p.els.forEach(e => { if (e.type === 'text') a(e.color); if (e.type === 'pattern') { a(e.c1); a(e.c2); } if (e.type === 'shape') { a(e.fill); if (e.strokeW) a(e.stroke); } if (e.type === 'path') a(e.stroke); }); }); return [...s].slice(0, 21); }

// A swatch that opens the picker. onInput runs live, onDone once when the picker closes.
export function colour(label, value, onInput, { gradient = false, none = false, onDone = () => {} } = {}) {
  let v = value; const sw = h('button.swatch', { type: 'button', 'aria-label': `${label}: ${typeof v === 'string' ? v : 'gradient'}`, title: label });
  const show = () => { sw.style.background = v === 'none' ? '' : css(v); sw.classList.toggle('none', v === 'none'); }; show();
  sw.onclick = () => {
    const box = h('div.picker'); let end = 'from';
    const cur = () => typeof v === 'object' ? v[end] : v === 'none' ? '#FFFFFF' : v;
    const set = c => { v = typeof v === 'object' ? { ...v, [end]: c } : c; show(); onInput(v); draw(); };
    const row = (t, list) => list.length ? [h('small', t), h('div.chips', list.map(c => h('button.chip', { type: 'button', title: c, 'aria-label': c, style: { background: c }, onclick: () => set(c) })))] : [];
    const draw = () => {
      const c = cur(), hex = /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000';
      box.replaceChildren(
        gradient || none ? h('div.seg', [['Solid', typeof v === 'string' && v !== 'none', () => { v = cur(); }], gradient && ['Gradient', typeof v === 'object', () => { v = typeof v === 'object' ? v : { from: cur(), to: '#FFC629', angle: 45 }; }], none && ['None', v === 'none', () => { v = 'none'; }]].filter(Boolean).map(([t, on, f]) => h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => { f(); show(); onInput(v); draw(); } }, t))) : '',
        ...(v === 'none' ? [] : [typeof v === 'object' ? h('div.seg', ['from', 'to'].map(k => h('button', { type: 'button', 'aria-pressed': String(end === k), onclick: () => { end = k; draw(); } }, k === 'from' ? 'Start' : 'End'))) : '',
          h('div.row', h('input', { type: 'color', value: hex, 'aria-label': 'Pick a colour', oninput: e => { v = typeof v === 'object' ? { ...v, [end]: e.target.value.toUpperCase() } : e.target.value.toUpperCase(); show(); onInput(v); txt.value = cur(); } }), txtBox(c)),
          typeof v === 'object' ? slider('Angle', v.angle, 0, 360, a => { v = { ...v, angle: a }; show(); onInput(v); }, () => {}, '°') : '',
          ...row('Brand', S.brand?.colors || []), ...row('In this design', docColours()), ...row('Basics', BASIC)]));
    };
    let txt; const txtBox = c => txt = h('input', { type: 'text', value: c, 'aria-label': 'Hex colour', spellcheck: false, onchange: e => { let x = e.target.value.trim(); if (/^#?[0-9a-f]{3}$/i.test(x)) x = x.replace('#', '').replace(/./g, '$&$&'); if (/^#?[0-9a-f]{6}$/i.test(x)) set('#' + x.replace('#', '').toUpperCase()); else toast('Use a hex colour such as #1746D1.'); } });
    draw(); popover(sw, box, onDone);
  };
  return sw;
}
export function slider(label, value, min, max, onInput, onDone, unit = '', step = 1) {
  const out = h('output', value + unit); let cur = +value;
  const go = v => { cur = v; out.textContent = v + unit; onInput(v); };
  return h('label.slider', h('span', label), h('input', { type: 'range', min, max, step, value, oninput: e => go(+e.target.value), onchange: () => onDone(cur) }), out);
}
export const sizeGrid = pickSize => h('div.sizes', SIZES.map(([n, w, H]) => { const k = 54 / Math.max(w, H); return h('button', { type: 'button', onclick: () => pickSize(w, H, n) }, h('i', { style: { width: w * k + 'px', height: H * k + 'px' } }), h('b', n), h('small', `${w} x ${H}`)); }));
export const field = (label, input) => h('label.field', h('span', label), input);
