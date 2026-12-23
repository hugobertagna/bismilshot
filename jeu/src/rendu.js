// Rendu : lumière cuite, reflets, néons animés, effets de tir.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Contact, Camera, Silhouettes } from './realisme.js';
import { commun, eclairer, ambiance, Soleil } from './lumiere.js';
import { trier } from './matieres.js';
import { Particules } from './particules.js';
import { Surfaces } from './surfaces.js';
import { Poussiere, Lueurs } from './lampe.js';

export { commun, eclairer, ambiance };
// éclaire un objet mobile à partir de la liste des lampes de la map
const quartier = o => { o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere, e = o.matrixWorld.elements; return s.radius > 45 ? 'g' : Math.floor((s.center.x + e[12]) / 40) + ',' + Math.floor((s.center.z + e[14]) / 40); };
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
    if (X) { let vu = 0; for (const [a, b, c] of Sondes.CIEL) if (!this.m.rayon(p.x, p.y, p.z, a, b, c, 60)) vu++; vu /= Sondes.CIEL.length; const k = .12 + .88 * vu; ar = X.ciel[0] * k; ag = X.ciel[1] * k; ab = X.ciel[2] * k; const [sx, sy, sz] = X.soleil, jour = !this.m.rayon(p.x, p.y, p.z, sx, sy, sz, 120); amb.vu = vu; amb.uSv.value += ((jour ? 1 : 0) - amb.uSv.value) * force; amb.uBas.value.lerp(this.a.setRGB(X.lumiere[0] * .10 * vu + ar * .30, X.lumiere[1] * .092 * vu + ag * .29, X.lumiere[2] * .08 * vu + ab * .27), force); if (jour && !X.direct) { const [r, g, b] = X.lumiere; T.pop(); T.unshift({ k: 99, r, g, b, x: sx, y: sy, z: sz }); dr += r; dg += g; db += b; } } else { amb.vu = 0; amb.uSv.value = 0; }
    if (commun.uNuit.value) { const k = X ? .17 : .30; ar *= k; ag *= k * 1.1; ab *= k * 1.3; amb.uSv.value *= X ? 1 : 0; amb.uBas.value.multiplyScalar(k); if (!X) { dr *= k; dg *= k; db *= k; for (const t of T) { t.r *= k; t.g *= k; t.b *= k; } } }
    const pt = X ? part : 1; ar *= pt; ag *= pt; ab *= pt; const s = Math.max(1, (dr + dg + db) / (X ? 5.2 : 2.6)) / pt; dr /= s; dg /= s; db /= s;
    const gm = (dr * .3 + dg * .5 + db * .2) * .5; amb.uAmb.value.lerp(this.a.setRGB(ar + (dr * .5 + gm) * .34, ag + (dg * .5 + gm) * .34, ab + (db * .5 + gm) * .34), force);
    if (!X) amb.uBas.value.copy(amb.uAmb.value).multiplyScalar(.42); for (let i = 0; i < 3; i++) { const t = T[i], q = 1.55 / s; const m = (t.r * .3 + t.g * .5 + t.b * .2) * .42; amb.uLc.value[i].lerp(this.c.setRGB((t.r * .58 + m) * q, (t.g * .58 + m) * q, (t.b * .58 + m) * q), force); amb.uLd.value[i].lerp(this.v.set(t.x, t.y, t.z), force).normalize(); }
  }
}

