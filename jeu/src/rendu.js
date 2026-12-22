// Rendu : lumière cuite, reflets, néons animés, effets de tir.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Contact, Camera, Silhouettes } from './realisme.js';

export const commun = { uT: { value: 0 }, uBoule: { value: new THREE.Vector3(0, 4.22, 0) }, uLM: { value: null }, uFete: { value: 1 } };
const PORTEE = 8;

// genre : 'L' (texture de lumière), 'V' (lumière par sommet), 'D' (objet mobile)
export function eclairer(m, genre, amb) {
  const mat = !m.transparent && /moquette|tapis|tissu|velours|cuir|papier|rideau|carton|feutre|mousse|terre|caoutchouc|platre/i.test(m.name) ? 1 : 0;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, commun, amb || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPm;${genre === 'L' ? '\nattribute vec2 uv1; varying vec2 vLm;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvPm = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;${genre === 'L' ? '\nvLm = uv1;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPm; uniform float uT, uFete; uniform vec3 uBoule;
${genre === 'L' ? 'uniform sampler2D uLM; varying vec2 vLm;' : ''}
${genre === 'D' ? 'uniform vec3 uAmb, uBord, uLd[ 3 ], uLc[ 3 ]; uniform float uCoup;' : 'uniform sampler2D uOmb; uniform mat4 uOmbM; uniform float uOmbF;'}
vec3 eclats( vec3 p, vec3 n ) {
  vec3 d = p - uBoule; float r = length( d ); d /= r;
  if ( abs( p.x ) > 11.0 || p.z > 12.0 || p.z < -12.0 || p.y > 6.6 ) return vec3( 0.0 );
  float a = atan( d.z, d.x ) * 3.8197 + uT * 0.55, b = asin( clamp( d.y, -1.0, 1.0 ) ) * 7.0; float l = floor( b );
  a = a * max( cos( ( l + 0.5 ) / 7.0 ), 0.15 ) + l * 0.37; vec2 q = fract( vec2( a, b ) ) - 0.5; float k = fract( sin( floor( a ) * 12.9898 + l * 78.233 ) * 43758.5453 );
  float g = smoothstep( 0.17, 0.10, length( q ) ) * step( 0.35, k ) * max( dot( n, -d ), 0.0 );
  return mix( vec3( 0.25, 0.95, 0.9 ), vec3( 1.0, 0.75, 0.55 ), step( 0.7, k ) ) * g * uFete * 1.3 / ( 1.0 + r * r * 0.03 );
}`).replace('#include <lights_fragment_maps>', `
vec3 Nm = inverseTransformDirection( normal, viewMatrix );
${genre === 'L' ? `vec3 cuit = texture2D( uLM, vLm ).rgb; cuit *= cuit * ${PORTEE.toFixed(1)};` : genre === 'V' ? `vec3 cuit = vColor.rgb * vColor.rgb * ${PORTEE.toFixed(1)};` : `vec3 cuit = uAmb * ( 0.62 + 0.38 * Nm.y );
for ( int i = 0; i < 3; i ++ ) { directLight.direction = normalize( ( viewMatrix * vec4( uLd[ i ], 0.0 ) ).xyz ); directLight.color = uLc[ i ] * PI; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`}
${genre === 'D' ? '' : `if ( uOmbF > 0.0 ) { vec4 qo = uOmbM * vec4( vPm, 1.0 ); vec2 uo = qo.xy * 0.5 + 0.5; float so = 0.0, ho = fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) ) * 6.2832; for ( int i = 0; i < 10; i ++ ) { float wo = float( i ) * 2.4 + ho, ro = sqrt( ( float( i ) + 0.5 ) / 10.0 ) * 0.0040; float yo = texture2D( uOmb, uo + vec2( cos( wo ), sin( wo ) ) * ro ).r - 10.0 - vPm.y; so += step( 0.04, yo ) * smoothstep( 2.5, 0.5, yo ); } cuit *= 1.0 - 0.72 * so / 10.0 * smoothstep( 0.1, 0.8, Nm.y ) * uOmbF; }`}
cuit += eclats( vPm, Nm );
irradiance += cuit * PI;
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( dot( cuit${genre === 'D' ? ' + ( uLc[ 0 ] + uLc[ 1 ] ) * 0.35' : ''}, vec3( 0.4 ) ) * 2.2 + 0.12, 0.0, 1.3 );
#endif`);
    if (genre === 'V') f = f.replace('#include <color_fragment>', '');
    if (genre === 'D') f = f.replace('#include <opaque_fragment>', `outgoingLight += uBord * ( pow( 1.0 - saturate( dot( nonPerturbedNormal, normalize( vViewPosition ) ) ), 3.4 ) + 0.012 ) + vec3( 0.9, 0.25, 0.12 ) * uCoup;\n#include <opaque_fragment>`);
    // alpha des surfaces pleines : 1 = sol qui peut refléter, 0 = moquette, tissu, papier
    if (mat) f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 0.0;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'on-' + genre + mat; m.needsUpdate = true; return m;
}
export const ambiance = () => ({ uAmb: { value: new THREE.Color(.1, .1, .1) }, uLd: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 1, 0)) }, uLc: { value: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)) }, uBord: { value: new THREE.Color(0, 0, 0) }, uCoup: { value: 0 } });

