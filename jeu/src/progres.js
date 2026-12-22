// Progression : xp, niveaux 1 à 50, 3 prestiges et statistiques. Gardée sur ce PC, et sur le compte si on est connecté.
const CLE = 'bismilshot_progres', VIDE = { xp: 0, prestige: 0, matchs: 0, victoires: 0, tues: 0, morts: 0, tetes: 0, couteau: 0, tirs: 0, touches: 0, temps: 0 }, n0 = x => (Number.isFinite(+x) && +x > 0 ? Math.floor(+x) : 0);
export const NMAX = 50, PMAX = 3, seuil = n => 400 * (n - 1) + 30 * (n - 1) * n, XPMAX = seuil(NMAX); // xp totale pour atteindre le niveau n
const net = o => { const r = {}; for (const k in VIDE) r[k] = n0(o?.[k]); r.xp = Math.min(XPMAX, r.xp); r.prestige = Math.min(PMAX, r.prestige); return r; };
let local = net((() => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } })()), compte = null;
export const progres = () => compte || local;
export const poserCompte = p => { compte = p ? net(p) : null; };
export function niveau(p = progres()) { let n = 1; while (n < NMAX && p.xp >= seuil(n + 1)) n++; const a = seuil(n), b = n < NMAX ? seuil(n + 1) : a; return { n, dans: p.xp - a, sur: b - a, k: n < NMAX ? (p.xp - a) / (b - a) : 1, prestige: p.prestige }; }
// même calcul que dans la base de données
export const gain = m => m.tues * 100 + m.tetes * 25 + m.couteau * 50 + m.temps + (m.gagne ? 300 : 100);
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(local)); } catch { /* navigation privée */ } };
export function ajouterMatch(m) { const p = compte || local; p.xp = Math.min(XPMAX, p.xp + gain(m)); p.matchs++; p.victoires += m.gagne ? 1 : 0; for (const k of ['tues', 'morts', 'tetes', 'couteau', 'tirs', 'touches', 'temps']) p[k] += m[k]; if (!compte) garder(); }
export const peutPrestige = () => progres().xp >= XPMAX && progres().prestige < PMAX;
export function prestigeLocal() { if (compte || !peutPrestige()) return; local.prestige++; local.xp = 0; garder(); }
// insigne : chevrons par dizaine de niveaux, étoile par prestige
export function insigne(n, pr = 0) { const c = ['#b9b39f', '#c98a4b', '#d9dde0', '#f0c04a'][pr], k = Math.min(4, Math.floor(n / 10)), v = Array.from({ length: k }, (_, i) => `<path d="M9 ${35 - i * 5}l11 5 11-5" fill="none" stroke="${c}" stroke-width="2.6"/>`).join(''), s = Array.from({ length: pr }, (_, i) => `<path transform="translate(${20 + (i - (pr - 1) / 2) * 9} 7)" d="M0-4.200 1.200-1.300 4.200-1.300 1.800.600 2.700 3.600 0 1.800-2.700 3.600-1.800.600-4.200-1.300-1.200-1.300z" fill="${c}"/>`).join(''); return `<svg class="insigne" viewBox="0 0 40 48" role="img" aria-label="Niveau ${n}${pr ? ', prestige ' + pr : ''}"><path d="M3 3h34v27L20 45 3 30z" fill="#14150f" stroke="${c}" stroke-width="2.4"/>${s}<text x="20" y="${k > 2 ? 21 : 24}" text-anchor="middle" fill="#f1ecdd" font-size="13" font-weight="700" font-family="Bahnschrift,sans-serif">${n}</text>${v}</svg>`; }
