// Original starter designs. All wording, names and layouts here were written for Sariya Canvas.
import { make, newPage } from './state.js';
import { fitText, SHAPES } from './render.js';
const T = (text, x, y, w, size, font, color, o = {}) => fitText(make.text({ name: text.split('\n')[0].slice(0, 24), text, x, y, w, size, font, color, ...o }));
const R = (kind, x, y, w, h, fill, o = {}) => make.shape({ name: SHAPES[kind][0], kind, x, y, w, h, fill, ...o });
const L = (x, y, w, stroke, strokeW, o = {}) => make.shape({ name: 'Line', kind: 'line', x, y: y - 10, w, h: 20, fill: 'none', stroke, strokeW, ...o });
const F = (mask, x, y, w, h, o = {}) => make.image({ name: 'Photo frame', mask, x, y, w, h, ...o });
const P = (kind, x, y, w, h, c1, c2, n, o = {}) => make.pattern({ kind, x, y, w, h, c1, c2, n, ...o });
const pg = (bg, ...els) => newPage({ bg, els });
const B = 'Bahnschrift', S = 'Segoe UI', G = 'Georgia', I = 'Impact', C = 'Constantia', A = 'Arial Black';

export const TEMPLATES = [
  { name: 'Night market', tag: 'Social', w: 1080, h: 1080, pages: () => [pg('#2B0F3A',
    P('rays', 0, 0, 1080, 1080, 'none', '#3C1850', 14), R('ellipse', 240, 150, 600, 600, '#FF7A1A'),
    T('NIGHT\nMARKET', 90, 255, 900, 218, I, '#FFF3D6', { align: 'center', lh: .98, ls: 10 }),
    R('swallowtail', 90, 800, 520, 96, '#19C6A6'), T('Fridays, 6 until late', 122, 820, 440, 42, B, '#2B0F3A', { weight: 700 }),
    T('40 stalls, one long table.\nCar park behind the old cinema.', 90, 930, 900, 36, B, '#FFF3D6', { lh: 1.3 }))] },
  { name: 'Curve explainer', tag: 'Video', w: 1280, h: 720, pages: () => [pg('#0C3B2E',
    P('stripes', 0, 0, 1280, 720, 'none', '#0F4636', 9), R('ellipse', 800, 130, 400, 400, '#F6F8F2'), R('pentagon', 935, 262, 130, 125, '#101A17'),
    make.path({ name: 'Swerve', x: 610, y: 440, w: 480, h: 190, stroke: '#FFE24A', strokeW: 20, pts: [[0, 1], [.2, .95], [.45, .8], [.7, .5], [.88, .22], [1, 0]] }),
    T('WHY DOES\nIT CURVE?', 60, 150, 760, 118, A, '#FFFFFF', { lh: 1.02, ls: -20 }),
    R('rect', 60, 452, 420, 92, '#FFE24A'), T('Spin, explained', 86, 469, 380, 48, B, '#0C3B2E', { weight: 700 }))] },
  { name: 'Speed cover', tag: 'Social', w: 1080, h: 1920, pages: () => [pg('#E5402F',
    P('ripples', 0, 0, 1080, 1920, 'none', '#D13524', 16), T('How fast is', 80, 300, 920, 110, B, '#FFFFFF', { weight: 700 }),
    T('100', 60, 400, 960, 540, I, '#FFFFFF', { lh: 1, fx: 'echo', fxColor: '#7A150C' }), T('mph, really?', 80, 960, 920, 130, B, '#FFFFFF', { weight: 700 }),
    make.shape({ name: 'Arrow', kind: 'arrow', x: 80, y: 1190, w: 640, h: 60, fill: 'none', stroke: '#FFD9A0', strokeW: 18 }),
    T('0.4 seconds from hand to plate.\nHere is what your eyes miss.', 80, 1330, 920, 54, S, '#FFFFFF', { lh: 1.35 }))] },
  { name: 'Restock story', tag: 'Social', w: 1080, h: 1920, pages: () => [pg('#DCE7F2',
    F('arch', 140, 230, 800, 1010), R('burst', 690, 1010, 320, 320, '#1C2F6B'), T('Back\nin stock', 715, 1100, 270, 62, B, '#FFFFFF', { align: 'center', weight: 700, lh: 1.05 }),
    T('The linen shirt', 140, 1370, 800, 118, 'Palatino Linotype', '#1C2F6B', { lh: 1 }), T('Four colours, sizes XS to 3XL.\nTap to see the full range.', 140, 1520, 800, 46, S, '#33446F', { lh: 1.4 }))] },
  { name: 'Harbour concert', tag: 'Print', w: 1240, h: 1754, pages: () => [pg('#F3B61F',
    R('sail', 330, 150, 620, 900, '#0B2545'), R('sail', 90, 420, 230, 630, '#D7263D', { flipX: true }), R('rect', 318, 110, 16, 1010, '#0B2545'),
    R('wave', 0, 1030, 1240, 724, '#0B2545'), R('wave', 0, 1120, 1240, 634, '#13386B'),
    T('Music on\nthe Pier', 90, 1235, 1060, 165, B, '#FFFFFF', { weight: 700, lh: .98, ls: -15 }),
    T('Sat 14 June, 7 pm\nBring a blanket. Free entry.', 94, 1590, 700, 42, B, '#F3B61F', { lh: 1.3 }))] },
  { name: 'Swim lessons', tag: 'Print', w: 1240, h: 1754, pages: () => [pg('#00A6C8',
    P('waves', 0, 880, 1240, 874, '#0086A8', '#1BBBD9', 13), R('ellipse', 700, -140, 700, 700, '#FFE45C'),
    T('Learn\nto swim\nthis spring', 90, 400, 1060, 172, A, '#FFFFFF', { lh: 1, ls: -30 }),
    R('rect', 90, 1080, 1060, 520, '#FFFFFF', { radius: 28 }), T('Ages 4 to 8', 150, 1140, 460, 60, B, '#00566B', { weight: 700 }), T('Tue and Thu\n4:00 pm', 150, 1220, 420, 46, S, '#24424B', { lh: 1.35 }),
    T('Adults', 660, 1140, 440, 60, B, '#00566B', { weight: 700 }), T('Mon and Wed\n7:30 pm', 660, 1220, 420, 46, S, '#24424B', { lh: 1.35 }),
    L(150, 1400, 940, '#BFDDE4', 4), T('Book at the front desk or call 555 0142', 150, 1455, 940, 44, B, '#00566B', { weight: 700 }))] },
  { name: 'Plain pitch', tag: 'Slides', w: 1920, h: 1080, pages: () => [
    pg('#17324D', R('rect', 0, 0, 640, 1080, '#F05D3B'), R('quarter', 0, 440, 640, 640, '#17324D'), T('Repair beats\nreplace', 760, 330, 1080, 158, B, '#FFFFFF', { weight: 700, lh: 1.02 }), T('A plan for the neighbourhood fix-it shop', 766, 700, 1000, 46, S, '#C9D9E8')),
    pg('#F2F5F7', T('What people throw away', 120, 110, 1600, 92, B, '#17324D', { weight: 700 }), T('Share of items we could have fixed, by type', 122, 226, 1500, 40, S, '#4C6275'),
      ...[['Bikes', 82], ['Lamps', 74], ['Radios', 61], ['Toasters', 38]].flatMap(([n, v], i) => [T(n, 120, 390 + i * 145, 300, 52, B, '#17324D'), R('rect', 440, 382 + i * 145, v * 13, 80, i ? '#8FA9BF' : '#F05D3B', { name: n + ' bar' }), T(v + '%', 465 + v * 13, 390 + i * 145, 200, 52, B, '#17324D', { weight: 700 })]), T('Replace with your own numbers', 120, 985, 900, 28, S, '#4C6275')),
    pg('#F05D3B', T('Come and fix\nsomething.', 120, 250, 1100, 180, B, '#17324D', { weight: 700, lh: 1 }), F('ellipse', 1230, 200, 560, 560), T('Open house, first Sunday of the month', 126, 760, 1000, 48, B, '#17324D'))] },
  { name: 'Workshop card', tag: 'Print', w: 1050, h: 600, pages: () => [
    pg('#233329', P('scales', 0, 0, 1050, 600, 'none', '#2E4337', 12), R('hexagon', 430, 130, 190, 165, '#E9B44C'), T('T', 430, 150, 190, 120, G, '#233329', { align: 'center', weight: 700, lh: 1 }), T('Tamarack Joinery', 125, 355, 800, 66, G, '#F3EFE2', { align: 'center' })),
    pg('#F3EFE2', R('rect', 0, 0, 36, 600, '#E9B44C'), T('Rowan Ellery', 110, 110, 800, 72, G, '#233329'), T('Furniture maker', 112, 205, 800, 34, S, '#54645A'), L(112, 330, 160, '#233329', 4), T('555 0177\nrowan@example.com\n12 Mill Lane', 112, 375, 800, 34, S, '#233329', { lh: 1.4 }))] },
  { name: 'Eid evening', tag: 'Print', w: 1500, h: 2100, pages: () => [pg('#0E4D4A',
    P('scales', 0, 0, 1500, 2100, 'none', '#135B57', 14), R('arch', 170, 210, 1160, 1680, '#F7E9C8'), R('arch', 210, 255, 1080, 1600, 'none', { stroke: '#C08A2B', strokeW: 5 }),
    R('ellipse', 640, 430, 220, 220, '#C08A2B'), R('ellipse', 700, 405, 200, 200, '#F7E9C8'), R('spark', 800, 470, 74, 74, '#C08A2B'),
    T('عيد مبارك', 260, 730, 980, 190, S, '#0E4D4A', { align: 'center', weight: 700, lh: 1.25 }),
    T('Join us for an Eid evening', 300, 1040, 900, 74, 'Palatino Linotype', '#0E4D4A', { align: 'center', lh: 1.2 }), L(650, 1270, 200, '#C08A2B', 5),
    T('Saturday, 6 pm\nThe Rahman family home\nDinner, tea and sweets', 300, 1330, 900, 54, 'Palatino Linotype', '#0E4D4A', { align: 'center', lh: 1.45 }), T('RSVP by Thursday', 300, 1660, 900, 44, 'Palatino Linotype', '#855A12', { align: 'center', italic: true }))] },
  { name: 'Corner cafe menu', tag: 'Print', w: 1240, h: 1754, pages: () => [pg('#FFFFFF',
    P('checks', 0, 0, 1240, 220, '#FFFFFF', '#C8102E', 17), T('Pip & Olive', 90, 290, 1060, 170, G, '#C8102E', { weight: 700, italic: true, lh: 1 }), T('Breakfast until three', 96, 475, 800, 44, S, '#2A2A2A'),
    ...[['Soft eggs on rye', '8', 'Brown butter, dill, sea salt'], ['Tomato toast', '7', 'Garlic, good oil, torn basil'], ['Bean stew', '9', 'White beans, greens, lemon'], ['Yoghurt bowl', '6', 'Honey, walnuts, stone fruit'], ['Olive oil cake', '5', 'One slice is never enough']].flatMap(([n, p, d], i) => [
      T(n, 96, 610 + i * 200, 850, 60, G, '#1E1E1E', { weight: 700 }), T(p, 1000, 610 + i * 200, 144, 60, G, '#C8102E', { align: 'right', weight: 700 }), T(d, 96, 690 + i * 200, 850, 36, S, '#565656')]),
    T('Tell us about allergies before you order.', 96, 1650, 1040, 32, S, '#565656'))] },
  { name: 'Course certificate', tag: 'Print', w: 1754, h: 1240, pages: () => [pg('#FBFBFD',
    R('corner', 0, 740, 500, 500, '#3A2E8C'), R('corner', 1254, 0, 500, 500, '#F26CA7', { rot: 180 }), T('Certificate of completion', 260, 235, 1234, 56, C, '#3A2E8C', { align: 'center' }),
    T('Your Name Here', 210, 380, 1334, 160, C, '#1D1840', { align: 'center', lh: 1.1 }), L(577, 600, 600, '#F26CA7', 6), T('finished all twelve weeks of\nIntroduction to Bookbinding', 300, 660, 1154, 50, C, '#3B375C', { align: 'center', lh: 1.4 }),
    L(677, 1000, 400, '#1D1840', 3), T('Course tutor', 677, 1020, 400, 34, S, '#3B375C', { align: 'center' }))] },
  { name: 'Big quote', tag: 'Social', w: 1080, h: 1350, pages: () => [pg({ from: '#FFD3E0', to: '#B9C8FF', angle: 60 },
    R('bubble', 80, 110, 920, 960, '#14143C'), T('Make the small version first. It will tell you what the big one needs.', 160, 205, 770, 92, C, '#FFFFFF', { lh: 1.18 }),
    F('ellipse', 80, 1130, 140, 140), T('Studio notes, no. 4', 255, 1172, 700, 46, B, '#14143C', { weight: 700 }))] },
];
