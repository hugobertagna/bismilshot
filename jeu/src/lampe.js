// Lampe fixée à l'arme, poussière en suspension et lampes des autres joueurs.
import * as THREE from 'three';
import { commun, FAISCEAU } from './lumiere.js';
const v = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3();
// allumée : p et dir = l'œil de celui qui la porte. Elle éclaire ce qu'il regarde, avec un léger retard sur la main.
export const LAMPE = { f: 0, dir: new THREE.Vector3(0, 0, 1),
  maj(dt, cam, oui, M, cote = 1) {
    this.f += ((oui ? 1 : 0) - this.f) * Math.min(1, dt * 26); if (!oui && this.f < .02) this.f = 0; commun.uLp.value.w = this.f * 4.4 * (this.k ??= 1); if (!this.f) { commun.uLpH.value.w = 0; return; }
    cam.getWorldDirection(d); if (this.dir.dot(d) < .6) this.dir.copy(d); else this.dir.lerp(d, Math.min(1, dt * 24)).normalize(); w.set(1, 0, 0).applyQuaternion(cam.quaternion); v.copy(cam.position).addScaledVector(w, .13 * cote); v.y -= .10; commun.uLp.value.set(v.x, v.y, v.z, this.f * 4.4 * (this.k ?? 1)); commun.uLpD.value.copy(this.dir);
    const p = cam.position, h = M.rayon(p.x, p.y, p.z, this.dir.x, this.dir.y, this.dir.z, 24), t = h ? h.t : 24; { const k = Math.min(1, .34 + .66 * Math.pow(Math.min(1, t / 10), .8)); this.k += (k - (this.k ??= 1)) * Math.min(1, dt * 5); } // l'œil s'habitue : de près, la lampe éblouit moins
    commun.uLpH.value.set(p.x + this.dir.x * Math.max(.1, t - .25), p.y + this.dir.y * Math.max(.1, t - .25), p.z + this.dir.z * Math.max(.1, t - .25), h ? this.f * .26 * Math.min(1, t * .6) / (1 + t * t * .03) : 0);
  } };
// grains de poussière autour du joueur, éclairés par la lampe et un peu par la salle
export class Poussiere {
  constructor(scene) {
    const n = 700, a = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 3; i++) a[i] = Math.random() * 7; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.u = { uLp: commun.uLp, uLpD: commun.uLpD, uLpH: commun.uLpH, uNuit: commun.uNuit, uT: commun.uT, uO: { value: new THREE.Vector3() }, uA: { value: 0 }, uH: { value: 900 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: `uniform float uT, uA, uH; uniform vec3 uO; varying float vL; ${FAISCEAU}
void main() { vec3 q = position + vec3( sin( uT * 0.21 + position.y * 3.0 ) * 0.35, uT * 0.035 + sin( uT * 0.33 + position.x * 4.0 ) * 0.12, cos( uT * 0.17 + position.x * 2.0 ) * 0.35 ); vec3 p = mod( q - uO, 7.0 ) - 3.5 + uO; vec4 e = viewMatrix * vec4( p, 1.0 ); vec3 l = p - uLp.xyz; float r = length( l ), z = -e.z; vL = uA * 0.07; if ( uLp.w > 0.0 ) vL += uLp.w * faisceau( dot( l / max( r, 0.01 ), uLpD ) ) / ( 1.0 + r * r * 0.35 ) * 0.10; vL *= smoothstep( 0.25, 0.9, z ) * smoothstep( 3.5, 2.4, length( p - uO ) ); gl_Position = projectionMatrix * e; gl_PointSize = clamp( uH * ( 0.0016 + 0.0024 * fract( position.x * 7.3 ) ) / max( z, 0.1 ), 1.0, 5.0 ); if ( vL < 0.002 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`, fragmentShader: 'varying float vL; void main() { float r = length( gl_PointCoord - 0.5 ); gl_FragColor = vec4( vec3( 1.0, 0.95, 0.86 ) * vL * smoothstep( 0.5, 0.05, r ), 1.0 ); }' });
    this.m = new THREE.Points(g, m); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.name = 'poussiere'; scene.add(this.m);
  }
  maj(dt, cam, R) { this.m.visible = !R.enStudio && R.sil.f.value > 0; this.u.uO.value.copy(cam.position); this.u.uH.value = R.r.domElement.height; const k = R.dedans && !R.estNuit ? 1 : 0; this.u.uA.value += (k - this.u.uA.value) * Math.min(1, dt * 2); }
}
// la lampe d'un autre joueur : un point qui éblouit quand elle est tournée vers toi
export class Lueurs {
  constructor(scene) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, '#fff'); k.addColorStop(.06, 'rgba(255,250,235,.95)'); k.addColorStop(.18, 'rgba(255,240,215,.28)'); k.addColorStop(.5, 'rgba(255,235,205,.06)'); k.addColorStop(1, 'rgba(255,235,205,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); this.L = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(2.4, 2.3, 2.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.visible = false; scene.add(s); return s; }); }
  maj(L, oeil) { this.L.forEach((s, i) => { const c = L[i]; s.visible = !!c; if (!c) return; c.bouche(s.position); w.copy(oeil).sub(s.position); const r = w.length(); w.divideScalar(r || 1); const f = Math.max(0, w.dot(c.vers)); s.position.addScaledVector(w, .06); s.scale.setScalar((.10 + .85 * Math.pow(f, 5)) * (1 + r * .035)); s.material.opacity = .22 + .78 * Math.pow(f, 3); }); }
}
