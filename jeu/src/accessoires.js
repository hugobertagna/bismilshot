// Accessoires d'armes : effets sur les statistiques et pièces 3D originales montées sur chaque arme.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARMES, projeter } from './armes.js';

const LONGUES = ['nocturne', 'guepe', 'tonnerre', 'silence', 'ak47_or'], POINGS = ['eclipse', 'luciole'], TOUTES = [...LONGUES, ...POINGS], sauf = (...n) => TOUTES.filter(k => !n.includes(k));
const arrondi = (n, k) => Math.round(n * k);
// f modifie une copie des statistiques de l'arme
export const ACC = {
  optique: { nom: 'Viseur', ch: {
    origine: { nom: "D'origine", texte: "La visée montée d'usine.", pour: TOUTES },
    point: { nom: 'Point lumineux', texte: 'Tube court, vue dégagée. Tu vises un peu plus vite.', pour: TOUTES, f: a => { a.zoom = a.poing ? 1.3 : 1.42; a.visee *= .94; a.lunette = false; } },
    carre: { nom: 'Fenêtre', texte: 'Grand cadre carré et zoom léger, à l’aise à moyenne distance.', pour: sauf(...POINGS), f: a => { a.zoom = 1.6; a.visee *= 1.03; a.lunette = false; } },
    loupe: { nom: 'Loupe ×2,6', texte: 'Pour tirer loin. Tu vises 18 % moins vite.', pour: sauf('tonnerre', ...POINGS), f: a => { const s = a.lunette; a.zoom = 2.6; a.visee *= s ? .8 : 1.18; a.lunette = true; a.court = true; } },
    longue: { nom: 'Lunette ×7', texte: 'Le plus fort grossissement. Tu vises 20 % moins vite.', pour: ['silence'], f: a => { a.zoom = 7; a.visee *= 1.2; } } } },
  canon: { nom: 'Canon', ch: {
    origine: { nom: "D'origine", texte: 'Aucune pièce en plus.', pour: TOUTES },
    silencieux: { nom: 'Silencieux', texte: 'Tir discret, invisible sur la mini-carte. Portée réduite de 15 %.', pour: TOUTES, f: a => { a.son = { ...a.son, feutre: true }; a.chute = [a.chute[0] * .85, a.chute[1] * .85, a.chute[2]]; } },
    compensateur: { nom: 'Compensateur', texte: '22 % de recul en moins. Tu vises 8 % moins vite.', pour: TOUTES, f: a => { a.recul = a.recul.map(x => x * .78); a.visee *= 1.08; } },
    long: { nom: 'Canon long', texte: 'Portée augmentée de 25 %. Tu bouges 3 % moins vite.', pour: sauf(...POINGS), f: a => { a.chute = [a.chute[0] * 1.25, a.chute[1] * 1.25, a.chute[2]]; a.mob *= .97; } },
    serre: { nom: 'Étrangleur', texte: 'Les plombs restent 28 % plus groupés.', pour: ['tonnerre'], f: a => { a.disp = { ...a.disp, hanche: a.disp.hanche * .8, vise: a.disp.vise * .72 }; } } } },
  chargeur: { nom: 'Chargeur', ch: {
    origine: { nom: "D'origine", texte: 'Capacité normale.', pour: TOUTES },
    etendu: { nom: 'Grande capacité', texte: '50 % de balles en plus. Tu recharges 12 % moins vite.', pour: TOUTES, f: a => { a.chargeur = arrondi(a.chargeur, 1.5); a.rech *= .88; } },
    rapide: { nom: 'Changement rapide', texte: 'Tu recharges 25 % plus vite, avec un chargeur de moins en réserve.', pour: TOUTES, f: a => { a.reserve -= a.chargeur; a.rech *= 1.25; } } } },
  poignee: { nom: 'Sous le canon', ch: {
    origine: { nom: 'Rien', texte: 'Aucune pièce en plus.', pour: TOUTES },
    verticale: { nom: 'Poignée verticale', texte: 'Le canon monte 20 % moins.', pour: sauf(...POINGS), f: a => { a.recul = [a.recul[0] * .8, a.recul[1]]; } },
    inclinee: { nom: 'Poignée inclinée', texte: 'Tu vises 18 % plus vite.', pour: sauf(...POINGS), f: a => { a.visee *= .82; } },
    laser: { nom: 'Laser', texte: 'Tir au jugé 32 % plus précis. Son point se voit sur le décor.', pour: TOUTES, f: a => { a.disp = { ...a.disp, hanche: a.disp.hanche * .68 }; a.laser = true; } } } },
};
export const EMPLACEMENTS = Object.keys(ACC);
export const RETICULES = { point: 'Point', croix: 'Croix', cercle: 'Cercle', chevron: 'Chevron' }, TEINTES = ['#ff3b22', '#19e0d2', '#6dff5a', '#ffd25a', '#ff5ad8', '#ffffff'];
export const possibles = (id, p) => Object.keys(ACC[p].ch).filter(k => ACC[p].ch[k].pour.includes(id));
export function valider(id, l) { const o = {}; for (const p of EMPLACEMENTS) o[p] = possibles(id, p).includes(l?.[p]) ? l[p] : 'origine'; o.ret = RETICULES[l?.ret] ? l.ret : 'point'; o.teinte = /^#[0-9a-f]{6}$/i.test(l?.teinte) ? l.teinte : TEINTES[0]; return o; }
export function auHasard(id) { const o = {}; for (const p of EMPLACEMENTS) { const L = possibles(id, p); if (Math.random() < .4) o[p] = L[Math.floor(Math.random() * L.length)]; } return valider(id, o); }
export const resume = (id, l) => EMPLACEMENTS.filter(p => l?.[p] && l[p] !== 'origine').map(p => ACC[p].ch[l[p]].nom).join(', ');
const cle = l => EMPLACEMENTS.map(p => l?.[p] || 'origine').join('.');

// ---------------------------------------------------------------- repères relevés sur chaque arme
// ox : place du viseur. gx : place sous le canon. coupe : au-dessus de cette hauteur, la visée d'origine se démonte.
export const lieuPoignee = id => ({ x: PLACE[id].gx, y: RELEVE[id].bas });
// où se montent les pièces, dans le repère de l'arme. ch : boîte du chargeur
export function ancres(id, l, ch) { const P = PLACE[id], r = RELEVE[id], L = LONG[l?.canon] || 0, nu = !l?.optique || l.optique === 'origine', bas = !l?.poignee || l.poignee === 'origine' ? .004 : l.poignee === 'verticale' ? .040 : .022; return { optique: new THREE.Vector3(nu && P.point ? P.point[0] : P.ox, nu ? monter(id, null).mire[0][1] : r.axe, 0), canon: new THREE.Vector3(ARMES[id].canon + L * .55 - .012, r.bouche, 0), chargeur: ch && !ch.isEmpty() ? new THREE.Vector3((ch.min.x + ch.max.x) / 2, ch.min.y + (ch.max.y - ch.min.y) * .28, 0) : new THREE.Vector3(P.gx - .06, r.bas + .012, 0), poignee: new THREE.Vector3(P.gx, r.bas - bas, 0) }; }
const PLACE = { nocturne: { ox: .030, gx: .235 }, guepe: { ox: .015, gx: .188, coupe: .0486 }, tonnerre: { ox: .050, gx: .185 }, silence: { ox: .055, gx: .335 }, ak47_or: { ox: -.010, gx: .235 }, eclipse: { ox: -.050, gx: .055, poing: 1 }, luciole: { ox: -.080, gx: .012, poing: 1 }, bourrasque: { ox: .015, gx: .188 }, houle: { ox: .015, gx: .188 }, aiguille: { ox: .015, gx: .188 }, frelon: { ox: .015, gx: .188 }, ressac: { ox: .015, gx: .188 }, enclume: { ox: -.050, gx: .055, poing: 1 }, fulgur: { ox: -.050, gx: .055, poing: 1 } };
const RELEVE = {}, TV = { poing: .84, long: .76 }; // taille des viseurs
export function relever(id, scene) {
  scene.updateMatrixWorld(true); const inv = scene.matrixWorld.clone().invert(), v = new THREE.Vector3(), P = PLACE[id], c = ARMES[id].canon, r = { haut: -1, bas: 1, m0: 1, m1: -1, z: 0 };
  scene.traverse(o => { if (!o.isMesh || /^ext_v/.test(o.material.name)) return; let n = o, corps = false, glis = false; while (n) { if (/^corps_arme/.test(n.name)) corps = true; if (/^culasse/.test(n.name)) glis = true; n = n.parent; } if (!corps && !(P.poing && glis)) return; const p = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (Math.abs(v.x - P.ox) < .022 && Math.abs(v.z) < .011 && !(P.coupe && v.y > P.coupe) && !(P.poing && v.y > .0385)) r.haut = Math.max(r.haut, v.y); if (corps && Math.abs(v.x - P.gx) < .016) { if (Math.abs(v.z) < .016) r.bas = Math.min(r.bas, v.y); if (Math.abs(v.y) < .02) r.z = Math.max(r.z, Math.abs(v.z)); } if (corps && v.x > c - .006) { r.m0 = Math.min(r.m0, v.y); r.m1 = Math.max(r.m1, v.y); } } });
  r.bouche = r.m1 > r.m0 ? (r.m0 + r.m1) / 2 : 0; r.rayon = Math.max(.008, (r.m1 - r.m0) / 2); r.axe = r.haut + (P.poing ? .0175 * TV.poing : .0300 * TV.long); return RELEVE[id] = r;
}
// statistiques de l'arme équipée
const faites = new Map();
export function monter(id, l) {
  const k = id + '|' + cle(l); if (faites.has(k)) return faites.get(k); const a = { ...ARMES[id], recul: [...ARMES[id].recul] }, r = RELEVE[id]; for (const p of EMPLACEMENTS) ACC[p].ch[l?.[p]]?.f?.(a);
  const op = l?.optique; if (op && op !== 'origine' && r) { const P = PLACE[id], y = r.axe; a.mire = [[P.poing ? -.40 : Math.min(-.17, P.ox - .16), y, 0], [P.ox + .3, y, 0]]; }
  const L = LONG[l?.canon]; if (L) a.canon += L; if (r) a.bouche = r.bouche; faites.set(k, a); return a;
}
const LONG = { silencieux: .135, compensateur: .046, long: .095, serre: .038 };

