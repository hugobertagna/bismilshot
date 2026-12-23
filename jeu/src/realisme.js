// Passe de réalisme : ombres de contact, reflets des sols et finition caméra.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { commun, FAISCEAU } from './lumiere.js';
const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1.0, 1.0 ); }', BASE = `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uP, uPi;
vec3 lieu( vec2 q ) { vec4 p = uPi * vec4( vec3( q, texture2D( tDepth, q ).x ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
float hasard( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;
const passe = (f, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, defines: d, depthTest: false, depthWrite: false, toneMapped: false });
const ombreV = `uniform sampler2DShadow uSs; uniform mat4 uSsM, uInv; uniform vec4 uVol; uniform vec3 uSd, uSl;`;
export class Contact extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.q = new FullScreenQuad(); this.demi = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = { tCol: { value: null }, tDepth: { value: null }, uP: { value: new THREE.Matrix4() }, uPi: { value: new THREE.Matrix4() }, uHaut: { value: new THREE.Vector3() }, uCam: { value: new THREE.Matrix4() }, uT: { value: new THREE.Vector2() }, uSs: commun.uSs, uSsM: commun.uSsM, uSd: commun.uSd, uSl: commun.uSl, uVol: { value: new THREE.Vector4(0, 0, 0, 0) }, uLp: commun.uLp, uLpD: commun.uLpD, uLpH: commun.uLpH, uNuit: commun.uNuit, uTps: commun.uT }; this.u = u;
    // alpha : ombre de contact. rgb : reflet déjà pondéré.
    this.calcul = passe(`${BASE} ${FAISCEAU} ${ombreV} uniform sampler2D tCol; uniform vec3 uHaut; uniform mat4 uCam; uniform vec2 uT; uniform float uTps;
// lecture au centre exact des pixels : sinon l'arrondi change d'une colonne à l'autre et raye les murs
vec3 lieuC( vec2 q ) { return lieu( ( floor( q / uT ) + 0.5 ) * uT ); }
float grain( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); vec4 k = fract( sin( vec4( dot( i, vec2( 127.1, 311.7 ) ), dot( i + vec2( 1, 0 ), vec2( 127.1, 311.7 ) ), dot( i + vec2( 0, 1 ), vec2( 127.1, 311.7 ) ), dot( i + 1.0, vec2( 127.1, 311.7 ) ) ) ) * 43758.5453 ); return mix( mix( k.x, k.y, f.x ), mix( k.z, k.w, f.x ), f.y ); }
void main() {
  vec2 uv0 = ( floor( gl_FragCoord.xy ) * 2.0 + 0.5 ) * uT; bool ciel = texture2D( tDepth, uv0 ).x > 0.99999; if ( ciel && uVol.x <= 0.0 && uLp.w <= 0.0 ) { gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 ); return; }
  vec2 e = uT; vec3 P = lieu( uv0 ), a = lieu( uv0 + vec2( e.x, 0 ) ) - P, b = P - lieu( uv0 - vec2( e.x, 0 ) ), c = lieu( uv0 + vec2( 0, e.y ) ) - P, d = P - lieu( uv0 - vec2( 0, e.y ) );
  vec3 N = normalize( cross( abs( a.z ) < abs( b.z ) ? a : b, abs( c.z ) < abs( d.z ) ? c : d ) ); float h = hasard( gl_FragCoord.xy ), s = 0.0, R = 0.62, k = min( R * uP[1][1] * 0.5 / -P.z, 0.22 );
  for ( int i = 0; i < 12; i++ ) { float t = ( float( i ) + h ) / 12.0, w = float( i ) * 2.39996 + h * 6.2832; vec3 v = lieuC( uv0 + vec2( cos( w ) * uP[0][0] / uP[1][1], sin( w ) ) * k * t ) - P; float r = dot( v, v ); s += max( dot( v, N ) - 0.012 + 0.0022 * P.z, 0.0 ) / ( r + 0.012 ) * smoothstep( R * R, 0.0, r ) * 0.33; }
  // deuxième échelle : les grands creux (sous les véhicules, au pied des murs, dans les angles)
  float s2 = 0.0, R2 = 2.2, k2 = min( R2 * uP[1][1] * 0.5 / -P.z, 0.34 );
  for ( int i = 0; i < 8; i++ ) { float t = ( float( i ) + h ) / 8.0, w = float( i ) * 2.39996 + h * 6.2832 + 1.3; vec3 v = lieuC( uv0 + vec2( cos( w ) * uP[0][0] / uP[1][1], sin( w ) ) * k2 * t ) - P; float r = dot( v, v ); s2 += max( dot( v, N ) - 0.05 + 0.004 * P.z, 0.0 ) / ( sqrt( r ) + 0.05 ) * smoothstep( R2 * R2, 0.0, r ); }
  float ao = pow( clamp( 1.0 - s * 0.36, 0.0, 1.0 ), 1.35 ) * clamp( 1.0 - s2 / 8.0 * 0.95, 0.35, 1.0 );
  // petites ombres du soleil que la carte d'ombre ne peut pas voir
  if ( uSl.r > 0.0 && P.z > -28.0 ) { vec3 S = normalize( ( vec4( uSd, 0.0 ) * uCam ).xyz ); if ( dot( N, S ) > 0.08 ) { float o = 0.0, pas = 0.030 - P.z * 0.0022; for ( int i = 1; i <= 8; i++ ) { vec3 r = P + N * 0.012 + S * pas * ( float( i ) - 0.6 + h ); vec4 p = uP * vec4( r, 1.0 ); vec2 q = p.xy / p.w * 0.5 + 0.5; if ( q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ) break; float dz = lieuC( q ).z - r.z; if ( dz > 0.010 - P.z * 0.0012 && dz < 0.30 ) { o = 1.0 - float( i ) / 12.0; break; } } ao *= 1.0 - 0.46 * o * smoothstep( -28.0, -18.0, P.z ); } } vec3 ref = vec3( 0 );
#ifdef REFLETS
  float sol = smoothstep( 0.93, 0.985, dot( N, uHaut ) ) * smoothstep( 0.3, 0.9, texture2D( tCol, vUv ).a );
  if ( sol > 0.01 ) {
    vec3 I = normalize( P ), D = reflect( I, uHaut ), m = ( uCam * vec4( P, 1.0 ) ).xyz; float F = 0.05 + 0.95 * pow( 1.0 - clamp( dot( -I, uHaut ), 0.0, 1.0 ), 4.0 ), t = 0.05 + 0.05 * h, av = 0.0; bool vu = false; vec2 q = vUv;
    for ( int i = 0; i < 26; i++ ) { vec3 r = P + uHaut * 0.015 + D * t; vec4 p = uP * vec4( r, 1.0 ); q = p.xy / p.w * 0.5 + 0.5; if ( p.w < 0.05 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ) break; float z = lieu( q ).z - r.z; if ( z > 0.0 && z < 0.28 + t * 0.22 ) { vu = true; break; } av = t; t = t * 1.20 + 0.035; }
    if ( vu ) { float x = av, y = t; for ( int i = 0; i < 5; i++ ) { t = ( x + y ) * 0.5; vec3 r = P + uHaut * 0.015 + D * t; vec4 p = uP * vec4( r, 1.0 ); q = p.xy / p.w * 0.5 + 0.5; if ( lieu( q ).z > r.z ) y = t; else x = t; }
      vec2 g = smoothstep( vec2( 0 ), vec2( 0.12 ), q ) * smoothstep( vec2( 0 ), vec2( 0.12 ), 1.0 - q ); float us = mix( 0.35, 1.0, smoothstep( 0.30, 0.72, grain( m.xz * 1.7 ) * 0.65 + grain( m.xz * 7.0 ) * 0.35 ) ); ref = min( texture2D( tCol, q ).rgb, vec3( 5.0 ) ) * sol * F * us * g.x * g.y * exp( -t * 0.11 ); }
  }
#endif
  // rayons de soleil dans la brume
  if ( uVol.x > 0.0 ) { vec3 o = uCam[3].xyz, w = ( uCam * vec4( P, 1.0 ) ).xyz - o; float L = length( w ), M = min( L, 30.0 ), g = dot( w / L, uSd ), ph = 0.10 + 0.9 * pow( 0.5 + 0.5 * g, 7.0 ), som = 0.0; w /= L; for ( int i = 0; i < 10; i++ ) { float t = ( float( i ) + h ) / 10.0; vec3 q = ( uSsM * vec4( o + w * M * t, 1.0 ) ).xyz * 0.5 + 0.5; som += ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 ) ? textureLod( uSs, vec3( q.xy, q.z - 0.0008 ), 0.0 ) : 1.0; } ref += uSl * som / 10.0 * ( 1.0 - exp( -M * uVol.x ) ) * ph; }
  // faisceau de la lampe dans la poussière
  if ( uLp.w > 0.0 ) { vec3 o = uCam[3].xyz, w = ( uCam * vec4( P, 1.0 ) ).xyz - o; float L = length( w ), M = min( L, 12.0 ), som = 0.0; w /= L; for ( int i = 0; i < 9; i++ ) { float t = ( float( i ) + h ) / 9.0; t *= t; vec3 q = o + w * M * t, v = q - uLp.xyz; float d = length( v ); float dens = 0.45 + 0.9 * grain( q.xz * 1.5 + q.y * 1.1 + uTps * vec2( 0.11, 0.07 ) ) * grain( q.xy * 2.6 - uTps * 0.09 ); som += faisceau( dot( v / max( d, 0.01 ), uLpD ) ) * dens * ( 2.0 * sqrt( t ) + 0.05 ) / ( 1.0 + d * d * 0.22 ); } ref += vec3( 1.0, 0.95, 0.87 ) * uLp.w * som / 9.0 * M * 0.0045; }
  if ( ciel ) ao = 1.0;
  gl_FragColor = vec4( ref, ao );
}`, u, { REFLETS: 1 });
    this.pose = passe(`${BASE} uniform sampler2D tCol, tEff; uniform vec2 uT;
void main() {
  vec4 c = texture2D( tCol, vUv ), s = vec4( 0 ); float z = lieu( vUv ).z, w = 0.0;
  for ( int i = -1; i <= 2; i++ ) for ( int j = -1; j <= 2; j++ ) { vec2 q = vUv + ( vec2( float( i ), float( j ) ) - 0.5 ) * uT; float k = exp( -abs( lieu( q ).z - z ) * 9.0 / ( 1.0 - z * 0.12 ) ) + 0.0001; s += texture2D( tEff, q ) * k; w += k; } s /= w;
  float l = dot( c.rgb, vec3( 0.33 ) ); // la lumière qui rebondit dans un creux garde la couleur de la surface
  vec3 al = clamp( c.rgb / max( max( c.r, max( c.g, c.b ) ), 0.02 ) * 0.55, 0.0, 0.8 ), a2 = max( vec3( s.a ), ( ( s.a * ( 2.0404 * al - 0.3324 ) + ( -4.7951 * al + 0.6417 ) ) * s.a + ( 2.7552 * al + 0.6903 ) ) * s.a );
  c.rgb = c.rgb * mix( a2, vec3( 1.0 ), smoothstep( 1.6, 4.0, l ) ) + s.rgb; gl_FragColor = c;
}`, { tCol: u.tCol, tDepth: u.tDepth, uP: u.uP, uPi: u.uPi, tEff: { value: this.demi.texture }, uT: { value: new THREE.Vector2() } });
  }
  setSize(w, h) { const x = Math.ceil(w / 2), y = Math.ceil(h / 2); this.demi.setSize(x, y); this.u.uT.value.set(1 / w, 1 / h); this.pose.uniforms.uT.value.set(1 / x, 1 / y); }
  nuit(oui, X) { this.u.uVol.value.x = X?.direct && !oui ? X.rayons ?? .0022 : 0; }
  dehors(X) { this.u.uVol.value.x = X?.direct ? X.rayons ?? .0022 : 0; }
  reflets(oui) { if (!!this.calcul.defines.REFLETS === oui) return; if (oui) this.calcul.defines.REFLETS = 1; else delete this.calcul.defines.REFLETS; this.calcul.needsUpdate = true; }
  render(r, ecrit, lu) {
    const u = this.u, C = this.cam; u.tCol.value = lu.texture; u.tDepth.value = lu.depthTexture; u.uP.value.copy(C.projectionMatrix); u.uPi.value.copy(C.projectionMatrixInverse); u.uCam.value.copy(C.matrixWorld); u.uHaut.value.set(0, 1, 0).transformDirection(C.matrixWorldInverse);
    this.q.material = this.calcul; r.setRenderTarget(this.demi); this.q.render(r); this.q.material = this.pose; r.setRenderTarget(this.renderToScreen ? null : ecrit); this.q.render(r);
  }
}
// sang sur l'écran. r : seuil d'apparition (bords d'abord), g : épaisseur
function eclaboussures() {
  const W = 1024, H = 576, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 4211; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const goutte = (x, y, q, k) => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(255,255,255,${k})`); d.addColorStop(.62, `rgba(255,255,255,${k * .8})`); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  for (let i = 0; i < 62; i++) { const t = r() * 6.283, e = .86 + r() * .24, x = W / 2 + Math.cos(t) * W * .56 * e, y = H / 2 + Math.sin(t) * H * .60 * e, q = 16 + r() * r() * 58, n = 7 + r() * 9; for (let j = 0; j < n; j++) { const a = r() * 6.283, d = r() * q; goutte(x + Math.cos(a) * d, y + Math.sin(a) * d, q * (.25 + r() * .5), .5); } const vers = Math.atan2(H / 2 - y, W / 2 - x) + (r() - .5) * .9; for (let j = 0; j < 2; j++) { const L = q * (.7 + r() * 1.1), a = vers + (r() - .5) * 1.5; for (let k = q * .5; k < L; k += 3) goutte(x + Math.cos(a) * k, y + Math.sin(a) * k, Math.max(1.2, (1 - k / L) * q * .13 + 1.2 + r() * 1.4), .5); if (r() < .7) goutte(x + Math.cos(a) * (L + 10), y + Math.sin(a) * (L + 10), 2 + r() * 4, .8); } if (y < H * .4 && r() < .6) for (let k = 0, L = 30 + r() * 110, z = x; k < L; k += 2) { z += (r() - .5) * .7; goutte(z, y + q * .5 + k, 2.6 + 1.6 * (k / L > .93), .5); } }
  for (let i = 0; i < 240; i++) { const t = r() * 6.283, e = .60 + r() * .5; goutte(W / 2 + Math.cos(t) * W * .54 * e, H / 2 + Math.sin(t) * H * .58 * e, 1 + r() * r() * 6, .85); }
  const I = g.getImageData(0, 0, W, H), D = I.data; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const e = D[i] / 255, q = Math.hypot((x / W - .5) * 1.95, (y / H - .5) * 1.86), b = Math.max(0, Math.min(1, (q - .42) / .62)); D[i] = 255 * Math.min(1, Math.min(1, e * 1.25) * (.30 + .70 * b)); D[i + 1] = 255 * Math.min(1, e); D[i + 2] = 0; D[i + 3] = 255; } g.globalCompositeOperation = 'source-over'; g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
// finition : netteté, contraste doux, vignette, grain
export class Camera extends Pass {
  constructor() {
    super(); this.q = new FullScreenQuad(passe(`varying vec2 vUv; uniform sampler2D tCol; uniform sampler2D tSang; uniform vec2 uT, uDir; uniform float uH, uG, uChoc, uMal, uSang, uAsp, uCtr, uNu; uniform vec2 uFlou;
void main() {
  vec2 d = vUv - 0.5; float r = dot( d, d ); vec2 k = d * r * ( 0.0020 + 0.030 * uChoc + 0.010 * uMal ); vec3 c = vec3( texture2D( tCol, vUv + k ).r, texture2D( tCol, vUv ).g, texture2D( tCol, vUv - k ).b );
  vec3 f = ( texture2D( tCol, vUv + vec2( uT.x, 0 ) ).rgb + texture2D( tCol, vUv - vec2( uT.x, 0 ) ).rgb + texture2D( tCol, vUv + vec2( 0, uT.y ) ).rgb + texture2D( tCol, vUv - vec2( 0, uT.y ) ).rgb ) * 0.25; c = max( c + clamp( c - f, -0.08, 0.08 ) * 0.38, 0.0 );
  // flou de mouvement : seulement quand la vue tourne vite, et presque rien sur l'arme
  { vec2 m = uFlou * ( 1.0 - 0.85 * smoothstep( 0.42, 0.10, length( ( vUv - vec2( 0.62, 0.16 ) ) * vec2( 1.0, 0.8 ) ) ) ); if ( dot( m, m ) > 0.000004 ) { float h = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); vec3 q = c; for ( int i = 1; i < 8; i++ ) q += texture2D( tCol, vUv + m * ( ( float( i ) - 0.5 + h ) / 8.0 - 0.5 ) ).rgb; c = q / 8.0; } }
  c = clamp( c, 0.0, 1.0 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), uCtr ); c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.0 + 0.04 * uCtr );
  // choc : l'image se dédouble du côté du coup. vie basse : flou des bords, couleurs qui s'éteignent
  if ( uChoc + uMal > 0.01 ) { vec3 q = vec3( 0.0 ); vec2 e = d * ( 0.05 * uMal * smoothstep( 0.05, 0.4, r ) + 0.035 * uChoc ) + uDir * uChoc * 0.012; for ( int i = 1; i < 6; i++ ) q += texture2D( tCol, vUv - e * float( i ) * 0.2 ).rgb; c = mix( c, q * 0.2, clamp( uChoc * 0.8 + uMal * smoothstep( 0.03, 0.3, r ), 0.0, 0.85 ) ); }
  c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.46 ); c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 0.96 ); { float t = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c *= mix( vec3( 0.965, 1.0, 1.035 ), vec3( 1.022, 1.0, 0.968 ), smoothstep( 0.08, 0.72, t ) ); } c = mix( c, vec3( dot( c, vec3( 0.3, 0.6, 0.1 ) ) ) * vec3( 1.06, 0.94, 0.92 ), 0.62 * uMal ); c = mix( c, mix( vec3( dot( c, vec3( 0.3, 0.6, 0.1 ) ) ), c, 0.80 ) * vec3( 0.97, 1.0, 1.02 ), uNu ); c *= 1.0 - r * ( 0.62 + 0.9 * uMal + 0.45 * uNu );
  // sang qui gagne depuis les bords, avec son épaisseur et ses reflets
  if ( uSang > 0.004 ) { vec2 s = vUv; vec4 g = texture2D( tSang, s ); float a = smoothstep( 1.0 - uSang, 1.0 - uSang + 0.10, g.r ), ep = clamp( ( g.r - 1.0 + uSang ) * 3.0, 0.0, 1.0 ); vec2 gr = vec2( texture2D( tSang, s + vec2( 0.0016, 0.0 ) ).g - g.g, texture2D( tSang, s + vec2( 0.0, 0.0016 * uAsp ) ).g - g.g ) * 7.0; float br = pow( clamp( dot( normalize( vec3( -gr, 0.55 ) ), normalize( vec3( -0.35, 0.65, 0.62 ) ) ), 0.0, 1.0 ), 26.0 ); vec3 co = mix( vec3( 0.40, 0.020, 0.012 ), vec3( 0.13, 0.004, 0.004 ), ep ) * ( 0.7 + 0.5 * dot( c, vec3( 0.33 ) ) ) + br * 0.32 * ep; c = mix( c, co, a * mix( 0.55, 0.93, ep ) ); c = mix( c, c * vec3( 1.0, 0.34, 0.28 ), smoothstep( 0.10, 0.55, r ) * uSang * 0.75 ); }
  float n = fract( sin( dot( gl_FragCoord.xy + uH, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5; c += n * uG * ( 1.0 + 0.6 * uNu ) * ( 1.0 - 0.7 * dot( c, vec3( 0.33 ) ) ); gl_FragColor = vec4( c, 1.0 );
}`, { tCol: { value: null }, uT: { value: new THREE.Vector2() }, uH: { value: 0 }, uG: { value: .028 }, uChoc: { value: 0 }, uMal: { value: 0 }, uSang: { value: 0 }, uAsp: { value: 1.78 }, uCtr: { value: .22 }, uDir: { value: new THREE.Vector2() }, uNu: { value: 0 }, uFlou: { value: new THREE.Vector2() }, tSang: { value: eclaboussures() } }));
  }
  setSize(w, h) { this.q.material.uniforms.uT.value.set(1 / w, 1 / h); this.q.material.uniforms.uAsp.value = w / h; }
  render(r, ecrit, lu) { const u = this.q.material.uniforms; u.tCol.value = lu.texture; u.uH.value = (u.uH.value + 17.3) % 977; r.setRenderTarget(this.renderToScreen ? null : ecrit); this.q.render(r); }
}
// silhouettes vues du dessus : hauteur des persos, lue par les sols pour dessiner leurs ombres
export class Silhouettes {
  constructor(commun) {
    this.rt = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const c = this.cam = new THREE.OrthographicCamera(-19, 19, 19, -19, .1, 40); c.up.set(0, 0, -1); c.updateProjectionMatrix(); c.layers.set(1); this.commun = commun; commun.uOmbM = { value: new THREE.Matrix4() }; this.suivre(0, 0);
    this.m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false }); this.m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHa;').replace('#include <project_vertex>', '#include <project_vertex>\nvHa = ( modelMatrix * vec4( transformed, 1.0 ) ).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHa;').replace('#include <opaque_fragment>', 'gl_FragColor = vec4( vHa + 10.0, 0.0, 0.0, 1.0 );'); }; this.m.customProgramCacheKey = () => 'on-silhouette';
    commun.uOmb = { value: this.rt.texture }; commun.uOmbF = { value: 1 }; this.f = commun.uOmbF; this.noir = new THREE.Color(0); this.sujets = new Set();
  }
  // seuls les persos proches projettent une ombre détaillée, une image sur deux
  suivre(x, z) { const c = this.cam; x = Math.round(x); z = Math.round(z); c.position.set(x + 4.2, 15, z + 3); c.lookAt(x, 0, z); c.updateMatrixWorld(); this.commun.uOmbM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
  rendre(r, scene, oeil) { if (!this.f.value) return; this.suivre(oeil.x, oeil.z); for (const g of this.sujets) { const p = g.position, oui = g.visible && Math.hypot(p.x - oeil.x, p.z - oeil.z) < 22 && Math.abs(p.y - oeil.y) < 6; if (g.userData.omb !== oui) { g.userData.omb = oui; g.traverse(o => { if (o.isMesh && !/verre/.test(o.material.name)) oui ? o.layers.enable(1) : o.layers.disable(1); }); } } const f = scene.background, g = scene.overrideMaterial, e = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = this.m; r.setRenderTarget(this.rt); const k = r.getClearColor(this._c ??= new THREE.Color()), a = r.getClearAlpha(); r.setClearColor(this.noir, 0); r.clear(); r.render(scene, this.cam); r.setClearColor(k, a); r.setRenderTarget(null); scene.background = f; scene.fog = e; scene.overrideMaterial = g; }
}
