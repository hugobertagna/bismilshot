// De quoi est fait chaque endroit de la map : sert aux impacts, aux pas et aux douilles.
const PAS = .5, CL = [['verre', /verre|miroir|vitre|glass/], ['herbe', /herbe|grass|feuille/], ['terre', /terre|gravier/], ['tissu', /moquette|tapis|tissu|toile|rideau|cuir|velours|carpet|fabric|leather|feutre|mousse|siege/], ['bois', /bois|ecorce|carton|papier|wood|plywood|palette/], ['metal', /metal|tole|alu|inox|laiton|cuivre|bronze|grille|peinture|shutter|fuselage|avion|larme|acier|blue_metal|box_profile/], ['brique', /brique|brick/], ['platre', /platre|enduit|plaster/], ['carrelage', /carreau|faience|marbre|terrazzo|granite|tile|porcelaine/], ['beton', /./]];
const classe = n => CL.findIndex(([, r]) => r.test(n)), cle = (x, y, z) => ((x + 2048) * 4096 + (z + 2048)) * 256 + (y + 64);
export class Surfaces {
  // limites : zone jouable [x min, x max, z min, z max] ; le paysage au-delà ne compte pas
  constructor(sc, limites) {
    // table compacte : clé, matière et aire par case de 50 cm, sans créer d'objet (des millions de points sur les grandes maps)
    this.vider(1 << 18); const [x0, x1, z0, z1] = limites ? [limites[0] - 15, limites[1] + 15, limites[2] - 15, limites[3] + 15] : [-1e9, 1e9, -1e9, 1e9]; const noms = new Map(); sc.updateMatrixWorld(true);
    sc.traverse(o => {
      if (!o.isMesh || !o.geometry.index) return; const n = o.material.name.split('.')[0]; if (/^(neon|led_|faisceau|voyant|etiq|sortie)/.test(n)) return; let c = noms.get(n); if (c === undefined) noms.set(n, c = classe(n)); const p = o.geometry.attributes.position, I = o.geometry.index.array, e = o.matrixWorld.elements, L = I.length > 60000 ? 3 : 1;
      const m = p.count, X = new Float64Array(m), Y = new Float64Array(m), Z = new Float64Array(m); for (let i = 0; i < m; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); X[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; Y[i] = e[1] * x + e[5] * y + e[9] * z + e[13]; Z[i] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      for (let i = 0; i < I.length; i += 3 * L) {
        const a = I[i], b = I[i + 1], d = I[i + 2]; if (Math.max(X[a], X[b], X[d]) < x0 || Math.min(X[a], X[b], X[d]) > x1 || Math.max(Z[a], Z[b], Z[d]) < z0 || Math.min(Z[a], Z[b], Z[d]) > z1) continue; const ax = X[a], ay = Y[a], az = Z[a], ux = X[b] - ax, uy = Y[b] - ay, uz = Z[b] - az, vx = X[d] - ax, vy = Y[d] - ay, vz = Z[d] - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, ar = Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
        if (ar < 1e-4) continue; const lu = Math.sqrt(ux * ux + uy * uy + uz * uz), lv = Math.sqrt(vx * vx + vy * vy + vz * vz); if (lu < .5 && lv < .5) { this.poser((ax + X[b] + X[d]) / 3, (ay + Y[b] + Y[d]) / 3, (az + Z[b] + Z[d]) / 3, c, ar); continue; } const nu = Math.min(260, Math.ceil(lu / .42)), nv = Math.min(260, Math.ceil(lv / .42)), k = ar / (nu * nv) * 2;
        for (let s = 0; s < nu; s++) { const x = (s + .33) / nu; for (let t = 0; t < nv; t++) { const y = (t + .33) / nv; if (x + y > 1) break; const px = ax + ux * x + vx * y, pz = az + uz * x + vz * y; if (px < x0 || px > x1 || pz < z0 || pz > z1) continue; this.poser(px, ay + uy * x + vy * y, pz, c, k); } }
      }
    });
  }
  vider(n) { this.m = n - 1; this.n = 0; this.K = new Uint32Array(n); this.C = new Uint8Array(n); this.A = new Float64Array(n); }
  // case de la clé k, ou la première libre (matière 0 : case vide)
  place(k) { let h = Math.imul(k ^ k >>> 15, 0x9e3779b1), i = (h ^ h >>> 15) & this.m; while (this.C[i] && this.K[i] !== k) i = i + 1 & this.m; return i; }
  poser(x, y, z, c, a) {
    const k = cle(Math.floor(x / PAS), Math.floor(y / PAS), Math.floor(z / PAS)) >>> 0, i = this.place(k); if (!this.C[i]) { this.K[i] = k; this.C[i] = c + 1; this.A[i] = a; if (++this.n > this.m * .6) this.grandir(); } else if (this.C[i] === c + 1) this.A[i] += a; else if (a > this.A[i]) { this.C[i] = c + 1; this.A[i] = a; }
  }
  grandir() { const { K, C, A } = this, n = this.n; this.vider(K.length * 2); this.n = n; for (let i = 0; i < K.length; i++) if (C[i]) { const j = this.place(K[i]); this.K[j] = K[i]; this.C[j] = C[i]; this.A[j] = A[i]; } }
  // matière au point p ; n : normale de la face touchée
  lire(p, n) {
    const v = (d) => { const x = p.x - (n?.x || 0) * d, y = p.y - (n?.y || 0) * d, z = p.z - (n?.z || 0) * d; return this.C[this.place(cle(Math.floor(x / PAS), Math.floor(y / PAS), Math.floor(z / PAS)) >>> 0)]; }; let m = v(.03) || v(-.05) || v(.2) || v(-.25); return CL[m - 1]?.[0] || 'beton';
  }
}
export const SOLS = { verre: 'carrelage', tissu: 'moquette', brique: 'beton', platre: 'beton', terre: 'gravier' }; export const IMPACTS = { herbe: 'terre', carrelage: 'beton', brique: 'beton', platre: 'beton', tissu: 'bois' };
