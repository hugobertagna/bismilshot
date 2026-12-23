// Modes de jeu : règles, objectifs posés sur la map et consignes des bots.
import * as THREE from 'three';
import { CARTES } from './cartes.js';

const i = d => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
// cible(n) : score à atteindre avec n joueurs par équipe. min : joueurs au total.
export const GM = {
  equipe: { nom: "Guerre d'équipes", texte: "Élimine l'équipe d'en face. Une élimination, un point.", cible: n => ({ 1: 8, 2: 14, 3: 20, 4: 26, 5: 32 }[n]), choix: [5, 8, 14, 20, 30, 50], unite: 'éliminations', duree: 8, camps: true, min: 2, ico: i('<path d="M8 34l12-12M8 14l12 12M40 34L28 22M40 14L28 26M6 30l6 6M42 30l-6 6"/>') },
  solo: { nom: 'Seul contre tous', texte: "1v1v1 et plus : pas d'équipe, tout le monde est contre toi.", cible: () => 10, choix: [5, 10, 15, 20], unite: 'éliminations', duree: 8, min: 3, ico: i('<circle cx="24" cy="24" r="5"/><path d="M24 5v9M24 34v9M5 24h9M34 24h9M11 11l5 5M32 32l5 5M37 11l-5 5M16 32l-5 5"/>') },
  zone: { nom: 'Zone chaude', texte: 'Une seule zone à tenir. Elle change de place toutes les 45 secondes.', cible: () => 100, choix: [50, 100, 200], unite: 'secondes tenues', duree: 8, min: 2, ico: i('<path d="M24 6l15 9v18l-15 9-15-9V15z"/><path d="M24 17v8l6 4"/>') },
  secteurs: { nom: 'Trois secteurs', texte: 'Prends A, B et C. Plus tu en tiens, plus ton score monte vite.', cible: () => 100, choix: [50, 100, 200], unite: 'points', duree: 10, min: 2, ico: i('<path d="M6 38V22h9v16M20 38V10h9v28M34 38V26h9v12M4 38h40"/>') },
  jetons: { nom: 'Jetons', texte: "Chaque joueur éliminé lâche un jeton. Ramasse ceux d'en face pour marquer, ceux des tiens pour les bloquer.", cible: n => 4 + n * 4, choix: [5, 8, 12, 16, 25], unite: 'jetons', duree: 8, min: 2, ico: i('<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><path d="M24 7v6M24 35v6M7 24h6M35 24h6"/>') },
  rd: { nom: 'R&D', texte: 'Une équipe pose la bombe en A ou en B, l’autre l’en empêche. Une seule vie par manche, et on change de camp.', cible: () => 4, choix: [2, 3, 4, 6], unite: 'manches', duree: 60, camps: true, min: 2, ico: i('<rect x="8" y="18" width="32" height="20"/><path d="M17 18v-5h14v5M8 28h11M29 28h11"/><circle cx="24" cy="28" r="5"/>') },
  rounds: { nom: 'Sans retour', texte: 'Une seule vie par manche. La dernière équipe debout remporte la manche.', cible: () => 4, choix: [2, 4, 6, 8], unite: 'manches', duree: 15, camps: true, min: 2, ico: i('<path d="M14 6h20M14 42h20M16 6c0 10 16 12 16 18S16 32 16 42M32 6c0 10-16 12-16 18"/>') },
};
export const NOMS_GM = Object.keys(GM);
// le mode zombie se lance à part : il n'est ni voté ni mélangé aux autres
Object.defineProperty(GM, 'zombie', { enumerable: false, value: { nom: 'Zombie', texte: 'Tenez Quai 13 le plus longtemps possible, manche après manche.', cible: () => 1, choix: [1, 1], unite: 'manches', duree: 60, min: 1, ico: i('<path d="M10 22a14 14 0 0 1 28 0v9l-6 3v6H16v-6l-6-3z"/><circle cx="18.5" cy="24" r="3"/><circle cx="29.500" cy="24" r="3"/><path d="M24 30v3"/>') } });
// modes à une vie par manche
export const parManches = r => r?.mode === 'rounds' || r?.mode === 'rd' || r?.mode === 'zombie';
export const nomMode = r => r.stand ? 'Entraînement' : GM[r.mode].nom + (r.hard ? ' hardcore' : '');
export const partage = n => [Math.ceil(n / 2), Math.floor(n / 2)];
export const format = (n, mode) => mode === 'solo' ? Array(n).fill(1).join('v') : partage(n).join('v');
export function regles(mode, map, n, o = {}) { const [moi, eux] = partage(n), g = GM[mode]; return { mode, map, moi, eux, hard: false, nuit: false, cible: g.cible(moi), duree: g.duree, niveau: 'normal', armes: 'toutes', retour: 4, camps: !!g.camps, tete: false, ...o }; }

