// Comptes et amis. Le mot de passe part directement au service de connexion, il n'est jamais gardé par le jeu.
import { BDD } from './bdd.js';
import { poserCompte, SESSION } from './progres.js';
const CLE = 'bismilshot_session'; export const CPT = { pret: !!BDD.url, moi: null, amis: [], message: '', occupe: false }; let ses = (() => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } })(), change = () => {}, etat = () => '';
export const brancherComptes = o => { change = o.change; etat = o.partie; };
const FR = [[/invalid login/i, 'E-mail ou mot de passe incorrect'], [/already registered|already exists/i, 'Un compte existe déjà avec cet e-mail'], [/not confirmed/i, 'Confirme d’abord ton e-mail avec le lien reçu'], [/password/i, 'Mot de passe trop faible : 8 caractères au moins'], [/rate limit|too many/i, 'Trop d’essais, attends quelques minutes'], [/email|e-mail/i, 'Cet e-mail n’est pas valide'], [/fetch|network/i, 'Pas de connexion à la base']];
const lisible = t => FR.find(([r]) => r.test(t))?.[1] || t;
async function envoyer(chemin, corps, jeton) { let r; try { r = await fetch(BDD.url + chemin, { method: 'POST', headers: { apikey: BDD.cle, 'content-type': 'application/json', ...(jeton ? { authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(corps || {}), signal: AbortSignal.timeout(12000) }); } catch { throw new Error('Pas de connexion à la base'); } const t = await r.text(), d = t ? JSON.parse(t) : null; if (!r.ok) { const e = new Error(lisible(d?.message || d?.msg || d?.error_description || 'Erreur ' + r.status)); e.code = r.status; throw e; } return d; }
const garder = d => { ses = d ? { a: d.access_token, r: d.refresh_token, x: Date.now() + (d.expires_in - 60) * 1000 } : null; try { ses ? localStorage.setItem(CLE, JSON.stringify(ses)) : localStorage.removeItem(CLE); } catch { /* navigation privée */ } };
let renouv = null; async function jeton() { if (!ses) throw new Error('Connecte-toi d’abord'); if (Date.now() < ses.x) return ses.a; renouv ??= envoyer('/auth/v1/token?grant_type=refresh_token', { refresh_token: ses.r }).then(garder, e => { if (e.code >= 400 && e.code < 500) sortir(); throw e; }).finally(() => { renouv = null; }); await renouv; return ses.a; }
const rpc = async (f, o) => envoyer('/rest/v1/rpc/' + f, o, await jeton());
const poser = p => { CPT.moi = p; poserCompte(p); };
function sortir() { garder(null); CPT.amis = []; poser(null); }
async function faire(f) { if (CPT.occupe) return; CPT.occupe = true; CPT.message = ''; change(); try { await f(); } catch (e) { CPT.message = e.message; } CPT.occupe = false; change(); }
const charger = async () => { poser(await rpc('mon_profil')); if (CPT.moi) CPT.amis = await rpc('mes_amis'); };
export const connecte = () => !!ses;
// sans compte, on joue en invité. (« compte=1 » ne sert qu'aux essais sur ce PC, avec ?test)
const essai = (q => q.has('test') && q.has('compte'))(new URLSearchParams(location.search)); export const invite = () => CPT.pret && !ses && !essai; SESSION.invite = invite;
export const demarrerComptes = () => { if (CPT.pret && ses) faire(charger); };
export const connexion = (email, password) => faire(async () => { garder(await envoyer('/auth/v1/token?grant_type=password', { email, password })); await charger(); });
export const inscription = (email, password) => faire(async () => { const d = await envoyer('/auth/v1/signup', { email, password }); if (d.access_token) { garder(d); await charger(); } else CPT.message = 'Compte créé. Ouvre le lien reçu par e-mail, puis connecte-toi.'; });
export const deconnexion = () => faire(async () => { const a = ses?.a; sortir(); if (a) await envoyer('/auth/v1/logout', {}, a).catch(() => {}); });
export const choisirPseudo = p => faire(async () => { poser(await rpc('creer_profil', { p_pseudo: p })); CPT.amis = await rpc('mes_amis'); });
export const ajouterAmi = p => faire(async () => { CPT.message = await rpc('demander_ami', { p_pseudo: p }); CPT.amis = await rpc('mes_amis'); });
export const repondreAmi = (p, oui) => faire(async () => { await rpc('repondre_ami', { p_pseudo: p, oui }); CPT.amis = await rpc('mes_amis'); });
export const prestigeCompte = () => faire(async () => poser(await rpc('passer_prestige')));
export const supprimerCompte = () => faire(async () => { await rpc('supprimer_compte'); sortir(); CPT.message = 'Ton compte et ses données sont supprimés.'; });
export const envoyerMatch = m => { if (CPT.moi) rpc('fin_match', { m }).then(p => { poser(p); change(); }, () => {}); };
// présence : une fois par minute, avec le code de la partie si on attend du monde
setInterval(async () => { if (!CPT.moi || document.hidden) return; try { await rpc('presence', { p_partie: etat() }); const a = JSON.stringify(CPT.amis); CPT.amis = await rpc('mes_amis'); if (JSON.stringify(CPT.amis) !== a) change(); } catch { /* on réessaie à la minute suivante */ } }, 60000);
