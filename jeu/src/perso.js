// Persos : corps vu par les autres (jambes et buste animés séparément) et bras à la première personne.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { eclairer, ambiance } from './rendu.js';
import { ARMES, habiller, peindre, matiere, projeter } from './armes.js';
import { monter, valider, relever, equiperPieces, lieuPoignee, ancres } from './accessoires.js';
const JAMBES = /^(Root|Hips|(Left|Right)(UpperLeg|LowerLeg|Foot|Toes))\./, X = new THREE.Vector3(1, 0, 0), HAUT = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), qa = Q(), qb = Q(), mix = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t), pal = (t, a, b) => doux(Math.max(0, Math.min(1, (t - a) / (b - a))));
let B = null;
// couteau d'origine du jeu : lame courbe à dos cranté, garde et manche rainuré. x vers la pointe.
let formesC; function couteau(amb) {
  if (B.couteau) { const g = clone(B.couteau.scene); g.traverse(o => { if (o.isMesh) { o.material = eclairer(o.material.clone(), 'D', amb); o.frustumCulled = false; } }); g.position.set(.02, .085, .035); g.rotation.set(0, 0, Math.PI / 2); return g; }
  formesC ??= (() => { const s = new THREE.Shape(); s.moveTo(.055, -.016); s.lineTo(.155, -.017); s.quadraticCurveTo(.215, -.012, .238, .014); s.lineTo(.17, .017); for (let i = 0; i < 6; i++) { const x = .165 - i * .014; s.lineTo(x, .017); s.lineTo(x - .005, .011); } s.lineTo(.055, .015); const o = { bevelEnabled: true, bevelThickness: .0012, bevelSize: .003, bevelSegments: 1 }, l = new THREE.ExtrudeGeometry(s, { depth: .0016, ...o }).translate(0, 0, -.0008), m = new THREE.CapsuleGeometry(.0135, .095, 4, 12).rotateZ(Math.PI / 2).scale(1, 1.12, .8); return [l, m, new THREE.BoxGeometry(.010, .056, .024).translate(.056, 0, 0), new THREE.TorusGeometry(.0128, .0022, 6, 16).rotateY(Math.PI / 2)]; })();
  const g = new THREE.Group(), M = (c, k, r) => eclairer(new THREE.MeshStandardMaterial({ color: c, metalness: k, roughness: r }), 'D', amb), a = M(0xaeb4b6, 1, .26), n = M(0x14171a, .1, .7), d = M(0x3a3f42, .9, .4); g.add(new THREE.Mesh(formesC[0], a), new THREE.Mesh(formesC[1], n), new THREE.Mesh(formesC[2], d)); for (const x of [-.034, -.012, .010, .032]) { const t = new THREE.Mesh(formesC[3], d); t.position.x = x; g.add(t); } g.traverse(o => { o.frustumCulled = false; });
  g.position.set(.02, .085, .035); g.rotation.set(0, 0, Math.PI / 2); return g;
}
// opérateurs du jeu, tous sur le même squelette. Modèles CC BY 4.0, auteurs cités dans les crédits.
export const PERSOS = {
  swat: { nom: 'Bastion', role: 'Intervention', texte: 'Casque lourd, cagoule et gilet complet. Toujours le premier à passer la porte.' },
  tactique: { nom: 'Viper', role: 'Éclaireur', texte: 'Bonnet, casque radio et plaques épaisses. Il entend tout avant les autres.' },
  militaire: { nom: 'Fauve', role: 'Assaut', texte: 'Bras nus, gilet chargé de munitions et treillis usé. Il ne connaît que le combat de près.' },
};
export const PERSO0 = 'swat';
import { Lame, COUPS } from './lame.js';
import { mallette, lieuTouche, deroule } from './mallette.js';
import { Etabli } from './etabli.js';
// première personne : manches longues ou retroussées selon l'opérateur, même squelette de main pour tous
const TENUES = { swat: { peau: 'manches', teinte: [.86, .92, 1.02], gant: [1, 1, 1] }, tactique: { peau: 'manches', teinte: [1.16, 1.02, .80], gant: [1.15, 1.05, .92] }, militaire: { peau: 'retroussees', teinte: [1.12, 1.02, .92] } }, ECH_LAME = .0083;
const NOMS5 = { RightUpperArm: 'R_arm', RightLowerArm: 'R_elbow', RightHand: 'R_wrist', LeftUpperArm: 'L_arm', LeftLowerArm: 'L_elbow', LeftHand: 'L_wrist' };
const S0 = { long: new THREE.Vector3(-.0985, 1.542, .4448), poing: new THREE.Vector3(-.0435, 1.535, .5448), q: new THREE.Quaternion(0, -.6946, 0, .7194).normalize(), I: new THREE.Quaternion() };
// il manque la moitié des facettes à la bague arrière de la lunette d'origine (vue en dents de scie) : on pose une bague pleine
function sansCouronne(scene) {
  scene.updateMatrixWorld(true); const M = scene.matrixWorld.clone().invert(), v = V();
  scene.traverse(o => { if (!o.isMesh || !/^ext_visee_nocturne/.test(o.material.name) || !o.geometry.index) return; const p = o.geometry.attributes.position, I = o.geometry.index, T = new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld), out = [], dans = i => { v.fromBufferAttribute(p, i).applyMatrix4(T); const r = Math.hypot(v.y - .0623, v.z); return v.x < -.0455 && r < (v.x < -.0474 ? .0127 : .0109); };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(dans)) out.push(...t); } o.geometry.setIndex(out); });
  const g = new THREE.LatheGeometry([[.0127, -.0479], [.0121, -.0477], [.0106, -.0462], [.0101, -.0440]].map(([r, x]) => new THREE.Vector2(r, x)), 64).rotateZ(-Math.PI / 2).translate(0, .0623, 0), b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'ext_visee_bague', color: 0x0c0c0d, roughness: .5, metalness: .2, side: THREE.DoubleSide })); b.name = 'bague'; projeter(b); scene.add(b);
}
export function preparer(corps, armes, fiche, couteau, gestes, mains) {
  sansCouronne(armes.nocturne[0].scene);
  const perso = gestes; for (const id in armes) relever(id, armes[id][0].scene);
  const bas = {}, haut = {}, plein = {}; for (const c of perso.animations) { plein[c.name] = c; bas[c.name] = new THREE.AnimationClip(c.name + '_b', c.duration, c.tracks.filter(t => JAMBES.test(t.name))); haut[c.name] = new THREE.AnimationClip(c.name + '_h', c.duration, c.tracks.filter(t => !JAMBES.test(t.name))); }
  const gm = {}; for (const c of mains.animations) { const [id, n] = c.name.split('|'); (gm[id] ??= {})[n] = c; }
  B = { mains: mains.scene, gm, fx: mains.scene.userData, couteau, corps, armes, fiche, bas, haut, plein, prise: Object.fromEntries(['Right', 'Left'].map(m => { const f = mains.scene.userData.prise[m], u = new THREE.Vector3(...f.p); return [m, { q: new THREE.Quaternion(...f.q), u, p: u.clone().multiplyScalar(ECH_LAME) }]; })), off: new THREE.Quaternion(...fiche.attache_arme.rotation_xyzw), ap: new THREE.Vector3(...fiche.attache_arme.position) };
}
class Couche {
  constructor(mixer, clips) { this.m = mixer; this.c = clips; this.a = {}; this.n = null; }
  jouer(n, { fondu = .18, vitesse = 1, boucle = true, relance = false } = {}) {
    if (this.n === n && !relance) { this.a[n].timeScale = vitesse; return this.a[n]; } if (!this.c[n]) return null; const p = this.n && this.a[this.n], a = this.a[n] ??= this.m.clipAction(this.c[n]);
    a.reset(); a.setLoop(boucle ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = vitesse; a.setEffectiveWeight(1); a.play(); if (p && p !== a && !fondu) p.stop(); else if (p && p !== a) { a.crossFadeFrom(p, fondu, false); if (/^(Marche|Course|Sprint|Accroupi_m)/.test(n) && /^(Marche|Course|Sprint|Accroupi_m)/.test(this.n)) a.time = p.time / p.getClip().duration * a.getClip().duration; } this.n = n; return a;
  }
}
// ---------------------------------------------------------------- base commune : corps, armes en main, bras articulés
const VERROU = 2.3; // moment du clip de recharge où la main actionne la culasse
class Porteur {
  constructor(vue, id = PERSO0) {
    this.vue = vue; const g = this.g = vue ? new THREE.Group() : clone((B.corps[id] || B.corps[PERSO0]).scene), amb = this.amb = ambiance(vue), os = this.os = {}, jeter = [], mats = new Map(); this.mats = mats; this.peau = [];
    const mat = m => { if (!mats.has(m)) mats.set(m, eclairer(m.clone(), 'D', amb)); return mats.get(m); };
    if (vue) { this.bras5(id, mat); return; }
    g.traverse(o => { if (o.isBone) os[o.name] = o; if (o.isMesh) { const n = o.name + '|' + (o.parent?.name || ''); if (/bras/.test(n) !== vue) jeter.push(o); else { o.material = mat(o.material); o.frustumCulled = false; this.peau.push(o); } } }); jeter.forEach(o => o.removeFromParent());
    const s = this.s = new THREE.Group(); s.quaternion.copy(B.off); s.position.copy(B.ap); os.WeaponSocket.add(s); this.mix = new THREE.AnimationMixer(g); this.sac = {}; this.main = null; this.gl = 0; this.dec = V(); this.incl = Q();
  }
  // vue du joueur : bras à cinq doigts, posés sur l'arme par les gestes de chaque modèle
  bras5(id, mat) {
    const rig = this.rig = clone(B.mains), os = this.os, T = TENUES[id] || TENUES.swat; rig.traverse(o => { os[o.name] = o; }); for (const k in NOMS5) os[k] = os[NOMS5[k]]; const jeter = [];
    rig.traverse(o => { if (o.isMesh) { const gant = T.gant && /^peau_(gant|coque)$/.test(o.name); if (o.name !== 'peau_' + T.peau && !gant) jeter.push(o); else { o.material = mat(o.material); if (o.name !== 'peau_coque') o.material.color.setRGB(...(gant ? T.gant : T.teinte)); o.frustumCulled = false; this.peau.push(o); } } }); jeter.forEach(o => o.removeFromParent());
    this.s = new THREE.Group(); this.s.position.copy(S0.long); this.s.quaternion.copy(S0.q); this.g.add(this.s); this.s.add(rig); this.mix = new THREE.AnimationMixer(rig); this.sac = {}; this.main = null; this.gl = 0; this.dec = V(); this.incl = Q();
  }
  // le mélangeur ne réécrit pas une valeur inchangée : on garde la pose animée et on la rend avant l'image suivante
  garder() { this.pose ??= Object.entries(this.os).filter(([n]) => /^[LR]_/.test(n)).map(([, o]) => [o, Q(), V()]); for (const [o, q, p] of this.pose) { q.copy(o.quaternion); p.copy(o.position); } this.posee = true; }
  rendre() { if (this.posee) for (const [o, q, p] of this.pose) { o.quaternion.copy(q); o.position.copy(p); } }
  // referme les doigts d'une main : pose de départ, pose d'arrivée, avancement
  doigts(m, a, b, k) { const l = m[0]; for (const n in b) if (n[0] === l) { const o = this.os[n]; if (a) o.quaternion.fromArray(a[n]); o.quaternion.slerp(q1.fromArray(b[n]), k); } this.os[m + 'Hand'].updateMatrixWorld(true); }
  // met une arme en main (les armes déjà sorties restent prêtes dans le sac)
  equiper(id, skin = 'origine', acc = null) {
    if (id === 'lame') { if (this.main) this.main.a.visible = false; if (this.fl) this.fl.visible = false; if (!this.jl) { const o = couteau(this.amb); if (!this.vue && this.g.userData.omb) o.traverse(x => x.layers.enable(1)); this.g.add(o); this.jl = new Lame(o, this.os, this.vue ? { prise: B.prise, fermer: (m, k) => this.doigts(m, B.fx.poses.ouvert, B.fx.poses.ferme, k) } : null); } this.blanche = true; this.jl.sortir(); if (this.lame) this.lame.visible = false; return this.main; } if (this.blanche) this.jl.lacher(); this.blanche = false;
    let e = this.sac[id]; if (this.main && this.main !== e) this.main.a.visible = false;
    if (!e) {
      const src = B.armes[id][this.vue ? 0 : 1], a = clone(src.scene), ma = new THREE.AnimationMixer(a); e = this.sac[id] = { id, A: monter(id, null), a, ma, arm: new Couche(ma, Object.fromEntries(src.animations.map(c => [c.name, c]))), pieces: [], skin: null };
      a.traverse(o => { if (o.isMesh) { o.userData.m0 = o.material; o.frustumCulled = false; if (!this.vue && this.g.userData.omb) o.layers.enable(1); e.pieces.push(o); } if (/^chargeur_vide/.test(o.name) && !e.ch) e.ch = o; if (/^chargeur_plein/.test(o.name) && !e.cp) e.cp = o; if (/^culasse/.test(o.name) && !e.cu) e.cu = o; if (/^poignee/.test(o.name) && !e.pg) e.pg = o; if (/^(arc_|lame_[hb]|bascule|cart)/.test(o.name)) (e.arc ??= { t: 0, f: 0, c: 1, r: 0 })[o.name] = o; }); e.ch0 = e.ch?.position.clone(); e.cu0 = e.cu?.position.clone(); this.s.add(a);
    }
    const l = valider(id, acc), cl = JSON.stringify(l), neuf = e.cle !== cl; if (neuf) { e.cle = cl; e.A = monter(id, l); e.plus = equiperPieces(e, l, this.vue, matiere); for (const o of e.plus) { o.frustumCulled = false; if (!this.vue && this.g.userData.omb) o.layers.enable(1); } }
    if (e.skin !== skin || neuf) { const nv = new Map(); for (const o of [...e.pieces, ...e.plus]) { const m = o.userData.m0; if (!nv.has(m)) nv.set(m, peindre(eclairer(habiller(m, skin), 'D', this.amb))); o.material = nv.get(m); } e.mats?.forEach(m => m.dispose()); e.mats = nv; e.skin = skin; }
    e.a.visible = true; this.main = e; this.arm = e.arm; this.fl?.position.set(e.A.canon + .03, e.A.bouche || 0, 0); this.gl = 0; e.arm.n = null; e.ma.stopAllAction(); if (e.cp) e.cp.visible = !e.A.poing; return e;
  }
  tenirLame(e, base, lacet, tangage, dt) { this.g.updateMatrixWorld(true); const v = Math.hypot(e.v.x, e.v.z), t = e.coupe > 0 ? (e.typeCoupe === 'v' ? 'v' : 'h') : null; this.jl.poser(this, base, lacet, tangage, dt, t, t ? 1 - e.coupe / COUPS[t].d : 0, Math.min(1, v / 5) * (e.ausol ? 1 : 0), this.phaseL = (this.phaseL || 0) + dt * v * 2.1); }
  tirArme() { if (this.main.arc) this.main.arc.f = 1; if (this.vue) { this.c.jouer('tir', { boucle: false, fondu: 0, relance: true, vitesse: this.main.id === 'tonnerre' ? 1.38 : 1 }); this.gl = 1; return; } if (this.main.A.poing) this.gl = 1; else this.arm.jouer('Tir_coup', { boucle: false, fondu: 0, relance: true }); }
  finRecharge() { if (this.vue) return; if (!this.main.A.poing) this.arm.jouer('Tir_coup', { boucle: false, fondu: 0, relance: true }); }
  tournerMonde(b, dq) { b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb).invert(); b.quaternion.copy(qb.multiply(q4.copy(dq).multiply(qa))); b.updateMatrixWorld(true); }
  // bras à deux segments : amène la main au point et à l'orientation voulus
  atteindre(cote, cible, quat, pole = null) {
    const o = this.os, U = o[cote + 'UpperArm'], L = o[cote + 'LowerArm'], H = o[cote + 'Hand'], a = v1.setFromMatrixPosition(U.matrixWorld), b = v2.setFromMatrixPosition(L.matrixWorld), c = v3.setFromMatrixPosition(H.matrixWorld), la = a.distanceTo(b), lb = b.distanceTo(c), d = Math.max(.08, Math.min(la + lb - .004, a.distanceTo(cible)));
    const u = v4.subVectors(a, b).normalize(), w = v5.subVectors(c, b).normalize(), axe = new THREE.Vector3().crossVectors(u, w).normalize(), ang = Math.acos(Math.max(-1, Math.min(1, u.dot(w)))), vou = Math.acos(Math.max(-1, Math.min(1, (la * la + lb * lb - d * d) / (2 * la * lb))));
    this.tournerMonde(L, q3.setFromAxisAngle(axe, vou - ang)); c.setFromMatrixPosition(H.matrixWorld); this.tournerMonde(U, q3.setFromUnitVectors(v4.subVectors(c, a).normalize(), v5.subVectors(cible, a).normalize()));
    if (pole) { const n = v4.subVectors(cible, a).normalize().clone(), el = V().setFromMatrixPosition(L.matrixWorld).sub(a), p = pole.clone(); el.addScaledVector(n, -el.dot(n)).normalize(); p.addScaledVector(n, -p.dot(n)).normalize(); this.tournerMonde(U, q3.setFromUnitVectors(el, p)); }
    H.getWorldQuaternion(qa); this.tournerMonde(H, q3.copy(quat).multiply(qa.invert()));
  }
  // corps vu par les autres : chaque main vient se poser sur l'arme, doigts compris. k : force de la prise, dec : décalage dans le repère de l'arme
  mesurer() { const o = this.os; this.md = {}; for (const m of ['Left', 'Right']) { const i = o[m + 'IndexProximal'].position, j = o[m + 'MiddleProximal'].position, c = V().addVectors(i, j).multiplyScalar(.5), f = c.clone().normalize(), s = V().subVectors(i, j); s.addScaledVector(f, -s.dot(f)).normalize(); const L = []; for (const d of ['Index', 'Middle', 'Thumb']) { const a = o[m + d + 'Proximal'], b = o[m + d + 'Intermediate']; if (a && b) L.push([d, a, b, b.position.clone().normalize()]); } this.md[m] = { c, i: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, s, V().crossVectors(f, s))).invert(), L }; } }
  poserMain(m, k = 1, dec = null, serre = 1) {
    if (k <= .001) return; if (!this.md) this.mesurer(); const T = B.fx.tenue[this.main.id][m], D = this.md[m], s = this.s, H = this.os[m + 'Hand'], qs = s.getWorldQuaternion(Q()), f = V().fromArray(T.f), c = V().fromArray(T.s); c.addScaledVector(f, -c.dot(f)).normalize();
    const q = qs.clone().multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, c, V().crossVectors(f, c)))).multiply(D.i), but = V().fromArray(T.k); if (dec) but.add(dec); s.localToWorld(but).sub(D.c.clone().applyQuaternion(q));
    if (k < 1) { but.lerp(H.getWorldPosition(V()), 1 - k); q.slerp(H.getWorldQuaternion(Q()), 1 - k); } this.atteindre(m, but, q);
    for (const [d, a, b, ax] of D.L) for (const [o, n] of [[a, 0], [b, 1]]) { const w = o.getWorldQuaternion(q1.clone()), u = ax.clone().applyQuaternion(w); this.tournerMonde(o, Q().slerp(Q().setFromUnitVectors(u, V().fromArray(T[d][n]).applyQuaternion(qs)), k * serre)); }
  }
  // l'arme reste où l'animation la porte ; la main droite vient l'empoigner, puis la gauche
  empoigner(gauche, dec = null) { const s = this.s; s.updateWorldMatrix(true, false); const M = s.matrixWorld.clone(); this.poserMain('Right'); s.parent.updateWorldMatrix(true, false); M.premultiply(s.parent.matrixWorld.clone().invert()).decompose(s.position, s.quaternion, s.scale); s.updateMatrixWorld(true); this.poserMain('Left', gauche, dec); }
  // pistolet tenu à deux mains, et sa recharge : r = avancement de 0 à 1
  tenirPoing(avant, cote, haut, lacet, tangage, r, vide, dt) {
    const e = this.main, s = this.s; this.g.updateMatrixWorld(true); const W = s.getWorldPosition(V()), qW = s.getWorldQuaternion(Q());
    const f = V(Math.sin(lacet) * Math.cos(tangage), Math.sin(tangage), Math.cos(lacet) * Math.cos(tangage)), g = V().crossVectors(HAUT, f).normalize(), penche = r > 0 ? pal(r, 0, .14) * (1 - pal(r, .82, 1)) : 0;
    const dq = Q().setFromAxisAngle(f, penche * .5).multiply(Q().setFromAxisAngle(g, penche * -.28)), W2 = W.addScaledVector(f, avant - penche * .07).addScaledVector(g, cote).addScaledVector(HAUT, haut + penche * .03);
    s.parent.updateWorldMatrix(true, false); s.position.copy(s.parent.worldToLocal(W2)); s.quaternion.copy(s.parent.getWorldQuaternion(Q()).invert().multiply(dq.multiply(qW))); s.updateMatrixWorld(true);
    // main gauche : autour de la poignée, ou en train de changer le chargeur
    const p = V(); let m = 0; if (r > 0) { const bas = V(-.125, -.128, .004), loin = V(-.195, -.363, -.056); // la paume suit le talon du chargeur
      if (r < .16) p.lerp(bas, pal(r, 0, .16)); else if (r < .36) { m = pal(r, .16, .36); p.copy(bas).lerp(loin, m); } else if (r < .46) { p.copy(loin); m = 1; } else if (r < .70) { m = 1 - pal(r, .46, .70); p.copy(bas).lerp(loin, m); } else p.copy(bas).multiplyScalar(1 - pal(r, .72, .90)); }
    if (e.ch) { e.ch.position.copy(e.ch0); e.ch.position.x -= m * .07; e.ch.position.y -= m * .235; e.ch.position.z -= m * .06; e.ch.visible = !(m > .97); }
    this.gl = Math.max(0, this.gl - dt * 14); if (e.cu) e.cu.position.x = e.cu0.x - .030 * (vide && (r <= 0 || r < .86) ? 1 : this.gl);
    this.empoigner(1, p);
  }
  // coup de couteau : la main gauche quitte l'arme, tranche de gauche à droite, puis revient. r : 0 à 1
  trancher(r, base, lacet, tangage) {
    const L = this.os.LeftHand; if (!this.lame) { this.lame = couteau(this.amb); if (this.vue) { const w = new THREE.Group(); this.lame.position.set(0, 0, 0); this.lame.quaternion.identity(); w.add(this.lame); w.quaternion.copy(B.prise.Left.q); w.position.copy(B.prise.Left.u); w.scale.setScalar(1 / ECH_LAME); this.lame = w; } L.add(this.lame); if (!this.vue && this.g.userData.omb) this.lame.traverse(o => o.layers.enable(1)); } this.lame.visible = r > .17 && r < .80; if (!(r > 0)) return; /* la lame sort et rentre hors du champ */ this.g.updateMatrixWorld(true);
    const c = Math.cos(tangage), f = V().set(Math.sin(lacet) * c, Math.sin(tangage), Math.cos(lacet) * c), g = V().crossVectors(HAUT, f).normalize(), h = V().crossVectors(f, g), k = pal(r, 0, .22) * (1 - pal(r, .66, 1)), a = pal(r, .16, .52), m = L.getWorldPosition(V()), q = L.getWorldQuaternion(Q());
    const but = base.clone().addScaledVector(f, .34 + .20 * Math.sin(a * Math.PI)).addScaledVector(g, mix(.34, -.22, a)).addScaledVector(h, mix(.02, -.20, a));
    // lame dans l'axe du regard, tranchant vers la droite
    const x = V().copy(f).multiplyScalar(.62).addScaledVector(h, .62).addScaledVector(g, mix(.55, -.75, a)).normalize(), y = V().crossVectors(g, x).cross(x).negate().normalize(), z = V().crossVectors(x, y), W = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), qm = W.multiply(this.lame.quaternion.clone().invert());
    this.atteindre('Left', m.lerp(but, k), q.slerp(qm, k), this.vue && k > .02 ? V(.45, -1, .1) : null); if (this.vue) this.doigts('Left', null, B.fx.poses.ferme, pal(r, 0, .12) * (1 - pal(r, .80, 1))); L.updateWorldMatrix(false, true);
  }
  oterArmes() { for (const k in this.sac) { this.sac[k].acc?.forEach(o => o.userData.propre?.dispose()); this.sac[k].mats?.forEach(m => m.dispose()); this.sac[k].ma.stopAllAction(); } this.mats.forEach(m => m.dispose()); }
}
// tube d'énergie du Fulgur : coeur, deux filaments qui tournent et verre teinté
function tubeArc(s) {
  let c = null; s.traverse(o => { if (/^corps_arme/.test(o.name) && !c) c = o; }); const mt = (e, i, k = {}) => new THREE.MeshStandardMaterial({ name: 'ext_lueur', color: 0x050b18, emissive: e, emissiveIntensity: i, roughness: .25, ...k });
  const pose = (n, g, m) => { const o = new THREE.Mesh(g, m); o.name = n; o.position.set(.0233, .030, 0); (c || s).add(o); };
  class Fil extends THREE.Curve { constructor(d) { super(); this.d = d; } getPoint(u, p = V()) { const a = u * Math.PI * 6 + this.d, k = .0070 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * .94 + .03))) ** .35; return p.set((u - .5) * .080, Math.cos(a) * k, Math.sin(a) * k); } }
  pose('arc_coeur', new THREE.CapsuleGeometry(.0022, .078, 6, 12).rotateZ(Math.PI / 2), mt(0x9fd0ff, 2)); const f = mt(0x1f6bff, 1.8); pose('arc_fil1', new THREE.TubeGeometry(new Fil(0), 72, .00095, 5), f); pose('arc_fil2', new THREE.TubeGeometry(new Fil(Math.PI), 72, .00095, 5), f);
  let d = null; s.traverse(o => { if (/^culasse/.test(o.name) && !d) d = o; }); for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(.0010, .0110, .0036), f); o.name = 'arc_j' + i; o.position.set(-.1352, .0279, -.0078 + i * .0052); (d || s).add(o); } // jauge arrière
  pose('arc_verre', new THREE.CapsuleGeometry(.0118, .071, 8, 24).rotateZ(Math.PI / 2), mt(0x1247d8, .45, { color: 0x10264f, transparent: true, opacity: .34, depthWrite: false, roughness: .06 }));
  const bas = s.getObjectByName('bascule'); if (!bas) return; for (const n of ['lame_h', 'lame_b', 'arc_coeur', 'arc_fil1', 'arc_fil2', 'arc_verre']) { const o = s.getObjectByName(n); if (o) { o.position.sub(bas.position); bas.add(o); } }
  const cu = new THREE.MeshStandardMaterial({ name: 'ext_cartouche', color: 0xb06a3a, metalness: 1, roughness: .3 }), ve = mt(0x05d030, .62, { color: 0x041a0a }), P = [[-.0050, 0], [-.0050, .0022], [-.0040, .0034], [-.0026, .0034], [-.0022, .0030]].map(p => new THREE.Vector2(p[1], p[0])), P2 = [[.0170, .0029], [.0176, .0033], [.0196, .0033], [.0212, .0018], [.0226, 0]].map(p => new THREE.Vector2(p[1], p[0]));
  class Vrille extends THREE.Curve { getPoint(u, p = V()) { const a = u * Math.PI * 7; return p.set(-.0024 + u * .0196, Math.cos(a) * .0031, Math.sin(a) * .0031); } }
  CART.forEach(([y, z], i) => { const g = new THREE.Group(); g.name = 'cart' + i; const tour = p => new THREE.LatheGeometry(p, 18).rotateZ(-Math.PI / 2); g.add(new THREE.Mesh(tour(P), cu), new THREE.Mesh(tour(P2), cu), new THREE.Mesh(new THREE.TubeGeometry(new Vrille(), 60, .00042, 5), cu)); const v = new THREE.Mesh(new THREE.CapsuleGeometry(.0025, .0150, 6, 14).rotateZ(Math.PI / 2), ve); v.name = 'cart_v' + i; v.position.x = .0073; g.add(v); g.position.set(-.0310, y, z).sub(bas.position); bas.add(g); });
}
const CART = [[.0262, 0], [.0155, -.0062], [.0155, .0062]]; // trois logements dans la tranche de l'avant
// au repos les filaments tournent doucement, le tir les affole et écarte les lames, la recharge éteint le tube
function animerArc(e, dt, rech, plein = 1) {
  const a = e?.arc; if (!a?.arc_coeur) return; for (let i = 0; i < 4; i++) if (a['arc_j' + i]) a['arc_j' + i].visible = plein > i / 4; a.t += dt; a.f = Math.max(0, a.f - dt * 3.4); a.c += ((rech ? .06 : 1) - a.c) * Math.min(1, dt * (rech ? 7 : 3.2)); const s = a.f * a.f, b = a.c * (1 + .10 * Math.sin(a.t * 5.3) + .06 * Math.sin(a.t * 17.1));
  a.r += dt * (2.4 + 34 * s) * a.c; a.arc_fil1.rotation.x = a.r; a.arc_fil2.rotation.x = -a.r * .7; a.arc_coeur.material.emissiveIntensity = b * (2 + 6 * s); a.arc_fil1.material.emissiveIntensity = b * (1.8 + 5 * s); a.arc_verre.material.emissiveIntensity = b * (.5 + 2.2 * s);
  const o = .30 * s + .035 * s * Math.sin(a.t * 95) + .012 * Math.sin(a.t * 1.7) - .13 * (1 - a.c); if (a.lame_h) a.lame_h.rotation.z = o; if (a.lame_b) a.lame_b.rotation.z = -o;
}
// armes qui n'existent qu'à Quai 13 : chargées avec la map, elles reprennent les gestes de leur arme de base
export function ajouterArmes(L, sansFlash) {
  B.sansFlash = sansFlash; for (const id in L) { const b = ARMES[id].base; if (id === 'fulgur') for (const q of L[id]) tubeArc(q.scene);
    for (const q of L[id]) projeter(q.scene); B.armes[id] = L[id]; relever(id, L[id][0].scene); B.gm[id] = B.gm[b]; B.fx.echelle[id] = B.fx.echelle[b] * (ARMES[id].taille || 1); B.fx.tenue[id] = B.fx.tenue[b]; }
}
export const COUPE = .62; // durée du geste, en secondes
// modèle d'une arme seule, pour les caisses et les murs
export function modeleArme(id, amb, skin = 'origine') { const g = clone(B.armes[id][1].scene), J = []; g.traverse(o => { if (/^chargeur_plein/.test(o.name)) J.push(o); if (o.isMesh) { o.material = peindre(eclairer(habiller(o.material, skin), 'D', amb)); o.layers.enable(1); } }); J.forEach(o => o.removeFromParent()); return g; }
let gesteSol = null; export const donnerGesteSol = c => { gesteSol = c; };
export class Corps extends Porteur {
  constructor(scene, couleur, rendu, id) {
    super(false, id); this.scene = scene; scene.add(this.g); (this.sil = rendu.sil).sujets.add(this.g); this.bas = new Couche(this.mix, B.bas); this.haut = new Couche(this.mix, B.haut);
    this.teinte = couleur; this.contour(Corps.force); this.capJambes = 0; this.fl = rendu.flamme(.42); this.s.add(this.fl); this.tFl = 0; this.coup = 0; this.equiper('nocturne');
    this.ombre = new THREE.Mesh(new THREE.CircleGeometry(.55, 20).rotateX(-Math.PI / 2), Corps.mo ??= Corps.matOmbre()); this.ombre.renderOrder = 1; scene.add(this.ombre); this.tete = V(); this.bassin = V(); this.cou = V(); this.pg = V(); this.pd = V();
  }
  // liseré qui détache les silhouettes du décor (réglable)
  // lisibilité : un éclairage neutre, jamais un contour coloré
  contour(k) { this.bord = new THREE.Color(.95, .97, 1).multiplyScalar(.16 * k); this.amb.uBord.value.copy(this.bord); this.amb.uVis.value = k; }
  static force = .75;
  static matOmbre() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  // e : {p, v, lacet, tangage, accroupi, sprint, ausol, vise, recharge, cycle, mort}
  // à terre : il rampe
  ramper(e, dt) { if (!this.sol) { this.sol = true; this.rendre3(); this.mix.stopAllAction(); this.bas.n = this.haut.n = null; this.aSol = this.mix.clipAction(gesteSol); this.aSol.reset().play(); this.s.visible = false; } this.aSol.timeScale = Math.min(1.6, Math.hypot(e.v.x, e.v.z) * 1.7); this.capJambes = e.lacet; this.g.position.set(e.p.x, e.p.y, e.p.z); this.g.rotation.y = e.lacet; this.mix.update(dt); this.g.updateMatrixWorld(true); this.os.CameraSocket.getWorldPosition(this.tete); this.os.Hips.getWorldPosition(this.bassin); this.os.Neck.getWorldPosition(this.cou); this.os.LeftFoot.getWorldPosition(this.pg); this.os.RightFoot.getWorldPosition(this.pd); this.ombre.position.set(this.bassin.x, e.p.y + .012, this.bassin.z); this.fl.visible = false; this.amb.uBord.value.copy(this.bord); }
  maj(e, dt) {
    animerArc(this.main, dt, !!e.recharge);
    if (e.z?.terre && !e.mort && gesteSol) { this.ramper(e, dt); return; } if (this.sol) { this.sol = false; this.s.visible = true; if (!e.mort) this.renaitre(e.lacet); }
    const vx = e.v.x, vz = e.v.z, vit = Math.hypot(vx, vz), blanche = this.blanche, poing = !blanche && this.main.A.poing; let cap = e.lacet, sens = 1, bouge = '';
    if (!e.mort) {
      if (vit > .35) { let d = Math.atan2(Math.sin(Math.atan2(vx, vz) - e.lacet), Math.cos(Math.atan2(vx, vz) - e.lacet)); if (Math.abs(d) > 1.75) { d += d > 0 ? -Math.PI : Math.PI; sens = -1; } cap = e.lacet + d; }
      let d = Math.atan2(Math.sin(cap - this.capJambes), Math.cos(cap - this.capJambes)); this.capJambes += d * Math.min(1, dt * 11); const A = B.fiche.animations;
      if (!e.ausol) this.bas.jouer('Saut_air', { fondu: .12 }); else if (e.accroupi) vit > .35 ? this.bas.jouer('Accroupi_marche', { vitesse: sens * vit / A.Accroupi_marche.vitesse_m_s }) : this.bas.jouer('Accroupi');
      else if (vit < .35) this.bas.jouer(e.vise ? 'Visee' : 'Attente'); else if (vit < 1.9) this.bas.jouer('Marche', { vitesse: sens * vit / A.Marche.vitesse_m_s }); else if (vit < 5) this.bas.jouer('Course', { vitesse: sens * vit / A.Course.vitesse_m_s }); else this.bas.jouer('Sprint', { vitesse: sens * vit / A.Sprint.vitesse_m_s });
      if (blanche) this.haut.jouer('Attente', { fondu: .14 }); else if (e.recharge && !poing) { bouge = e.recharge; this.haut.jouer(bouge, { boucle: false, vitesse: e.vR3 || 1 }); } else if (e.cycle > 0) bouge = 'verrou'; else if (e.sprint && vit > 4.8 && !poing) this.haut.jouer('Sprint', { vitesse: vit / A.Sprint.vitesse_m_s }); else this.haut.jouer(e.vise || poing ? 'Visee' : 'Attente', { fondu: .14 });
    }
    this.g.position.set(e.p.x, e.p.y, e.p.z); this.g.rotation.y = this.capJambes; this.rendre3(); this.mix.update(dt); this.garder3(); this.s.position.copy(B.ap); this.s.quaternion.copy(B.off); this.s.scale.setScalar(1); this.main.ma.update(dt); this.g.updateMatrixWorld(true);
    if (!e.mort) { // le buste vise exactement là où le joueur regarde
      if (!blanche && (e.vise || poing) && !bouge) { this.s.getWorldQuaternion(q1); v1.copy(X).applyQuaternion(q1); const c = Math.cos(e.tangage); v2.set(Math.sin(e.lacet) * c, Math.sin(e.tangage), Math.cos(e.lacet) * c); q2.setFromUnitVectors(v1, v2); } else q2.setFromAxisAngle(HAUT, Math.atan2(Math.sin(e.lacet - this.capJambes), Math.cos(e.lacet - this.capJambes)));
      this.tournerMonde(this.os.Spine, q2); { const cle = blanche ? 'lame' : this.main.id; if (this.cleA !== cle) { this.cleA = cle; this.tE = .42; } this.tE = Math.max(0, this.tE - dt); if (this.tE > 0 && !blanche) { const k = this.tE / .42; this.tournerMonde(this.os.RightUpperArm, q2.setFromAxisAngle(v4.set(Math.cos(e.lacet), 0, -Math.sin(e.lacet)), .95 * k * k * (3 - 2 * k))); } } if (poing) this.tenirPoing(.15, .05, .02, e.lacet, e.tangage, e.recharge ? Math.max(.001, e.tR / e.dRech) : 0, e.vide, dt);
      { const L = !blanche && LEVEE[this.main.id], on = L && e.sprint && vit > 4 && !e.recharge && !(e.cycle > 0); this.hr = Math.max(0, Math.min(1, (this.hr || 0) + (on ? dt / .30 : -dt / .20))); if (L && this.hr > .001) this.lever(L, e.lacet, vit, dt); }
      if (!blanche && !poing) { const r = e.recharge ? Math.min(1, e.tR / e.dRech) : 0, kv = e.recharge ? 1 - pal(r, .02, .12) * (1 - pal(r, .90, 1)) : e.cycle > 0 ? .0 : 1; this.kG = (this.kG ?? 1) + ((e.cycle > 0 ? 0 : 1) - (this.kG ?? 1)) * Math.min(1, dt * 12); this.empoigner(e.recharge ? kv : this.kG); }
      if (blanche) this.tenirLame(e, this.os.Neck.getWorldPosition(V()), e.lacet, e.tangage, dt); else if (e.coupe > 0 || this.lame?.visible) this.trancher(e.coupe > 0 ? 1 - e.coupe / COUPE : 0, this.os.Neck.getWorldPosition(V()), e.lacet, e.tangage);
    }
    if (this.hk > .01) { this.hk *= Math.exp(-dt * 9); const a = this.hk * Math.cos((1 - this.hk) * 3); this.tournerMonde(this.os.Spine, q2.setFromAxisAngle(this.haxe, a * .34)); this.tournerMonde(this.os.Neck, q2.setFromAxisAngle(this.haxe, a * .30)); }
    this.os.CameraSocket.getWorldPosition(this.tete); this.os.Hips.getWorldPosition(this.bassin); this.os.Neck.getWorldPosition(this.cou); this.os.LeftFoot.getWorldPosition(this.pg); this.os.RightFoot.getWorldPosition(this.pd); this.ombre.position.set(this.bassin.x, e.p.y + .012, this.bassin.z);
    this.tFl -= dt; this.fl.visible = this.tFl > 0; this.coup = Math.max(0, this.coup - dt * 6); this.amb.uCoup.value = this.coup * .35; this.vif = e.mort ? Math.max(0, (this.vif ?? 1) - dt * 1.5) : 1; this.amb.uBord.value.copy(this.bord).multiplyScalar(this.vif);
  }
  // course : arme tenue haute devant la poitrine, canon vers le ciel ; les deux mains suivent (empoigner)
  lever(L, lacet, vit, dt) {
    const s = this.s, k = doux(this.hr), G = V().fromArray(B.fx.tenue[this.main.id].Right.k), qs = s.getWorldQuaternion(Q()), x0 = X.clone().applyQuaternion(qs), c = this.os.Neck.getWorldPosition(V()), f = V(Math.sin(lacet), 0, Math.cos(lacet)), g = V().crossVectors(HAUT, f), b = (this.phF = (this.phF || 0) + dt * vit * 2.25), a = k * Math.min(1, vit / 5.5);
    const h = L.haut + .10 + .05 * Math.sin(b * 2) * a, y = .42 + .07 * Math.cos(b) * a, dir = V().addScaledVector(f, Math.cos(h) * Math.cos(y)).addScaledVector(g, Math.cos(h) * Math.sin(y)).addScaledVector(HAUT, Math.sin(h)).normalize();
    const cul = V().copy(HAUT).applyQuaternion(qs), rot = Q().setFromUnitVectors(x0, dir), haut = cul.applyQuaternion(rot), vise = V().copy(f).multiplyScalar(-Math.sin(h)).addScaledVector(HAUT, Math.cos(h)); vise.addScaledVector(dir, -vise.dot(dir)).normalize(); haut.addScaledVector(dir, -haut.dot(dir)).normalize(); rot.premultiply(Q().setFromUnitVectors(haut, vise));
    const P1 = c.addScaledVector(g, -L.corps[0] + .012 * Math.cos(b) * a).addScaledVector(HAUT, -L.corps[1] + (.020 * Math.abs(Math.sin(b)) - .01) * a).addScaledVector(f, L.corps[2]), P = s.localToWorld(G.clone()).lerp(P1, k), q = Q().slerp(rot, k).multiply(qs); P.sub(G.applyQuaternion(q));
    s.parent.updateWorldMatrix(true, false); s.position.copy(s.parent.worldToLocal(P)); s.quaternion.copy(s.parent.getWorldQuaternion(Q()).invert().multiply(q)); s.updateMatrixWorld(true);
  }
  garder3() { this.pose3 ??= Object.entries(this.os).filter(([n]) => /^(Left|Right)(UpperArm|LowerArm|Hand|Index|Middle|Thumb)|^Spine$/.test(n)).map(([, o]) => [o, Q()]); for (const [o, q] of this.pose3) q.copy(o.quaternion); this.posee = true; }
  rendre3() { if (this.posee) for (const [o, q] of this.pose3) o.quaternion.copy(q); }
  tir() { if (!this.main.A.son.feutre && !this.main.A.trait && !B.sansFlash?.()) { this.tFl = .035; this.fl.material.rotation = Math.random() * 6.3; this.fl.scale.setScalar(this.main.A.poing ? .19 : .36); } this.tirArme(); }
  heurter(d, f = 1) { this.haxe ??= V(); this.haxe.set(d.z, 0, -d.x); if (this.haxe.lengthSq() < .01) this.haxe.set(1, 0, 0); this.haxe.normalize(); this.hk = Math.min(1.3, (this.hk || 0) * .4 + .8 * f); }
  verrou(v) { const a = this.haut.jouer('Recharge_complete', { boucle: false, relance: true, fondu: .1, vitesse: v }); a.time = VERROU; }
  recharger(n, v = 1) { if (this.main.A.poing) return; this.haut.jouer(n, { boucle: false, relance: true, vitesse: v }); this.arm.jouer(n, { boucle: false, fondu: 0, relance: true, vitesse: v }); }
  mourir(fini) { for (const c of [this.bas, this.haut]) { const a = c.jouer('Mort', { boucle: false, fondu: fini ? 0 : .1, relance: true }); if (fini) a.time = a.getClip().duration; } }
  renaitre(cap) { this.capJambes = cap; this.mix.stopAllAction(); this.bas.n = this.haut.n = null; }
  bouche(v) { return this.s.localToWorld(v.set(this.main.A.canon + .005, this.main.A.bouche || 0, 0)); }
  oter() { this.sil.sujets.delete(this.g); this.scene.remove(this.g, this.ombre); this.mix.stopAllAction(); this.oterArmes(); this.g.traverse(o => o.isSkinnedMesh && o.skeleton.dispose()); this.fl.material.dispose(); }
}
// Photo de l'arme telle qu'elle est équipée (skin et accessoires), fond transparent.
const photos = new Map(); let labo;
const clePhoto = (id, skin, l, zone) => id + '|' + skin + '|' + JSON.stringify(l) + '|' + (zone || '');
export const photoPrete = (id, skin, acc, zone) => photos.get(clePhoto(id, skin, id === 'lame' ? null : valider(id, acc), zone));
export function portrait(R, id, skin = 'origine', acc = null, zone = null) {
  const nue = id === 'lame', l = nue ? null : valider(id, acc), k = clePhoto(id, skin, l, zone); if (photos.has(k)) return photos.get(k); const r = R.r, W = 960, H = 384;
  if (!labo) { const s = new THREE.Scene(), a = new THREE.DirectionalLight(0xfff1dc, 5.2), b = new THREE.DirectionalLight(0xbfd4e6, 3.2); a.position.set(-.5, 1.3, -1); b.position.set(1, -.3, -.7); s.add(a, b, new THREE.HemisphereLight(0xffffff, 0x6b6257, 2.6)); labo = { s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10), t: new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }), px: new Float32Array(W * H * 4) }; }
  const a = nue ? new THREE.Group() : clone(B.armes[id][0].scene), e = { id, a, pieces: [] }, jeter = [], mats = new Map(); a.traverse(o => { if (/^chargeur_plein/.test(o.name)) jeter.push(o); }); jeter.forEach(o => o.removeFromParent());
  a.traverse(o => { if (o.isMesh) { o.userData.m0 = o.material; e.pieces.push(o); } if (/^chargeur_vide/.test(o.name) && !e.ch) e.ch = o; if (/^culasse/.test(o.name) && !e.cu) e.cu = o; });
  if (nue) { const c = couteau(ambiance()); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.traverse(o => { if (o.isMesh) { const m = B.couteau ? null : o.material; let s; B.couteau?.scene.traverse(q => { if (q.isMesh && q.name === o.name) s = q.material; }); o.material = (s || m || o.material).clone(); mats.set(o, o.material); } }); a.add(c); e.pieces = []; }
  for (const o of nue ? [] : [...e.pieces, ...equiperPieces(e, l, false, matiere)]) { const m = o.userData.m0; if (!mats.has(m)) mats.set(m, peindre(habiller(m, skin))); o.material = mats.get(m); o.frustumCulled = false; }
  labo.s.add(a); labo.s.environment = R.env; labo.s.environmentIntensity = 1.6; const q = new THREE.Box3().setFromObject(a), c = q.getCenter(V()), d = q.getSize(V()), C = labo.c; let w = Math.max(d.x * 1.03, d.y * 1.05 * W / H) / 2; if (zone && !nue) { c.copy(ancres(id, l, e.ch ? new THREE.Box3().setFromObject(e.ch) : null)[zone]); w = zone === 'canon' ? .17 : zone === 'chargeur' ? .21 : .15; if (e.A?.poing) w *= .8; } C.left = -w; C.right = w; C.top = w * H / W; C.bottom = -C.top; C.updateProjectionMatrix(); C.position.set(c.x, c.y, -3); C.lookAt(c);
  const t0 = r.getRenderTarget(), al = r.getClearAlpha(), co = r.getClearColor(new THREE.Color()), au = r.autoClear; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(labo.t); r.render(labo.s, C); r.readRenderTargetPixels(labo.t, 0, 0, W, H, labo.px); r.setRenderTarget(t0); r.setClearColor(co, al); r.autoClear = au;
  const im = new ImageData(W, H), P = labo.px, D = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, n = (y * W + x) * 4; for (let j = 0; j < 3; j++) D[n + j] = 255 * Math.pow(1 - Math.exp(-P[s + j] * 1.9), .4545); D[n + 3] = P[s + 3] * 255; }
  const g = document.createElement('canvas'), h = document.createElement('canvas'); g.width = W; g.height = H; g.getContext('2d').putImageData(im, 0, 0); h.width = W / 2; h.height = H / 2; const z = h.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(g, 0, 0, W / 2, H / 2);
  labo.s.remove(a); e.acc?.forEach(o => o.userData.propre?.dispose()); mats.forEach(x => x.dispose()); const u = h.toDataURL('image/webp', .9); if (photos.size > 260) photos.delete(photos.keys().next().value); photos.set(k, u); return u;
}
// ---------------------------------------------------------------- bras du joueur, vus depuis ses yeux
const DV = .98; // durée du réarmement au verrou
function prisePour(id, p) { const { x, y } = lieuPoignee(id), a = p === 'inclinee' ? -.62 : .30, r = Q().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a), P = B.fx.poses; return { p: V().fromArray(P.poingP).applyQuaternion(r).add(v1.set(x, y - (p === 'inclinee' ? .030 : .048), 0)), q: r.multiply(Q().fromArray(P.poingQ)) }; }
// course arme levée (carabine, AK, pompe) : lieu de la poignée vu de l'œil (droite, bas, avant), canon vers le haut, vers la gauche, roulis
export const LEVEE = {
  nocturne: { p: [.215, .300, .250], haut: .96, cote: .14, roulis: .55, corps: [.13, .34, .20] },
  ak47_or: { p: [.215, .300, .250], haut: .94, cote: .14, roulis: .55, corps: [.13, .34, .20] },
  tonnerre: { p: [.240, .305, .250], haut: .96, cote: .12, roulis: .50, corps: [.13, .34, .20] },
};
// calage des mains : part d'ouverture de chaque doigt et léger décalage (mètres, repère de l'arme) pour que la peau se pose sur l'arme sans y rentrer
export const CALAGE = {
  nocturne: { Left: { u: { point1: .04, point2: .04, point3: .04, middle1: .18, middle2: .18, middle3: .15, ring1: .46, ring2: .46, ring3: .43, pink1: .56, pink2: .54, pink3: .35 } } },
  ak47_or: { Left: { u: { thumb1: .18, thumb2: .18, thumb3: .15, point3: .12, middle1: .50, middle2: .52, middle3: .40, ring1: .46, ring2: .46, ring3: .46, pink1: .46, pink2: .46, pink3: .46 } } },
  tonnerre: { Left: { u: { thumb2: -.16, thumb3: -.40 } }, Right: { u: { thumb2: -.18, thumb3: -.45 }, d: [-.0015, .005, .004] } },
};
export const TAILLE = { silence: 1.2 };
export const INJ = 2.3, DINSP = 2.7; // injection, inspection de l'arme (secondes)
const q2_ = new THREE.Quaternion();
export class Bras extends Porteur {
  constructor(rendu, id) {
    super(true, id); this.R = rendu; rendu.vue.add(this.g); this.tV = 0; this.fl = rendu.flamme(.26); this.s.add(this.fl); this.tFl = 0; this.recul = 0; this.balx = this.baly = 0; this.bob = 0; this.sp = 0; this.re = 0; this.montre = 0; this.etabli = new Etabli(rendu); this.equiper('nocturne');
    this.hanche = new THREE.Vector3(.026, 1.694, .052); this.hPoing = new THREE.Vector3(.052, 1.640, .03); this.camR = new THREE.Euler(0, Math.PI, 0, 'YXZ'); this.mat = new THREE.Matrix4();
  }
  maj(j, dt) {
    if (this.uL0) { this.os.LeftUpperArm.position.copy(this.uL0); this.uL0 = null; } // épaule remise en place à chaque image, même si la recharge est interrompue
    animerArc(this.main, dt, !!j.recharge, j.balles / (this.main.A.chargeur || 1));
    const A = this.main.A, vit = Math.hypot(j.v.x, j.v.z), k = (v, c, l) => v + (c - v) * Math.min(1, dt * l), C = this.R.camVue; this.sp = k(this.sp, j.sprint && vit > 4 && !j.recharge && !(LEVEE[this.main.id] && !this.blanche) ? 1 : 0, 9); this.re = 0; { const on = j.sprint && vit > 4 && !j.recharge && !this.blanche && !!LEVEE[this.main.id]; this.hr = Math.max(0, Math.min(1, (this.hr || 0) + (on ? dt / .30 : -dt / .20))); }
    const e = this.main, os = this.os; if (this.tache && !(this.inj > 0)) { if (!this.vm) { this.vm = mallette(this.amb); this.R.vue.add(this.vm); } this.vm.visible = true; this.coder(j, this.tache); e.a.visible = false; if (this.jl) this.jl.o.visible = false; this.aCode = true; } else if (this.aCode) { this.aCode = false; this.vm.visible = false; this.rendre(); e.a.visible = !this.blanche; if (this.jl && this.blanche) this.jl.o.visible = true; } else if (this.inj > 0) { this.inj -= dt; this.injecter(j, 1 - Math.max(0, this.inj) / INJ); e.a.visible = false; if (this.jl) this.jl.o.visible = false; if (this.inj <= 0) this.finInj(); } else if (this.blanche) this.tenirLame5(j, dt); else {
      if (j.recharge && !this.enR) this.rVide = !!j.vide || j.recharge === 'Recharge_complete'; this.enR = !!j.recharge; this.tV = j.recharge ? 0 : Math.max(0, this.tV - dt);
      const las = j.recharge && !!e.arc?.bascule, n = las ? null : j.recharge ? (this.rVide ? 'complete' : 'rapide') : this.tV > 0 ? 'verrou' : null, r = j.recharge ? Math.min(.999, j.tR / j.dRech) : 1 - this.tV / DV; let pr = 1; // pr : la main tient l'arme
      if (n) { const x = this.c.jouer(n, { boucle: false, fondu: .07, vitesse: 0 }); x.time = r * x.getClip().duration; pr = n === 'verrou' ? 1 : 1 - pal(r, .02, .12) * (1 - pal(r, .88, .99)); } else if (this.c.n !== 'tir' || !this.c.a.tir.isRunning()) this.c.jouer('tenir', { fondu: .05 });
      this.rendre(); this.mix.update(dt); this.garder(); const M = os.MArme, D = os.MCulasse, C5 = os.MChargeur, w = n ? 1 : .6 * (1 - .8 * j.mire), P0 = A.poing ? S0.poing : S0.long, s = this.s; s.quaternion.copy(S0.q).multiply(q1.copy(S0.I).slerp(M.quaternion, w)); s.position.copy(P0).add(v1.copy(M.position).multiplyScalar(w).applyQuaternion(S0.q));
      if (e.cu) { e.cu.quaternion.copy(D.quaternion); e.cu.position.copy(e.cu0).applyQuaternion(D.quaternion).add(D.position); if (A.poing && (n ? this.rVide && r < .80 : j.vide)) e.cu.position.x = Math.min(e.cu.position.x, e.cu0.x - .030); } if (e.pg) { e.pg.quaternion.copy(os.MPoignee.quaternion); e.pg.position.copy(os.MPoignee.position); }
      if (e.ch) { const plein = !j.recharge || !this.rVide || r > .40; for (const c of [e.ch, e.cp]) if (c) { c.quaternion.copy(C5.quaternion); c.position.copy(e.ch0).applyQuaternion(C5.quaternion).add(C5.position); } if (e.cp) { e.cp.visible = plein; e.ch.visible = !plein || !!e.acc?.some(o => o.parent === e.ch); } }
      this.g.updateMatrixWorld(true); if (e.arc?.bascule) this.charger(e, las ? r : -1); if (CALAGE[e.id] && pr > .001) this.caler(CALAGE[e.id], pr, e.prise ? 0 : pr); if (this.hr > .001 && LEVEE[e.id]) this.lever(LEVEE[e.id], j, vit); if (this.insp > 0) { if (n || this.hr > .01 || j.mire > .05 || j.change > 0 || j.coupe > 0 || j.cycle > 0) this.insp = 0; else { this.insp -= dt; this.montrer(1 - Math.max(0, this.insp) / DINSP, A); } } if (e.prise && pr > .001 && !(this.insp > 0)) this.priseAvant(e.prise, pr);
    }
    if (!this.blanche && (j.coupe > 0 || this.lame?.visible)) this.trancher(j.coupe > 0 ? 1 - j.coupe / COUPE : 0, V().copy(this.hanche).setY(1.60), 0, 0);
    this.recul = k(this.recul, 0, 13); this.balx = k(this.balx, j.dl * -.9, 8); this.baly = k(this.baly, j.dt * -.9, 8); const Rz = this.rz ??= { z: 0, vz: 0, x: 0, vx: 0, r: 0, vr: 0, y: 0, vy: 0, c: 0, p: 0 }; for (const n in Rz) if (!Number.isFinite(Rz[n])) Rz[n] = 0; for (const n of ['balx', 'baly', 'sp', 'bob', 'recul', 'hr']) if (!Number.isFinite(this[n])) this[n] = 0; /* une valeur invalide ferait disparaître l'arme pour toujours */ for (let n = 0, h = Math.min(dt, .05) / 3; n < 3; n++) for (const [a, v, K, F] of [['z', 'vz', 420, 24], ['x', 'vx', 330, 20], ['r', 'vr', 260, 15], ['y', 'vy', 300, 19]]) { Rz[v] += (-K * Rz[a] - F * Rz[v]) * h; Rz[a] += Rz[v] * h; }
    const lat = -(j.v.x * Math.cos(j.lacet) - j.v.z * Math.sin(j.lacet)); Rz.c = k(Rz.c, lat / 6, 6); if (j.ausol && this.air) Rz.vy += Math.min(1.6, .5 + (this.chute || 0) * .16); this.air = !j.ausol; if (this.air) this.chute = Math.max(0, -j.v.y); Rz.p = k(Rz.p, j.ausol ? 0 : Math.max(-1, Math.min(1, j.v.y / 5)), 7); if (j.ausol) this.bob += dt * vit * 2.25; const a = 1 - j.mire * .88, amp = Math.min(1, vit / 4.5) * a, ch = Math.max(j.change > 0 ? doux(1 - Math.abs(j.change / j.dChange * 2 - 1)) * (this.inj > 0 ? 0 : 1) : 0, this.tache ? 0 : 1.25 * doux(j.occ || 0));
    const gr = this.vitrine || this.blanche || this.tache || this.inj > 0 ? 1 : TAILLE[this.main.id] || 1; if (this.s.scale.x !== gr) this.s.scale.setScalar(gr); this.g.updateMatrixWorld(true); { const P0 = A.poing ? S0.poing : S0.long; v1.set(...A.mire[0]).multiplyScalar(gr).applyQuaternion(S0.q).add(P0); v2.set(...A.mire[1]).multiplyScalar(gr).applyQuaternion(S0.q).add(P0); } this.fl.visible = (this.tFl -= dt) > 0; if (this.blanche) this.fl.visible = false; this.g.visible = !j.mort && !(!this.blanche && A.lunette && j.mire > .86); this.peau.forEach(o => { o.visible = !this.vitrine; });
    if (this.vitrine) { // écran des classes : l'arme seule, qui pivote doucement
      this.s.position.copy(A.poing ? S0.poing : S0.long); this.s.quaternion.copy(S0.q); this.g.updateMatrixWorld(true);
      if (e.cu) { e.cu.quaternion.identity(); e.cu.position.copy(e.cu0); } if (e.pg) { e.pg.quaternion.identity(); e.pg.position.set(0, 0, 0); } this.etabli.cadrer(this, dt); this.g.visible = true; return;
    }
    this.etabli.fermer(); C.position.lerpVectors(A.poing && !this.blanche ? this.hPoing : this.hanche, v1, j.mire); C.position.x += Math.cos(this.bob) * .011 * amp + this.balx * .10 * a - this.sp * .02; C.position.y += Math.abs(Math.sin(this.bob)) * .013 * amp + this.baly * .08 * a - this.sp * (A.poing ? .004 : .012) + (1 - j.mire) * Math.sin(performance.now() / 900) * .0015; C.position.z += Rz.z * (1 - .35 * j.mire) - this.re * .05; C.position.y += (Rz.y * .045 + Rz.p * .014) * a; C.position.x += Rz.c * .010 * a; if (this.main.reticule) this.main.reticule.material.opacity = Math.max(0, j.mire * 2 - 1); if (this.main.faisceau) this.main.faisceau.visible = j.mire < .5 && !j.recharge && !(j.change > 0) && this.sp < .3; C.position.y += this.re * .035 + ch * .16;
    this.camR.set(-Rz.x * (1 - .72 * j.mire) - Rz.p * .035 * a + Math.sin(performance.now() / 1300) * .0022 * a + this.sp * (A.poing ? .02 : .03) + this.re * -.36 + ch * .55, Math.PI + this.balx * .4 * a - this.sp * (A.poing ? .10 : .24), this.sp * .16 + (Rz.r * (1 - .5 * j.mire)) + Rz.c * .050 * a + this.balx * .22 * a + Math.sin(this.bob) * .010 * amp); C.quaternion.setFromEuler(this.camR); if (j.mire > .001) { this.mat.lookAt(v1, v2, C.up); q1.setFromRotationMatrix(this.mat); C.quaternion.slerp(q1, j.mire); C.rotateZ(Rz.r * .5 * j.mire); C.rotateX(-Rz.x * .16 * j.mire); } const f = 56 - (56 - (A.champ && this.main.A5?.optique === 'origine' ? A.champ : 42)) * j.mire; if (Math.abs(C.fov - f) > .01) { C.fov = f; C.updateProjectionMatrix(); }
  }
  oter() { this.vm?.removeFromParent(); this.R.vue.remove(this.g); this.mix.stopAllAction(); this.oterArmes(); this.g.traverse(o => o.isSkinnedMesh && o.skeleton.dispose()); this.fl.material.dispose(); }
  tir() { this.insp = 0; const A = this.main.A, Rz = this.rz, f = Math.min(3, .55 + A.recul[0] * .55); this.recul = Math.min(2.6, this.recul + f); if (Rz) { const pg = A.poing; Rz.vz += pg ? .42 * f + .18 : .74 * f + .30; Rz.vx += (pg ? 1.15 + Math.random() * .4 : .48 + Math.random() * .30) * f; Rz.vr += (Math.random() - .42) * 1.15 * Math.min(1.8, f); } if (!A.son.feutre && !A.trait && !this.R.sansFlash) { this.tFl = .032; this.fl.material.rotation = Math.random() * 6.3; this.fl.scale.setScalar(A.poing ? .085 + Math.random() * .045 : .15 + Math.random() * .10); } this.tirArme(); this.fl.getWorldPosition(this.R.eclairVue.position); this.R.eclairVue.color.setHex(A.trait || 0xffb060); this.R.eclairVue.intensity = this.R.sansFlash ? 0 : A.son.feutre ? .1 : .8; }
  // inspecte l'arme en main ; le couteau, lui, passe d'une main à l'autre
  inspecter() { if (this.blanche || this.insp > 0 || this.inj > 0) return false; this.insp = DINSP; return true; }
  piquer(o) { this.seringue?.removeFromParent(); this.seringue = o; this.R.vue.add(o); o.visible = false; this.inj = INJ; this.insp = 0; }
  finInj() { this.inj = 0; if (this.main) this.main.a.visible = !this.blanche; if (this.jl && this.blanche) this.jl.o.visible = true; this.seringue?.removeFromParent(); this.seringue = null; this.rendre(); }
  verrou() { this.tV = DV; }
  recharger() {}
  // arme en main : gestes propres au modèle, taille des mains, et prise sous le canon
  equiper(id, skin, acc) {
    this.posee = false; const e = super.equiper(id, skin, acc); if (this.blanche) { this.mix.stopAllAction(); this.rig.scale.setScalar(ECH_LAME); return e; }
    e.cp?.scale.setScalar(1); e.ch?.scale.setScalar(1); // le chargeur plein est exporté à l'échelle 0 (ses clips le font apparaître)
    e.c5 ??= new Couche(this.mix, B.gm[e.id]); this.mix.stopAllAction(); this.c = e.c5; this.c.n = null; this.c.jouer('tenir', { fondu: 0 }); this.rig.scale.setScalar(B.fx.echelle[e.id]); this.tV = 0; this.enR = false; if (this.lame) this.lame.scale.setScalar(1 / B.fx.echelle[e.id]);
    const p = (e.A5 = valider(id, acc)).poignee; e.prise = p === 'verticale' || p === 'inclinee' ? prisePour(id, p) : null; return e;
  }
  caler(P, kD, kG) {
    const O = B.fx.poses.ouvert, F = B.fx.poses.ferme, s = this.s; for (const [m, k] of [['Right', kD], ['Left', kG]]) { const d = P[m]; if (!d || k <= .001) continue;
      if (d.d) { const H = this.os[m + 'Hand'], p = s.worldToLocal(H.getWorldPosition(V())).addScaledVector(v1.fromArray(d.d), k), q = H.getWorldQuaternion(Q()); this.atteindre(m, s.localToWorld(p).clone(), q); }
      for (const n in d.u) { const u = d.u[n], o = this.os[m[0] + '_' + n]; o.quaternion.slerp(q1.fromArray((u > 0 ? O : F)[m[0] + '_' + n]), Math.abs(u) * k); } this.os[m + 'Hand'].updateMatrixWorld(true); }
  }
  // Fulgur : la paume frappe le bout du canon, l'avant bascule, les trois cartouches vides sautent, trois neuves glissent dans leurs logements
  charger(e, r) {
    const a = e.arc, b = a.bascule, C = [0, 1, 2].map(i => a['cart' + i]), base = i => V(-.0310, ...CART[i]).sub(b.position); if (r < 0) { if (b.rotation.z || e.cSale) { b.rotation.z = 0; e.cSale = false; C.forEach((c, i) => { c.visible = true; c.position.copy(base(i)); c.rotation.set(0, 0, 0); }); a.cart_v0.material.emissiveIntensity = .62; } return; }
    e.cSale = true; const s = this.s, os = this.os, ent = doux(pal(r, 0, .10)), sor = doux(pal(r, .88, .99)), env = ent * (1 - sor), coup = Math.exp(-(((r - .137) / .018) ** 2)), ferme = pal(r, .775, .815), ouv = Math.min(1, pal(r, .145, .225)), an = .86 * (1 - (1 - ouv) ** 2 + .10 * Math.sin(ouv * Math.PI)) * (1 - ferme * ferme), choc = r > .815 ? Math.exp(-(r - .815) * 60) : 0;
    const G = V().fromArray(B.fx.tenue[e.id].Right.k), qs = s.getWorldQuaternion(Q()), qi = qs.clone().invert(), M = {}; for (const m of ['Left', 'Right']) { const H = os[m + 'Hand']; M[m] = { p: s.worldToLocal(H.getWorldPosition(V())), q: qi.clone().multiply(H.getWorldQuaternion(Q())) }; }
    // l'arme monte et se tourne un peu pour montrer la tranche ; elle encaisse le coup puis la fermeture
    const P = s.localToWorld(G.clone()), q0 = Q().setFromEuler(new THREE.Euler((-.10 - .10 * pal(r, .15, .25) * (1 - ferme)) * env + .20 * coup - .13 * choc, .46 * env, -.12 * env, 'YXZ')).multiply(qs); P.add(V(-.01, -.020, .06).multiplyScalar(env)); P.y -= .010 * coup - .008 * choc; s.quaternion.copy(this.g.getWorldQuaternion(Q()).invert().multiply(q0)); s.position.copy(this.g.worldToLocal(P.clone().sub(G.clone().multiplyScalar(s.getWorldScale(V()).x).applyQuaternion(q0)))); b.rotation.z = -an; { const U = os.LeftUpperArm; this.uL0 = U.position.clone(); U.updateWorldMatrix(true, false); U.position.copy(U.parent.worldToLocal(U.getWorldPosition(V()).add(V(.10, -.14, 0).multiplyScalar(env)))); } this.g.updateMatrixWorld(true);
    this.atteindre('Right', s.localToWorld(M.Right.p.clone()), q0.clone().multiply(M.Right.q), V(-.5, -1, 0));
    // cartouches, dans le repère de l'avant ouvert
    const neuves = r > .32, av = pal(r, .36, .50), en = doux(pal(r, .515, .585)), sort = pal(r, .20, .315); C.forEach((c, i) => { c.position.copy(base(i)); c.rotation.set(0, 0, 0); if (!neuves) { if (sort > 0) { c.position.x -= .10 * sort; c.position.y += .11 * sort - .30 * sort * sort; c.position.z += (i - 1) * .035 * sort; c.rotation.set(0, sort * (i - 1) * 3, sort * (5 + i)); } c.visible = sort < 1; } else { const loin = 1 - doux(av); c.position.x -= .034 * (1 - en) + .04 * loin; c.position.y -= .28 * loin; c.position.z -= .17 * loin; c.visible = r > .37; } }); a.cart_v0.material.emissiveIntensity = neuves ? .62 + 1.3 * Math.exp(-(((r - .60) / .03) ** 2)) : .06;
    // main gauche : prise → paume sur le bout → poche → cartouches → sous le canon → prise
    const pos = (f, n, k) => { const F = V(...f).normalize(), nn = V(...n).addScaledVector(F, -F.dot(V(...n))).normalize(); return { q: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, V().crossVectors(nn, F), nn)), k: V(...k) }; }, ca = Math.cos(an), sa = Math.sin(an), dansS = v => v.clone().applyQuaternion(b.quaternion).add(b.position);
    const tr = dansS(V(-.0310, .020, 0).sub(b.position).add(V(-.034 * (1 - en) - .04 * (1 - doux(av)), -.28 * (1 - doux(av)), -.17 * (1 - doux(av))))), haut = .075 * (1 - pal(r, .095, .137)) + .035 * pal(r, .145, .20), MAIN = {
      coup: pos([.55, -.10, .83], [0, -1, .05], [.158, .088 + haut, -.040]), poche: pos([.8, .5, .3], [0, 0, 1], [-.10, -.26, -.16]), cart: pos([.50, .10, .85], [.62, -.70, 0], [tr.x - .040, tr.y - .002, tr.z - .068]), dessous: pos([.55, .15, .83], [0, 1, .1], [.075 - .02 * ferme, -.035 - .055 * (1 - ferme), -.040]) };
    if (!this.dG) { const H = os.LeftHand, w = n => H.worldToLocal(os['L_' + n].getWorldPosition(V())), i = w('point1'), j = w('middle1'), bout = w('middle2'), c = i.clone().add(j).multiplyScalar(.5), f = bout.sub(j).normalize(), d = i.clone().sub(j); d.addScaledVector(f, -d.dot(f)).normalize(); this.dG = { c, i: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, d, V().crossVectors(f, d))).invert() }; } const D = this.dG, monde = o => { const q = q0.clone().multiply(o.q).multiply(D.i); return { p: s.localToWorld(o.k.clone()).sub(D.c.clone().multiplyScalar(os.LeftHand.getWorldScale(V()).x / 1).applyQuaternion(q)), q }; }, repos = { p: s.localToWorld(M.Left.p.clone()), q: q0.clone().multiply(M.Left.q) }, mel = (A, Z, k) => ({ p: A.p.clone().lerp(Z.p, k), q: A.q.clone().slerp(Z.q, k) });
    let X = mel(repos, monde(MAIN.coup), doux(pal(r, .01, .095))); X = mel(X, monde(MAIN.poche), doux(pal(r, .19, .32))); X = mel(X, monde(MAIN.cart), doux(pal(r, .33, .37))); X = mel(X, monde(MAIN.dessous), doux(pal(r, .625, .745))); X = mel(X, repos, doux(pal(r, .845, .97))); this.atteindre('Left', X.p, X.q, V(.6, -1, -.1));
    const O = B.fx.poses.ouvert, F = B.fx.poses.ferme, plie = .08 + .47 * pal(r, .28, .34) * (1 - pal(r, .59, .64)) + .12 * pal(r, .66, .76), k = pal(r, .01, .07) * (1 - pal(r, .87, .98)); for (const n in O) if (n[0] === 'L') os[n].quaternion.slerp(q1.fromArray(O[n]).slerp(q2_.fromArray(F[n]), plie), k); os.LeftHand.updateMatrixWorld(true);
  }
  // course : l'arme pivote autour de la poignée, canon vers le haut ; les épaules restent en place et les coudes suivent
  lever(L, j, vit) {
    const s = this.s, os = this.os, k = doux(this.hr), h = this.hanche, G = V().fromArray(B.fx.tenue[this.main.id].Right.k), qs = s.getWorldQuaternion(Q()), qi = qs.clone().invert(), M = {};
    for (const m of ['Left', 'Right']) { const H = os[m + 'Hand'], U = os[m + 'UpperArm']; M[m] = { p: s.worldToLocal(H.getWorldPosition(V())), q: qi.clone().multiply(H.getWorldQuaternion(Q())), u: U.getWorldPosition(V()), r: U.getWorldQuaternion(Q()) }; }
    // foulée : deux appuis par cycle, le poids de l'arme suit avec un léger retard
    const f = this.bob - .35, a = k * Math.min(1, vit / 5.5), pas = Math.abs(Math.sin(f)), cy = Math.cos(f), P0 = s.localToWorld(G.clone()), P1 = V(h.x - L.p[0], h.y - L.p[1], h.z + L.p[2]);
    const dir = V(0, 0, 1).applyEuler(new THREE.Euler(-(L.haut + (.055 * pas - .03) * a), L.cote + .060 * cy * a, 0, 'YXZ')), x0 = X.clone().applyQuaternion(qs), rot = Q().setFromAxisAngle(dir, L.roulis + .070 * Math.cos(f + .7) * a).multiply(Q().setFromUnitVectors(x0, dir));
    const q = Q().slerp(rot, k).multiply(qs), P = P0.lerp(P1, k); P.y += (.022 * pas - .012) * a - .030 * Math.sin(k * Math.PI); P.x += .014 * cy * a; P.z += .010 * Math.sin(f * 2) * a;
    s.quaternion.copy(q); s.position.copy(P).sub(G.applyQuaternion(q)); this.g.updateMatrixWorld(true);
    for (const m of ['Left', 'Right']) { const U = os[m + 'UpperArm'], g = m === 'Left' ? 1 : -1, d = M[m]; U.position.copy(U.parent.worldToLocal(d.u.add(v1.set(g * .02 * k, -.02 * k + .008 * pas * a, .012 * cy * g * a)))); U.quaternion.copy(U.parent.getWorldQuaternion(Q()).invert().multiply(d.r)); U.updateMatrixWorld(true); this.atteindre(m, s.localToWorld(d.p), q.clone().multiply(d.q), V(g * .45, -1, -.15)); }
    const O = B.fx.poses.ouvert; this.doigts('Right', null, { R_point1: O.R_point1, R_point2: O.R_point2, R_point3: O.R_point3 }, k);
  }
  // main gauche en poing autour de la poignée ajoutée sous le canon
  priseAvant(p, k) { const s = this.s, W = s.getWorldQuaternion(Q()), H = this.os.LeftHand, m = H.getWorldPosition(V()), q = H.getWorldQuaternion(Q()); this.atteindre('Left', m.lerp(s.localToWorld(v1.copy(p.p)).clone(), k), q.slerp(W.multiply(p.q), k)); this.doigts('Left', null, B.fx.poses.poing, k); }
  // montre l'arme : un flanc, puis elle tourne en l'air entre les deux mains, puis retour. k : 0 à 1
  montrer(k, A) {
    const s = this.s, os = this.os, env = doux(Math.min(1, k / .16)) * (1 - doux(Math.max(0, (k - .86) / .14))), vol = Math.max(0, Math.min(1, (k - .46) / .30)), l = vol > 0 && vol < 1 ? Math.sin(vol * Math.PI) : 0, flanc = Math.sin(Math.min(1, Math.max(0, (k - .08) / .36)) * Math.PI), G = V().fromArray(B.fx.tenue[this.main.id].Right.k), qs = s.getWorldQuaternion(Q()), qi = qs.clone().invert(), M = {};
    for (const m of ['Left', 'Right']) { const H = os[m + 'Hand']; M[m] = { p: s.worldToLocal(H.getWorldPosition(V())), q: qi.clone().multiply(H.getWorldQuaternion(Q())) }; }
    const P = s.localToWorld(G.clone()), rot = Q().setFromEuler(new THREE.Euler(-.16 * env - .10 * flanc, (A.poing ? .50 : .62) * flanc + .30 * env, (A.poing ? .75 : .55) * flanc, 'YXZ')), q0 = rot.multiply(qs); P.addScaledVector(V(A.poing ? .035 : .070, A.poing ? .045 : .035, A.poing ? -.03 : .02), env);
    const place = q => V().copy(P).sub(V().copy(G).applyQuaternion(q)); s.quaternion.copy(q0); s.position.copy(place(q0)); this.g.updateMatrixWorld(true); const but = {}; for (const m of ['Left', 'Right']) but[m] = { p: s.localToWorld(M[m].p.clone()), q: q0.clone().multiply(M[m].q) };
    but.Left.p.y -= .020 * l; but.Right.p.y -= .028 * l; for (const m of ['Left', 'Right']) this.atteindre(m, but[m].p, but[m].q, V(m === 'Left' ? .5 : -.5, -1, 0)); const O = B.fx.poses.ouvert, ou = Math.min(1, l * 1.8) * .75; if (ou > 0) for (const m of ['Left', 'Right']) this.doigts(m, null, O, ou);
    if (vol > 0 && vol < 1) { const c = V(A.poing ? -.02 : .06, 0, 0), t = doux(vol) * Math.PI * 2, axe = A.poing ? V(0, 0, 1) : V(1, 0, 0), q = q0.clone().multiply(Q().setFromAxisAngle(axe, A.poing ? -t * 2 : t * 2)), C0 = V().copy(c).applyQuaternion(q0).add(place(q0)); s.quaternion.copy(q); s.position.copy(C0).sub(V().copy(c).applyQuaternion(q)); s.position.y += l * (A.poing ? .10 : .075); s.updateMatrixWorld(true); }
  }
  // injection : l'avant-bras gauche se présente, la main droite y plante la seringue et pousse le piston. k : 0 à 1
  injecter(j, k) {
    const os = this.os, P = B.fx.poses, s = this.s, h = this.hanche, p2 = (a, b) => doux(Math.max(0, Math.min(1, (k - a) / (b - a)))); s.position.copy(S0.long); s.quaternion.copy(S0.q); for (const n in P.bras) os[n].quaternion.fromArray(P.bras[n]); this.g.updateMatrixWorld(true); for (const [m, x] of [['R_arm', -.19], ['L_arm', .19]]) { v1.set(h.x + x * 1.15, 1.69 - .31, h.z - .10); os[m].position.copy(this.rig.worldToLocal(v1)); } this.g.updateMatrixWorld(true);
    const oeil = V(h.x, h.y, h.z), e = p2(0, .20) * (1 - p2(.84, 1)), va = p2(.22, .40), pousse = p2(.44, .66), sort = p2(.70, .84), T = V(Math.sin(k * 90) * .0016, 0, 0).multiplyScalar(pousse * (1 - sort)), base = (m, f, d) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(f, d), f, d)), sens = m => { const H = os[m + 'Hand'], qh = H.getWorldQuaternion(Q()), i = os[m[0] + '_middle1'].getWorldPosition(V()).sub(H.getWorldPosition(V())).normalize(), a = os[m[0] + '_point1'].getWorldPosition(V()).sub(os[m[0] + '_pink1'].getWorldPosition(V())), t = a.addScaledVector(i, -a.dot(i)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(i, t, V().crossVectors(i, t))).premultiply(Q()).premultiply(qh.invert()); };
    const repere = (i, t) => { const a = i.clone().normalize(), b = t.clone().addScaledVector(a, -t.dot(a)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, V().crossVectors(a, b))); }, oriente = (m, i, t) => repere(i, t).multiply(sens(m).invert());
    const mg = V(-.020, -.060 - .34 * (1 - e), .47).add(oeil).add(T); this.atteindre('Left', mg, oriente('Left', V(-.90, .12, .30), V(-.10, .55, .85)), V(.75, -.75, -.1)); this.doigts('Left', null, P.ferme, .82); this.g.updateMatrixWorld(true);
    const po = os.LeftHand.getWorldPosition(V()), co = os.LeftLowerArm.getWorldPosition(V()), pique = po.clone().lerp(co, .52), av = co.clone().sub(po).normalize(), dir = V(.42, -.82, .28).normalize(), rec = .15 * (1 - va) + .17 * sort, pointe = pique.clone().addScaledVector(dir, -.030 - rec); pointe.y -= .30 * (1 - e);
    const S = this.seringue; if (S) { S.visible = true; S.position.copy(pointe).addScaledVector(dir, -.044); S.quaternion.setFromUnitVectors(V(0, -1, 0), dir); const L = S.userData.L.dose; if (L) { L.scale.y = 1 - .93 * pousse; L.position.y = -.128 * .93 * pousse; } }
    const md = pointe.clone().addScaledVector(dir, -.112).addScaledVector(V(-.055, -.01, -.045), 1); this.atteindre('Right', md, oriente('Right', V(.62, -.10, .72), V(.35, .9, -.2)), V(-.8, -.7, -.1)); this.doigts('Right', null, P.ferme, .80 + .15 * pousse); const c = os.R_thumb2; if (c) c.quaternion.slerp(q1.fromArray(P.ouvert.R_thumb2), .7 * (1 - pousse));
  }
  // la mallette passe une première fois à l'image pendant le décompte, hors du champ : pas d'à-coup quand elle sort
  preparerMallette(oui) { if (!this.vm) { this.vm = mallette(this.amb); this.R.vue.add(this.vm); } this.vm.traverse(o => { o.frustumCulled = !oui; }); if (!this.aCode) { this.vm.visible = oui; this.vm.position.set(0, -40, 0); } }
  // mallette : la main gauche la tient, l'index droit tape le code
  coder(j, t) {
    const os = this.os, P = B.fx.poses, s = this.s, h = this.hanche, D = deroule(t.mode, t.k, t.code), C = this.vm, U = C.userData; s.position.copy(S0.long); s.quaternion.copy(S0.q); for (const n in P.bras) os[n].quaternion.fromArray(P.bras[n]); this.g.updateMatrixWorld(true); for (const [m, x] of [['R_arm', -.19], ['L_arm', .19]]) { v1.set(h.x + x * 1.15, 1.69 - .31, h.z - .10); os[m].position.copy(this.rig.worldToLocal(v1)); } this.g.updateMatrixWorld(true);
    const bas = 1 - D.monte + D.descend; C.position.set(h.x + .01, h.y - .268 - .46 * bas, h.z + .53 + .05 * D.descend); C.rotation.set(-.66 + .5 * bas, .05, 0); U.ouvrir(D.ouvert); U.ecran(D.texte, D.petit, D.vert); U.enfoncer(D.touche, D.appui); U.voyant.color.setRGB(D.vert ? .1 : 2.6, D.vert ? 2.2 : .2, .1); C.updateMatrixWorld(true);
    const repere = (i, u) => { const a = i.clone().normalize(), b = u.clone().addScaledVector(a, -u.dot(a)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, V().crossVectors(a, b))); }, sens = m => { const H = os[m + 'Hand'], i = os[m[0] + '_middle1'].getWorldPosition(V()).sub(H.getWorldPosition(V())), a = os[m[0] + '_point1'].getWorldPosition(V()).sub(os[m[0] + '_pink1'].getWorldPosition(V())); return repere(i, a).premultiply(H.getWorldQuaternion(Q()).invert()); }, qc = C.getWorldQuaternion(Q()), dir = (x, y, z) => V(x, y, z).applyQuaternion(qc);
    // main gauche : sous le bord gauche de la coque
    this.atteindre('Left', C.localToWorld(V(.268, .006, -.075)), repere(dir(-.42, .10, .90), dir(-.10, .98, .12)).multiply(sens('Left').invert()), V(.8, -.7, -.1)); this.doigts('Left', null, P.ferme, .42);
    // main droite : au repos à côté du clavier, puis l'index sur chaque touche
    const K0 = C.localToWorld((D.avant ? lieuTouche(D.avant) : V(-.05, .10, -.07)).add(V(0, .012, 0))), K1 = C.localToWorld(lieuTouche(D.touche).add(V(0, .012, 0))), but = K0.lerp(K1, D.va).addScaledVector(dir(0, 1, 0), .028 * Math.sin(D.va * Math.PI) - .014 * D.appui + .02 * (1 - D.main)).addScaledVector(V(-.12, -.30, -.12), 1 - D.main), q = repere(dir(.16, -.60, .78), dir(.90, .30, .10)).multiply(sens('Right').invert());
    this.doigts('Right', null, P.ferme, .86); for (const n of ['R_point1', 'R_point2', 'R_point3']) if (os[n] && P.ouvert[n]) os[n].quaternion.slerp(q1.fromArray(P.ouvert[n]), .82); const bout = os.R_point4 || os.R_point3, w = but.clone().addScaledVector(dir(.10, -.45, .60), -.15); for (let i = 0; i < 3; i++) { this.atteindre('Right', w, q, V(-.8, -.7, -.1)); this.g.updateMatrixWorld(true); const e = bout.getWorldPosition(V()); if (bout === os.R_point3) e.addScaledVector(e.clone().sub(os.R_point2.getWorldPosition(V())).normalize(), .022); w.add(but.clone().sub(e)); }
  }
  // couteau en main : les bras partent des épaules du joueur
  tenirLame5(j, dt) {
    const os = this.os, P = B.fx.poses, s = this.s, h = this.hanche; s.position.copy(S0.long); s.quaternion.copy(S0.q); for (const n in P.bras) os[n].quaternion.fromArray(P.bras[n]); this.g.updateMatrixWorld(true);
    for (const [m, x] of [['R_arm', -.19], ['L_arm', .19]]) { v1.set(h.x + x * 1.15, 1.69 - .31, h.z - .10); os[m].position.copy(this.rig.worldToLocal(v1)); } this.g.updateMatrixWorld(true); this.tenirLame(j, V().copy(h).setY(1.69), 0, 0, dt);
  }
}
