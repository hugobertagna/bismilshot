// Jeu en ligne de pair à pair. Le PC qui crée la partie fait l'arbitre, les autres s'y connectent avec un code
// ou en cherchant parmi les parties ouvertes à tous (SALON1, SALON2…).
// PeerJS sert seulement à mettre les joueurs en relation : le match passe ensuite directement d'un PC à l'autre.
import { ARMES, PRINCIPALES, SECONDAIRES, ATOUTS, SKINS } from './armes.js';
import { valider } from './accessoires.js';
import { verifier, EMBLEMES, FORMES, FONDS } from './carte.js';
import { CARTES } from './cartes.js';
import { GM } from './modes.js';

const SALONS = 8, VERSION = 12, LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PREFIXE = 'bismilshot-v4-', SILENCE = 14000, PATIENCE = 75000;
const a = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), nb = (x, m = 1e4) => (Number.isFinite(x) ? Math.max(-m, Math.min(m, x)) : 0), texte = (x, n) => String(x ?? '').slice(0, n);
export const NET = { role: null, code: '', id: 0, pairs: new Map(), max: 10, monId: '', info: () => ({}), appel: a => a.close(), recevoir: () => {}, arrive: () => {}, parti: () => {}, tic: () => {} };
let peer = null, hote = null, vuHote = 0;