// ---------------------------------------------------------------- formes (x vers l'avant, y vers le haut)
const plat = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const tour = (L, x, y, z = 0) => plat(new THREE.LatheGeometry(L.map(([r, d]) => new THREE.Vector2(r, d)), 32).rotateZ(-Math.PI / 2).translate(x, y, z));
const cyl = (x0, x1, y, r, r2 = r, z = 0) => [tour([[r, 0], [r2, x1 - x0]], x0, y, z), tour([[1e-5, 0], [r, 0]], x0, y, z), tour([[r2, 0], [1e-5, 0]], x1, y, z)];
const tube = (x0, x1, y, ro, ri, z = 0) => { const L = x1 - x0, b = Math.min(.0012, (ro - ri) / 3); return [tour([[ro, b], [ro, L - b]], x0, y, z), tour([[ro, L - b], [ro - b, L]], x0, y, z), tour([[ro - b, L], [ri, L]], x0, y, z), tour([[ri, L], [ri, 0]], x0, y, z), tour([[ri, 0], [ro - b, 0]], x0, y, z), tour([[ro - b, 0], [ro, b]], x0, y, z)]; };
// profil (x, y) épaissi en z, bords cassés
const profil = (pts, w, b = .0012, z = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return [plat(new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 }).translate(0, 0, z - w / 2 + b))]; };
const bloc = (x0, x1, y0, y1, w, z = 0, b = .001) => profil([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], w, b, z);
const arrondiR = (s, w, h, r) => { const a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
const cadre = (x0, x1, y, w, h, e, r = .005) => { const s = arrondiR(new THREE.Shape(), w, h, r); s.holes.push(arrondiR(new THREE.Path(), w - 2 * e, h - 2 * e, Math.max(.001, r - e / 2))); return [plat(new THREE.ExtrudeGeometry(s, { depth: x1 - x0 - .0012, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0006, bevelOffset: -.0006, bevelSegments: 1, curveSegments: 8 }).rotateY(Math.PI / 2).translate(x0 + .0006, y, 0))]; };

let verre, texR = {}; const matVerre = () => verre ??= new THREE.MeshBasicMaterial({ color: 0x1b5f5c, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, name: 'verre_optique' });
// dessin du réticule, aussi utilisé dans la lunette et le menu
export function dessinReticule(n, c = '#fff', t = 128) {
  const e = document.createElement('canvas'); e.width = e.height = t; const g = e.getContext('2d'); g.scale(t / 128, t / 128); g.translate(64, 64); g.strokeStyle = g.fillStyle = c; g.lineWidth = 3.4; g.shadowColor = c; g.shadowBlur = 5;
  const pt = r => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }; if (n === 'point') pt(8);
  if (n === 'croix') { pt(3); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(12, 0); g.lineTo(34, 0); g.stroke(); } }
  if (n === 'cercle') { pt(4); g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(40, 0); g.lineTo(50, 0); g.stroke(); } }
  if (n === 'chevron') { g.lineWidth = 5.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-15, 20); g.lineTo(0, 0); g.lineTo(15, 20); g.stroke(); }
  return e;
}
const texture = n => texR[n] ??= new THREE.CanvasTexture(dessinReticule(n));

