// Killcam : garde les dernières secondes du match en mémoire et les rejoue depuis les yeux de celui qui t'a eu.
// Pendant ce temps, le vrai match continue : seuls les corps affichés reviennent en arrière.
import * as THREE from 'three';
import { Bras, Corps, COUPE, PERSOS, PERSO0 } from './perso.js';

const RECUL = 3, APRES = .55, LONG = 9, AVANT = .7, MEMOIRE = 14, PAS = 1 / 40, RE = ['', 'Recharge_complete', 'Recharge_rapide', 'Poing'], ang = a => Math.atan2(Math.sin(a), Math.cos(a)), V = () => new THREE.Vector3();
export const KC = { actif: false, prevue: null, par: null, etats: [], finale: false, der: null };
let film = [], actes = [], lu = [], la = [], bras = {}, o = null, lisse = null;
export const brancherKillcam = x => { o = x; };
export function oublier() { film = []; actes = []; arreter(); KC.prevue = KC.der = null; }
export function vider() { oublier(); for (const k in bras) bras[k].oter(); bras = {}; }

const photo = c => [c.p.x, c.p.y, c.p.z, c.lacet, c.tangage, c.v.x, c.v.z, (c.mort ? 1 : 0) | (c.accroupi ? 2 : 0) | (c.sprint ? 4 : 0) | (c.ausol ? 8 : 0) | (c.vise ? 16 : 0) | (visee(c) ? 32 : 0) | (c.balles === 0 ? 64 : 0) | (c.cycle > 0 ? 128 : 0), c.i, Math.max(0, RE.indexOf(c.recharge || '')), c.tR || 0, c.oeil, c.change > 0 ? c.change / c.dChange : 0, Math.max(0, c.coupe || 0), Math.max(0, 'fhv'.indexOf(c.typeCoupe || 'f'))];
const visee = c => (c.distant ? c.mireNet : c.bot ? c.ia?.voit && !c.recharge && !(c.aVerrou > 0 || c.cycle > 0) : c.mire > .5);
// appelé à chaque pas de simulation
export function filmer(t, gens) { const d = film[film.length - 1]; if (d && t - d.t < PAS) return; film.push({ t, g: gens.map(photo) }); while (film.length && t - film[0].t > MEMOIRE) film.shift(); while (actes.length && t - actes[0].t > MEMOIRE) actes.shift(); const k = KC.der; if (k && !k.film && t >= k.t + APRES) garder(k); }
const garder = k => { k.film = film.slice(); k.actes = actes.slice(); };
// dernière élimination de la manche : son film est mis de côté, prêt pour la killcam finale
export function noterFin(t, par, victime, premier, arme) { KC.der = { t, par, victime, premier, arme }; }
export function prevoirFinale(t) {
  const k = KC.der; if (KC.actif) arreter(); KC.prevue = null; if (!k || k.par.parti || !o().gens.includes(k.par)) return 0; const L = k.film || film, debut = Math.max(L[0]?.t ?? k.t, k.t - 5.2, Math.min(k.premier ?? k.t, k.t) - 2.4), t0 = Math.max(t + .9, k.t + APRES + .06); if (k.t - debut < .5) return 0;
  KC.prevue = { t: t0, mort: k.t, par: k.par, victime: k.victime, debut, finale: true }; return t0 - t + k.t + APRES - debut;
}
// tirs et coups, avec leur heure exacte
export function noter(t, a) { actes.push({ t, ...a }); }
// la mort du joueur : le film part 3 secondes avant la première balle reçue et va jusqu'à la mort
const debutFilm = (t, premier) => Math.max(film[0]?.t ?? t, t - LONG, Math.min(premier ?? t, t) - RECUL);
export const dureeFilm = (t, premier) => AVANT + t + APRES - debutFilm(t, premier);
export function prevoir(t, par, moi, premier) { const d = debutFilm(t, premier); KC.prevue = par !== moi && t - d > .6 ? { t: t + AVANT, mort: t, par, debut: d } : null; }
export function passer() { if (KC.actif) arreter(); KC.prevue = null; }

