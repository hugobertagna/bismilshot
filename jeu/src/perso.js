// Persos : corps vu par les autres (jambes et buste animés séparément) et bras à la première personne.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { eclairer, ambiance } from './rendu.js';
import { habiller, peindre, matiere } from './armes.js';
import { monter, valider, relever, equiperPieces } from './accessoires.js';
const JAMBES = /^(Root|Hips|(Left|Right)(UpperLeg|LowerLeg|Foot|Toes))\./, X = new THREE.Vector3(1, 0, 0), HAUT = new THREE.Vector3(0, 1, 0);
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), qa = Q(), qb = Q(), mix = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t), pal = (t, a, b) => doux(Math.max(0, Math.min(1, (t - a) / (b - a))));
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
  swat: { nom: 'Bastion', role: 'Intervention', texte: 'Casque lourd, lunettes de nuit et gilet complet. Toujours le premier à passer la porte.' },
  tactique: { nom: 'Viper', role: 'Éclaireur', texte: 'Masque blindé et visière rouge. Tu la vois briller, il est déjà trop tard.' },
  militaire: { nom: 'Fauve', role: 'Assaut', texte: 'Bras nus, gilet chargé de munitions et treillis usé. Il ne connaît que le combat de près.' },
};
export const PERSO0 = 'swat';
export function preparer(corps, armes, fiche, couteau, gestes) {
  const perso = gestes; for (const id in armes) relever(id, armes[id][0].scene);
  const bas = {}, haut = {}, plein = {}; for (const c of perso.animations) { plein[c.name] = c; bas[c.name] = new THREE.AnimationClip(c.name + '_b', c.duration, c.tracks.filter(t => JAMBES.test(t.name))); haut[c.name] = new THREE.AnimationClip(c.name + '_h', c.duration, c.tracks.filter(t => !JAMBES.test(t.name))); }
  B = { couteau, corps, armes, fiche, bas, haut, plein, off: new THREE.Quaternion(...fiche.attache_arme.rotation_xyzw), ap: new THREE.Vector3(...fiche.attache_arme.position) };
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
    this.vue = vue; const g = this.g = clone((B.corps[id] || B.corps[PERSO0]).scene), amb = this.amb = ambiance(), os = this.os = {}, jeter = [], mats = new Map(); this.mats = mats; this.peau = [];
    const mat = m => { if (!mats.has(m)) mats.set(m, eclairer(m.clone(), 'D', amb)); return mats.get(m); };
    g.traverse(o => { if (o.isBone) os[o.name] = o; if (o.isMesh) { const n = o.name + '|' + (o.parent?.name || ''); if (/bras/.test(n) !== vue) jeter.push(o); else { o.material = mat(o.material); o.frustumCulled = false; this.peau.push(o); } } }); jeter.forEach(o => o.removeFromParent());
    const s = this.s = new THREE.Group(); s.quaternion.copy(B.off); s.position.copy(B.ap); os.WeaponSocket.add(s); this.mix = new THREE.AnimationMixer(g); this.sac = {}; this.main = null; this.gl = 0; this.dec = V(); this.incl = Q();
  }
  // met une arme en main (les armes déjà sorties restent prêtes dans le sac)
  equiper(id, skin = 'origine', acc = null) {
    let e = this.sac[id]; if (this.main && this.main !== e) this.main.a.visible = false;
    if (!e) {
      const src = B.armes[id][this.vue ? 0 : 1], a = clone(src.scene), ma = new THREE.AnimationMixer(a); e = this.sac[id] = { id, A: monter(id, null), a, ma, arm: new Couche(ma, Object.fromEntries(src.animations.map(c => [c.name, c]))), pieces: [], skin: null };
      a.traverse(o => { if (o.isMesh) { o.userData.m0 = o.material; o.frustumCulled = false; if (!this.vue && this.g.userData.omb) o.layers.enable(1); e.pieces.push(o); } if (/^chargeur_vide/.test(o.name) && !e.ch) e.ch = o; if (/^chargeur_plein/.test(o.name) && !e.cp) e.cp = o; if (/^culasse/.test(o.name) && !e.cu) e.cu = o; }); e.ch0 = e.ch?.position.clone(); e.cu0 = e.cu?.position.clone(); this.s.add(a);
    }
    const l = valider(id, acc), cl = JSON.stringify(l), neuf = e.cle !== cl; if (neuf) { e.cle = cl; e.A = monter(id, l); e.plus = equiperPieces(e, l, this.vue, matiere); for (const o of e.plus) { o.frustumCulled = false; if (!this.vue && this.g.userData.omb) o.layers.enable(1); } }
    if (e.skin !== skin || neuf) { const nv = new Map(); for (const o of [...e.pieces, ...e.plus]) { const m = o.userData.m0; if (!nv.has(m)) nv.set(m, peindre(eclairer(habiller(m, skin), 'D', this.amb))); o.material = nv.get(m); } e.mats?.forEach(m => m.dispose()); e.mats = nv; e.skin = skin; }
    e.a.visible = true; this.main = e; this.arm = e.arm; this.fl?.position.set(e.A.canon + .03, e.A.bouche || 0, 0); this.gl = 0; e.arm.n = null; e.ma.stopAllAction(); if (e.cp) e.cp.visible = !e.A.poing; return e;
  }
  tirArme() { if (this.main.A.poing) this.gl = 1; else this.arm.jouer('Tir_coup', { boucle: false, fondu: 0, relance: true }); }
  finRecharge() { if (!this.main.A.poing) this.arm.jouer('Tir_coup', { boucle: false, fondu: 0, relance: true }); }
  tournerMonde(b, dq) { b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb).invert(); b.quaternion.copy(qb.multiply(q4.copy(dq).multiply(qa))); b.updateMatrixWorld(true); }
  // bras à deux segments : amène la main au point et à l'orientation voulus
  atteindre(cote, cible, quat) {
    const o = this.os, U = o[cote + 'UpperArm'], L = o[cote + 'LowerArm'], H = o[cote + 'Hand'], a = v1.setFromMatrixPosition(U.matrixWorld), b = v2.setFromMatrixPosition(L.matrixWorld), c = v3.setFromMatrixPosition(H.matrixWorld), la = a.distanceTo(b), lb = b.distanceTo(c), d = Math.max(.08, Math.min(la + lb - .004, a.distanceTo(cible)));
    const u = v4.subVectors(a, b).normalize(), w = v5.subVectors(c, b).normalize(), axe = new THREE.Vector3().crossVectors(u, w).normalize(), ang = Math.acos(Math.max(-1, Math.min(1, u.dot(w)))), vou = Math.acos(Math.max(-1, Math.min(1, (la * la + lb * lb - d * d) / (2 * la * lb))));
    this.tournerMonde(L, q3.setFromAxisAngle(axe, vou - ang)); c.setFromMatrixPosition(H.matrixWorld); this.tournerMonde(U, q3.setFromUnitVectors(v4.subVectors(c, a).normalize(), v5.subVectors(cible, a).normalize()));
    H.getWorldQuaternion(qa); this.tournerMonde(H, q3.copy(quat).multiply(qa.invert()));
  }
  // pistolet tenu à deux mains, et sa recharge : r = avancement de 0 à 1
  tenirPoing(avant, cote, haut, lacet, tangage, r, vide, dt) {
    const e = this.main, s = this.s, H = this.os.RightHand, L = this.os.LeftHand; this.g.updateMatrixWorld(true); const W = s.getWorldPosition(V()), qW = s.getWorldQuaternion(Q()), iW = qW.clone().invert();
    const mL = L.getWorldQuaternion(Q()), rel = iW.clone().multiply(mL), hp = H.getWorldPosition(V()).sub(W), hq = H.getWorldQuaternion(Q()); // prise d'origine
    const f = V().set(Math.sin(lacet) * Math.cos(tangage), Math.sin(tangage), Math.cos(lacet) * Math.cos(tangage)), g = V().crossVectors(HAUT, f).normalize(), penche = r > 0 ? pal(r, 0, .14) * (1 - pal(r, .82, 1)) : 0;
    const dq = Q().setFromAxisAngle(f, penche * .5).multiply(Q().setFromAxisAngle(g, penche * -.28)), W2 = W.clone().addScaledVector(f, avant - penche * .07).addScaledVector(g, cote).addScaledVector(HAUT, haut + penche * .03);
    this.atteindre('Right', hp.applyQuaternion(dq).add(W2), dq.clone().multiply(hq)); s.updateWorldMatrix(true, true); s.getWorldQuaternion(qW);
    // main gauche : autour de la poignée, ou en train de changer le chargeur
    const R = Porteur.R ??= Q().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .62).multiply(Q().setFromAxisAngle(X, Math.PI / 2)), p = V().set(-.150, -.062, -.047); let m = 0;
    if (r > 0) { const bas = V().set(-.185, -.215, -.030), loin = V().set(-.20, -.44, -.10); if (r < .16) p.lerp(bas, pal(r, 0, .16)); else if (r < .36) { m = pal(r, .16, .36); p.copy(bas).lerp(loin, m); } else if (r < .46) { p.copy(loin); m = 1; } else if (r < .70) { m = 1 - pal(r, .46, .70); p.copy(bas).lerp(loin, m); } else p.copy(V().copy(bas).lerp(p, pal(r, .72, .90))); }
    if (e.ch) { e.ch.position.copy(e.ch0); e.ch.position.x -= m * .07; e.ch.position.y -= m * .235; e.ch.position.z -= m * .06; e.ch.visible = !(m > .97); }
    this.gl = Math.max(0, this.gl - dt * 14); if (e.cu) e.cu.position.x = e.cu0.x - .030 * (vide && (r <= 0 || r < .86) ? 1 : this.gl);
    this.atteindre('Left', s.localToWorld(p), qW.clone().multiply(R).multiply(rel)); s.updateWorldMatrix(false, true);
  }
  // coup de couteau : la main gauche quitte l'arme, tranche de gauche à droite, puis revient. r : 0 à 1
  trancher(r, base, lacet, tangage) {
    const L = this.os.LeftHand; if (!this.lame) { this.lame = couteau(this.amb); L.add(this.lame); if (!this.vue && this.g.userData.omb) this.lame.traverse(o => o.layers.enable(1)); } this.lame.visible = r > 0; if (!(r > 0)) return; this.g.updateMatrixWorld(true);
    const c = Math.cos(tangage), f = V().set(Math.sin(lacet) * c, Math.sin(tangage), Math.cos(lacet) * c), g = V().crossVectors(HAUT, f).normalize(), h = V().crossVectors(f, g), k = pal(r, 0, .22) * (1 - pal(r, .66, 1)), a = pal(r, .16, .52), m = L.getWorldPosition(V()), q = L.getWorldQuaternion(Q());
    const but = base.clone().addScaledVector(f, .34 + .20 * Math.sin(a * Math.PI)).addScaledVector(g, mix(.34, -.22, a)).addScaledVector(h, mix(.02, -.20, a));
    // lame dans l'axe du regard, tranchant vers la droite
    const x = V().copy(f).multiplyScalar(.62).addScaledVector(h, .62).addScaledVector(g, mix(.55, -.75, a)).normalize(), y = V().crossVectors(g, x).cross(x).negate().normalize(), z = V().crossVectors(x, y), W = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), qm = W.multiply(this.lame.quaternion.clone().invert());
    this.atteindre('Left', m.lerp(but, k), q.slerp(qm, k)); L.updateWorldMatrix(false, true);
  }
  oterArmes() { for (const k in this.sac) { this.sac[k].acc?.forEach(o => o.userData.propre?.dispose()); this.sac[k].mats?.forEach(m => m.dispose()); this.sac[k].ma.stopAllAction(); } this.mats.forEach(m => m.dispose()); }
}
export const COUPE = .62; // durée du geste, en secondes
export class Corps extends Porteur {
  constructor(scene, couleur, rendu, id) {
    super(false, id); this.scene = scene; scene.add(this.g); (this.sil = rendu.sil).sujets.add(this.g); this.bas = new Couche(this.mix, B.bas); this.haut = new Couche(this.mix, B.haut);
    this.teinte = couleur; this.contour(Corps.force); this.capJambes = 0; this.fl = rendu.flamme(.42); this.s.add(this.fl); this.tFl = 0; this.coup = 0; this.equiper('nocturne');
    this.ombre = new THREE.Mesh(new THREE.CircleGeometry(.55, 20).rotateX(-Math.PI / 2), Corps.mo ??= Corps.matOmbre()); this.ombre.renderOrder = 1; scene.add(this.ombre); this.tete = V(); this.bassin = V(); this.cou = V(); this.pg = V(); this.pd = V();
  }
  // liseré qui détache les silhouettes du décor (réglable)
  contour(k) { this.bord = new THREE.Color(this.teinte).multiplyScalar(k); this.amb.uBord.value.copy(this.bord); }
  static force = .75;
  static matOmbre() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  // e : {p, v, lacet, tangage, accroupi, sprint, ausol, vise, recharge, cycle, mort}
  maj(e, dt) {
    const vx = e.v.x, vz = e.v.z, vit = Math.hypot(vx, vz), poing = this.main.A.poing; let cap = e.lacet, sens = 1, bouge = '';
    if (!e.mort) {
      if (vit > .35) { let d = Math.atan2(Math.sin(Math.atan2(vx, vz) - e.lacet), Math.cos(Math.atan2(vx, vz) - e.lacet)); if (Math.abs(d) > 1.75) { d += d > 0 ? -Math.PI : Math.PI; sens = -1; } cap = e.lacet + d; }
      let d = Math.atan2(Math.sin(cap - this.capJambes), Math.cos(cap - this.capJambes)); this.capJambes += d * Math.min(1, dt * 11); const A = B.fiche.animations;
      if (!e.ausol) this.bas.jouer('Saut_air', { fondu: .12 }); else if (e.accroupi) vit > .35 ? this.bas.jouer('Accroupi_marche', { vitesse: sens * vit / A.Accroupi_marche.vitesse_m_s }) : this.bas.jouer('Accroupi');
      else if (vit < .35) this.bas.jouer(e.vise ? 'Visee' : 'Attente'); else if (vit < 1.9) this.bas.jouer('Marche', { vitesse: sens * vit / A.Marche.vitesse_m_s }); else if (vit < 5) this.bas.jouer('Course', { vitesse: sens * vit / A.Course.vitesse_m_s }); else this.bas.jouer('Sprint', { vitesse: sens * vit / A.Sprint.vitesse_m_s });
      if (e.recharge && !poing) { bouge = e.recharge; this.haut.jouer(bouge, { boucle: false, vitesse: e.vRech || 1 }); } else if (e.cycle > 0) bouge = 'verrou'; else if (e.sprint && vit > 4.8 && !poing) this.haut.jouer('Sprint', { vitesse: vit / A.Sprint.vitesse_m_s }); else this.haut.jouer(e.vise || poing ? 'Visee' : 'Attente', { fondu: .14 });
    }
    this.g.position.set(e.p.x, e.p.y, e.p.z); this.g.rotation.y = this.capJambes; this.mix.update(dt); this.main.ma.update(dt); this.g.updateMatrixWorld(true);
    if (!e.mort) { // le buste vise exactement là où le joueur regarde
      if ((e.vise || poing) && !bouge) { this.s.getWorldQuaternion(q1); v1.copy(X).applyQuaternion(q1); const c = Math.cos(e.tangage); v2.set(Math.sin(e.lacet) * c, Math.sin(e.tangage), Math.cos(e.lacet) * c); q2.setFromUnitVectors(v1, v2); } else q2.setFromAxisAngle(HAUT, Math.atan2(Math.sin(e.lacet - this.capJambes), Math.cos(e.lacet - this.capJambes)));
      this.tournerMonde(this.os.Spine, q2); if (poing) this.tenirPoing(.15, .05, .02, e.lacet, e.tangage, e.recharge ? Math.max(.001, e.tR / e.dRech) : 0, e.vide, dt);
      if (e.coupe > 0 || this.lame?.visible) this.trancher(e.coupe > 0 ? 1 - e.coupe / COUPE : 0, this.os.Neck.getWorldPosition(V()), e.lacet, e.tangage);
    }
    this.os.CameraSocket.getWorldPosition(this.tete); this.os.Hips.getWorldPosition(this.bassin); this.os.Neck.getWorldPosition(this.cou); this.os.LeftFoot.getWorldPosition(this.pg); this.os.RightFoot.getWorldPosition(this.pd); this.ombre.position.set(this.bassin.x, e.p.y + .012, this.bassin.z);
    this.tFl -= dt; this.fl.visible = this.tFl > 0; this.coup = Math.max(0, this.coup - dt * 6); this.amb.uCoup.value = this.coup * .35; this.vif = e.mort ? Math.max(0, (this.vif ?? 1) - dt * 1.5) : 1; this.amb.uBord.value.copy(this.bord).multiplyScalar(this.vif);
  }
  tir() { if (!this.main.A.son.feutre) { this.tFl = .035; this.fl.material.rotation = Math.random() * 6.3; } this.tirArme(); }
  verrou(v) { const a = this.haut.jouer('Recharge_complete', { boucle: false, relance: true, fondu: .1, vitesse: v }); a.time = VERROU; }
  recharger(n, v = 1) { if (this.main.A.poing) return; this.haut.jouer(n, { boucle: false, relance: true, vitesse: v }); this.arm.jouer(n, { boucle: false, fondu: 0, relance: true, vitesse: v }); }
  mourir(fini) { for (const c of [this.bas, this.haut]) { const a = c.jouer('Mort', { boucle: false, fondu: fini ? 0 : .1, relance: true }); if (fini) a.time = a.getClip().duration; } }
  renaitre(cap) { this.capJambes = cap; this.mix.stopAllAction(); this.bas.n = this.haut.n = null; }
  bouche(v) { return this.s.localToWorld(v.set(this.main.A.canon + .005, this.main.A.bouche || 0, 0)); }
  oter() { this.sil.sujets.delete(this.g); this.scene.remove(this.g, this.ombre); this.mix.stopAllAction(); this.oterArmes(); this.g.traverse(o => o.isSkinnedMesh && o.skeleton.dispose()); this.fl.material.dispose(); }
}
// Photo de l'arme telle qu'elle est équipée (skin et accessoires), fond transparent.
const photos = new Map(); let labo;
export function portrait(R, id, skin = 'origine', acc = null) {
  const l = valider(id, acc), k = id + '|' + skin + '|' + JSON.stringify(l); if (photos.has(k)) return photos.get(k); const r = R.r, W = 960, H = 384;
  if (!labo) { const s = new THREE.Scene(), a = new THREE.DirectionalLight(0xfff1dc, 5.2), b = new THREE.DirectionalLight(0xbfd4e6, 3.2); a.position.set(-.5, 1.3, -1); b.position.set(1, -.3, -.7); s.add(a, b, new THREE.HemisphereLight(0xffffff, 0x6b6257, 2.6)); labo = { s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10), t: new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }), px: new Float32Array(W * H * 4) }; }
  const a = clone(B.armes[id][0].scene), e = { id, a, pieces: [] }, jeter = [], mats = new Map(); a.traverse(o => { if (/^chargeur_plein/.test(o.name)) jeter.push(o); }); jeter.forEach(o => o.removeFromParent());
  a.traverse(o => { if (o.isMesh) { o.userData.m0 = o.material; e.pieces.push(o); } if (/^chargeur_vide/.test(o.name) && !e.ch) e.ch = o; if (/^culasse/.test(o.name) && !e.cu) e.cu = o; });
  for (const o of [...e.pieces, ...equiperPieces(e, l, false, matiere)]) { const m = o.userData.m0; if (!mats.has(m)) mats.set(m, peindre(habiller(m, skin))); o.material = mats.get(m); o.frustumCulled = false; }
  labo.s.add(a); labo.s.environment = R.env; labo.s.environmentIntensity = 1.6; const q = new THREE.Box3().setFromObject(a), c = q.getCenter(V()), d = q.getSize(V()), w = Math.max(d.x * 1.03, d.y * 1.05 * W / H) / 2, C = labo.c; C.left = -w; C.right = w; C.top = w * H / W; C.bottom = -C.top; C.updateProjectionMatrix(); C.position.set(c.x, c.y, -3); C.lookAt(c);
  const t0 = r.getRenderTarget(), al = r.getClearAlpha(), co = r.getClearColor(new THREE.Color()), au = r.autoClear; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(labo.t); r.render(labo.s, C); r.readRenderTargetPixels(labo.t, 0, 0, W, H, labo.px); r.setRenderTarget(t0); r.setClearColor(co, al); r.autoClear = au;
  const im = new ImageData(W, H), P = labo.px, D = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, n = (y * W + x) * 4; for (let j = 0; j < 3; j++) D[n + j] = 255 * Math.pow(1 - Math.exp(-P[s + j] * 1.25), .4545); D[n + 3] = P[s + 3] * 255; }
  const g = document.createElement('canvas'), h = document.createElement('canvas'); g.width = W; g.height = H; g.getContext('2d').putImageData(im, 0, 0); h.width = W / 2; h.height = H / 2; const z = h.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(g, 0, 0, W / 2, H / 2);
  labo.s.remove(a); e.acc.forEach(o => o.userData.propre?.dispose()); mats.forEach(x => x.dispose()); const u = h.toDataURL('image/webp', .9); if (photos.size > 80) photos.delete(photos.keys().next().value); photos.set(k, u); return u;
}
// ---------------------------------------------------------------- bras du joueur, vus depuis ses yeux
export class Bras extends Porteur {
  constructor(rendu, id) {
    super(true, id); this.R = rendu; rendu.vue.add(this.g); this.c = new Couche(this.mix, B.plein); this.c.jouer('Visee'); this.fl = rendu.flamme(.26); this.s.add(this.fl); this.tFl = 0; this.recul = 0; this.balx = this.baly = 0; this.bob = 0; this.sp = 0; this.re = 0; this.montre = 0; this.equiper('nocturne');
    this.hanche = new THREE.Vector3(.035, 1.705, .045); this.hPoing = new THREE.Vector3(.062, 1.638, .02); this.camR = new THREE.Euler(0, Math.PI, 0, 'YXZ'); this.mat = new THREE.Matrix4();
  }
  maj(j, dt) {
    const A = this.main.A, vit = Math.hypot(j.v.x, j.v.z), k = (v, c, l) => v + (c - v) * Math.min(1, dt * l), C = this.R.camVue; this.sp = k(this.sp, j.sprint && vit > 4 && !j.recharge ? 1 : 0, 9); this.re = k(this.re, j.recharge && !A.poing ? 1 : j.cycle > 0 ? .55 : 0, 8);
    if (j.recharge && !A.poing) this.c.jouer(j.recharge, { boucle: false, fondu: .16, vitesse: j.vRech || 1 }); else if (!(j.cycle > 0)) this.c.jouer('Visee', { fondu: .2 }); this.mix.update(dt); this.main.ma.update(dt);
    if (A.poing) this.tenirPoing(.10, .055, -.005, 0, 0, j.recharge ? Math.max(.001, j.tR / j.dRech) : 0, j.vide, dt);
    if (j.coupe > 0 || this.lame?.visible) this.trancher(j.coupe > 0 ? 1 - j.coupe / COUPE : 0, V().copy(this.hanche).setY(1.60), 0, 0);
    this.recul = k(this.recul, 0, 13); this.balx = k(this.balx, j.dl * -.9, 10); this.baly = k(this.baly, j.dt * -.9, 10); if (j.ausol) this.bob += dt * vit * 2.25; const a = 1 - j.mire * .88, amp = Math.min(1, vit / 4.5) * a, ch = j.change > 0 ? doux(1 - Math.abs(j.change / j.dChange * 2 - 1)) : 0;
    this.g.updateMatrixWorld(true); this.s.localToWorld(v1.set(...A.mire[0])); this.s.localToWorld(v2.set(...A.mire[1])); this.fl.visible = (this.tFl -= dt) > 0; this.g.visible = !j.mort && !(A.lunette && j.mire > .86); this.peau.forEach(o => { o.visible = !this.vitrine; });
    if (this.vitrine) { // écran des classes : l'arme seule, qui pivote doucement
      this.s.getWorldQuaternion(q1); const t = performance.now() / 1000, L = A.poing ? .40 : A.lunette ? 1.10 : .86, W = innerWidth, asp = W / innerHeight, large = W > 900, pan = large ? document.querySelector('#classes > div')?.getBoundingClientRect().right || 590 : 0, m = this.s.localToWorld(v1.set(A.poing ? -.02 : A.canon - L * .5, A.poing ? -.04 : -.02, 0)), an = -Math.PI / 2 + Math.sin(t * .45) * .55, el = .20 + Math.sin(t * .31) * .10, D = Math.max(L * 1.3, L / (.62 * asp * (large ? Math.max(.2, (W - pan) / W) : 1))); v2.set(Math.cos(an) * Math.cos(el), Math.sin(el), Math.sin(an) * Math.cos(el)).applyQuaternion(q1);
      C.position.copy(m).addScaledVector(v2, D); v3.crossVectors(v2, HAUT).normalize(); C.lookAt(v4.copy(m).addScaledVector(v3, large ? D * .728 * asp * pan / 2 / W : 0)); if (Math.abs(C.fov - 40) > .01) { C.fov = 40; C.updateProjectionMatrix(); } this.g.visible = true; return;
    }
    C.position.lerpVectors(A.poing ? this.hPoing : this.hanche, v1, j.mire); C.position.x += Math.cos(this.bob) * .011 * amp + this.balx * .10 * a - this.sp * .02; C.position.y += Math.abs(Math.sin(this.bob)) * .013 * amp + this.baly * .08 * a - this.sp * (A.poing ? .004 : .012) + (1 - j.mire) * Math.sin(performance.now() / 900) * .0015; C.position.z += this.recul * (.038 - .014 * j.mire) - this.re * .05; if (this.main.reticule) this.main.reticule.material.opacity = Math.max(0, j.mire * 2 - 1); if (this.main.faisceau) this.main.faisceau.visible = j.mire < .5 && !j.recharge && !(j.change > 0) && this.sp < .3; C.position.y += this.re * .035 + ch * .16;
    this.camR.set(this.recul * -.030 * a + this.sp * (A.poing ? .02 : .03) + this.re * -.36 + ch * .55, Math.PI + this.balx * .4 * a - this.sp * (A.poing ? .10 : .24), this.sp * .16); C.quaternion.setFromEuler(this.camR); if (j.mire > .001) { this.mat.lookAt(v1, v2, C.up); q1.setFromRotationMatrix(this.mat); C.quaternion.slerp(q1, j.mire); } const f = 56 - 14 * j.mire; if (Math.abs(C.fov - f) > .01) { C.fov = f; C.updateProjectionMatrix(); }
  }
  oter() { this.R.vue.remove(this.g); this.mix.stopAllAction(); this.oterArmes(); this.g.traverse(o => o.isSkinnedMesh && o.skeleton.dispose()); this.fl.material.dispose(); }
  tir() { const A = this.main.A; this.recul = Math.min(2.6, this.recul + .55 + A.recul[0] * .55); if (!A.son.feutre) { this.tFl = .032; this.fl.material.rotation = Math.random() * 6.3; } this.tirArme(); this.fl.getWorldPosition(this.R.eclairVue.position); this.R.eclairVue.intensity = A.son.feutre ? .1 : .8; }
  verrou(v) { const a = this.c.jouer('Recharge_complete', { boucle: false, relance: true, fondu: .1, vitesse: v }), b = this.arm.jouer('Recharge_complete', { boucle: false, fondu: 0, relance: true, vitesse: v }); a.time = VERROU; if (b) b.time = VERROU; }
  recharger(n, v = 1) { if (this.main.A.poing) return; this.c.jouer(n, { boucle: false, relance: true, fondu: .16, vitesse: v }); this.arm.jouer(n, { boucle: false, fondu: 0, relance: true, vitesse: v }); }
}
