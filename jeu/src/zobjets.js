// Objets originaux de Quai 13 modelés ici : main moqueuse de la caisse, crâne de docker, bombe ventrue et colonne de lumière.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { eclairer } from './lumiere.js';
import { photo } from './matieres.js';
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
// ---------- accès fermés : vrais rideaux à lames et portes en acier. g.userData.ouvre(k) place le mouvement, k de 0 à 1
const photoP = (id, s) => photo(id, s, 8);
const acierP = (amb, id, c, r, m, n = 1) => { const k = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, map: photoP(id, '_c'), normalMap: photoP(id, '_n') }); k.normalScale.set(n, n); return eclairer(k, 'D', amb); };
// boîte dont les textures sont à l'échelle réelle (m : taille d'un carreau)
const bloc = (w, h, d, m = 2.5, u0 = 0) => { const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, U = g.attributes.uv, A = g.attributes.normal; for (let i = 0; i < P.count; i++) { const x = Math.abs(A.getX(i)) > .5, y = Math.abs(A.getY(i)) > .5; U.setXY(i, (x ? P.getZ(i) : P.getX(i)) / m + u0, (y ? P.getZ(i) : P.getY(i)) / m); } return g; };
const plaque = (nom, prix) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); let s = nom.length * 77 + prix; const h = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = '#c4921f'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#17150f'; for (let i = -1; i < 14; i++) for (const y of [0, 226]) { x.beginPath(); x.moveTo(i * 44, y); x.lineTo(i * 44 + 22, y); x.lineTo(i * 44 + 44, y + 30); x.lineTo(i * 44 + 22, y + 30); x.fill(); } x.textAlign = 'center'; x.font = '700 58px sans-serif'; x.fillText(nom.toUpperCase(), 256, 112, 470); x.font = '700 76px sans-serif'; x.fillText(prix + ' $', 256, 194);
  for (let i = 0; i < 190; i++) { const a = h() * 512, b = h() * 256, r = h() ** 3 * 13 + .6; x.fillStyle = h() < .6 ? `rgba(74,38,16,${.15 + h() * .5})` : `rgba(140,140,134,${h() * .5})`; x.beginPath(); x.ellipse(a, b, r, r * (.4 + h()), h() * 3, 0, 7); x.fill(); } for (const [a, b] of [[18, 48], [494, 48], [18, 208], [494, 208]]) { const d = x.createLinearGradient(0, b, 0, b + 48); d.addColorStop(0, 'rgba(82,38,14,.75)'); d.addColorStop(1, 'rgba(82,38,14,0)'); x.fillStyle = d; x.fillRect(a - 5, b, 10, 48); x.fillStyle = '#6d6a64'; x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const dx = t => t * t * (3 - 2 * t), pl = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
// soude les pièces fixes d'un même groupe par matière : une porte = quelques dessins au lieu de cent
function souder(g, garder = []) {
  const M = new Map(); for (const o of [...g.children]) if (o.isMesh && !garder.includes(o)) (M.get(o.material) || M.set(o.material, []).get(o.material)).push(o);
  for (const [m, L] of M) { if (L.length < 2) continue; const G = L.map(o => { o.updateMatrix(); const a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(a.attributes)) if (!['position', 'normal', 'uv'].includes(k)) a.deleteAttribute(k); a.applyMatrix4(o.matrix); return a; }), geo = mergeGeometries(G, false); if (!geo) continue; const n = new THREE.Mesh(geo, m), p = L[0]; n.castShadow = p.castShadow; n.receiveShadow = p.receiveShadow; n.layers.mask = p.layers.mask; for (const o of L) { g.remove(o); o.geometry.dispose(); } G.forEach(a => a.dispose()); g.add(n); }
}
export function porte(amb, w, h, nom, prix, sens, genre) {
  const g = new THREE.Group(), noir = acierP(amb, 'blue_metal_plate', 0xffffff, .6, .45), panneau = mat(amb, 0xffffff, .62); panneau.map = plaque(nom, prix); noir.color.setRGB(3.6, 1.6, 1.0);
  if (genre === 'rideau') {
    // lames bombées de 9 cm : chaque rangée au-dessus du tambour s'y enroule
    const L = .09, nl = Math.ceil(h / L), PR = [[0, 0], [.10, .010], [.32, .019], [.55, .020], [.80, .011], [.93, 0], [.97, -.006]], P = [], U = [], I = []; for (let i = 0; i < nl; i++) for (const [u, z] of PR) for (const s of [-1, 1]) { P.push(s * w / 2, (i + u) * L, z); U.push(s * w / 2 / 2.5, (i + u) * L / 2.5); } const nr = nl * PR.length; for (let i = 0; i < nr - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals(); const y0 = Float32Array.from({ length: nr }, (_, i) => P[i * 6 + 1]), z0 = Float32Array.from({ length: nr }, (_, i) => P[i * 6 + 2]), tole = acierP(amb, 'blue_metal_plate', 0xffffff, .48, .5, .7); tole.color.setRGB(10.5, 4.9, 2.9); tole.side = THREE.DoubleSide; const l = new THREE.Group(), T = pose(l, geo, tole); T.frustumCulled = false;
    pose(l, bloc(w - .02, .13, .055), noir, [0, .065, 0]); pose(l, new THREE.BoxGeometry(w - .04, .035, .05), mat(amb, 0x0c0c0c, .9), [0, -.004, 0]); for (const s of [-1, 1]) { pose(l, bloc(.16, .05, .07), noir, [s * w * .32, .19, sens * -.035]); pose(l, new THREE.TorusGeometry(.030, .006, 8, 20, Math.PI), noir, [s * w * .32, .19, sens * -.07]); } const a = Math.min(1.35, w * .5); for (const s of [1, -1]) pose(l, new THREE.PlaneGeometry(a, a / 2), panneau, [0, Math.min(1.5, h * .55), s * .026], [1, 1, 1], [0, s > 0 ? 0 : Math.PI, 0]); g.add(l);
    for (const s of [-1, 1]) { pose(g, bloc(.10, h, .02), noir, [s * (w / 2 - .02), h / 2, .045]); pose(g, bloc(.10, h, .02), noir, [s * (w / 2 - .02), h / 2, -.045]); pose(g, bloc(.03, h, .11), noir, [s * (w / 2 + .015), h / 2, 0]); } // glissières
    const zc = sens * .29; pose(g, bloc(w + .22, .36, .34), noir, [0, h + .16, zc]); for (const s of [-1, 1]) pose(g, bloc(.05, .42, .40), noir, [s * (w / 2 + .12), h + .15, zc]); pose(g, bloc(.26, .20, .22), mat(amb, 0x8a5a10, .5, .3), [w / 2 + .26, h + .14, zc]); pose(g, new THREE.CylinderGeometry(.012, .012, Math.max(.3, h - 1), 8), noir, [w / 2 + .26, h / 2 + .5, zc]); pose(g, bloc(.12, .20, .08), mat(amb, 0x9c1f14, .5), [w / 2 + .26, 1.15 < h ? 1.05 : .1, zc]); // coffre, moteur, boîtier
    g.userData.duree = 1.1 + h * .55; g.userData.ouvre = k => { const m = dx(pl(k, .10, 1)) * .55 + pl(k, .10, 1) * .45, sec = k < .10 ? Math.sin(k * 190) * .004 : Math.sin(k * 150) * .0022 * (1 - k), H = m * (h - .02); l.position.y = H + sec; const A = geo.attributes.position, lim = h - H + .02; for (let i = 0; i < nr; i++) { const d = y0[i] - lim, y = d > 0 ? lim : y0[i], z = d > 0 ? sens * Math.min(.05, d * .4) : z0[i]; A.setY(i * 2, y); A.setY(i * 2 + 1, y); A.setZ(i * 2, z); A.setZ(i * 2 + 1, z); } A.needsUpdate = true; for (const o of l.children) if (o.material === panneau) o.visible = o.position.y < lim - .25; return k < .12 ? 0 : H; }; souder(l, l.children.filter(o => o === T || o.material === panneau)); souder(g); return g;
  }
  // porte en acier, un ou deux vantaux : poignée, puis le vantail pivote vers l'intérieur jusqu'à toucher le mur
  const nv = w > 1.9 ? 2 : 1, lv = (w - .04) / nv, V = [], face = acierP(amb, 'blue_metal_plate', 0xffffff, .5, .35, .8), bord = acierP(amb, 'blue_metal_plate', 0xffffff, .55, .4, .8), chr = mat(amb, 0x9a9890, .32, .9); face.color.setRGB(4.4, 4.0, 2.1); bord.color.setRGB(3.3, 3.0, 1.6);
  for (const s of [-1, 1]) pose(g, bloc(.07, h, .30), noir, [s * (w / 2 + .01), h / 2, 0]); pose(g, bloc(w + .09, .07, .30), noir, [0, h + .01, 0]);
  for (let i = 0; i < nv; i++) {
    const s = i ? 1 : -1, p = new THREE.Group(), q = new THREE.Group(), cx = -s * lv / 2; p.position.set(s * (w / 2 - .02), 0, sens * .155); p.add(q); g.add(p); pose(q, bloc(lv - .008, h - .03, .046, 2.5, i * .37), face, [cx, h / 2, 0]);
    for (const d of [1, -1]) { const z = d * .027; for (const [x, y, a, b] of [[cx, .10, lv - .03, .17], [cx, h - .10, lv - .03, .12], [cx, h * .47, lv - .03, .10]]) pose(q, bloc(a, b, .012), bord, [x, y, z]); for (const e of [-1, 1]) pose(q, bloc(.085, h - .06, .012), bord, [cx + e * (lv / 2 - .05), h / 2, z]); for (let n = 0; n < 5; n++) pose(q, new THREE.BoxGeometry(lv * .42, .018, .020), bord, [cx, h * .74 + n * .045, z], [1, 1, 1], [d * .6, 0, 0]);
      for (const y of [.10, h * .47, h - .10]) for (let n = 0; n < 4; n++) pose(q, new THREE.SphereGeometry(.0095, 8, 6), noir, [cx + (n - 1.5) * (lv - .16) / 3, y, z + d * .007], [1, 1, .5]); }
    for (const y of [.28, h * .5, h - .28]) pose(q, new THREE.CylinderGeometry(.017, .017, .13, 12), noir, [0, y, sens * .030]);
    const poig = new THREE.Group(); poig.position.set(-s * (lv - .10), 1.03, 0); q.add(poig); for (const d of [1, -1]) { pose(poig, new THREE.CylinderGeometry(.027, .027, .016, 20), chr, [0, 0, d * .038], [1, 1, 1], [Math.PI / 2, 0, 0]); pose(poig, new THREE.CapsuleGeometry(.010, .12, 6, 12), chr, [s * .055, 0, d * .062], [1, 1, 1], [0, 0, Math.PI / 2]); } pose(q, bloc(.10, .26, .062), noir, [-s * (lv - .10), 1.0, 0]);
    if (!i) { const a = Math.min(.74, lv * .74); for (const d of [1, -1]) pose(q, new THREE.PlaneGeometry(a, a / 2), panneau, [cx, h * .61, d * .0345], [1, 1, 1], [0, d > 0 ? 0 : Math.PI, 0]); } V.push({ p, s, poig });
  }
  g.userData.duree = 2.3; g.userData.ouvre = k => { V.forEach(({ p, s, poig }, i) => { const r = i * .06, a = pl(k, .20 + r, .94 + r), e = 1 - (1 - a) ** 2.4, choc = a >= 1 ? Math.exp(-(k - .94 - r) * 60) * .03 : 0; p.rotation.y = s * sens * (e * 2.92 - choc); poig.rotation.z = s * -.75 * Math.sin(Math.PI * pl(k, 0, .30)); }); return k > .55 ? h : 0; }; for (const { p, poig } of V) { souder(p.children[0]); souder(poig); } souder(g); return g;
}
