// Objets originaux de Quai 13 modelés ici : main moqueuse de la caisse, crâne de docker, bombe ventrue et colonne de lumière.
import * as THREE from 'three';
import { eclairer } from './lumiere.js';
const mat = (amb, c, r = .6, m = 0, e = 0) => { const k = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); if (e) { k.emissive.setHex(c); k.emissiveIntensity = e; return k; } return eclairer(k, 'D', amb); };
const pose = (g, geo, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.layers.enable(1); g.add(o); return o; };
const boule = (a = 28, b = 20) => new THREE.SphereGeometry(1, a, b), capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 18);
// gant de docker en cuir, majeur levé
export function doigt(amb) {
  const g = new THREE.Group(), cuir = mat(amb, 0x8a5220, .78), sombre = mat(amb, 0x3a2412, .8), fil = mat(amb, 0xa58a56, .75);
  pose(g, boule(), cuir, [0, 0, 0], [.056, .060, .030]); pose(g, new THREE.CylinderGeometry(.043, .058, .10, 28), sombre, [0, -.095, 0], [1, 1, .72]); pose(g, new THREE.TorusGeometry(.050, .005, 8, 30), fil, [0, -.052, 0], [1, .72, 1], [Math.PI / 2, 0, 0]);
  pose(g, capsule(.0150, .040), cuir, [-.006, .072, .002]); pose(g, capsule(.0140, .036), cuir, [-.006, .118, .003]); pose(g, boule(), fil, [-.006, .146, .013], [.009, .011, .003]);
  for (const [x, y] of [[-.040, .044], [.026, .046], [.049, .034]]) { pose(g, capsule(.0145, .020), cuir, [x, y, .010], [1, 1, 1], [.5, 0, 0]); pose(g, capsule(.0138, .022), cuir, [x, y - .014, .034], [1, 1, 1], [-.12, 0, 0]); }
  pose(g, capsule(.0150, .044), cuir, [-.014, .004, .045], [1, 1, 1], [0, 0, 1.15]); g.scale.setScalar(2.6); const o = new THREE.Group(); o.add(g); return o;
}
// crâne fendu, casque de chantier cabossé, braises dans les orbites
export function crane(amb) {
  const g = new THREE.Group(), os = mat(amb, 0x8a7c5c, .72), noir = mat(amb, 0x0b0806, 1), casque = mat(amb, 0xa85f0c, .5), braise = mat(amb, 0xff7a1c, .5, 0, 2.2);
  pose(g, boule(36, 26), os, [0, .06, -.01], [.135, .135, .158]); pose(g, boule(), os, [0, -.045, .062], [.088, .070, .080]); pose(g, boule(), os, [0, -.125, .058], [.074, .034, .070]);
  for (const s of [-1, 1]) { pose(g, boule(), noir, [s * .052, .018, .118], [.036, .032, .030]); pose(g, boule(12, 8), braise, [s * .052, .016, .138], [.011, .011, .008]); pose(g, boule(), os, [s * .096, -.022, .066], [.026, .020, .058]); pose(g, boule(), os, [s * .050, .058, .128], [.044, .011, .020], [0, 0, s * -.22]); }
  pose(g, new THREE.ConeGeometry(.017, .040, 3), noir, [0, -.030, .136], [1, 1, .6]); for (let i = 0; i < 7; i++) if (i !== 4) for (const y of [-.082, -.110]) pose(g, capsule(.0068, .012), os, [(i - 3) * .0165, y, .134 - Math.abs(i - 3) * .0055]); pose(g, new THREE.BoxGeometry(.11, .008, .02), noir, [0, -.096, .118]);
  pose(g, new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), casque, [0, .085, -.01], [.152, .128, .176], [-.10, 0, .07]); pose(g, new THREE.CylinderGeometry(1, 1, .010, 40), casque, [0, .088, .012], [.160, 1, .205], [-.10, 0, .07]); pose(g, capsule(.012, .22), casque, [0, .205, -.01], [1, 1, .6], [Math.PI / 2, 0, 0]);
  const o = new THREE.Group(); g.scale.setScalar(1.35); o.add(g); return o;
}
// bombe courte et ventrue, bande de danger, quatre ailettes et voyant
export function bombe(amb) {
  const g = new THREE.Group(), vert = mat(amb, 0x4d5a3a, .5, .35), jaune = mat(amb, 0xe2b21a, .5), noir = mat(amb, 0x15140f, .7), acier = mat(amb, 0x8d9296, .35, .8), feu = mat(amb, 0xff3a1e, .5, 0, 2.4);
  pose(g, new THREE.LatheGeometry([[0, -.20], [.05, -.195], [.10, -.165], [.135, -.10], [.142, -.02], [.130, .06], [.095, .13], [.062, .17], [.058, .20], [0, .20]].map(p => new THREE.Vector2(...p)), 40), vert); pose(g, new THREE.CylinderGeometry(.1435, .1435, .050, 40, 1, true), jaune, [0, -.045, 0]);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; pose(g, new THREE.BoxGeometry(.020, .058, .004), noir, [Math.sin(a) * .1445, -.045, Math.cos(a) * .1445], [1, 1, 1], [0, a, .5]); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; pose(g, new THREE.BoxGeometry(.105, .125, .007), acier, [Math.sin(a) * .088, .215, Math.cos(a) * .088], [1, 1, 1], [0, a + Math.PI / 2, 0]); } pose(g, new THREE.TorusGeometry(.138, .007, 10, 40), acier, [0, .262, 0], [1, 1, 1], [Math.PI / 2, 0, 0]); pose(g, boule(16, 12), feu, [0, -.205, 0], [.022, .018, .022]);
  g.rotation.z = .38; const o = new THREE.Group(); o.add(g); return o;
}
// colonne de lumière qui monte dans le ciel au-dessus de la caisse active
export function colonne(c = 0xffb347, h = 60) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n, v; void main() { u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); v = normalize(-p.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float k, t; varying vec2 u; varying vec3 n, v; void main() { float b = pow(abs(dot(normalize(n), normalize(v))), 2.2), f = .82 + .18 * sin(u.y * 46. - t * 2.6); gl_FragColor = vec4(c * b * f * k * pow(1. - u.y, .8) * mix(.07, .62, smoothstep(.035, .14, u.y)) * smoothstep(0., .012, u.y), 1.); }' }), g = new THREE.Group();
  for (const [r, k] of [[.62, .30], [.22, .70]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r, h, 36, 1, true).translate(0, h / 2, 0), k > .5 ? m : m.clone()); o.userData.k = k; o.frustumCulled = false; g.add(o); } return g;
}
// rideau métallique d'un accès fermé : lames ondulées, barre basse, plaque peinte. Il s'enroule vers le haut (g.userData.lame)
export function rideau(amb, w, h, nom, prix) {
  const g = new THREE.Group(), n = Math.round(h * 40), geo = new THREE.PlaneGeometry(w, h, 1, n).translate(0, -h / 2, 0), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getY(i) * 52) * .016); geo.computeVertexNormals();
  const tole = mat(amb, 0x6a7076, .55, .45), noir = mat(amb, 0x1b1c1d, .6, .4); tole.side = THREE.DoubleSide; const l = new THREE.Group(); pose(l, geo, tole); pose(l, new THREE.BoxGeometry(w, .10, .07), noir, [0, -h + .05, 0]); l.position.y = h; g.add(l); g.userData.lame = l;
  pose(g, new THREE.CylinderGeometry(.13, .13, w + .1, 20), noir, [0, h - .04, 0], [1, 1, 1], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) pose(g, new THREE.BoxGeometry(.07, h, .11), noir, [s * w / 2, h / 2, 0]);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d9a520'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#17150f'; for (let i = -1; i < 14; i++) for (const y of [0, 226]) { x.beginPath(); x.moveTo(i * 44, y); x.lineTo(i * 44 + 22, y); x.lineTo(i * 44 + 44, y + 30); x.lineTo(i * 44 + 22, y + 30); x.fill(); } x.textAlign = 'center'; x.font = '700 58px sans-serif'; x.fillText(nom.toUpperCase(), 256, 112, 470); x.font = '700 76px sans-serif'; x.fillText(prix + ' $', 256, 194);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = mat(amb, 0xffffff, .6); m.map = t; const a = Math.min(1.5, w * .5); for (const s of [1, -1]) pose(l, new THREE.PlaneGeometry(a, a / 2), m, [0, -h + Math.min(1.45, h * .62), s * .024], [1, 1, 1], [0, s > 0 ? 0 : Math.PI, 0]); return g;
}
