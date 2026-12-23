// Comptes et amis. Le mot de passe part directement au service de connexion, il n'est jamais gardé par le jeu.
import { BDD } from './bdd.js';
import { poserCompte, SESSION } from './progres.js';
const CLE = 'bismilshot_session'; export const CPT = { pret: !!BDD.url, moi: null, amis: [], invitations: [], envois: {}, sansInvit: false, message: '', occupe: false }; let ses = (() => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } })(), change = () => {}, etat = () => '';
export const brancherComptes = o => { change = o.change; etat = o.partie; };
const FR = [[/invalid login/i, 'E-mail ou mot de passe incorrect'], [/already registered|already exists/i, 'Un compte existe déjà avec cet e-mail'], [/not confirmed/i, 'Confirme d’abord ton e-mail avec le lien reçu'], [/different from the old/i, 'Choisis un mot de passe différent de l’ancien'], [/password/i, 'Mot de passe trop faible : 8 caractères au moins'], [/email rate limit/i, 'Trop de mails envoyés pour l’instant. Réessaie dans une heure.'], [/rate limit|too many|only request this/i, 'Trop d’essais, attends quelques minutes'], [/not authorized|sending .*(mail|email)/i, 'Le mail n’a pas pu partir vers cette adresse. Préviens le créateur du jeu.'], [/email|e-mail/i, 'Cet e-mail n’est pas valide'], [/fetch|network/i, 'Pas de connexion à la base']];
const lisible = t => FR.find(([r]) => r.test(t))?.[1] || t;
async function envoyer(chemin, corps, jeton, method = 'POST') { let r; try { r = await fetch(BDD.url + chemin, { method, headers: { apikey: BDD.cle, 'content-type': 'application/json', ...(jeton ? { authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(corps || {}), signal: AbortSignal.timeout(12000) }); } catch { throw new Error('Pas de connexion à la base'); } const t = await r.text(), d = t ? JSON.parse(t) : null; if (!r.ok) { const e = new Error(lisible(d?.message || d?.msg || d?.error_description || 'Erreur ' + r.status)); e.code = r.status; e.nom = d?.error_code || d?.code || (/not confirmed/i.test(d?.msg || d?.error_description || '') ? 'email_not_confirmed' : ''); throw e; } return d; }
const garder = d => { ses = d ? { a: d.access_token, r: d.refresh_token, x: Date.now() + (d.expires_in - 60) * 1000 } : null; try { ses ? localStorage.setItem(CLE, JSON.stringify(ses)) : localStorage.removeItem(CLE); } catch { /* navigation privée */ } };
let renouv = null; async function jeton() { if (!ses) throw new Error('Connecte-toi d’abord'); if (Date.now() < ses.x) return ses.a; renouv ??= envoyer('/auth/v1/token?grant_type=refresh_token', { refresh_token: ses.r }).then(garder, e => { if (e.code >= 400 && e.code < 500) sortir(); throw e; }).finally(() => { renouv = null; }); await renouv; return ses.a; }
const rpc = async (f, o) => envoyer('/rest/v1/rpc/' + f, o, await jeton());
const poser = p => { CPT.moi = p; poserCompte(p); };
function sortir() { garder(null); CPT.amis = []; CPT.invitations = []; poser(null); }
// renvoie le résultat, ou faux si ça n'a pas marché (CPT.message dit pourquoi)
async function faire(f) { if (CPT.occupe) return false; CPT.occupe = true; CPT.message = CPT.code = ''; change(); let r = false; try { r = await f() ?? true; } catch (e) { CPT.message = e.message; CPT.code = e.nom; } CPT.occupe = false; change(); return r; }
// adresse en attente de vérification, pour reprendre après un rechargement
const ATT = 'bismilshot_attente', attendre = m => { try { m ? localStorage.setItem(ATT, m) : localStorage.removeItem(ATT); } catch { /* navigation privée */ } }; export const attente = () => { try { return localStorage.getItem(ATT) || ''; } catch { return ''; } }, oublierAttente = () => attendre('');
const retour = () => '?redirect_to=' + encodeURIComponent(location.origin + location.pathname);
const charger = async () => { poser(await rpc('mon_profil')); attendre(''); if (CPT.moi) CPT.amis = await rpc('mes_amis'); };
export const connecte = () => !!ses;
// sans compte, on joue en invité. (« compte=1 » ne sert qu'aux essais sur ce PC, avec ?test)
const essai = (q => q.has('test') && q.has('compte'))(new URLSearchParams(location.search)); export const invite = () => CPT.pret && !ses && !essai; SESSION.invite = invite;
// lien reçu par mail : la session est après le « # ». On la lit, puis on l'efface de l'adresse.
function lireLien() { const h = new URLSearchParams(location.hash.slice(1)), a = h.get('access_token'), type = h.get('type'); if (!a && !h.get('error_code') && !h.get('error')) return; history.replaceState(null, '', location.pathname + location.search); if (a && h.get('refresh_token')) { garder({ access_token: a, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600 }); CPT.arrivee = type === 'recovery' ? 'mdp' : 'valide'; } else CPT.arrivee = 'perime'; }
export const demarrerComptes = async () => { if (!CPT.pret) return; lireLien(); if (ses) await faire(charger); };
// compte vérifié ou connecté dans un autre onglet : on suit
addEventListener('storage', e => { if (e.key !== CLE) return; try { ses = JSON.parse(e.newValue); } catch { ses = null; } if (ses) { if (!CPT.moi) faire(charger); } else { CPT.amis = []; poser(null); change(); } });
export const connexion = (email, password) => faire(async () => { garder(await envoyer('/auth/v1/token?grant_type=password', { email, password })); await charger(); });
export const inscription = (email, password) => faire(async () => { const d = await envoyer('/auth/v1/signup' + retour(), { email, password }); if (d.access_token) { garder(d); await charger(); return 'pret'; } if ((d.user || d).identities?.length === 0) { const e = new Error('Un compte existe déjà avec cet e-mail. Connecte-toi.'); e.nom = 'user_already_exists'; throw e; } attendre(email); return 'verif'; });
export const renvoyerMail = email => faire(async () => { await envoyer('/auth/v1/resend' + retour(), { type: 'signup', email }); });
export const motDePasseOublie = email => faire(async () => { await envoyer('/auth/v1/recover' + retour(), { email }); });
export const changerPasse = password => faire(async () => { await envoyer('/auth/v1/user', { password }, await jeton(), 'PUT'); });
export const deconnexion = () => faire(async () => { const a = ses?.a; sortir(); if (a) await envoyer('/auth/v1/logout', {}, a).catch(() => {}); });
export const choisirPseudo = p => faire(async () => { poser(await rpc('creer_profil', { p_pseudo: p })); CPT.amis = await rpc('mes_amis'); });
export const ajouterAmi = p => faire(async () => { CPT.message = await rpc('demander_ami', { p_pseudo: p }); CPT.amis = await rpc('mes_amis'); });
export const repondreAmi = (p, oui) => faire(async () => { await rpc('repondre_ami', { p_pseudo: p, oui }); CPT.amis = await rpc('mes_amis'); });
export const prestigeCompte = () => faire(async () => poser(await rpc('passer_prestige')));
export const supprimerCompte = () => faire(async () => { await rpc('supprimer_compte'); sortir(); CPT.message = 'Ton compte et ses données sont supprimés.'; });
export const envoyerMatch = m => { if (CPT.moi) rpc('fin_match', { m }).then(p => { poser(p); change(); }, () => {}); };
// invitations : si la base ne les connaît pas encore, les amis voient quand même le salon dans leur liste
const absente = e => e.code === 404 || e.nom === 'PGRST202'; async function lireInvitations() { if (CPT.sansInvit) return; try { CPT.invitations = await rpc('mes_invitations') || []; } catch (e) { if (absente(e)) CPT.sansInvit = true; } }
export const inviterAmi = (p, code, montrer = true) => faire(async () => { if (montrer) await rpc('presence', { p_partie: code }); if (!CPT.sansInvit) try { await rpc('inviter_ami', { p_pseudo: p, p_code: code }); } catch (e) { if (!absente(e)) throw e; CPT.sansInvit = true; } if (!CPT.sansInvit) CPT.envois[p] = code; });
export const oublierInvitation = p => { CPT.invitations = CPT.invitations.filter(i => i.pseudo !== p); change(); if (CPT.moi && !CPT.sansInvit) rpc('oublier_invitation', { p_pseudo: p }).catch(() => {}); };
// présence, amis et invitations : toutes les 15 s dans les menus, une fois par minute en match
let tVu = 0, enCours = false; export async function pouls(force) { if (!CPT.moi || enCours || (document.hidden && !force)) return; const calme = document.pointerLockElement ? 60000 : 14000; if (!force && Date.now() - tVu < calme) return; tVu = Date.now(); enCours = true; try { await rpc('presence', { p_partie: etat() }); const a = JSON.stringify([CPT.amis, CPT.invitations]); CPT.amis = await rpc('mes_amis'); await lireInvitations(); if (JSON.stringify([CPT.amis, CPT.invitations]) !== a) change(); } catch { /* on réessaie au tour suivant */ } enCours = false; }
setInterval(pouls, 5000);