Sondes.CIEL = [[0, 1, 0], [.8, .6, 0], [-.8, .6, 0], [0, .6, .8], [0, .6, -.8]];
export class Rendu {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.debug.checkShaderErrors = new URLSearchParams(location.search).has('test'); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.7; this.sil = new Silhouettes(commun); this.soleil = new Soleil(); this.soleil.preparer(this.r); this.expo = 1; this.lumi = 1; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020304); this.scene.fog = new THREE.FogExp2(0x070e12, .008);
    this.cam = new THREE.PerspectiveCamera(78, 1, .05, 640); this.cam.rotation.order = 'YXZ';
    this.vue = new THREE.Scene(); this.camVue = new THREE.PerspectiveCamera(56, 1, .008, 6);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }); this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(this.scene, this.cam));
    this.comp.addPass(this.contact = new Contact(this.cam)); const b = this.passeVue = new RenderPass(this.vue, this.camVue); b.clear = false; b.clearDepth = true; this.comp.addPass(b);
    this.halo = new UnrealBloomPass(new THREE.Vector2(256, 256), .17, .42, 1.1); this.comp.addPass(this.halo); this.comp.addPass(new OutputPass()); this.comp.addPass(this.fini = new Camera());
    this.eclair = new THREE.PointLight(0xffc070, 0, 11, 1.6); this.scene.add(this.eclair); this.eclairVue = new THREE.PointLight(0xffb060, 0, 2, 1.5); this.vue.add(this.eclairVue);
    this.echelle = 1; this.anim = {}; this.effets(); this.part = new Particules(this.scene); this.pous = new Poussiere(this.scene); this.lueurs = new Lueurs(this.scene); addEventListener('resize', () => this.taille()); this.taille();
  }
  taille() {
    const w = innerWidth || 1280, h = innerHeight || 720, k = Math.min(devicePixelRatio || 1, 1.5) * this.echelle; this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.comp.setPixelRatio(k); this.comp.setSize(w, h);
    this.cam.aspect = this.camVue.aspect = w / h; this.cam.updateProjectionMatrix(); this.camVue.updateProjectionMatrix();
  }
  // retire la map en place avant d'en charger une autre
  oterCarte() { if (!this.map) return; this.scene.remove(this.map); const vu = new Set(); this.map.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (vu.has(o.material)) return; vu.add(o.material); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) o.material[k]?.dispose(); o.material.dispose(); }); commun.uLM.value?.dispose(); this.part.vider(); this.env?.dispose(); for (const l of this.lasers || []) this.scene.remove(l.g, l.s); for (const s of this.fumee || []) this.scene.remove(s); this.lasers = this.fumee = null; if (this.voute) { this.scene.remove(this.voute); this.voute.geometry.dispose(); this.voute.material.dispose(); this.voute = null; } this.taches.count = this.nTache = 0; this.anim = {}; this.boule = this.map = null; this.trous.count = this.nTrou = 0; }
  // jour ou nuit : mêmes maps, mais la lune à la place du soleil et les lumières de la salle coupées
  nuitTombe(oui) {
    const X = this.dehors, C = commun, noc = !!X?.nocturne; if (noc) oui = false; this.estNuit = !!oui || noc; C.uNuit.value = oui ? 1 : 0; const u = this.fini.q.material.uniforms; u.uNu.value = this.estNuit ? 1 : 0; if (X?.direct) { const k = oui ? [.105, .140, .205] : X.lumiere; C.uSl.value.set(...k); }
    this.jourK = noc ? 2.1 : X ? X.expo ?? .86 : 1; if (oui) this.jourK = X ? 1.12 : 1.6; if (this.voute) { const v = this.voute.material.uniforms; for (const n of ['uK', 'uS', 'uB', 'uZ', 'uH']) if (v[n]) { const w = v[n]; w.jour ??= w.value.clone ? w.value.clone() : w.value; if (w.value.clone) { w.value.copy(w.jour); if (oui) w.value.multiplyScalar(n === 'uB' ? .060 : .038); } else w.value = oui ? w.jour * .045 : w.jour; } }
    if (!this.enStudio && this.scene.fog) { this.scene.fog.color.setHex(this.dehors ? this.dehors.brume : 0x070e12); if (oui) this.scene.fog.color.multiplyScalar(X ? .060 : .8); }
    C.uCour.value.y = this.cour && !oui ? .62 : 0; C.uFete.value = oui || X || this.enStudio ? 0 : 1; this.contact.nuit(oui, X); this.halo.threshold = this.estNuit ? 1.0 : X ? 2.5 : 1.1;
  }
  // fond neutre du menu : un sol sombre, rien d'autre
  studio(oui) {
    if (!oui && this.decor?.commandant) this.decor.commandant.visible = false;
    if (!this.st) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createRadialGradient(256, 256, 8, 256, 256, 250); d.addColorStop(0, '#333a40'); d.addColorStop(.35, '#22282d'); d.addColorStop(1, '#12161a'); g.fillStyle = d; g.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = this.st = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); this.scene.add(s); this.nuit = this.scene.background; this.gris = new THREE.Color(0x12161a); }
    this.enStudio = oui; this.st.visible = oui; for (const o of this.scene.children) if (o.name === 'vitres' || o.name === 'eclats') o.visible = !oui; this.fini.q.material.uniforms.uCtr.value = oui ? .22 : this.ctrK ?? .22; if (this.map) this.map.visible = !oui; for (const l of this.lasers || []) l.g.visible = l.s.visible = false; for (const s of this.fumee || []) s.visible = !oui; commun.uFete.value = oui || this.dehors ? 0 : 1; if (this.voute) this.voute.visible = !oui; this.scene.background = oui ? this.decor || this.gris : this.nuit; this.st.visible = oui && !this.decor; this.scene.fog.color.setHex(this.dehors ? this.dehors.brume : 0x070e12); this.scene.fog.density = oui ? 0 : this.dehors ? this.dehors.densite ?? .0042 : .008; this.contact.dehors(oui ? null : this.dehors); this.trous.visible = !oui;
  }
  carte(gltf, lm, hdr, X, ls) {
    const an0 = this.r.capabilities.getMaxAnisotropy(), gardees = new Set(); if (ls) { ls.flipY = false; ls.colorSpace = THREE.NoColorSpace; ls.anisotropy = 4; commun.uLS.value = ls; } if (X?.direct && !X.regle) { X.regle = true; X.lumiere = X.lumiere.map(v => v * (X.force_soleil ?? .48)); } this.halo.threshold = X ? 2.5 : 1.1; this.jourK = X ? X.expo ?? .86 : 1; this.fini.q.material.uniforms.uCtr.value = this.ctrK = X ? X.contraste ?? .42 : .22; this.soleil.regler(X); commun.uPluie.value = X ? X.pluie ?? .8 : .25;
    lm.flipY = false; lm.colorSpace = THREE.NoColorSpace; lm.generateMipmaps = true; lm.minFilter = THREE.LinearMipmapLinearFilter; lm.anisotropy = 4; commun.uLM.value = lm;
    hdr.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(this.r), env = pm.fromEquirectangular(hdr).texture; this.scene.environment = this.vue.environment = this.env = env; hdr.dispose(); pm.dispose();
    const deja = new Map(), A = this.anim, an = this.r.capabilities.getMaxAnisotropy();
    gltf.scene.traverse(o => {
      if (!o.isMesh) return; const pn = (o.parent?.name || '') + '|' + o.name, m = o.material, base = m.name.split('.')[0]; o.matrixAutoUpdate = false; o.updateMatrix();
      // surfaces posées pile sur une autre : on les avance d'un rien pour qu'elles ne scintillent pas
      if (/^(affiche_|ecran_|larme|led_dalle|suie|sang|voyant_|v_noir|peinture_noir|peinture_jaune|joint_noir|inox|caoutchouc|tissu_petrole|alu$|noir_fond|scan_.*trim)/.test(m.name)) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -1.2, polygonOffsetUnits: -3 }); else if (/^bois_(blanc|bleu|vert|brun)/.test(m.name)) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -.05, polygonOffsetUnits: -2 });
      // les lettres restent toujours devant leur panneau
      if (/^(etiq_|laiton_use|bronze|papier)/.test(m.name)) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2.4, polygonOffsetUnits: -6 });
      const genre = /faisceaux/.test(pn) ? 'F' : /boule/.test(pn) ? 'B' : o.geometry.attributes.color ? 'V' : o.geometry.attributes.uv1 ? 'L' : 'B';
      if (genre === 'F') { o.material = new THREE.MeshBasicMaterial({ color: m.emissive, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); (A[base] ??= []).push(o.material); o.renderOrder = 5; o.name = 'faisceau'; return; }
      if (genre === 'B' && !/boule/.test(pn)) { o.visible = false; return; } if (/^(tache_|sang)/.test(m.name)) o.renderOrder = m.name === 'sang' ? 3 : m.name === 'sang_sec' ? 2 : 1; /* le sang reste au-dessus de l'huile */ if (genre === 'B') { this.boule = o; o.matrixAutoUpdate = true; const a = ambiance(); a.uAmb.value.setRGB(.9, .9, .9); eclairer(m, 'D', a); m.envMapIntensity = 2.5; return; }
      const cle = m.uuid + genre; if (!deja.has(cle)) {
        const n = m.clone(); n.name = base; if (n.transmission > 0) { n.transmission = 0; n.transparent = true; n.opacity = Math.min(n.opacity, .3); } /* le verre réfractant redessine toute la scène */ n.vertexColors = genre === 'V'; eclairer(n, genre, null, { an: an0 }); if (n.userData.H) { gardees.add(n.userData.H.c); gardees.add(n.userData.H.n); } deja.set(cle, n); for (const t of [n.map, n.normalMap, n.roughnessMap]) if (t) t.anisotropy = an;
        if (/^(dalle|neon|ecran_led)/.test(base)) { n.userData.e = n.emissiveIntensity; (A[base] ??= []).push(n); } if (n.emissiveIntensity > 3) { n.emissiveIntensity = 3; if (n.userData.e) n.userData.e = 3; } if (n.transparent) n.depthWrite = false;
      }
      o.material = deja.get(cle);
    });
    trier(gardees); this.surfaces = new Surfaces(gltf.scene, gltf.limites); this.lointains = []; if (!this.semer(gltf.scene)) this.regrouper(gltf.scene); this.scene.add(gltf.scene); this.map = gltf.scene;
  }
  // port : les détails sont rangés par matière et par carré de 20 m, pour ne dessiner que ceux qu'on peut voir
  semer(sc) {
    let port = false; sc.traverse(o => { port ||= /^chaufferie_V/.test(o.name); }); if (!port) return false; const G = new Map(), C = 40, SEUIL = 6000, P = this.pieces = {}, bt = new THREE.Box3(); sc.updateMatrixWorld(true);
    sc.traverse(o => { if (!o.isMesh || o.name === 'faisceau' || o === this.boule || !o.geometry.index) return; const nom = /^(halle|entrepot|cantine|chaufferie|capitainerie|cour)_/.exec(o.name)?.[1] || /^(halle|entrepot|cantine|chaufferie|capitainerie|cour)_/.exec(o.parent?.name || '')?.[1], fin = /_V/.test(o.name + (o.parent?.name || '')) && nom || '', a = o.geometry.attributes, k = o.material.uuid + fin + o.layers.mask + Object.keys(a).sort().map(n => n + a[n].itemSize + a[n].array.constructor.name + a[n].normalized).join(); (G.get(k) || G.set(k, { fin, L: [] }).get(k)).L.push(o); if (fin) (P[fin] ??= new THREE.Box3()).union(bt.setFromObject(o)); });
    for (const { fin, L } of G.values()) {
      const n = L.reduce((s, o) => s + o.geometry.index.count, 0) / 3; const g = L.length > 1 ? mergeGeometries(L.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)), false) : L[0].geometry.clone().applyMatrix4(L[0].matrixWorld); if (!g) continue;
      const p = g.attributes.position, I = g.index.array, Q = new Map(); for (let i = 0; i < I.length; i += 3) { const x = (p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2])) / 3, z = (p.getZ(I[i]) + p.getZ(I[i + 1]) + p.getZ(I[i + 2])) / 3, c = n < SEUIL || (fin && fin !== 'cour') ? 0 : Math.floor((x + 70) / C) * 100 + Math.floor((z + 50) / C); (Q.get(c) || Q.set(c, []).get(c)).push(I[i], I[i + 1], I[i + 2]); }
      for (const l of Q.values()) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(l); const b = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) b.expandByPoint(v.fromBufferAttribute(p, i)); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, L[0].material); m.name = 'lot'; m.layers.mask = L[0].layers.mask; m.renderOrder = L[0].renderOrder; m.matrixAutoUpdate = false; sc.add(m); if (fin) { m.userData.piece = fin; this.lointains.push(m); } }
      for (const o of L) { o.removeFromParent(); o.geometry.dispose(); }
    }
    return true;
  }
  // les petits détails s'effacent au-delà de la portée où ils se voient
  trierLoin() {
    const c = this.cam.position, P = this.pieces; let ici = null; for (const k in P) if (k !== 'cour' && c.y < P[k].max.y + .5 && c.x > P[k].min.x && c.x < P[k].max.x && c.z > P[k].min.z && c.z < P[k].max.z) ici = k;
    for (const m of this.lointains) { const k = m.userData.piece, d = k === ici ? 0 : (k === 'cour' ? m.geometry.boundingBox : P[k]).distanceToPoint(c), max = k === 'cour' ? (ici ? 20 : 38) : ici ? 9 : 26; m.visible = d < max + (m.visible ? 1.5 : 0); }
  }
  // grandes maps : fusionne les petits objets de même matière, pour moins d'appels de dessin
  regrouper(sc) {
    const G = new Map(); sc.updateMatrixWorld(true); sc.traverse(o => { if (!o.isMesh || o.name === 'faisceau' || o === this.boule) return; const a = o.geometry.attributes, k = o.material.uuid + Object.keys(a).sort().map(n => n + a[n].itemSize + a[n].array.constructor.name + a[n].normalized).join(); (G.get(k) || G.set(k, []).get(k)).push(o); }); if ([...G.values()].reduce((s, L) => s + L.length, 0) < 300) return;
    for (const L of G.values()) { const n = L.reduce((s, o) => s + (o.geometry.index?.count || 0), 0) / 3; if (L.length < 2 || L.some(o => !o.geometry.index)) continue; const Q = new Map(); for (const o of L) { const k = n < 5000 ? 0 : quartier(o); (Q.get(k) || Q.set(k, []).get(k)).push(o); } const lots = [...Q.values()]; for (const l of lots) { if (l.length < 2) continue; const g = mergeGeometries(l.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)), false); if (!g) continue; const m = new THREE.Mesh(g, l[0].material); m.name = 'lot'; m.layers.mask = l[0].layers.mask; m.renderOrder = l[0].renderOrder; m.matrixAutoUpdate = false; g.computeBoundingSphere(); for (const o of l) { o.removeFromParent(); o.geometry.dispose(); } sc.add(m); } }
  }
  animer(t, pulse, temps) {
    if (this.lointains?.length && !((this.nLoin = (this.nLoin || 0) + 1) % 5)) this.trierLoin();
    commun.uT.value = t; commun.uCour.value.w = this.cam.position.x < commun.uCour.value.x ? 1 : 0; if (this.boule) this.boule.rotation.y = t * .5; const A = this.anim, nu = this.estNuit ? .10 : 1, on = (n, v) => A[n]?.forEach(m => { m.emissiveIntensity = m.userData.e * v * nu; });
    ['dalle_1', 'dalle_2', 'dalle_3', 'dalle_4', 'dalle_5'].forEach((n, i) => on(n, (i > 2 ? .34 : .16) + ((temps + i) % 4 === 0 ? .75 : .2) * pulse)); on('ecran_led', .65 + .5 * pulse); on('neon_v', .7 + .5 * pulse);
    ['faisceau_t', 'faisceau_c', 'faisceau_v'].forEach((n, i) => A[n]?.forEach(m => { m.opacity = this.estNuit ? 0 : .018 + ((temps >> 1) % 3 === i ? .060 : .022) * (.45 + .55 * pulse); }));
  }
  effets() {
    // impacts
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 1, 32, 32, 30); d.addColorStop(0, 'rgba(4,4,5,1)'); d.addColorStop(.25, 'rgba(12,12,12,.95)'); d.addColorStop(.4, 'rgba(120,115,105,.5)'); d.addColorStop(1, 'rgba(90,85,80,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    this.trous = new THREE.InstancedMesh(new THREE.PlaneGeometry(.10, .10), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 160); this.trous.count = 0; this.trous.frustumCulled = false; this.nTrou = 0; this.scene.add(this.trous);
    // étincelles, traçantes
    const N = this.nE = 260, pg = new THREE.BufferGeometry(); this.eP = new Float32Array(N * 3).fill(-99); this.eC = new Float32Array(N * 3); this.eV = Array.from({ length: N }, () => ({ v: new THREE.Vector3(), t: 0, d: 1, c: new THREE.Color() })); this.iE = 0; pg.setAttribute('position', new THREE.BufferAttribute(this.eP, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.eC, 3));
    this.et = new THREE.Points(pg, new THREE.PointsMaterial({ size: .035, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.et.frustumCulled = false; this.scene.add(this.et);
    this.tr = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0075, .0045, 1, 5, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, .9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData = { t: 0 }; this.scene.add(m); return m; }); this.iT = 0;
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
  // map d'intérieur avec une cour : un ciel couvert au-dessus, sans soleil direct
  poserCour(c) { this.cour = c || null; commun.uCour.value.set(c ? c.x_max : -999, 0, 0, 0); if (c && !this.voute) this.ciel({ zenith: [.36, .43, .52], horizon: [.72, .76, .80], lumiere: [.30, .29, .27], soleil: [-.5, .6, .3] }); }
  // voûte du ciel : dégradé de fin de journée, halo du soleil, nuages calculés
  ciel(X) {
    if (X.ciel_tex) return this.cielPhoto(X);
    const c = a => ({ value: new THREE.Color(...a) }), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uZ: c(X.zenith), uH: c(X.horizon), uS: c(X.lumiere), uD: { value: new THREE.Vector3(...X.soleil).normalize() } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uZ, uH, uS, uD;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float br( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + 1.0 ), f.x ), f.y ); }