// éclaire un objet mobile à partir de la liste des lampes de la map
const centre = o => { o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.center.x + o.matrixWorld.elements[12]; };
export class Sondes {
  constructor(monde) {
    this.m = monde; this.l = monde.carte.lumieres.map(l => ({ ...l, cos: Math.cos((l.angle || 0) * Math.PI / 360) })); this.a = new THREE.Color(); this.c = new THREE.Color(); this.v = new THREE.Vector3();
  }
  // part : lumière gardée dehors (l'arme en main est en partie dans l'ombre du joueur)
  maj(p, amb, force = 1, part = 1) {
    const X = this.m.carte.exterieur; let ar = .070, ag = .074, ab = .082, dr = 0, dg = 0, db = 0; const T = this.t ??= [0, 1, 2].map(() => ({ k: 0, r: 0, g: 0, b: 0, x: 0, y: 1, z: 0 })); for (const t of T) { t.k = t.r = t.g = t.b = 0; t.x = t.z = 0; t.y = 1; }
    for (const l of this.l) {
      const x = l.position[0] - p.x, y = l.position[1] - p.y, z = l.position[2] - p.z, d2 = x * x + y * y + z * z; if (d2 > 150) continue; const d = Math.sqrt(d2) || .01; let e = l.watts / (39.5 * Math.max(d2, .5)); if (e < .006) continue;
      if (l.direction) { const c = -(x * l.direction[0] + y * l.direction[1] + z * l.direction[2]) / d; if (c < l.cos) continue; }
      if (this.m.rayon(p.x, p.y, p.z, x / d, y / d, z / d, d - .1)) continue; const [r, g, b] = l.couleur, k = e * (r + g + b);
      dr += r * e; dg += g * e; db += b * e; const i = k > T[0].k ? 0 : k > T[1].k ? 1 : k > T[2].k ? 2 : 3; if (i < 3) { const t = T.pop(); T.splice(i, 0, t); t.k = k; t.r = r * e; t.g = g * e; t.b = b * e; t.x = x / d; t.y = y / d; t.z = z / d; }
    }
    // dehors : part de ciel visible et soleil direct
    if (X) { let vu = 0; for (const [a, b, c] of Sondes.CIEL) if (!this.m.rayon(p.x, p.y, p.z, a, b, c, 60)) vu++; vu /= Sondes.CIEL.length; const k = .12 + .88 * vu; ar = X.ciel[0] * k; ag = X.ciel[1] * k; ab = X.ciel[2] * k; const [sx, sy, sz] = X.soleil; if (!this.m.rayon(p.x, p.y, p.z, sx, sy, sz, 90)) { const [r, g, b] = X.lumiere; T.pop(); T.unshift({ k: 99, r, g, b, x: sx, y: sy, z: sz }); dr += r; dg += g; db += b; } }
    const pt = X ? part : 1; ar *= pt; ag *= pt; ab *= pt; const s = Math.max(1, (dr + dg + db) / (X ? 5.2 : 2.6)) / pt; dr /= s; dg /= s; db /= s;
    const gm = (dr * .3 + dg * .5 + db * .2) * .5; amb.uAmb.value.lerp(this.a.setRGB(ar + (dr * .5 + gm) * .34, ag + (dg * .5 + gm) * .34, ab + (db * .5 + gm) * .34), force);
    for (let i = 0; i < 3; i++) { const t = T[i], q = 1.55 / s; const m = (t.r * .3 + t.g * .5 + t.b * .2) * .42; amb.uLc.value[i].lerp(this.c.setRGB((t.r * .58 + m) * q, (t.g * .58 + m) * q, (t.b * .58 + m) * q), force); amb.uLd.value[i].lerp(this.v.set(t.x, t.y, t.z), force).normalize(); }
  }
}