const NEUTRE = new THREE.Color(.75, .75, .7), ALLIE = new THREE.Color(.07, .95, .86), ENNEMI = new THREE.Color(1.1, .22, .07), DISPUTE = new THREE.Color(1.1, .8, .15), RAYON = 3;
let voile, formes;
function dessin() { if (voile) return; const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(1, 'rgba(255,255,255,.62)'); g.fillStyle = d; g.fillRect(0, 0, 4, 64); voile = new THREE.CanvasTexture(c); formes = { mur: new THREE.CylinderGeometry(RAYON, RAYON, 1.15, 56, 1, true).translate(0, .6, 0), sol: new THREE.RingGeometry(RAYON - .13, RAYON, 56).rotateX(-Math.PI / 2), jeton: new THREE.CylinderGeometry(.17, .17, .035, 24).rotateX(Math.PI / 2) }; }
export class Objectifs {
  constructor(R, M, r, outils) {
    dessin(); Object.assign(this, { R, M, r, o: outils, zones: [], jetons: [], t: 0, iz: 0, reste: 45, g: new THREE.Group() }); R.scene.add(this.g); const C = CARTES[r.map];
    if (r.mode === 'zone') this.lieux = C.chaude.map(k => this.poser(k)); if (r.mode === 'secteurs') this.lieux = C.secteurs.map((k, n) => this.poser(k, 'ABC'[n])); this.manche();
  }
  poser(k, lettre) {
    const [nom, x, y, z] = CARTES[this.r.map].zones[k], q = this.M.pos(this.M.noeud(x, y, z, true)), m = new THREE.MeshBasicMaterial({ map: voile, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), s = new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, fog: false }), g = new THREE.Group(); g.add(new THREE.Mesh(formes.mur, m), new THREE.Mesh(formes.sol, s)); g.position.set(q.x, q.y + .03, q.z); this.g.add(g); return { nom, lettre, p: q, g, m, s, eq: -1, prise: 0, par: -1 };
  }
  // tout remettre à zéro au début d'une manche
  manche() { this.lieux?.forEach(z => { z.eq = z.par = -1; z.prise = 0; }); this.iz = 0; this.reste = 45; this.t = 0; for (const j of this.jetons) this.g.remove(j.m); this.jetons = []; this.montrer(); }
  montrer() { this.zones = this.r.mode === 'zone' ? [this.lieux[this.iz]] : this.lieux || []; this.lieux?.forEach(z => { z.g.visible = this.zones.includes(z); }); }
  dedans(z, c) { return !c.mort && Math.abs(c.p.y - z.p.y) < 1.9 && Math.hypot(c.p.x - z.p.x, c.p.z - z.p.z) < RAYON; }
  maj(dt, gens) {
    this.t += dt; const r = this.r, seul = !this.passif; if (this.passif) this.reste -= dt; if (seul && r.mode === 'zone' && (this.reste -= dt) <= 0) { this.iz = (this.iz + 1) % this.lieux.length; this.reste = 45; this.lieux[this.iz].eq = -1; this.montrer(); this.o.annonce('Zone : ' + this.lieux[this.iz].nom); this.o.replanifier(); }
    for (const z of this.zones) {
      const n = [0, 0]; if (seul) { for (const c of gens) if (this.dedans(z, c)) n[c.eq]++; z.dispute = n[0] > 0 && n[1] > 0; const q = z.dispute ? -1 : n[0] ? 0 : n[1] ? 1 : -1;
      if (r.mode === 'zone') { z.eq = q; if (q >= 0) { z.cumul = (z.cumul || 0) + dt; if (z.cumul >= 1) { z.cumul -= 1; this.o.marquer(q, 1); } } }
      else { if (q >= 0 && q !== z.eq) { if (z.par !== q) { z.par = q; z.prise = 0; } z.prise += dt * (.16 + .05 * n[q]); if (z.prise >= 1) { z.eq = q; z.prise = 0; z.par = -1; z.cumul = 0; this.o.annonce(q ? `Secteur ${z.lettre} perdu` : `Secteur ${z.lettre} pris`, q); } } else if (q === z.eq || q < 0 && !z.dispute) z.prise = Math.max(0, z.prise - dt * .25); if (z.eq >= 0) { z.cumul = (z.cumul || 0) + dt; if (z.cumul >= 3) { z.cumul -= 3; this.o.marquer(z.eq, 1); } } } }
      const C = z.dispute ? DISPUTE : z.eq === 0 ? ALLIE : z.eq === 1 ? ENNEMI : NEUTRE; z.m.color.copy(C); z.s.color.copy(C); z.m.opacity = .5 + .12 * Math.sin(this.t * 3);
    }
    for (const j of [...this.jetons]) { j.t -= dt; j.m.rotation.y += dt * 2.6; j.m.position.y = j.p.y + .55 + Math.sin(this.t * 3 + j.p.x) * .06; if (!seul) continue; const c = gens.find(c => !c.mort && Math.abs(c.p.y - j.p.y) < 1.4 && Math.hypot(c.p.x - j.p.x, c.p.z - j.p.z) < 1.05); if (!c && j.t > 0) continue; this.g.remove(j.m); j.m.material.dispose(); this.jetons.splice(this.jetons.indexOf(j), 1); if (c) this.o.jeton(c, c.eq !== j.eq); }
  }
  mort(e) { if (this.r.mode === 'jetons' && !this.passif) this.creer(this.nj = (this.nj || 0) + 1, e.eq, e.p); }
  creer(n, eq, p) { const m = new THREE.Mesh(formes.jeton, new THREE.MeshBasicMaterial({ color: eq ? ENNEMI : ALLIE, fog: false })); m.position.copy(p); this.g.add(m); this.jetons.push({ m, n, eq, t: 30, p: p.clone() }); }
  // état envoyé aux autres joueurs, et relu chez eux (loc : numéro d'équipe vu de leur côté)
  ecrire() { const a = x => Math.round(x * 100) / 100; return { z: this.lieux?.map(z => [z.eq, a(z.prise), z.par, z.dispute ? 1 : 0]), i: this.iz, r: a(this.reste), j: this.jetons.map(j => [j.n, j.eq, a(j.p.x), a(j.p.y), a(j.p.z)]) }; }
  lire(o, loc, nb) {
    if (this.lieux && Array.isArray(o.z)) { const i = Math.min(this.lieux.length - 1, Math.max(0, nb(o.i) | 0)); if (this.r.mode === 'zone' && i !== this.iz) { this.iz = i; this.montrer(); this.o.annonce('Zone : ' + this.lieux[i].nom); } this.reste = nb(o.r); this.lieux.forEach((z, k) => { const s = o.z[k]; if (!Array.isArray(s)) return; const q = s[0] === 0 || s[0] === 1 ? loc(s[0]) : -1; if (this.r.mode === 'secteurs' && q !== z.eq && q >= 0) this.o.annonce(q ? `Secteur ${z.lettre} perdu` : `Secteur ${z.lettre} pris`); z.eq = q; z.prise = nb(s[1], 1); z.dispute = !!s[3]; }); }
    if (this.r.mode === 'jetons' && Array.isArray(o.j)) { const L = o.j.slice(0, 60).filter(Array.isArray), ids = new Set(L.map(s => s[0])); for (const j of [...this.jetons]) if (!ids.has(j.n)) { this.g.remove(j.m); j.m.material.dispose(); this.jetons.splice(this.jetons.indexOf(j), 1); } for (const s of L) if (!this.jetons.some(j => j.n === s[0])) this.creer(s[0], loc(s[1] ? 1 : 0), new THREE.Vector3(nb(s[2]), nb(s[3]), nb(s[4]))); }
  }
  // où un bot doit aller : null = chasser comme d'habitude
  but(c) {
    const autour = p => { const a = Math.random() * 6.283, d = Math.random() * (RAYON - .8), n = this.M.noeud(p.x + Math.cos(a) * d, p.y, p.z + Math.sin(a) * d, true); return n < 0 ? p : this.M.pos(n); };
    if (this.r.mode === 'zone') return Math.random() < .82 ? autour(this.zones[0].p) : null;
    if (this.r.mode === 'secteurs') { const L = this.zones.filter(z => z.eq !== c.eq); if (!L.length || Math.random() < .15) return null; L.sort((a, b) => c.p.distanceTo(a.p) - c.p.distanceTo(b.p)); return autour(L[Math.random() < .7 ? 0 : Math.floor(Math.random() * L.length)].p); }
    if (this.r.mode === 'jetons') { let m = null, d = 20; for (const j of this.jetons) { const k = c.p.distanceTo(j.p); if (k < d) { d = k; m = j; } } return m && m.p; } return null;
  }
  // repères affichés à l'écran
  reperes() { const L = this.zones.map((z, n) => ({ x: z.p.x, y: z.p.y + 1.9, z: z.p.z, t: z.lettre || '◆', c: z.dispute ? 'dispute' : z.eq === 0 ? 'e0' : z.eq === 1 ? 'e1' : '', v: z.prise })); return L; }
  etat() { if (this.r.mode === 'zone') { const z = this.zones[0]; return `<span class="${z.dispute ? 'dispute' : z.eq === 0 ? 'e0' : z.eq === 1 ? 'e1' : ''}">${z.nom} ${z.dispute ? 'disputée' : ''}</span> ${Math.ceil(this.reste)} s`; } if (this.r.mode === 'secteurs') return this.zones.map(z => `<i class="${z.dispute ? 'dispute' : z.eq === 0 ? 'e0' : z.eq === 1 ? 'e1' : ''}">${z.lettre}</i>`).join(''); return ''; }
  oter() { this.R.scene.remove(this.g); this.lieux?.forEach(z => { z.m.dispose(); z.s.dispose(); }); this.jetons.forEach(j => j.m.material.dispose()); }
}
