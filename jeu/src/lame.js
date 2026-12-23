// Couteau tenu en main : prise, deux coups et jeux de main. Tout est calculé, sans animation enregistrée.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), HAUT = V(0, 1, 0), AZ = V(0, 0, 1), borne = (x, a, b) => Math.max(a, Math.min(b, x)), doux = x => x * x * (3 - 2 * x), part = (t, a, b) => borne((t - a) / (b - a), 0, 1);
export const LAME_A = { nom: 'Couteau', type: 'Arme blanche', lame: true, place: 2, auto: false, cadence: .4, chargeur: 0, reserve: 0, degats: { tete: 0, corps: 0, jambes: 0 }, chute: [1, 2, 1], disp: { hanche: 0, vise: 0, mouv: 0, chauffe: 0 }, recul: [0, 0], visee: .2, zoom: 1, mob: 1.1, rech: 1, canon: .2, mire: [[-.2, .05, 0], [.2, .05, 0]], son: { feutre: true }, bot: { pres: 1.2, loin: 1.8, rafale: [0, 0], pause: [1, 1] }, texte: 'Clic gauche : de gauche à droite. Clic droit : de haut en bas.' };
// f : coup rapide avec une arme en main. h : de gauche à droite. v : de haut en bas. d : durée, c : moment du contact, p : portée
export const COUPS = { f: { d: .62, c: .38, p: 2.15 }, h: { d: .50, c: .40, p: 2.15 }, v: { d: .66, c: .50, p: 2.4 } };
export const JEUX = { toupie: 1.25, lancer: 1.0, mains: 3.1 };
// étapes : [moment, avant, gauche, haut, pointe (avant, gauche, haut), tranchant (avant, gauche, haut)]
const REPOS = [.43, -.135, -.165, .36, .50, .78, .55, .60, -.55], GARDE = [.35, .165, -.225, .45, -.45, .62, .60, -.4, -.45], etape = (t, ...a) => [t, ...a];
const GESTES = {
  h: [etape(0, ...REPOS), etape(.20, .40, .07, -.05, .40, .88, .24, .85, -.40, .10), etape(.42, .52, -.05, -.07, .94, .16, .28, .1, -1, .05), etape(.60, .47, -.20, -.08, .52, -.82, .16, -.80, -.56, 0), etape(.74, .43, -.21, -.13, .55, -.60, .40, -.7, -.6, -.1), etape(1, ...REPOS)],
  v: [etape(0, ...REPOS), etape(.30, .40, -.095, .085, -.18, .26, .93, .97, 0, .22), etape(.40, .42, -.09, .075, .15, .22, .96, .97, 0, -.1), etape(.52, .51, -.06, -.05, .90, .14, .30, .28, 0, -.95), etape(.64, .49, -.03, -.17, .82, .16, -.50, -.50, 0, -.84), etape(.76, .46, -.06, -.19, .80, .20, -.38, -.4, 0, -.9), etape(1, ...REPOS)],
};
function suivre(K, t) { let i = 1; while (i < K.length - 1 && K[i][0] < t) i++; const a = K[i - 1], b = K[i], k = doux(part(t, a[0], b[0])); return a.slice(1).map((x, j) => x + (b[j + 1] - x) * k); }
const melange = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
// prise : couteau dans le repère de la main, lame côté pouce, inclinée vers l'avant
const prise = s => { const a = .70, x = V(-s * Math.cos(a), Math.sin(a), 0), y = V(-s * Math.sin(a), -Math.cos(a), 0), z = V().crossVectors(x, y); return { q: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), p: V(0, .078, -.030) }; };
const PRISE = { Right: prise(1), Left: prise(-1) };
export class Lame {
  constructor(objet, os, c5 = null) { this.o = objet; this.os = os; this.c5 = c5; this.doigts = []; for (const m of ['Right', 'Left']) for (const d of ['Index', 'Middle']) { const a = os[m + d + 'Proximal'], b = os[m + d + 'Intermediate']; if (a && b) this.doigts.push({ m, a, b, ax: b.position.clone().normalize(), qa: a.quaternion.clone(), qb: b.quaternion.clone() }); } this.jeu = null; this.t = 0; this.repos = 0; this.k = 1; this.n = 0; }
  // referme les doigts sur le manche. f : fermeture de chaque main, 0 à 1
  serrer(P, f) { if (this.c5) { for (const m in f) this.c5.fermer(m, f[m]); return; } for (const d of this.doigts) { const k = f[d.m], H = this.os[d.m + 'Hand'].getWorldQuaternion(Q()), tour = (o, but) => { const q = o.getWorldQuaternion(Q()), u = d.ax.clone().applyQuaternion(q), dq = Q().setFromUnitVectors(u, but.applyQuaternion(H).normalize()); P.tournerMonde(o, Q().slerp(dq, k)); }; d.a.quaternion.copy(d.qa); d.b.quaternion.copy(d.qb); d.a.updateMatrixWorld(true); const s = d.m === 'Right' ? 1 : -1; tour(d.a, V(s * .18, .30, -.93)); tour(d.b, V(s * .10, -.92, -.10)); } }
  lacher() { for (const d of this.doigts) { d.a.quaternion.copy(d.qa); d.b.quaternion.copy(d.qb); } this.o.visible = false; }
  sortir() { this.jeu = null; this.repos = 0; this.k = 0; this.o.visible = true; }
  jouer(n) { if (this.jeu) return false; this.jeu = JEUX[n] ? n : Object.keys(JEUX)[this.n++ % 3]; this.t = 0; this.repos = 0; return true; }
  // P : porteur (os, atteindre). base : cou ou œil. coup : 'h', 'v' ou null, r : avancement. mouv : vitesse 0 à 1
  poser(P, base, lacet, tangage, dt, coup, r, mouv = 0, phase = 0) {
    const c = Math.cos(tangage), f = V(Math.sin(lacet) * c, Math.sin(tangage), Math.cos(lacet) * c), g = V().crossVectors(HAUT, f).normalize(), h = V().crossVectors(f, g); this.k = Math.min(1, this.k + dt * 5); const monte = 1 - doux(this.k), tb = performance.now() / 1000;
    const point = (a, b, e) => base.clone().addScaledVector(f, a).addScaledVector(g, b).addScaledVector(h, e), dir = (a, b, e) => V().addScaledVector(f, a).addScaledVector(g, b).addScaledVector(h, e).normalize();
    const pose = e => { const x = dir(e[3], e[4], e[5]), y = dir(e[6], e[7], e[8]).negate(); y.addScaledVector(x, -y.dot(x)).normalize(); return { p: point(e[0], e[1], e[2]), q: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))) }; };
    const vit = e => { const a = e.slice(); a[2] += Math.sin(tb * 1.7) * .0035 - monte * .22 + Math.abs(Math.sin(phase)) * .016 * mouv; a[1] += Math.cos(phase) * .012 * mouv; a[0] -= monte * .06; return a; }, tourne = (w, an) => { const pv = V(.030, 0, 0).applyQuaternion(w.q).add(w.p), q = w.q.clone().multiply(Q().setFromAxisAngle(AZ, an)); return { q, p: pv.sub(V(.030, 0, 0).applyQuaternion(q)) }; };
    if (coup) { this.jeu = null; this.repos = 0; } else if (this.jeu) { this.t += dt; if (this.t >= JEUX[this.jeu]) this.jeu = null; } else this.repos += dt * (1 - mouv);
    let D = coup && GESTES[coup] ? suivre(GESTES[coup], r) : vit(REPOS), G = vit(GARDE); if (coup) G = melange(G, [.26, .22, -.36, .5, -.4, .6, .6, .2, -.45], Math.sin(r * Math.PI)); let lame, u = this.jeu ? this.t / JEUX[this.jeu] : 0;
    if (this.jeu === 'toupie') { const e = Math.sin(u * Math.PI); D = melange(D, [.44, -.075, -.125, .16, .62, .76, .35, .70, -.60], Math.min(1, e * 1.6)); lame = tourne(pose(D), -Math.PI * 6 * doux(part(u, .10, .90))); }
    else if (this.jeu === 'lancer') { const v = part(u, .22, .80), e = Math.sin(Math.min(1, u / .22) * Math.PI) * .035 * (u < .22 ? 1 : 0), a = Math.sin(part(u, .76, 1) * Math.PI) * .03; D = melange(D, [.45, -.080, -.160, .22, .55, .80, .40, .68, -.60], Math.min(1, Math.sin(u * Math.PI) * 2)); D[2] -= e + a; lame = tourne(pose(D), -Math.PI * 4 * v); lame.p.addScaledVector(h, 4 * v * (1 - v) * .205); }
    else if (this.jeu === 'mains') { // de la main droite à la gauche, une toupie, puis retour
      const pr = Math.min(1, part(u, 0, .13)) * (1 - part(u, .88, 1)), Rp = [.44, -.090, -.150, .22, .50, .82, .40, .68, -.55], Lp = [.44, .090, -.150, .22, -.50, .82, .40, -.68, -.55]; D = melange(D, Rp, doux(pr)); G = melange(G, Lp, doux(Math.min(1, part(u, .04, .20)) * (1 - part(u, .84, 1)))); const A = pose(D), B = pose(G), v1 = part(u, .15, .33), v2 = part(u, .68, .86), k = v1 - v2, v = v2 > 0 ? v2 : v1;
      if (k <= 0) lame = tourne(A, 0); else if (k >= 1) lame = tourne(B, Math.PI * 4 * doux(part(u, .38, .64))); else { const s = v2 > 0 ? 1 : -1; lame = { p: A.p.clone().lerp(B.p, k).addScaledVector(h, 4 * v * (1 - v) * .13), q: A.q.clone().slerp(B.q, k).multiply(Q().setFromAxisAngle(AZ, s * Math.PI * 2 * v)) }; }
    }
    const A = pose(D), B = pose(G); lame ??= A;
    for (const [m, w] of [['Right', A], ['Left', B]]) { const t = (this.c5?.prise || PRISE)[m], q = w.q.clone().multiply(t.q.clone().invert()); const but = w.p.clone().sub(t.p.clone().applyQuaternion(q)); P.atteindre(m, but, q, this.c5 ? V(m === 'Right' ? -.5 : .5, -1, .1) : null); w.e = this.os[m + 'Hand'].getWorldPosition(V()).sub(but); }
    { const g = this.jeu === 'mains' ? borne(part(u, .15, .33) - part(u, .68, .86), 0, 1) : 0; if (lame === A) lame = { p: A.p.clone(), q: A.q }; lame.p.addScaledVector(A.e, 1 - g).addScaledVector(B.e, g); } // le bras n'atteint pas toujours le point visé
    const vol = this.jeu === 'lancer' && u > .22 && u < .80, mains = this.jeu === 'mains', aDroite = !mains || u < .15 || u > .86, aGauche = mains && u > .33 && u < .68; this.serrer(P, { Right: vol || !aDroite ? .45 : this.jeu === 'toupie' ? .7 : 1, Left: aGauche ? .85 : mains ? .4 : .8 });
    const o = this.o, iq = o.parent.getWorldQuaternion(Q()).invert(); o.position.copy(o.parent.worldToLocal(lame.p)); o.quaternion.copy(iq.multiply(lame.q)); o.updateMatrixWorld(true);
  }
}
