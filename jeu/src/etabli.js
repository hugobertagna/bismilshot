// L'établi de l'écran des classes : l'arme au-dessus d'un tapis gradué à l'échelle réelle, qu'on fait tourner à la souris.
import * as THREE from 'three';
import { ancres, valider } from './accessoires.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.max(a, Math.min(b, x)), LT = 1.76, HT = .96; // tapis, en mètres
export const PLACES = ['optique', 'canon', 'chargeur', 'poignee'];

// tapis : un carreau = 1 cm, un trait fort tous les 5 cm, chiffres en centimètres
function dessinTapis() {
  const c = document.createElement('canvas'); c.width = 3072; c.height = Math.round(3072 * HT / LT); const g = c.getContext('2d'), k = c.width / LT / 100, W = c.width, H = c.height, m = 4 * k; g.fillStyle = '#1d2622'; g.fillRect(0, 0, W, H);
  const n = Math.round((W - 2 * m) / k), p = Math.round((H - 2 * m) / k), x0 = (W - n * k) / 2, y0 = (H - p * k) / 2, os = a => `rgba(226,218,196,${a})`; g.lineCap = 'butt';
  for (let i = 0; i <= n; i++) { g.strokeStyle = os(i % 10 ? i % 5 ? .055 : .13 : .24); g.lineWidth = i % 5 ? 1.2 : 2; g.beginPath(); g.moveTo(x0 + i * k, y0); g.lineTo(x0 + i * k, y0 + p * k); g.stroke(); }
  for (let i = 0; i <= p; i++) { g.strokeStyle = os(i % 10 ? i % 5 ? .055 : .13 : .24); g.lineWidth = i % 5 ? 1.2 : 2; g.beginPath(); g.moveTo(x0, y0 + i * k); g.lineTo(x0 + n * k, y0 + i * k); g.stroke(); }
  g.fillStyle = os(.62); g.font = `600 ${1.5 * k}px Rajdhani, "Bahnschrift", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= n; i += 10) { g.fillText(i, x0 + i * k, y0 - 1.6 * k); g.fillText(i, x0 + i * k, y0 + p * k + 1.7 * k); } for (let i = 10; i < p; i += 10) { g.fillText(i, x0 - 1.8 * k, y0 + p * k - i * k); g.fillText(i, x0 + n * k + 1.8 * k, y0 + p * k - i * k); }
  // rapporteur, dans un coin
  g.strokeStyle = os(.26); g.lineWidth = 2; const cx = x0 + (n - 12) * k, cy = y0 + (p - 4) * k; for (const r of [6, 9]) { g.beginPath(); g.arc(cx, cy, r * k, Math.PI, 0); g.stroke(); } for (let a = 0; a <= 180; a += 5) { const q = Math.PI + a * Math.PI / 180, r = a % 45 ? a % 15 ? 8.5 : 8 : 6; g.beginPath(); g.moveTo(cx + Math.cos(q) * r * k, cy + Math.sin(q) * r * k); g.lineTo(cx + Math.cos(q) * 9 * k, cy + Math.sin(q) * 9 * k); g.stroke(); }
  // entailles et traces d'huile
  let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const x = h() * W, y = h() * H, a = h() * 6.3, l = (1 + h() * 7) * k; g.strokeStyle = h() < .5 ? `rgba(0,0,0,${.10 + h() * .22})` : os(.03 + h() * .07); g.lineWidth = .8 + h() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 16; i++) { const x = h() * W, y = h() * H, r = (2 + h() * 9) * k, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(4,6,5,${.10 + h() * .20})`); d.addColorStop(1, 'rgba(4,6,5,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Etabli {
  constructor(R) {
    this.R = R; this.az = 0; this.el = .10; this.vaz = this.vel = 0; this.zoom = 1; this.repos = 9; this.foyer = null; this.choc = 0; this.t = 0; this.m = V(); this.k = null; this.sortie = null; this.box = new THREE.Box3();
    const d = new THREE.DepthTexture(640, 352); d.minFilter = d.magFilter = THREE.NearestFilter; this.rt = new THREE.WebGLRenderTarget(640, 352, { depthTexture: d, generateMipmaps: false }); this.co = new THREE.OrthographicCamera(-.8, .8, .44, -.44, .01, 2.4); this.noir = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    const L = new THREE.TextureLoader(), bois = L.load('./assets/matieres/plywood_c.webp'); bois.colorSpace = THREE.SRGBColorSpace; bois.wrapS = bois.wrapT = THREE.RepeatWrapping; bois.anisotropy = 8;
    this.fond = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.ShaderMaterial({ depthWrite: true, uniforms: { uT: { value: dessinTapis() }, uB: { value: bois }, uO: { value: d }, uF: { value: .02 }, uD: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform sampler2D uT, uB, uO; uniform float uF; uniform vec2 uD; varying vec2 vP;
float bord( vec2 p, vec2 b, float r ) { vec2 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }
void main() {
  float d = bord( vP, vec2( ${(LT / 2).toFixed(3)}, ${(HT / 2).toFixed(3)} ), 0.018 ), w = fwidth( d );
  vec3 c = pow( texture2D( uB, vP.yx * 1.15 ).rgb, vec3( 1.15 ) ) * vec3( 0.30, 0.235, 0.18 ); c *= mix( 0.25, 1.0, smoothstep( 0.0, 0.035, d ) );
  vec3 t = texture2D( uT, vP / vec2( ${LT.toFixed(3)}, ${HT.toFixed(3)} ) + 0.5 ).rgb * 1.15; t += vec3( 0.05, 0.047, 0.04 ) * smoothstep( -0.0035, -0.0015, d );
  c = mix( t, c, smoothstep( -w, w, d ) );
  // ombre de l'arme, d'autant plus floue qu'elle est haute
  float o = 0.0; vec2 q = vP - uD; float h = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 6.2832;
  for ( int i = 0; i < 20; i ++ ) { float a = float( i ) * 2.4 + h, r = sqrt( ( float( i ) + 0.5 ) / 20.0 ) * uF; vec2 u = ( q + vec2( cos( a ), sin( a ) ) * r ) / vec2( 1.6, 0.88 ) + 0.5; if ( u.x > 0.0 && u.x < 1.0 && u.y > 0.0 && u.y < 1.0 ) o += step( texture2D( uO, u ).r, 0.9995 ); }
  c *= 1.0 - 0.80 * o / 20.0;
  // lampe d'atelier, en haut à gauche
  vec2 l = vP - vec2( -0.30, 0.34 ); float f = 1.0 / ( 1.0 + dot( l, l ) * 3.4 ); c *= mix( vec3( 0.13, 0.16, 0.20 ), vec3( 2.75, 2.35, 1.85 ), f * f );
  gl_FragColor = vec4( c, 0.0 );
}` })); this.fond.visible = false; this.fond.frustumCulled = false; R.vue.add(this.fond);
    // souris et doigt : tourner, zoomer
    const z = document.querySelector('#classes'); let id = null, x = 0, y = 0; z.addEventListener('pointerdown', e => { if (!e.target.closest('.scene3d') || e.target.closest('button')) return; id = e.pointerId; x = e.clientX; y = e.clientY; z.setPointerCapture(id); z.classList.add('tourne'); });
    z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; this.vaz = -dx * .0075; this.vel = dy * .0055; this.az += this.vaz; this.el = borne(this.el + this.vel, -.95, 1.25); this.repos = 0; });
    for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, e => { if (e.pointerId === id) { id = null; z.classList.remove('tourne'); } }); z.addEventListener('wheel', e => { if (!e.target.closest('.scene3d')) return; e.preventDefault(); this.zoom = borne(this.zoom * Math.exp(e.deltaY * .0011), .5, 1.25); this.repos = 0; }, { passive: false }); z.addEventListener('dblclick', e => { if (e.target.closest('.scene3d') && !e.target.closest('button')) { this.az = Math.atan2(Math.sin(this.az), Math.cos(this.az)); this.zoom = 1; this.repos = 9; } }); this.tient = () => id !== null;
  }
  // quitter l'établi : la caméra des bras retrouve son cadre
  fermer() { if (!this.ouvert) return; this.ouvert = false; this.fond.visible = false; this.k = null; this.R.camVue.clearViewOffset(); }
  mesurer(b) {
    const s = b.s, inv = s.matrixWorld.clone().invert(), M = new THREE.Matrix4(), B = this.box.makeEmpty(), q = new THREE.Box3(), e = b.main, l = e.A5 || valider(e.id, null); e.a.traverse(o => { if (!o.isMesh || !o.visible) return; let p = o.parent; while (p && p !== e.a) { if (!p.visible) return; p = p.parent; } o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); B.union(q.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); });
    let ch = null; if (e.ch) { ch = new THREE.Box3(); e.ch.traverse(o => { if (o.isMesh) { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); ch.union(q.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); } }); } this.a = ancres(e.id, l, ch); this.c = B.getCenter(V()); this.d = B.getSize(V());
  }
  cadrer(b, dt) {
    const e = b.main, C = this.R.camVue, W = innerWidth, H = innerHeight, s = b.s, cle = e.id + e.cle + e.skin, z = document.querySelector('#classes .scene3d'), r = z?.getBoundingClientRect(); this.t += dt; if (!r?.width) return;
    if (this.k !== cle) { b.g.updateMatrixWorld(true); const neuf = this.k === null, autre = !neuf && this.k0 !== e.id; this.mesurer(b); this.choc = neuf ? 0 : 1; this.k = cle; this.k0 = e.id; if (neuf || autre) { this.m.copy(this.c); if (neuf) { this.D = null; this.az = .55; this.repos = 9; } } }
    // retour au calme : l'arme oscille doucement de profil quand on n'y touche pas
    if (!this.tient()) { this.repos += dt; this.az += this.vaz * Math.exp(-this.repos * 5); if (this.repos > 5) { const k = Math.min(1, dt * 1.6), but = Math.sin(this.t * .42) * .34; this.az += Math.atan2(Math.sin(but - this.az), Math.cos(but - this.az)) * k; this.el += (.10 + Math.sin(this.t * .31) * .07 - this.el) * k; } }
    this.choc = Math.max(0, this.choc - dt * 3.2); const j = Math.sin(this.choc * Math.PI) * this.choc; s.position.y -= .010 * j; s.rotateX(.05 * j); b.g.updateMatrixWorld(true);
    const f = this.foyer && this.a[this.foyer], but = f ? V().copy(this.c).lerp(f, .72) : this.c, k = Math.min(1, dt * 6); this.m.lerp(but, k); const asp = W / H, tan = Math.tan(20 * Math.PI / 180), D0 = Math.max(this.d.x * 1.16 * W / (r.width * 2 * tan * asp), this.d.y * 1.75 * H / (r.height * 2 * tan)), D1 = D0 * this.zoom * (f ? .64 : 1); this.D = this.D === null ? D1 * 1.25 : this.D + (D1 - this.D) * k;
    const an = -Math.PI / 2 + this.az, v = V(Math.cos(an) * Math.cos(this.el), Math.sin(this.el), Math.sin(an) * Math.cos(this.el)), prof = Math.abs(v.x) * this.d.x / 2 + Math.abs(v.y) * this.d.y / 2 + Math.abs(v.z) * .035, m = s.localToWorld(V().copy(this.m)), c = s.localToWorld(V().copy(this.c)), q = s.getWorldQuaternion(new THREE.Quaternion()); v.applyQuaternion(q);
    C.up.set(0, 1, 0); C.position.copy(m).addScaledVector(v, this.D); C.lookAt(m); C.fov = 40; C.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H); C.updateMatrixWorld(true);
    const F = this.fond; F.visible = true; this.ouvert = true; F.quaternion.copy(C.quaternion); F.position.copy(c).addScaledVector(v, -(prof + .045)); F.updateMatrixWorld(true); const u = F.material.uniforms, h = prof + .045; u.uF.value = .012 + h * .16; u.uD.value.set(h * .34, -h * .42); this.co.quaternion.copy(C.quaternion); this.co.position.copy(c).addScaledVector(v, prof + .15); this.co.updateMatrixWorld(true); this.co.far = 2 * prof + .17; this.co.updateProjectionMatrix();
    if (this.sortie) { const o = {}; for (const n of PLACES) { const p = s.localToWorld(V().copy(this.a[n])).project(C); o[n] = [(p.x + 1) / 2 * W - r.left, (1 - p.y) / 2 * H - r.top]; } this.sortie(o, r); }
  }
  // silhouette de l'arme vue du dessus du tapis, pour son ombre
  ombrer(r) { if (!this.ouvert) return; const S = this.R.vue, m = S.overrideMaterial, t = r.getRenderTarget(), a = r.autoClear, e = S.environment; this.fond.visible = false; S.overrideMaterial = this.noir; r.autoClear = true; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(S, this.co); r.setRenderTarget(t); S.overrideMaterial = m; S.environment = e; r.autoClear = a; this.fond.visible = true; }
}
