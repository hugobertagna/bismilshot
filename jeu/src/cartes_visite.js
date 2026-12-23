// Grand panneau : cartes de visite, emblèmes, drapeaux, titres. Rend du HTML ; options.js garde la main sur l'enregistrement.
import { CARTES, DRAPEAUX, FAMILLES, CLUB, FONDS, EMBLEMES, FORMES, TITRES, CARTE, CONDITIONS, imageCarte, fondCarte, embleme, passe, esc } from './carte.js';
import { acquis, niveau, bombes, bombesLigne } from './progres.js';
import { CADENAS } from './missions.js';
const ONGLETS = { cartes: 'Cartes', emblemes: 'Emblèmes', drapeaux: 'Drapeaux', titres: 'Titres' }, nf = n => Math.floor(n).toLocaleString('fr-FR');
const etat = { onglet: 'cartes', famille: 'toutes', essai: null }; // essai = élément verrouillé montré dans l'aperçu
const MESURE = {
  niveau: [() => (acquis().prestige ? 50 : niveau(acquis()).n), n => `Atteins le niveau ${n}`], prestige: [() => acquis().prestige, n => `Passe le prestige ${n}`], tues: [() => acquis().tues, n => `Élimine ${nf(n)} adversaires`], tetes: [() => acquis().tetes, n => `Réussis ${nf(n)} tirs à la tête`], victoires: [() => acquis().victoires, n => `Gagne ${nf(n)} matchs`], matchs: [() => acquis().matchs, n => `Joue ${nf(n)} matchs`], couteau: [() => acquis().couteau, n => `Élimine ${nf(n)} adversaires au couteau`], morts: [() => acquis().morts, n => `Meurs ${nf(n)} fois`], tirs: [() => acquis().tirs, n => `Tire ${nf(n)} balles`],
  temps: [() => acquis().temps / 3600, n => `Joue ${nf(n / 3600)} heures`, 3600], bombes: [bombes, n => (n > 1 ? `Déclenche ${n} bombes nucléaires` : 'Déclenche une bombe nucléaire')], ligne: [bombesLigne, () => 'Déclenche une bombe nucléaire dans une partie en ligne']
};
export function condition(q) { if (!q) return { ok: true, k: 1, texte: 'Libre' }; const [quoi, n] = q, m = MESURE[quoi], but = n / (m[2] || 1), a = Math.min(but, m[0]()); return { ok: a >= but, k: a / but, texte: m[1](n), compte: `${nf(a)} / ${nf(but)}` }; }
const qui = { fond: k => condition((CARTES[k] || DRAPEAUX[k])?.[3]), embleme: k => condition(CONDITIONS[k]) }, brut = s => String(s).normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
const LIES = {}; for (const k in CARTES) LIES[brut(CARTES[k][0])] = k; for (const k in DRAPEAUX) if (DRAPEAUX[k][1] === 'invente') LIES[brut(DRAPEAUX[k][0])] = k;
export const titrePermis = t => { const k = LIES[brut(t)]; return k ? qui.fond(k) : condition(null); };
// ma propre carte : ce qui est verrouillé revient au choix de départ, le nombre de bombes est toujours le vrai
export function carteMoi(c) { if (!qui.fond(c.fond).ok) c.fond = CARTE.fond; if (!qui.embleme(c.embleme).ok) c.embleme = CARTE.embleme; if (!titrePermis(c.titre).ok) c.titre = CARTE.titre; c.bombes = bombes(); return c; }
const vignette = (k, nom, img, c, actif) => { const q = qui.fond(k); return `<button class="cv ${actif ? 'actif' : ''} ${q.ok ? '' : 'verrou'}" data-cv="fond,${k}" aria-pressed="${actif}" title="${esc(nom)}${q.ok ? '' : ' : ' + q.texte}">${img ? `<img src="${imageCarte(k, 1)}" alt="" loading="lazy" width="512" height="128">` : `<i style="background:${fondCarte(k)}"></i>`}<b>${esc(nom)}</b>${q.ok ? '' : `<span>${CADENAS}${q.compte}</span>`}</button>`; };
const grille = { 
  cartes: c => { const f = etat.famille, L = Object.keys(CARTES).filter(k => f === 'toutes' || CARTES[k][1] === f); return `<div class="familles">${Object.entries(FAMILLES).map(([k, n]) => `<button class="${k === f ? 'actif' : ''}" data-cv="famille,${k}">${n}</button>`).join('')}</div><div class="cvs">${L.map(k => vignette(k, CARTES[k][0], 1, c, k === c.fond)).join('')}${f === 'toutes' || f === 'club' ? CLUB.map(k => vignette(k, FONDS[k], 0, c, k === c.fond)).join('') : ''}</div>`; },
  drapeaux: c => ['pays', 'invente'].map(t => `<h3>${t === 'pays' ? 'Pays' : 'Drapeaux du jeu'}</h3><div class="cvs">${Object.keys(DRAPEAUX).filter(k => DRAPEAUX[k][1] === t).map(k => vignette(k, DRAPEAUX[k][0], 1, c, k === c.fond)).join('')}</div>`).reverse().join(''),
  emblemes: c => `<div class="ems">${Object.keys(EMBLEMES).sort((a, b) => !!EMBLEMES[b][2] - !!EMBLEMES[a][2]).map(k => { const q = qui.embleme(k), n = EMBLEMES[k][0]; return `<button class="em ${k === c.embleme ? 'actif' : ''} ${q.ok ? '' : 'verrou'}" data-cv="embleme,${k}" aria-pressed="${k === c.embleme}" title="${esc(n)}${q.ok ? '' : ' : ' + q.texte}">${embleme({ ...c, embleme: k })}<b>${esc(n)}</b>${q.ok ? '' : `<span>${CADENAS}${q.compte}</span>`}</button>`; }).join('')}</div>`,
  titres: c => { const b = t => { const q = titrePermis(t); return `<button class="${t === c.titre ? 'actif' : ''} ${q.ok ? '' : 'verrou'}" data-cv="titre,${esc(t)}" ${q.ok ? '' : `title="${q.texte}"`}>${q.ok ? '' : CADENAS}${esc(t)}</button>`; }, G = [...Object.values(CARTES).map(x => x[0]), ...Object.values(DRAPEAUX).filter(x => x[1] === 'invente').map(x => x[0])], libre = !TITRES.includes(c.titre) && !G.includes(c.titre); return `<div class="rang"><label for="titre">Écris ton titre</label><input id="titre" type="text" maxlength="26" value="${libre ? esc(c.titre) : ''}" autocomplete="off"></div><h3>Guerre</h3><div class="titres">${G.map(b).join('')}</div><h3>Club</h3><div class="titres">${TITRES.map(b).join('')}</div>`; }
};
const COUL = ['#e9f3f2', '#b9bec4', '#e0b040', '#d8452a', '#8f1414', '#ff8a2a', '#4f6a35', '#19e0d2', '#2f6fd0', '#7d45d8', '#ff5ad8', '#0d1c22'];
const teintes = (c, k, t) => `<div class="rang"><span>${t}</span><div class="ligne">${COUL.map(x => `<button class="teinte ${c[k] === x ? 'actif' : ''}" data-cv="${k},${x}" style="background:${x}" aria-label="${t} ${x}"></button>`).join('')}<input type="color" data-ccouleur="${k}" value="${c[k]}" aria-label="${t}, autre couleur"></div></div>`;
export const apercuCarte = c => { const e = etat.essai, v = e ? { ...c, [e[0]]: e[1], ...(e[0] === 'fond' && CARTES[e[1]] ? { titre: CARTES[e[1]][0] } : {}) } : c; return passe(v, 'immense'); };
export function panneauCartes(c) {
  const e = etat.essai, q = e ? (e[0] === 'titre' ? titrePermis(e[1]) : qui[e[0]](e[1])) : null, n = bombes(), nom = e && (e[0] === 'fond' ? FONDS[e[1]] : e[0] === 'embleme' ? EMBLEMES[e[1]][0] : e[1]);
  return `<div class="cvhaut"><div class="cvap">${apercuCarte(c)}</div><div class="cvinfo">${q && !q.ok ? `<div class="cvverrou">${CADENAS}<div><b>${esc(nom)}</b><span>${q.texte}</span><div class="mbarre"><i style="width:${q.k * 100}%"></i></div><small>${q.compte}</small></div></div>` : ''}
    <div class="rang"><label for="pseudo">Pseudo</label><input id="pseudo" type="text" maxlength="16" value="${esc(c.pseudo)}" autocomplete="off"></div>
    <label class="rang cvb"><span>Afficher mes bombes nucléaires<small>${n ? `${nf(n)} au total, ${nf(bombesLigne())} en ligne` : "Aucune pour l'instant"}</small></span><input type="checkbox" data-cvmontre ${c.montre ? 'checked' : ''}></label></div></div>
    <nav class="cvonglets" role="tablist">${Object.entries(ONGLETS).map(([k, t]) => `<button role="tab" aria-selected="${k === etat.onglet}" class="${k === etat.onglet ? 'actif' : ''}" data-cv="onglet,${k}">${t}</button>`).join('')}</nav>
    ${etat.onglet === 'emblemes' ? `<div class="cvoutils"><div class="rang"><span>Forme du fond</span><div class="ligne">${Object.entries(FORMES).map(([k, f]) => `<button class="${k === c.forme ? 'actif' : ''}" data-cv="forme,${k}">${f[0]}</button>`).join('')}</div></div>${teintes(c, 'a', 'Couleur principale')}${teintes(c, 'b', 'Seconde couleur')}${teintes(c, 'c', 'Fond')}</div>` : ''}
    <div class="cvgrille" data-onglet="${etat.onglet}">${grille[etat.onglet](c)}</div>`;
}
// clic dans le panneau : null = rien à faire, sinon { change } (à enregistrer) et le panneau est à redessiner
export function clicCartes(cible, c) {
  const b = cible.closest?.('[data-cv]'); if (!b) return null; const i = b.dataset.cv.indexOf(','), k = b.dataset.cv.slice(0, i), v = b.dataset.cv.slice(i + 1);
  if (k === 'onglet') { if (ONGLETS[v]) etat.onglet = v; etat.essai = null; return { change: false, haut: true }; } if (k === 'famille') { if (FAMILLES[v]) etat.famille = v; return { change: false, haut: true }; }
  if (!(k === 'fond' ? FONDS[v] : k === 'embleme' ? EMBLEMES[v] : k === 'forme' ? FORMES[v] : k === 'titre' ? 1 : /^[abc]$/.test(k) && /^#[0-9a-f]{6}$/i.test(v))) return null;
  const q = k === 'titre' ? titrePermis(v) : qui[k]?.(v); if (q && !q.ok) { etat.essai = [k, v]; return { change: false, refuse: true }; }
  etat.essai = null; c[k] = v; if (k === 'fond' && (CARTES[v] || DRAPEAUX[v]?.[1] === 'invente')) c.titre = FONDS[v]; return { change: true };
}
export function caseCartes(cible, c) { if (cible.dataset?.cvmontre === undefined) return false; c.montre = cible.checked; c.bombes = bombes(); return true; }
export const oublierEssai = () => { etat.essai = null; };
