// Contaminés et objets de Quai 13 : modèles, gestes et petites animations. Aucune règle ici.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { eclairer, ambiance } from './lumiere.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), OBJETS = ['distributeur', 'seringue', 'coffre', 'couvercle', 'etabli', 'presse', 'bidon', 'planche', 'grenade'];
export const K = { pret: false };
let charge; export function chargerZ(gl, tx) {
  return charge ??= (async () => {
    const A = './assets/zombie/', [z, t1, t2, ...o] = await Promise.all([gl.loadAsync(A + 'zombie.glb'), tx.loadAsync(A + 'zombie_1.webp'), tx.loadAsync(A + 'zombie_2.webp'), ...OBJETS.map(n => gl.loadAsync(A + n + '.glb'))]);
    for (const t of [t1, t2]) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } K.scene = z.scene; K.clips = Object.fromEntries(z.animations.map(c => [c.name, c])); K.tenues = [null, t1, t2]; OBJETS.forEach((n, i) => { K[n] = o[i].scene; }); K.pret = true;
  })().catch(e => { charge = null; throw e; });
}
// copie d'un objet, éclairée comme le reste ; lum : parties lumineuses gardées à part
export function objet(n, amb) { const g = clone(K[n]), L = {}; g.traverse(o => { if (!o.isMesh) return; const nom = o.material.name; o.material = o.material.clone(); if (/^(neon|voyant|ecran|phare|lampe|dose)/.test(nom)) { L[nom] = o; o.material.toneMapped = true; } else { eclairer(o.material, 'D', amb); L[nom] = o; } o.layers.enable(1); }); g.userData.L = L; g.userData.amb = amb; return g; }
export const lumiereZ = () => ambiance();
// un contaminé : squelette, gestes, tenue et ce qu'il faut pour viser juste
export class Contamine {
  constructor(R, i) {
    this.R = R; this.i = i; this.amb = ambiance(); this.g = clone(K.scene); this.os = {}; this.a = {}; this.n = null; this.tete = V(); this.cou = V(); this.bassin = V(); this.pg = V(); this.pd = V(); this.sonde = Math.random() * .3; this.taille = .95 + (i * .37 % 1) * .11;
    this.g.traverse(o => { if (o.isBone) this.os[o.name] = o; if (o.isMesh) { const m = o.material.clone(), t = K.tenues[i % 3]; if (t) m.map = t; m.color.setScalar(.58); o.material = eclairer(m, 'D', this.amb); o.frustumCulled = false; o.layers.enable(1); this.mat = m; } }); this.stable = ['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Head'].map(n => this.os[n]).filter(Boolean).map(o => ({ o, f: o.name === 'Hips' ? .55 : /Neck|Head/.test(o.name) ? 1 : .85, p: o.position.clone(), pa: o.position.clone(), r: o.quaternion.clone(), a: o.quaternion.clone(), s: o.quaternion.clone(), ok: false })); this.g.scale.setScalar(this.taille); this.mix = new THREE.AnimationMixer(this.g); this.g.visible = false; R.scene.add(this.g); this.haut = this.os.CameraSocket || this.os.Head;
  }
  jouer(n, { v = 1, boucle = true, fondu = .22, relance = false, de = 0 } = {}) { if (this.n === n && !relance) { this.a[n].timeScale = v; return; } const p = this.n && this.a[this.n], a = this.a[n] ??= this.mix.clipAction(K.clips[n]); a.reset(); a.setLoop(boucle ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = v; a.setEffectiveWeight(1); a.time = de; a.play(); if (p && p !== a) { if (fondu) a.crossFadeFrom(p, fondu, false); else p.stop(); } this.n = n; }
  duree(n) { return K.clips[n].duration; }
  maj(z, dt, SO) {
    const g = this.g; g.position.set(z.p.x, z.p.y + (z.dy || 0), z.p.z); g.rotation.set(0, z.lacet, 0); for (const h of this.stable) if (h.ok) { h.o.quaternion.copy(h.a); if (h.o.name === 'Hips') h.o.position.copy(h.pa); } this.mix.update(dt); { const m = z.mort ? 0 : this.n === 'Marche' || this.n === 'Course' ? .93 : this.n === 'Rampe' ? .4 : 0; this.km = (this.km || 0) + (m - (this.km || 0)) * Math.min(1, dt * 5); /* la tête reste braquée devant : elle suit la moyenne du geste au lieu de ballotter */ for (const h of this.stable) { h.a.copy(h.o.quaternion); h.ok = true; h.s.slerp(h.a, Math.min(1, dt * .8)); if (this.km > .01) h.o.quaternion.slerp(h.s, this.km * h.f); if (h.o.name === 'Hips') { h.pa.copy(h.o.position); h.p.lerp(h.pa, Math.min(1, dt * .8)); h.o.position.x += (h.p.x - h.pa.x) * this.km * .85; } } } if (z.recul > .01) { z.recul *= Math.exp(-dt * 8); const o = this.os.Spine; o.rotation.x -= z.recul * .35; } g.updateMatrixWorld(true);
    this.haut.getWorldPosition(this.tete); this.os.Neck.getWorldPosition(this.cou); this.os.Hips.getWorldPosition(this.bassin); this.os.LeftFoot.getWorldPosition(this.pg); this.os.RightFoot.getWorldPosition(this.pd); this.coup = Math.max(0, (this.coup || 0) - dt * 6); this.amb.uCoup.value = this.coup * .22; this.sonde -= dt; if (this.sonde < 0) { this.sonde = .3; SO.maj(V(z.p.x, z.p.y + 1.2, z.p.z), this.amb, .5); }
  }
  naitre() { this.mix.stopAllAction(); this.n = null; this.g.visible = true; this.coup = 0; }
  oter() { this.R.scene.remove(this.g); this.mix.stopAllAction(); this.g.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.mat.dispose(); }
}
// carte des distances jusqu'au joueur le plus proche, recalculée par petits morceaux
export class Flux {
  constructor(M) { this.M = M; this.d = new Uint32Array(M.N).fill(4e9); this.e = new Uint32Array(M.N); this.b = Array.from({ length: 8 }, () => []); this.actif = false; this.t = 0; }
  partir(P) { this.e.fill(4e9); this.b.forEach(l => { l.length = 0; }); this.c = 0; this.vide = 0; for (const p of P) { const n = this.M.noeud(p.x, p.y, p.z, true); if (n >= 0) { this.e[n] = 0; this.b[0].push(n); } } this.actif = true; }
  pas(max) { const { M, e, b } = this; while (max > 0 && this.vide < 8) { const l = b[this.c & 7]; if (!l.length) { this.c++; this.vide++; continue; } this.vide = 0; const n = l.pop(); if (e[n] !== this.c) continue; max--; const v = M.vois[n]; for (let k = 0; k < v.length; k += 2) { const m = v[k]; if (this.bl?.[m]) continue; const c = this.c + (v[k + 1] > .35 ? 7 : 5); if (c < e[m]) { e[m] = c; b[c & 7].push(m); } } } if (this.vide >= 8) { [this.d, this.e] = [this.e, this.d]; this.actif = false; this.pret = true; } }
  maj(dt, P) { this.t -= dt; if (this.actif) this.pas(9000); else if (this.t <= 0 && P.length) { this.t = .35; this.partir(P); } }
  // point à viser quelques pas plus loin
  suite(p, k = 5) { const M = this.M; let n = M.noeud(p.x, p.y, p.z, true); if (n < 0 || !this.pret) return null; for (let i = 0; i < k; i++) { const v = M.vois[n]; let m = n, d = this.d[n]; for (let j = 0; j < v.length; j += 2) if (this.d[v[j]] < d) { d = this.d[v[j]]; m = v[j]; } if (m === n) break; n = m; } return M.pos(n); }
  loin(p) { const n = this.M.noeud(p.x, p.y, p.z, true); return n < 0 ? 1e9 : this.d[n] * .06; }
}
