// Missions de skins : chaque arme débloque ses skins avec les tirs à la tête faits avec elle. L'or est le dernier, à 1000.
import { SKINS, ARMES, apercuSkin } from './armes.js';
import { tetesArme, noterTete as compter, noterBombe, bombes, bombesLigne } from './progres.js';
export { noterBombe, bombes, bombesLigne };
export const PALIERS = { origine: 0, vestiaire: 10, corail: 25, piste: 50, givre: 100, onde: 175, minuit: 275, neon: 400, facettes: 650, or: 1000 };
export const ORDRE = Object.keys(PALIERS).filter(k => SKINS[k]).concat(Object.keys(SKINS).filter(k => !(k in PALIERS)));
export const palier = skin => PALIERS[skin] ?? 0;
// pour l'instant tout est ouvert à tous ; passer à false remet les paliers. Les tirs à la tête restent comptés.
export const LIBRE = true;
export const debloque = (arme, skin) => !!SKINS[skin] && (LIBRE || tetesArme(arme) >= palier(skin));
export const skinPermis = (arme, skin) => (debloque(arme, skin) ? skin : 'origine');
// classe enregistrée avec un skin verrouillé : retour à « origine », sans toucher au reste
export const classePermise = l => { l.sp = skinPermis(l.p, l.sp); l.ss = skinPermis(l.s, l.ss); return l; };
export function avance(arme) {
  const tetes = tetesArme(arme), paliers = ORDRE.map(k => ({ skin: k, nom: SKINS[k].nom, but: palier(k), ok: LIBRE || tetes >= palier(k) })), i = paliers.findIndex(p => !p.ok), s = paliers[i], d = i > 0 ? paliers[i - 1].but : 0;
  return { tetes, paliers, faits: paliers.filter(p => p.ok).length, suivant: s ? { ...s, reste: s.but - tetes, k: (tetes - d) / (s.but - d) } : null };
}
// renvoie le skin qui vient d'être débloqué, sinon null
export function noterTete(arme) { if (!ARMES[arme]) return null; const n = compter(arme), k = ORDRE.find(x => palier(x) === n && n > 0); return k && !LIBRE ? { skin: k, nom: SKINS[k].nom, arme: ARMES[arme].nom } : null; }
const CADENAS = '<svg class="cadenas" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.400 0h5.200V7a2.600 2.600 0 0 0-5.200 0z"/></svg>';
// grille de l'armurerie : même bouton data-skin qu'avant, plus l'état verrouillé et la mission en cours
export function grilleSkins(arme, actif, attr = '', vignette = p => `<i style="background:${apercuSkin(p.skin).replace(/"/g, "'")}">${p.ok ? '' : CADENAS}</i>`) {
  const a = avance(arme), n = x => x.toLocaleString('fr-FR');
  if (LIBRE) return `<div class="skins">${a.paliers.map(p => `<button ${attr} class="skin ${p.skin === actif ? 'actif' : ''}" data-skin="${p.skin}">${vignette(p)}<b>${p.nom}</b><small>Disponible</small></button>`).join('')}</div>`;
  return `<div class="mission"><div><b>${n(a.tetes)} tir${a.tetes > 1 ? 's' : ''} à la tête</b><span>${a.suivant ? `Encore ${n(a.suivant.reste)} avec cette arme pour ${a.suivant.nom}` : 'Tous les skins de cette arme sont débloqués'}</span></div><div class="mbarre"><i style="width:${(a.suivant ? a.suivant.k : 1) * 100}%"></i></div></div>
    <div class="skins">${a.paliers.map(p => `<button ${attr} class="skin ${p.skin === actif ? 'actif' : ''} ${p.ok ? '' : 'verrou'}" ${p.ok ? `data-skin="${p.skin}"` : 'aria-disabled="true"'}>${vignette(p)}<b>${p.nom}</b><small>${p.but ? `${n(Math.min(a.tetes, p.but))} / ${n(p.but)}` : 'Libre'}</small></button>`).join('')}</div>`;
}
export { CADENAS };
