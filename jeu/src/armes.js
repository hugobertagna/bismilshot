// Arsenal original de BismilShot : statistiques, atouts et skins.
import * as THREE from 'three';

// disp : dispersion en degrés. recul : degrés par tir. chute : [début, fin, dégâts restants]. mire : [œil, guidon] dans le repère de l'arme (x avant, y haut).
export const ARMES = {
  nocturne: { perce: 1, nom: 'Carabine M4', type: "Fusil d'assaut", place: 0, auto: true, cadence: .1, chargeur: 30, reserve: 150, degats: { tete: 31, corps: 20, jambes: 17 }, chute: [22, 40, .8], disp: { hanche: 1.8, vise: .24, mouv: 1.1, chauffe: 1.1 }, recul: [.70, .46], visee: .17, zoom: 1.28, mob: 1, rech: 1, canon: .491, mire: [[-.285, .0623, 0], [.264, .0623, 0]], champ: 37, son: { voix: 'm4' }, bot: { pres: 4.5, loin: 15, rafale: [3, 8], pause: [.14, .42] }, texte: 'Équilibrée, efficace à toutes les distances.' },
  guepe: { nom: 'Guêpe K-5', type: 'Mitraillette', place: 0, auto: true, cadence: .0706, chargeur: 32, reserve: 192, degats: { tete: 22, corps: 15, jambes: 12 }, chute: [11, 26, .55], disp: { hanche: 1.4, vise: .42, mouv: .6, chauffe: 1.3 }, recul: [.46, .50], visee: .12, zoom: 1.25, mob: 1.07, rech: 1.18, canon: .304, mire: [[-.20, .0668, 0], [.112, .0665, 0]], son: { h: 1.35, d: .75, v: .8, voix: 'smg' }, bot: { pres: 2.5, loin: 8, rafale: [6, 14], pause: [.12, .3] }, texte: 'Très rapide et mobile, redoutable de près.' },
  tonnerre: { perce: 1, nom: 'Tonnerre S-8', type: 'Fusil à pompe', place: 0, auto: false, cadence: .62, chargeur: 8, reserve: 40, plombs: 9, degats: { tete: 14, corps: 11, jambes: 9 }, chute: [6, 17, .22], disp: { hanche: 3.4, vise: 2.5, mouv: .5, chauffe: .3 }, recul: [3.0, .85], visee: .19, zoom: 1.15, mob: .98, rech: 1.05, canon: .625, mire: [[-.20, .0310, 0], [.518, .0295, 0]], son: { h: .62, d: 1.7, v: 1.2, voix: 'pompe' }, bot: { pres: 1.8, loin: 5, rafale: [1, 2], pause: [.1, .35] }, texte: 'Neuf plombs par tir. Deux tirs de près, un seul si tu touches la tête.' },
  silence: { perce: 6, nom: 'Foudre L-12', type: 'Fusil de précision', place: 0, auto: false, cadence: 1.3, chargeur: 5, reserve: 30, degats: { tete: 260, corps: 160, jambes: 70 }, chute: [60, 80, .95], disp: { hanche: 6, vise: .03, mouv: 1.4, chauffe: 0 }, recul: [3.8, .7], visee: .26, zoom: 4.2, lunette: true, verrou: true, mob: .92, rech: .95, canon: .677, mire: [[-.22, .0646, 0], [.2, .0646, 0]], son: { lourd: true, voix: 'sniper' }, bot: { pres: 9, loin: 26, rafale: [1, 1], pause: [.3, .7] }, texte: 'Une balle suffit, sauf dans les jambes. La culasse te sort de la visée après chaque tir.' },
  ak47_or: { perce: 1, nom: 'AK-74', type: "Fusil d'assaut", place: 0, auto: true, cadence: .1, chargeur: 30, reserve: 120, degats: { tete: 37, corps: 24, jambes: 20 }, chute: [25, 45, .85], disp: { hanche: 2.2, vise: .30, mouv: 1.4, chauffe: 1.6 }, recul: [1.08, .74], visee: .20, zoom: 1.35, mob: .96, rech: .96, canon: .579, mire: [[-.20, .0385, 0], [.48, .0412, 0]], son: { h: .82, d: 1.15, v: 1.05, voix: 'ak' }, bot: { pres: 5, loin: 16, rafale: [2, 5], pause: [.2, .5] }, texte: 'Frappe fort, recule fort.' },
  eclipse: { nom: 'Éclipse P-4', type: 'Pistolet', place: 1, poing: true, auto: false, cadence: .15, chargeur: 12, reserve: 60, degats: { tete: 38, corps: 24, jambes: 20 }, chute: [14, 32, .65], disp: { hanche: 1.25, vise: .28, mouv: .6, chauffe: 1.5 }, recul: [1.28, .45], visee: .10, zoom: 1.2, mob: 1.1, rech: 1, canon: .100, mire: [[-.44, .0462, 0], [.074, .0446, 0]], son: { h: 1.2, d: .7, v: .75, voix: 'pistolet' }, bot: { pres: 4, loin: 11, rafale: [2, 5], pause: [.15, .4] }, texte: 'Précis et toujours prêt.' },
  luciole: { nom: 'Luciole A-9', type: 'Pistolet automatique', place: 1, poing: true, auto: true, cadence: .0632, chargeur: 20, reserve: 100, degats: { tete: 17, corps: 12, jambes: 10 }, chute: [8, 20, .5], disp: { hanche: 2.0, vise: .8, mouv: .6, chauffe: 2.4 }, recul: [.78, .74], visee: .11, zoom: 1.15, mob: 1.08, rech: .92, canon: .128, mire: [[-.44, .0462, 0], [.048, .0446, 0]], son: { h: 1.5, d: .55, v: .7, voix: 'pa' }, bot: { pres: 3, loin: 7, rafale: [5, 11], pause: [.15, .35] }, texte: 'Vide son chargeur en une seconde.' },
  // --- seulement dans la caisse de Quai 13. base : arme dont elles reprennent les gestes
  bourrasque: { zombie: true, base: 'guepe', nom: 'Bourrasque L-80', type: 'Mitrailleuse', place: 0, auto: true, cadence: .088, chargeur: 80, reserve: 320, perce: 2, degats: { tete: 40, corps: 27, jambes: 22 }, chute: [28, 55, .85], disp: { hanche: 3.0, vise: .46, mouv: 1.8, chauffe: 1.5 }, recul: [.82, .60], visee: .30, zoom: 1.3, mob: .88, rech: .58, canon: .556, mire: [[-.21, .0668, 0], [.265, .0665, 0]], son: { h: .82, voix: 'ak' }, texte: 'Quatre-vingts balles pour tenir un couloir, mais lente à recharger.' },
  houle: { zombie: true, base: 'guepe', nom: 'Houle S-12', type: 'Fusil à pompe automatique', place: 0, auto: true, cadence: .27, chargeur: 12, reserve: 72, plombs: 8, degats: { tete: 13, corps: 10, jambes: 9 }, chute: [6, 18, .3], disp: { hanche: 4.2, vise: 3.2, mouv: .6, chauffe: .8 }, recul: [2.1, .9], visee: .22, zoom: 1.15, mob: .94, rech: .80, canon: .472, mire: [[-.21, .0668, 0], [.220, .0665, 0]], son: { h: .62, voix: 'pompe' }, texte: 'Un tambour de douze cartouches, vidé en trois secondes.' },
  aiguille: { zombie: true, base: 'guepe', nom: 'Aiguille T-9', type: 'Fusil semi-automatique', place: 0, auto: false, cadence: .24, chargeur: 14, reserve: 98, perce: 4, degats: { tete: 130, corps: 72, jambes: 50 }, chute: [60, 90, .95], disp: { hanche: 4.5, vise: .05, mouv: 1.2, chauffe: .5 }, recul: [1.7, .55], visee: .24, zoom: 3.2, lunette: true, mob: .94, rech: .92, canon: .662, mire: [[-.24, .080, 0], [.21, .080, 0]], son: { h: .8, voix: 'sniper' }, texte: 'La précision d’un sniper sans réarmer entre deux tirs.' },
  frelon: { zombie: true, base: 'guepe', nom: 'Frelon V-10', type: 'Mitraillette', place: 0, auto: true, cadence: .052, chargeur: 48, reserve: 288, degats: { tete: 20, corps: 14, jambes: 11 }, chute: [10, 24, .55], disp: { hanche: 1.7, vise: .62, mouv: .5, chauffe: 1.7 }, recul: [.42, .56], visee: .11, zoom: 1.22, mob: 1.10, rech: 1.12, canon: .290, mire: [[-.21, .0668, 0], [.190, .0665, 0]], son: { h: 1.45, voix: 'smg' }, texte: 'Presque vingt balles par seconde, et tu cours avec.' },
  ressac: { zombie: true, base: 'guepe', nom: 'Ressac B-3', type: "Fusil d'assaut", place: 0, auto: true, cadence: .084, chargeur: 36, reserve: 216, perce: 1, degats: { tete: 35, corps: 23, jambes: 19 }, chute: [22, 42, .8], disp: { hanche: 1.9, vise: .26, mouv: .9, chauffe: 1.1 }, recul: [.66, .48], visee: .16, zoom: 1.36, mob: 1.02, rech: 1.05, canon: .430, mire: [[-.21, .0758, 0], [.170, .0755, 0]], son: { h: 1.05, voix: 'm4' }, texte: 'Court, stable et rapide : bon partout.' },
  enclume: { zombie: true, base: 'eclipse', nom: 'Enclume H-5', type: 'Pistolet lourd', place: 1, poing: true, auto: false, cadence: .26, chargeur: 8, reserve: 64, perce: 2, degats: { tete: 120, corps: 68, jambes: 48 }, chute: [18, 38, .7], disp: { hanche: 1.8, vise: .26, mouv: .8, chauffe: 2 }, recul: [3.1, .8], visee: .14, zoom: 1.25, mob: 1.05, rech: .9, canon: .150, mire: [[-.44, .0462, 0], [.137, .0446, 0]], son: { h: .7, voix: 'pistolet', grave: .74 }, texte: 'Un pistolet qui frappe comme un fusil.' },
  fulgur: { zombie: true, taille: 1.12, base: 'eclipse', nom: 'Fulgur R-7', type: 'Pistolet laser', place: 1, poing: true, auto: false, cadence: .30, chargeur: 16, reserve: 128, zone: { r: 2.7, d: 210 }, trait: 0x4a9dff, degats: { tete: 190, corps: 170, jambes: 140 }, chute: [60, 90, 1], disp: { hanche: .9, vise: .15, mouv: .5, chauffe: .4 }, recul: [1.2, .35], visee: .12, zoom: 1.2, mob: 1.08, rech: .8, canon: .212, bouche: .030, mire: [[-.44, .0693, 0], [.0551, .0669, 0]], son: { h: 1, voix: 'arc' }, texte: 'Un arc électrique qui explose à l’impact. Ne tire pas à tes pieds.' },
};
export const DE_ZOMBIE = Object.keys(ARMES).filter(k => ARMES[k].zombie);
export const PRINCIPALES = Object.keys(ARMES).filter(k => !ARMES[k].place && !ARMES[k].zombie), SECONDAIRES = Object.keys(ARMES).filter(k => ARMES[k].place && !ARMES[k].zombie);
const b = x => Math.max(.06, Math.min(1, x)); // jauges affichées, calculées depuis les vraies valeurs
export const jauges = a => [['Dégâts', b(.12 + a.degats.corps * (a.plombs || 1) / 120)], ['Cadence', b(.07 / a.cadence)], ['Portée', b((a.chute[0] + (a.chute[1] - a.chute[0]) * a.chute[2] * .6) / 62)], ['Précision', a.lunette ? 1 : b(.92 - a.disp.vise * .5 - a.recul[0] * .19)], ['Contrôle', b(1.04 - a.recul[0] * (a.auto ? .5 : .22) - a.recul[1] * .25)], ['Visée', b(1.16 - a.visee * 2.6)], ['Mobilité', b((a.mob - .86) / .26)]];