Sondes.CIEL = [[0, 1, 0], [.8, .6, 0], [-.8, .6, 0], [0, .6, .8], [0, .6, -.8]];
export class Rendu {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.7; this.sil = new Silhouettes(commun); r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020304); this.scene.fog = new THREE.FogExp2(0x070e12, .008);
    this.cam = new THREE.PerspectiveCamera(78, 1, .05, 170); this.cam.rotation.order = 'YXZ';
    this.vue = new THREE.Scene(); this.camVue = new THREE.PerspectiveCamera(56, 1, .008, 6);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }); this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(this.scene, this.cam));
    this.comp.addPass(this.contact = new Contact(this.cam)); const b = this.passeVue = new RenderPass(this.vue, this.camVue); b.clear = false; b.clearDepth = true; this.comp.addPass(b);
    this.halo = new UnrealBloomPass(new THREE.Vector2(256, 256), .26, .5, 1.1); this.comp.addPass(this.halo); this.comp.addPass(new OutputPass()); this.comp.addPass(this.fini = new Camera());
    this.eclair = new THREE.PointLight(0xffc070, 0, 11, 1.6); this.scene.add(this.eclair); this.eclairVue = new THREE.PointLight(0xffb060, 0, 2, 1.5); this.vue.add(this.eclairVue);
    this.echelle = 1; this.anim = {}; this.effets(); addEventListener('resize', () => this.taille()); this.taille();
  }
  taille() {
    const w = innerWidth || 1280, h = innerHeight || 720, k = Math.min(devicePixelRatio || 1, 1.5) * this.echelle; this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.comp.setPixelRatio(k); this.comp.setSize(w, h);
    this.cam.aspect = this.camVue.aspect = w / h; this.cam.updateProjectionMatrix(); this.camVue.updateProjectionMatrix();
  }
  // retire la map en place avant d'en charger une autre
  oterCarte() { if (!this.map) return; this.scene.remove(this.map); const vu = new Set(); this.map.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (vu.has(o.material)) return; vu.add(o.material); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) o.material[k]?.dispose(); o.material.dispose(); }); commun.uLM.value?.dispose(); this.env?.dispose(); for (const l of this.lasers || []) this.scene.remove(l.g, l.s); for (const s of this.fumee || []) this.scene.remove(s); this.lasers = this.fumee = null; if (this.voute) { this.scene.remove(this.voute); this.voute.geometry.dispose(); this.voute.material.dispose(); this.voute = null; } this.taches.count = this.nTache = 0; this.anim = {}; this.boule = this.map = null; this.trous.count = this.nTrou = 0; }
  // fond neutre du menu : un sol sombre, rien d'autre
  studio(oui) {
    if (!this.st) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createRadialGradient(256, 256, 8, 256, 256, 250); d.addColorStop(0, '#333a40'); d.addColorStop(.35, '#22282d'); d.addColorStop(1, '#12161a'); g.fillStyle = d; g.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = this.st = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); this.scene.add(s); this.nuit = this.scene.background; this.gris = new THREE.Color(0x12161a); }
    this.enStudio = oui; this.st.visible = oui; if (this.map) this.map.visible = !oui; for (const l of this.lasers || []) l.g.visible = l.s.visible = false; for (const s of this.fumee || []) s.visible = !oui; commun.uFete.value = oui || this.dehors ? 0 : 1; if (this.voute) this.voute.visible = !oui; this.scene.background = oui ? this.decor || this.gris : this.nuit; this.st.visible = oui && !this.decor; this.scene.fog.color.setHex(this.dehors ? this.dehors.brume : 0x070e12); this.scene.fog.density = oui ? 0 : this.dehors ? .0042 : .008; this.trous.visible = !oui;
  }
  carte(gltf, lm, hdr) {
    lm.flipY = false; lm.colorSpace = THREE.NoColorSpace; lm.generateMipmaps = true; lm.minFilter = THREE.LinearMipmapLinearFilter; lm.anisotropy = 4; commun.uLM.value = lm;
    hdr.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(this.r), env = pm.fromEquirectangular(hdr).texture; this.scene.environment = this.vue.environment = this.env = env; hdr.dispose(); pm.dispose();
    const deja = new Map(), A = this.anim, an = this.r.capabilities.getMaxAnisotropy();
    gltf.scene.traverse(o => {
      if (!o.isMesh) return; const pn = (o.parent?.name || '') + '|' + o.name, m = o.material, base = m.name.split('.')[0]; o.matrixAutoUpdate = false; o.updateMatrix();
      const genre = /faisceaux/.test(pn) ? 'F' : /boule/.test(pn) ? 'B' : o.geometry.attributes.color ? 'V' : o.geometry.attributes.uv1 ? 'L' : 'B';
      if (genre === 'F') { o.material = new THREE.MeshBasicMaterial({ color: m.emissive, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); (A[base] ??= []).push(o.material); o.renderOrder = 5; o.name = 'faisceau'; return; }
      if (genre === 'B') { this.boule = o; o.matrixAutoUpdate = true; const a = ambiance(); a.uAmb.value.setRGB(.9, .9, .9); eclairer(m, 'D', a); m.envMapIntensity = 2.5; return; }
      const cle = m.uuid + genre; if (!deja.has(cle)) {
        const n = m.clone(); n.name = base; n.vertexColors = genre === 'V'; eclairer(n, genre); deja.set(cle, n); for (const t of [n.map, n.normalMap, n.roughnessMap]) if (t) t.anisotropy = an;
        if (/^(dalle|neon|ecran_led)/.test(base)) { n.userData.e = n.emissiveIntensity; (A[base] ??= []).push(n); } if (n.emissiveIntensity > 3) { n.emissiveIntensity = 3; if (n.userData.e) n.userData.e = 3; } if (n.transparent) n.depthWrite = false;
      }
      o.material = deja.get(cle);
    });
    this.regrouper(gltf.scene); this.scene.add(gltf.scene); this.map = gltf.scene;
  }
  // grandes maps : fusionne les petits objets de même matière, pour moins d'appels de dessin
  regrouper(sc) {
    const G = new Map(); sc.updateMatrixWorld(true); sc.traverse(o => { if (!o.isMesh || o.name === 'faisceau' || o === this.boule) return; const a = o.geometry.attributes, k = o.material.uuid + Object.keys(a).sort().map(n => n + a[n].itemSize + a[n].array.constructor.name + a[n].normalized).join(); (G.get(k) || G.set(k, []).get(k)).push(o); }); if ([...G.values()].reduce((s, L) => s + L.length, 0) < 300) return;
    for (const L of G.values()) { const n = L.reduce((s, o) => s + (o.geometry.index?.count || 0), 0) / 3; if (L.length < 2 || L.some(o => !o.geometry.index)) continue; const lots = n < 14000 ? [L] : [L.filter(o => centre(o) < 0), L.filter(o => centre(o) >= 0)]; for (const l of lots) { if (l.length < 2) continue; const g = mergeGeometries(l.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)), false); if (!g) continue; const m = new THREE.Mesh(g, l[0].material); m.name = 'lot'; m.layers.mask = l[0].layers.mask; m.renderOrder = l[0].renderOrder; m.matrixAutoUpdate = false; g.computeBoundingSphere(); for (const o of l) { o.removeFromParent(); o.geometry.dispose(); } sc.add(m); } }
  }
  animer(t, pulse, temps) {
    commun.uT.value = t; if (this.boule) this.boule.rotation.y = t * .5; const A = this.anim, on = (n, v) => A[n]?.forEach(m => { m.emissiveIntensity = m.userData.e * v; });
    ['dalle_1', 'dalle_2', 'dalle_3', 'dalle_4', 'dalle_5'].forEach((n, i) => on(n, (i > 2 ? .34 : .16) + ((temps + i) % 4 === 0 ? .75 : .2) * pulse)); on('ecran_led', .65 + .5 * pulse); on('neon_v', .7 + .5 * pulse);
    ['faisceau_t', 'faisceau_c', 'faisceau_v'].forEach((n, i) => A[n]?.forEach(m => { m.opacity = .018 + ((temps >> 1) % 3 === i ? .060 : .022) * (.45 + .55 * pulse); }));
  }
  effets() {
    // impacts
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 1, 32, 32, 30); d.addColorStop(0, 'rgba(4,4,5,1)'); d.addColorStop(.25, 'rgba(12,12,12,.95)'); d.addColorStop(.4, 'rgba(120,115,105,.5)'); d.addColorStop(1, 'rgba(90,85,80,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    this.trous = new THREE.InstancedMesh(new THREE.PlaneGeometry(.085, .085), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 160); this.trous.count = 0; this.trous.frustumCulled = false; this.nTrou = 0; this.scene.add(this.trous);
    // étincelles, traçantes
    const N = this.nE = 260, pg = new THREE.BufferGeometry(); this.eP = new Float32Array(N * 3).fill(-99); this.eC = new Float32Array(N * 3); this.eV = Array.from({ length: N }, () => ({ v: new THREE.Vector3(), t: 0, d: 1, c: new THREE.Color() })); this.iE = 0; pg.setAttribute('position', new THREE.BufferAttribute(this.eP, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.eC, 3));
    this.et = new THREE.Points(pg, new THREE.PointsMaterial({ size: .035, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.et.frustumCulled = false; this.scene.add(this.et);
    this.tr = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 5, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, .9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData = { t: 0 }; this.scene.add(m); return m; }); this.iT = 0;
    const f = document.createElement('canvas'); f.width = f.height = 128; const h = f.getContext('2d'); h.translate(64, 64); for (let i = 0; i < 9; i++) { h.rotate(.698); const q = h.createLinearGradient(0, 0, 0, i % 2 ? 58 : 40); q.addColorStop(0, 'rgba(255,240,200,1)'); q.addColorStop(1, 'rgba(255,120,20,0)'); h.fillStyle = q; h.beginPath(); h.moveTo(-9, 0); h.lineTo(0, i % 2 ? 60 : 42); h.lineTo(9, 0); h.fill(); }
    // sang : gouttes et taches sur le décor
    const NS = this.nS = 220, sg = new THREE.BufferGeometry(); this.sP = new Float32Array(NS * 3).fill(-99); this.sV = Array.from({ length: NS }, () => ({ v: new THREE.Vector3(), t: 0 })); this.iS = 0; sg.setAttribute('position', new THREE.BufferAttribute(this.sP, 3));
    this.gouttes = new THREE.Points(sg, new THREE.PointsMaterial({ size: .042, color: 0x6e0906, map: Rendu.rond(), alphaTest: .4, transparent: true })); this.gouttes.frustumCulled = false; this.scene.add(this.gouttes);
    this.taches = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: Rendu.tache(), color: 0x4a0604, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 70); this.taches.count = this.nTache = 0; this.taches.frustumCulled = false; this.scene.add(this.taches); this.saigne = true;
    this.texFlamme = new THREE.CanvasTexture(f); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._z = new THREE.Vector3(0, 0, 1); this._v = new THREE.Vector3();
  }
  // Lasers de scene : balayent la salle en rythme et s'arretent sur les murs. Fumee basse devant la scene.
  spectacle(monde) {
    this.monde = monde; const X = this.dehors = monde.carte.exterieur || null; if (X) return this.ciel(X); const L = [[-8.5, -7, 0x24ff5a], [8.5, -7, 0xb455ff], [-4.2, -9, 0xff5a1e], [4.2, -9, 0x24ff5a], [-9.5, 2, 0x2a7dff], [9.5, 2, 0xff3a1e], [-1.5, -9.6, 0x19e0d2], [1.5, -9.6, 0x19e0d2]], tige = r => new THREE.CylinderGeometry(r, r, 1, 7, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), geo = tige(.009), hal = tige(.045), pt = Rendu.point();
    const mt = (c, k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.lasers = L.map(([x, z, c], i) => { const g = new THREE.Group(), a = new THREE.Mesh(geo, mt(c, 3.2, .85)), b = new THREE.Mesh(hal, mt(c, .8, .10)), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, color: new THREE.Color(c).multiplyScalar(2.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(.28); g.position.set(x, 5.15, z); g.add(a, b); a.frustumCulled = b.frustumCulled = false; this.scene.add(g, s); return { g, a, b, s, i, x, z }; });
    this.fumee = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Rendu.nuage(), color: [0x4fa9a4, 0x8a5a4a, 0x6b5a8c][i % 3], transparent: true, opacity: .07, depthWrite: false })); s.userData = { x: -8 + (i * 5.3) % 16, z: -7.6 + (i % 4) * .9, p: i * 1.7 }; s.scale.setScalar(3 + i % 3); this.scene.add(s); return s; });
  }
  // voûte du ciel : dégradé de fin de journée, halo du soleil, nuages calculés
  ciel(X) {
    const c = a => ({ value: new THREE.Color(...a) }), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uZ: c(X.zenith), uH: c(X.horizon), uS: c(X.lumiere), uD: { value: new THREE.Vector3(...X.soleil).normalize() } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uZ, uH, uS, uD;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float br( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + 1.0 ), f.x ), f.y ); }