void main() { vec3 d = normalize( vD ); float y = max( d.y, 0.0 ), s = max( dot( d, uD ), 0.0 ); vec3 c = mix( uH, uZ, pow( y, 0.5 ) ); c += uS * ( pow( s, 700.0 ) * 6.0 + pow( s, 14.0 ) * 0.14 );
  vec2 p = d.xz / ( y + 0.16 ) * 1.3; float n = br( p ) * 0.5 + br( p * 2.1 + 3.0 ) * 0.27 + br( p * 4.3 + 7.0 ) * 0.15 + br( p * 9.0 ) * 0.08; n = smoothstep( 0.50, 0.80, n ) * smoothstep( 0.02, 0.22, y ); c = mix( c, uH * 1.15 + uS * ( 0.05 + 0.16 * pow( s, 3.0 ) ), n * 0.72 ); gl_FragColor = vec4( c, 0.0 ); }` });
    this.voute = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.voute.frustumCulled = false; this.voute.renderOrder = -10; this.scene.add(this.voute);
  }
  // vrai ciel photographié, tourné pour que son soleil soit celui de la map
  cielPhoto(X) {
    const t = new THREE.TextureLoader().load('./assets/matieres/' + X.ciel_tex + '.webp'); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const s = X.soleil, dec = X.ciel_u - (.5 + Math.atan2(s[2], s[0]) / (2 * Math.PI)), B = new THREE.Color(X.brume);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uC: { value: t }, uK: { value: X.force_ciel || 1 }, uO: { value: dec }, uD: { value: new THREE.Vector3(...s).normalize() }, uS: { value: new THREE.Vector3(...X.lumiere) }, uB: { value: B } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D uC; uniform float uK, uO; uniform vec3 uD, uS, uB;
void main() { vec3 d = normalize( vD ); float v = acos( clamp( d.y, -1.0, 1.0 ) ) / 3.14159265, u = 0.5 + atan( d.z, d.x ) / 6.2831853 + uO; vec3 c = textureLod( uC, vec2( u, 1.0 - min( v, 0.555 ) / 0.5625 ), 0.0 ).rgb; c *= c * 12.0 * uK; float s = max( dot( d, uD ), 0.0 );
  c = min( c, vec3( 9.0 ) ) + uS * ( smoothstep( 0.99990, 0.99998, s ) * 40.0 + pow( s, 1400.0 ) * 3.0 + pow( s, 60.0 ) * 0.10 ); c = mix( c, uB * ( 0.9 + 0.5 * pow( s, 6.0 ) ), smoothstep( 0.10, -0.01, d.y ) * 0.72 ); gl_FragColor = vec4( c, 0.0 ); }` });
    this.voute = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.voute.frustumCulled = false; this.voute.renderOrder = -10; this.scene.add(this.voute);
  }
  // l'œil s'habitue : l'image s'éclaircit à l'intérieur et s'assombrit au soleil
  // Prépare tout avant de jouer. La cible doit être celle du vrai rendu : sinon les programmes sont faits pour l'écran, puis refaits à la première image.
  async amorcer() {
    const r = this.r, a = r.getRenderTarget(); r.setRenderTarget(this.comp.renderTarget1); const p = [r.compileAsync(this.scene, this.cam), r.compileAsync(this.vue, this.camVue)]; r.setRenderTarget(a); await Promise.race([Promise.all(p), new Promise(o => setTimeout(o, 20000))]);
    const T = new Set(); for (const s of [this.scene, this.vue]) s.traverse(o => { for (const m of [o.material].flat()) if (m) { for (const k in m) if (m[k]?.isTexture) T.add(m[k]); for (const k in m.uniforms || {}) if (m.uniforms[k]?.value?.isTexture) T.add(m.uniforms[k].value); } });
    let n = 0; for (const t of T) if (!t.isRenderTargetTexture && !t.isDepthTexture && !t.isCompressedTexture && t.image && (t.image.width || t.image.data)) { r.initTexture(t); if (++n % 12 === 0) await new Promise(o => setTimeout(o)); }
  }
  // une image complète, sans rien écarter, cachée par l'écran de chargement : envoie toute la map à la carte graphique
  imageCachee() {
    const vus = []; this.scene.traverse(o => { if (o.isMesh && o.frustumCulled) { vus.push(o); o.frustumCulled = false; } }); this.dessiner(); vus.forEach(o => { o.frustumCulled = true; }); const g = this.r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
  }
  adapter(l, dt) { const k = this.estNuit ? .92 : Math.max(.72, Math.min(1.42, Math.pow(.62 / Math.max(.05, l), .30))); this.expo += (k - this.expo) * Math.min(1, dt * (k > this.expo ? .9 : 2.2)); this.r.toneMappingExposure = 1.7 * this.lumi * this.expo * (this.enStudio ? 1 : this.jourK ?? 1); }
  static point() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.2, 'rgba(255,255,255,.5)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  static nuage() { if (Rendu.nu) return Rendu.nu; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, q = Math.random() * 34, x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, r = 12 + Math.random() * 18, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(255,255,255,.12)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); } return Rendu.nu = new THREE.CanvasTexture(c); }
  animerSpectacle(t, pulse, temps, force = 1) {
    if (!this.lasers || this.enStudio) return; if (this.estNuit) { for (const l of this.lasers) l.g.visible = l.s.visible = false; pulse = 0; } const phase = temps >> 3;
    for (const l of this.lasers) { const on = !this.estNuit && force > 0 && (l.i + phase) % 4 !== 0, a = t * (.35 + (l.i % 3) * .12) + l.i * 1.9, v = this._v.set(Math.sin(a) * .95 - l.x * .05, -.62 - .3 * Math.sin(a * 1.31 + l.i), Math.cos(a * .8) * .8 + (l.z < 0 ? .45 : -.3)).normalize(), p = l.g.position, h = this.monde.rayon(p.x, p.y, p.z, v.x, v.y, v.z, 26), d = h ? h.t : 26; l.g.visible = l.s.visible = on; if (!on) continue; l.g.scale.set(1, 1, d); l.s.position.copy(p).addScaledVector(v, d - .03); l.g.lookAt(l.s.position); l.a.material.opacity = (.5 + .5 * pulse) * (.35 + .65 * force); l.b.material.opacity = (.05 + .09 * pulse) * force; }
    for (const s of this.fumee) { const u = s.userData; s.position.set(u.x + Math.sin(t * .11 + u.p) * 1.4, .75 + Math.sin(t * .17 + u.p * 2) * .3, u.z + Math.cos(t * .13 + u.p) * .6); s.material.rotation = u.p + t * .03; s.material.opacity = .05 + .03 * pulse; }
  }
  // point du laser du joueur sur le décor
  viser(p) { const s = this.pl ??= (() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: Rendu.point(), color: new THREE.Color(.15, 3, 2.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.scene.add(o); return o; })(); s.visible = !!p; if (p) { s.position.copy(p); s.scale.setScalar(.035 + p.distanceTo(this.cam.position) * .0045); } }
  flamme(t = .3) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texFlamme, color: new THREE.Color(4, 3, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(t); s.visible = false; return s; }
  impact(p, n, quoi = 'beton') {
    if (this.bloque) return; const metal = quoi === 'metal'; this.part.impact(p, n, quoi);
    this._q.setFromUnitVectors(this._z, this._v.set(n.x, n.y, n.z)); this._m.makeRotationFromQuaternion(this._q).setPosition(p.x + n.x * .004, p.y + n.y * .004, p.z + n.z * .004); this.trous.setMatrixAt(this.nTrou++ % 160, this._m); this.trous.count = Math.min(160, this.nTrou); this.trous.instanceMatrix.needsUpdate = true; if (metal) this.gerbe(p, n, 11, 4.2, 1, .62, .24); else if (quoi === 'beton' && Math.random() < .5) this.gerbe(p, n, 3, 2.6, .9, .55, .2);
  }
  gerbe(p, n, k, v, r, g, b) { if (this.bloque) return; for (let i = 0; i < k; i++) { const j = this.iE++ % this.nE, e = this.eV[j]; this.eP.set([p.x, p.y, p.z], j * 3); e.v.set(n.x + (Math.random() - .5) * 1.5, n.y + Math.random() * .9, n.z + (Math.random() - .5) * 1.5).multiplyScalar(v * (.4 + Math.random())); e.t = e.d = .16 + Math.random() * .25; e.c.setRGB(r * 2, g * 2, b * 2); } }
  static rond() { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 7, 0, 7); g.fill(); return new THREE.CanvasTexture(c); }
  static tache() { const c = Rendu.dessinTache(256, 3), t = new THREE.CanvasTexture(c); return t; }
  // éclaboussure : une flaque irrégulière, des traînées et des gouttelettes
  static dessinTache(n, graine, coul = '#fff') { let s = graine * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); g.scale(n / 256, n / 256); g.fillStyle = coul; const rond = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }; for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * r() * 34; rond(Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 15); } const cap = r() * 6.283; for (let i = 0; i < 9; i++) { const a = cap + (r() - .5) * 2.2, L = 40 + r() * r() * 62, w = 2.2 + r() * 4; for (let k = 18; k < L; k += 2.5) rond(Math.cos(a) * k, Math.sin(a) * k, w * (1.25 - k / L)); if (r() < .6) rond(Math.cos(a) * (L + 7), Math.sin(a) * (L + 7), w * (.6 + r() * .5)); } for (let i = 0; i < 60; i++) { const a = r() < .7 ? cap + (r() - .5) * 2.6 : r() * 6.283, d = 40 + r() * 78; rond(Math.cos(a) * d, Math.sin(a) * d, .8 + r() * r() * 5); } return c; }
  // coup de couteau : trois jets qui retombent
  gicler(p, dir) { if (this.bloque || !this.saigne) return; const q = p.clone(), d = dir.clone(); for (const t of [0, 85, 190]) setTimeout(() => { if (this.saigne) this.part.gicler(q, d, 1 - t / 420); }, t); this.sang(p, dir, 2); }
  sang(p, dir, fort = 1) {
    if (this.bloque || !this.saigne) return; this.part.sang(p, dir, fort); const n = Math.round(9 * fort); for (let i = 0; i < n; i++) { const j = this.iS++ % this.nS, e = this.sV[j]; this.sP.set([p.x, p.y, p.z], j * 3); const k = 1.2 + Math.random() * 3.2; e.v.set(dir.x * k + (Math.random() - .5) * 2, dir.y * k + Math.random() * 1.7, dir.z * k + (Math.random() - .5) * 2); e.t = .3 + Math.random() * .4; }
    const poser = (x, y, z, m, t) => { const h = this.monde?.rayon(p.x, p.y, p.z, x, y, z, m); if (!h) return; const c = this._v.set(h.n.x, h.n.y, h.n.z); this._q.setFromUnitVectors(this._z, c); const q = new THREE.Quaternion().setFromAxisAngle(this._z, Math.random() * 6.3), o = new THREE.Vector3(p.x + x * h.t, p.y + y * h.t, p.z + z * h.t).addScaledVector(c, .006); this._m.compose(o, this._q.multiply(q), new THREE.Vector3(t, t, t)); this.taches.setMatrixAt(this.nTache++ % 70, this._m); this.taches.count = Math.min(70, this.nTache); this.taches.instanceMatrix.needsUpdate = true; };
    if (Math.random() < .55 * fort) poser(dir.x, dir.y, dir.z, 2.6, .30 + Math.random() * .3); if (fort > 1) poser(0, -1, 0, 2.6, .8 + Math.random() * .4);
  }
  tracante(a, b) { if (this.bloque) return; const m = this.tr[this.iT++ % 24], u = m.userData; (u.a ??= new THREE.Vector3()).copy(a); (u.b ??= new THREE.Vector3()).copy(b); u.l = a.distanceTo(b); u.x = 0; u.t = 1; m.lookAt(b); m.visible = false; m.position.copy(a); m.lookAt(b); }
  maj(dt) {
    this.part.maj(dt, this.cam, this.dehors); this.pous.maj(dt, this.cam, this);
    for (let i = 0; i < this.nE; i++) { const e = this.eV[i]; if (e.t <= 0) continue; e.t -= dt; if (e.t <= 0) { this.eP[i * 3 + 1] = -99; continue; } e.v.y -= 9 * dt; this.eP[i * 3] += e.v.x * dt; this.eP[i * 3 + 1] += e.v.y * dt; this.eP[i * 3 + 2] += e.v.z * dt; const k = e.t / e.d; this.eC[i * 3] = e.c.r * k; this.eC[i * 3 + 1] = e.c.g * k; this.eC[i * 3 + 2] = e.c.b * k; }
    for (let i = 0; i < this.nS; i++) { const e = this.sV[i]; if (e.t <= 0) continue; e.t -= dt; if (e.t <= 0) { this.sP[i * 3 + 1] = -99; continue; } e.v.y -= 11 * dt; this.sP[i * 3] += e.v.x * dt; this.sP[i * 3 + 1] += e.v.y * dt; this.sP[i * 3 + 2] += e.v.z * dt; } this.gouttes.geometry.attributes.position.needsUpdate = true;
    this.et.geometry.attributes.position.needsUpdate = this.et.geometry.attributes.color.needsUpdate = true; for (const m of this.tr) if (m.userData.t > 0) { const u = m.userData, L = Math.min(7, u.l * .5); u.x += dt * 420; const d = Math.min(u.l, u.x), q = Math.max(0, d - L); if (u.x - L > u.l) { u.t = 0; m.visible = false; continue; } m.visible = true; m.position.copy(u.a).lerp(u.b, (d + q) / 2 / u.l); m.scale.set(1, 1, Math.max(.01, d - q)); m.material.opacity = .75; }
    this.eclair.intensity *= Math.exp(-dt * 34); this.eclairVue.intensity *= Math.exp(-dt * 34);
  }
  // 'complet', 'leger' (sans reflets) ou 'aucun'
  effetsRealistes(n) { this.contact.enabled = n !== 'aucun'; this.contact.reflets(n === 'complet'); this.sil.f.value = n === 'aucun' ? 0 : 1; }
  dessiner() { this.r.info.reset(); this.avant?.(this.r); const vis = !this.enStudio && this.map; if ((this.nImage = (this.nImage || 0) + 1) & 1) this.sil.rendre(this.r, this.scene, this.cam.position); if (vis) this.soleil.rendre(this.r, this.scene, this.map, this.cam.position, this.sil.f.value > 0); this.comp.render(); }
}