// Trois atouts par classe, un par rang.
export const RANGS = ['Équipement', 'Corps', 'Terrain'];
// recharges : durée totale, moment où les balles arrivent (part de la durée) et bruits [nom, moment en secondes, force]. r : chargeur entamé, c : chargeur vide
const chaine = (d, t, L) => ({ d, don: t / d, bruits: L });
export const RECHARGES = {
  nocturne: { r: chaine(2.15, 1.30, [['cran', .50, .9], ['retire', .56, .95], ['tissu', .90, .9], ['insere', 1.25, 1.1], ['pose', 1.70, .6]]), c: chaine(2.55, 1.40, [['cran', .55, .9], ['retire', .60, .95], ['tissu', .95, .9], ['insere', 1.36, 1.1], ['tire', 1.76, 1], ['claque', 2.04, 1.15]]) },
  guepe: { r: chaine(1.95, 1.18, [['cran', .45, .8], ['retire', .50, .85], ['tissu', .80, .8], ['insere', 1.14, 1], ['pose', 1.52, .6]]), c: chaine(2.30, 1.26, [['cran', .50, .8], ['retire', .54, .85], ['tissu', .86, .8], ['insere', 1.22, 1], ['tire', 1.60, .9], ['claque', 1.84, 1.05]]) },
  ak47_or: { r: chaine(2.20, 1.62, [['cran', .55, 1], ['retire', .62, 1.05], ['tissu', 1.05, .9], ['insere', 1.56, 1.2], ['pose', 1.95, .5]]), c: chaine(3.35, 1.54, [['cran', .52, 1], ['retire', .58, 1.05], ['tissu', 1.0, .9], ['insere', 1.48, 1.2], ['tire', 2.27, 1.05], ['claque', 2.63, 1.2]]) },
  silence: { r: chaine(2.15, 1.45, [['cran', .55, .9], ['retire', .64, 1], ['tissu', .98, .9], ['insere', 1.38, 1.1]]), c: chaine(3.60, 1.35, [['cran', .52, .9], ['retire', .60, 1], ['tissu', .92, .9], ['insere', 1.30, 1.1], ['culasse_haut', 2.62, 1.6], ['culasse_bas', 3.05, 1.6]]) },
  tonnerre: { r: chaine(3.10, 2.45, [['tissu', .22, .7], ['insere', .62, .7], ['insere', 1.24, .7], ['insere', 1.86, .7], ['insere', 2.42, .7]]), c: chaine(3.65, 2.45, [['tissu', .22, .7], ['insere', .62, .7], ['insere', 1.24, .7], ['insere', 1.86, .7], ['insere', 2.42, .7], ['pompe', 3.14, 1.4]]) },
  eclipse: { r: chaine(1.70, 1.05, [['cran', .20, .8], ['retire', .25, .7], ['tissu', .52, .7], ['insere', .98, .95]]), c: chaine(2.10, 1.08, [['cran', .24, .8], ['retire', .28, .7], ['tissu', .56, .7], ['insere', 1.02, .95], ['claque', 1.68, .95]]) },
};
RECHARGES.luciole = RECHARGES.eclipse; for (const k of DE_ZOMBIE) RECHARGES[k] = RECHARGES[ARMES[k].base];
{ const x = chaine(2.70, 1.62, [['pose', .36, 1.1], ['cran', .42, 1], ['retire', .56, .8], ['tissu', .95, .8], ['insere', 1.58, 1.1], ['claque', 2.20, 1.2]]); RECHARGES.fulgur = { r: x, c: x }; }
export const rechargeDe = (id, vide) => (RECHARGES[id] || RECHARGES.nocturne)[vide ? 'c' : 'r'];
export const ATOUTS = {
  mains: { r: 0, ico: '↻', nom: 'Recharge rapide', texte: 'Tu recharges 35 % plus vite.', rech: 1.35 },
  fouille: { r: 0, ico: '⛁', nom: 'Fouille-poches', texte: 'Passe sur un adversaire éliminé pour récupérer un chargeur par arme.' },
  reserve: { r: 0, ico: '＋', nom: 'Poches pleines', texte: 'Tu pars avec deux chargeurs de plus par arme.', chargeurs: 2 },
  degaine: { r: 0, ico: '⇄', nom: 'Dégaine', texte: "Tu vises et tu changes d'arme 40 % plus vite.", degaine: 1.4 },
  souffle: { r: 1, ico: '♥', nom: 'Second souffle', texte: 'Ta vie remonte deux fois plus tôt et plus vite.' },
  leger: { r: 1, ico: '»', nom: 'Pas léger', texte: 'Tu te déplaces 7 % plus vite.', mob: 1.07 },
  blinde: { r: 1, ico: '■', nom: 'Plaque lourde', texte: '125 points de vie, mais 4 % moins rapide.', pv: 125, mob: .96 },
  adrenaline: { r: 1, ico: '↯', nom: 'Montée de basse', texte: 'Chaque élimination rend 40 points de vie et accélère ta course 3 secondes.' },
  discret: { r: 2, ico: '∅', nom: 'Sourdine', texte: 'Tes tirs et tes pas attirent beaucoup moins les bots.' },
  echo: { r: 2, ico: '◎', nom: 'Écho', texte: 'Chaque élimination montre toute l’équipe adverse sur la mini-carte 4 secondes.' },
  oreille: { r: 2, ico: '≋', nom: 'Oreille fine', texte: 'Les adversaires qui courent à moins de 14 m apparaissent sur la mini-carte.' },
  ferme: { r: 2, ico: '⊕', nom: 'Main ferme', texte: 'Le recul de tes armes baisse de 30 %.', recul: .7 },
};
export const parRang = r => Object.keys(ATOUTS).filter(k => ATOUTS[k].r === r);
export function fusion(ids) { const o = { mob: 1, rech: 1, degaine: 1, recul: 1, pv: 100, chargeurs: 0 }; for (const k of ids) { const a = ATOUTS[k]; for (const m of ['mob', 'rech', 'degaine', 'recul']) o[m] *= a[m] || 1; o.pv = a.pv || o.pv; o.chargeurs += a.chargeurs || 0; } return o; }
export const CLASSES = [
  { nom: 'Assaut', p: 'nocturne', s: 'eclipse', sp: 'origine', ss: 'origine', atouts: ['mains', 'souffle', 'ferme'] },
  { nom: 'Éclaireur', p: 'guepe', s: 'eclipse', sp: 'onde', ss: 'onde', atouts: ['fouille', 'leger', 'oreille'] },
  { nom: 'Rupture', p: 'tonnerre', s: 'luciole', sp: 'corail', ss: 'corail', atouts: ['mains', 'blinde', 'echo'] },
  { nom: 'Tireur', p: 'silence', s: 'luciole', sp: 'minuit', ss: 'origine', atouts: ['degaine', 'souffle', 'discret'] },
  { nom: 'Prestige', p: 'ak47_or', s: 'eclipse', sp: 'or', ss: 'or', atouts: ['fouille', 'adrenaline', 'ferme'] },
];

