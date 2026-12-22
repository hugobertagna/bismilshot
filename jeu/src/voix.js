// Chat vocal de pair à pair : chacun envoie son micro directement aux autres. Rien n'est enregistré ni stocké.
// En match on entend son équipe ; un adversaire seulement pendant la killcam qu'il a provoquée.
import { OPT } from './options.js';
import { NET, dis } from './reseau.js';

export const VOIX = { liste: new Map(), parle: false, etat: '', film: null, sourds: new Set() };
let jeu = () => ({}), flux = null, demande = null, sortants = new Map(), entrants = new Map(), analyse = null, donnees = null, appuye = false, tForme = 0, dit = '', tPar = 0;
export const brancherVoix = f => { jeu = f; };
const actif = () => OPT.vocal !== 'non' && !!NET.role;

async function micro() {
  if (flux || demande) return demande; if (!navigator.mediaDevices?.getUserMedia) { VOIX.etat = 'Ce navigateur ne donne pas accès au micro. Tu entends quand même les autres.'; return; }
  demande = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(f => { demande = null; if (!actif()) { f.getTracks().forEach(t => t.stop()); return; } flux = f; VOIX.etat = ''; f.getAudioTracks()[0].enabled = false; const c = new AudioContext(), a = analyse = c.createAnalyser(); a.fftSize = 512; c.createMediaStreamSource(f).connect(a); a.ctx = c; donnees = new Float32Array(512); }, e => { demande = null; VOIX.refuse = true; VOIX.etat = e.name === 'NotAllowedError' ? 'Micro refusé : autorise-le dans la barre d’adresse du navigateur. Tu entends quand même les autres.' : 'Aucun micro trouvé. Tu entends quand même les autres.'; });
  return demande;
}
function couperMicro() { flux?.getTracks().forEach(t => t.stop()); analyse?.ctx.close(); flux = analyse = null; VOIX.refuse = false; for (const c of sortants.values()) c.close(); sortants.clear(); }
export function quitterVoix() { couperMicro(); for (const e of entrants.values()) fermer(e); entrants.clear(); VOIX.liste.clear(); VOIX.parle = false; VOIX.film = null; dit = ''; afficher(); }
function fermer(e) { e.appel.close(); e.audio.srcObject = null; e.audio.remove(); }

// quelqu'un nous envoie sa voix : on accepte seulement les joueurs de la partie, et seulement si le vocal est activé
NET.appel = (a, essai = 0) => { if (!actif()) return a.close(); if (!VOIX.liste.has(a.peer)) { if (essai > 8) a.close(); else setTimeout(() => NET.appel(a, essai + 1), 400); return; } const v = entrants.get(a.peer); if (v) fermer(v); const e = { appel: a, audio: new Audio() }; e.audio.autoplay = true; e.audio.volume = 0; entrants.set(a.peer, e); a.on('stream', s => { e.audio.srcObject = s; e.audio.play().catch(() => {}); }); const fin = () => { if (entrants.get(a.peer) === e) { entrants.delete(a.peer); e.audio.srcObject = null; } }; a.on('close', fin); a.on('error', fin); a.answer(); };
// liste tenue par l'hôte : [identifiant, vocal activé, en train de parler]
export function listeVoix(L) { const n = new Map(); for (const x of Array.isArray(L) ? L.slice(0, 12) : []) if (Array.isArray(x) && /^[\w-]{1,64}$/.test(x[0])) n.set(x[0], { on: !!x[1], parle: !!x[2] }); VOIX.liste = n; relier(); afficher(); }
export function voixDe(pid, m) { VOIX.liste.set(pid, { on: !!m.on, parle: !!m.p }); publier(); }
export function oublierVoix(pid) { VOIX.liste.delete(pid); const e = entrants.get(pid), s = sortants.get(pid); if (e) { fermer(e); entrants.delete(pid); } if (s) { s.close(); sortants.delete(pid); } if (NET.role === 'hote') publier(); }
function publier() { if (NET.role === 'hote') dis({ k: 'vl', L: [...VOIX.liste].map(([p, v]) => [p, v.on ? 1 : 0, v.parle ? 1 : 0]) }); relier(); afficher(); }
function relier() { for (const [p, c] of sortants) if (!VOIX.liste.get(p)?.on || !flux) { c.close(); sortants.delete(p); } if (!flux) return; for (const [p, v] of VOIX.liste) if (v.on && p !== NET.monId && !sortants.has(p)) { const c = NET.appeler(p, flux); if (!c) continue; sortants.set(p, c); const fin = () => { if (sortants.get(p) === c) sortants.delete(p); }; c.on('close', fin); c.on('error', fin); } }

