// Quai 13 : manches de contaminés, barricades, crédits, caisses, distributeurs, établi et réanimation.
// L'hôte décide de tout ; les invités envoient leurs demandes et affichent ce que l'hôte annonce.
import * as THREE from 'three';
import { K, objet, Contamine, Flux, lumiereZ } from './zcorps.js';
import { ARMES, fusion } from './armes.js';
import { monter, valider } from './accessoires.js';
import { LAME_A } from './lame.js';
import { modeleArme } from './perso.js';
import { esc } from './carte.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.max(a, Math.min(b, x)), alea = (a, b) => a + Math.random() * (b - a), angle = a => Math.atan2(Math.sin(a), Math.cos(a)), r2 = x => Math.round(x * 100) / 100, plat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const DIFF = { facile: { nom: 'Facile', pv: .75, nb: .8, vit: .9, cr: 1, t: 'Moins nombreux, plus lents.' }, normal: { nom: 'Normal', pv: 1, nb: 1, vit: 1, cr: 1, t: 'L’équilibre prévu.' }, difficile: { nom: 'Difficile', pv: 1.3, nb: 1.2, vit: 1.08, cr: 1, t: 'Plus nombreux, plus résistants, un peu plus rapides.' }, hardcore: { nom: 'Hardcore', pv: 1.6, nb: 1.4, vit: 1.15, cr: .8, t: 'Très résistants, et tu gagnes 20 % de crédits en moins.' } };
export const PRODUITS = { vitesse: { nom: 'Foulée', prix: 2000, c: 0x2a6fc4, t: 'tu cours plus vite' }, resistance: { nom: 'Carapace', prix: 2500, c: 0xa8231c, t: 'tu encaisses un coup de plus et tu récupères plus vite' }, recharge: { nom: 'Main vive', prix: 3000, c: 0x2c8a48, t: 'tu recharges plus vite' }, secours: { nom: 'Renfort', prix: 1500, c: 0xd09a16, t: 'tu réanimes en 2 s' } };
const PRIX = { eclipse: 500, luciole: 900, tonnerre: 1000, guepe: 1200 }, CAISSE = 1000, PLEIN = 500, ETABLI = 5000, MANCHE_ETABLI = 12, PLANCHES = 6, MAXI = 24, SOL_BONUS = 25, CHANCE = .03, AGONIE = 60, VMAX = 3.87;
const TIRAGE = ['nocturne', 'ak47_or', 'guepe', 'tonnerre', 'silence', 'luciole', 'grenade'], PEAUX = { nocturne: 'neon', ak47_or: 'or', guepe: 'corail', tonnerre: 'facettes', silence: 'givre', eclipse: 'minuit', luciole: 'onde' };
const ETATS = ['libre', 'arrive', 'arrache', 'passe', 'enjambe', 'surgit', 'tombe', 'chute', 'frappe'], NOMP = Object.keys(PRODUITS);
export const manchePv = (n, d) => 100 * (1 + .35 * (n - 1)) * d.pv, mancheNb = (n, j, d) => Math.max(1, Math.round((4 + 4 * j) * (1 + .22 * (n - 1)) * d.nb)), mancheVit = (n, d) => Math.min(VMAX, (1 + .22 * (n - 1)) * d.vit);

