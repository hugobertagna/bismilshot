// Lumière du jeu : lumière cuite, soleil en temps réel avec ses ombres, matières photo, éclairage des objets mobiles.
import * as THREE from 'three';
import { habit } from './matieres.js';
export const PORTEE = 8;
const vide = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); vide.needsUpdate = true;
export const commun = { uT: { value: 0 }, uBoule: { value: new THREE.Vector3(0, 4.22, 0) }, uLM: { value: null }, uLS: { value: vide }, uFete: { value: 1 }, uSd: { value: new THREE.Vector3(0, 1, 0) }, uSl: { value: new THREE.Vector3() }, uSs: { value: null }, uSm: { value: null }, uSsM: { value: new THREE.Matrix4() }, uSmM: { value: new THREE.Matrix4() }, uSc: { value: new THREE.Vector4(0, 0, 0, 0) }, uPluie: { value: 0 }, uOnde: { value: new THREE.Vector4(0, 0, 0, 0) }, uLp: { value: new THREE.Vector4(0, 0, 0, 0) }, uLpD: { value: new THREE.Vector3(0, 0, 1) }, uLpH: { value: new THREE.Vector4(0, 0, 0, 0) }, uNuit: { value: 0 }, uCour: { value: new THREE.Vector4(-999, 0, 0, 0) } };
// faisceau de la lampe : centre très vif, couronne douce, bord net
export const FAISCEAU = `uniform vec4 uLp, uLpH; uniform vec3 uLpD; uniform float uNuit; uniform vec4 uCour;
float faisceau( float c ) { return 0.034 * smoothstep( 0.76, 0.93, c ) + 0.16 * smoothstep( 0.915, 0.950, c ) + 0.22 * smoothstep( 0.945, 0.985, c ) + 0.42 * smoothstep( 0.975, 0.9995, c ); }`;
// ombre du soleil : carte fixe (décor) et carte mobile (persos), bords doux
export const OMBRE = `uniform sampler2DShadow uSs, uSm; uniform mat4 uSsM, uSmM; uniform vec4 uSc; uniform vec3 uSd, uSl;
float bruitP( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
float tamis( sampler2DShadow t, mat4 m, vec3 p, float r, float b, float h ) { vec4 q = m * vec4( p, 1.0 ); vec3 c = q.xyz * 0.5 + 0.5; if ( c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0 ) return 1.0; float s = 0.0; for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 2.39996 + h, d = sqrt( ( float( i ) + 0.5 ) / 8.0 ) * r; s += textureLod( t, vec3( c.xy + vec2( cos( a ), sin( a ) ) * d, c.z - b ), 0.0 ); } return s / 8.0; }`;
// flaques, sang et traces : bords fondus et irréguliers, posés sur le sol
const TRACE = /^(tache_|sang)/;
export function eclairer(m, genre, amb, opt = {}) {
  const trace = genre !== 'D' && TRACE.test(m.name); if (trace) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; }
  const mat = !m.transparent && /moquette|tapis|tissu|velours|cuir|papier|rideau|carton|feutre|mousse|terre|caoutchouc|platre|carpet|fabric/i.test(m.name) ? 1 : 0, H = genre === 'D' ? null : habit(m, opt.an || 8), ecaille = !H || H.uv ? 0 : /^tole/.test(m.name) ? 2 : /^(bardage|acier)/.test(m.name) ? 1 : 0, unie = H && !H.garde && !H.uv ? 1 : 0, carte = genre !== 'D', feuille = /^feuille|^sf_arbre_leaves/.test(m.name) ? 1 : 0, eau = m.name === 'eau' ? 1 : 0;
  if (H) { m.userData.H = H; if (!H.garde) m.map = null; m.normalMap = m.roughnessMap = m.metalnessMap = m.aoMap = null; }
  const uv = H?.uv, dy = opt.soleil;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, commun, amb || {}, H?.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPm;${carte ? ' uniform vec4 uOnde;' : ''}${genre === 'L' ? '\nattribute vec2 uv1; varying vec2 vLm;' : ''}${uv ? '\nvarying vec2 vPu;' : ''}${trace ? '\nvarying vec2 vTr;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvPm = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;${genre === 'L' ? '\nvLm = uv1;' : ''}${uv ? '\nvPu = uv;' : ''}${trace ? '\nvTr = uv;' : ''}${carte ? `
if ( uOnde.x > 0.0 ) { vec3 w = vPm; vec2 e = w.xz - uOnde.yz; float d = length( e ), k = clamp( ( uOnde.x - d ) / 26.0, 0.0, 1.0 ) * smoothstep( 0.25, 2.2, w.y ); if ( k > 0.0 ) { float h = fract( sin( dot( floor( w / 2.4 ), vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.5 ), h2 = fract( h * 57.3 ); w.xz += e / max( d, 1.0 ) * k * ( 7.0 + 26.0 * h ); w.y = mix( w.y, w.y * 0.12, k * k ) + 64.0 * h2 * k * ( 1.0 - k ); } vPm = w; mvPosition = viewMatrix * vec4( w, 1.0 ); gl_Position = projectionMatrix * mvPosition; }` : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPm; uniform float uT, uFete; uniform vec3 uBoule; ${OMBRE}
${FAISCEAU}
${genre === 'L' ? 'uniform sampler2D uLM, uLS; varying vec2 vLm;' : ''}
${genre === 'D' ? 'uniform float uVis; uniform vec3 uAmb, uBas, uBord, uLd[ 3 ], uLc[ 3 ]; uniform float uCoup, uSv, uVm;' : 'uniform sampler2D uOmb; uniform mat4 uOmbM; uniform float uOmbF; uniform vec4 uOnde;'}
${H ? `uniform sampler2D uPc, uPn, uPb; uniform vec3 uPt, uPm; uniform float uPl; uniform vec4 uPq, uPs; ${uv ? 'varying vec2 vPu;' : ''}` : ''}
vec3 eclats( vec3 p, vec3 n ) {
  if ( uFete <= 0.0 || abs( p.x ) > 11.0 || p.z > 12.0 || p.z < -12.0 || p.y > 6.6 ) return vec3( 0.0 );
  vec3 d = p - uBoule; float r = length( d ); d /= r;
  float a = atan( d.z, d.x ) * 3.8197 + uT * 0.55, b = asin( clamp( d.y, -1.0, 1.0 ) ) * 7.0; float l = floor( b );
  a = a * max( cos( ( l + 0.5 ) / 7.0 ), 0.15 ) + l * 0.37; vec2 q = fract( vec2( a, b ) ) - 0.5; float k = fract( sin( floor( a ) * 12.9898 + l * 78.233 ) * 43758.5453 );
  float g = smoothstep( 0.17, 0.10, length( q ) ) * step( 0.35, k ) * max( dot( n, -d ), 0.0 );
  return mix( vec3( 0.25, 0.95, 0.9 ), vec3( 1.0, 0.75, 0.55 ), step( 0.7, k ) ) * g * uFete * 1.3 / ( 1.0 + r * r * 0.03 );
}`);
    if (trace) f = f.replace('#include <common>', `#include <common>
varying vec2 vTr;
float hT( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float bT( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hT( i ), hT( i + vec2( 1, 0 ) ), f.x ), mix( hT( i + vec2( 0, 1 ) ), hT( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 q = vPm.xz; float n = bT( q * 3.1 ) * .5 + bT( q * 8.7 ) * .3 + bT( q * 27.0 ) * .2; diffuseColor.a *= smoothstep( 1.0, ${/^tache_(e|h)|^sang$/.test(m.name) ? '.90' : '.45'}, length( vTr ) + ( n - .35 ) * .75 ) * ${m.name === 'tache_g' ? '.55' : m.name === 'tache_r' ? '.6' : m.name === 'tache_e' ? '.5' : m.name === 'tache_h' ? '.7' : '.93'}; if ( diffuseColor.a < .01 ) discard; }`);
    // couleur, relief et usure tirés des photos
    if (H) f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 dX = dFdx( vPm ), dY = dFdy( vPm ), Ng = normalize( cross( dX, dY ) ), Tp, Bp; vec2 qP, gX, gY; float mur = 1.0 - smoothstep( 0.55, 0.8, abs( Ng.y ) );
${uv ? `qP = vPu; gX = dFdx( qP ); gY = dFdy( qP ); { vec3 a = cross( dY, Ng ), b = cross( Ng, dX ); Tp = a * gX.x + b * gY.x; Bp = a * gX.y + b * gY.y; float n = 1.0 / sqrt( max( max( dot( Tp, Tp ), dot( Bp, Bp ) ), 1e-12 ) ); Tp *= n; Bp *= n; }`
  : `if ( abs( Ng.y ) > ${genre === 'L' ? '0.72' : '0.62'} ) { Tp = vec3( 1.0, 0.0, 0.0 ); Bp = vec3( 0.0, 0.0, -sign( Ng.y ) ); } else { ${genre === 'L' ? 'Tp = normalize( vec3( Ng.z, 0.0, -Ng.x ) );' : 'Tp = abs( Ng.x ) > abs( Ng.z ) ? vec3( 0.0, 0.0, -sign( Ng.x ) ) : vec3( sign( Ng.z ), 0.0, 0.0 );'} Bp = vec3( 0.0, 1.0, 0.0 ); }
qP = vec2( dot( vPm, Tp ), dot( vPm, Bp ) ) * uPq.x; gX = vec2( dot( dX, Tp ), dot( dX, Bp ) ) * uPq.x; gY = vec2( dot( dY, Tp ), dot( dY, Bp ) ) * uPq.x;`}
vec3 phC = textureGrad( uPc, qP, gX, gY ).rgb, phN = textureGrad( uPn, qP, gX, gY ).rgb;
vec2 lM = vec2( dot( vPm, Tp ), dot( vPm, Bp ) ); vec4 b1 = texture2D( uPb, lM * 0.071 + vPm.yz * 0.013 ), b2 = texture2D( uPb, lM * 0.43 + 0.37 );
${H.anti ? `{ const mat2 ro = mat2( 0.788, 0.616, -0.616, 0.788 ); vec2 q2 = ro * qP * 0.77 + 0.31; float w = smoothstep( 0.42, 0.58, b1.g + ( b2.g - 0.5 ) * 0.5 ); vec3 c2 = textureGrad( uPc, q2, ro * gX * 0.77, ro * gY * 0.77 ).rgb, n2 = textureGrad( uPn, q2, ro * gX * 0.77, ro * gY * 0.77 ).rgb; n2.xy = ( ( n2.xy * 2.0 - 1.0 ) * ro ) * 0.5 + 0.5; phC = mix( phC, c2, w ); phN = mix( phN, n2, w ); }` : ''}
float phL = dot( phC, vec3( 0.3, 0.59, 0.11 ) ) * uPl; vec3 teinte = mix( vec3( phL ), phC * uPm, uPq.y ); teinte = mix( vec3( 1.0 ), teinte, uPq.w );
diffuseColor.rgb = ${H.garde ? 'mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.34 ) ) ), 0.12 )' : 'uPt'} * max( teinte, 0.02 );
// usure : grandes taches, coulures sur les murs, poussière au pied et sur le dessus
float sale = uPs.x, coule = texture2D( uPb, vec2( lM.x * 0.9, lM.y * 0.055 ) ).r; float pied = ( 1.0 - smoothstep( 0.0, 0.55 + b2.r * 0.5, vPm.y ) ) * mur * step( -0.2, vPm.y );
diffuseColor.rgb *= mix( 1.0, 0.72 + 0.56 * b1.r, 0.55 * sale + 0.12 ) * mix( 1.0, 0.86 + 0.28 * b2.b, 0.6 * sale + 0.1 ); diffuseColor.rgb *= 1.0 - 0.42 * sale * mur * smoothstep( 0.55, 0.85, coule ) * smoothstep( 0.35, 0.6, b1.b );
diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.45 + vec3( 0.030, 0.026, 0.020 ), pied * 0.65 * sale );
// une vraie peinture n'est jamais d'une couleur pure : on borne la saturation, puis on la délave par endroits
${unie ? `{ float hi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), lo = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ), sa = ( hi - lo ) / max( hi, 0.001 ), lu = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = mix( vec3( lu ), diffuseColor.rgb, min( 1.0, 0.70 / max( sa, 0.001 ) ) * mix( 0.80, 1.0, b1.b ) ); }` : ''}
float nu = 0.0;
${ecaille ? `{ vec4 b3 = texture2D( uPb, lM * 1.9 + 0.13 ), b4 = texture2D( uPb, lM * 6.3 + 0.71 ); float e = b3.r * 0.62 + b4.g * 0.38 + pied * 0.16 + ( b1.g - 0.5 ) * 0.34; nu = smoothstep( ${ecaille > 1 ? '0.86, 0.90' : '0.94, 0.98'}, e ); float bord = smoothstep( ${ecaille > 1 ? '0.76, 0.88' : '0.84, 0.96'}, e ) - nu; vec3 rouille = mix( vec3( 0.115, 0.042, 0.016 ), vec3( 0.055, 0.050, 0.046 ), smoothstep( 0.35, 0.65, b4.b ) ); diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - 0.30 * bord ), rouille, nu * 0.92 ); }` : ''}
// relief fin vu de près, creux assombris
vec2 relief = phN.xy * 2.0 - 1.0; float pres = smoothstep( 4.5, 0.8, length( vViewPosition ) );
if ( pres > 0.01 ) { vec2 dq = textureGrad( uPn, qP * 4.7 + 0.19, gX * 4.7, gY * 4.7 ).xy * 2.0 - 1.0; relief += dq * 0.42 * pres; float dl = dot( textureGrad( uPc, qP * 4.7 + 0.19, gX * 4.7, gY * 4.7 ).rgb, vec3( 0.3, 0.59, 0.11 ) ) * uPl; diffuseColor.rgb *= mix( 1.0, clamp( dl, 0.6, 1.4 ), 0.22 * pres * uPq.w ); }
float creux = clamp( length( relief ) * uPq.z, 0.0, 1.0 ); diffuseColor.rgb *= 1.0 - 0.34 * creux * creux;
float eauS = 0.0; ${H.flaque ? 'if ( Ng.y > 0.9 && uPluie > 0.0 ) { eauS = smoothstep( 0.60, 0.72, b1.a * 0.8 + b2.a * 0.2 - ( phL - 1.0 ) * 0.10 ) * uPs.z * uPluie; diffuseColor.rgb *= 1.0 - 0.52 * eauS; }' : ''}`).replace('uniform vec4 uPq, uPs;', 'uniform vec4 uPq, uPs; uniform float uPluie;')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; { float x = phN.b / max( uPs.w, 0.05 ); roughnessFactor = clamp( mix( roughness, ${/^ph_/.test(m.name) ? 'phN.b' : 'roughness * x'}, uPs.y ) + ( b2.g - 0.5 ) * 0.16 * sale + pied * 0.15, 0.06, 1.0 ); roughnessFactor = mix( roughnessFactor, 0.78, nu ); roughnessFactor = mix( roughnessFactor, 0.05, eauS ); }`)
      .replace('#include <normal_fragment_maps>', `{ vec2 d = relief * uPq.z * ( 1.0 - 0.95 * eauS ); vec3 w = inverseTransformDirection( normal, viewMatrix ); normal = normalize( ( viewMatrix * vec4( normalize( w + Tp * d.x + Bp * d.y ), 0.0 ) ).xyz ); }`);
    // trame du tissu, vue de près seulement (peau et métal exclus par leur rugosité)
    if (genre === 'D' && /_(corps|bras)$/.test(m.name) && m.normalMap) { s.uniforms.uTis = { value: trame() }; f = f.replace('void main() {', 'uniform sampler2D uTis;\nvoid main() {').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float kt = smoothstep( 0.68, 0.80, roughnessFactor ) * smoothstep( 3.5, 0.6, length( vViewPosition ) ) * ( 1.0 - metalnessFactor ); if ( kt > 0.01 ) { vec2 dt = texture2D( uTis, vNormalMapUv * 34.0 ).xy * 2.0 - 1.0; normal = normalize( normal + tbn * vec3( dt * 0.55 * kt, 0.0 ) ); } }`); }
    if (eau) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec2 p = vPm.xz; float t = uT; vec2 d = vec2( sin( p.x * 5.1 + t * 1.3 + sin( p.y * 3.7 + t ) ) + 0.6 * sin( p.y * 11.0 - t * 2.1 + p.x * 4.0 ), cos( p.y * 4.7 - t * 1.1 + sin( p.x * 4.3 - t ) ) + 0.6 * cos( p.x * 12.0 + t * 1.9 ) ) * 0.045; normal = normalize( normal + ( viewMatrix * vec4( d.x, 0.0, d.y, 0.0 ) ).xyz ); }`);
    f = f.replace('#include <lights_fragment_maps>', `
vec3 Nm = inverseTransformDirection( normal, viewMatrix ), Nb = inverseTransformDirection( nonPerturbedNormal, viewMatrix );
${genre === 'L' ? `vec3 cuit = texture2D( uLM, vLm ).rgb; cuit *= cuit * ${PORTEE.toFixed(1)}; float jour = texture2D( uLS, vLm ).r;` : genre === 'V' ? `vec3 cuit = vColor.rgb * vColor.rgb * ${PORTEE.toFixed(1)}; float jour = vColor.a;` : `vec3 cuit = mix( uBas, uAmb, 0.5 + 0.5 * Nm.y ) * ( 1.0 + 0.95 * uVm ); float jour = uSv;
for ( int i = 0; i < 3; i ++ ) { directLight.direction = normalize( ( viewMatrix * vec4( uLd[ i ], 0.0 ) ).xyz ); directLight.color = uLc[ i ] * PI; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`}
${carte ? `{ vec3 Lc = normalize( vec3( 0.32, 0.78, 0.38 ) + Nb * 0.35 ); cuit *= clamp( 1.0 + 0.95 * ( dot( Nm, Lc ) - dot( Nb, Lc ) ), 0.35, 1.7 ); }` : ''}
// cour à ciel ouvert, en version jour : lumière douce d'un ciel couvert, plus faible au pied des murs
if ( uCour.y > 0.0 ) { float dC = ${genre === 'D' ? 'mix( step( vPm.x, uCour.x ), uCour.w, step( 0.5, uVm ) )' : 'step( vPm.x, uCour.x )'}, mC = min( min( uCour.x - vPm.x, vPm.x + 34.0 ), min( vPm.z + 15.0, 12.0 - vPm.z ) ), oC = mix( 0.52, 1.0, clamp( max( mC * 0.22, vPm.y / 7.0 ), 0.0, 1.0 ) ); cuit = mix( cuit, cuit * 0.6 + uCour.y * oC * vec3( 0.86, 0.95, 1.06 ) * ( Nm.y > 0.0 ? 0.50 + 0.50 * Nm.y : 0.50 + 0.36 * Nm.y ), dC ); }
// soleil direct
if ( uSl.r > 0.0 ) { float nl = dot( Nb, uSd ), sv = jour; ${feuille ? 'nl = abs( nl );' : ''}
  if ( nl > 0.0 ) { float loin = ${dy ? '1.0' : 'max( abs( vPm.x - uSc.x ), abs( vPm.z - uSc.y ) ) / uSc.z'}; if ( loin < 1.0 ) { float h = bruitP( gl_FragCoord.xy ) * 6.2832; vec3 p = vPm + Nb * ( 0.025 + 0.05 * ( 1.0 - nl ) ); float a = tamis( uSs, uSsM, p, 0.0016, ${genre === 'D' ? '0.0009' : '0.0006'}, h ); if ( a > 0.0 && uSc.w > 0.0${genre === 'D' ? ' && uVm < 0.5' : ''} ) a = min( a, tamis( uSm, uSmM, p${genre === 'D' ? ' + Nb * 0.02' : ''}, 0.0014, 0.0008, h ) ); sv = mix( a, jour, smoothstep( 0.84, 1.0, loin ) ); }
    if ( sv > 0.0 ) { directLight.direction = normalize( ( viewMatrix * vec4( uSd, 0.0 ) ).xyz ); directLight.color = uSl * PI * sv; directLight.visible = true; ${feuille ? 'reflectedLight.directDiffuse += uSl * sv * diffuseColor.rgb * vec3( 1.0, 1.25, 0.35 ) * 0.45;' : ''} RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } } }
${genre === 'D' ? '' : `if ( uOmbF > 0.0 ) { vec4 qo = uOmbM * vec4( vPm, 1.0 ); vec2 uo = qo.xy * 0.5 + 0.5; float so = 0.0, ho = bruitP( gl_FragCoord.xy ) * 6.2832; for ( int i = 0; i < 8; i ++ ) { float wo = float( i ) * 2.4 + ho, ro = sqrt( ( float( i ) + 0.5 ) / 8.0 ) * 0.0046; float yo = textureLod( uOmb, uo + vec2( cos( wo ), sin( wo ) ) * ro, 0.0 ).r - 10.0 - vPm.y; so += step( 0.04, yo ) * smoothstep( 2.5, 0.4, yo ); } cuit *= 1.0 - ( uSl.r > 0.0 ? 0.5 : 0.72 ) * so / 8.0 * smoothstep( 0.1, 0.8, Nb.y ) * uOmbF; }`}
// nuit : il ne reste que les lampes chaudes de la map et un fond de lune
if ( uNuit > 0.0 ) { ${genre === 'D' ? '' : 'float hC = max( cuit.r, 0.001 ), chaud = clamp( ( cuit.r - cuit.b ) / hC * 1.5 - 0.42, 0.0, 1.0 ); cuit = mix( cuit, cuit * mix( vec3( 0.170, 0.198, 0.250 ), vec3( 0.62, 0.48, 0.34 ), chaud * ( 1.0 - 0.75 * jour ) ), uNuit );'} }
if ( uLp.w > 0.0 ) {
  vec3 vL = uLp.xyz - vPm; float dL = length( vL ); vL /= dL;
  ${genre === 'D' ? 'if ( uVm < 0.5 ) ' : ''}{ float eL = uLp.w * faisceau( dot( -vL, uLpD ) ) / ( 1.0 + dL * dL * 0.030 ); if ( eL > 0.002 ) { directLight.direction = normalize( ( viewMatrix * vec4( vL, 0.0 ) ).xyz ); directLight.color = vec3( 1.0, 0.965, 0.90 ) * eL * PI; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }
  // rebond : la tache de lumière éclaire à son tour ce qui l'entoure
  ${genre === 'D' ? 'cuit += vec3( 1.0, 0.95, 0.87 ) * uLpH.w * mix( 1.0, 0.55, uVm ) / ( 1.0 + ( uVm > 0.5 ? dot( uLpH.xyz - uLp.xyz, uLpH.xyz - uLp.xyz ) : dot( uLpH.xyz - vPm, uLpH.xyz - vPm ) ) * 0.35 );' : 'vec3 vH = uLpH.xyz - vPm; float qH = dot( vH, vH ); cuit += vec3( 1.0, 0.95, 0.87 ) * uLpH.w * ( 0.35 + 0.65 * max( dot( Nm, vH / sqrt( qH + 0.01 ) ), 0.0 ) ) / ( 1.0 + qH * 0.35 );'}
}
cuit += eclats( vPm, Nm );
irradiance += cuit * PI;
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( dot( cuit${genre === 'D' ? ' + ( uLc[ 0 ] + uLc[ 1 ] ) * 0.35' : ''}, vec3( 0.4 ) ) * 2.2 + 0.12, 0.0, 1.3 )${genre === 'D' ? ' * ( 1.0 + 0.45 * uVm )' : ''};${genre === 'D' ? '\n  radiance = mix( vec3( dot( radiance, vec3( 0.3, 0.59, 0.11 ) ) ), radiance, 0.42 );' : ''}
#endif`);
    // armes et persos : éclats bornés et moins colorés, l'acier ne devient ni violet ni blanc
    if (genre === 'D') f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 e = reflectedLight.directSpecular; float l = dot( e, vec3( 0.3, 0.59, 0.11 ) ); e = mix( vec3( l ), e, 0.5 ); reflectedLight.directSpecular = e / ( 1.0 + l * mix( 0.45, 0.9, uVm ) ); }');
    if (carte) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( uNuit > 0.0 ) { float hE = max( totalEmissiveRadiance.r, max( totalEmissiveRadiance.g, totalEmissiveRadiance.b ) ), bE = min( totalEmissiveRadiance.r, min( totalEmissiveRadiance.g, totalEmissiveRadiance.b ) ); totalEmissiveRadiance *= mix( 0.07, 0.55, smoothstep( 0.22, 0.62, ( hE - bE ) / max( hE, 0.001 ) ) ); }');
    if (genre === 'V') f = f.replace('#include <color_fragment>', '');
    if (genre === 'D') f = f.replace('#include <opaque_fragment>', `if ( uVis > 0.0 ) { float dV = length( vViewPosition ), kV = mix( 0.35, 1.0, smoothstep( 4.0, 26.0, dV ) ) * uVis; vec3 teV = max( diffuseColor.rgb, vec3( 0.13, 0.13, 0.125 ) ); outgoingLight += teV * kV * mix( 0.30, 0.16, uNuit ) * ( 0.62 + 0.38 * saturate( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).y * nonPerturbedNormal.y * 0.5 + 0.5 ) ); }
outgoingLight += uBord * mix( 0.10, 1.0, smoothstep( 2.5, 15.0, length( vViewPosition ) ) ) * pow( 1.0 - saturate( dot( nonPerturbedNormal, normalize( vViewPosition ) ) ), 3.4 ) + vec3( 0.9, 0.25, 0.12 ) * uCoup;\n#include <opaque_fragment>`);
    if (carte) f = f.replace('#include <opaque_fragment>', `if ( uOnde.x > 0.0 ) { float kO = smoothstep( 0.0, 12.0, uOnde.x - distance( vPm.xz, uOnde.yz ) ), bO = 0.5 + 0.5 * sin( vPm.x * 1.9 + 2.3 * sin( vPm.z * 1.3 + vPm.y * 2.1 ) ) * sin( vPm.z * 2.7 + 1.9 * sin( vPm.x * 1.1 - vPm.y * 1.7 ) ) * cos( vPm.y * 3.1 + 1.4 * sin( vPm.x * 4.3 + vPm.z * 3.7 ) ); outgoingLight = mix( outgoingLight, outgoingLight * 0.10 + vec3( 0.012, 0.010, 0.009 ) + vec3( 3.4, 0.80, 0.12 ) * pow( bO, 7.0 ) * uOnde.w, kO ); }\n#include <opaque_fragment>`);
    // alpha des surfaces pleines : ce qu'elles reflètent (1 = lisse et mouillé, 0 = mat)
    if (!m.transparent) f = f.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = ${mat || genre === 'D' ? '0.0' : 'clamp( 1.22 - roughnessFactor * 1.55, 0.0, 1.0 )'};`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => ['on14', trace ? m.name : 0, ecaille, unie, genre, /_(corps|bras)$/.test(m.name) ? 1 : 0, mat, feuille, eau, dy ? 1 : 0, H ? [H.uv, H.anti, H.flaque > 0, !!H.garde, /^ph_/.test(m.name)].join('') : ''].join('-'); m.needsUpdate = true; return m;
}
let tis; const trame = () => tis ??= (() => { const t = new THREE.TextureLoader().load('./assets/matieres/fabric_pattern_07_n.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
export const ambiance = vue => ({ uAmb: { value: new THREE.Color(.1, .1, .1) }, uBas: { value: new THREE.Color(.03, .03, .03) }, uSv: { value: 0 }, uVm: { value: vue ? 1 : 0 }, uLd: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 1, 0)) }, uLc: { value: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)) }, uBord: { value: new THREE.Color(0, 0, 0) }, uVis: { value: 0 }, uCoup: { value: 0 } });

// ---------------------------------------------------------------- soleil
// deux cartes d'ombre vues du soleil : le décor (redessiné quand on avance) et les persos (à chaque image)
export class Soleil {
  constructor() {
    const rt = (n) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(n, n, { depthTexture: d, generateMipmaps: false }); };
    this.fixe = rt(2560); this.mobile = rt(1536); this.R = 34; this.Rm = 21; const cam = (r, c) => { const o = new THREE.OrthographicCamera(-r, r, r, -r, 1, 150); o.layers.set(c); return o; };
    this.cf = cam(this.R, 0); this.cm = cam(this.Rm, 1); this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.actif = false; this.force = true; this.c = new THREE.Vector3(1e9, 0, 0); this._v = new THREE.Vector3(); this.noir = new THREE.Color(0);
    commun.uSs.value = this.fixe.depthTexture; commun.uSm.value = this.mobile.depthTexture;
  }
  preparer(r) { for (const c of [this.fixe, this.mobile]) { r.initRenderTarget(c); r.setRenderTarget(c); r.clear(true, true, false); } r.setRenderTarget(null); }
  regler(X) { this.actif = !!X?.direct; this.d = X ? new THREE.Vector3(...X.soleil).normalize() : null; if (this.actif) { commun.uSd.value.copy(this.d); commun.uSl.value.set(...X.lumiere); } else commun.uSl.value.set(0, 0, 0); this.c.x = 1e9; }
  viser(cam, x, y, z, r, n) { // recentrage par pas d'un texel : les bords d'ombre ne scintillent pas
    cam.position.set(x, y, z).addScaledVector(this.d, 75); cam.up.set(0, 1, 0); cam.lookAt(x, y, z); cam.updateMatrixWorld(); const p = this._v.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse), t = 2 * r / n, dx = p.x - Math.round(p.x / t) * t, dy = p.y - Math.round(p.y / t) * t, e = cam.matrixWorld.elements; cam.position.x += e[0] * dx + e[4] * dy; cam.position.y += e[1] * dx + e[5] * dy; cam.position.z += e[2] * dx + e[6] * dy; cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
  }
  passe(r, scene, cam, cible) { const f = scene.background, g = scene.overrideMaterial, e = scene.fog, a = r.autoClear; scene.background = null; scene.fog = null; scene.overrideMaterial = this.mat; r.autoClear = true; r.setRenderTarget(cible); r.clear(true, true, false); r.render(scene, cam); r.setRenderTarget(null); scene.background = f; scene.fog = e; scene.overrideMaterial = g; r.autoClear = a; }
  // feuillage découpé : ombres ajourées, une passe par texture de feuille
  feuillage(map) { const F = new Map(); map.traverse(o => { if (o.isMesh && o.visible && o.material.alphaTest > 0 && o.material.map) { const m = o.material; if (!F.has(m)) F.set(m, []); F.get(m).push(o); } }); return F; }
  ajourer(r, scene, map, F) {
    const v = []; map.traverse(o => { if (o.isMesh && o.visible) { v.push(o); o.visible = false; } }); const f = scene.background, e = scene.fog, a = r.autoClear; scene.background = null; scene.fog = null; r.autoClear = false; r.setRenderTarget(this.fixe);
    for (const [m, L] of F) { const d = m.userData.ombre ??= new THREE.MeshBasicMaterial({ map: m.map, alphaTest: .45, colorWrite: false, side: THREE.DoubleSide }); for (const o of L) o.visible = true; scene.overrideMaterial = d; r.render(scene, this.cf); for (const o of L) o.visible = false; }
    scene.overrideMaterial = null; r.setRenderTarget(null); scene.background = f; scene.fog = e; r.autoClear = a; for (const o of v) o.visible = true;
  }
  rendre(r, scene, map, oeil, persos) {
    if (!this.actif) return; commun.uSc.value.w = persos ? 1 : 0;
    if (Math.hypot(oeil.x - this.c.x, oeil.z - this.c.z) > 5) {
      this.c.copy(oeil); const caches = []; this.viser(this.cf, oeil.x, 0, oeil.z, this.R, 2560); for (const o of scene.children) if (o !== map && o.visible) { caches.push(o); o.visible = false; } map.traverse(o => { if (o.isMesh && o.visible && (o.material.transparent || o.name === 'faisceau' || o.userData.sansOmbre)) { caches.push(o); o.visible = false; } });
      const F = this.feuillage(map); for (const [, L] of F) for (const o of L) { caches.push(o); o.visible = false; } this.passe(r, scene, this.cf, this.fixe); if (F.size) this.ajourer(r, scene, map, F); for (const o of caches) o.visible = true; commun.uSsM.value.multiplyMatrices(this.cf.projectionMatrix, this.cf.matrixWorldInverse); commun.uSc.value.set(oeil.x, oeil.z, this.R * .8, commun.uSc.value.w);
    }
    if (persos) { this.viser(this.cm, oeil.x, oeil.y - 1.6, oeil.z, this.Rm, 1536); this.passe(r, scene, this.cm, this.mobile); commun.uSmM.value.multiplyMatrices(this.cm.projectionMatrix, this.cm.matrixWorldInverse); }
  }
}