// ---------------------------------------------------------------- contrôle de tout ce qui arrive d'un autre PC
export const propre = {
  nb,
  carte(c) { const o = {}; for (const k of ['pseudo', 'titre', 'a', 'b', 'c']) if (typeof c?.[k] === 'string') o[k] = c[k].slice(0, 26); if (a(EMBLEMES, c?.embleme)) o.embleme = c.embleme; if (a(FORMES, c?.forme)) o.forme = c.forme; if (a(FONDS, c?.fond)) o.fond = c.fond; o.bombes = c?.bombes; o.niveau = c?.niveau; o.prestige = c?.prestige; o.montre = c?.montre === true; return verifier(o); },
  classe(k) { const p = PRINCIPALES.includes(k?.p) ? k.p : PRINCIPALES[0], s = SECONDAIRES.includes(k?.s) ? k.s : SECONDAIRES[0], sk = x => (a(SKINS, x) ? x : 'origine'); return { p, s, sp: sk(k?.sp), ss: sk(k?.ss), ap: valider(p, k?.ap), as: valider(s, k?.as), atouts: [0, 1, 2].map(r => k?.atouts?.[r]).filter((x, r) => a(ATOUTS, x) && ATOUTS[x].r === r) }; },
  regles(r) { if (!a(GM, r?.mode) || !a(CARTES, r?.map)) return null; const e = (x, n, m) => Math.round(Math.max(n, Math.min(m, nb(x)))); return { mode: r.mode, map: r.map, moi: e(r.moi, 1, 5), eux: e(r.eux, 1, 9), hard: !!r.hard, cible: e(r.cible, 1, 999), duree: e(r.duree, 1, 60), niveau: ['facile', 'normal', 'difficile', 'hardcore'].includes(r.niveau) ? r.niveau : 'normal', armes: ['toutes', 'poing', 'precision', 'pompe'].includes(r.armes) ? r.armes : 'toutes', retour: e(r.retour, 1, 15), camps: !!r.camps, tete: !!r.tete, nuit: !!r.nuit }; },
  joueur(g, persos) { return { pid: /^[\w-]{1,64}$/.test(g?.pid) ? g.pid : '', nom: texte(g?.nom, 16) || 'Joueur', cle: texte(g?.cle, 24), bot: !!g?.bot, eq: Math.round(Math.max(0, Math.min(9, nb(g?.eq)))), camp: g?.camp ? 1 : 0, carte: propre.carte(g?.carte), perso: a(persos, g?.perso) ? g.perso : 'swat', classe: propre.classe(g?.classe) }; },
  salon(s, persos) {
    const vue = (m, i) => (a(CARTES, m) && (CARTES[m].vues.includes(i) || i === 'nuit' || i === 'nuit2') ? i : a(CARTES, m) ? CARTES[m].vues[0] : ''), L = x => (Array.isArray(x) ? x.slice(0, 10) : []), r = s?.regles ? propre.regles(s.regles) : null;
    return { type: 'net', phase: ['attente', 'vote', 'choisi'].includes(s?.phase) && (s.phase !== 'choisi' || r) ? s.phase : 'attente', n: Math.round(Math.max(2, Math.min(10, nb(s?.n)))), t: s?.t == null ? Infinity : nb(s.t, 600), style: ['prive', 'zombie'].includes(s?.style) ? s.style : 'vote', ouvert: !!s?.ouvert, groupe: !!s?.groupe, amis: !!s?.amis, regles: r, img: r ? vue(r.map, s.img) : '', gens: L(s?.gens).map(g => propre.joueur(g, persos)), props: L(s?.props).filter(p => p?.hasard || (a(CARTES, p?.map) && a(GM, p?.mode))).map(p => ({ hasard: !!p.hasard, map: p.map, mode: p.mode, hard: !!p.hard, nuit: !!p.nuit, img: p.hasard ? '' : vue(p.map, p.img), voix: L(p.voix).map(x => texte(x, 24)) })), suite: [] };
  },
};
// ---------------------------------------------------------------- connexion
let charge; const lib = () => (charge ??= new Promise((ok, non) => { const s = document.createElement('script'); s.src = './lib/peerjs/peerjs.min.js'; s.onload = ok; s.onerror = () => { charge = null; non(new Error('Fichier du mode en ligne introuvable.')); }; document.head.append(s); }));
const ERREURS = { 'peer-unavailable': 'Aucune partie avec ce code. Vérifie-le avec ton ami.', network: "Pas de connexion au service de mise en relation. Vérifie ta connexion internet.", 'server-error': 'Le service de mise en relation ne répond pas. Réessaie dans un instant.', 'socket-error': 'Le service de mise en relation ne répond pas. Réessaie dans un instant.', 'browser-incompatible': 'Ce navigateur ne permet pas le jeu en ligne. Essaie avec Chrome ou Edge.' };
const dire = e => new Error(ERREURS[e?.type] || 'La connexion a échoué. Réessaie.');
export const codePropre = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
function ouvrirPeer(id) { return new Promise((ok, non) => { const p = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 }), t = setTimeout(() => { p.destroy(); non(dire({ type: 'network' })); }, 15000); const rate = e => { clearTimeout(t); p.destroy(); non(e); }; p.once('open', () => { clearTimeout(t); p.off('error', rate); ok(p); }); p.on('error', rate); }); }
export async function heberger(ouvert = false, { code: voulu = '', prevenir } = {}) {
  if (!prevenir) quitter(); const avant = peer; await lib(); let peer_ = null, code_ = ''; const prendre = async c => { peer_ = await ouvrirPeer(PREFIXE + c); code_ = c; }; if (voulu) { for (let i = 0; ; i++) try { await prendre(voulu); break; } catch (e) { if (e.type !== 'unavailable-id' || i > 5) throw e.type ? dire(e) : e; await new Promise(r => setTimeout(r, 1200)); } } else if (ouvert) { for (let i = 1; ; i++) { if (i > SALONS) throw new Error('Toutes les parties ouvertes sont prises. Crée une partie avec un code.'); try { await prendre('SALON' + i); break; } catch (e) { if (e.type !== 'unavailable-id') throw e.type ? dire(e) : e; } } } else for (let i = 0; ; i++) { const n = crypto.getRandomValues(new Uint8Array(6)), code = [...n].map(x => LETTRES[x % LETTRES.length]).join(''); try { await prendre(code); break; } catch (e) { if (e.type !== 'unavailable-id' || i > 3) throw e.type ? dire(e) : e; } }
  if (prevenir) { if (peer !== avant) { peer_.destroy(); throw new Error('Le groupe a changé. Réessaie.'); } prevenir(code_); await new Promise(r => setTimeout(r, 300)); quitter(); } peer = peer_; NET.code = code_;
  NET.role = 'hote'; NET.id = 0; NET.monId = peer.id; let suivant = 1; const p = peer; p.on('error', () => {}); p.on('call', a => NET.appel(a)); p.on('disconnected', () => { setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect(); }, 2000); });
  p.on('connection', c => {
    let q = null; c.on('data', m => { if (!m || typeof m !== 'object' || peer !== p) return; if (!q) { if (m.k === 'sonde') { c.send({ k: 'info', v: VERSION, n: NET.pairs.size + 1, max: NET.max, libre: NET.pairs.size + 1 < NET.max && !NET.refus?.(), ...NET.info() }); return; } if (m.k !== 'salut') return; const non = m.v !== VERSION ? "Vous n'avez pas la même version du jeu." : NET.pairs.size + 1 >= NET.max ? 'Le salon est complet.' : NET.refus?.(); if (non) { c.send({ k: 'refus', t: non }); setTimeout(() => c.close(), 800); return; } q = { id: suivant++, c, vu: performance.now() }; NET.pairs.set(q.id, q); c.send({ k: 'bienvenue', id: q.id }); NET.arrive(q.id, m); return; } q.vu = performance.now(); if (m.k === 'ping') q.charge = !!m.c; else if (NET.pairs.has(q.id)) NET.recevoir(m, q.id); });
    const fin = () => { if (q) sortir(q.id); }; c.on('close', fin); c.on('error', fin); setTimeout(() => { if (!q) c.close(); }, 15000);
  }); return NET.code;
}
function sortir(id) { const q = NET.pairs.get(id); if (!q) return; NET.pairs.delete(id); try { q.c.close(); } catch { /* déjà fermée */ } NET.parti(id); }
// demande à toutes les parties ouvertes si elles ont de la place
export async function sonder() {
  await lib(); let p; try { p = await ouvrirPeer(); } catch (e) { throw dire(e); } const L = [], vus = new Set(); return new Promise(ok => {
    const fin = () => { clearTimeout(t); p.destroy(); ok(L); }, t = setTimeout(fin, 5000), fait = i => { vus.add(i); if (vus.size >= SALONS) fin(); };
    p.on('error', e => { const m = /SALON(\d)/.exec(e.message || ''); if (m) fait(+m[1]); });
    for (let i = 1; i <= SALONS; i++) { const c = p.connect(PREFIXE + 'SALON' + i, { reliable: true, serialization: 'json' }); c.on('open', () => c.send({ k: 'sonde', v: VERSION })); c.on('data', m => { if (m?.k !== 'info' || vus.has(i)) return; if (m.v === VERSION) L.push({ code: 'SALON' + i, n: nb(m.n, 10), max: nb(m.max, 10), libre: !!m.libre, bientot: !!m.bientot }); fait(i); }); c.on('error', () => fait(i)); }
  });
}
export async function rejoindre(code, moi) {
  quitter(); await lib(); code = codePropre(code); if (code.length !== 6) throw new Error('Le code fait 6 caractères.'); try { peer = await ouvrirPeer(); } catch (e) { throw dire(e); } const p = peer;
  return new Promise((ok, non) => {
    let recu = false; const rate = e => { if (recu) return; recu = true; clearTimeout(t); if (peer === p) quitter(); non(e); }, t = setTimeout(() => rate(new Error('Pas de réponse. Le réseau de ton ami ou le tien bloque peut-être la connexion directe.')), 20000), c = p.connect(PREFIXE + code, { reliable: true, serialization: 'json' });
    p.on('error', e => rate(dire(e))); p.on('call', a => NET.appel(a)); c.on('open', () => c.send({ k: 'salut', v: VERSION, ...moi })); c.on('error', () => rate(dire()));
    c.on('data', m => { if (!m || typeof m !== 'object' || peer !== p) return; vuHote = performance.now(); if (m.k === 'ping') hoteCharge = !!m.c; if (recu) { if (NET.role === 'invite' && m.k !== 'ping') NET.recevoir(m, 0); return; } if (m.k === 'refus') rate(new Error(texte(m.t, 120))); else if (m.k === 'bienvenue') { recu = true; clearTimeout(t); hote = c; NET.role = 'invite'; NET.monId = p.id; NET.id = nb(m.id); NET.code = code; ok(); } });
    c.on('close', () => { if (!recu) rate(dire()); else if (hote === c) { quitter(); NET.parti(0); } });
  });
}
export function quitter() { const p = peer; if (p) NET.fermeture?.(); peer = hote = null; NET.role = null; NET.monId = ''; NET.code = ''; NET.id = 0; NET.pairs.clear(); if (p) setTimeout(() => p.destroy(), 60); }
// à l'hôte pour un invité, à tout le monde pour l'hôte (sauf un joueur, si demandé)
export function dis(m, sauf = -1) { if (NET.role === 'invite') { if (hote?.open) hote.send(m); } else if (NET.role === 'hote') for (const q of NET.pairs.values()) if (q.id !== sauf && q.c.open) q.c.send(m); }
export const pidDe = id => NET.pairs.get(id)?.c.peer || '';
NET.appeler = (pid, flux) => peer?.call(pid, flux);
export function disA(id, m) { const q = NET.pairs.get(id); if (q?.c.open) q.c.send(m); }
// Horloge à part : une page cachée ne dessine plus, mais le match des autres doit continuer.
const h = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }))); let tPing = 0, tTic = 0, hoteCharge = false;
// une grande map occupe tout le navigateur : on prévient les autres, qui attendent plus longtemps avant de nous croire partis
export function enCharge(oui) { NET.charge = oui; if (NET.role) dis({ k: 'ping', c: oui ? 1 : 0 }); }
h.onmessage = () => { if (!NET.role) return; const t = performance.now(); if (t - tTic > 2500) { vuHote = Math.max(vuHote, t); for (const q of NET.pairs.values()) q.vu = Math.max(q.vu, t); } tTic = t; if (t - tPing > 2000) { tPing = t; dis({ k: 'ping', c: NET.charge ? 1 : 0 }); if (NET.role === 'hote') { for (const q of [...NET.pairs.values()]) if (t - q.vu > (q.charge ? PATIENCE : SILENCE)) sortir(q.id); } else if (t - vuHote > (hoteCharge ? PATIENCE : SILENCE)) { quitter(); NET.parti(0); } } NET.tic(t); };
addEventListener('pagehide', () => { NET.pairs.forEach(q => q.c.close()); hote?.close(); });