// volume de chacun : tout le monde au salon, l'équipe en match, le tueur pendant la killcam
function audible(pid) { if (VOIX.sourds.has(pid)) return false; const { gens, joueur, enMatch } = jeu(); if (!enMatch || !joueur) return true; const c = gens.find(x => x.pid === pid); return !!c && !c.parti && (c.eq === joueur.eq || (OPT.vocalEnnemi && VOIX.film === c)); }
export function majVoix(t) {
  if (!actif()) { if (flux || entrants.size || dit) { const on = NET.role; if (on) annoncer(false, false); couperMicro(); for (const e of entrants.values()) fermer(e); entrants.clear(); afficher(); } return; }
  if (!flux && !demande && !VOIX.refuse) micro(); let p = false;
  if (flux) { if (OPT.vocal === 'touche') p = appuye; else { analyse.getFloatTimeDomainData(donnees); let s = 0; for (const x of donnees) s += x * x; if (Math.sqrt(s / donnees.length) > .012) tPar = t; p = t - tPar < 350; } const piste = flux.getAudioTracks()[0]; if (piste) piste.enabled = OPT.vocal === 'ouvert' || p; }
  annoncer(true, p); if (t - tForme > 1000) { tForme = t; relier(); } for (const [pid, e] of entrants) { const v = audible(pid) ? OPT.volVocal : 0; if (Math.abs(e.audio.volume - v) > .001) e.audio.volume = v; }
}
function annoncer(on, p) { const cle = on + '|' + p; VOIX.parle = p; if (cle === dit) return; dit = on ? cle : ''; if (NET.role === 'hote') voixDe(NET.monId, { on, p }); else dis({ k: 'vx', on, p }); afficher(); }
VOIX.killcam = c => { VOIX.film = c; afficher(); };
const HP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.500 8.500a5 5 0 010 7M19 6a8.500 8.500 0 010 12"/></svg>', MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
// qui parle en ce moment
function afficher() {
  const { gens = [], joueur, noms } = jeu(), z = document.querySelector('#voix'), L = []; if (VOIX.parle) L.push([MIC, 'Toi', '']); for (const [pid, v] of VOIX.liste) if (v.parle && pid !== NET.monId && actif() && audible(pid)) { const c = gens.find(x => x.pid === pid), d = document.createElement('span'); d.textContent = c?.nom || noms?.(pid) || 'Joueur'; L.push([HP, d.innerHTML, c && joueur && c.eq !== joueur.eq ? 'e1' : '']); }
  if (z) z.innerHTML = L.map(([i, n, k]) => `<div class="${k}">${i}${n}</div>`).join(''); const e = document.querySelector('#etatVocal'); if (e) e.textContent = VOIX.etat; document.querySelectorAll('[data-pid]').forEach(b => b.classList.toggle('parle', !!VOIX.liste.get(b.dataset.pid)?.parle && audible(b.dataset.pid)));
}
export const rendreMuet = pid => { VOIX.sourds.has(pid) ? VOIX.sourds.delete(pid) : VOIX.sourds.add(pid); afficher(); };
const saisie = e => e.target.matches?.('input[type=text], input:not([type])'); addEventListener('keydown', e => { if (e.code === OPT.touches.parler && !saisie(e)) appuye = true; }); addEventListener('keyup', e => { if (e.code === OPT.touches.parler) appuye = false; }); addEventListener('blur', () => { appuye = false; });