function demarrer(h) {
  const q = KC.prevue; KC.prevue = null; const { gens, joueur, R } = o(), i = gens.indexOf(q.par), k = q.finale ? KC.der : null; if (k && !k.film) garder(k); lu = k ? k.film : film.slice(); la = k ? k.actes : actes.slice(); if (i < 0 || !lu.length) return; const debut = Math.max(lu[0].t, q.debut); if (q.mort - debut < .5) return;
  KC.actif = true; KC.finale = !!q.finale; KC.par = q.par; KC.i = i; KC.t = KC.debut = debut; KC.mort = q.mort; KC.fin = q.mort + APRES; KC.coups = la.filter(a => a.type === 'coup' && a.e === gens.indexOf(q.victime || joueur) && a.q === i && a.t >= debut).map(a => a.t); KC.k = 0; KC.acte = la.findIndex(a => a.t >= debut); if (KC.acte < 0) KC.acte = la.length; KC.etats = gens.map(() => null); lisse = { mire: 0, dl: 0, dt: 0 };
  const id = PERSOS[q.par.perso] ? q.par.perso : PERSO0; KC.bras = bras[id] ??= new Bras(R, id); KC.bras.g.visible = true;
  joueur.fantome ??= new Corps(R.scene, joueur.eq === q.par.eq ? 0x065a54 : 0xb02808, R, o().perso); for (const c of gens) corps(c).g.visible = true; o().debut();
}
export function arreter() {
  if (!KC.actif) return; KC.actif = KC.finale = false; const { gens, joueur } = o(); KC.bras.g.visible = false; if (joueur?.fantome) joueur.fantome.g.visible = joueur.fantome.ombre.visible = false;
  // chaque corps reprend sa vraie place dans le match
  for (const c of gens) { const k = c.corps; if (!k) continue; k.g.visible = k.ombre.visible = !c.parti; k.renaitre(c.lacet); const a = c.sac[c.i]; if (a) k.equiper(a.id, a.skin, a.acc); if (c.mort) k.mourir(true); else if (c.recharge && c.recharge !== 'Poing') k.recharger(c.recharge, c.vR3 || 1); }
  o().fin();
}
const corps = c => c.corps || c.fantome;
// entre deux images du film
function etat(i, t) {
  while (KC.k < lu.length - 2 && lu[KC.k + 1].t <= t) KC.k++; const a = lu[KC.k], b = lu[KC.k + 1] || a, A = a.g[i], B = b.g[i] || A; if (!A) return null; const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0, saut = Math.hypot(B[0] - A[0], B[2] - A[2]) > 2, m = n => (saut ? A[n] : A[n] + (B[n] - A[n]) * f), F = A[7];
  return { p: { x: m(0), y: m(1), z: m(2) }, lacet: A[3] + ang(B[3] - A[3]) * f, tangage: m(4), v: { x: m(5), y: 0, z: m(6) }, mort: !!(F & 1), accroupi: !!(F & 2), sprint: !!(F & 4), ausol: !!(F & 8), vise: !!(F & 16), mireVoulue: !!(F & 32), vide: !!(F & 64), cycle: F & 128 ? 1 : 0, i: A[8], recharge: RE[A[9]] || null, tR: m(10), oeil: m(11), changeK: m(12), coupe: m(13), typeCoupe: 'fhv'[B[14] || 0] };
}
// à chaque image : renvoie vrai si la killcam pose elle-même les corps et la caméra
export function maj(h, dt) {
  if (KC.prevue && h >= KC.prevue.t) demarrer(h); if (!KC.actif) return false; const { gens, joueur, R, eclairer: lum } = o(); KC.t += dt; if (KC.t >= KC.fin || !joueur || (!joueur.mort && !KC.finale)) { arreter(); return false; }
  gens.forEach((c, i) => {
    const e = etat(i, KC.t), k = corps(c), av = KC.etats[i]; if (!e || c.parti) { k.g.visible = k.ombre.visible = false; return; } const w = c.sac[e.i] || c.sac[0]; e.vRech = e.vR3 = c.vR3 || 1; e.dRech = c.dRech || 2.5; KC.etats[i] = e;
    if (!av || av.i !== e.i) { k.equiper(w.id, w.skin, w.acc); if (i === KC.i) KC.bras.equiper(w.id, w.skin, w.acc); }
    if (e.mort && !av?.mort) { if (!av) k.renaitre(e.lacet); k.mourir(!av); } else if (!e.mort && (!av || av.mort)) k.renaitre(e.lacet);
    if (e.recharge && e.recharge !== 'Poing' && !av?.recharge) { k.recharger(e.recharge, e.vRech); if (i === KC.i) KC.bras.recharger(e.recharge, e.vRech); } if (!e.recharge && av?.recharge) { k.finRecharge(); if (i === KC.i) KC.bras.finRecharge(); }
    if (e.cycle && !av?.cycle) { k.verrou(1); if (i === KC.i) KC.bras.verrou(1); }
    k.maj(e, dt); k.g.visible = k.ombre.visible = i !== KC.i; c.sondeK = (c.sondeK || 0) - dt; if (c.sondeK <= 0) { c.sondeK = .12; lum(e.p.x, e.p.y + 1.25, e.p.z, k.amb, av ? .5 : 1); if (i === KC.i) lum(e.p.x, e.p.y + e.oeil, e.p.z, KC.bras.amb, av ? .5 : 1); }
  });
  const e = KC.etats[KC.i]; if (!e) { arreter(); return false; } const w = KC.par.sac[e.i] || KC.par.sac[0], A = w.A; const b = etat(KC.i, KC.t - .05) || e;
  lisse.mire = Math.max(0, Math.min(1, lisse.mire + (e.mireVoulue && !e.recharge ? dt : -dt) / A.visee)); lisse.dl += (Math.max(-1, Math.min(1, ang(b.lacet - e.lacet) * 6)) - lisse.dl) * Math.min(1, dt * 10); lisse.dt += (Math.max(-1, Math.min(1, (e.tangage - b.tangage) * 6)) - lisse.dt) * Math.min(1, dt * 10);
  KC.vue = { ...e, A, w, mire: lisse.mire, dl: lisse.dl, dt: lisse.dt, change: e.changeK, dChange: 1 }; KC.bras.maj(KC.vue, dt); KC.bras.g.visible = !(A.lunette && lisse.mire > .86);
  while (KC.acte < la.length && la[KC.acte].t <= KC.t) o().rejouer(la[KC.acte++], KC);
  return true;
}
