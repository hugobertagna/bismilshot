// Fumée, poussière, éclats, douilles et brume de sang. Tout est dessiné ici.
import * as THREE from 'three';
const N = 220, ND = 48, V = () => new THREE.Vector3();
// nuage de fumée : 4 formes sur une planche, avec un relief simulé
function planche() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 4; k++) { const ox = k % 2 * 256 + 128, oy = (k >> 1) * 256 + 128; for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.pow(r(), .7) * 74, x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d, q = 9 + r() * 32 * (1 - d / 120), l = Math.round(150 + 90 * (-Math.sin(a) * d / 74 * .5 + .5) + r() * 15), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, `rgba(${l},${l},${l},.16)`); h.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GENRES = { beton: [.42, .40, .37, 5, .5], brique: [.40, .24, .18, 5, .5], metal: [.30, .30, .30, 1, .2], bois: [.36, .26, .16, 4, .35], verre: [.62, .66, .68, 2, .25], terre: [.20, .15, .10, 6, .55], herbe: [.16, .14, .08, 5, .45], tissu: [.34, .32, .30, 2, .3], platre: [.62, .60, .56, 6, .6] };
export class Particules {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.k = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); for (const [n, t] of [['iA', this.a], ['iB', this.b], ['iK', this.k]]) { t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); } g.instanceCount = 0;
    this.u = { tN: { value: planche() }, uL: { value: new THREE.Color(1, 1, 1) } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute vec4 iA, iB; attribute vec2 iK; varying vec2 vU; varying vec4 vC; void main() { float c = cos( iK.x ), s = sin( iK.x ); vec4 p = viewMatrix * vec4( iA.xyz, 1.0 ); p.xy += mat2( c, s, -s, c ) * position.xy * iA.w; vU = uv * 0.5 + vec2( mod( iK.y, 2.0 ), floor( iK.y * 0.5 ) ) * 0.5; vC = iB; vC.a *= smoothstep( 0.05, 0.5, -p.z ); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D tN; uniform vec3 uL; varying vec2 vU; varying vec4 vC; void main() { vec4 t = texture2D( tN, vU ); gl_FragColor = vec4( t.rgb * vC.rgb * uL, t.a * vC.a ); }' })); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
    this.p = Array.from({ length: N }, () => ({ t: 0, d: 1, v: V(), x: V(), a: 0, w: 0, t0: .1, t1: .5, c: [1, 1, 1], o: 0, f: 0, fr: 1, g: 0 })); this.i = 0;
    // éclats : petits morceaux solides qui rebondissent. Douilles : cylindres de laiton.
    const ec = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), this.mE = new THREE.MeshBasicMaterial({ color: 0xffffff }), 90); const dg = new THREE.CylinderGeometry(.0052, .0056, .034, 8, 1), dm = new THREE.MeshStandardMaterial({ color: 0xc89a45, metalness: 1, roughness: .28 }); this.ec = ec; this.do = new THREE.InstancedMesh(dg, dm, ND);
    for (const m of [ec, this.do]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); } this.mD = dm;
    const S = n => Array.from({ length: n }, () => ({ t: 0, p: V(), v: V(), q: new THREE.Quaternion(), w: V(), s: 1, pose: false })); this.e = S(90); this.d = S(ND); this.ie = this.id = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Vector3(); this.col = new THREE.Color(); this.rayon = null; this.surDouille = null;
  }
  vider() { for (const p of this.p) p.t = 0; for (const e of [...this.e, ...this.d]) e.t = 0; this.ec.count = this.do.count = 0; }
  bouffee(x, y, z, vx, vy, vz, t0, t1, d, o, c, fr = 2.2, g = -.12) { const p = this.p[this.i++ % N]; p.x.set(x, y, z); p.v.set(vx, vy, vz); p.t = p.d = d; p.t0 = t0; p.t1 = t1; p.o = o; p.c = c; p.a = Math.random() * 6.3; p.w = (Math.random() - .5) * 1.2; p.f = Math.random() * 4 | 0; p.fr = fr; p.g = g; return p; }
  impact(p, n, quoi) {
    const [r, g, b, nb, t] = GENRES[quoi] || GENRES.beton, A = (a = 1) => (Math.random() - .5) * a;
    for (let i = 0; i < Math.min(4, nb); i++) { const v = .5 + Math.random() * 2.2; this.bouffee(p.x + n.x * .03, p.y + n.y * .03, p.z + n.z * .03, n.x * v + A(.9), n.y * v + A(.9) + .15, n.z * v + A(.9), .04, t * (.7 + Math.random() * .7), .45 + Math.random() * .7, .34, [r * 1.5, g * 1.5, b * 1.5], 4.5); }
    if (quoi === 'metal') return; for (let i = 0; i < nb; i++) { const e = this.e[this.ie++ % 90], k = 1.2 + Math.random() * 3.4; e.p.set(p.x + n.x * .02, p.y + n.y * .02, p.z + n.z * .02); e.v.set(n.x * k + A(2.4), n.y * k + A(2) + 1.1, n.z * k + A(2.4)); e.w.set(A(30), A(30), A(30)); e.t = 1.6 + Math.random() * 2; e.s = quoi === 'bois' ? .010 : .004 + Math.random() * .010; e.pose = false; this.ec.setColorAt(this.e.indexOf(e), this.col.setRGB(r, g, b)); } this.ec.count = 90; if (this.ec.instanceColor) this.ec.instanceColor.needsUpdate = true;
  }
  gicler(p, dir, f) { const A = a => (Math.random() - .5) * a, cx = dir.z, cz = -dir.x, s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < 22 * f; i++) { const k = 1.4 + Math.random() * 3.4, l = s * (.5 + Math.random() * 1.6); this.bouffee(p.x + A(.05), p.y + A(.06), p.z + A(.05), -dir.x * k * .35 + cx * l + A(.8), 1.1 + Math.random() * 2.3, -dir.z * k * .35 + cz * l + A(.8), .012 + Math.random() * .014, .022 + Math.random() * .03, .5 + Math.random() * .35, .95, [.25, .010, .008], .5, 8.5); } this.sang(p, dir, 2); }
  sang(p, dir, f) { const A = a => (Math.random() - .5) * a; for (let i = 0; i < 2 + f; i++) { const k = .6 + Math.random() * 2.2; this.bouffee(p.x, p.y, p.z, dir.x * k + A(.7), dir.y * k + A(.6), dir.z * k + A(.7), .05, .24 + Math.random() * .22, .22 + Math.random() * .22, .52, [.26, .018, .014], 5, .5); } }
  // fumée qui sort du canon ; k grossit avec les tirs qui s'enchaînent
  canon(p, d, k = 1) { const A = a => (Math.random() - .5) * a; for (let i = 0; i < 2; i++) { const v = 1.4 + Math.random() * 2.2; this.bouffee(p.x + d.x * .05, p.y + d.y * .05, p.z + d.z * .05, d.x * v + A(.5), d.y * v + A(.4) + .12, d.z * v + A(.5), .05, .30 + .22 * k * Math.random(), .5 + Math.random() * .6, .10 + .05 * k, [.75, .74, .72], 5.5, -.22); } }
  douille(p, v, pompe) { const e = this.d[this.id++ % ND]; e.p.copy(p); e.v.copy(v); e.w.set((Math.random() - .5) * 40, (Math.random() - .5) * 40, (Math.random() - .5) * 40); e.q.random(); e.t = 9; e.s = pompe ? 1.9 : 1; e.pose = false; e.sonne = false; this.do.count = ND; }
  solide(e, dt, i, m, sonne) {
    if (e.t <= 0) { this.M.makeScale(0, 0, 0); m.setMatrixAt(i, this.M); return; } e.t -= dt; if (!e.pose) {
      e.v.y -= 9.8 * dt; const l = e.v.length() * dt; if (this.rayon && l > 1e-5) { const k = 1 / e.v.length(), h = this.rayon(e.p.x, e.p.y, e.p.z, e.v.x * k, e.v.y * k, e.v.z * k, l + .012); if (h) { const n = h.n, d = e.v.x * n.x + e.v.y * n.y + e.v.z * n.z; e.v.x -= 1.38 * d * n.x; e.v.y -= 1.38 * d * n.y; e.v.z -= 1.38 * d * n.z; e.v.multiplyScalar(.52); e.w.multiplyScalar(.55); if (sonne && !e.sonne) { e.sonne = true; this.surDouille?.(e.p); } if (n.y > .7 && e.v.lengthSq() < .16) { e.pose = true; e.p.y += Math.max(0, .006 - h.t); } } }
      if (!e.pose) { e.p.addScaledVector(e.v, dt); this.Q.setFromEuler(this._e ??= new THREE.Euler()); this._e.set(e.w.x * dt, e.w.y * dt, e.w.z * dt); e.q.multiply(this.Q.setFromEuler(this._e)); } if (e.p.y < -30) e.t = 0; }
    const s = e.s * Math.min(1, e.t * 3); m.setMatrixAt(i, this.M.compose(e.p, e.q, this.E.set(s, s, s)));
  }
  maj(dt, cam, X) {
    let n = 0; const A = this.a.array, B = this.b.array, K = this.k.array, vifs = this.vifs ??= []; vifs.length = 0; for (const p of this.p) { if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) continue; const f = Math.exp(-dt * p.fr); p.v.multiplyScalar(f); p.v.y -= p.g * dt * 4; p.x.addScaledVector(p.v, dt); p.a += p.w * dt; p.z = p.x.distanceToSquared(cam.position); vifs.push(p); }
    vifs.sort((a, b) => b.z - a.z); for (const p of vifs) { const k = 1 - p.t / p.d, i = n * 4; A[i] = p.x.x; A[i + 1] = p.x.y; A[i + 2] = p.x.z; A[i + 3] = p.t0 + (p.t1 - p.t0) * (1 - Math.pow(1 - k, 2.4)); B[i] = p.c[0]; B[i + 1] = p.c[1]; B[i + 2] = p.c[2]; B[i + 3] = p.o * Math.pow(1 - k, 1.3); K[n * 2] = p.a; K[n * 2 + 1] = p.f; n++; }
    this.m.geometry.instanceCount = n; this.m.visible = n > 0; if (n) this.a.needsUpdate = this.b.needsUpdate = this.k.needsUpdate = true;
    if (this.ec.count) { this.e.forEach((e, i) => this.solide(e, dt, i, this.ec)); this.ec.instanceMatrix.needsUpdate = true; } if (this.do.count) { this.d.forEach((e, i) => this.solide(e, dt, i, this.do, true)); this.do.instanceMatrix.needsUpdate = true; }
  }
  // lumière ambiante reçue par la fumée
  eclairer(c) { this.u.uL.value.lerp(c, .2); this.mE.color.copy(this.u.uL.value).multiplyScalar(.9); this.mD.envMapIntensity = Math.min(1.3, (c.r + c.g + c.b) / 1.6); }
}
