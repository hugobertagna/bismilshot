// R&D : une équipe pose la bombe sur un des deux sites, l'autre l'en empêche. Une vie par manche, changement de camp à la moitié.
// L'hôte décide de tout ; les invités reçoivent l'état et l'affichent.
import * as THREE from 'three';
import { CARTES } from './cartes.js';
import { mallette, deroule } from './mallette.js';
import { ambiance } from './lumiere.js';
export const POSE = 4.6, DESAMORCE = 6.4, MECHE = 40, MANCHE = 120, RAYON = 2.8;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PH = ['portee', 'sol', 'posee', 'finie'], plat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const OR = new THREE.Color(1.1, .72, .16), ROUGE = new THREE.Color(1.5, .16, .05);
export class Demolition {
  constructor(R, M, r, o) {
    Object.assign(this, { R, M, r, o, jetons: [], t: 0, phase: 'portee', porteur: -1, p: V(), reste: MANCHE, meche: MECHE, prise: 0, qui: -1, att: 0, cible: 0, g: new THREE.Group() }); R.scene.add(this.g);
    this.lieux = CARTES[r.map].sites.map(([nom, x, y, z], i) => { const q = M.pos(M.noeud(x, y, z, true)), g = this.marque('AB'[i]); g.position.set(q.x, q.y + .02, q.z); this.g.add(g); return { nom, lettre: 'AB'[i], p: V(q.x, q.y, q.z), g, m: g.userData.m, s: g.userData.s }; });
    // aucune lumière ici : en allumer une en pleine partie oblige à recalculer toutes les matières, et le jeu se fige
    this.amb = ambiance(); this.m = mallette(this.amb); this.g.add(this.m); this.chauffe = 1; this.code = '0000'; this.tk = 0; this.sonde = 0; this.nt = 0;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.3, 'rgba(255,255,255,.3)'); d.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0xff3010, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.halo.scale.setScalar(.9); this.halo.position.set(0, .22, .10); this.m.add(this.halo); this.montrer();
  }
  // lettre peinte au sol, comme au pochoir
  marque(l) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 9; x.setLineDash([58, 22]); x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke(); x.font = '700 150px Bahnschrift, "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, 128, 138); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = Math.random() * .5; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 5, 1 + Math.random() * 3); } const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, color: OR.clone().multiplyScalar(.55), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.PlaneGeometry(RAYON * 2, RAYON * 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), m)); g.userData = { m, s: m }; return g; }
  get def() { return 1 - this.att; }
  get fini() { return this.phase === 'finie'; }
  // début de manche : un attaquant reçoit la bombe
  manche() { Object.assign(this, { code: this.passif ? this.code : String(Math.floor(Math.random() * 10000)).padStart(4, '0'), tk: 0, phase: 'portee', porteur: -1, reste: MANCHE, meche: MECHE, prise: 0, qui: -1, site: null, dit30: false, bip: 0 }); if (!this.passif) { this.att = this.o.attaquant(); const G = this.o.gens(), L = G.filter(c => c.eq === this.att && !c.parti); this.porteur = L.length ? G.indexOf(L[Math.floor(Math.random() * L.length)]) : -1; this.cible = Math.random() < .5 ? 0 : 1; } this.montrer(); }
  montrer() { const v = this.phase === 'sol' || this.phase === 'posee'; this.m.visible = v || this.chauffe > 0; if (v) this.m.position.copy(this.p); else if (this.chauffe > 0) this.m.position.set(0, -60, 0); if (v) { this.m.userData.ouvrir(this.phase === 'posee' ? 1 : 0); this.o.lum?.(V(this.p.x, this.p.y + .5, this.p.z), this.amb); } this.lieux.forEach(z => { z.g.visible = !this.eteint; }); }
  sites(p) { return this.lieux.find(z => plat(z.p, p) < RAYON && Math.abs(z.p.y - p.y) < 1.6) || null; }
  // ce que ce joueur peut faire ici, maintenant
  peut(c) { if (c.mort || this.fini) return null; const i = this.o.gens().indexOf(c); if (this.phase === 'portee' && i === this.porteur) return this.sites(c.p) ? 'poser' : null; return this.phase === 'posee' && c.eq === this.def && plat(c.p, this.p) < 1.7 && Math.abs(c.p.y - this.p.y) < 1.4 ? 'desamorcer' : null; }
  // ce que montrent les mains du joueur : geste en cours, avancement et code
  tache(c) { const w = this.peut(c); return w && c.action && this.o.gens()[this.qui] === c && !this.fini ? { mode: w, k: this.tk, code: this.code } : null; }
  tomber(p) { this.phase = 'sol'; this.porteur = -1; this.p.copy(p); this.evenement('sol'); }
  // hôte : change l'état ; tout le monde : dit et montre ce qui vient d'arriver
  evenement(e) { this.montrer(); this.o.evenement(e, this); if (!this.passif) this.o.replanifier(); }
  maj(dt, gens) {
    this.t += dt; if (!this.passif && !this.fini) this.regler(dt, gens); else if (this.passif && !this.fini) { if (this.phase === 'posee') this.meche = Math.max(0, this.meche - dt); else this.reste = Math.max(0, this.reste - dt); }
    if (this.phase !== 'posee' && !this.dit30 && this.reste < 30 && this.reste > 28) { this.dit30 = true; this.o.annonce('30 secondes'); }
    // la mallette est dessinée une première fois sous la map, pendant le décompte : rien à préparer quand elle sort
    if (this.chauffe > 0) { this.m.traverse(o => { o.frustumCulled = false; }); this.o.chauffer?.(true); this.chauffe -= dt; if (this.chauffe <= 0) { this.o.chauffer?.(false); this.m.traverse(o => { o.frustumCulled = true; }); this.montrer(); } }
    const U = this.m.userData, G = this.o.gens(), a = G[this.qui], moi = this.o.moi(), agit = a && a.action && !this.fini, mode = this.phase === 'posee' ? 'desamorcer' : 'poser'; this.tk = agit ? Math.min(1, Math.max(this.tk + dt / (mode === 'poser' ? POSE : DESAMORCE), this.prise - .02)) : 0;
    const D = agit ? deroule(mode, this.tk, this.code) : null; if (D) { if (D.n > this.nt || (D.valide && !this.val)) this.o.touche?.(a === moi ? null : a.p, D.valide); this.nt = D.n; this.val = D.valide; } else { this.nt = 0; this.val = false; }
    if (this.phase === 'portee' && this.chauffe <= 0) { const v = !!D && a !== moi; this.m.visible = v; if (v) { this.m.position.set(a.p.x + Math.sin(a.lacet) * .62, a.p.y, a.p.z + Math.cos(a.lacet) * .62); this.m.rotation.y = a.lacet; U.ouvrir(D.ouvert); U.ecran(D.texte, D.petit, D.vert); U.enfoncer(D.touche, D.appui); this.sonde -= dt; if (this.sonde < 0) { this.sonde = .4; this.o.lum?.(V(a.p.x, a.p.y + .5, a.p.z), this.amb); } } }
    if (this.phase === 'posee') { this.m.visible = !(D && a === moi); if (D) { U.ecran(D.texte, D.petit, D.vert); U.enfoncer(D.touche, D.appui); } else { const s = Math.ceil(this.meche); U.ecran('0:' + String(s).padStart(2, '0'), this.o.connait?.() ? 'CODE ' + this.code : 'ARMÉ'); U.enfoncer(null, 0); } this.bip -= dt; if (this.bip <= 0) { this.bip = this.meche > 20 ? 1 : this.meche > 10 ? .5 : this.meche > 4 ? .25 : .12; this.o.bip(this.p, this.meche); this.fl = 1; } } this.fl = (this.fl || 0) * Math.exp(-dt * 9); this.halo.material.opacity = this.phase === 'posee' ? this.fl * .8 : 0; U.voyant.color.setRGB(.35 + 2.6 * this.fl, .04, .02);
  }
  regler(dt, gens) {
    const pt = gens[this.porteur]; if (this.phase === 'portee' && (!pt || pt.parti)) { const c = gens.find(c => c.eq === this.att && !c.mort && !c.parti); if (pt?.parti) this.tomber(pt.p); else if (c) this.porteur = gens.indexOf(c); }
    if (this.phase === 'sol') { const c = gens.find(c => c.eq === this.att && !c.mort && !c.parti && plat(c.p, this.p) < 1.2 && Math.abs(c.p.y - this.p.y) < 1.4); if (c) { this.phase = 'portee'; this.porteur = gens.indexOf(c); this.evenement('prise'); } }
    const ok = c => c && c.action && c.ausol && Math.hypot(c.v.x, c.v.z) < .9 && this.peut(c); let a = gens[this.qui]; if (!ok(a)) a = gens.find(ok); const i = a ? gens.indexOf(a) : -1; if (i !== this.qui) this.prise = 0; this.qui = i;
    if (a) { this.prise += dt / (this.phase === 'posee' ? DESAMORCE : POSE); if (this.prise >= 1) { this.prise = 0; this.qui = -1; if (this.phase === 'portee') { this.site = this.sites(a.p); this.phase = 'posee'; this.poseur = i; this.p.set(a.p.x + Math.sin(a.lacet) * .62, a.p.y, a.p.z + Math.cos(a.lacet) * .62); this.m.rotation.y = a.lacet; this.meche = MECHE; this.porteur = -1; this.evenement('posee'); } else { this.gagner(this.def, 'desamorcee', a); return; } } }
    if (this.phase === 'posee') { if ((this.meche -= dt) <= 0) { this.gagner(this.att, 'explose'); return; } } else if ((this.reste -= dt) <= 0 && this.prise <= 0) { this.gagner(this.def, 'temps'); return; } this.verifier(gens);
  }
  gagner(q, motif, c) { if (this.fini) return; const p = this.p.clone(); this.phase = 'finie'; if (motif === 'explose') { this.montrer(); this.o.exploser(p, this.poseur); } else this.montrer(); this.o.evenement(motif, this, c); this.o.finManche(q, motif); }
  mort(e) { if (this.passif || this.fini) return; if (this.phase === 'portee' && this.o.gens().indexOf(e) === this.porteur) this.tomber(e.p); }
  verifier(gens = this.o.gens()) { if (this.passif || this.fini) return; const vie = q => gens.some(c => c.eq === q && !c.mort && !c.parti); if (!vie(this.def)) this.gagner(this.att, 'elimines'); else if (!vie(this.att) && this.phase !== 'posee') this.gagner(this.def, 'elimines'); }
  ecrire() { const a = x => Math.round(x * 100) / 100; return { d: [PH.indexOf(this.phase), this.porteur, a(this.p.x), a(this.p.y), a(this.p.z), a(this.reste), a(this.meche), a(this.prise), this.qui, this.att, this.site ? this.lieux.indexOf(this.site) : -1, a(this.m.rotation.y), this.code] }; }
  lire(o, loc, nb) {
    const d = o.d; if (!Array.isArray(d) || this.fini) return; const ph = PH[d[0]] || 'portee', av = this.phase; this.porteur = nb(d[1]) | 0; this.p.set(nb(d[2]), nb(d[3]), nb(d[4])); if (Math.abs(this.reste - nb(d[5])) > .4) this.reste = nb(d[5]); if (Math.abs(this.meche - nb(d[6])) > .4) this.meche = nb(d[6]); this.prise = nb(d[7], 1); this.qui = nb(d[8]) | 0; this.att = loc(d[9] === 1 ? 1 : 0); this.site = this.lieux[d[10]] || null; this.m.rotation.y = nb(d[11]); if (/^\d{4}$/.test(d[12])) this.code = d[12];
    if (ph !== av && ph !== 'finie') { this.phase = ph; this.evenement(ph === 'portee' ? 'prise' : ph); }
  }
  // ------------------------------------------------ bots
  autour(p, a, b) { const t = Math.random() * 6.283, d = a + Math.random() * (b - a), n = this.M.noeud(p.x + Math.cos(t) * d, p.y, p.z + Math.sin(t) * d, true); return n < 0 ? p : this.M.pos(n); }
  but(c) {
    if (this.fini) return null; const G = this.o.gens(), i = G.indexOf(c), Z = this.lieux, pres = q => { let m = null, d = 1e9; for (const x of G) if (x.eq === q && !x.mort && !x.parti && x.bot && !x.distant) { const k = x.p.distanceTo(this.p); if (k < d) { d = k; m = x; } } return m; };
    if (c.eq === this.att) { if (this.phase === 'portee') return i === this.porteur ? this.autour(Z[this.cible].p, 0, 1.4) : Math.random() < .78 ? this.autour(Z[this.cible].p, 2, 9) : this.autour(Z[1 - this.cible].p, 3, 10); if (this.phase === 'sol') return pres(this.att) === c ? this.p : this.autour(this.p, 2, 7); return this.autour(this.p, 3, 9); }
    if (this.phase === 'posee') return pres(this.def) === c ? this.autour(this.p, 0, .5) : this.autour(this.p, 1.5, 6); return this.autour(Z[(i + (Math.random() < .2 ? 1 : 0)) % 2].p, 1.5, 9);
  }
  botAgit(c) { const w = this.peut(c), I = c.ia; if (!w || c.recharge) return false; const calme = !I.voit && I.tVu > .7; return calme || (this.prise > .8 && this.o.gens()[this.qui] === c); }
  // ------------------------------------------------ affichage
  consigne() { return this.att === 0 ? 'Tu attaques : pose la bombe en A ou en B' : 'Tu défends : protège A et B'; }
  reperes() { const att = this.att === 0, L = this.eteint ? [] : this.phase === 'posee' ? [] : this.lieux.map(z => ({ x: z.p.x, y: z.p.y + 1.7, z: z.p.z, t: z.lettre, c: att ? 'e1' : 'e0' })), G = this.o.gens(), p = G[this.porteur]; if (this.phase === 'posee') L.push({ x: this.p.x, y: this.p.y + .9, z: this.p.z, t: this.site?.lettre || '◆', c: 'dispute' }); else if (this.phase === 'sol' && att) L.push({ x: this.p.x, y: this.p.y + .9, z: this.p.z, t: '◆', c: 'dispute' }); else if (this.phase === 'portee' && att && p && p.bot) L.push({ x: p.p.x, y: p.p.y + 2.55, z: p.p.z, t: '◆', c: 'dispute' }); return L; }
  chrono() { const s = Math.max(0, Math.ceil(this.phase === 'posee' ? this.meche : this.reste)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  etat() { const G = this.o.gens(), n = q => G.filter(c => c.eq === q && !c.parti).map(c => `<u class="${c.mort ? 'ko' : ''}"></u>`).join(''), moi = this.o.moi(), t = this.phase === 'posee' ? `<span class="dispute">Bombe posée en ${this.site?.lettre || '?'}</span>` : moi && G.indexOf(moi) === this.porteur ? '<span class="dispute">Tu portes la bombe</span>' : this.att === 0 ? (this.phase === 'sol' ? '<span class="dispute">Bombe au sol</span>' : 'Attaque') : 'Défense'; return `<span class="vies e0">${n(0)}</span>${t}<span class="vies e1">${n(1)}</span>`; }
  oter() { this.R.scene.remove(this.g); this.g.traverse(o => { if (!o.isSprite) o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
}