// pièces pour une arme : { corps: {metal, poly}, glissiere: …, lentilles, reticule }
function pieces(id, l) {
  const P = PLACE[id], r = RELEVE[id], c = ARMES[id].canon, M = [], O = [], A = [], G = { M: [], O: [], A: [] }, lent = [], ret = []; const op = l.optique, h = r.haut, y = h + (P.poing ? .0175 : .0300), x = P.ox;
  // M4 nue : œilleton arrière et guidon, sans viseur
  if (op === 'origine' && id === 'nocturne') { const Y = ARMES.nocturne.mire[0][1], R = .036, f = .205, a = -.075; M.push(...bloc(a - .011, a + .011, R - .004, R + .005, .024), ...tube(a - .0016, a + .0016, Y, .0074, .0056), ...bloc(a - .0025, a + .0025, R + .003, Y - .0064, .0062), ...bloc(f - .012, f + .012, R - .006, R + .004, .024), ...profil([[f - .010, R + .002], [f + .010, R + .002], [f + .003, Y - .010], [f - .003, Y - .010]], .010)); for (const s of [-1, 1]) M.push(...profil([[f - .006, Y - .013], [f + .006, Y - .013], [f + .004, Y + .007], [f - .002, Y + .007]], .0022, .0005, s * .0088)); A.push(...cyl(-.0009, .0009, 0, .0009).map(g => g.scale(1, 1, 1)).slice(0, 0), ...bloc(f - .001, f + .001, Y - .012, Y, .0017, 0, .0002)); }
  if (op !== 'origine') {
    if (P.poing) { G.O.push(...bloc(x - .020, x + .020, h - .002, h + .005, .022)); G.M.push(...cadre(x + .008, x + .015, y, .027, .024, .0024, .006), ...profil([[x - .016, h + .004], [x + .010, h + .004], [x + .010, h + .013], [x - .006, h + .007]], .003, .0006, .0118), ...profil([[x - .016, h + .004], [x + .010, h + .004], [x + .010, h + .013], [x - .006, h + .007]], .003, .0006, -.0118)); lent.push([x + .0115, y, .0225, .0195]); ret.push([x + .011, y, .030]); }
    else {
      M.push(...bloc(x - .030, x + .030, h - .006, h + .006, .026)); A.push(...bloc(x - .012, x - .006, h - .004, h + .003, .033), ...bloc(x + .008, x + .014, h - .004, h + .003, .033));
      if (op === 'point') { M.push(...tube(x - .032, x + .034, y, .0208, .0178), ...bloc(x - .020, x + .020, h + .004, y - .017, .015)); O.push(...tube(x - .036, x - .026, y, .0222, .0176), ...tube(x + .028, x + .040, y, .0222, .0176), ...cyl(-.0065, .0065, 0, .0078).map(g => g.rotateZ(Math.PI / 2).translate(x, y + .0245, 0)), ...cyl(-.006, .006, 0, .0078).map(g => g.rotateY(Math.PI / 2).translate(x, y, -.0245))); lent.push([x + .032, y, .0176], [x - .029, y, .0176]); ret.push([x + .004, y, .030]); }
      if (op === 'carre') { M.push(...bloc(x - .038, x + .038, h + .004, y - .0170, .034), ...cadre(x + .002, x + .034, y + .001, .042, .037, .0030, .006)); O.push(...bloc(x - .040, x - .004, h + .005, y - .0175, .0375), ...cadre(x + .010, x + .026, y + .001, .0445, .0395, .0022, .007)); A.push(...cyl(-.004, .004, 0, .0042).map(g => g.rotateY(Math.PI / 2).translate(x - .020, y - .021, -.0195)), ...cyl(-.004, .004, 0, .0042).map(g => g.rotateY(Math.PI / 2).translate(x - .031, y - .021, -.0195))); lent.push([x + .030, y + .001, .037, .032]); ret.push([x + .020, y, .034]); }
      if (op === 'loupe' || op === 'longue') { const k = op === 'loupe' ? 1 : 1.75, a = .052 * k, b = .060 * k, R = op === 'loupe' ? .0225 : .0285;
        for (const q of [-.022, .018].map(q => q * (k > 1 ? 1.8 : 1))) { M.push(...bloc(x + q - .009, x + q + .009, h - .004, y - .010, .018), ...tube(x + q - .0095, x + q + .0095, y, .0195, .0150)); A.push(...bloc(x + q - .003, x + q + .003, y - .021, y - .015, .028)); }
        M.push(...cyl(x - a, x + a * .8, y, .0160), ...cyl(x + a * .75, x + a * .75 + .018 * k, y, .0160, R), ...tube(x + a * .75 + .017 * k, x + a * .75 + .017 * k + b * .62, y, R + .0005, R - .0026), ...cyl(x - a - .012, x - a + .002, y, .0200, .0160)); O.push(...tube(x - a - .040, x - a - .010, y, .0212, .0170), ...cyl(-.009, .009, 0, .0105).map(g => g.rotateZ(Math.PI / 2).translate(x, y + .024, 0)), ...cyl(-.009, .009, 0, .0105).map(g => g.rotateY(Math.PI / 2).translate(x, y, -.023))); lent.push([x + a * .75 + .020 * k, y, R - .003, 0, 1], [x - a - .013, y, .0169, 0, 1]); if (op === 'loupe') A.push(...tube(x - a - .026, x - a - .022, y, .0219, .0200)); }
    }
  }
  if (op !== 'origine') { const k = P.poing ? TV.poing : TV.long, T = g => g.translate(-x, -h, 0).scale(k, k, k).translate(x, h, 0); for (const l of [M, O, A, G.M, G.O, G.A]) l.forEach(T); for (const l of lent) { l[0] = x + (l[0] - x) * k; l[1] = h + (l[1] - h) * k; l[2] *= k; if (l[3]) l[3] *= k; } for (const l of ret) { l[0] = x + (l[0] - x) * k; l[1] = h + (l[1] - h) * k; l[2] *= k; } }
  const b = r.bouche, q = Math.max(.0125, r.rayon), m = P.poing ? .0128 : Math.max(.0165, q * 1.02), L = LONG[l.canon];
  if (l.canon === 'silencieux') { M.push(...cyl(c - .006, c + L - .003, b, m), ...tube(c + L - .004, c + L, b, m - .0008, .0046)); for (const d of [.010, .020, .030, L - .030, L - .018]) O.push(...tube(c + d, c + d + .0045, b, m + .0010, m - .001)); A.push(...tube(c + .046, c + .0475, b, m + .0003, m - .001)); }
  if (l.canon === 'compensateur') { const w = Math.min(m, .0155); M.push(...tube(c - .004, c + .010, b, w, .0050), ...tube(c + .016, c + .024, b, w, .0050), ...tube(c + .030, c + .038, b, w, .0050)); A.push(...tube(c + .038, c + L, b, w - .001, .0050)); for (const s of [-1, 1]) M.push(...bloc(c, c + .040, b - .0045, b + .0045, .0035, s * (w - .0022))); M.push(...bloc(c, c + .040, b - w + .0004, b - w + .0045, .012)); O.push(...tube(c + .002, c + .036, b, .0072, .0050)); }
  if (l.canon === 'long') { M.push(...cyl(c - .010, c + L - .024, b, Math.min(.0098, q * .8)), ...tube(c + L - .026, c + L, b, .0128, .0050)); for (const d of [.012, .026, .040]) A.push(...tube(c + d, c + d + .003, b, Math.min(.0112, q * .8 + .0014), .005)); }
  if (l.canon === 'serre') { M.push(...cyl(c - .006, c + .022, b, q * .96, q * .82), ...tube(c + .021, c + L, b, q * .82, .0080)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; O.push(...bloc(c + .001, c + .018, -.0012, .0012, .0030, 0, .0004).map(g => g.translate(0, q * .92, 0).rotateX(a).translate(0, b, 0))); } }
  const g = P.gx, y0 = r.bas;
  if (l.poignee === 'verticale') { M.push(...bloc(g - .018, g + .018, y0 - .006, y0 + .003, .022)); O.push(...profil([[g - .013, y0 - .004], [g + .013, y0 - .004], [g + .0125, y0 - .022], [g + .0145, y0 - .060], [g + .010, y0 - .074], [g - .010, y0 - .074], [g - .0145, y0 - .060], [g - .0125, y0 - .022]], .025, .005)); for (let i = 0; i < 5; i++) M.push(...bloc(g - .0150, g + .0150, y0 - .030 - i * .008, y0 - .0275 - i * .008, .0265, 0, .0006)); }
  if (l.poignee === 'inclinee') { M.push(...bloc(g - .030, g + .026, y0 - .005, y0 + .003, .022)); O.push(...profil([[g + .030, y0 - .003], [g + .020, y0 - .013], [g - .022, y0 - .040], [g - .034, y0 - .040], [g - .036, y0 - .030], [g - .028, y0 - .003]], .023, .004)); for (let i = 0; i < 4; i++) M.push(...bloc(g - .020 + i * .010, g - .017 + i * .010, y0 - .034 + i * .0062, y0 - .022 + i * .0062, .0245, 0, .0006)); }
  let laser = null;
  if (l.poignee === 'laser') { if (P.poing) { O.push(...bloc(g - .018, g + .024, y0 - .020, y0 + .002, .021, 0, .003)); A.push(...cyl(g + .023, g + .0265, y0 - .010, .0058)); laser = [g + .027, y0 - .010, 0]; } else { const z = r.z + .009; O.push(...bloc(g - .030, g + .028, -.012, .010, .018, z, .003)); M.push(...bloc(g - .012, g + .010, -.014, .012, .012, z - .006)); A.push(...cyl(g + .026, g + .0305, -.001, .0062, .0062, z)); laser = [g + .031, -.001, z]; } }
  return { fixe: { M, O, A }, mobile: G, lent, ret, laser };
}
// géométries partagées entre tous ceux qui portent le même montage
const geos = new Map(), souder = L => { if (!L.length) return null; const g = mergeGeometries(L), m = new THREE.Mesh(g); projeter(m); return g; };
function geometries(id, l) { const k = id + '|' + cle(l); if (!geos.has(k)) { const p = pieces(id, l), f = o => ({ metal_noir: souder(o.M), polymere: souder(o.O), arete_usee: souder(o.A) }); geos.set(k, { ...p, fixe: f(p.fixe), mobile: f(p.mobile) }); } return geos.get(k); }
// enlève la visée d'origine au-dessus du rail
const coupes = new WeakMap();
export function sansVisee(g, y) { let c = coupes.get(g); if (c) return c; const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, out = []; for (let i = 0; i < n; i += 3) { const [a, b, d] = [0, 1, 2].map(k => (I ? I.getX(i + k) : i + k)); const Y = [p.getY(a), p.getY(b), p.getY(d)]; if (Math.min(...Y) > y || Math.max(...Y) > y + .010) continue; out.push(a, b, d); } c = g.clone(); c.setIndex(out); coupes.set(g, c); return c; }
const longs = new WeakMap();
const allonger = g => { let c = longs.get(g); if (!c) { c = g.clone(); const p = c.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 1.36); p.needsUpdate = true; c.computeBoundingSphere(); longs.set(g, c); } return c; };

