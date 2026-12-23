// Séries d'éliminations de BismilShot. Noms, icônes, modèles et effets originaux.
// Rapace (3) : drone qui révèle les ennemis. Harpie (5) : engin guidé à la souris. Dernière aube (25) : fin de la partie.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), borne = (x, a, b) => Math.max(a, Math.min(b, x)), BRAISE = new THREE.Color(.30, .115, .045), RAYON = 7.5, COMPTE = 10, SCENE = 9;
const ico = d => `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${d}</svg>`;
export const SERIES = {
  drone: { n: 3, nom: 'Rapace', texte: 'Un drone montre les ennemis sur la carte pendant 25 secondes.', touche: 'Digit4', svg: ico('<path d="M24 5l3 12 19 6v4l-19-2-1 10 6 5v3l-8-2-8 2v-3l6-5-1-10-19 2v-4l19-6z"/>') },
  missile: { n: 5, nom: 'Harpie', texte: 'Tu pilotes un engin explosif jusqu’à sa cible.', touche: 'Digit5', svg: ico('<path d="M42 6c-9 0-16 4-21 10l-9 1-6 8 9 1 7 7 1 9 8-6 1-9C38 22 42 15 42 6z"/><path d="M12 32c-4 1-6 5-6 10 5 0 9-2 10-6z" opacity=".6"/>') },
  bombe: { n: 25, nom: 'Dernière aube', texte: 'Termine la partie. Ton équipe gagne.', touche: 'Digit6', svg: ico('<circle cx="24" cy="24" r="9"/><path d="M24 2l3 10h-6zM24 46l-3-10h6zM2 24l10-3v6zM46 24l-10 3v-6zM8 8l9 5-4 4zM40 40l-9-5 4-4zM40 8l-5 9-4-4zM8 40l5-9 4 4z"/>') },
};
const STYLE = `#series{position:absolute;right:22px;bottom:186px;display:flex;flex-direction:column;gap:7px;align-items:flex-end;zoom:var(--h,1)}#series div{display:flex;align-items:center;gap:9px;padding:4px 9px;color:#e9e4d6;background:linear-gradient(90deg,transparent,rgba(10,11,9,.62));opacity:.5;font-size:14px;font-variant-numeric:tabular-nums}#series svg{width:25px;height:25px}#series .pret{opacity:1;color:#ffce5c;box-shadow:inset -3px 0 #ffce5c}#series kbd{font:inherit;border:1px solid currentColor;padding:0 6px;border-radius:2px}
#hud.pilote>:not(#visee):not(#fil):not(#message){visibility:hidden}#visee{position:absolute;inset:0;background:radial-gradient(ellipse,transparent 48%,rgba(4,8,6,.86) 100%),repeating-linear-gradient(0deg,rgba(190,255,214,.05) 0 1px,transparent 1px 4px);color:#cfe9d6}#visee::before{content:"";position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px;border:1.5px solid;border-radius:50%;clip-path:polygon(0 0,34% 0,34% 100%,66% 100%,66% 0,100% 0,100% 100%,0 100%)}#visee::after{content:"";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;background:#ff6a3a}#visee p{position:absolute;left:0;right:0;bottom:11%;text-align:center;font-size:17px;font-variant-numeric:tabular-nums}
#soleil{position:fixed;inset:0;z-index:60;pointer-events:none;text-align:center;color:#fff4dc}#soleil .voile{position:absolute;inset:0;background:#fff;opacity:0}#soleil .alerte{position:absolute;left:0;right:0;top:15%;text-shadow:0 2px 16px #000}#soleil .alerte b{display:block;font-size:clamp(34px,6vw,84px);letter-spacing:.06em;color:#ff5a2a}#soleil .alerte span{font-size:clamp(17px,2vw,27px)}#soleil .alerte i{display:block;font-style:normal;font-size:clamp(44px,7vw,100px);font-variant-numeric:tabular-nums}#soleil .nom{position:absolute;left:0;right:0;bottom:12%;opacity:0;text-shadow:0 3px 24px #000}#soleil .nom b{display:block;font-size:clamp(44px,8.5vw,128px);letter-spacing:.05em;line-height:1}#soleil .nom span{font-size:clamp(18px,2.3vw,32px)}`;
export class Series {
  constructor(x) {
    this.x = x; this.vol = null; this.B = null; this.drones = []; this.plans = []; const s = document.createElement('style'); s.textContent = STYLE; document.head.append(s);
    const h = document.querySelector('#hud'); this.liste = document.createElement('div'); this.liste.id = 'series'; this.visee = document.createElement('div'); this.visee.id = 'visee'; this.visee.hidden = true; this.visee.innerHTML = '<p></p>'; h.append(this.liste, this.visee);
  }
  get J() { return this.x.J; }
  raz() { const { J } = this; this.vol = null; this.plans = []; this.visee.hidden = true; document.querySelector('#hud').classList.remove('pilote'); for (const d of this.drones) d.g.removeFromParent(); this.drones = []; J.drones = {}; this.eteindre(); this.vu = ''; }
  // compte les éliminations d'affilée ; une mort remet à zéro, les séries gagnées restent
  compter(e, par) {
    e.serie = 0; if (!par || par === e || par.eq === e.eq || this.B) return; par.serie = (par.serie || 0) + 1; par.dispo ??= { drone: 0, missile: 0, bombe: 0 };
    for (const [k, s] of Object.entries(SERIES)) if (par.serie === s.n) { par.dispo[k]++; par.tSerie = this.x.temps() + 2 + Math.random() * 3; if (par === this.J.joueur) { this.x.message(`${s.nom} prêt : touche ${this.x.touche(s.touche)}`); this.x.S.signal(1); this.x.voix?.({ drone: 'drone_pret', missile: 'missile_pret', bombe: 'bombe_prete' }[k]); } }
  }
  // demande du joueur ; en ligne, c'est l'hôte qui valide
  appeler(k) {
    const { J } = this, c = J.joueur; if (!c || c.mort || J.etat !== 'jeu' || this.vol || this.B || !(c.dispo?.[k] > 0)) return false; if (this.x.NET.role === 'invite') { this.x.dis({ k: 'se', t: k }); return true; } return this.valider(c, k);
  }
  valider(c, k) { if (!SERIES[k] || !(c?.dispo?.[k] > 0) || c.mort || this.B || this.J.etat !== 'jeu') return false; this.activer(c, k); if (this.x.NET.role === 'hote') this.x.dis({ k: 'se', e: this.J.gens.indexOf(c), t: k }); return true; }
  activer(c, k) {
    const { J } = this, { S, message } = this.x, allie = c.eq === J.joueur?.eq; if (c.dispo?.[k] > 0) c.dispo[k]--; this.x.voix?.(`${k}_${allie ? 'allie' : 'ennemi'}`, k !== 'drone');
    if (k === 'drone') { (J.drones ??= {})[c.eq] = this.x.temps() + 25; this.lancerDrone(); if (allie) message(c === J.joueur ? 'Rapace en vol' : `Rapace de ${c.nom} en vol`); else message('Rapace ennemi : reste à couvert'); S.signal(allie ? 1 : 0); }
    if (k === 'missile') { c.tVol = this.x.temps(); if (c === J.joueur) this.decoller(c); else { message(allie ? `Harpie de ${c.nom}` : 'Harpie ennemie : mets-toi à l’abri'); S.signal(0); if (c.bot && !c.distant && this.x.NET.role !== 'invite') this.viser(c); } }
    if (k === 'bombe') this.armer(c);
  }
  // ------------------------------------------------ drone
  lancerDrone() {
    const m = this.mDr ??= new THREE.MeshStandardMaterial({ color: 0x6f7672, metalness: .35, roughness: .5 }), g = new THREE.Group(), p = (geo, x = 0, y = 0, z = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
    p(new THREE.CapsuleGeometry(.42, 4.6, 6, 12)).rotation.x = Math.PI / 2; const a = p(new THREE.BoxGeometry(12, .09, .82), 0, .22, .3); a.geometry.translate(0, 0, 0); p(new THREE.SphereGeometry(.42, 12, 8), 0, -.42, -1.9); p(new THREE.BoxGeometry(2.1, .07, .55), .75, .55, 2.6, .62); p(new THREE.BoxGeometry(2.1, .07, .55), -.75, .55, 2.6, -.62); this.x.R().scene.add(g); this.drones.push({ g, a: Math.random() * 6.3, fin: this.x.temps() + 25 });
  }
  // ------------------------------------------------ Harpie
  decoller(c) {
    const M = this.x.M(), haut = M.plafond(c.p.x, c.p.y, c.p.z) > 30 && !!M.carte.exterieur, [x0, x1, z0, z1] = this.cadre(); this.vol = haut ? { p: V().set(c.p.x - Math.sin(c.lacet) * 34, 62, c.p.z - Math.cos(c.lacet) * 34), l: c.lacet, t: -.95, v: 27, turbo: 1.9, reste: 8, cadre: [x0 - 40, x1 + 40, z0 - 40, z1 + 40] } : { p: c.yeux(V()).add(V().set(Math.sin(c.lacet) * .5, -.1, Math.cos(c.lacet) * .5)), l: c.lacet, t: c.tangage, v: 12.5, turbo: 1.7, reste: 8 };
    this.vol.c = c; this.vol.d = V(); this.visee.hidden = false; document.querySelector('#hud').classList.add('pilote'); this.x.S.moteur?.(true);
  }
  souris(x, y, k) { const v = this.vol; if (!v) return !!this.B?.boum; v.l -= x * k * .8; v.t = borne(v.t - y * k * .8, -1.5, 1.1); return true; }
  clic() { if (!this.vol) return !!this.B?.boum; this.vol.pousse = true; return true; }
  voler(dt) {
    const v = this.vol, { J } = this, M = this.x.M(); J.touches = {}; J.clicTir = false; if (v.c.mort) { this.poserVol(); return; } v.reste -= dt; const s = v.v * (v.pousse ? v.turbo : 1) * dt; v.d.set(Math.sin(v.l) * Math.cos(v.t), Math.sin(v.t), Math.cos(v.l) * Math.cos(v.t)); const h = M.rayon(v.p.x, v.p.y, v.p.z, v.d.x, v.d.y, v.d.z, s + .25); v.p.addScaledVector(v.d, h ? Math.max(0, h.t - .2) : s);
    const pres = J.gens.some(e => e.eq !== v.c.eq && !e.mort && Math.hypot(e.p.x - v.p.x, e.p.y + 1 - v.p.y, e.p.z - v.p.z) < 1.7), dehors = v.cadre && (v.p.x < v.cadre[0] || v.p.x > v.cadre[1] || v.p.z < v.cadre[2] || v.p.z > v.cadre[3]);
    if (Math.random() < .6) this.x.R().part.bouffee(v.p.x - v.d.x, v.p.y - v.d.y, v.p.z - v.d.z, 0, 0, 0, .12, .9, .9, .16, [.7, .69, .66]); this.visee.firstChild.textContent = `${Math.max(0, Math.ceil(v.p.y))} m   ${Math.max(0, v.reste).toFixed(1)} s   clic : accélérer`;
    if (h || pres || dehors || v.p.y < .15 || v.reste <= 0) { const p = v.p.clone(), c = v.c; this.poserVol(); if (this.x.NET.role === 'invite') { this.x.dis({ k: 'sx', p: this.x.arrondi(p) }); this.eclater(p); } else this.exploser(c, p); }
  }
  poserVol() { this.vol = null; this.visee.hidden = true; document.querySelector('#hud').classList.remove('pilote'); this.x.S.moteur?.(false); }
  viser(c) { const M = this.x.M(), L = this.J.gens.filter(e => e.eq !== c.eq && !e.mort && (!M.carte.exterieur || M.plafond(e.p.x, e.p.y, e.p.z) > e.p.y + 20)); const e = L[Math.floor(Math.random() * L.length)]; if (!e) { (c.dispo ??= { drone: 0, missile: 0, bombe: 0 }).missile++; c.tSerie = this.x.temps() + 6; return; } this.plans.push({ c, p: e.p.clone().setY(e.p.y + .3), t: 3 }); }
  exploser(c, p) {
    const { J } = this, M = this.x.M(); this.eclater(p); if (this.x.NET.role === 'hote') this.x.dis({ k: 'sx', e: J.gens.indexOf(c), p: this.x.arrondi(p) }); if (J.etat !== 'jeu') return; const o = p.clone().setY(p.y + .5);
    for (const e of [...J.gens]) { if (e.eq === c.eq || e.mort || e.parti) continue; const q = V().set(e.p.x, e.p.y + 1, e.p.z), d = q.distanceTo(p); if (d > RAYON || (d > 1.8 && !M.voit(o, q))) continue; J.cause = 'missile'; this.x.blesser(e, 230 * Math.pow(1 - d / RAYON, .8), c, false, q, q.clone().sub(p).setY(.4).normalize()); J.cause = null; }
  }
  // message « sx » reçu par l'hôte : l'engin doit avoir été lancé il y a moins de 10 s
  recevoirImpact(c, p) { if (!c || !(this.x.temps() - (c.tVol ?? -99) < 10)) return; c.tVol = -99; this.exploser(c, p); }
  eclater(p) {
    const { J } = this, R = this.x.R(), P = R.part, A = a => (Math.random() - .5) * a; for (let i = 0; i < 16; i++) P.bouffee(p.x + A(1.6), p.y + .4 + Math.random(), p.z + A(1.6), A(9), 2 + Math.random() * 6, A(9), .7, 2.2 + Math.random() * 1.6, .35 + Math.random() * .4, .95, [6, 2.4, .6], 4); for (let i = 0; i < 26; i++) P.bouffee(p.x + A(2), p.y + .5 + Math.random() * 1.5, p.z + A(2), A(7), 1 + Math.random() * 4, A(7), 1, 3.6 + Math.random() * 2.4, 2 + Math.random() * 2.2, .62, [.20, .18, .16], 2.6, -.12);
    for (let i = 0; i < 6; i++) P.impact(p, { x: A(1), y: 1, z: A(1) }, 'beton'); R.eclair.position.copy(p).y += 1; R.eclair.intensity = 90; const d = J.joueur ? R.cam.position.distanceTo(p) : 99, f = borne(1.5 - d / 26, 0, 1.3); J.troubles = Math.max(J.troubles || 0, f * .8); J.choc = Math.max(J.choc || 0, f * 1.4); this.secousse = Math.max(this.secousse || 0, f); this.x.souffler(p); this.x.S.explosion?.(p, 1);
  }
  // ------------------------------------------------ Dernière aube
  armer(c) {
    if (this.B) return; const e = document.createElement('div'); e.id = 'soleil'; e.innerHTML = '<div class="voile"></div><div class="alerte"><b>DERNIÈRE AUBE</b><span></span><i></i></div><div class="nom"><b>DERNIÈRE AUBE</b><span></span></div>'; const q = c === this.J.joueur ? 'Tu as déclenché la bombe' : `${c.nom} a déclenché la bombe`; e.querySelector('.alerte span').textContent = q; e.querySelector('.nom span').textContent = `Partie terminée par ${c.nom}`; document.body.append(e); this.B = { c, e, t: COMPTE, n: -1 }; this.x.S.sirene?.(COMPTE); this.x.bombe?.(c);
  }
  cadre() { const L = this.x.M().carte.limites_xz; return Array.isArray(L[0]) ? [L[0][0], L[1][0], L[0][1], L[1][1]] : L; }
  allumer() {
    const B = this.B, { J } = this, R = this.x.R(), M = this.x.M(), [x0, x1, z0, z1] = this.cadre(); this.x.passer(); this.x.quitterVues(); if (this.vol) this.poserVol(); J.etat = 'bombe'; B.boum = true; B.t = 0; B.o = V().set((x0 + x1) / 2, 0, (z0 + z1) / 2); B.L = Math.max(x1 - x0, z1 - z0); document.querySelector('#hud').hidden = true; document.querySelector('#mort').hidden = true; B.e.querySelector('.alerte').hidden = true; for (const c of J.gens) c.corps?.mourir(); for (const d of this.drones) d.g.removeFromParent(); this.drones = [];
    B.fog = R.scene.fog?.density; if (R.scene.fog) R.scene.fog.density = Math.min(B.fog, .0016); B.g = this.nuage(B.L); B.g.position.copy(B.o); R.scene.add(B.g); this.x.S.explosion?.(null, 3);
  }
  // champignon : bourgeon qui roule, colonne, couronne de poussière, tout calculé par la carte graphique
  nuage(L) {
    const N = 520, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(N * 4), k = L / 90; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tN: this.x.R().part.u.tN, uT: { value: 0 }, uK: { value: k } }, vertexShader: `attribute vec4 iS; uniform float uT, uK; varying vec2 vU; varying vec4 vC;
void main() { float t = uT, H = 74.0 * ( 1.0 - exp( -t * 0.42 ) ) * uK, th = iS.x * 6.2832, gr = 1.0 - exp( -t * 0.5 ), s, chaud; vec3 p; float ty = iS.w;
  if ( ty < 0.56 ) { float ph = iS.y * 6.2832 - t * 1.05, r = ( 5.0 + 11.0 * gr ) * sqrt( iS.z ) * uK, Rm = ( 6.0 + 22.0 * gr ) * uK; p = vec3( cos( th ) * ( Rm + r * cos( ph ) ), H + r * sin( ph ) * 0.85, sin( th ) * ( Rm + r * cos( ph ) ) ); s = ( 9.0 + 17.0 * gr ) * uK; chaud = exp( -t * 0.36 ) * ( 0.55 + 0.45 * sin( ph + 3.4 ) ) * ( 0.5 + iS.z ); }
  else if ( ty < 0.80 ) { float y = iS.y; float r = ( 2.6 + 5.5 * pow( 1.0 - y, 3.0 ) + 2.0 * y ) * ( 0.5 + iS.z ) * uK; p = vec3( cos( th + t * 0.35 ) * r, y * H, sin( th + t * 0.35 ) * r ); s = ( 7.0 + 8.0 * gr ) * uK; chaud = exp( -t * 0.40 ) * ( 0.45 + 0.55 * y ) * 0.9; }
  else { float r = ( 8.0 + 62.0 * ( 1.0 - exp( -t * 0.55 ) ) ) * ( 0.62 + 0.5 * iS.z ) * uK; p = vec3( cos( th ) * r, ( 1.5 + 8.0 * iS.y * gr ) * uK, sin( th ) * r ); s = ( 8.0 + 15.0 * gr ) * uK; chaud = exp( -t * 1.3 ) * 0.6; }
  float jour = 0.5 + 0.5 * normalize( p - vec3( 0.0, H * 0.7, 0.0 ) + 0.001 ).y; vec3 c = mix( vec3( 0.11, 0.085, 0.07 ), vec3( 0.40, 0.33, 0.27 ), jour * ( 0.6 + 0.4 * iS.z ) ); c += vec3( 7.0, 2.1, 0.42 ) * pow( clamp( chaud, 0.0, 1.0 ), 1.7 ); vC = vec4( c, smoothstep( 0.0, 0.35, t ) * 0.74 );
  float an = iS.y * 6.2832 + t * ( iS.z - 0.5 ) * 0.5; vec4 v = modelViewMatrix * vec4( p, 1.0 ); v.xy += mat2( cos( an ), sin( an ), -sin( an ), cos( an ) ) * position.xy * s; vU = uv * 0.5 + 0.5 * vec2( floor( iS.x * 1.999 ), floor( iS.z * 1.999 ) ); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'uniform sampler2D tN; varying vec2 vU; varying vec4 vC; void main() { vec4 t = texture2D( tN, vU ); gl_FragColor = vec4( t.rgb * t.rgb * 1.35 * vC.rgb, t.a * vC.a ); }' });
    const G = new THREE.Group(), n = new THREE.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 8; G.add(n); const f = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 1 }, uC: { value: new THREE.Color(1, .55, .22) } }, vertexShader: 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vV; uniform float uF; uniform vec3 uC; void main() { float k = abs( dot( normalize( vN ), normalize( vV ) ) ); gl_FragColor = vec4( uC * uF * pow( 1.0 - k, 3.0 ), 1.0 ); }' });
    const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), f), c = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 7, 2.4), transparent: true, fog: false, depthWrite: false })); o.renderOrder = 9; c.renderOrder = 7; G.add(o, c); Object.assign(G.userData, { n: m, onde: o, coeur: c, k }); return G;
  }
  animer(C, dt) {
    const B = this.B, { J } = this, R = this.x.R(), u = B.g.userData, voile = B.e.querySelector('.voile'); B.t += dt; const t = B.t, k = u.k, r = t * t * 5 + t * 24 * k; u.n.uniforms.uT.value = Math.max(0, t - .25); u.onde.scale.setScalar(Math.max(.1, r)); u.onde.material.uniforms.uF.value = 2.2 * Math.exp(-t * .75); const q = (3 + 15 * (1 - Math.exp(-t * 2.2))) * k; u.coeur.scale.setScalar(q); u.coeur.position.y = q * .55 + t * 9 * k; u.coeur.material.opacity = borne(1.25 - t * .62, 0, 1); u.coeur.visible = u.coeur.material.opacity > 0; this.x.onde.set(r, B.o.x, B.o.z, Math.exp(-t * .28));
    const a = .7 + t * .035, D = B.L * (1.02 - .02 * t), s = Math.exp(-Math.abs(t - D / (24 * k + 20)) * 1.6) * 1.1 + Math.exp(-t * .9) * .5; C.position.set(B.o.x + Math.sin(a) * D, B.L * .30 + 5, B.o.z + Math.cos(a) * D); C.lookAt(B.o.x, 27 * k, B.o.z); C.rotation.z += (Math.random() - .5) * .022 * s; C.position.x += (Math.random() - .5) * .8 * s; C.position.y += (Math.random() - .5) * .8 * s; if (C.fov !== 58) { C.fov = 58; C.updateProjectionMatrix(); }
    voile.style.opacity = t < .16 ? 1 : Math.max(Math.exp(-(t - .16) * 1.9), borne((t - SCENE + .7) / .7, 0, 1)); voile.style.background = t < 3 ? '#fff6e4' : '#0b0907'; B.e.querySelector('.nom').style.opacity = borne((t - 2.2) / .8, 0, 1); R.adapter(.62 + 1.6 * Math.exp(-t), .05); const K = R.voute?.material.uniforms?.uK; if (K) { B.ciel ??= K.value; K.value = B.ciel * (.09 + .91 * Math.exp(-t * 1.5)); const uB = R.voute.material.uniforms.uB; if (uB) { B.brume ??= uB.value.clone(); uB.value.copy(B.brume).lerp(BRAISE, 1 - Math.exp(-t * 1.2)); if (R.scene.fog) { B.fogC ??= R.scene.fog.color.clone(); R.scene.fog.color.copy(B.fogC).lerp(BRAISE, 1 - Math.exp(-t * 1.2)); } } }
    if (t >= SCENE && !B.fini) { B.fini = true; const c = B.c; if (this.x.NET.role !== 'invite') { J.score[c.eq] = Math.max(J.cible, ...J.score.filter((_, i) => i !== c.eq).map(x => x + 1)); this.eteindre(); this.x.finir(); } }
    if (t > SCENE + 6) this.eteindre();
  }
  eteindre() { const B = this.B; if (!B) return; B.e.remove(); if (B.g) { B.g.traverse(o => { o.geometry?.dispose(); if (o.material !== undefined) o.material.dispose(); }); B.g.removeFromParent(); } const R = this.x.R(); if (B.ciel !== undefined && R.voute?.material.uniforms?.uK) { const U = R.voute.material.uniforms; U.uK.value = B.ciel; if (B.brume && U.uB) U.uB.value.copy(B.brume); if (B.fogC && R.scene.fog) R.scene.fog.color.copy(B.fogC); } if (B.fog !== undefined && R.scene.fog) R.scene.fog.density = B.fog; this.x.onde.set(0, 0, 0, 0); this.x.S.sirene?.(0); this.B = null; }
  // ------------------------------------------------ à chaque pas et à chaque image
  simuler(dt) {
    const { J } = this, h = this.x.temps(); if (this.vol) this.voler(dt); for (let i = this.plans.length - 1; i >= 0; i--) { const p = this.plans[i]; if ((p.t -= dt) <= 0) { this.plans.splice(i, 1); this.exploser(p.c, p.p); } }
    if (this.B && !this.B.boum && J.etat === 'jeu') { const B = this.B; B.t -= dt; const n = Math.max(0, Math.ceil(B.t)); if (n !== B.n) { B.n = n; B.e.querySelector('i').textContent = n; } if (B.t <= 0) this.allumer(); }
    if (J.etat === 'jeu' && this.x.NET.role !== 'invite') for (const c of J.gens) if (c.bot && !c.distant && !c.mort && c.dispo && h > (c.tSerie || 0)) for (const k of ['drone', 'missile']) if (c.dispo[k] > 0) { this.valider(c, k); break; }
  }
  camera(C, dt) {
    if (this.B?.boum) { this.x.bras().g.visible = false; for (const c of this.J.gens) if (c.marque) c.marque.visible = false; this.animer(C, dt); return true; } const [x0, x1, z0, z1] = this.drones.length ? this.cadre() : [0, 0, 0, 0], h = this.x.temps(); this.drones = this.drones.filter(d => { if (h > d.fin) { d.g.removeFromParent(); return false; } d.a += dt * .22; const r = 46; d.g.position.set((x0 + x1) / 2 + Math.cos(d.a) * r, 58, (z0 + z1) / 2 + Math.sin(d.a) * r); d.g.rotation.set(0, -d.a + Math.PI, .22); return true; });
    if (this.vol) { const v = this.vol; C.position.copy(v.p); C.rotation.set(v.t + Math.sin(h * 31) * .0035, v.l + Math.PI, Math.sin(h * 23) * .004); this.x.bras().g.visible = false; if (C.fov !== 74) { C.fov = 74; C.updateProjectionMatrix(); } return true; }
    if (this.secousse > .01) { const s = this.secousse *= Math.exp(-dt * 4.5); C.rotation.z += (Math.random() - .5) * .06 * s; C.rotation.x += (Math.random() - .5) * .05 * s; } return false;
  }
  hud() { const c = this.J.joueur, n = c.serie || 0, d = c.dispo || {}, v = [n, d.drone, d.missile, d.bombe].join(); if (v === this.vu) return; this.vu = v; this.liste.innerHTML = Object.entries(SERIES).reverse().map(([k, s]) => (d[k] > 0 ? `<div class="pret"><b>${s.nom}</b><kbd>${this.x.touche(s.touche)}</kbd>${s.svg}</div>` : `<div>${Math.min(n, s.n)} / ${s.n}${s.svg}</div>`)).join(''); }
}