// arme telle qu'on la trouve à Quai 13. dep : pistolet du départ, am : passée à l'établi
export function fiche(id, { dep = false, am = false } = {}) {
  const acc = valider(id), A = { ...monter(id, acc) }; if (dep && !am) { A.chargeur = 8; A.reserve = 40; } else if (id === 'eclipse') A.rech *= 1.35;
  if (am) { A.chargeur *= 2; A.reserve *= 2; A.nom += ' Mk II'; A.degats = Object.fromEntries(Object.entries(A.degats).map(([k, v]) => [k, v * 1.5])); }
  return { id, skin: am ? PEAUX[id] : 'origine', acc, A, balles: A.chargeur, reserve: A.reserve, dep: dep && !am, am };
}
let halo; const texHalo = () => (halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 4, 64, 64, 63); d.addColorStop(0, 'rgba(255,255,255,.95)'); d.addColorStop(.35, 'rgba(255,255,255,.34)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })());
const lueur = (c, s, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };

export class Zombies {
  constructor(x, M, r) {
    Object.assign(this, { x, M, r, d: DIFF[r.niveau] || DIFF.normal, L: [], morts: [], libres: [], n: 0, reste: 0, phase: 'pause', tP: 5, tN: 0, t: 0, id: 0, G: [], B: [], passif: false, g: new THREE.Group(), flux: new Flux(M), avantE: false, avantG: false, cr0: null }); this.J = x.J; this.R = x.R; this.S = x.S; this.R.scene.add(this.g);
    const Z = M.carte.zombie; this.entrees = Z.entrees.map((e, i) => this.barricade(e, i)); this.Z = Z; this.E = [...Z.equipements, ...Z.murales.map(m => ({ genre: 'mur', ...m }))].map((e, i) => this.poserE(e, i)); this.corps = Array.from({ length: MAXI + 4 }, (_, i) => new Contamine(this.R, i)); this.libres = [...this.corps];
    const h = this.h = document.createElement('div'); h.id = 'zomb'; h.innerHTML = '<div class="terre"></div><div class="cred"><em></em><b>0</b><span>crédits</span></div><div class="prod"></div><div class="gre"></div>'; document.querySelector('#hud').append(h);
  }
  // ---------- décor interactif
  eclaire(o, p) { this.x.SO.maj(V(p.x, p.y + 1.1, p.z), o.userData.amb, .5); return o; }
  barricade(e, i) {
    const p = V(...e.p), dir = V(Math.sin(e.l), 0, Math.cos(e.l)), amb = lumiereZ(), base = objet('planche', amb), P = []; for (let k = 0; k < PLANCHES; k++) { const m = k ? base.clone() : base, q = (k + .5) / PLANCHES; m.position.set(p.x + dir.x * (.10 + (k % 2) * .035), e.bas + .06 + (e.haut - e.bas - .12) * q, p.z + dir.z * (.10 + (k % 2) * .035)); m.rotation.set(0, e.l, 0); m.rotateZ(Math.sin(i * 7.3 + k * 2.9) * .11); m.rotateX(Math.PI / 2); m.scale.x = e.larg / 1.66 * 1.12; this.g.add(m); P.push(m); }
    this.eclaire(base, V(p.x + dir.x * .8, 0, p.z + dir.z * .8)); return { ...e, p, dir, P, k: PLANCHES, dedans: V(p.x + dir.x * 1.2, 0, p.z + dir.z * 1.2) };
  }
  poserE(e, i) {
    const p = V(...e.p), dir = V(Math.sin(e.l), 0, Math.cos(e.l)), o = { ...e, i, p, dir, devant: V(p.x + dir.x * .9, 0, p.z + dir.z * .9), etat: 0, t: 0 }, amb = lumiereZ(), met = (n, a = 0, y = 0, b = 0) => { const m = objet(n, amb); m.position.set(p.x + dir.x * b + dir.z * a, p.y + y, p.z + dir.z * b - dir.x * a); m.rotation.y = e.l; this.g.add(m); return m; };
    if (e.genre === 'mur') { const m = modeleArme(e.arme, amb); m.position.set(p.x + dir.x * .09, p.y, p.z + dir.z * .09); m.rotation.y = e.l; this.g.add(m); o.m = m; this.eclaire({ userData: { amb } }, V(p.x + dir.x * .7, 0, p.z + dir.z * .7)); const f = new THREE.Mesh(new THREE.PlaneGeometry(e.arme === 'eclipse' || e.arme === 'luciole' ? .52 : 1.3, .34), new THREE.MeshBasicMaterial({ color: 0x15110a })); f.position.set(p.x + dir.x * .025, p.y, p.z + dir.z * .025); f.rotation.y = e.l; this.g.add(f); const l = lueur(0xffb45a, 1.5, .16); l.position.set(p.x + dir.x * .16, p.y + .2, p.z + dir.z * .16); this.g.add(l); return o; }
    if (e.genre === 'coffre') { o.m = met('coffre'); o.cv = met('couvercle', 0, .815, -.44); o.lu = lueur(0xffc56a, 2.4, 0); o.lu.position.set(p.x, p.y + 1.25, p.z); this.g.add(o.lu); }
    else if (e.genre === 'etabli') { o.m = met('etabli'); o.pr = met('presse', .35, .95, 0); }
    else { const c = PRODUITS[e.genre].c; o.m = met('distributeur'); for (const [n, k] of Object.entries(o.m.userData.L)) { if (/^(neon|voyant|ecran)/.test(n)) { k.material.emissive?.setHex(c); k.material.color?.setHex(c); } else k.material.color?.lerp(new THREE.Color(c), .82); } o.lu = lueur(c, 3, .22); o.lu.position.set(p.x + dir.x * .6, p.y + 1.5, p.z + dir.z * .6); this.g.add(o.lu); }
    this.eclaire(o.m, o.devant); return o;
  }
  // ---------- joueurs
  equiper(c) {
    c.z = { cr: 500, ...(c.z || {}), at: new Set(), gre: 0, terre: false, tT: AGONIE, k: 0, pr: 0, pp: 0, pl: 0 }; c.a = new Set(); c.pvMax = 100; this.atouts(c); c.pv = c.pvMax; c.tBoost = 0; c.sac = [fiche('eclipse', { dep: true }), undefined, { id: 'lame', skin: 'origine', acc: valider('eclipse'), A: LAME_A, balles: 0, reserve: 0 }]; c.i = c.prec = 0; c.change = c.cycle = c.aVerrou = 0; c.recharge = null; c.porteur?.equiper('eclipse', 'origine', c.sac[0].acc);
  }
  atouts(c) { const a = c.z.at; c.atout = fusion([]); if (a.has('vitesse')) c.atout.mob = 1.12; if (a.has('recharge')) c.atout.rech = 1.7; c.a = new Set(a.has('resistance') ? ['souffle'] : []); const m = a.has('resistance') ? 150 : 100; if (m > c.pvMax) c.pv += 50; c.pvMax = m; c.pv = Math.min(c.pv, m); }
  get gens() { return this.J.gens.filter(c => !c.parti); } get debout() { return this.gens.filter(c => !c.mort && c.z && !c.z.terre); }
  gagner(c, n) { if (c?.z) c.z.cr = Math.min(999990, c.z.cr + Math.round(n * this.d.cr / 5) * 5); }
  place(c) { return !c.sac[0] ? 0 : !c.sac[1] ? 1 : c.i === 2 ? c.prec || 0 : c.i; }
  arme(c, id) { return [0, 1].find(i => c.sac[i]?.id === id && !c.sac[i].dep) ?? -1; }
  // ---------- ce qu'on peut faire ici
  peut(c) { if (c.mort || !c.z || c.z.terre) return null; if (this.blesse(c)) return 'reanimer'; return this.trou(c) ? 'planche' : null; }
  blesse(c) { return this.gens.find(o => o !== c && o.z?.terre && !o.mort && plat(o.p, c.p) < 1.9 && Math.abs(o.p.y - c.p.y) < 1.3); }
  trou(c) { return this.entrees.find(e => e.k < PLANCHES && plat(e.dedans, c.p) < 1.7 && c.p.y < 1); }
  pres(c) { let m = null, d = 1.7; for (const e of this.E) { const q = plat(e.devant, c.p); if (q < d && c.p.y < 1.2) { d = q; m = e; } } return m; }
  // prix et texte d'un équipement pour ce joueur ; prix nul : rien à faire
  offre(c, e) {
    const z = c.z, w = c.sac[c.i]; if (!e) return null; if (e.genre === 'coffre') return e.etat === 0 ? { prix: CAISSE, t: 'ouvrir la caisse' } : e.etat === 2 && this.J.gens[e.par] === c ? { prix: 0, t: 'prendre ' + (e.arme === 'grenade' ? '3 grenades' : ARMES[e.arme].nom) } : { non: e.etat === 1 ? 'Tirage en cours…' : 'Caisse occupée' };
    if (e.genre === 'mur') { const i = this.arme(c, e.arme); if (i < 0) return { prix: PRIX[e.arme], t: (e.arme === 'eclipse' ? ARMES.eclipse.nom + ' améliorée' : ARMES[e.arme].nom) }; const s = c.sac[i]; return s.balles >= s.A.chargeur && s.reserve >= s.A.reserve ? { non: 'Munitions au complet' } : { prix: PLEIN, t: 'munitions ' + ARMES[e.arme].nom }; }
    if (e.genre === 'etabli') return this.n < MANCHE_ETABLI ? { non: `Établi : ouvre à la manche ${MANCHE_ETABLI}` } : !w || w.A.lame ? { non: 'Prends en main l’arme à améliorer' } : w.am ? { non: 'Cette arme est déjà améliorée' } : { prix: ETABLI, t: 'améliorer ' + ARMES[w.id].nom };
    const p = PRODUITS[e.genre]; return z.at.has(e.genre) ? { non: `${p.nom} : déjà pris` } : { prix: p.prix, t: `${p.nom}, ${p.t}` };
  }
  geste(c) {
    if (c.mort || !c.z) return { t: '', k: 0 }; const u = this.x.touche('utiliser'), z = c.z; if (z.terre) return { t: z.sec ? `À terre : ${15 - z.k} contaminés à abattre pour te relever` : 'À terre : attends un allié', k: z.tT / AGONIE };
    const b = this.blesse(c); if (b) return { t: c.action ? 'Réanimation' : `Tiens ${u} pour réanimer ${b.nom}`, k: z.pr }; if (this.trou(c)) return { t: `Tiens ${u} pour reclouer les planches`, k: z.pp }; const o = this.offre(c, this.pres(c)); if (!o) return { t: '', k: 0 }; if (o.non) return { t: o.non, k: 0 }; return { t: `${u} : ${o.t}${o.prix ? ` (${o.prix} crédits)` : ''}${o.prix > z.cr ? ', il t’en manque ' + (o.prix - z.cr) : ''}`, k: 0 };
  }
  // ---------- demandes : traitées ici par l'hôte, envoyées à l'hôte par un invité
  demander(o) { if (this.passif) this.x.dis({ k: 'z', ...o }); else this.traiter(this.x.moi(), o); }
  traiter(c, o) {
    if (!c || c.mort || !c.z || this.J.etat === 'fin') return;
    if (o.o === 'a') { const e = this.E[o.i | 0]; if (!e || c.z.terre || plat(e.devant, c.p) > 3.2) return; this.acheter(c, e, o.s === 1 ? 1 : 0, !!o.p); }
    else if (o.o === 'g') { if (c.z.gre <= 0 || c.z.terre) return; const p = V(...[0, 1, 2].map(i => +o.p?.[i] || 0)), v = V(...[0, 1, 2].map(i => borne(+o.v?.[i] || 0, -20, 20))); if (p.distanceTo(c.p) > 5) return; this.dire({ o: 'g', e: this.J.gens.indexOf(c), p: p.toArray().map(r2), v: v.toArray().map(r2) }); }
    else if (o.o === 't') { const z = this.L.find(q => q.id === o.i); if (!z) return; const p = V(...[0, 1, 2].map(i => +o.p?.[i] || 0)), v = V(...[0, 1, 2].map(i => +o.v?.[i] || 0)); if (o.l && plat(z.p, c.p) > 4) return; this.blesser(z, borne(+o.d || 0, 0, 1500), c, !!o.h, p, v, !!o.l); }
  }
  // possede : l'invité a déjà l'arme, il veut des munitions (l'hôte ne suit pas ses balles)
  acheter(c, e, s, possede) {
    const G = this.J.gens, q = G.indexOf(c), z = c.z; let prix = 0, don = null; if (e.genre === 'coffre') { if (e.etat === 0) { if (z.cr < CAISSE) return; z.cr -= CAISSE; Object.assign(e, { etat: 1, t: 3.2, par: q, arme: TIRAGE[Math.floor(Math.random() * TIRAGE.length)] }); return; } if (e.etat !== 2 || e.par !== q) return; don = e.arme === 'grenade' ? { g: 'gre' } : { g: this.arme(c, e.arme) >= 0 ? 'mun' : 'arme', id: e.arme, s }; e.etat = 3; e.t = .8; }
    else if (e.genre === 'mur') { const i = this.arme(c, e.arme); prix = i >= 0 ? PLEIN : PRIX[e.arme]; const dep = [0, 1].find(k => c.sac[k]?.id === e.arme && c.sac[k].dep); don = i >= 0 ? { g: 'mun', id: e.arme } : { g: 'arme', id: e.arme, s: dep ?? s }; }
    else if (e.genre === 'etabli') { const w = c.sac[s]; if (this.n < MANCHE_ETABLI || !w || w.am || c.i !== s) return; prix = ETABLI; don = { g: 'am', id: w.id, s }; e.t = 1.2; }
    else { if (z.at.has(e.genre)) return; prix = PRODUITS[e.genre].prix; don = { g: 'at', id: e.genre }; }
    if (z.cr < prix) return; z.cr -= prix; this.dire({ o: 'd', e: q, i: e.i, ...don });
  }
  // annonce à tout le monde, puis applique ici
  dire(o) { this.x.dis({ k: 'z', ...o }); this.recevoir(o); }
  recevoir(o) {
    const J = this.J, moi = this.x.moi(), c = J.gens[o.e]; if (o.o === 'd' && c?.z) this.donner(c, o, c === moi); else if (o.o === 'g' && c) { c.z.gre = Math.max(0, c.z.gre - 1); const m = objet('grenade', lumiereZ()); this.g.add(m); this.G.push({ p: V(...o.p), v: V(...o.v), t: 2.3, m, c, ts: 0 }); this.eclaire(m, V(...o.p)); }
    else if (o.o === 'h') { const z = this.L.find(q => q.id === o.i), p = V(...o.p), v = V(...o.v); this.R.sang(p, v, o.l ? 1.6 : 1); if (z) { z.recul = Math.min(1, (z.recul || 0) + .6); if (z.corps) z.corps.coup = .4; } if (c === moi) { this.S.touche(!!o.h); this.x.croix(!!o.h, !!o.x); J.touchesReussies = (J.touchesReussies || 0) + 1; } if (o.l) this.S.entaille(c === moi ? null : p); }
    else if (o.o === 'x') { const z = this.L.find(q => q.id === o.i); if (c) c.tues++; if (z) this.abattre(z); if (c === moi && c) { J.mTetes += o.h ? 1 : 0; J.mLame += o.l ? 1 : 0; this.S.mort(!!o.h); } if (c?.z?.terre) c.z.k++; }
    else if (o.o === 'b' && c) { c.pv = +o.pv || 0; c.tBlesse = 0; const p = V(+o.x || 0, 0, +o.z || 0), dir = V(c.p.x - p.x, 0, c.p.z - p.z).normalize(); this.R.sang(V(c.p.x, c.p.y + 1.25, c.p.z), dir, 1); if (c === moi) { this.x.encaisser(c, dir, 1.6, { p }); this.x.eclabousser(); } }
    else if (o.o === 'te' && c) this.aTerre(c, c === moi); else if (o.o === 'le' && c) this.debouter(c, c === moi); else if (o.o === 'mo' && c) this.mourir(c, c === moi);
    else if (o.o === 'mn') { this.n = o.n | 0; J.score[0] = this.n; this.phase = 'jeu'; J.gens.forEach(g => { if (g.z) g.z.pl = 0; }); this.x.message('Manche ' + this.n); this.appel(); if (this.n === MANCHE_ETABLI) setTimeout(() => this.x.message('L’établi est ouvert dans le hall'), 2600); }
    else if (o.o === 'fm') { this.phase = 'pause'; this.x.message(`Manche ${this.n} terminée`); this.S.signal(1); }
    else if (o.o === 'mx') { for (const g of J.gens) if (g.z && !g.mort) for (const s of g.sac) if (s && !s.A.lame) { s.reserve = s.A.reserve; s.balles = s.A.chargeur; } this.x.message('Plein chargeur : munitions au complet'); this.S.signal(2); }
    else if (o.o === 'pl') { const e = this.entrees[o.i | 0]; if (e) { this.S.impact?.(e.p, 'bois'); if (!o.p) this.R.gerbe(V(e.p.x, 1.3, e.p.z), e.dir, 9, 2, .32, .22, .12); } }
  }
  donner(c, o, moi) {
    const z = c.z; if (o.g === 'gre') z.gre = 3; else if (o.g === 'at') { if (!PRODUITS[o.id]) return; z.at.add(o.id); this.atouts(c); if (moi) this.piquer(c); }
    else if (o.g === 'mun') { const s = c.sac[this.arme(c, o.id)]; if (s) { s.balles = s.A.chargeur; s.reserve = s.A.reserve; } } else if (ARMES[o.id]) { const s = o.s === 1 ? 1 : 0; c.sac[s] = fiche(o.id, { am: o.g === 'am' }); if (c.recharge) { c.recharge = null; c.porteur.finRecharge(); } if (c.i === s) c.i = 2; this.x.changer(c, s); }
    if (o.i != null && this.E[o.i]?.genre === 'etabli') this.E[o.i].t = 1.2; if (moi) { this.S.clic(900, .35); this.S.clic(1700, .3, null, .09); if (o.g === 'at') this.x.message(PRODUITS[o.id].nom + ' : ' + PRODUITS[o.id].t); else if (o.g === 'am') this.x.message(c.sac[o.s === 1 ? 1 : 0].A.nom); else if (o.g === 'gre') this.x.message(`3 grenades, touche ${this.x.touche('grenade')}`); }
  }
  // injection du produit, vue du joueur
  piquer(c) { c.change = c.dChange = 1.5; c.sorti = false; this.ser?.removeFromParent(); const s = this.ser = objet('seringue', this.x.bras().amb); s.scale.setScalar(.36); this.R.vue.add(s); this.tSer = 1.35; s.traverse(o => { o.frustumCulled = false; }); }
  // ---------- blessures des joueurs
  mordre(c, z) { if (c.mort || c.z.terre || c.tProtege > 0) return; c.pv = Math.max(0, c.pv - 50); this.dire({ o: 'b', e: this.J.gens.indexOf(c), pv: c.pv, x: r2(z.p.x), z: r2(z.p.z) }); if (c.pv <= 0) this.dire({ o: 'te', e: this.J.gens.indexOf(c) }); }
  aTerre(c, moi) { const z = c.z; z.sec = z.at.has('secours'); z.at.clear(); this.atouts(c); Object.assign(z, { terre: true, tT: AGONIE, k: 0, pr: 0, chutes: (z.chutes || 0) + 1 }); c.pv = 1; c.recharge = null; c.action = false; c.escalade = null; const p = [0, 1].find(i => c.sac[i]?.A.poing); if (p !== undefined && c.i !== p) this.x.changer(c, p); if (moi) { this.S.mourir?.(null); this.x.message('Tu es à terre'); } else this.x.message(c.nom + ' est à terre'); }
  debouter(c, moi) { Object.assign(c.z, { terre: false, pr: 0, tT: AGONIE }); c.pv = c.pvMax; c.tProtege = 2; if (moi) this.J.touches.KeyC = false; this.x.message(moi ? 'Tu es relevé' : c.nom + ' est relevé'); this.S.signal(1); }
  mourir(c, moi) { c.z.terre = false; c.z.cr = Math.floor(c.z.cr * .4 / 10) * 10; c.z.gre = 0; c.z.at.clear(); Object.assign(c, { mort: true, pv: 0, tMort: Infinity, tDecede: this.x.temps(), action: false, recharge: null }); c.morts++; c.corps?.mourir(); this.S.mourir?.(moi ? null : c.p); if (moi) { this.J.touches.KeyC = false; this.J.vuAllie = 0; const m = document.querySelector('#mort'); m.hidden = false; m.innerHTML = '<p>Tu es mort</p><span></span>'; this.x.oublier('#mort span'); } this.x.message(moi ? 'Il te reste 40 % de tes crédits' : c.nom + ' est mort'); }
  // ---------- contaminés touchés
  cibles() { return this.L.filter(z => z.corps && !z.mort && z.etat !== 'naît').map(z => ({ e: z, T: z.corps.tete, H: z.corps.bassin, N: z.corps.cou, P: z.corps.pg, Q: z.corps.pd })); }
  touche(z, b, c) { const h = b.tete * 2 > b.n, o = { o: 't', i: z.id, d: Math.round(b.d * (h ? 1.6 : 1)), h: h ? 1 : 0, p: b.p.toArray().map(r2), v: b.v.toArray().map(r2) }; if (this.passif) this.x.dis({ k: 'z', ...o }); else this.blesser(z, o.d, c, h, b.p, b.v, false); }
  lame(c, portee, axe) {
    let m = null, d = portee + .35; for (const z of this.L) { if (z.mort) continue; const q = plat(z.p, c.p); if (q > d || Math.abs(z.p.y - c.p.y) > 1.4 || Math.abs(angle(Math.atan2(z.p.x - c.p.x, z.p.z - c.p.z) - c.lacet)) > (q < .9 ? 1.3 : .7)) continue; m = z; d = q; } if (!m) return false;
    const p = V(m.p.x, m.p.y + 1.3, m.p.z).addScaledVector(axe, -.18), v = axe.clone(); if (this.passif) { if (c === this.x.moi()) this.x.dis({ k: 'z', o: 't', i: m.id, d: 0, l: 1, p: p.toArray().map(r2), v: v.toArray().map(r2) }); } else if (!c.distant) this.blesser(m, 0, c, false, p, v, true); return true;
  }
  blesser(z, d, c, h, p, v, lame) {
    if (z.mort) return; if (lame) d = z.pvMax / z.n * 1.001; z.pv -= d; const x = z.pv <= 0, e = this.J.gens.indexOf(c); this.gagner(c, x ? (lame ? 130 : h ? 100 : 60) : 10); this.dire({ o: 'h', e, i: z.id, h: h ? 1 : 0, l: lame ? 1 : 0, x: x ? 1 : 0, p: p.toArray().map(r2), v: v.toArray().map(r2) }); if (!x) return;
    if (Math.random() < CHANCE && z.p.y < .6 && this.B.length < 2) this.B.push(this.bonus({ id: ++this.id, x: z.p.x, y: Math.max(0, z.p.y), z: z.p.z, t: SOL_BONUS })); this.dire({ o: 'x', e, i: z.id, h: h ? 1 : 0, l: lame ? 1 : 0 }); if (c?.z?.terre && c.z.sec && c.z.k >= 15) this.dire({ o: 'le', e });
  }
  abattre(z) { z.mort = true; z.tm = 6; z.corps?.jouer(z.id % 2 ? 'Mort' : 'Mort2', { boucle: false, fondu: .12, relance: true }); this.L.splice(this.L.indexOf(z), 1); this.morts.push(z); this.rale(z.p, 1.5); }
  // ---------- naissances
  prendre() { let k = this.libres.pop(); if (!k && this.morts.length) { const z = this.morts.shift(); k = z.corps; z.corps = null; } k?.naitre(); return k; }
  rendre(z) { if (!z.corps) return; z.corps.g.visible = false; this.libres.push(z.corps); z.corps = null; }
  naitre() {
    const C = [], ici = p => this.flux.loin(p); for (const e of this.entrees) if (this.L.filter(z => z.e === e && z.etat !== 'libre' && z.etat !== 'frappe').length < 2) C.push({ q: ici(e.dedans), e }); for (const p of this.Z.sol) C.push({ q: ici(V(p[0], 0, p[2])) + 6, g: 'surgit', p }); for (const p of this.Z.plafond) C.push({ q: ici(V(p[0], 0, p[2])) + 8, g: 'tombe', p }); for (const m of this.Z.murs) C.push({ q: ici(V(m.p[0] + Math.sin(m.l) * 1.2, 0, m.p[2] + Math.cos(m.l) * 1.2)) + 4, g: 'enjambe', m });
    const L = C.filter(c => c.q > 9 && c.q < 1e6).map(c => ({ ...c, q: c.q + Math.random() * 26 })).sort((a, b) => a.q - b.q), sorte = Math.random(), type = c => (sorte < .56 ? c.e : sorte < .80 ? c.g === 'surgit' : sorte < .90 ? c.g === 'tombe' : c.g === 'enjambe'), c = L.find(type) || L[0]; if (!c) return false; const z = { z: true, id: ++this.id, n: this.n, p: V(), lacet: 0, dy: 0, t: 0, ta: .3, tb: 0, recul: 0, vit: Math.min(VMAX, mancheVit(this.n, this.d) * alea(.88, 1.1)), v: 0, tr: alea(1, 6) }; z.pv = z.pvMax = manchePv(this.n, this.d);
    if (c.e) { const e = z.e = c.e; z.etat = 'arrive'; z.p.copy(e.p).addScaledVector(e.dir, -1.9).setY(0); z.lacet = e.l; } else if (c.g === 'surgit') { z.etat = 'surgit'; z.p.set(c.p[0], 0, c.p[2]); z.lacet = alea(0, 6.28); z.dy = -1.8; this.S.impact?.(z.p, 'beton'); } else if (c.g === 'tombe') { z.etat = 'tombe'; z.p.set(c.p[0], 0, c.p[2]); z.dy = 8.4; z.lacet = alea(0, 6.28); z.vy = 0; } else { const m = c.m; z.etat = 'enjambe'; z.lacet = m.l; z.de = V(m.p[0] - Math.sin(m.l) * .9, 0, m.p[2] - Math.cos(m.l) * .9); z.vers = V(m.p[0] + Math.sin(m.l) * 1.1, 0, m.p[2] + Math.cos(m.l) * 1.1); z.p.copy(z.de); }
    z.corps = this.prendre(); this.L.push(z); this.reste--; return true;
  }
  // ---------- vie d'un contaminé (hôte)
  vivre(z, dt) {
    const v = z.vit; z.t += dt; z.ta -= dt; z.v = 0; const aller = (x, y, d = v) => { const a = x - z.p.x, b = y - z.p.z, q = Math.hypot(a, b); if (q < .03) return true; const s = Math.min(q, d * dt); z.p.x += a / q * s; z.p.z += b / q * s; z.v = d; z.lacet += angle(Math.atan2(a, b) - z.lacet) * Math.min(1, dt * 6); return q <= d * dt + .02; }, passer = e => { z.etat = e; z.t = 0; };
    if (z.etat === 'arrive') { const e = z.e, q = .62; if (this.L.some(o => o !== z && o.e === e && (o.etat === 'arrache' || o.etat === 'enjambe' || o.etat === 'passe') && !o.mort)) { if (z.t < 14) return; } if (aller(e.p.x - e.dir.x * q, e.p.z - e.dir.z * q, Math.min(v, 1.6))) passer(e.k > 0 ? 'arrache' : e.genre === 'porte' ? 'passe' : 'enjambe'); if (z.etat === 'enjambe') { z.de = z.p.clone(); z.vers = e.p.clone().addScaledVector(e.dir, 1.05).setY(0); } }
    else if (z.etat === 'arrache') { const e = z.e; z.lacet += angle(e.l - z.lacet) * Math.min(1, dt * 6); if (e.k <= 0) { passer(e.genre === 'porte' ? 'passe' : 'enjambe'); z.de = z.p.clone(); z.vers = e.p.clone().addScaledVector(e.dir, 1.05).setY(0); } else if (z.t > 1.7 / this.d.vit) { z.t = 0; e.k--; this.dire({ o: 'pl', i: this.entrees.indexOf(e) }); } }
    else if (z.etat === 'passe') { const e = z.e; if (aller(e.dedans.x, e.dedans.z, Math.min(v, 2))) passer('libre'); }
    else if (z.etat === 'enjambe') { const k = Math.min(1, z.t / 1.6); z.p.lerpVectors(z.de, z.vers, k * k * (3 - 2 * k)); if (k >= 1) passer('libre'); }
    else if (z.etat === 'surgit') { const k = Math.min(1, z.t / 2.6); z.dy = -1.8 * (1 - k) * (1 - k); if (Math.random() < dt * 9 && k < .7) this.R.gerbe(V(z.p.x, .05, z.p.z), { x: 0, y: 1, z: 0 }, 5, 1.6, .16, .13, .10); if (k >= 1) { z.dy = 0; passer('libre'); } }
    else if (z.etat === 'tombe') { z.vy += 12 * dt; z.dy -= z.vy * dt; if (z.dy <= 0) { z.dy = 0; passer('chute'); this.S.corpsTombe?.(z.p, 'beton'); } } else if (z.etat === 'chute') { if (z.t > 1.2) passer('libre'); }
    else if (z.etat === 'frappe') { const c = z.c; if (c) z.lacet += angle(Math.atan2(c.p.x - z.p.x, c.p.z - z.p.z) - z.lacet) * Math.min(1, dt * 7); if (!z.fait && z.t > .45) { z.fait = true; if (c && !c.mort && plat(c.p, z.p) < 1.6 && Math.abs(c.p.y - z.p.y) < 1.3) this.mordre(c, z); } if (z.t > .92) { passer('libre'); z.ta = .35; } }
    else this.chasser(z, dt, aller, passer);
  }
  chasser(z, dt, aller, passer) {
    const D = this.debout, P = D.length ? D : this.gens.filter(c => !c.mort); let c = null, d = 1e9; for (const o of P) { const q = plat(o.p, z.p) + Math.abs(o.p.y - z.p.y) * 2; if (q < d) { d = q; c = o; } } if (!c) return; z.c = c; const M = this.M;
    if (d < 1.2) { if (z.ta <= 0 && !c.z.terre) { z.fait = false; z.at = !z.at; passer('frappe'); } else z.lacet += angle(Math.atan2(c.p.x - z.p.x, c.p.z - z.p.z) - z.lacet) * Math.min(1, dt * 5); z.tb = 0; return; }
    z.tc = (z.tc || 0) - dt; if (z.tc <= 0 || !z.but) { z.tc = .12 + Math.random() * .06; const direct = d < 3.2 && Math.abs(c.p.y - z.p.y) < .4 && M.voit({ x: z.p.x, y: z.p.y + .5, z: z.p.z }, { x: c.p.x, y: c.p.y + .5, z: c.p.z }); z.but = direct ? { x: c.p.x, y: c.p.y, z: c.p.z } : this.flux.suite(z.p, 4) || { x: c.p.x, y: c.p.y, z: c.p.z }; }
    aller(z.but.x, z.but.z, d > 20 ? Math.min(VMAX, Math.max(z.vit, 2.6)) : z.vit); let px = 0, pz = 0; for (const o of this.L) { if (o === z || o.mort) continue; const x = z.p.x - o.p.x, y = z.p.z - o.p.z, q = Math.hypot(x, y); if (q < .72 && q > .001) { px += x / q * (.72 - q); pz += y / q * (.72 - q); } }
    const f = Math.min(1, dt * 5), nx = z.p.x + px * f, nz = z.p.z + pz * f, n = M.noeud(nx, z.p.y, nz, true); if (n >= 0) { const q = M.pos(n); if (Math.hypot(q.x - nx, q.z - nz) < .32) { z.p.x = nx; z.p.z = nz; } else { z.p.x += (q.x - z.p.x) * Math.min(1, dt * 6); z.p.z += (q.z - z.p.z) * Math.min(1, dt * 6); } z.p.y += (q.y - z.p.y) * Math.min(1, dt * 10); }
    z.tb += dt; if (z.tb > 5) { if (z.av && plat(z.av, z.p) < .6 && d > 2) { this.L.splice(this.L.indexOf(z), 1); this.rendre(z); this.reste++; this.J.coinces = (this.J.coinces || 0) + 1; } z.av = z.p.clone(); z.tb = 0; }
  }
  animer(z, dt) {
    const k = z.corps; if (!k) return; if (z.mort) { z.tm -= dt; if (z.tm < 1) z.dy = (z.dy || 0) - dt * .5; } else if (z.anim !== z.etat + (z.at ? 1 : 0) || z.etat === 'libre' || z.etat === 'arrive' || z.etat === 'passe') {
      const neuf = z.anim !== z.etat + (z.at ? 1 : 0); z.anim = z.etat + (z.at ? 1 : 0); if (z.etat === 'arrache') k.jouer('Arracher'); else if (z.etat === 'enjambe') k.jouer('Enjamber', { boucle: false, relance: neuf }); else if (z.etat === 'surgit') k.jouer('Surgir', { boucle: false, fondu: 0, relance: neuf }); else if (z.etat === 'chute') k.jouer('Chute', { boucle: false, fondu: .05, relance: neuf }); else if (z.etat === 'frappe') k.jouer(z.at ? 'Attaque' : 'Attaque2', { boucle: false, fondu: .12, relance: neuf }); else if (z.etat === 'tombe' || z.v < .15) k.jouer('Attente'); else if (z.v > 1.75) k.jouer('Course', { v: z.v / 3 }); else k.jouer('Marche', { v: Math.min(2.6, z.v / .67) }); }
    k.maj(z, dt, this.x.SO); z.tr = (z.tr || 3) - dt; if (!z.mort && z.tr < 0) { z.tr = alea(3, 9); this.rale(z.p); }
  }
  // ---------- boucle
  maj(dt) {
    const J = this.J, moi = this.x.moi(); this.t += dt; J.temps = 3600; if (moi) this.commandes(moi, dt); this.decor(dt); this.grenades(dt); for (const c of this.gens) if (c.z?.terre) { c.z.tT = Math.max(0, c.z.tT - dt); c.tBlesse = 0; c.pv = 1; }
    if (this.passif) for (const z of this.L) { const q = z.cib; if (q) { const f = Math.min(1, dt * 12); z.p.x += (q[0] - z.p.x) * f; z.p.y += (q[1] - z.p.y) * f; z.p.z += (q[2] - z.p.z) * f; z.lacet += angle(q[3] - z.lacet) * f; } } else this.regir(dt);
    for (const z of this.L) this.animer(z, dt); for (let i = this.morts.length - 1; i >= 0; i--) { const z = this.morts[i]; this.animer(z, dt); if (z.tm <= 0 || !z.corps) { this.rendre(z); this.morts.splice(i, 1); } }
  }
  regir(dt) {
    const J = this.J, D = this.debout; this.flux.maj(dt, (D.length ? D : this.gens.filter(c => !c.mort)).map(c => c.p));
    if (this.phase === 'pause') { this.tP -= dt; if (this.tP <= 0) { for (const c of this.gens) if (c.mort) { this.x.placer(c); if (c === this.x.moi()) document.querySelector('#mort').hidden = true; } this.dire({ o: 'mn', n: this.n + 1 }); this.reste = mancheNb(this.n, this.gens.length, this.d); this.tN = 1; } }
    else { this.tN -= dt; if (this.reste > 0 && this.tN <= 0 && this.L.length < MAXI) this.tN = this.naitre() ? Math.max(.55, 2.6 - this.n * .13) * alea(.7, 1.3) : .5; if (this.reste <= 0 && !this.L.length) { this.tP = 9; this.dire({ o: 'fm' }); } }
    for (const z of [...this.L]) this.vivre(z, dt);
    for (const c of this.gens) { const z = c.z; if (!z || c.mort) continue; if (z.terre) { if (z.tT <= 0) this.dire({ o: 'mo', e: J.gens.indexOf(c) }); continue; } const w = c.action ? this.peut(c) : null; if (w === 'reanimer') { z.pr += dt / (z.at.has('secours') ? 2 : 5); if (z.pr >= 1) { z.pr = 0; this.dire({ o: 'le', e: J.gens.indexOf(this.blesse(c)) }); } } else z.pr = 0; if (w === 'planche') { z.pp += dt / .9; if (z.pp >= 1) { z.pp = 0; const e = this.trou(c); e.k++; if (z.pl < 6) { z.pl++; this.gagner(c, 10); } this.dire({ o: 'pl', i: this.entrees.indexOf(e), p: 1 }); } } else z.pp = 0; }
    for (const e of this.E) if (e.genre === 'coffre' && e.etat) { e.t -= dt; if (e.t <= 0) { if (e.etat === 1) { e.etat = 2; e.t = 10; } else e.etat = 0; } }
    for (const b of [...this.B]) { b.t -= dt; const c = this.debout.find(o => Math.hypot(o.p.x - b.x, o.p.z - b.z) < 1.3 && Math.abs(o.p.y - b.y) < 1.4); if (c) this.dire({ o: 'mx' }); if (c || b.t <= 0) this.oterBonus(b); }
    if (!this.debout.length && !this.gens.some(c => !c.mort && c.z?.terre && c.z.sec)) this.x.finir();
  }
  commandes(c, dt) {
    const T = J_(this).touches, e = !!T.KeyE, g = !!T.KeyG; if (c.z && !c.mort) { if (c.z.terre) { T.KeyC = true; T.Space = T.ShiftLeft = false; } else { if (e && !this.avantE && !this.peut(c)) { const q = this.pres(c), o = this.offre(c, q); if (o && !o.non) { if (o.prix > c.z.cr) this.S.clic(300, .3); else this.demander({ o: 'a', i: q.i, s: q.genre === 'etabli' ? c.i : this.place(c) }); } } if (g && !this.avantG && c.z.gre > 0 && !c.recharge) { const v = c.regard(V()), p = c.yeux(V()).addScaledVector(v, .5); v.multiplyScalar(11).add(V(c.v.x, 2.2, c.v.z)); this.S.elan?.(); this.demander({ o: 'g', p: p.toArray().map(r2), v: v.toArray().map(r2) }); } } } this.avantE = e; this.avantG = g;
    if (this.ser) { this.tSer -= dt; const k = 1 - Math.max(0, this.tSer) / 1.35, C = this.R.camVue, a = Math.min(1, k * 3), b = Math.max(0, (k - .72) / .28), p = V(.10 - .13 * a, -.26 + .19 * a - .30 * b, -.36).applyQuaternion(C.quaternion).add(C.position); this.ser.position.copy(p); this.ser.quaternion.copy(C.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .3, 1.1 - .5 * a))); const L = this.ser.userData.L.dose; if (L) L.scale.y = 1 - .9 * borne((k - .4) / .3, 0, 1); if (this.tSer <= 0) { this.ser.removeFromParent(); this.ser = null; } }
  }
  grenades(dt) {
    for (const q of [...this.G]) { q.t -= dt; q.v.y -= 9.8 * dt; const l = q.v.length() * dt, d = q.v.clone().normalize(), h = l > 1e-4 ? this.M.rayon(q.p.x, q.p.y, q.p.z, d.x, d.y, d.z, l + .06) : null; if (h) { const n = V(h.n.x, h.n.y, h.n.z); q.p.addScaledVector(d, Math.max(0, h.t - .06)); q.v.addScaledVector(n, -2 * q.v.dot(n)).multiplyScalar(.42); if (q.v.length() > .8) this.S.impact?.(q.p, 'metal'); } else q.p.addScaledVector(q.v, dt); if (q.p.y < .05) { q.p.y = .05; q.v.y = Math.abs(q.v.y) * .3; const f = Math.exp(-dt * 3.4); q.v.x *= f; q.v.z *= f; } q.m.position.copy(q.p); q.m.rotation.x += q.v.length() * dt * 2; q.m.rotation.z += q.v.length() * dt;
      if (q.t <= 0) { this.G.splice(this.G.indexOf(q), 1); q.m.removeFromParent(); this.x.SE.eclater(q.p.clone()); if (!this.passif) for (const z of [...this.L]) { const a = z.p.distanceTo(q.p); if (a < 6) this.blesser(z, (380 + 45 * this.n) * (1 - a / 7.5), q.c, false, V(z.p.x, z.p.y + 1, z.p.z), V(z.p.x - q.p.x, .4, z.p.z - q.p.z).normalize(), false); } } }
  }
  // ---------- bonus et décor animé
  bonus(b) { const g = b.g = new THREE.Group(), m = b.m = objet('bidon', lumiereZ()), s = b.s = lueur(0x22c63c, 1.9, .16), a = lueur(0x5dff74, .8, .20); g.position.set(b.x, b.y, b.z); m.position.y = .45; s.position.y = a.position.y = .72; g.add(m, s, a); this.g.add(g); this.eclaire(m, g.position); return b; }
  oterBonus(b) { b.g.removeFromParent(); this.B = this.B.filter(x => x !== b); }
  decor(dt) {
    const t = this.t; for (const b of this.B) { b.m.rotation.y = t * 1.6; b.m.position.y = .45 + Math.sin(t * 2.4) * .06; b.s.material.opacity = .15 + Math.sin(t * 4) * .04; b.g.visible = b.t > 6 || Math.sin(t * 16) > -.3; }
    for (const e of this.entrees) e.P.forEach((p, i) => { p.visible = i < e.k; });
    for (const e of this.E) if (e.genre === 'coffre') {
      const ouvert = e.etat === 1 || e.etat === 2 ? 1 : 0; e.o = (e.o || 0) + (ouvert - (e.o || 0)) * Math.min(1, dt * 5); e.cv.rotation.x = -1.75 * e.o; e.lu.material.opacity = .5 * e.o; let id = null; if (e.etat === 1) { id = TIRAGE[Math.floor(t * (3 + 9 * borne(e.t / 3.2, 0, 1))) % TIRAGE.length]; if (id !== e.vu) this.S.clic(1500 + Math.random() * 500, .12, e.p); } else if (e.etat === 2) id = e.arme;
      if (id !== e.vu) { if (e.vm) e.vm.visible = false; e.vu = id; if (id) { e.ms ??= {}; const m = e.vm = e.ms[id] ??= (() => { const a = lumiereZ(), k = id === 'grenade' ? objet('grenade', a) : modeleArme(id, a); this.x.SO.maj(V(e.devant.x, 1.2, e.devant.z), a, .5); a.uAmb.value.multiplyScalar(2.2); this.g.add(k); return k; })(); m.visible = true; } else e.vm = null; } if (e.vm) { e.vm.position.set(e.p.x, 1.15 + .25 * e.o + (e.etat === 2 ? -.02 * (10 - e.t) : 0), e.p.z); e.vm.rotation.y = e.l + Math.sin(t) * .12; }
    } else if (e.pr) { e.t = Math.max(0, e.t - dt); e.pr.position.y = .95 - (e.t > 0 ? Math.abs(Math.sin(e.t * 7)) * .06 : 0); } else if (e.lu) e.lu.material.opacity = .20 + .03 * Math.sin(t * 7 + e.i) + (Math.sin(t * .9 + e.i * 2) > .985 ? -.12 : 0);
  }
  // ---------- sons originaux, calculés
  rale(p, f = 1) { const S = this.S; if (!S.c || S.muet || p.distanceTo(this.R.cam.position) > 26) return; const t = S.c.currentTime + .01, s = S.lieu(p, 2.4), b = alea(58, 92) * (f > 1 ? 1.25 : 1), d = alea(.5, 1.1); for (const [c, q, v] of [[430, 5, .5], [880, 7, .28], [2100, 5, .07]]) { const k = S.c.createBiquadFilter(); k.type = 'bandpass'; k.frequency.setValueAtTime(c * alea(.85, 1.15), t); k.frequency.linearRampToValueAtTime(c * alea(.6, .9), t + d); k.Q.value = q; k.connect(s); S.osc('sawtooth', b, t, .09, d, v * f, k, b * .72); S.osc('sawtooth', b * 1.51, t, .12, d * .9, v * .5 * f, k, b * .9); } S.souffle('bandpass', 620, 1.2, t, .10, d, .11 * f, s); }
  effort() { const S = this.S; if (!S.c || S.muet) return; const t = S.c.currentTime + .01, b = alea(112, 128); for (const [c, q, v] of [[520, 4, .30], [1050, 6, .13]]) { const k = S.c.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = c; k.Q.value = q; k.connect(S.g); for (let i = 0; i < 4; i++) S.osc('sawtooth', b * (1 - i * .06), t + i * .035, .006, .06, v, k, b * .7); } S.souffle('bandpass', 900, 1, t, .01, .16, .05, S.g); }
  appel() { const S = this.S; if (!S.c || S.muet) return; const t = S.c.currentTime + .05; for (const [f, d] of [[55, 0], [82.4, .02], [58.3, .9]]) S.osc('sawtooth', f, t + d, .5, 2.2, .06, S.g, f * .94); S.souffle('lowpass', 300, 1, t, .6, 2.2, .10, S.g); S.osc('triangle', 233, t + .2, .02, 2.6, .05, S.g, 231); }
  sonMk(p) { const S = this.S; if (!S.c || S.muet) return; const t = S.c.currentTime, s = p ? S.lieu(p, 4) : S.g, v = p ? .5 : .16; S.osc('sawtooth', 1500, t, .001, .11, v * .5, s, 170); S.osc('sine', 2300, t + .012, .001, .22, v * .35, s, 1250); S.osc('sine', 78, t, .001, .20, v, s, 38); }
  // ---------- affichage
  hud(c) {
    const h = this.h, z = c.z; if (!z) return; const q = (s, t) => { const e = h.querySelector(s); if (e._t !== t) e.innerHTML = e._t = t; return e; }; q('.cred b', String(z.cr)); if (this.cr0 !== null && z.cr !== this.cr0) { const e = h.querySelector('.cred em'), d = z.cr - this.cr0; e.textContent = (d > 0 ? '+' : '−') + Math.abs(d); e.className = ''; void e.offsetWidth; e.className = d > 0 ? 'plus' : 'moins'; } this.cr0 = z.cr;
    q('.prod', [...z.at].map(k => `<i style="--c:#${PRODUITS[k].c.toString(16).padStart(6, '0')}">${PRODUITS[k].nom}</i>`).join('')); q('.gre', z.gre ? `${this.x.touche('grenade')} : ${z.gre} grenade${z.gre > 1 ? 's' : ''}` : ''); const e = h.querySelector('.terre'), a = z.terre && !c.mort ? 1 - z.tT / AGONIE : -1; e.style.opacity = a < 0 ? 0 : borne(a * 1.5, 0, .62); if (a >= 0) e.style.background = `radial-gradient(ellipse at center, hsla(${Math.round(52 * (1 - a))} 90% 45% / ${(.15 + .55 * a).toFixed(2)}), hsla(${Math.round(48 * (1 - a))} 95% 30% / 1) 95%)`;
  }
  etat() { return `<b>Manche ${Math.max(1, this.n)}</b> ${this.phase === 'pause' ? (this.n ? 'Prépare-toi pour la suite' : 'Ils arrivent…') : `${this.L.length + Math.max(0, this.reste)} contaminés`}`; }
  reperes() { return [...this.gens.filter(c => c.z?.terre && !c.mort && c !== this.x.moi()).map(c => ({ x: c.p.x, y: c.p.y + 1.1, z: c.p.z, t: '+', c: 'dispute' })), ...this.B.map(b => ({ x: b.x, y: b.y + 1.3, z: b.z, t: 'M', c: 'e0' }))]; }
  get jetons() { const c = this.x.moi(); return [...this.E.map(e => ({ p: e.p, eq: 0 })), ...this.L.filter(z => c && plat(z.p, c.p) < 22).map(z => ({ p: z.p, eq: 1 }))]; }
  chrono() { return DIFF[this.r.niveau]?.nom || 'Normal'; }
  tableau() { const m = this.x.moi(); return `<table class="e0"><tr><th>Quai 13, manche ${this.n}</th><th>Abattus</th><th>Mises à terre</th><th>Crédits</th></tr>${[...this.gens].sort((a, b) => b.tues - a.tues).map(c => `<tr class="${c === m ? 'moi' : ''}"><td>${esc(c.nom)}</td><td>${c.tues}</td><td>${c.z?.chutes || 0}</td><td>${c.z?.cr ?? 0}</td></tr>`).join('')}</table>`; }
  // ---------- réseau : l'état complet part avec chaque image réseau
  ecrire() { return { n: this.n, r: this.reste, z: this.L.map(z => [z.id, ETATS.indexOf(z.etat), r2(z.p.x), r2(z.p.y + (z.dy || 0)), r2(z.p.z), r2(angle(z.lacet)), r2(z.v), z.at ? 1 : 0]), c: this.J.gens.map(c => (c.z ? [c.z.cr, r2(c.z.pr), r2(c.z.pp), r2(c.z.tT)] : 0)), k: this.entrees.map(e => e.k), o: this.E.filter(e => e.genre === 'coffre').map(e => [e.etat, r2(e.t), e.par ?? -1, TIRAGE.indexOf(e.arme)]), b: this.B.map(b => [b.id, r2(b.x), r2(b.y), r2(b.z), r2(b.t)]) }; }
  lire(o, loc, nb) {
    if (!o || !Array.isArray(o.z)) return; const A = x => (Array.isArray(x) ? x : []); this.n = nb(o.n) | 0; this.J.score[0] = this.n; this.reste = nb(o.r); const vus = new Set();
    for (const s of o.z.slice(0, MAXI)) { if (!Array.isArray(s)) continue; const [id, et, x, y, zz, l, v, at] = s.map(q => nb(q, 1e6)); vus.add(id); let z = this.L.find(q => q.id === id); if (!z) { z = { z: true, id, n: this.n, p: V(x, y, zz), lacet: l, dy: 0, recul: 0, tr: alea(1, 6), corps: this.prendre() }; this.L.push(z); } z.cib = [x, y, zz, l]; z.etat = ETATS[et] || 'libre'; z.v = v; z.at = !!at; } for (const z of [...this.L]) if (!vus.has(z.id)) { z.abs = (z.abs || 0) + 1; if (z.abs > 12) { this.L.splice(this.L.indexOf(z), 1); this.rendre(z); } } else z.abs = 0;
    A(o.c).forEach((s, i) => { const c = this.J.gens[i]; if (c?.z && Array.isArray(s)) { c.z.cr = nb(s[0], 1e6); c.z.pr = nb(s[1]); c.z.pp = nb(s[2]); if (c.z.terre) c.z.tT = nb(s[3]); } }); A(o.k).forEach((k, i) => { if (this.entrees[i]) this.entrees[i].k = borne(nb(k), 0, PLANCHES); }); const C = this.E.filter(e => e.genre === 'coffre'); A(o.o).forEach((s, i) => { if (C[i] && Array.isArray(s)) Object.assign(C[i], { etat: nb(s[0]), t: nb(s[1]), par: nb(s[2]), arme: TIRAGE[s[3]] || TIRAGE[0] }); });
    const B = A(o.b).filter(Array.isArray).slice(0, 4).map(s => s.map(q => nb(q, 1e6))); for (const b of [...this.B]) if (!B.some(s => s[0] === b.id)) this.oterBonus(b); for (const s of B) { const b = this.B.find(q => q.id === s[0]); if (b) b.t = s[4]; else this.B.push(this.bonus({ id: s[0], x: s[1], y: s[2], z: s[3], t: s[4] })); }
  }
  manche() { } mort() { } verifier() { } botAgit() { return false; }
  oter() { this.corps.forEach(k => k.oter()); this.ser?.removeFromParent(); this.R.scene.remove(this.g); this.g.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.dispose(); }); this.h.remove(); this.L = []; this.morts = []; }
}
const J_ = z => z.J;
