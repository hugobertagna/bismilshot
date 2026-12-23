// Matières photo partagées par toutes les maps : quelle photo habille quelle surface, à quelle échelle, et avec quelle usure.
import * as THREE from 'three';
const D = './assets/matieres/';
// t photo · m taille réelle d'un carreau (m) · photo : couleurs de la photo (sinon la teinte de la map) · g gain · c part de couleur gardée · k relief · r force de la rugosité photo
// a casse la répétition · s salissure · f flaques (dehors) · x contraste
const T = {
  asphalte: { t: 'asphalt_02', photo: 1, g: .92, k: .9, a: 1, s: .5, f: 1 }, pave: { t: 'cobblestone_floor_08', photo: 1, g: .62, k: 1.1, a: 1, s: .5, f: .7 }, trottoir: { t: 'concrete_pavement', photo: 1, g: .95, c: .45, k: .8, s: .6, f: .35 },
  herbe: { t: 'sparse_grass', photo: 1, g: 1.35, c: .85, k: 1.2, a: 1, s: .3 }, terre: { t: 'sparse_grass', k: 1, a: 1, s: .2 }, ecorce: { t: 'plastered_wall', m: .5, k: 2.4, s: .3, x: 1.4 },
  brique_r: { t: 'red_brick_03', photo: 1, g: 1.05, k: 1, s: .8 }, brique: { t: 'factory_brick', photo: 1, g: .62, c: .7, k: 1, s: .5 }, pierre: { t: 'white_plaster_02', m: 1.4, k: .8, s: .8 },
  tuile: { t: 'clay_roof_tiles_02', photo: 1, g: 1.15, c: .75, k: 1.3, s: .8 }, sac_jute: { t: 'fabric_pattern_07', m: .25, k: 1, s: .8 }, gravats: { t: 'plastered_wall', m: .6, k: 1.6, s: .8, x: 1.2 },
  beton: { t: 'concrete_floor_worn_001', photo: 1, g: 1.5, k: .8, a: 1, s: .6 }, platre: { t: 'painted_plaster_wall', k: .7, s: .5 }, carreau: { t: 'granite_tile', k: .5, s: .4 },
  enduit: { t: 'plastered_wall', k: .8, s: 1, x: 1.2 }, bois_clair: { t: 'plywood', m: .9, photo: 1, g: 1.1, k: .7, s: .4 }, bois_brun: { t: 'wood_floor_deck', m: 1.4, c: .3, k: .7, s: .5 }, bois_: { t: 'plywood', m: .8, c: .06, k: 1.1, s: .8, x: .8 }, bois: { t: 'wood_floor_deck', photo: 1, g: 1.35, c: .55, k: .8, s: .5 },
  toile: { t: 'fabric_pattern_07', m: .3, k: .7, s: .7 }, tissu: { t: 'fabric_pattern_07', m: .22, k: .9, s: .4 }, rideau: { t: 'fabric_pattern_07', m: .3, k: .7, s: .3 }, velours: { t: 'fabric_pattern_07', m: .2, k: .5, s: .3 }, feutre: { t: 'fabric_pattern_07', m: .12, k: .5, s: .3 }, moquette: { t: 'dirty_carpet', k: .9, a: 1, s: .5, x: .7 }, mousse: { t: 'plastered_wall', m: .4, k: 1.4, s: .2 },
  cuir: { t: 'fabric_leather_02', m: .7, k: .8, s: .4, x: 1.2 }, carton: { t: 'plywood', m: .7, c: .05, k: .35, s: .7, x: .7 }, caoutchouc: { t: 'rubber_tiles', m: 1.1, k: .8, s: .8 },
  tole: { t: 'blue_metal_plate', m: 2.2, k: 1.2, s: 1.1, x: 1.3 }, peinture: { t: 'blue_metal_plate', m: 3.1, k: .35, s: .7, x: .5, r: .6 }, metal: { t: 'blue_metal_plate', m: 1.3, k: .7, s: .7, r: .8 }, grille: { t: 'blue_metal_plate', m: .8, k: .8, s: .6 }, bronze: { t: 'blue_metal_plate', m: .9, k: .8, s: .9 },
  alu: { t: 'concrete_floor_worn_001', m: .9, k: .22, s: .4, r: .5, x: .5 }, inox: { t: 'concrete_floor_worn_001', m: .7, k: .12, s: .35, r: .4, x: .4 }, laiton: { t: 'concrete_floor_worn_001', m: .6, k: .2, s: .6, r: .5, x: .6 }, cuivre: { t: 'concrete_floor_worn_001', m: .6, k: .2, s: .6, r: .5, x: .6 },
  // Quai 13 : un sol par pièce, bacs acier, béton banché, peinture usée
  sol_halle: { t: 'concrete_floor_painted', photo: 1, g: 1.5, k: .8, a: 1, s: .5, x: .45 }, sol_entrepot: { t: 'concrete_floor_worn_001', photo: 1, g: 1.45, k: .9, a: 1, s: .8 }, sol_gres: { t: 'large_grey_tiles', photo: 1, g: .8, k: .9, s: .9 }, sol_lino: { t: 'terrazzo_tiles', m: 1.6, c: .25, k: .6, s: .8, r: .8 }, sol_chauffe: { t: 'concrete_floor_worn_001', m: 2.4, c: .5, k: 1.2, a: 1, s: 1.2, x: 1.3 }, sol_bureau: { t: 'wood_floor_deck', c: .18, k: .9, s: 1, x: .9 }, sol_quai: { t: 'concrete_pavement', photo: 1, g: .72, c: .5, k: 1, a: 1, s: .9, f: .8 },
  mur_beton: { t: 'concrete_wall_008', photo: 1, g: .85, c: .6, k: 1, s: 1 }, bac_: { t: 'box_profile_metal_sheet', c: .12, k: 1.3, s: 1.2, x: 1.2 }, poutre: { t: 'blue_metal_plate', m: 1.6, c: .15, k: .8, s: 1.1, x: 1.3 }, zinc: { t: 'concrete_floor_worn_001', m: .8, k: .3, s: .7, r: .7, x: .7 }, coque: { t: 'blue_metal_plate', m: 3.4, c: .25, k: 1, s: 1.2, x: 1.5 },
  tache_e: { t: 'concrete_floor_worn_001', c: .1, k: .35, s: .2, r: .22, x: .7 }, ligne_: { t: 'concrete_floor_worn_001', m: 1.4, c: .1, k: .8, s: 1.3, x: 1.8 }, tache_r: { t: 'plastered_wall', m: .9, k: .5, s: 1, x: 1.5 }, soubass: { t: 'painted_plaster_wall', m: 1.6, c: .1, k: .9, s: 1.2, x: 1.4 }, faience_b: { t: 'large_grey_tiles', m: 1, c: .1, k: .8, s: .8, r: .4 }, carte_m: { t: 'plastered_wall', m: .5, k: .3, s: 1, x: 1.6 },
  marbre: { t: 'terrazzo_tiles', m: 1.2, k: .2, s: .2, r: .3, x: .5 }, plast: { t: 'plastered_wall', m: .35, k: .28, s: .6, r: .35, x: .25 }, blanc: { t: 'plastered_wall', m: .4, k: .2, s: .7, r: .3, x: .2 }, papier: { t: 'plastered_wall', m: .3, k: .3, s: .3, x: .3 }, porcelaine: { t: 'plastered_wall', m: .6, k: .05, s: .3, r: .2, x: .1 },
};
const COULEURS = /^(rouge|vert|bleu|jaune|orange)$/, CLES = Object.keys(T).sort((a, b) => b.length - a.length);
// photos posées par leur propre nom : ph_<photo>[.variante]
const PH = { asphalt_02: { a: 1, s: .5, f: 1 }, asphalt_04: { a: 1, s: .6, f: .8 }, asphalt_track: { a: 1, s: .5, f: .8 }, clean_asphalt: { a: 1, s: .7, f: .9 }, aerial_asphalt_01: { s: .4, f: .7 }, leafy_grass: { a: 1, k: 1.2 }, sparse_grass: { a: 1, k: 1.2, g: 1.3 }, dirty_carpet: { k: .9, s: .4 }, terrazzo_tiles: { s: .3 }, concrete_floor_worn_001: { a: 1, s: .6 }, painted_metal_shutter: { s: .8 }, box_profile_metal_sheet: { s: .9 } };
let F = null; const tx = new THREE.TextureLoader(), cache = new Map(), attente = [];
export async function chargerMatieres() { F ??= await fetch(D + 'matieres.json').then(r => r.json()); return F; }
export function regle(nom) {
  const n = nom.replace(/^ph_/, ''), id = n.split('.')[0]; if (nom.startsWith('ph_') && F?.[id]) return { t: id, photo: 1, uv: 1, k: 1, s: .5, ...PH[id] };
  if (COULEURS.test(nom)) return T.plast; const k = CLES.find(c => nom.startsWith(c)); return k ? T[k] : null;
}
export function photo(id, s, an) {
  const k = id + s; if (cache.has(k)) return cache.get(k); let ok; const p = new Promise(r => { ok = r; }); attente.push(p);
  const t = tx.load(`${D}${id}${s}.webp`, ok, undefined, ok); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; t.colorSpace = s === '_c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; cache.set(k, t); return t;
}
export const pretes = () => Promise.all(attente.splice(0));
// libère les photos que la nouvelle map n'utilise pas
export function trier(gardees) { for (const [k, t] of cache) if (!gardees.has(t)) { t.dispose(); cache.delete(k); } }
// bruit doux raccordable, 4 canaux : taches, traces d'usure, flaques
let br; export function bruit() {
  if (br) return br; const N = 256, d = new Uint8Array(N * N * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) { const a = new Float32Array(N * N); let am = 1, tot = 0; for (let o = 0; o < 6; o++) { const n = 4 << o, g = Float32Array.from({ length: n * n }, r), q = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, f = q(u - i), h = q(v - j), i1 = (i + 1) % n, j1 = (j + 1) % n; a[y * N + x] += am * ((g[j * n + i] * (1 - f) + g[j * n + i1] * f) * (1 - h) + (g[j1 * n + i] * (1 - f) + g[j1 * n + i1] * f) * h); } tot += am; am *= .56; } for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.max(0, Math.min(255, ((a[i] / tot - .5) * 2.1 + .5) * 255)); }
  br = new THREE.DataTexture(d, N, N); br.wrapS = br.wrapT = THREE.RepeatWrapping; br.magFilter = THREE.LinearFilter; br.minFilter = THREE.LinearMipmapLinearFilter; br.generateMipmaps = true; br.needsUpdate = true; return br;
}
// réglages d'une surface pour le shader
export function habit(m, an) {
  const q = regle(m.name); if (!q || !F?.[q.t] || m.transparent) return null; const f = F[q.t], moy = f.moy, l = moy[0] * .3 + moy[1] * .59 + moy[2] * .11, g = q.g ?? 1, garde = m.map && !q.photo ? m.map : null, tn = q.uv && m.color ? m.color : null;
  // une ancienne texture de couleur garde ses taches ; sinon on prend la teinte unie de la map
  const teinte = q.photo ? new THREE.Vector3(...moy.map((v, i) => v * g * (q.uv && tn ? [tn.r, tn.g, tn.b][i] : 1))) : new THREE.Vector3(m.color.r, m.color.g, m.color.b);
  return { c: photo(q.t, '_c', an), n: photo(q.t, '_n', an), garde, uv: !!q.uv, anti: !!q.a, flaque: q.f || 0, u: { uPc: { value: photo(q.t, '_c', an) }, uPn: { value: photo(q.t, '_n', an) }, uPb: { value: bruit() }, uPt: { value: teinte }, uPm: { value: new THREE.Vector3(...moy.map(v => 1 / Math.max(v, .004))) }, uPl: { value: 1 / l }, uPq: { value: new THREE.Vector4(1 / (q.m || f.m), q.photo ? q.c ?? 1 : q.c ?? .12, q.k ?? 1, q.x ?? 1) }, uPs: { value: new THREE.Vector4(q.s ?? .5, q.r ?? 1, q.f || 0, f.r) } } };
}
