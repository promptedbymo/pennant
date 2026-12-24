// App shell: home screen, editor chrome, trays, inspector, layers, pages, resize and export.
import { S, on, emit, page, els, selected, select, commit, undo, redo, canUndo, canRedo, openDoc, uid, make, newDoc, newPage, FONTS, cleanDoc } from './state.js';
import { assets, pageCanvas, SHAPES, LINES, PATTERNS, isLine, fitText, scaleEl, drawEl } from './render.js';
import { get, all, put, del, hydrate, docAssets, importFile, loadFonts, addFont, loadBrand, saveBrand } from './store.js';
import { TEMPLATES } from './templates.js';
import * as X from './export.js';
import * as E from './editor.js';
import { openCutout } from './bgdialog.js';
import { h, icon, ib, mark, toast, guard, popover, closePop, dialog, confirmBox, pick, colour, slider, sizeGrid, field, css, docColours } from './ui.js';

const root = document.getElementById('app');
const tplPages = t => t.pages().map(p => ({ ...p, id: uid() }));
const fitCanvas = (doc, pg, max) => pageCanvas(doc, pg, max / Math.max(doc.w, doc.h) * Math.min(2, devicePixelRatio || 1));
const thumbs = new Map(); const tplThumb = t => { if (!thumbs.has(t)) thumbs.set(t, fitCanvas(t, t.pages()[0], 260).toDataURL()); return h('img', { src: thumbs.get(t), alt: '' }); };

// ---------- saving ----------
let saveT, saved; const flush = async () => {
  clearTimeout(saveT); saveT = null; if (!S.doc) return; const { designId: id, doc } = S;
  try { await put('designs', { id, title: doc.title, updated: Date.now(), doc: JSON.parse(JSON.stringify(doc)), thumb: pageCanvas(doc, doc.pages[0], 420 / Math.max(doc.w, doc.h)).toDataURL('image/png') }); if (saved?.isConnected) saved.textContent = 'Saved on this computer'; }
  catch (e) { console.error(e); if (saved) saved.textContent = 'Not saved'; toast('This design could not be saved. The browser may be out of storage.'); }
};
on('save', () => { if (saved) saved.textContent = 'Saving'; clearTimeout(saveT); saveT = setTimeout(flush, 500); });
addEventListener('visibilitychange', () => { if (document.hidden && saveT) flush(); }); addEventListener('pagehide', () => { if (saveT) flush(); });
async function create(doc) { const id = uid(); await put('designs', { id, title: doc.title, updated: Date.now(), doc, thumb: pageCanvas(doc, doc.pages[0], 420 / Math.max(doc.w, doc.h)).toDataURL('image/png') }); location.hash = '#/d/' + id; }
const openFile = guard(async () => { const [f] = await pick('.sariya,application/json'); if (f) await create(await X.openProject(f)); });

// ---------- home ----------
async function home() {
  if (S.doc) { E.endText(); if (saveT) await flush(); } S.doc = null; document.title = 'Sariya Canvas';
  const mine = (await all('designs')).sort((a, b) => b.updated - a.updated);
  const w = h('input', { type: 'number', value: 1200, min: 40, max: 8000, 'aria-label': 'Width in pixels' }), H = h('input', { type: 'number', value: 800, min: 40, max: 8000, 'aria-label': 'Height in pixels' });
  const custom = h('form.custom', { onsubmit: guard(async e => { e.preventDefault(); await create(cleanDoc(newDoc('Untitled design', +w.value, +H.value))); }) }, w, 'x', H, 'px', h('button.btn', 'Create'));
  let tag = 'All'; const grid = h('div.gallery'), tabs = h('div.seg');
  const draw = () => { tabs.replaceChildren(...['All', ...new Set(TEMPLATES.map(t => t.tag))].map(t => h('button', { type: 'button', 'aria-pressed': String(t === tag), onclick: () => { tag = t; draw(); } }, t)));
    grid.replaceChildren(...TEMPLATES.filter(t => tag === 'All' || t.tag === tag).map(t => h('button.tpl', { type: 'button', onclick: guard(() => create(newDoc(t.name, t.w, t.h, tplPages(t)))) }, h('span.pic', tplThumb(t)), h('b', t.name), h('small', `${t.w} x ${t.h}${t.pages().length > 1 ? `, ${t.pages().length} pages` : ''}`)))); }; draw();
  const card = d => h('div.mine', h('a.pic', { href: '#/d/' + d.id, 'aria-label': 'Open ' + d.title }, h('img', { src: d.thumb, alt: '' })), h('div.meta', h('div', h('b', d.title), h('small', new Date(d.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))),
    ib('copy', 'Duplicate ' + d.title, guard(async () => { await put('designs', { ...d, id: uid(), title: d.title + ' copy', updated: Date.now(), doc: { ...d.doc, title: d.title + ' copy' } }); home(); })), ib('trash', 'Delete ' + d.title, guard(async () => { if (await confirmBox('Delete this design?', `"${d.title}" will be removed from this computer. This cannot be undone.`, 'Delete design')) { await del('designs', d.id); home(); } }))));
  root.className = 'home'; root.replaceChildren(
    h('header.masthead', h('div.word', mark(), h('span', 'Sariya Canvas')), h('button.btn.ghost', { onclick: openFile }, 'Open a design file')),
    h('main', h('section.start', h('div.pitch', h('h1', 'What are you making?'), h('p', 'Pick a size to start from a blank page, or a template below.'), custom), sizeGrid(guard((a, b, n) => create(newDoc(n, a, b))))),
      mine.length ? h('section', h('h2', 'Your designs'), h('div.gallery', mine.map(card))) : '', h('section', h('div.row.between', h('h2', 'Templates'), tabs), grid)));
}

