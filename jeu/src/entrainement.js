// Stand de tir : cibles qui encaissent comme de vrais adversaires, plaques d'acier, cible sur rail et parcours chronométré.
import * as THREE from 'three';
import { eclairer, ambiance } from './rendu.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.min(b, Math.max(a, x)), PV = 100;
const LARGE = .9, HAUT = 1.86, PX = 256, PY = 512;
// silhouette : contours en mètres, u depuis l'axe, v depuis le sol
const TRONC = [[.075, 1.50], [.235, 1.42], [.265, 1.20], [.215, .98], [.205, .82], [0, .80]], JAMBE = [[.015, .82], [.205, .84], [.175, .45], [.150, .06], [.045, .06], [.030, .45]];
const dans = (P, u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const TR = [...TRONC, ...TRONC.map(([u, v]) => [-u, v]).reverse()];
export function lieu(u, v) { const a = Math.abs(u); if ((a / .105) ** 2 + ((v - 1.655) / .145) ** 2 < 1) return 'tete'; if (dans(TR, u, v)) return 'corps'; if (dans(JAMBE, a, v)) return 'jambes'; return null; }
const NOMS = { tete: 'tête', corps: 'corps', jambes: 'jambes' };
let fond;
// carton imprimé : papier jauni, silhouette charbon, zones cerclées
function papier() {
  if (fond) return fond; const c = fond = document.createElement('canvas'); c.width = PX; c.height = PY; const g = c.getContext('2d'), X = u => (u / LARGE + .5) * PX, Y = v => (1 - v / HAUT) * PY; g.fillStyle = '#c9b48b'; g.fillRect(0, 0, PX, PY);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '90,70,40' : '240,225,190'},${Math.random() * .10})`; g.fillRect(Math.random() * PX, Math.random() * PY, 2 + Math.random() * 34, 1); }
  const trace = P => { g.beginPath(); P.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](X(u), Y(v))); g.closePath(); }; g.fillStyle = '#2b2c2a'; g.strokeStyle = '#2b2c2a'; g.lineWidth = 9; g.lineJoin = 'round'; for (const P of [TR, JAMBE, JAMBE.map(([u, v]) => [-u, v])]) { trace(P); g.fill(); g.stroke(); } g.beginPath(); g.ellipse(X(0), Y(1.655), .100 / LARGE * PX, .140 / HAUT * PY, 0, 0, 7); g.fill(); g.fillRect(X(-.05), Y(1.56), X(.05) - X(-.05), 34);
  g.strokeStyle = 'rgba(232,220,190,.75)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(X(0), Y(1.655), .060 / LARGE * PX, .085 / HAUT * PY, 0, 0, 7); g.stroke(); for (const r of [.055, .115, .175]) { g.beginPath(); g.ellipse(X(0), Y(1.24), r / LARGE * PX, r / HAUT * PY, 0, 0, 7); g.stroke(); } g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(-.2), Y(.83)); g.lineTo(X(.2), Y(.83)); g.stroke(); return c;
}
const lireRecord = () => { try { return +localStorage.getItem('bismil-parcours') || 0; } catch { return 0; } };
const mat = (nom, couleur, rough, metal, plus = {}) => new THREE.MeshStandardMaterial({ name: nom, color: couleur, roughness: rough, metalness: metal, ...plus });

class Cible {
  constructor(S, x, z, o = {}) { Object.assign(this, { S, base: V(x, 0, z), x, z, dir: 0, chute: 0, vc: 0, pv: PV, t: 0, touches: 0, leve: 1, vl: 1, ...o }); this.g = new THREE.Group(); this.pan = new THREE.Group(); this.g.position.set(x, .02, z); this.g.add(this.pan); this.amb = ambiance(); S.g.add(this.g); }
  sonder() { this.S.o.sonder(V(this.g.position.x, 1.2, this.g.position.z), this.amb); }
}
class Silhouette extends Cible {
  constructor(S, x, z, o) {
    super(S, x, z, o); const c = this.c = document.createElement('canvas'); c.width = PX; c.height = PY; this.tx = new THREE.CanvasTexture(c); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8; this.neuf();
    const m = eclairer(mat('cible_papier', 0xffffff, .92, 0, { map: this.tx }), 'D', this.amb), b = eclairer(mat('cible_bois', 0x7a5a38, .85, 0), 'D', this.amb), a = eclairer(mat('cible_acier', 0x3a3d3e, .5, .7), 'D', this.amb);
    const p = new THREE.Mesh(S.geo.face, [b, b, b, b, m, b]); p.position.y = .10 + HAUT / 2; const l = [-1, 1].map(s => { const q = new THREE.Mesh(S.geo.latte, b); q.position.set(s * .27, 1.0, -.022); return q; }); this.pan.add(p, ...l); if (!this.rail) { const s = new THREE.Mesh(S.geo.socle, a); this.g.add(s); } this.g.traverse(q => { q.castShadow = q.receiveShadow = true; }); this.sonder(); if (o?.cachee) { this.leve = this.vl = 0; }
  }
  neuf() { this.c.getContext('2d').drawImage(papier(), 0, 0); this.tx.needsUpdate = true; this.pv = PV; this.touches = 0; this.t0 = 0; }
  // rayon contre le panneau : distance et endroit touché
  rayon(o, d) {
    if (this.chute > .5 || this.leve < .6) return null; const a = this.pan.rotation.y + this.g.rotation.y, nx = Math.sin(a), nz = Math.cos(a), P = this.g.position, k = d.x * nx + d.z * nz; if (Math.abs(k) < .05) return null; const t = ((P.x - o.x) * nx + (P.z - o.z) * nz) / k; if (t < 0) return null;
    const x = o.x + d.x * t - P.x, z = o.z + d.z * t - P.z, u = x * nz - z * nx, v = o.y + d.y * t - P.y - .10; return Math.abs(u) > LARGE / 2 || v < 0 || v > HAUT ? null : { t, u, v, ou: lieu(u, v), dos: k > 0 };
  }
  trou(h) { const g = this.c.getContext('2d'), x = (h.u / LARGE + .5) * PX, y = (1 - h.v / HAUT) * PY, r = 2.1 + Math.random() * .6; g.fillStyle = 'rgba(236,222,190,.9)'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = r * (1.25 + Math.random() * .75); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.fillStyle = '#0a0908'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); this.tx.needsUpdate = true; }
  tomber() { this.vc = .4; this.t = this.parcours ? 1e9 : 1.7; }
  maj(dt) {
    if (this.vc) { this.vc += 9 * dt * (this.vc > 0 ? 1 : -1); this.chute = borne(this.chute + this.vc * dt, 0, 1.42); if (this.chute >= 1.42 || (this.chute <= 0 && this.vc < 0)) this.vc = 0; } else if (this.chute > 0 && (this.t -= dt) < 0) { this.vc = -1.6; this.neuf(); }
    if (this.vl !== this.leve) this.leve += borne(this.vl - this.leve, -dt * 5, dt * 5); this.pan.rotation.set(-this.chute, this.dir + (1 - this.leve) * Math.PI / 2, 0); if (this.cachee) this.pan.scale.setScalar(1);
    if (this.rail && !this.chute) { const [a, b] = this.rail; this.va = (this.va || 0) + borne(this.sens * this.S.vitesse - (this.va || 0), -dt * 5, dt * 5); this.g.position.x += this.va * dt; if (this.g.position.x > b) this.sens = -1; if (this.g.position.x < a) this.sens = 1; this.pan.rotation.z = Math.sin(this.S.temps * 7) * .012 * Math.abs(this.va); }
  }
}
class Plaque extends Cible {
  constructor(S, x, z, r = .16, h = 1.15) {
    super(S, x, z, { r, h }); const a = eclairer(mat('cible_acier', 0x3a3d3e, .5, .7), 'D', this.amb); this.m = eclairer(mat('cible_blanche', 0xd8d8d2, .5, .1), 'D', this.amb); this.bras = new THREE.Group(); this.bras.position.y = h - r - .06; const d = new THREE.Mesh(S.geo.disque, this.m); d.scale.set(r, r, 1); d.position.y = r + .06; const q = new THREE.Mesh(S.geo.patte, a); q.position.y = .03; this.bras.add(d, q); const p = new THREE.Mesh(S.geo.pied, a); p.scale.y = h - r - .06; const s = new THREE.Mesh(S.geo.socle, a); s.scale.set(.6, 1, .8); this.g.add(this.bras, p, s); this.g.traverse(q => { q.castShadow = q.receiveShadow = true; }); this.sonder();
  }
  rayon(o, d) { if (this.chute > .25) return null; const P = this.g.position; if (Math.abs(d.z) < .05) return null; const t = (P.z - o.z) / d.z; if (t < 0) return null; const x = o.x + d.x * t - P.x, y = o.y + d.y * t - P.y - this.h; return x * x + y * y < this.r * this.r ? { t, ou: 'plaque' } : null; }
  tomber() { this.vc = 2.4; this.t = 2.4; }
  maj(dt) { if (this.vc) { this.vc += (this.vc > 0 ? 13 : -3) * dt; this.chute = borne(this.chute + this.vc * dt, 0, 1.5); if (this.chute >= 1.5 || (this.chute <= 0 && this.vc < 0)) this.vc = 0; } else if (this.chute > 0 && (this.t -= dt) < 0) this.vc = -1.2; this.bras.rotation.x = -this.chute; }
}
const STYLE = `#hud #essai{position:absolute;right:22px;top:92px;bottom:auto;width:238px;height:auto;zoom:var(--h,1);font-size:15px;line-height:1.35;color:#dfe6e2;text-shadow:0 1px 3px #000c;background:linear-gradient(270deg,#090c0da8,#090c0d40);border-right:2px solid #d9c48f;padding:10px 14px 11px;text-align:right}
#essai b{font-weight:700;color:#fff}#essai .n{font-size:30px;line-height:1.05;font-weight:700;color:#fff}#essai .n.tete{color:#ffcf6b}#essai small{display:block;color:#b7c2bd;font-size:13px}#essai dl{display:grid;grid-template-columns:1fr auto;gap:1px 12px;margin:7px 0 0}#essai dt{text-align:left;color:#b7c2bd}#essai dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}#essai hr{border:0;border-top:1px solid #ffffff2b;margin:8px 0 6px}
.degat{position:absolute;left:0;top:0;font-size:22px;font-weight:700;color:#fff;text-shadow:0 0 3px #000,0 1px 4px #000;animation:degat .85s ease-out forwards;pointer-events:none}.degat.tete{color:#ffcf6b;font-size:27px}.degat.fin{color:#ff8a5c}@keyframes degat{0%{opacity:0;margin-top:6px}12%{opacity:1}70%{opacity:1}100%{opacity:0;margin-top:-46px}}
#hud[data-stand] #s0,#hud[data-stand] #s1,#hud[data-stand] #vie{visibility:hidden}`;
// emplacements, dans le repère du jeu : tireurs vers z = 0, butte vers z = -45
const FACE = [[-13.2, -10], [-8.6, -15], [-4, -25], [.6, -40], [5.2, -15], [9.6, -25]], PLAQUES = [[-2.0, -10], [-1.45, -10], [-.9, -10], [2.2, -15], [2.8, -15], [-11.6, -25, .2], [-10.8, -25, .2], [-7, -40, .24], [-6, -40, .24], [6, -40, .24], [7, -40, .24]], MAISON = [[25.6, 1.2], [16.4, -.9], [20.9, -4.6], [16.2, -11.4], [27.4, -3.2], [23.0, -11.6], [27.6, -22.6], [21.0, -14.0], [16.4, -22.8]];
export class Stand {
  constructor(o) {
    Object.assign(this, { o, g: new THREE.Group(), L: [], vitesse: 2.6, temps: 0, tirs: 0, touches: 0, der: null, course: null, record: lireRecord() }); o.scene.add(this.g);
    this.geo = { face: new THREE.BoxGeometry(LARGE, HAUT, .012), latte: new THREE.BoxGeometry(.045, 1.95, .03), socle: new THREE.BoxGeometry(.72, .05, .34).translate(0, .025, 0), disque: new THREE.CylinderGeometry(1, 1, .014, 28).rotateX(Math.PI / 2), patte: new THREE.BoxGeometry(.05, .1, .014), pied: new THREE.BoxGeometry(.045, 1, .045).translate(0, .5, 0) };
    for (const [x, z] of FACE) this.L.push(new Silhouette(this, x, z)); for (const [x, z, r] of PLAQUES) this.L.push(new Plaque(this, x, z, r)); this.L.push(new Silhouette(this, -2, -20.15, { rail: [-13.6, 10.6], sens: 1 })); for (const [x, z] of MAISON) this.L.push(new Silhouette(this, x, z, { cachee: true, parcours: true }));
    if (!document.querySelector('#styleStand')) { const s = document.createElement('style'); s.id = 'styleStand'; s.textContent = STYLE; document.head.append(s); } this.e = document.createElement('div'); this.e.id = 'essai'; document.querySelector('#hud').append(this.e); document.querySelector('#hud').dataset.stand = '1'; this.ecrire();
  }
  oter() { this.o.scene.remove(this.g); this.g.traverse(q => { if (q.isMesh) [q.material].flat().forEach(m => { m.map?.dispose(); m.dispose(); }); }); Object.values(this.geo).forEach(x => x.dispose()); this.e.remove(); document.querySelectorAll('.degat').forEach(d => d.remove()); delete document.querySelector('#hud').dataset.stand; }
  // cible la plus proche sur le trajet d'une balle
  rayon(o, d, max) { let m = null; for (const c of this.L) { const h = c.rayon(o, d); if (h && h.t < max) { max = h.t; m = { ...h, c }; } } return m; }
  // une décharge est partie : L contient les plombs qui ont touché une cible
  tir(A, L, dist) {
    this.tirs++; this.A = A; if (L.length) this.touches++; const par = new Map(); for (const h of L) { const b = par.get(h.c) || { d: 0, tete: false, ou: h.ou, p: h.p, t: h.t }; b.d += h.d; if (h.ou === 'tete') { b.tete = true; b.ou = 'tete'; } par.set(h.c, b); }
    for (const [c, b] of par) this.encaisser(c, b); this.ecrire();
  }
  encaisser(c, b) {
    if (c instanceof Plaque) { c.m.color.multiplyScalar(.86); c.tomber(); this.o.croix(false, true); this.der = { d: 0, plaque: true, t: b.t }; if (this.course) this.course.plaques++; return; }
    if (!b.ou) return; if (!c.touches) c.t0 = this.temps; c.touches++; c.pv = Math.max(0, c.pv - b.d); const fin = c.pv <= 0; this.der = { d: b.d, ou: b.ou, t: b.t, n: c.touches, duree: this.temps - c.t0, fin }; this.o.croix(b.tete, fin); this.chiffre(b.p, b.d, b.tete, fin); if (fin) { c.tomber(); if (c.parcours && this.course) { this.course.reste--; if (b.tete) this.course.tetes++; } }
  }
  chiffre(p, d, tete, fin) { const q = p.clone().project(this.o.cam); if (q.z > 1) return; const e = document.createElement('div'); e.className = 'degat' + (tete ? ' tete' : '') + (fin ? ' fin' : ''); e.textContent = Math.round(d); e.style.transform = `translate(${(q.x + 1) / 2 * innerWidth + 18 + Math.random() * 14}px, ${(1 - q.y) / 2 * innerHeight - 24 - Math.random() * 16}px)`; document.querySelector('#hud').append(e); e.addEventListener('animationend', () => e.remove()); }
  // coup de couteau : la silhouette devant soi tombe
  couteau(o, d) { const h = this.rayon(o, d, 1.9); if (!h) return false; if (h.c instanceof Plaque) return true; this.tirs++; this.touches++; h.c.touches = h.c.touches || 1; this.encaisser(h.c, { d: PV, ou: 'corps', p: o.clone().addScaledVector(d, h.t), t: h.t }); this.ecrire(); return true; }
  maj(dt, j) {
    this.temps += dt; for (const c of this.L) c.maj(dt); const p = j.p, K = this.course; if (p.x > 15.3 && p.x < 28.5 && p.z < 6.95 && p.z > -23.9) { if (!K && p.z > 4.5) this.partir(); } else if (K && !K.fini) { if (K.reste <= 0) this.arriver(); else if (p.z > 7.6 || (p.x < 14.4 && K.t > 3)) this.annuler(); }
    if (this.course) { this.course.t += dt; for (const c of this.L) if (c.parcours && !c.vl && Math.hypot(c.x - p.x, c.z - p.z) < 9.5 && this.o.voit(V(p.x, p.y + 1.6, p.z), V(c.x, 1.45, c.z))) { c.vl = 1; c.dir = Math.atan2(p.x - c.x, p.z - c.z); this.o.S.clic(900, .5, c.g.position); } if ((this.te = (this.te || 0) + dt) > .1) { this.te = 0; this.ecrire(); } }
  }
  partir() { for (const c of this.L) if (c.parcours) { c.neuf(); c.chute = c.vc = 0; c.leve = c.vl = 0; } this.course = { t: 0, reste: MAISON.length, tetes: 0, plaques: 0 }; this.o.message(`Parcours : ${MAISON.length} cibles, puis la sortie`); this.o.S.signal(1); }
  arriver() { const t = this.course.t, r = !this.record || t < this.record; this.dernier = t; if (r) { this.record = t; try { localStorage.setItem('bismil-parcours', t.toFixed(2)); } catch { /* navigation privée */ } } this.course = null; this.o.message(`Parcours fini en ${t.toFixed(1)} s${r ? ' : record !' : ''}`); this.o.S.signal(2); this.ecrire(); }
  annuler() { this.course = null; this.o.message('Parcours annulé'); this.ecrire(); }
  chrono() { return this.course ? this.course.t.toFixed(1) + ' s' : 'Libre'; }
  ecrire() {
    const d = this.der, A = this.A || this.o.arme(), t = d ? d.t : 15, k = A?.degats ? this.o.chute(A, t) * (A.plombs || 1) : 0, n = z => (k ? Math.ceil(PV / (A.degats[z] * k) - 1e-6) : 1), K = this.course, tete = !d ? '<small>Tire sur une cible : tes dégâts s’affichent ici.</small>' : d.plaque ? `<div class="n">Plaque</div><small>à ${Math.round(d.t)} m</small>` : `<div class="n ${d.ou === 'tete' ? 'tete' : ''}">${Math.round(d.d)} dégâts</div><small>${NOMS[d.ou]}, à ${Math.round(d.t)} m${d.fin ? `<br><b>Au sol en ${d.n} ${d.n > 1 ? 'coups' : 'coup'}${d.n > 1 ? `, ${d.duree.toFixed(2)} s` : ''}</b>` : ''}</small>`;
    this.e.innerHTML = tete + (A?.degats ? `<dl><dt>Balles pour éliminer</dt><dd></dd><dt>Tête</dt><dd>${n('tete')}</dd><dt>Corps</dt><dd>${n('corps')}</dd><dt>Jambes</dt><dd>${n('jambes')}</dd><dt>Cadence</dt><dd>${Math.round(60 / A.cadence)} / min</dd></dl>` : '') + `<hr><dl><dt>Précision</dt><dd>${this.tirs ? Math.round(this.touches / this.tirs * 100) + ' %' : '–'}</dd><dt>Parcours</dt><dd>${K ? `${K.reste ? K.reste + ' cibles' : 'Sors !'}` : this.dernier ? this.dernier.toFixed(1) + ' s' : 'à droite'}</dd>${this.record ? `<dt>Record</dt><dd>${this.record.toFixed(1)} s</dd>` : ''}</dl><small style="margin-top:7px">${this.o.aide()}</small>`;
  }
}
