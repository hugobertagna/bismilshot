// Passe de réalisme : ombres de contact, reflets des sols et finition caméra.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1.0, 1.0 ); }', BASE = `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uP, uPi;
vec3 lieu( vec2 q ) { vec4 p = uPi * vec4( vec3( q, texture2D( tDepth, q ).x ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
float hasard( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;
const passe = (f, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, defines: d, depthTest: false, depthWrite: false, toneMapped: false });
export class Contact extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.q = new FullScreenQuad(); this.demi = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = { tCol: { value: null }, tDepth: { value: null }, uP: { value: new THREE.Matrix4() }, uPi: { value: new THREE.Matrix4() }, uHaut: { value: new THREE.Vector3() }, uCam: { value: new THREE.Matrix4() }, uT: { value: new THREE.Vector2() } }; this.u = u;
    // alpha : ombre de contact. rgb : reflet déjà pondéré.
    this.calcul = passe(`${BASE} uniform sampler2D tCol; uniform vec3 uHaut; uniform mat4 uCam; uniform vec2 uT;
float grain( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); vec4 k = fract( sin( vec4( dot( i, vec2( 127.1, 311.7 ) ), dot( i + vec2( 1, 0 ), vec2( 127.1, 311.7 ) ), dot( i + vec2( 0, 1 ), vec2( 127.1, 311.7 ) ), dot( i + 1.0, vec2( 127.1, 311.7 ) ) ) ) * 43758.5453 ); return mix( mix( k.x, k.y, f.x ), mix( k.z, k.w, f.x ), f.y ); }
void main() {
  if ( texture2D( tDepth, vUv ).x > 0.99999 ) { gl_FragColor = vec4( 0, 0, 0, 1 ); return; }
  vec2 e = uT; vec3 P = lieu( vUv ), a = lieu( vUv + vec2( e.x, 0 ) ) - P, b = P - lieu( vUv - vec2( e.x, 0 ) ), c = lieu( vUv + vec2( 0, e.y ) ) - P, d = P - lieu( vUv - vec2( 0, e.y ) );
  vec3 N = normalize( cross( abs( a.z ) < abs( b.z ) ? a : b, abs( c.z ) < abs( d.z ) ? c : d ) ); float h = hasard( gl_FragCoord.xy ), s = 0.0, R = 0.62, k = min( R * uP[1][1] * 0.5 / -P.z, 0.22 );
  for ( int i = 0; i < 12; i++ ) { float t = ( float( i ) + h ) / 12.0, w = float( i ) * 2.39996 + h * 6.2832; vec3 v = lieu( vUv + vec2( cos( w ) * uP[0][0] / uP[1][1], sin( w ) ) * k * t ) - P; float r = dot( v, v ); s += max( dot( v, N ) - 0.012 + 0.0022 * P.z, 0.0 ) / ( r + 0.012 ) * smoothstep( R * R, 0.0, r ) * 0.33; }
  float ao = pow( clamp( 1.0 - s * 0.36, 0.0, 1.0 ), 1.35 ); vec3 ref = vec3( 0 );
#ifdef REFLETS
  float sol = smoothstep( 0.93, 0.985, dot( N, uHaut ) ) * smoothstep( 0.3, 0.9, texture2D( tCol, vUv ).a );
  if ( sol > 0.01 ) {
    vec3 I = normalize( P ), D = reflect( I, uHaut ), m = ( uCam * vec4( P, 1.0 ) ).xyz; float F = 0.05 + 0.95 * pow( 1.0 - clamp( dot( -I, uHaut ), 0.0, 1.0 ), 4.0 ), t = 0.05 + 0.05 * h, av = 0.0; bool vu = false; vec2 q = vUv;
    for ( int i = 0; i < 26; i++ ) { vec3 r = P + uHaut * 0.015 + D * t; vec4 p = uP * vec4( r, 1.0 ); q = p.xy / p.w * 0.5 + 0.5; if ( p.w < 0.05 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ) break; float z = lieu( q ).z - r.z; if ( z > 0.0 && z < 0.28 + t * 0.22 ) { vu = true; break; } av = t; t = t * 1.20 + 0.035; }
    if ( vu ) { float x = av, y = t; for ( int i = 0; i < 5; i++ ) { t = ( x + y ) * 0.5; vec3 r = P + uHaut * 0.015 + D * t; vec4 p = uP * vec4( r, 1.0 ); q = p.xy / p.w * 0.5 + 0.5; if ( lieu( q ).z > r.z ) y = t; else x = t; }
      vec2 g = smoothstep( vec2( 0 ), vec2( 0.12 ), q ) * smoothstep( vec2( 0 ), vec2( 0.12 ), 1.0 - q ); float us = mix( 0.35, 1.0, smoothstep( 0.30, 0.72, grain( m.xz * 1.7 ) * 0.65 + grain( m.xz * 7.0 ) * 0.35 ) ); ref = min( texture2D( tCol, q ).rgb, vec3( 5.0 ) ) * sol * F * us * g.x * g.y * exp( -t * 0.11 ); }
  }
#endif
  gl_FragColor = vec4( ref, ao );
}`, u, { REFLETS: 1 });
    this.pose = passe(`${BASE} uniform sampler2D tCol, tEff; uniform vec2 uT;
void main() {
  vec4 c = texture2D( tCol, vUv ), s = vec4( 0 ); float z = lieu( vUv ).z, w = 0.0;
  for ( int i = -1; i <= 2; i++ ) for ( int j = -1; j <= 2; j++ ) { vec2 q = vUv + ( vec2( float( i ), float( j ) ) - 0.5 ) * uT; float k = exp( -abs( lieu( q ).z - z ) * 9.0 / ( 1.0 - z * 0.12 ) ) + 0.0001; s += texture2D( tEff, q ) * k; w += k; } s /= w;
  float l = dot( c.rgb, vec3( 0.33 ) ); c.rgb = c.rgb * mix( s.a, 1.0, smoothstep( 0.7, 2.2, l ) ) + s.rgb; gl_FragColor = c;
}`, { tCol: u.tCol, tDepth: u.tDepth, uP: u.uP, uPi: u.uPi, tEff: { value: this.demi.texture }, uT: { value: new THREE.Vector2() } });
  }
  setSize(w, h) { const x = Math.ceil(w / 2), y = Math.ceil(h / 2); this.demi.setSize(x, y); this.u.uT.value.set(1 / w, 1 / h); this.pose.uniforms.uT.value.set(1 / x, 1 / y); }
  reflets(oui) { if (!!this.calcul.defines.REFLETS === oui) return; if (oui) this.calcul.defines.REFLETS = 1; else delete this.calcul.defines.REFLETS; this.calcul.needsUpdate = true; }
  render(r, ecrit, lu) {
    const u = this.u, C = this.cam; u.tCol.value = lu.texture; u.tDepth.value = lu.depthTexture; u.uP.value.copy(C.projectionMatrix); u.uPi.value.copy(C.projectionMatrixInverse); u.uCam.value.copy(C.matrixWorld); u.uHaut.value.set(0, 1, 0).transformDirection(C.matrixWorldInverse);
    this.q.material = this.calcul; r.setRenderTarget(this.demi); this.q.render(r); this.q.material = this.pose; r.setRenderTarget(this.renderToScreen ? null : ecrit); this.q.render(r);
  }
}
// finition : netteté, contraste doux, vignette, grain
export class Camera extends Pass {
  constructor() {
    super(); this.q = new FullScreenQuad(passe(`varying vec2 vUv; uniform sampler2D tCol; uniform vec2 uT; uniform float uH, uG;
void main() {
  vec2 d = vUv - 0.5; float r = dot( d, d ); vec2 k = d * r * 0.0042; vec3 c = vec3( texture2D( tCol, vUv + k ).r, texture2D( tCol, vUv ).g, texture2D( tCol, vUv - k ).b );
  vec3 f = ( texture2D( tCol, vUv + vec2( uT.x, 0 ) ).rgb + texture2D( tCol, vUv - vec2( uT.x, 0 ) ).rgb + texture2D( tCol, vUv + vec2( 0, uT.y ) ).rgb + texture2D( tCol, vUv - vec2( 0, uT.y ) ).rgb ) * 0.25; c = max( c + clamp( c - f, -0.08, 0.08 ) * 0.38, 0.0 );
  c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.34 ); c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 1.10 ); c *= 1.0 - r * 0.62;
  float n = fract( sin( dot( gl_FragCoord.xy + uH, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5; c += n * uG * ( 1.0 - 0.7 * dot( c, vec3( 0.33 ) ) ); gl_FragColor = vec4( c, 1.0 );
}`, { tCol: { value: null }, uT: { value: new THREE.Vector2() }, uH: { value: 0 }, uG: { value: .028 } }));
  }
  setSize(w, h) { this.q.material.uniforms.uT.value.set(1 / w, 1 / h); }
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
  rendre(r, scene, oeil) { if (!this.f.value) return; this.suivre(oeil.x, oeil.z); for (const g of this.sujets) { const p = g.position, oui = g.visible && Math.hypot(p.x - oeil.x, p.z - oeil.z) < 17 && Math.abs(p.y - oeil.y) < 6; if (g.userData.omb !== oui) { g.userData.omb = oui; g.traverse(o => { if (o.isMesh && !/verre/.test(o.material.name)) oui ? o.layers.enable(1) : o.layers.disable(1); }); } } const f = scene.background, g = scene.overrideMaterial, e = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = this.m; r.setRenderTarget(this.rt); const k = r.getClearColor(this._c ??= new THREE.Color()), a = r.getClearAlpha(); r.setClearColor(this.noir, 0); r.clear(); r.render(scene, this.cam); r.setClearColor(k, a); r.setRenderTarget(null); scene.background = f; scene.fog = e; scene.overrideMaterial = g; }
}
