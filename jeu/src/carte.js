// Carte de joueur : pseudo, titre, emblème. Dessins et titres originaux.
import { SKINS, apercuSkin } from './armes.js';
export const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const t = (d, c, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, p = (d, c) => `<path d="${d}" fill="${c}"/>`, r = (x, y, n, c) => `<circle cx="${x}" cy="${y}" r="${n}" fill="${c}"/>`;
// a : couleur principale, b : seconde couleur. Dessin dans un carré de 64.
export const EMBLEMES = {
  vinyle: ['Vinyle', (a, b) => r(32, 32, 25, a) + [20, 16, 12].map(n => `<circle cx="32" cy="32" r="${n}" fill="none" stroke="#0007" stroke-width="1.6"/>`).join('') + r(32, 32, 8.5, b) + r(32, 32, 2, '#04090c')],
  onde: ['Onde', (a, b) => t('M6 22c9-13 17-13 26 0s17 13 26 0', a, 5) + t('M6 34c9-13 17-13 26 0s17 13 26 0', b, 5) + t('M6 46c9-13 17-13 26 0s17 13 26 0', a, 5)],
  coupure: ['Coupure', (a, b) => p('M36 5 14 36h14l-6 23 28-34H35z', a) + t('M8 54 56 10', b, 4)],
  facettes: ['Boule à facettes', (a, b) => t('M32 2v9', b, 3) + r(32, 35, 23, a) + t('M12 27h40M9 37h46M14 47h36M32 12v46M22 14c-8 14-8 28 0 42M42 14c8 14 8 28 0 42', '#0008', 2) + p('M36 21h6v5h-6zM22 29h7v6h-7zM42 39h6v6h-6z', b)],
  papillon: ['Papillon de nuit', (a, b) => p('M31 24C24 10 10 8 4 14c0 14 8 20 18 21-8 3-11 10-7 18 8 1 14-6 16-17zM33 24c7-14 21-16 27-10 0 14-8 20-18 21 8 3 11 10 7 18-8 1-14-6-16-17z', a) + r(16, 21, 4, b) + r(48, 21, 4, b) + t('M32 22v26M32 21l-6-10M32 21l6-10', b, 3)],
  renard: ['Renard', (a, b) => p('M8 8l14 10h20L56 8l-3 26-21 22-21-22z', a) + p('M11 34l14 2 7 20zM53 34l-14 2-7 20z', b) + p('M20 28l8 4-7 1zM44 28l-8 4 7 1zM29 50h6l-3 5z', '#04090c')],
  hibou: ['Hibou', (a, b) => p('M12 8l11 7h18l11-7v28c0 13-9 21-20 21S12 49 12 36z', a) + r(23, 28, 9, b) + r(41, 28, 9, b) + r(23, 28, 4, '#04090c') + r(41, 28, 4, '#04090c') + p('M32 33l5 7-5 6-5-6z', '#04090c')],
  requin: ['Aileron', (a, b) => p('M14 44C16 22 30 8 50 6c-8 10-8 24 0 38z', a) + t('M4 50c6-5 10-5 16 0s10 5 16 0 10-5 16 0 6 3 8 2', b, 5)],
  couronne: ['Couronne', (a, b) => p('M8 18l12 12L32 10l12 20 12-12-5 32H13z', a) + p('M13 44h38v7H13z', b) + r(8, 16, 4, b) + r(32, 9, 4, b) + r(56, 16, 4, b)],
  casque: ['Casque', (a, b) => t('M12 40V32a20 20 0 0 1 40 0v8', a, 6) + p('M6 36h12v20h-5a7 7 0 0 1-7-7zM46 36h12v13a7 7 0 0 1-7 7h-5z', b)],
  lune: ['Dernière heure', (a, b) => p('M40 6a27 27 0 1 0 17 40A23 23 0 0 1 40 6z', a) + p('M46 16l3 7 7 3-7 3-3 7-3-7-7-3 7-3z', b)],
  des: ['Coup de dé', (a, b) => `<rect x="10" y="10" width="44" height="44" rx="8" fill="${a}" transform="rotate(12 32 32)"/>` + r(21, 20, 4.5, b) + r(32, 32, 4.5, b) + r(43, 44, 4.5, b) + r(45, 24, 4.5, b) + r(19, 40, 4.5, b)],
  flamme: ['Piste en feu', (a, b) => p('M34 4c4 13 18 18 18 35a20 20 0 0 1-40 0c0-9 5-14 8-20 2 5 4 7 7 8 0-9 1-16 7-23z', a) + p('M33 30c2 7 9 9 9 17a10 10 0 0 1-20 0c0-5 3-7 5-10 1 2 2 3 3 3 0-4 1-7 3-10z', b)],
  verre: ['Dernier verre', (a, b) => p('M8 12h48L34 36v16h10v6H20v-6h10V36z', a) + p('M18 18h28L32 32z', b) + t('M40 20 50 4', b, 3)],
  cle: ['Clé des coulisses', (a, b) => `<circle cx="20" cy="22" r="12" fill="none" stroke="${a}" stroke-width="7"/>` + t('M29 31 54 56M44 46l7-7M37 39l5-5', b, 6)],
  oeil: ['Œil du videur', (a, b) => p('M2 32C14 12 50 12 62 32 50 52 14 52 2 32z', a) + r(32, 32, 12, '#04090c') + r(32, 32, 8, b) + r(35, 29, 2.5, '#fff')],
  ancre: ['Égaliseur', (a, b) => [[7, 24], [18, 40], [29, 50], [40, 32], [51, 18]].map(([x, h], i) => `<rect x="${x}" y="${57 - h}" width="8" height="${h}" fill="${i % 2 ? b : a}"/>`).join('')],
  loup: ['Loup de soirée', (a, b) => p('M4 20c10-4 20-2 28 4 8-6 18-8 28-4 0 14-6 24-15 24-6 0-9-4-13-9-4 5-7 9-13 9C10 44 4 34 4 20z', a) + p('M12 27c5-2 10 0 13 5-6 3-11 1-13-5zM52 27c-5-2-10 0-13 5 6 3 11 1 13-5z', '#04090c') + t('M54 18 61 5M50 17l3-11', b, 4)],
};
export const FORMES = { rond: ['Rond', 'circle(50%)'], losange: ['Losange', 'polygon(50% 0,100% 50%,50% 100%,0 50%)'], ecu: ['Écusson', 'polygon(0 0,100% 0,100% 62%,50% 100%,0 62%)'], ticket: ['Ticket', 'polygon(14% 0,86% 0,100% 14%,100% 86%,86% 100%,14% 100%,0 86%,0 14%)'], libre: ['Sans fond', 'none'] };
export const TITRES = ['Sur la liste', 'Dernier au vestiaire', 'Roi de la piste', 'Reine de la piste', 'Videur en chef', 'Résident du samedi', "Tireur de l'ombre", 'Des basses dans le sang', 'Toujours en retard', 'Premier au bar', 'Médaille de glissade', 'Carré VIP', 'Silence radio', 'Fin de soirée', 'Entré sans ticket', 'Coupure générale', 'Insomniaque', 'Maître du tempo', 'Danse avec les balles', 'Casse les facettes', 'Payé en cartouches', 'Personne derrière toi', 'La sortie est là-bas', 'Rappel !'];
export const FONDS = { nuit: 'Nuit', onde: 'Onde', piste: 'Piste', minuit: 'Minuit', vestiaire: 'Vestiaire', facettes: 'Facettes', givre: 'Givre', corail: 'Corail', or: 'Or' };
export const fondCarte = k => (k === 'nuit' || !SKINS[k] ? 'linear-gradient(100deg,#0b1a20,#15323a)' : apercuSkin(k).replace(/"/g, "'"));
export const CARTE = { pseudo: 'Joueur', titre: 'Sur la liste', embleme: 'vinyle', forme: 'rond', a: '#19e0d2', b: '#ff5a30', c: '#0d1c22', fond: 'nuit' };
const teinte = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
export function verifier(c = {}) { const k = { ...CARTE, ...c }; k.pseudo = String(k.pseudo).trim().slice(0, 16) || CARTE.pseudo; k.titre = String(k.titre).slice(0, 26); if (!EMBLEMES[k.embleme]) k.embleme = CARTE.embleme; if (!FORMES[k.forme]) k.forme = CARTE.forme; if (!FONDS[k.fond]) k.fond = CARTE.fond; for (const x of ['a', 'b', 'c']) k[x] = teinte(k[x], CARTE[x]); return k; }
export const embleme = (c, x = '') => `<i class="embleme ${x}"><s style="background:${c.forme === 'libre' ? 'none' : c.c};clip-path:${FORMES[c.forme][1]}"></s><svg viewBox="0 0 64 64" aria-hidden="true" ${c.forme === 'libre' ? 'class="grand"' : ''}>${EMBLEMES[c.embleme][1](c.a, c.b)}</svg></i>`;
export const passe = (c, x = '', note = '') => `<div class="passe ${x}"><div class="fd" style="background:${fondCarte(c.fond)}"></div>${embleme(c)}<div class="tx"><b>${esc(c.pseudo)}</b><span>${esc(c.titre)}</span></div>${note ? `<em>${esc(note)}</em>` : ''}</div>`;
// carte d'un bot : toujours la même pour un même nom
export function carteBot(nom) { let g = 7; for (const l of nom) g = (g * 31 + l.charCodeAt(0)) % 99991; const tire = l => l[(g = (g * 16807 + 11) % 2147483647) % l.length], C = ['#19e0d2', '#ff5a30', '#ffd25a', '#9b6bff', '#6dff5a', '#ff5ad8', '#e9f3f2', '#4fb7ff']; const a = tire(C); return verifier({ pseudo: nom, titre: tire(TITRES), embleme: tire(Object.keys(EMBLEMES)), forme: tire(Object.keys(FORMES)), a, b: tire(C.filter(x => x !== a)), c: tire(['#0d1c22', '#1d1030', '#2a120a', '#0a0c0e', '#10261c']), fond: tire(Object.keys(FONDS)) }); }