// ---------------------------------------------------------------- motifs (tuiles raccordables, dessinées ici)
const N = 512, alea = g => () => (g = (g * 16807) % 2147483647) / 2147483647;
const parPixel = f => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const [r, v, b] = f(x / N * Math.PI * 2, y / N * Math.PI * 2); d.data[i] = r; d.data[i + 1] = v; d.data[i + 2] = b; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; };
const dessin = f => { const c = document.createElement('canvas'); c.width = c.height = N; f(c.getContext('2d')); return c; };
const champ = (x, y, k = 0) => Math.sin(x + 2 * Math.sin(y + k)) + Math.sin(2 * y - Math.sin(2 * x + 1 + k) * 1.4) + .6 * Math.sin(3 * x + 2 * y + k) + .4 * Math.sin(5 * y - 4 * x + 2 * k);
const MOTIFS = {
  piste: () => dessin(g => { const r = alea(11), C = ['#12c9bd', '#f0562a', '#07090b', '#0b1013', '#8a4fd0', '#07090b', '#123a3b']; g.fillStyle = '#030405'; g.fillRect(0, 0, N, N); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = C[Math.floor(r() * C.length)]; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }),
  onde: fond => dessin(g => { g.fillStyle = fond ? '#000' : '#070b0e'; g.fillRect(0, 0, N, N); g.lineWidth = 5; const C = ['#19e0d2', '#ff5a30', '#9b6bff', '#19e0d2', '#4fb7ff']; for (let i = 0; i < 5; i++) for (const dy of [-N, 0, N]) { g.strokeStyle = C[i]; g.beginPath(); for (let x = -4; x <= N + 4; x += 4) { const t = x / N * Math.PI * 2; g.lineTo(x, dy + 50 + i * 102 + 30 * Math.sin(t + i) + 14 * Math.sin(3 * t + i * 2)); } g.stroke(); } }),
  facettes: () => dessin(g => { const r = alea(5); g.fillStyle = '#111416'; g.fillRect(0, 0, N, N); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 95 + r() * 160; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); } }),
  minuit: () => parPixel((x, y) => { const v = champ(x, y) / 6 + .5; return [40 + 95 * v, 22 + 60 * (1 - v) * (1 - v) * 2, 90 + 110 * v]; }),
  givre: () => dessin(g => { const r = alea(23); g.fillStyle = '#c6dbe2'; g.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, a = r() * 6.3, l = 40 + r() * 130, w = .15 + r() * .3, C = `rgba(${r() < .5 ? '255,255,255' : '110,165,190'},${.2 + r() * .4})`; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.fillStyle = C; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.lineTo(x + dx + Math.cos(a + w) * l * .7, y + dy + Math.sin(a + w) * l * .7); g.fill(); } } }),
  vestiaire: () => parPixel((x, y) => { const a = champ(x, y), c = champ(y, x, 2); return a > .9 ? [92, 98, 96] : c > .8 ? [28, 34, 35] : a < -1.1 ? [142, 58, 30] : [54, 61, 61]; }),
};
const cache = {}; function toile(n, x) { return cache[n + (x || '')] ??= MOTIFS[n](x); }
const tex = {}; function texture(n, x) { return tex[n + (x || '')] ??= (() => { const t = new THREE.CanvasTexture(toile(n, x)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })(); }

// c couleur, k métal, r rugosité, motif, lueur (motif lumineux)
export const SKINS = {
  origine: { nom: "D'origine", fond: 'linear-gradient(135deg,#3a4246,#101416)' },
  onde: { nom: 'Onde', metal: { motif: 'onde', k: .6, r: .38, lueur: 1.1 }, arete: { c: 0x3b4a50 } },
  piste: { nom: 'Piste', metal: { motif: 'piste', k: .35, r: .32 }, poly: { c: 0x0a0d0f } },
  corail: { nom: 'Corail', metal: { c: 0xd8401a, k: .35 }, poly: { c: 0x0d0f10 }, arete: { c: 0xf4a184 } },
  givre: { nom: 'Givre', metal: { motif: 'givre', k: .3, r: .3 }, poly: { c: 0x5d7680 }, arete: { c: 0xffffff } },
  minuit: { nom: 'Minuit', metal: { motif: 'minuit', k: .8, r: .28 }, poly: { c: 0x120d1c }, arete: { c: 0xb9a0ee } },
  vestiaire: { nom: 'Vestiaire', metal: { motif: 'vestiaire', k: .2, r: .62 }, poly: { motif: 'vestiaire', k: 0, r: .75 } },
  neon: { nom: 'Néon', metal: { c: 0x050708, k: .7 }, poly: { c: 0x050607 }, arete: { c: 0x052623, lum: 0x19e0d2, force: 1.5 } },
  facettes: { nom: 'Boule à facettes', metal: { motif: 'facettes', k: 1, r: .1 }, poly: { c: 0x15181a }, arete: { c: 0xffffff } },
  or: { nom: 'Or massif', metal: { c: 0xffb52e, k: 1, r: .2 }, poly: { c: 0x120e07 }, arete: { c: 0xffdf8a } },
};
export function apercuSkin(id) { const s = SKINS[id], d = s.metal; if (s.fond) return s.fond; if (id === 'neon') return 'linear-gradient(135deg,#050708 42%,#19e0d2 44% 50%,#050708 52%)'; if (d.motif) return `center/180% url(${(s.url ??= toile(d.motif).toDataURL('image/jpeg', .7))})`; const h = '#' + d.c.toString(16).padStart(6, '0'); return `linear-gradient(135deg,#fff8 0,${h} 28%,${h} 60%,#0008)`; }

const ROLE = { metal_noir: 'metal', or_poli: 'metal', or_satine: 'poly', polymere: 'poly', or_vieilli: 'poly', arete_usee: 'arete' }; let commun = {};
// projette les motifs sur une arme qui n'a pas de coordonnées de texture
export function projeter(scene) { scene.traverse(o => { const g = o.geometry; if (!o.isMesh || g.attributes.uvP) return; const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), k = 1 / .16; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); uv[i * 2] = (x > y && x > z ? p.getZ(i) : p.getX(i)) * k; uv[i * 2 + 1] = (y >= x && y >= z ? p.getZ(i) : p.getY(i)) * k; } const u = new THREE.BufferAttribute(uv, 2); g.setAttribute('uvP', u); if (!g.attributes.uv) g.setAttribute('uv', u); }); }
export function matieres(scene) { scene.traverse(o => { if (o.isMesh) commun[o.material.name.split('.')[0]] = o.material; }); for (const n in BASES) matiere(n); }
// matières raccordables des accessoires
const image = (n, s) => { const t = new THREE.TextureLoader().load(`assets/armes/${n}.webp`); if (s) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const BASES = { metal_noir: () => ({ map: image('acc_metal_c', 1), normalMap: image('acc_metal_n'), color: 0x8f9298, metalness: .85, roughness: .44 }), polymere: () => ({ map: image('acc_poly_c', 1), normalMap: image('acc_poly_n'), color: 0xb0b4b6, metalness: 0, roughness: .66 }), arete_usee: () => ({ color: 0x3c3d40, metalness: 1, roughness: .34 }) };
export const matiere = nom => commun[nom] ??= Object.assign(new THREE.MeshStandardMaterial(BASES[nom]?.() || {}), { name: nom });
// textures d'auteur très sombres : on remonte leur teinte pour lire les pièces sous une lampe
const ECLAT = { ext_nocturne: 1.9, ext_ak47_or: 1.8, ext_silence: 1.9, ext_tonnerre: 1.7, ext_eclipse: 1.9 };
// copie habillée d'une matière d'arme
export function habiller(m, skin) {
  const nom = m.name.split('.')[0], n = (commun[nom] || m).clone(); n.name = nom;
  if (nom === 'ext_verre') { n.map = n.normalMap = n.roughnessMap = n.metalnessMap = null; n.color.set(0x1b5f5c); n.emissive.set(0); n.emissiveMap = null; n.metalness = 0; n.roughness = .1; n.transparent = true; n.opacity = .12; n.depthWrite = false; return n; }
  if (nom === 'ext_lueur') return n;
  if (nom.startsWith('ext_')) { const s = SKINS[skin], nu = !s?.metal && nom !== 'ext_couteau'; n.envMapIntensity = nu ? 1.15 : .75; if (nu) { n.roughness = 1.15; n.color.setScalar(ECLAT[nom] || 1); n.userData.acier = true; } if (s?.metal && nom !== 'ext_couteau') { const p = s.metal; n.userData.peau = { c: new THREE.Color(p.motif ? 0xffffff : p.c), t: p.motif ? texture(p.motif) : null, l: p.lueur ? texture(p.motif, 'noir') : null, f: p.lueur || 0, b: s.arete?.lum ? new THREE.Color(s.arete.lum).multiplyScalar(s.arete.force) : null }; if (p.k !== undefined) { n.metalness = p.k; n.metalnessMap = null; } if (p.r !== undefined) n.roughness = Math.min(1, p.r * 1.7); } return n; }
  const d = SKINS[skin]?.[ROLE[nom]]; if (!d) return n;
  if (d.motif) { n.map = texture(d.motif); n.color.set(0xffffff); } else { n.map = null; n.color.set(d.c); }
  if (d.k !== undefined) { n.metalness = d.k; n.metalnessMap = null; } if (d.r !== undefined) { n.roughness = d.r; n.roughnessMap = null; }
  if (d.lueur) { n.emissive.set(0xffffff); n.emissiveMap = texture(d.motif, 'noir'); n.emissiveIntensity = d.lueur; } if (d.lum) { n.emissive.set(d.lum); n.emissiveIntensity = d.force; }
  return n;
}

// grain de l'acier, traces de doigts et micro-rayures, visibles seulement de près
function grener(m) {
  const av = m.onBeforeCompile, cle = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (s, r) => { av.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvP; varying vec2 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr = uvP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vGr; float hG( vec2 p ) { return fract( sin( dot( p, vec2( 41.7, 289.1 ) ) ) * 43758.5453 ); }
float bG( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hG( i ), hG( i + vec2( 1, 0 ) ), f.x ), mix( hG( i + vec2( 0, 1 ) ), hG( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{ vec2 q = vGr; float pres = clamp( .0022 / max( length( fwidth( q ) ), 1e-6 ), 0.0, 1.0 ), g = bG( q * 190.0 ), d = bG( q * 7.0 ) * .6 + bG( q * 19.0 ) * .4, y = smoothstep( .80, .97, bG( q * vec2( 9.0, 230.0 ) ) ) * smoothstep( .45, .7, bG( q * 5.0 + 3.0 ) );
roughnessFactor = clamp( roughnessFactor + ( g - .5 ) * .16 * pres + ( d - .5 ) * .30 - y * .14 * pres, .12, 1.0 ); diffuseColor.rgb *= 1.0 + ( g - .5 ) * .14 * pres + y * .55 * pres + ( d - .5 ) * .16; }`); };
  m.customProgramCacheKey = () => cle + 'grain'; return m;
}
// repeint une arme texturée en gardant ses reliefs et son usure. À appeler après l'éclairage.
export function peindre(m) {
  const p = m.userData.peau; if (!p) return m.userData.acier ? grener(m) : m; const av = m.onBeforeCompile, cle = m.customProgramCacheKey.call(m), D = `${p.t ? 1 : 0}${p.l ? 1 : 0}${p.b ? 1 : 0}`;
  m.onBeforeCompile = (s, r) => { av.call(m, s, r); Object.assign(s.uniforms, { uPc: { value: p.c }, uPt: { value: p.t }, uPl: { value: p.l }, uPf: { value: p.f }, uPb: { value: p.b } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvP; varying vec2 vPeau;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPeau = uvP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPeau; uniform vec3 uPc, uPb; uniform float uPf; uniform sampler2D uPt, uPl;')
      .replace('#include <map_fragment>', `#include <map_fragment>\n{ float lu = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ); diffuseColor.rgb = uPc ${p.t ? '* texture2D( uPt, vPeau ).rgb' : ''} * clamp( .46 + lu * 5., .46, 1.15 ); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${p.l ? 'totalEmissiveRadiance += texture2D( uPl, vPeau ).rgb * uPf;' : ''}${p.b ? 'totalEmissiveRadiance += uPb * smoothstep( .90, .94, fract( vPeau.y * 4. + vPeau.x * .5 ) );' : ''}`); };
  m.customProgramCacheKey = () => cle + 'peau' + D; return m;
}