// monte les accessoires sur un exemplaire d'arme. e : {id, a, ch, cp, cu, pieces}. Renvoie les pièces à habiller.
export function equiperPieces(e, l, vue, source) {
  const id = e.id; e.acc?.forEach(o => { o.removeFromParent(); o.userData.propre?.dispose(); }); e.acc = []; e.reticule = null; e.faisceau = null; const G = geometries(id, l), P = PLACE[id], neufs = [];
  for (const o of e.pieces) { if (/^ext_v/.test(o.userData.m0.name)) o.visible = l.optique === 'origine' && id !== 'nocturne'; const g0 = o.userData.g0 ??= o.geometry; let n = o, corps = false, mag = false; while (n && n !== e.a) { if (/^corps_arme/.test(n.name)) corps = true; if (/^chargeur/.test(n.name)) mag = true; n = n.parent; } o.geometry = corps && P.coupe && l.optique !== 'origine' ? sansVisee(g0, P.coupe) : mag && l.chargeur === 'etendu' && id !== 'tonnerre' ? allonger(g0) : g0; }
  const poser = (geo, nom, parent) => { if (!geo) return; const o = new THREE.Mesh(geo); o.userData.m0 = source(nom); parent.add(o); e.acc.push(o); neufs.push(o); }; for (const n in G.fixe) poser(G.fixe[n], n, e.a); for (const n in G.mobile) poser(G.mobile[n], n, e.cu || e.a);
  if (l.chargeur === 'rapide' && e.ch && id !== 'tonnerre') for (const c of [e.ch, e.cp]) { if (!c) continue; let b = 0, x = 0, w = .01; c.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count > 60) { o.geometry.computeBoundingBox(); const B = o.geometry.boundingBox; if (B.min.y < b) { b = B.min.y; } } }); c.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; let s = 0, n = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < b + .012) { s += p.getX(i); n++; } if (n) x = s / n; }); const g = mergeGeometries([...bloc(x - w, x + w, b - .006, b + .002, .014), ...tube(-.0035, .0035, 0, .0125, .0088).map(q => q.rotateY(Math.PI / 2).translate(x, b - .013, 0))]), m = new THREE.Mesh(g); projeter(m); m.userData.m0 = source('polymere'); m.userData.propre = g; c.add(m); e.acc.push(m); neufs.push(m); }
  if (vue) {
    const par = P.poing ? e.cu || e.a : e.a; for (const [x, y, a, b, opaque] of G.lent) { const o = new THREE.Mesh(b ? new THREE.PlaneGeometry(a, b) : new THREE.CircleGeometry(a, 28), opaque ? new THREE.MeshBasicMaterial({ color: 0x0b2b2c }) : matVerre()); o.rotation.y = -Math.PI / 2; if (opaque && x > P.ox) o.rotation.y = Math.PI / 2; o.position.set(x, y, 0); o.renderOrder = 3; o.userData.propre = o.geometry; par.add(o); e.acc.push(o); }
    for (const [x, y, t] of l.optique === 'loupe' || l.optique === 'longue' ? [] : G.ret) { const o = e.reticule = new THREE.Mesh(new THREE.PlaneGeometry(t, t), new THREE.MeshBasicMaterial({ map: texture(l.ret), color: new THREE.Color(l.teinte).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); o.rotation.y = -Math.PI / 2; o.position.set(x, y, 0); o.renderOrder = 4; o.userData.propre = o.geometry; e.a.add(o); e.acc.push(o); }
  }
  e.pointLaser = G.laser; if (G.laser && vue) { const o = e.faisceau = new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0009, 3.2, 6, 1, true).rotateZ(-Math.PI / 2).translate(1.6, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 2.2, 2), transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false })); o.position.set(...G.laser); o.userData.propre = o.geometry; e.a.add(o); e.acc.push(o); }
  return neufs;
}
