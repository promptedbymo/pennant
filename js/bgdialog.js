// The "Cut out" window: automatic background removal plus wand, erase and restore touch-ups.
import { borderColours, clearMatching, smooth, compose } from './cutout.js';
import { assets } from './render.js';
import { addAsset } from './store.js';
import { h, dialog, slider, guard } from './ui.js';
export function openCutout(assetId, name, onDone) {
  const A = assets.get(assetId), k = Math.min(1, 1800 / Math.max(A.w, A.h)), w = Math.round(A.w * k), H = Math.round(A.h * k);
  const src = h('canvas'); src.width = w; src.height = H; const sx = src.getContext('2d', { willReadFrequently: true }); sx.drawImage(A.img, 0, 0, w, H);
  const img = sx.getImageData(0, 0, w, H), colours = borderColours(img.data, w, H), ops = []; let mask, tool = 'wand', brush = 40, live = null;
  const o = { auto: true, tol: 26, soft: 1, everywhere: false }, out = h('canvas.cut', { 'aria-label': 'Cutout preview' }); out.width = w; out.height = H; const ox = out.getContext('2d');
  const dab = (m, op) => { const r = op.r, r2 = r * r; const pts = op.pts; for (let n = 0; n < pts.length; n++) { const [ax, ay] = pts[Math.max(0, n - 1)], [bx, by] = pts[n], L = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (r / 3))); for (let t = n ? 1 : L; t <= L; t++) { const cx = ax + (bx - ax) * t / L, cy = ay + (by - ay) * t / L; for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d <= r2) m[y * w + x] = op.t === 'erase' ? 0 : 255; } } } };
  const apply = (m, op) => { if (op.t === 'wand') { const i = Math.round(op.p[1]) * w + Math.round(op.p[0]), j = i * 4; clearMatching(img, m, [[img.data[j], img.data[j + 1], img.data[j + 2]]], o.tol, { seeds: [i] }); } else dab(m, op); };
  const show = () => ox.putImageData(compose(img, mask, colours), 0, 0);
  const compute = () => { mask = new Uint8ClampedArray(w * H).fill(255); if (o.auto) clearMatching(img, mask, colours, o.tol, o); ops.forEach(q => apply(mask, q)); if (o.soft) smooth(mask, w, H, o.soft); show(); undoB.disabled = !ops.length; };
  let tm; const later = () => { clearTimeout(tm); tm = setTimeout(compute, 60); };
  const at = e => { const r = out.getBoundingClientRect(); return [Math.min(w - 1, Math.max(0, (e.clientX - r.left) / r.width * w)), Math.min(H - 1, Math.max(0, (e.clientY - r.top) / r.height * H))]; };
  out.onpointerdown = e => { out.setPointerCapture(e.pointerId); if (tool === 'wand') { ops.push({ t: 'wand', p: at(e) }); compute(); return; } live = { t: tool, r: Math.max(1, brush / 2 * w / out.getBoundingClientRect().width), pts: [at(e)] }; dab(mask, live); show(); };
  out.onpointermove = e => { if (!live) return; live.pts.push(at(e)); dab(mask, { ...live, pts: live.pts.slice(-2) }); show(); };
  out.onpointerup = out.onpointercancel = () => { if (live) { ops.push(live); live = null; compute(); } };
  const undoB = h('button.btn', { type: 'button', onclick: () => { ops.pop(); compute(); } }, 'Undo touch-up'), tools = h('div.seg');
  const drawTools = () => { tools.replaceChildren(...[['wand', 'Wand'], ['erase', 'Erase'], ['restore', 'Restore']].map(([t, n]) => h('button', { type: 'button', 'aria-pressed': String(t === tool), onclick: () => { tool = t; drawTools(); } }, n))); hint.textContent = { wand: 'Click any leftover area to clear that colour.', erase: 'Paint over anything you want gone.', restore: 'Paint to bring the picture back.' }[tool]; };
  const hint = h('p.hint'); const check = (t, key) => h('label.check', h('input', { type: 'checkbox', checked: o[key], onchange: e => { o[key] = e.target.checked; compute(); } }), t);
  const save = h('button.btn.primary', { type: 'button', onclick: guard(async () => { save.disabled = true; const a = await addAsset(out.toDataURL('image/png'), name + ' cutout'); onDone(a.id); d.close(); }) }, 'Use cutout');
  const d = dialog('Cut out the subject', h('div.cutwrap', h('div.cutstage', out), h('div.cutside', check('Remove background automatically', 'auto'), slider('Strength', o.tol, 4, 90, v => { o.tol = v; later(); }, () => {}), slider('Soft edge', o.soft, 0, 4, v => { o.soft = v; later(); }, () => {}), check('Also clear matching areas inside', 'everywhere'), h('h3', 'Touch up'), tools, hint, slider('Brush', brush, 6, 160, v => { brush = v; }, () => {}), undoB,
    h('p.hint', 'Works best when the background is a plain or gently shaded colour. Busy backgrounds need the brushes.'), save)), 'wide'); drawTools(); compute();
}
