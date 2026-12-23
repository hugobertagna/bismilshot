// Mallette piégée de R&D : coque, clavier, écran et charge. Dessin original, matières éclairées comme le reste de la map.
import * as THREE from 'three';
import { eclairer } from './lumiere.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TOUCHES_M = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'V'];
// repère : x vers la gauche du porteur, y vers le haut, z devant lui. Charnière au fond.
export const lieuTouche = d => { const i = Math.max(0, TOUCHES_M.indexOf(d)); return V(.020 - (i % 3) * .034, .0565, .034 - Math.floor(i / 3) * .030); };
export function mallette(amb) {
  const g = new THREE.Group(), m = (c, r, k = 0) => eclairer(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k }), 'D', amb), coque = m(0x2b2f2c, .58, .1), alu = m(0x9a9c98, .34, .85), noir = m(0x101211, .7), mousse = m(0x191b1a, .95), pate = m(0xb9a06a, .8), fils = [m(0x9c2217, .5), m(0xc79a1c, .5), m(0x2b5490, .5)], lum = c => new THREE.MeshBasicMaterial({ color: c });
  const met = (geo, mat, p, par = g, r) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; par.add(o); return o; }, B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const pave = (x, y, z, r) => { const s = new THREE.Shape(), a = x / 2, b = z / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new THREE.ExtrudeGeometry(s, { depth: y, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelOffset: -.004, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2); };
  met(pave(.42, .046, .29, .022), coque, [0, .004, 0]); met(pave(.426, .004, .296, .024), alu, [0, .046, 0]); met(B(.385, .003, .255), mousse, [0, .0535, 0]); for (const x of [-.12, .12]) met(B(.034, .052, .010), alu, [x, .030, -.147]); // fermoirs
  met(new THREE.TorusGeometry(.044, .0075, 10, 24, Math.PI), noir, [0, .026, -.146], g, [Math.PI / 2, 0, 0]).rotation.set(-Math.PI / 2, 0, Math.PI); // poignée
  // clavier
  met(B(.116, .006, .136), alu, [-.014, .0535, -.011]); const touches = {}; TOUCHES_M.forEach(d => { const p = lieuTouche(d), c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.fillStyle = d === 'V' ? '#2f6b3b' : d === 'C' ? '#7a2a20' : '#d8d5ca'; x.fillRect(0, 0, 48, 48); x.fillStyle = d === 'V' || d === 'C' ? '#fff' : '#161616'; x.font = '700 32px Bahnschrift, "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(24, 26); x.fillText(d === 'V' ? '✓' : d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = eclairer(new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 'D', amb), o = met(B(.028, .008, .024), noir, [p.x, .0575, p.z]), f = new THREE.Mesh(new THREE.PlaneGeometry(.026, .022).rotateX(-Math.PI / 2).rotateY(Math.PI), mt); f.position.y = .0043; o.add(f); touches[d] = o; });
  // charge : quatre pains sanglés, détonateur et fils
  for (let i = 0; i < 4; i++) met(pave(.034, .020, .150, .006), pate, [.082 + i * .031, .052, .010]); for (const z of [-.040, .058]) met(B(.134, .026, .012), noir, [.128, .065, z]); met(new THREE.CylinderGeometry(.007, .007, .10, 14).rotateX(Math.PI / 2), alu, [.128, .083, .010]);
  fils.forEach((f, i) => { const a = V(.128 - i * .012, .084, .055), b = V(-.030 + i * .020, .058, .070); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, V(.075 - i * .01, .092 - i * .008, .088), V(.03, .070, .092 - i * .008), b]), 18, .0024, 6), f)); });
  met(new THREE.CylinderGeometry(.018, .018, .10, 20).rotateX(Math.PI / 2), alu, [-.140, .066, -.010]); met(new THREE.CylinderGeometry(.0186, .0186, .020, 20).rotateX(Math.PI / 2), noir, [-.140, .066, -.010]);
  // couvercle et écran
  const cv = new THREE.Group(); cv.position.set(0, .052, .145); g.add(cv); met(pave(.42, .034, .29, .022), coque, [0, .002, -.145], cv); met(B(.38, .003, .25), mousse, [0, .0005, -.145], cv); for (const x of [-.13, 0, .13]) met(B(.016, .004, .26), noir, [x, .040, -.145], cv); met(B(.196, .012, .088), noir, [-.012, -.004, -.150], cv);
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const e = new THREE.Mesh(new THREE.PlaneGeometry(.176, .077).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); e.position.set(-.012, -.0106, -.150); e.rotation.y = Math.PI; cv.add(e);
  const voyant = met(new THREE.SphereGeometry(.0065, 12, 8), lum(0xff2a10), [.108, -.004, -.150], cv);
  let vu = null; g.userData = { touches, voyant: voyant.material,
    ecran(t, petit = '', vert = false) { const k = t + petit + vert; if (k === vu) return; vu = k; const x = c.getContext('2d'); x.fillStyle = vert ? '#031007' : '#120502'; x.fillRect(0, 0, 256, 112); x.fillStyle = vert ? '#5dff8a' : '#ff5a2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 66px Consolas, monospace'; x.fillText(t, 128, petit ? 46 : 58); if (petit) { x.font = '600 21px Consolas, monospace'; x.fillText(petit, 128, 93); } tx.needsUpdate = true; },
    ouvrir(k) { cv.rotation.x = k * 1.82; }, enfoncer(d, k) { for (const n in touches) touches[n].position.y = .0575 - (n === d ? .0042 * k : 0); } };
  g.userData.ouvrir(0); g.userData.ecran('----'); return g;
}
// déroulé : k = avancement de 0 à 1. Renvoie ce que montrent la mallette et les mains.
const pal = (k, a, b) => { const x = Math.max(0, Math.min(1, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
export function deroule(mode, k, code) {
  const pose = mode === 'poser', T = pose ? [.30, .41, .52, .63] : [.26, .40, .54, .68], fin = pose ? .72 : .82, L = [...code, 'V'], M = [...T, fin], n = T.filter(t => k >= t).length; let i = M.findIndex(t => k < t + .035); if (i < 0) i = 4; const appui = Math.max(0, 1 - Math.abs(k - M[i]) / .03), va = i ? pal(k, M[i - 1] + .035, M[i] - .025) : pal(k, .16, M[0] - .025);
  return { monte: pal(k, 0, .13), ouvert: pal(k, .08, .22) * (pose ? 1 - pal(k, .79, .88) : 1), descend: pose ? pal(k, .87, 1) : 0, touche: L[i], avant: i ? L[i - 1] : null, va, appui, main: pal(k, .15, .26) * (1 - pal(k, fin + .03, fin + .10)), n, valide: k >= fin, texte: k >= fin ? (pose ? 'ARMÉ' : 'STOP') : L.slice(0, n).join('').padEnd(4, '_').split('').join(' '), petit: k >= fin ? '' : pose ? 'CODE D’ARMEMENT' : 'CODE D’ARRÊT', vert: k >= fin && !pose };
}
