// Vitres cassables : une balle, une explosion ou un coup de couteau les fait tomber en morceaux, et on peut alors passer.
import * as THREE from 'three';
import { eclairer, ambiance } from './lumiere.js';
const alea = (a, b) => a + Math.random() * (b - a), borne = (x, a, b) => Math.max(a, Math.min(b, x)), LOTS = 46;
// ouvertures laissées par les murs : un appui en bas, un linteau du même gabarit au-dessus
export function ouvertures(boites) {
  const cle = b => [b[0], b[2], b[3], b[5], b[6]].map(x => (+x).toFixed(2)).join(), G = new Map(), L = []; for (const b of boites) if (b[7] === 'solide' && Math.min(b[3], b[5]) < .16 && Math.max(b[3], b[5]) > .45 && Math.max(b[3], b[5]) < 1.6) (G.get(cle(b)) || G.set(cle(b), []).get(cle(b))).push(b);
  for (const l of G.values()) { l.sort((a, b) => a[1] - b[1]); for (let i = 1; i < l.length; i++) { const y0 = l[i - 1][1] + l[i - 1][4], y1 = l[i][1] - l[i][4], h = y1 - y0, a = l[i], x = a[3] > a[5]; if (h > .7 && h < 2.4 && l[i - 1][4] > .12) L.push([a[0], (y0 + y1) / 2, a[2], x ? a[3] - .05 : .012, h / 2 - .03, x ? .012 : a[5] - .05, a[6], 'verre']); } } return L;
}
// garde-corps vitrés du décor : chaque panneau droit ou incliné est retiré du modèle et devient cassable
function panneaux(map) {
  if (!map) return []; if (map.userData.panneaux) return map.userData.panneaux.map(b => ({ ...b })); const F = [], v = new THREE.Vector3(); map.updateMatrixWorld(true);
  map.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || !/^verre/i.test(m.material.name)) return; const g = m.geometry, p = g.attributes.position, n = p.count, W = new Float32Array(n * 3), par = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, K = new Map();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); W.set([v.x, v.y, v.z], i * 3); const k = v.x.toFixed(3) + ',' + v.y.toFixed(3) + ',' + v.z.toFixed(3); if (K.has(k)) par[f(i)] = f(K.get(k)); else K.set(k, i); }
    const ix = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i); for (let i = 0; i < ix.length; i += 3) { par[f(ix[i])] = f(ix[i + 1]); par[f(ix[i + 2])] = f(ix[i + 1]); }
    const C = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = f(ix[i]); (C.get(r) || C.set(r, []).get(r)).push(i); }
    for (const T of C.values()) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, aire = 0; const S = new Set(); for (const t of T) { const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]; S.add(a); S.add(b); S.add(c); const ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], wx = W[c] - W[a], wy = W[c + 1] - W[a + 1], wz = W[c + 2] - W[a + 2]; aire += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; }
      for (const a of S) { x0 = Math.min(x0, W[a]); x1 = Math.max(x1, W[a]); z0 = Math.min(z0, W[a + 2]); z1 = Math.max(z1, W[a + 2]); } const enX = x1 - x0 > z1 - z0, w = enX ? x1 - x0 : z1 - z0, ep = enX ? z1 - z0 : x1 - x0; if (w < .35 || ep > .02) continue;
      const o = enX ? 0 : 2, u0 = enX ? x0 : z0, G = [], D = []; for (const a of S) { const u = W[a + o] - u0; if (u < .02) G.push(W[a + 1]); else if (u > w - .02) D.push(W[a + 1]); } if (!G.length || !D.length) continue; const g0 = Math.min(...G), g1 = Math.max(...G), d0 = Math.min(...D), d1 = Math.max(...D), h = g1 - g0;
      if (h < .4 || h > 1.6 || Math.abs(d1 - d0 - h) > .06 || Math.abs(aire - w * h) > .06 * w * h) continue; F.push({ m, T, enX, w, h, x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: (g0 + g1 + d0 + d1) / 4, k: (d0 - g0) / w });
    }
  });
  // deux faces dos à dos forment un seul panneau, découpé tous les 1,5 m environ
  const L = []; for (const a of F) { if (a.pris) continue; const j = F.filter(b => !b.pris && b.enX === a.enX && Math.abs(b.w - a.w) < .15 && Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < .14); let x = 0, y = 0, z = 0; for (const b of j) { b.pris = true; x += b.x / j.length; y += b.y / j.length; z += b.z / j.length; const g = b.m.geometry; if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const t of b.T) { const q = g.index.array; q[t + 1] = q[t + 2] = q[t]; } g.index.needsUpdate = true; }
    const n = Math.max(1, Math.round(a.w / 1.5)), l = a.w / n; for (let i = 0; i < n; i++) { const u = (i + .5) * l - a.w / 2; L.push({ deco: true, x: a.enX ? x + u : x, y: y + a.k * u, z: a.enX ? z : z + u, hx: a.enX ? l / 2 - .006 : .008, hy: a.h / 2, hz: a.enX ? .008 : l / 2 - .006, c: 1, s: 0, k: a.k, bas: y - a.h / 2, haut: y + a.h / 2 }); } }
  map.userData.panneaux = L; return L.map(b => ({ ...b }));
}
export class Vitres {
  constructor(R, M, S) {
    this.R = R; this.M = M; this.S = S; this.L = [...M.boites.filter(b => b.genre === 'verre'), ...panneaux(R.map)]; this.lots = []; this.actifs = []; this.amb = ambiance(); this.amb.uAmb.value.setRGB(.55, .58, .62); this.amb.uBas?.value.setRGB(.3, .3, .3); const n = this.L.length; if (!n) return;
    this.m = eclairer(new THREE.MeshStandardMaterial({ name: 'vitre', color: 0x3a4a46, transparent: true, opacity: .15, roughness: .03, metalness: .1, envMapIntensity: 4.6, depthWrite: false, side: THREE.DoubleSide }), 'D', this.amb); this.me = eclairer(new THREE.MeshStandardMaterial({ name: 'eclat', color: 0xffffff, vertexColors: true, transparent: true, opacity: 1, roughness: .05, metalness: .1, envMapIntensity: 3.2, depthWrite: false, side: THREE.DoubleSide }), 'D', this.amb);
    this.g = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), this.m, n); this.g.frustumCulled = false; this.g.renderOrder = 3; this.g.name = 'vitres'; const o = this.t = new THREE.Object3D(); this.L.forEach((b, i) => { b.iv = i; this.placer(b); }); R.scene.add(this.g); const pq = new THREE.PlaneGeometry(.01, .01); pq.setAttribute('color', new THREE.BufferAttribute(new Float32Array(16).fill(1), 4)); const q = new THREE.Mesh(pq, this.me); q.visible = false; this.g.add(q);
  }
  placer(b) { const o = this.t; o.position.set(b.x, b.y, b.z); o.rotation.set(0, Math.atan2(b.s, b.c), 0); o.scale.set(b.hx, b.hy, b.hz); o.updateMatrix(); if (b.k) o.matrix.elements[b.hx > b.hz ? 1 : 9] += b.k * Math.max(b.hx, b.hz); this.g.setMatrixAt(b.iv, o.matrix); }
  get cassees() { return this.L.filter(b => b.casse).map(b => b.iv); }
  // vitres traversées par un tir, de la plus proche à la plus loin
  traversees(o, d, max) {
    const T = []; for (const b of this.L) { if (b.casse) continue; const kx = b.k && b.hx > b.hz ? b.k : 0, kz = b.k && !kx ? b.k : 0, X = o.x - b.x, Z = o.z - b.z, Y = o.y - b.y - kx * X - kz * Z, p = [X * b.c - Z * b.s, Y, X * b.s + Z * b.c], e = [d.x * b.c - d.z * b.s, d.y - kx * d.x - kz * d.z, d.x * b.s + d.z * b.c], h = [b.hx, b.hy, b.hz]; let t0 = 0, t1 = max + (b.deco ? .14 : 0); for (let k = 0; k < 3 && t0 <= t1; k++) { if (Math.abs(e[k]) < 1e-9) { if (Math.abs(p[k]) > h[k]) t1 = -1; continue; } const a = (-h[k] - p[k]) / e[k], c = (h[k] - p[k]) / e[k]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 <= t1) T.push({ i: b.iv, t: t0 }); }
    return T.sort((a, b) => a.t - b.t);
  }
  proches(p, r) { return this.L.filter(b => !b.casse && Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z) < r + Math.max(b.hx, b.hz)).map(b => b.iv); }
  // i : vitre, p : point d'impact, d : sens du coup
  briser(i, p, d, muet = false) {
    const b = this.L[i]; if (!b || b.casse) return false; b.casse = true; if (!b.deco) this.M.retirer(b); this.g.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.g.instanceMatrix.needsUpdate = true; if (!muet) this.S.brise?.(p); this.eclats(b, p, d, muet); return true;
  }
  reparer() { for (const b of this.L) if (b.casse) { b.casse = false; if (!b.deco) this.M.remettre(b); this.placer(b); this.g.instanceMatrix.needsUpdate = true; } for (const l of this.lots) { l.g.removeFromParent(); l.g.geometry.dispose(); } this.lots = []; this.actifs = []; }
  oter() { this.reparer(); if (this.g) { this.g.removeFromParent(); this.g.geometry.dispose(); this.m.dispose(); this.me.dispose(); } }
  // fêlures en étoile autour de l'impact, découpées au cadre
  eclats(b, p, d, pose) {
    const large = b.hx > b.hz, W = large ? b.hx : b.hz, H = b.hy, ux = large ? b.c : b.s, uz = large ? -b.s : b.c, u0 = borne((p.x - b.x) * ux + (p.z - b.z) * uz, -W * .95, W * .95), kp = b.k || 0, v0 = borne(p.y - b.y - kp * u0, -H * .95, H * .95), nx = -uz, nz = ux, sens = d.x * nx + d.z * nz >= 0 ? 1 : -1;
    const na = 11, R = [0, .07, .17, .34, .62, 1.05, 1.7, 2.8, 4.4], A = Array.from({ length: na }, (_, i) => (i + alea(-.3, .3)) / na * 6.2832), pt = R.map((r, j) => A.map(a => { const q = a + alea(-.09, .09) * (j ? 1 : 0), s = r * (j ? alea(.86, 1.14) : 0); return [u0 + Math.cos(q) * s, v0 + Math.sin(q) * s]; })), E = [];
    const coupe = (P, k, s, m) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], da = m - s * a[k], dc = m - s * c[k]; if (da >= 0) o.push(a); if (da * dc < 0) { const t = da / (da - dc); o.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } } return o; };
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < na; i++) { const n = (i + 1) % na; let P = j ? [pt[j][i], pt[j + 1][i], pt[j + 1][n], pt[j][n]] : [pt[0][0], pt[1][i], pt[1][n]]; P = coupe(coupe(coupe(coupe(P, 0, 1, W), 0, -1, W), 1, 1, H), 1, -1, H); if (P.length < 3) continue; const c = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]), bord = P.some(q => Math.abs(q[0]) > W - .002 || Math.abs(q[1]) > H - .002); let aire = 0; for (let k = 0; k < P.length; k++) { const q = P[k], w = P[(k + 1) % P.length]; aire += q[0] * w[1] - w[0] * q[1]; } if (Math.abs(aire) < .0006) continue;
      // les gros morceaux du bord cassent encore : on garde une dent accrochée au cadre
      const loin = Math.hypot(c[0] - u0, c[1] - v0), reste = bord && Math.random() < .55; E.push({ P: reste ? P.map(q => (Math.abs(q[0]) > W - .002 || Math.abs(q[1]) > H - .002 ? q : [q[0] + Math.sign(c[0] || 1) * 0 + (Math.abs(c[0]) / W > Math.abs(c[1]) / H ? Math.sign(c[0]) * (W - Math.abs(q[0])) * .72 : 0), q[1] + (Math.abs(c[0]) / W > Math.abs(c[1]) / H ? 0 : Math.sign(c[1]) * (H - Math.abs(q[1])) * .72)])) : P, c, loin, reste }); }
    const taille = e => (e.P.length - 2) * 3 + e.P.length * 6, nv = E.reduce((s, e) => s + taille(e), 0), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 4); let k = 0; const dl = Math.hypot(d.x, d.y, d.z) || 1;
    for (const e of E) {
      e.k = k; e.n = taille(e); { const nf = (e.P.length - 2) * 3; for (let i = 0; i < e.n; i++) col.set(i < nf ? [.55, .68, .64, .17] : [.86, 1, .95, .80], (k + i) * 4); } k += e.n; e.x = b.x + ux * e.c[0]; e.y = b.y + e.c[1] + kp * e.c[0]; e.z = b.z + uz * e.c[0]; e.L = e.P.map(q => new THREE.Vector3(ux * (q[0] - e.c[0]), q[1] - e.c[1] + kp * (q[0] - e.c[0]), uz * (q[0] - e.c[0]))); e.I = e.L.map(q => q.clone().multiplyScalar(Math.max(.35, 1 - .009 / Math.max(.01, q.length())))); e.q = new THREE.Quaternion(); if (e.reste) { e.fixe = true; continue; }
      const f = 4.2 * Math.exp(-e.loin * 2.4) + .35; e.v = new THREE.Vector3(nx * sens * f * alea(.4, 1.2) + d.x / dl * f * .4 + alea(-.5, .5), d.y / dl * f * .3 + alea(-.3, .8), nz * sens * f * alea(.4, 1.2) + d.z / dl * f * .4 + alea(-.5, .5)); e.w = new THREE.Vector3(alea(-6, 6), alea(-4, 4), alea(-6, 6)).multiplyScalar(.35 + f * .4); e.att = e.loin * .10 + alea(0, .05); e.sol = null;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); const m = new THREE.Mesh(g, this.me); m.frustumCulled = false; m.renderOrder = 3; m.name = 'eclats'; const l = { g: m, E, t: 0, tinte: 0 }; this.lots.push(l); this.R.scene.add(m); if (this.lots.length > LOTS) { const v = this.lots.shift(); v.g.removeFromParent(); v.g.geometry.dispose(); this.actifs = this.actifs.filter(x => x !== v); }
    if (pose) for (let i = 0; i < 150; i++) this.avancer(l, 1 / 50, true); this.ecrire(l); this.actifs.push(l); for (let i = 0; i < 3; i++) this.R.part.impact(p, { x: nx * sens, y: .2, z: nz * sens }, 'verre');
  }
  avancer(l, dt, muet) {
    l.t += dt; let vif = false; for (const e of l.E) { if (e.fixe) continue; vif = true; if (l.t < e.att) continue; e.v.y -= 9.81 * dt; e.x += e.v.x * dt; e.y += e.v.y * dt; e.z += e.v.z * dt; const w = e.w.length(); if (w > .01) e.q.premultiply(q1.setFromAxisAngle(v1.copy(e.w).divideScalar(w), w * dt)).normalize();
      const h = this.M.sol(e.x, e.y + .1, e.z, .02); if (e.y <= h + .012 && e.v.y < 0) { e.y = h + .012; if (e.v.y < -1.3) { if (!muet && l.tinte < 9 && Math.random() < .4) { l.tinte++; this.S.tinte?.(e); } e.v.y *= -.22; e.v.x *= .5; e.v.z *= .5; e.w.multiplyScalar(.5); } else { // le morceau se couche à plat
        v2.set(this.nx0(l, e)[0], 0, this.nx0(l, e)[1]); v1.copy(v2).applyQuaternion(e.q); q1.setFromUnitVectors(v1, v2.set(0, v1.y >= 0 ? 1 : -1, 0)); e.q.premultiply(q1).normalize(); e.y = h + .006 + Math.random() * .006; e.fixe = true; } }
      if (e.y < -20) e.fixe = true; }
    return vif;
  }
  nx0(l, e) { const a = e.L[0], b = e.L[1], c = e.L[2]; v3.subVectors(b, a).cross(v4.subVectors(c, a)).normalize(); return [v3.x, v3.z]; }
  ecrire(l) { const p = l.g.geometry.attributes.position, n = l.g.geometry.attributes.normal; for (const e of l.E) { if (e.ecrit) continue; const L = e.L.map(q => q.clone().applyQuaternion(e.q)), I = e.I.map(q => q.clone().applyQuaternion(e.q)); v3.subVectors(L[1], L[0]).cross(v4.subVectors(L[2], L[0])).normalize(); let k = e.k; for (let i = 1; i < L.length - 1; i++) for (const q of [I[0], I[i], I[i + 1]]) { p.setXYZ(k, e.x + q.x, e.y + q.y, e.z + q.z); n.setXYZ(k, v3.x, v3.y, v3.z); k++; } for (let i = 0; i < L.length; i++) { const j = (i + 1) % L.length; for (const q of [L[i], L[j], I[j], L[i], I[j], I[i]]) { p.setXYZ(k, e.x + q.x, e.y + q.y, e.z + q.z); n.setXYZ(k, v3.x, v3.y, v3.z); k++; } } if (e.fixe) e.ecrit = true; } p.needsUpdate = n.needsUpdate = true; }
  maj(dt) { if (!this.actifs.length) return; this.actifs = this.actifs.filter(l => { const v = this.avancer(l, Math.min(dt, .04)); this.ecrire(l); return v; }); }
}
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q1 = new THREE.Quaternion();