// ---------- editor chrome ----------
let ui = {}, tray = null, tab = 'style';
async function editor(id) {
  if (S.doc && saveT) await flush();
  const rec = await get('designs', id); if (!rec) { toast('That design is not on this computer.'); location.hash = '#/'; return; }
  await hydrate([...docAssets(rec.doc), ...S.brand.logos]); openDoc(rec.doc, id); document.title = rec.title + ' - Sariya Canvas'; tray = null; tab = 'style';
  const title = h('input.title', { value: rec.doc.title, 'aria-label': 'Design name', onchange: e => { S.doc.title = e.target.value.trim() || 'Untitled design'; e.target.value = S.doc.title; document.title = S.doc.title + ' - Sariya Canvas'; commit(true); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
  saved = h('span.saved', { role: 'status' }, 'Saved on this computer');
  ui = { undo: ib('undo', 'Undo (Ctrl+Z)', undo), redo: ib('redo', 'Redo (Ctrl+Y)', redo), title, pages: h('div.pagelist'), panel: h('div.panelbody'), tabs: h('div.tabs', { role: 'tablist' }), stage: h('div.stage'), dock: h('nav.dock', { 'aria-label': 'Add to design' }), tray: h('div.tray', { hidden: true }), zoom: h('button.zoomval', { title: 'Fit page (Ctrl+0)', onclick: E.fit }) };
  root.className = 'editor'; root.replaceChildren(
    h('header.bar', h('a.homebtn', { href: '#/', title: 'All designs', 'aria-label': 'All designs' }, mark()), title, saved, h('div.grow'), ui.undo, ui.redo, h('button.btn.ghost', { onclick: resizeBox }, 'Resize'), h('button.btn.primary', { onclick: exportBox }, 'Export')),
    h('aside.pages', { 'aria-label': 'Pages' }, ui.pages, h('button.btn.addpage', { onclick: () => { S.doc.pages.splice(S.page + 1, 0, newPage({ bg: page().bg })); goPage(S.page + 1); commit(); } }, icon('plus'), 'Page')),
    h('section.work', ui.stage, h('div.zoom', ib('minus', 'Zoom out', () => E.zoomTo(S.view.z / 1.25)), ui.zoom, ib('plus', 'Zoom in', () => E.zoomTo(S.view.z * 1.25))), ui.tray, ui.dock),
    h('aside.panel', { 'aria-label': 'Properties' }, ui.tabs, ui.panel));
  E.mountStage(ui.stage); drawDock(); drawPages(); drawPanel(); hist();
}
const hist = () => { if (!ui.undo) return; ui.undo.disabled = !canUndo(); ui.redo.disabled = !canRedo(); };
on('doc', keep => { if (!S.doc) return; hist(); drawPages(); if (!keep || tab === 'layers') drawPanel(); if (ui.title && document.activeElement !== ui.title) ui.title.value = S.doc.title; });
on('sel', () => { if (S.doc) drawPanel(); }); on('view', () => { if (ui.zoom) ui.zoom.textContent = Math.round(S.view.z * 100) + '%'; });
on('stagedown', () => { if (tray && tray !== 'draw') setTray(null); }); on('mode', m => setTray(m === 'draw' ? 'draw' : null));
on('fillframe', guard(async e => { select([e.id]); await upload(); })); on('library', () => { if (tray === 'images') drawTray(); });
on('quick', k => k === 'text' ? addText(0) : addShape(k));
function goPage(i) { E.endText(); S.page = Math.max(0, Math.min(S.doc.pages.length - 1, i)); S.sel = new Set(); S.reframe = null; emit('sel'); drawPages(); }

let pagesT; function drawPages() { clearTimeout(pagesT); pagesT = setTimeout(() => {
  if (!S.doc || !ui.pages) return; const D = S.doc, one = D.pages.length === 1, k = 92 / Math.max(D.w, D.h);
  ui.pages.replaceChildren(...D.pages.map((p, i) => { const c = pageCanvas(D, p, k * 2); c.style.width = D.w * k + 'px';
    return h('div.pg' + (i === S.page ? '.on' : ''), { draggable: true, ondragstart: e => { e.dataTransfer.setData('text/x-page', i); }, ondragover: e => e.preventDefault(), ondrop: e => { const f = e.dataTransfer.getData('text/x-page'); if (f === '' || +f === i) return; e.preventDefault(); const [m] = S.doc.pages.splice(+f, 1); S.doc.pages.splice(i, 0, m); goPage(i); commit(); } },
      h('button.pgthumb', { 'aria-label': `Page ${i + 1}`, 'aria-current': i === S.page ? 'page' : null, onclick: () => goPage(i), onkeydown: e => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!e.altKey || !d || !S.doc.pages[i + d]) return; e.preventDefault(); e.stopPropagation(); const [m] = S.doc.pages.splice(i, 1); S.doc.pages.splice(i + d, 0, m); goPage(i + d); commit(); } }, c),
      h('div.pgrow', h('span', i + 1), ib('copy', `Duplicate page ${i + 1}`, () => { const q = JSON.parse(JSON.stringify(S.doc.pages[i])), g = {}; q.id = uid(); q.els.forEach(e => { e.id = uid(); if (e.group) e.group = g[e.group] ??= uid(); }); S.doc.pages.splice(i + 1, 0, q); goPage(i + 1); commit(); }), ib('trash', `Delete page ${i + 1}`, () => { S.doc.pages.splice(i, 1); goPage(i <= S.page ? S.page - 1 : S.page); commit(); toast('Page deleted. Undo brings it back.'); }, { disabled: one }))); }));
}, 40); }

// ---------- dock and trays ----------
const DOCK = [['templates', 'template', 'Templates'], ['text', 'text', 'Text'], ['shapes', 'shape', 'Shapes'], ['images', 'image', 'Images'], ['patterns', 'pattern', 'Patterns'], ['draw', 'draw', 'Draw'], ['brand', 'brand', 'Brand kit']];
function drawDock() { ui.dock.replaceChildren(...DOCK.map(([id, i, n]) => h('button', { type: 'button', 'aria-expanded': String(tray === id), onclick: () => setTray(tray === id ? null : id) }, icon(i), n))); }
function setTray(t) { tray = t; S.mode = t === 'draw' ? 'draw' : 'select'; if (t === 'draw') select([]); ui.tray.hidden = !t; ui.tray.className = 'tray ' + (t || ''); drawDock(); if (t) drawTray(); }
const P0 = () => S.doc.w * .05;
function addText(i, at) { const [, size, weight, w] = [['Headline', .1, 700, .8], ['Subheading', .055, 700, .7], ['Body text', .032, 400, .6]][i], b = S.brand, base = Math.min(S.doc.w, S.doc.h * 1.2);
  const e = fitText(make.text({ text: ['Add a headline', 'Add a subheading', 'Add a few lines of body text'][i], size: base * size, weight, w: S.doc.w * w, font: i < 2 ? b.head : b.body, align: 'center', lh: i < 2 ? 1.1 : 1.4 })); E.add(e, at || E.mid()); setTray(null); if (!at) E.editText(e, true); }
const accent = () => S.brand.colors[1] || '#1746D1';
function shapeEl(k, s = Math.min(S.doc.w, S.doc.h) * .3) { return k in LINES ? make.shape({ name: LINES[k], kind: k, w: s * 1.4, h: s * .12, fill: 'none', stroke: accent(), strokeW: s * .025 }) : make.shape({ name: SHAPES[k][0], kind: k, w: s, h: ['wave', 'half', 'swallowtail', 'pennant', 'chevron', 'arrowblock'].includes(k) ? s * .6 : s, fill: accent(), stroke: '#12211D' }); }
const addShape = (k, at) => { E.add(shapeEl(k), at || E.mid()); setTray(null); };
// A tray item: click adds it to the middle, dragging drops it where you let go.
function item(label, preview, place, cls = '') {
  const b = h('button.item' + cls, { type: 'button', title: label, 'aria-label': label }, preview); let s = null, ghost;
  b.onpointerdown = e => { if (e.button) return; s = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (!s) return; if (!ghost && Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 8) { ghost = preview.cloneNode(true); if (preview.tagName === 'CANVAS') ghost.getContext('2d').drawImage(preview, 0, 0); ghost.classList.add('dragghost'); document.body.append(ghost); ui.tray.classList.add('faded'); } if (ghost) ghost.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 40}px)`; };
  const end = e => { if (ghost) { ghost.remove(); ui.tray.classList.remove('faded'); const r = ui.stage.getBoundingClientRect(); if (e.type === 'pointerup' && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) guard(place)(E.toPage(e)); b.dataset.dragged = 1; } s = ghost = null; };
  b.onpointerup = end; b.onpointercancel = end; b.onclick = () => { if (b.dataset.dragged) { delete b.dataset.dragged; return; } guard(place)(); }; return b;
}
function mini(el, w = 56, H = 56) { const c = h('canvas'), d = 2, m = 5; c.width = w * d; c.height = H * d; c.style.width = w + 'px'; const x = c.getContext('2d'), k = Math.min((w - m * 2) / el.w, (H - m * 2) / el.h) * d; x.translate((c.width - el.w * k) / 2, (c.height - el.h * k) / 2); x.scale(k, k); drawEl(x, { ...el, x: 0, y: 0 }, { scale: k }); return c; }
const imgTile = a => item(a.name, h('img', { src: a.data, alt: '', draggable: false }), at => { setTray(null); return E.placeAsset(a.id, at); });
const upload = async () => { const f = await pick('image/png,image/jpeg,image/webp,image/gif,image/svg+xml', true); if (f.length) { await E.addFiles(f); setTray(null); } };
function applyTemplate(t) {
  const D = S.doc, blank = D.pages.length === 1 && !els().length, ps = tplPages(t);
  if (blank) { D.w = t.w; D.h = t.h; D.pages = ps; S.page = 0; } else { ps.forEach(p => rescale(p, t.w, t.h, D.w, D.h)); D.pages.splice(S.page + 1, 0, ...ps); S.page++; toast('Added as a new page, scaled to this design.'); }
  S.sel = new Set(); commit(); emit('sel'); setTray(null); E.fit();
}
async function drawTray() {
  const T = ui.tray, now = tray, g = (...k) => h('div.items', ...k);
  if (tray === 'templates') T.replaceChildren(g(TEMPLATES.map(t => h('button.tpl', { type: 'button', onclick: guard(() => applyTemplate(t)) }, h('span.pic', tplThumb(t)), h('b', t.name)))));
  if (tray === 'text') T.replaceChildren(h('div.texts', ['Headline', 'Subheading', 'Body text'].map((n, i) => { const s = h('span', { style: { fontFamily: `"${i < 2 ? S.brand.head : S.brand.body}"`, fontSize: [30, 21, 15][i] + 'px', fontWeight: i < 2 ? 700 : 400 } }, n); return item(n, s, at => addText(i, at), '.wide'); })),
    g([['Ticket', { fx: 'block', font: 'Bahnschrift', weight: 700, fxColor: '#FFC629' }], ['Echo', { fx: 'echo', font: 'Arial Black', color: '#E5402F', fxColor: '#12211D' }], ['Hollow', { fx: 'hollow', font: 'Impact', color: '#1746D1' }], ['Rainbow', { curve: 45, font: 'Georgia', weight: 700, color: '#0E8F6E' }], ['Letter', { font: 'Segoe Script', color: '#7B2D8B' }], ['Wide caps', { upper: true, ls: 260, font: 'Segoe UI', weight: 700 }]].map(([n, o]) => { const mk = s => { const e = make.text({ name: n, text: n, size: s, lh: 1.3, align: 'center', ...o }); e.w = s * (n.length * .8 + 1.4) * (o.ls ? 1.35 : 1); return fitText(e); }; return item(n, mini(mk(40), 124, 72), at => { E.add(mk(S.doc.w * .1), at || E.mid()); setTray(null); }); })));
  if (tray === 'shapes') T.replaceChildren(g([...Object.keys(LINES), ...Object.keys(SHAPES)].map(k => item(k in LINES ? LINES[k] : SHAPES[k][0], mini({ ...shapeEl(k, 100), ...(k in LINES ? { stroke: '#12211D', strokeW: 6, h: 30 } : { fill: '#12211D' }) }), at => addShape(k, at)))));
  if (tray === 'patterns') T.replaceChildren(g(Object.keys(PATTERNS).map((k, i) => { const c = [['#F4F7F6', '#1746D1'], ['#FFC629', '#12211D'], ['#FFFFFF', '#E5402F'], ['#0E4D4A', '#156560'], ['#CFE8F5', '#1746D1'], ['#F26CA7', '#FFD3E0'], ['#12211D', '#FFC629'], ['#FFFFFF', '#B9C6C1'], ['#F7E9C8', '#C08A2B'], ['#3A2E8C', '#FFC629']][i], mk = s => make.pattern({ name: PATTERNS[k], kind: k, c1: c[0], c2: c[1], w: s * 1.4, h: s, n: 9 }); return item(PATTERNS[k], mini(mk(100), 104, 78), at => { E.add(mk(Math.min(S.doc.w, S.doc.h) * .5), at || E.mid()); setTray(null); }); })));
  if (tray === 'draw') T.replaceChildren(h('div.row', colour('Pen colour', S.pen.color, v => S.pen.color = v), slider('Width', S.pen.width, 1, 80, v => S.pen.width = v, () => {}, ' px'), slider('Opacity', S.pen.alpha * 100, 10, 100, v => S.pen.alpha = v / 100, () => {}, '%'), h('button.btn.primary', { onclick: () => setTray(null) }, 'Done')));
  if (tray === 'images') { const lib = (await all('assets')).filter(a => !a.hidden).sort((a, b) => b.added - a.added); if (tray !== now) return;
    T.replaceChildren(h('div.row', h('button.btn.primary', { onclick: guard(upload) }, 'Upload images'), h('p.hint', 'Or drop files straight on the page, or paste with Ctrl+V.')), h('h3', 'Frames'), g(['rect', 'ellipse', 'arch', 'hexagon', 'pebble', 'sail', 'heart', 'star', 'diamond', 'drop'].map(k => { const mk = s => make.image({ name: SHAPES[k][0] + ' frame', mask: k, w: s, h: k === 'arch' || k === 'drop' ? s * 1.25 : s }); return item(SHAPES[k][0] + ' frame', mini(mk(100)), at => { E.add(mk(Math.min(S.doc.w, S.doc.h) * .45), at || E.mid()); setTray(null); toast('Double-click the frame to choose a picture for it.'); }); })),
      lib.length ? h('h3', 'Your pictures') : '', lib.length ? g(lib.map(a => h('div.libitem', imgTile(a), ib('close', `Remove ${a.name} from this list`, guard(async () => { await put('assets', { ...a, hidden: true }); drawTray(); })))) ) : ''); }
  if (tray === 'brand') { await hydrate(S.brand.logos); if (tray !== now) return; const b = S.brand, keep = () => saveBrand(b), again = () => { keep(); drawTray(); };
    T.replaceChildren(h('div.kit', h('div', h('h3', 'Colours'), h('div.chips.big', b.colors.map((c, i) => h('span.bc', colour('Brand colour ' + (i + 1), c, v => { b.colors[i] = v; }, { onDone: again }), ib('close', 'Remove colour ' + c, () => { b.colors.splice(i, 1); again(); }))), b.colors.length < 12 ? ib('plus', 'Add a brand colour', () => { b.colors.push(docColours().find(c => !b.colors.includes(c)) || '#19A7CE'); again(); }) : ''), h('button.btn', { onclick: () => { recolour(); setTray(null); } }, 'Use brand colours on this page')),
      h('div', h('h3', 'Fonts'), field('Headings', fontSel(b.head, v => { b.head = v; again(); })), field('Body', fontSel(b.body, v => { b.body = v; again(); })), h('div.row', h('button.btn', { onclick: () => { const L = S.doc.pages.flatMap(p => p.els).filter(e => e.type === 'text'), m = Math.max(0, ...L.map(e => e.size)); L.forEach(e => { e.font = e.size > m * .45 ? b.head : b.body; fitText(e); }); commit(); setTray(null); } }, 'Use brand fonts everywhere'), h('button.btn', { onclick: guard(async () => { const [f] = await pick('.ttf,.otf,.woff,.woff2'); if (f) { const n = await addFont(f); toast(`${n} is ready to use.`); drawTray(); } }) }, 'Add a font file'))),
      h('div', h('h3', 'Logos'), h('div.items', b.logos.filter(i => assets.has(i)).map(i => h('div.libitem', imgTile({ id: i, name: 'Logo', data: assets.get(i).data }), ib('close', 'Remove logo', () => { b.logos = b.logos.filter(x => x !== i); again(); })))), h('button.btn', { onclick: guard(async () => { const f = await pick('image/*', true); for (const x of f) b.logos.push((await importFile(x, { hidden: true })).id); again(); }) }, 'Upload logo')))); }
}
// Maps the page's colours onto the brand's from darkest to lightest, so text stays readable.
function recolour() {
  const lum = c => { const n = parseInt(c.slice(1), 16); return .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255); }, b = [...S.brand.colors].sort((a, c) => lum(a) - lum(c)); if (!b.length) return toast('Add a brand colour first.');
  const set = new Set(), walk = f => { const m = v => /^#[0-9a-f]{6}$/i.test(v) ? f(v.toUpperCase()) : v, fl = v => v && typeof v === 'object' ? { ...v, from: m(v.from), to: m(v.to) } : m(v), p = page(); p.bg = fl(p.bg); p.els.forEach(e => { for (const k of { text: ['color'], shape: ['fill', 'stroke'], pattern: ['c1', 'c2'], path: ['stroke'], image: [] }[e.type]) if (e[k] && (k !== 'stroke' || e.strokeW)) e[k] = fl(e[k]); if (e.type === 'text' && e.fx !== 'none') e.fxColor = m(e.fxColor); }); };
  walk(c => (set.add(c), c)); const from = [...set].sort((a, c) => lum(a) - lum(c)), map = new Map(from.map((c, i) => [c, b[from.length < 2 ? 0 : Math.round(i * (b.length - 1) / (from.length - 1))]])); walk(c => map.get(c)); commit(); toast('Brand colours applied. Undo brings the old ones back.');
}
const fontSel = (v, f) => h('select', { onchange: e => f(e.target.value), style: { fontFamily: `"${v}"` } }, [...new Set([v, ...FONTS])].map(n => h('option', { value: n, selected: n === v, style: { fontFamily: `"${n}"` } }, n)));

// ---------- inspector ----------
function drawPanel() {
  if (!ui.panel || !S.doc) return; const n = S.sel.size;
  ui.tabs.replaceChildren(...[['style', n ? 'Style' : 'Page'], ['layers', 'Layers']].map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; drawPanel(); } }, t)));
  closePopIfOrphan(); const y = ui.panel.scrollTop; ui.panel.replaceChildren(...(tab === 'layers' ? layers() : n ? style() : pageProps()).flat(9).filter(Boolean)); ui.panel.scrollTop = y;
}
const closePopIfOrphan = () => { if (!document.querySelector('.pop')) return; if (!document.querySelector('.pop .picker')) closePop(); };
const sec = (t, ...k) => h('section', t && h('h3', t), ...k), live = () => emit('draw'), done = () => commit(true), num = (label, v, set) => h('label.num', h('span', label), h('input', { type: 'number', value: Math.round(v), onchange: e => { if (e.target.value !== '') { set(+e.target.value); commit(); } } }));
function pageProps() {
  const p = page(); return [sec('Background', h('div.row', colour('Background colour', p.bg, v => { p.bg = v; live(); }, { gradient: true, onDone: done }), h('button.btn', { onclick: () => { S.doc.pages.forEach(q => q.bg = structuredClone(p.bg)); commit(); toast('Background used on every page.'); } }, 'Use on all pages'))),
    sec('Colours on this design', h('div.chips', docColours().map(c => h('span.chip', { style: { background: c }, title: c })))), sec('Size', h('p', `${S.doc.w} x ${S.doc.h} px`), h('button.btn', { onclick: resizeBox }, 'Resize design')),
    sec('Handy keys', h('dl.keys', [['T', 'Add text'], ['P', 'Draw'], ['Space + drag', 'Move around'], ['Ctrl + scroll', 'Zoom'], ['Ctrl + D', 'Duplicate'], ['Ctrl + G', 'Group'], ['[ and ]', 'Back and forward'], ['Alt + drag', 'Drag a copy']].map(([k, t]) => [h('dt', k), h('dd', t)])))];
}
function style() {
  const L = selected(), e = L[0], one = L.length === 1, same = t => L.every(x => x.type === t), out = [], each = f => { L.forEach(f); live(); }, tog = (i, label, on, f) => ib(i, label, () => { f(); commit(); }, { on });
  const letter = (t, label, k, on, off, st) => { const is = e[k] === on; return h('button.ib' + (is ? '.on' : ''), { type: 'button', title: label, 'aria-label': label, 'aria-pressed': String(is), style: st, onclick: () => { each(x => { x[k] = is ? off : on; fitText(x); }); commit(); } }, t); };
  if (L.some(x => x.locked)) out.push(sec('', h('div.note', 'This item is locked.', h('button.btn', { onclick: () => { L.forEach(x => x.locked = false); commit(); emit('sel'); } }, 'Unlock'))));
  if (same('text')) { const f = x => fitText(x); out.push(sec('Text', fontSel(e.font, v => { each(x => { x.font = v; f(x); }); commit(); }), h('div.row', num('Size', e.size, v => L.forEach(x => { x.size = Math.max(4, v); f(x); })), colour('Text colour', e.color, v => each(x => x.color = v), { onDone: done })),
    h('div.row.tight', letter('B', 'Bold', 'weight', 700, 400, 'font-weight:800'), letter('I', 'Italic', 'italic', true, false, 'font-style:italic'), letter('U', 'Underline', 'underline', true, false, 'text-decoration:underline'), letter('AA', 'All capitals', 'upper', true, false), h('i.gap'), [['tl', 'left', 'Align left'], ['tc', 'center', 'Align centre'], ['tr', 'right', 'Align right']].map(([i, v, n]) => tog(i, n, e.align === v, () => L.forEach(x => x.align = v)))),
    slider('Letter gap', e.ls, -100, 600, v => each(x => { x.ls = v; f(x); }), done), slider('Line height', e.lh, .7, 2.5, v => each(x => { x.lh = v; f(x); }), done, '', .05), slider('Curve', e.curve, -100, 100, v => each(x => { x.curve = v; f(x); }), done)),
    sec('Effect', h('div.seg', [['none', 'None'], ['block', 'Ticket'], ['echo', 'Echo'], ['hollow', 'Hollow']].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(e.fx === k), onclick: () => { L.forEach(x => x.fx = k); commit(); } }, n))), ['block', 'echo'].includes(e.fx) ? h('div.row', h('span', 'Effect colour'), colour('Effect colour', e.fxColor, v => each(x => x.fxColor = v), { onDone: done })) : '')); }
  if (same('shape')) { const line = L.every(isLine), any = L.some(isLine); out.push(sec(line ? 'Line' : 'Shape', any ? '' : h('div.row', h('span', 'Fill'), colour('Fill', e.fill, v => each(x => x.fill = v), { gradient: true, none: true, onDone: done })), h('div.row', h('span', line ? 'Colour' : 'Outline'), colour('Outline colour', e.stroke, v => each(x => x.stroke = v), { onDone: done })), slider(line ? 'Thickness' : 'Width', Math.round(e.strokeW), line ? 1 : 0, 80, v => each(x => x.strokeW = v), done, ' px'),
    h('div.seg', [['', 'Solid'], ['dash', 'Dashes'], ['dot', 'Dots']].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String((e.dash || '') === k), onclick: () => { L.forEach(x => x.dash = k); commit(); } }, n))), L.every(x => x.kind === 'rect') ? slider('Round corners', Math.round(e.radius), 0, Math.round(Math.min(e.w, e.h) / 2), v => each(x => x.radius = v), done, ' px') : '')); }
  if (same('pattern')) out.push(sec('Pattern', h('select', { 'aria-label': 'Pattern type', onchange: q => { L.forEach(x => x.kind = q.target.value); commit(); } }, Object.entries(PATTERNS).map(([k, n]) => h('option', { value: k, selected: k === e.kind }, n))), h('div.row', h('span', 'Back'), colour('Pattern back', e.c1, v => each(x => x.c1 = v), { none: true, onDone: done }), h('span', 'Front'), colour('Pattern front', e.c2, v => each(x => x.c2 = v), { onDone: done })), slider('Density', e.n, 3, 50, v => each(x => x.n = v), done), h('button.btn', { onclick: () => { Object.assign(e, { x: 0, y: 0, w: S.doc.w, h: S.doc.h, rot: 0 }); commit(); E.order('bottom'); } }, 'Fill the page behind everything')));
  if (same('path')) out.push(sec('Drawing', h('div.row', h('span', 'Colour'), colour('Drawing colour', e.stroke, v => each(x => x.stroke = v), { onDone: done })), slider('Width', Math.round(e.strokeW), 1, 80, v => each(x => x.strokeW = v), done, ' px')));
  if (one && e.type === 'image') { const swap = guard(async () => { const [f] = await pick('image/*'); if (f) { const a = await importFile(f); Object.assign(e, { asset: a.id, zoom: 1, px: .5, py: .5 }); commit(); } });
    out.push(sec('Picture', h('div.stack', e.asset ? h('button.btn.primary', { onclick: () => openCutout(e.asset, e.name, id => { e.asset = id; commit(); toast('Background removed. Undo brings the original back.'); }) }, 'Cut out background') : '', h('div.row', h('button.btn', { onclick: swap }, e.asset ? 'Replace' : 'Choose picture'), e.asset ? h('button.btn', { onclick: () => E.startReframe(e) }, 'Crop and move') : '')),
      e.asset ? slider('Zoom', Math.round(e.zoom * 100), 100, 600, v => each(x => x.zoom = v / 100), done, '%') : '', field('Frame', h('select', { onchange: q => { e.mask = q.target.value; commit(); } }, Object.entries(SHAPES).map(([k, [n]]) => h('option', { value: k, selected: k === e.mask }, n)))), e.mask === 'rect' ? slider('Round corners', Math.round(e.radius), 0, Math.round(Math.min(e.w, e.h) / 2), v => each(x => x.radius = v), done, ' px') : ''));
    if (e.asset) { const looks = { Original: {}, Crisp: { contrast: 118, saturate: 112 }, Dusk: { brightness: 88, warmth: 45, contrast: 108 }, Frost: { warmth: -50, brightness: 106, saturate: 85 }, Ink: { grayscale: 100, contrast: 135 }, Faded: { contrast: 82, saturate: 70, brightness: 108 } }, base = make.image({}).adj;
      out.push(sec('Adjust', h('div.seg.wrap', Object.entries(looks).map(([n, a]) => h('button', { type: 'button', 'aria-pressed': String(JSON.stringify({ ...base, ...a }) === JSON.stringify({ ...base, ...e.adj })), onclick: () => { e.adj = { ...base, ...a }; commit(); } }, n))), [['brightness', 'Brightness', 20, 200], ['contrast', 'Contrast', 20, 200], ['saturate', 'Colour', 0, 250], ['warmth', 'Warmth', -100, 100], ['blur', 'Blur', 0, 40], ['grayscale', 'Grey', 0, 100]].map(([k, n, a, b]) => slider(n, e.adj[k], a, b, v => each(x => x.adj[k] = v), done)))); } }
  const act = (i, n, f, o) => ib(i, n, f, o), sh = e.shadow;
  out.push(sec('Arrange', h('div.row.tight', act('up', 'Bring forward (])', () => E.order('up')), act('down', 'Send backward ([)', () => E.order('down')), act('top', 'Bring to front', () => E.order('top')), act('bottom', 'Send to back', () => E.order('bottom')), h('i.gap'), act('copy', 'Duplicate (Ctrl+D)', E.duplicate), act('lock', 'Lock', () => { L.forEach(x => x.locked = true); commit(); emit('sel'); }), act('trash', 'Delete', E.remove)),
    h('div.row.tight', [['al', 'left'], ['ac', 'centre'], ['ar', 'right'], ['at', 'top'], ['am', 'middle'], ['ab', 'bottom']].map(([i, n]) => act(i, `Align ${n}${one ? ' of page' : ''}`, () => E.align(i)))), L.length > 1 ? h('div.row.tight', act('dh', 'Space evenly across', () => E.distribute('x')), act('dv', 'Space evenly down', () => E.distribute('y')), h('button.btn', { onclick: e.group && L.every(x => x.group === e.group) ? E.ungroup : E.group }, e.group && L.every(x => x.group === e.group) ? 'Ungroup' : 'Group')) : '',
    h('div.row.tight', act('flipx', 'Flip sideways', () => { L.forEach(x => x.flipX = !x.flipX); commit(); }), act('flipy', 'Flip upside down', () => { L.forEach(x => x.flipY = !x.flipY); commit(); }))),
    one ? sec('Position', h('div.nums', num('X', e.x, v => e.x = v), num('Y', e.y, v => e.y = v), num('W', e.w, v => { e.w = Math.max(1, v); if (e.type === 'text') fitText(e); }), num('H', e.h, v => { if (e.type !== 'text') e.h = Math.max(1, v); }), num('Turn', e.rot, v => e.rot = v))) : '',
    sec('Look', slider('Opacity', Math.round(e.opacity * 100), 0, 100, v => each(x => x.opacity = v / 100), done, '%'), h('label.check', h('input', { type: 'checkbox', checked: !!sh, onchange: q => { const u = S.doc.w / 100; L.forEach(x => q.target.checked ? x.shadow = { color: '#00000066', blur: u * 2, x: 0, y: u } : delete x.shadow); commit(); } }), 'Shadow'), sh ? [slider('Softness', Math.round(sh.blur), 0, 120, v => each(x => x.shadow && (x.shadow.blur = v)), done), slider('Drop', Math.round(sh.y), -80, 80, v => each(x => x.shadow && (x.shadow.y = v)), done)] : ''));
  return out;
}
function layers() {
  const L = els(); if (!L.length) return [h('p.hint', 'Nothing on this page yet. Add something from the bar at the bottom and it will be listed here, front item first.')]; let from = null;
  return [h('ul.layers', [...L].reverse().map(e => h('li' + (S.sel.has(e.id) ? '.on' : '') + (e.hidden ? '.off' : ''), { draggable: true, ondragstart: q => { from = e.id; q.dataTransfer.setData('text/plain', ''); }, ondragover: q => { q.preventDefault(); q.currentTarget.classList.add('over'); }, ondragleave: q => q.currentTarget.classList.remove('over'),
    ondrop: q => { q.preventDefault(); if (!from || from === e.id) return; const a = L.findIndex(x => x.id === from), b = L.findIndex(x => x.id === e.id), [m] = L.splice(a, 1); L.splice(b, 0, m); commit(); } },
    h('button.lname', { type: 'button', onclick: q => select([e.id], q.shiftKey || q.ctrlKey), ondblclick: q => { const i = h('input', { value: e.name, 'aria-label': 'Layer name', onblur: () => { e.name = i.value.trim() || e.name; commit(); drawPanel(); }, onkeydown: k => { if (k.key === 'Enter') i.blur(); } }); q.currentTarget.replaceWith(i); i.focus(); i.select(); } }, h('span.lp', mini(e, 30, 30)), h('span', e.type === 'text' ? e.text.replace(/\n/g, ' ') : e.name), e.group ? h('em', 'group') : ''),
    ib(e.hidden ? 'eyeoff' : 'eye', e.hidden ? 'Show' : 'Hide', () => { e.hidden = !e.hidden; commit(); }), ib(e.locked ? 'lock' : 'unlock', e.locked ? 'Unlock' : 'Lock', () => { e.locked = !e.locked; commit(); emit('sel'); }))))];
}

// ---------- resize and export ----------
function rescale(p, w, H, W2, H2, scale = true) {
  const k = scale ? Math.min(W2 / w, H2 / H) : 1, ox = (W2 - w * k) / 2, oy = (H2 - H * k) / 2;
  for (const e of p.els) { const full = !e.rot && ['pattern', 'image', 'shape'].includes(e.type) && e.w >= w * .98 && e.h >= H * .98; if (full) { Object.assign(e, { x: 0, y: 0, w: W2, h: H2 }); continue; } scaleEl(e, k); e.x = e.x * k + ox; e.y = e.y * k + oy; }
}
function resizeBox() {
  const D = S.doc, w = h('input', { type: 'number', value: D.w, min: 40, max: 8000, 'aria-label': 'Width' }), H = h('input', { type: 'number', value: D.h, min: 40, max: 8000, 'aria-label': 'Height' }), sc = h('input', { type: 'checkbox', checked: true });
  const make2 = () => { const n = v => Math.round(Math.min(8000, Math.max(40, +v || 1080))), c = JSON.parse(JSON.stringify(D)); c.w = n(w.value); c.h = n(H.value); c.pages.forEach(p => rescale(p, D.w, D.h, c.w, c.h, sc.checked)); return c; };
  const d = dialog('Resize design', h('div', sizeGrid((a, b) => { w.value = a; H.value = b; }), h('div.row', w, 'x', H, 'px'), h('label.check', sc, 'Scale the contents to fit the new size'), h('div.row.end', h('button.btn', { onclick: guard(async () => { const c = make2(); c.title = `${D.title} ${c.w}x${c.h}`; d.close(); await create(c); }) }, 'Make a resized copy'), h('button.btn.primary', { onclick: () => { const c = make2(); D.w = c.w; D.h = c.h; D.pages = c.pages; S.sel = new Set(); commit(); emit('sel'); E.fit(); d.close(); } }, 'Resize this design'))), 'wide');
}
function exportBox() {
  E.endText(); const D = S.doc, o = { type: 'png', scale: 1, q: 92, clear: false, pages: 'all' }, body = h('div'), max = X.maxScale(D);
  const seg = (k, list) => h('div.seg', list.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(o[k] === v), onclick: () => { o[k] = v; draw(); } }, n)));
  const draw = () => { const s = o.scale; body.replaceChildren(seg('type', [['png', 'PNG'], ['jpg', 'JPG'], ['pdf', 'PDF'], ['sariya', 'Design file']]), h('p.hint', { png: 'Sharp edges, and can have a clear background.', jpg: 'Smaller files, good for photos.', pdf: 'One file with every page, ready to print or send. Text is saved as part of the picture.', sariya: 'An editable backup you can open again in Sariya Canvas.' }[o.type]),
    ...(o.type === 'sariya' ? [] : [field('Size', seg('scale', [.5, 1, 2, 3].filter(v => v <= max || v === .5).map(v => [v, v + 'x']))), h('p.hint', `${Math.round(D.w * s)} x ${Math.round(D.h * s)} pixels per page`), D.pages.length > 1 ? field('Pages', seg('pages', [['all', `All ${D.pages.length}`], ['one', `Page ${S.page + 1}`]])) : '', o.type === 'png' ? h('label.check', h('input', { type: 'checkbox', checked: o.clear, onchange: e => o.clear = e.target.checked }), 'Clear background') : slider('Quality', o.q, 40, 100, v => o.q = v, () => {}, '%')]), h('div.row.end', go)); };
  const go = h('button.btn.primary', { onclick: guard(async () => {
    go.disabled = true; go.textContent = 'Preparing'; try { const ps = o.pages === 'one' ? [page()] : D.pages, name = D.title, q = o.q / 100; let blob, ext = o.type;
      if (o.type === 'sariya') blob = X.projectFile(D); else if (o.type === 'pdf') blob = await X.pdf(D, ps, o.scale, q); else { const one = p => o.type === 'png' ? X.png(D, p, o.scale, o.clear) : X.jpg(D, p, o.scale, q); if (ps.length === 1) blob = await one(ps[0]); else { const f = []; for (const [i, p] of ps.entries()) f.push([`page-${String(i + 1).padStart(2, '0')}.${o.type}`, await one(p)]); blob = await X.zip(f); ext = 'zip'; } }
      X.download(blob, `${name}.${ext}`); toast(`${name}.${ext} exported.`); d.close(); } finally { go.disabled = false; go.textContent = 'Export'; } }) }, 'Export');
  draw(); const d = dialog('Export', body);
}

// ---------- start ----------
const route = guard(async () => { closePop(); document.querySelectorAll('dialog').forEach(d => d.close()); const m = location.hash.match(/^#\/d\/(\w+)/); await (m ? editor(m[1]) : home()); });
addEventListener('hashchange', route); await loadFonts().catch(console.error); S.brand = await loadBrand(); route();