void main() { vec3 d = normalize( vD ); float y = max( d.y, 0.0 ), s = max( dot( d, uD ), 0.0 ); vec3 c = mix( uH, uZ, pow( y, 0.5 ) ); c += uS * ( pow( s, 700.0 ) * 6.0 + pow( s, 14.0 ) * 0.14 );
  vec2 p = d.xz / ( y + 0.16 ) * 1.3; float n = br( p ) * 0.5 + br( p * 2.1 + 3.0 ) * 0.27 + br( p * 4.3 + 7.0 ) * 0.15 + br( p * 9.0 ) * 0.08; n = smoothstep( 0.50, 0.80, n ) * smoothstep( 0.02, 0.22, y ); c = mix( c, uH * 1.15 + uS * ( 0.05 + 0.16 * pow( s, 3.0 ) ), n * 0.72 ); gl_FragColor = vec4( c, 0.0 ); }` });
    this.voute = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.voute.frustumCulled = false; this.voute.renderOrder = -10; this.scene.add(this.voute);
  }
  static point() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.2, 'rgba(255,255,255,.5)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  static nuage() { if (Rendu.nu) return Rendu.nu; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, q = Math.random() * 34, x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, r = 12 + Math.random() * 18, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(255,255,255,.12)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); } return Rendu.nu = new THREE.CanvasTexture(c); }
  animerSpectacle(t, pulse, temps, force = 1) {
    if (!this.lasers || this.enStudio) return; const phase = temps >> 3;
    for (const l of this.lasers) { const on = force > 0 && (l.i + phase) % 4 !== 0, a = t * (.35 + (l.i % 3) * .12) + l.i * 1.9, v = this._v.set(Math.sin(a) * .95 - l.x * .05, -.62 - .3 * Math.sin(a * 1.31 + l.i), Math.cos(a * .8) * .8 + (l.z < 0 ? .45 : -.3)).normalize(), p = l.g.position, h = this.monde.rayon(p.x, p.y, p.z, v.x, v.y, v.z, 26), d = h ? h.t : 26; l.g.visible = l.s.visible = on; if (!on) continue; l.g.scale.set(1, 1, d); l.s.position.copy(p).addScaledVector(v, d - .03); l.g.lookAt(l.s.position); l.a.material.opacity = (.5 + .5 * pulse) * (.35 + .65 * force); l.b.material.opacity = (.05 + .09 * pulse) * force; }
    for (const s of this.fumee) { const u = s.userData; s.position.set(u.x + Math.sin(t * .11 + u.p) * 1.4, .75 + Math.sin(t * .17 + u.p * 2) * .3, u.z + Math.cos(t * .13 + u.p) * .6); s.material.rotation = u.p + t * .03; s.material.opacity = .05 + .03 * pulse; }
  }
  // point du laser du joueur sur le décor
  viser(p) { const s = this.pl ??= (() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: Rendu.point(), color: new THREE.Color(.15, 3, 2.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.scene.add(o); return o; })(); s.visible = !!p; if (p) { s.position.copy(p); s.scale.setScalar(.035 + p.distanceTo(this.cam.position) * .0045); } }
  flamme(t = .3) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texFlamme, color: new THREE.Color(4, 3, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(t); s.visible = false; return s; }
  impact(p, n, metal) {
    if (this.bloque) return;
    this._q.setFromUnitVectors(this._z, this._v.set(n.x, n.y, n.z)); this._m.makeRotationFromQuaternion(this._q).setPosition(p.x + n.x * .004, p.y + n.y * .004, p.z + n.z * .004); this.trous.setMatrixAt(this.nTrou++ % 160, this._m); this.trous.count = Math.min(160, this.nTrou); this.trous.instanceMatrix.needsUpdate = true; this.gerbe(p, n, metal ? 9 : 5, 2.6, .9, .55, .2);
  }
  gerbe(p, n, k, v, r, g, b) { if (this.bloque) return; for (let i = 0; i < k; i++) { const j = this.iE++ % this.nE, e = this.eV[j]; this.eP.set([p.x, p.y, p.z], j * 3); e.v.set(n.x + (Math.random() - .5) * 1.5, n.y + Math.random() * .9, n.z + (Math.random() - .5) * 1.5).multiplyScalar(v * (.4 + Math.random())); e.t = e.d = .16 + Math.random() * .25; e.c.setRGB(r * 2, g * 2, b * 2); } }
  static rond() { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 7, 0, 7); g.fill(); return new THREE.CanvasTexture(c); }
  static tache() { const c = Rendu.dessinTache(256, 3), t = new THREE.CanvasTexture(c); return t; }
  // éclaboussure : une flaque irrégulière, des traînées et des gouttelettes
  static dessinTache(n, graine, coul = '#fff') { let s = graine * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); g.scale(n / 256, n / 256); g.fillStyle = coul; const rond = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }; for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * r() * 34; rond(Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 15); } const cap = r() * 6.283; for (let i = 0; i < 9; i++) { const a = cap + (r() - .5) * 2.2, L = 40 + r() * r() * 62, w = 2.2 + r() * 4; for (let k = 18; k < L; k += 2.5) rond(Math.cos(a) * k, Math.sin(a) * k, w * (1.25 - k / L)); if (r() < .6) rond(Math.cos(a) * (L + 7), Math.sin(a) * (L + 7), w * (.6 + r() * .5)); } for (let i = 0; i < 60; i++) { const a = r() < .7 ? cap + (r() - .5) * 2.6 : r() * 6.283, d = 40 + r() * 78; rond(Math.cos(a) * d, Math.sin(a) * d, .8 + r() * r() * 5); } return c; }
  sang(p, dir, fort = 1) {
    if (this.bloque || !this.saigne) return; const n = Math.round(9 * fort); for (let i = 0; i < n; i++) { const j = this.iS++ % this.nS, e = this.sV[j]; this.sP.set([p.x, p.y, p.z], j * 3); const k = 1.2 + Math.random() * 3.2; e.v.set(dir.x * k + (Math.random() - .5) * 2, dir.y * k + Math.random() * 1.7, dir.z * k + (Math.random() - .5) * 2); e.t = .3 + Math.random() * .4; }
    const poser = (x, y, z, m, t) => { const h = this.monde?.rayon(p.x, p.y, p.z, x, y, z, m); if (!h) return; const c = this._v.set(h.n.x, h.n.y, h.n.z); this._q.setFromUnitVectors(this._z, c); const q = new THREE.Quaternion().setFromAxisAngle(this._z, Math.random() * 6.3), o = new THREE.Vector3(p.x + x * h.t, p.y + y * h.t, p.z + z * h.t).addScaledVector(c, .006); this._m.compose(o, this._q.multiply(q), new THREE.Vector3(t, t, t)); this.taches.setMatrixAt(this.nTache++ % 70, this._m); this.taches.count = Math.min(70, this.nTache); this.taches.instanceMatrix.needsUpdate = true; };
    if (Math.random() < .55 * fort) poser(dir.x, dir.y, dir.z, 2.6, .30 + Math.random() * .3); if (fort > 1) poser(0, -1, 0, 2.6, .8 + Math.random() * .4);
  }
  tracante(a, b) { if (this.bloque) return; const m = this.tr[this.iT++ % 24]; m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b)); m.userData.t = .06; m.visible = true; }
  maj(dt) {
    for (let i = 0; i < this.nE; i++) { const e = this.eV[i]; if (e.t <= 0) continue; e.t -= dt; if (e.t <= 0) { this.eP[i * 3 + 1] = -99; continue; } e.v.y -= 9 * dt; this.eP[i * 3] += e.v.x * dt; this.eP[i * 3 + 1] += e.v.y * dt; this.eP[i * 3 + 2] += e.v.z * dt; const k = e.t / e.d; this.eC[i * 3] = e.c.r * k; this.eC[i * 3 + 1] = e.c.g * k; this.eC[i * 3 + 2] = e.c.b * k; }
    for (let i = 0; i < this.nS; i++) { const e = this.sV[i]; if (e.t <= 0) continue; e.t -= dt; if (e.t <= 0) { this.sP[i * 3 + 1] = -99; continue; } e.v.y -= 11 * dt; this.sP[i * 3] += e.v.x * dt; this.sP[i * 3 + 1] += e.v.y * dt; this.sP[i * 3 + 2] += e.v.z * dt; } this.gouttes.geometry.attributes.position.needsUpdate = true;
    this.et.geometry.attributes.position.needsUpdate = this.et.geometry.attributes.color.needsUpdate = true; for (const m of this.tr) if (m.visible) { m.userData.t -= dt; m.material.opacity = m.userData.t * 9; if (m.userData.t <= 0) m.visible = false; }
    this.eclair.intensity *= Math.exp(-dt * 34); this.eclairVue.intensity *= Math.exp(-dt * 34);
  }
  // 'complet', 'leger' (sans reflets) ou 'aucun'
  effetsRealistes(n) { this.contact.enabled = n !== 'aucun'; this.contact.reflets(n === 'complet'); this.sil.f.value = n === 'aucun' ? 0 : 1; }
  dessiner() { this.r.info.reset(); if ((this.nImage = (this.nImage || 0) + 1) & 1) this.sil.rendre(this.r, this.scene, this.cam.position); this.comp.render(); }
}
