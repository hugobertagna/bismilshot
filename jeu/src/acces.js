// Écran de compte : créer, vérifier l'e-mail, choisir son pseudo ; se connecter ; mot de passe oublié.
import { CPT, attente, oublierAttente, connecte, connexion, inscription, renvoyerMail, motDePasseOublie, changerPasse, choisirPseudo } from './comptes.js';
const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), VU = 'bismilshot_acces_vu';
// le mot de passe reste en mémoire le temps de la vérification, jamais enregistré
const E = { etape: 'entree', mode: 'creer', mail: '', passe: '', erreur: '', info: '', voir: false, libre: 0 }; let fermer = () => {}, nommer = () => {}, dessine = '';
const BOITES = [[/@gmail\.|@googlemail\./i, 'Ouvrir Gmail', 'https://mail.google.com/'], [/@(outlook|hotmail|live|msn)\./i, 'Ouvrir Outlook', 'https://outlook.live.com/mail/'], [/@(yahoo|ymail)\./i, 'Ouvrir Yahoo Mail', 'https://mail.yahoo.com/'], [/@(icloud|me|mac)\.com/i, 'Ouvrir iCloud Mail', 'https://www.icloud.com/mail'], [/@(proton|protonmail|pm)\./i, 'Ouvrir Proton Mail', 'https://mail.proton.me/']];
const TITRES = { verif: 'Compte créé', pseudo: 'Compte vérifié', oubli: 'Mot de passe oublié', envoye: 'Mail envoyé', mdp: 'Nouveau mot de passe', perime: 'Lien expiré' };
const passe = (neuf, l) => `<label class="champ"><span>${l}</span><span class="cle"><input id="aPasse" name="password" type="${E.voir ? 'text' : 'password'}" autocomplete="${neuf ? 'new' : 'current'}-password" minlength="${neuf ? 8 : 1}" maxlength="72" required><button type="button" data-a="voir" aria-pressed="${E.voir}">${E.voir ? 'Cacher' : 'Afficher'}</button></span></label>`;
const mail = () => `<label class="champ"><span>Adresse e-mail</span><input id="aMail" name="email" type="email" autocomplete="email" inputmode="email" spellcheck="false" required></label>`;
const pli = (tampon, ok) => `<div class="pli${ok ? ' ok' : ''}"><svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 300 236 138M600 300 364 138"/><path class="rabat" d="M0 0 300 176 600 0z"/></svg><b class="tampon">${tampon}</b><p>${esc(E.mail)}</p></div>`;
const etapes = n => `<ol class="etapes">${['Identifiants', 'Vérification', 'Pseudo'].map((t, i) => `<li class="${i < n ? 'fait' : i === n ? 'ici' : ''}"${i === n ? ' aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`;
const VUES = {
  entree: () => { const neuf = E.mode === 'creer'; return `<div class="modes"><button type="button" data-a="creer" class="${neuf ? 'actif' : ''}" aria-pressed="${neuf}">Créer un compte</button><button type="button" data-a="connexion" class="${neuf ? '' : 'actif'}" aria-pressed="${!neuf}">Se connecter</button></div>${neuf ? etapes(0) : ''}
    <p class="quoi">${neuf ? 'Garde tes niveaux et tes stats d’un PC à l’autre, crée tes 10 classes et ajoute tes amis.' : 'Content de te revoir. Retrouve ta progression et tes amis.'}</p>
    <form>${mail()}${passe(neuf, neuf ? 'Mot de passe (8 caractères au moins)' : 'Mot de passe')}DIRE<div class="ligne"><button class="go">${neuf ? 'Créer mon compte' : 'Se connecter'}</button>${neuf ? '' : '<button type="button" data-a="oubli">Mot de passe oublié</button>'}</div></form>
    <div class="sans"><p>Tu peux aussi jouer tout de suite, avec les classes de base. Rien ne sera enregistré.</p><button type="button" data-a="invite">Jouer sans compte</button></div>`; },
  verif: () => { const b = BOITES.find(([r]) => r.test(E.mail)); return `${etapes(1)}${pli('À vérifier')}<h3>Vérifie ton compte avec le mail qu’on t’a envoyé</h3>
    <p class="quoi">Clique sur le lien dans le mail. Si tu l’ouvres sur ce PC, le jeu continue tout seul. Si tu l’ouvres sur ton téléphone, reviens ici ensuite.</p>DIRE
    <div class="ligne"><button type="button" class="go" data-a="verifie">J’ai vérifié</button>${b ? `<a class="bt" href="${b[2]}" target="_blank" rel="noopener noreferrer">${b[1]}</a>` : ''}</div>
    <div class="sans"><p>Rien reçu ? Regarde dans tes spams, puis renvoie le mail.</p><div class="ligne"><button type="button" data-a="renvoyer"></button><button type="button" data-a="adresse">Changer d’adresse</button></div></div>`; },
  pseudo: () => `${etapes(2)}${E.mail ? pli('Vérifié', true) : ''}<h3>Choisis ton pseudo</h3><p class="quoi">Il s’affiche en match, et tes amis s’en servent pour t’ajouter.</p>
    <form><label class="champ"><span>Pseudo</span><input id="aPseudo" type="text" autocomplete="nickname" maxlength="16" spellcheck="false" required></label>DIRE<div class="ligne"><button class="go">Entrer dans le jeu</button></div></form>`,
  oubli: () => `<p class="quoi">Entre l’adresse de ton compte. Tu recevras un lien pour choisir un nouveau mot de passe.</p><form>${mail()}DIRE<div class="ligne"><button class="go">Envoyer le lien</button><button type="button" data-a="connexion">Annuler</button></div></form>`,
  envoye: () => `${pli('Envoyé')}<h3>Ouvre le lien reçu par mail</h3><p class="quoi">Si un compte existe avec cette adresse, le mail arrive dans quelques minutes. Regarde aussi dans tes spams.</p>DIRE<div class="ligne"><button type="button" class="go" data-a="connexion">Revenir à la connexion</button></div>`,
  mdp: () => `<p class="quoi">Choisis un nouveau mot de passe pour ton compte.</p><form>${passe(true, 'Nouveau mot de passe (8 caractères au moins)')}DIRE<div class="ligne"><button class="go">Enregistrer</button></div></form>`,
  perime: () => `${E.mail ? pli('Expiré') : ''}<h3>Ce lien ne marche plus</h3><p class="quoi">Il a déjà servi ou il est trop vieux. Si tu as déjà vérifié ton compte, connecte-toi. Sinon, demande un nouveau mail.</p>DIRE<div class="ligne"><button type="button" class="go" data-a="connexion">Se connecter</button>${E.mail ? '<button type="button" data-a="renvoyer"></button>' : ''}</div>`,
};
export function dessinerAcces() {
  const z = $('#acces .corps'), cle = E.etape + E.mode + E.voir, neuf = cle !== dessine, avant = Object.fromEntries([...z.querySelectorAll('input')].map(i => [i.id, i.value])), foyer = document.activeElement?.id;
  $('#acces h2').textContent = TITRES[E.etape] || (E.mode === 'creer' ? 'Créer un compte' : 'Connexion');
  if (neuf) {
    dessine = cle; z.innerHTML = VUES[E.etape]().replace('DIRE', '<p class="dire" role="alert"></p>');
    for (const k in avant) { const i = document.getElementById(k); if (i) i.value = avant[k]; } const m = $('#aMail'); if (m && !m.value) m.value = E.mail;
    (document.getElementById(foyer) || [...z.querySelectorAll('form input')].find(i => !i.value))?.focus({ preventScroll: true });
  }
  const d = z.querySelector('.dire'), t = E.erreur || E.info; if (d.textContent !== t) d.textContent = t; d.className = 'dire' + (E.erreur ? ' non' : ''); z.classList.toggle('attend', CPT.occupe); z.querySelectorAll('.go').forEach(b => { b.disabled = CPT.occupe; }); compter();
}
function compter() { const b = $('#acces [data-a=renvoyer]'); if (!b) return; const s = Math.ceil((E.libre - Date.now()) / 1000); b.disabled = s > 0 || CPT.occupe; const t = s > 0 ? `Renvoyer le mail (${s} s)` : 'Renvoyer le mail'; if (b.textContent !== t) b.textContent = t; }
setInterval(compter, 500);
function aller(etape, o) { Object.assign(E, { erreur: '', info: '', voir: false }, o, { etape }); if (!$('#acces').hidden) dessinerAcces(); }
const dire = (erreur, info = '') => { E.erreur = erreur; E.info = info; dessinerAcces(); };
const entrer = () => { E.passe = ''; if (CPT.moi) { aller('entree', { mode: 'connexion' }); fermer(); } else if (connecte()) aller('pseudo'); };
async function valider() {
  const m = $('#aMail')?.value.trim(), p = $('#aPasse')?.value; E.erreur = E.info = '';
  if (E.etape === 'entree' && E.mode === 'creer') { const r = await inscription(m, p); if (r === 'verif') { E.libre = Date.now() + 60000; aller('verif', { mail: m, passe: p }); } else if (r) { E.mail = ''; entrer(); } else if (CPT.code === 'user_already_exists') aller('entree', { mode: 'connexion', mail: m, erreur: CPT.message }); else dire(CPT.message); }
  else if (E.etape === 'entree') { if (await connexion(m, p)) { E.mail = ''; entrer(); } else if (CPT.code === 'email_not_confirmed') aller('verif', { mail: m, passe: p }); else dire(CPT.message); }
  else if (E.etape === 'pseudo') { if (await choisirPseudo($('#aPseudo').value.trim())) { nommer(CPT.moi.pseudo); entrer(); } else dire(CPT.message); }
  else if (E.etape === 'oubli') { if (await motDePasseOublie(m)) aller('envoye', { mail: m }); else dire(CPT.message); }
  else if (E.etape === 'mdp') { if (await changerPasse(p)) entrer(); else dire(CPT.message); }
}
const ACTES = {
  creer: () => aller('entree', { mode: 'creer' }), connexion: () => aller('entree', { mode: 'connexion' }), oubli: () => aller('oubli', { mail: $('#aMail')?.value.trim() || E.mail }),
  voir: () => { E.voir = !E.voir; dessinerAcces(); $('#aPasse')?.focus(); }, invite: () => fermer(), adresse: () => { oublierAttente(); aller('entree', { mode: 'creer', passe: '' }); },
  verifie: async () => { if (!E.passe) return aller('entree', { mode: 'connexion', info: 'Entre ton mot de passe pour continuer.' }); E.erreur = E.info = ''; if (await connexion(E.mail, E.passe)) entrer(); else dire(CPT.code === 'email_not_confirmed' ? 'Ton compte n’est pas encore vérifié. Clique d’abord sur le lien du mail.' : CPT.message); },
  renvoyer: async () => { E.erreur = E.info = ''; const ok = await renvoyerMail(E.mail); if (ok) { E.libre = Date.now() + 60000; if (E.etape === 'perime') return aller('verif', { info: 'Nouveau mail envoyé.' }); } dire(ok ? '' : CPT.message, ok ? 'Nouveau mail envoyé.' : ''); },
};
export const viser = (mode, etape = 'entree') => aller(etape, { mode, mail: E.mail || attente() });
export function brancherAcces(o) {
  fermer = o.fermer; nommer = o.nommer; const z = $('#acces'); z.addEventListener('submit', e => { e.preventDefault(); if (!CPT.occupe) valider(); });
  z.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a && !CPT.occupe) ACTES[a](); });
}
// la base a répondu : lien du mail ouvert ici, ou compte vérifié dans un autre onglet
export function suivreAcces() { if (E.etape === 'verif' && connecte() && !CPT.occupe) entrer(); else if (!$('#acces').hidden) dessinerAcces(); }
// au démarrage : renvoie vrai s'il faut montrer l'écran
export function premierAcces() {
  E.mail = attente(); const a = CPT.arrivee; CPT.arrivee = null; let vu = true; try { vu = !!localStorage.getItem(VU); localStorage.setItem(VU, '1'); } catch { /* navigation privée */ }
  if (a === 'perime') aller('perime'); else if (a === 'mdp') aller('mdp'); else if (connecte()) { if (CPT.moi || CPT.message) return false; aller('pseudo'); } else if (E.mail) aller('verif'); else if (vu) return false; else aller('entree', { mode: 'creer' });
  return true;
}
