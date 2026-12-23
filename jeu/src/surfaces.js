// De quoi est fait chaque endroit de la map : sert aux impacts, aux pas et aux douilles.
const PAS = .5, CL = [['verre', /verre|miroir|vitre|glass/], ['herbe', /herbe|grass|feuille/], ['terre', /terre|gravier/], ['tissu', /moquette|tapis|tissu|toile|rideau|cuir|velours|carpet|fabric|leather|feutre|mousse|siege/], ['bois', /bois|ecorce|carton|papier|wood|plywood|palette/], ['metal', /metal|tole|alu|inox|laiton|cuivre|bronze|grille|peinture|shutter|fuselage|avion|larme|acier|blue_metal|box_profile/], ['brique', /brique|brick/], ['platre', /platre|enduit|plaster/], ['carrelage', /carreau|faience|marbre|terrazzo|granite|tile|porcelaine/], ['beton', /./]];
const classe = n => CL.findIndex(([, r]) => r.test(n)), cle = (x, y, z) => ((x + 2048) * 4096 + (z + 2048)) * 256 + (y + 64);
export class Surfaces {
  constructor(sc) {
    const G = this.g = new Map(), noms = new Map(); sc.updateMatrixWorld(true);
    const poser = (x, y, z, c, a) => { const k = cle(Math.floor(x / PAS), Math.floor(y / PAS), Math.floor(z / PAS)), v = G.get(k); if (!v) G.set(k, [c, a]); else if (v[0] === c) v[1] += a; else if (a > v[1]) { v[0] = c; v[1] = a; } };
    sc.traverse(o => {
      if (!o.isMesh || !o.geometry.index) return; const n = o.material.name.split('.')[0]; if (/^(neon|led_|faisceau|voyant|etiq|sortie)/.test(n)) return; let c = noms.get(n); if (c === undefined) noms.set(n, c = classe(n)); const p = o.geometry.attributes.position, I = o.geometry.index.array, e = o.matrixWorld.elements, L = I.length > 60000 ? 3 : 1;
      const q = i => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
      for (let i = 0; i < I.length; i += 3) {
        if (L > 1 && (i / 3) % L) continue; const a = q(I[i]), b = q(I[i + 1]), d = q(I[i + 2]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz), ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
        if (ar < 1e-4) continue; if (lu < .5 && lv < .5) { poser((a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3, c, ar); continue; } const nu = Math.min(260, Math.ceil(lu / .42)), nv = Math.min(260, Math.ceil(lv / .42)), k = ar / (nu * nv) * 2;
        for (let s = 0; s < nu; s++) for (let t = 0; t < nv; t++) { const x = (s + .33) / nu, y = (t + .33) / nv; if (x + y > 1) continue; poser(a[0] + ux * x + vx * y, a[1] + uy * x + vy * y, a[2] + uz * x + vz * y, c, k); }
      }
    });
  }
  // matière au point p ; n : normale de la face touchée
  lire(p, n) {
    const v = (d) => { const x = p.x - (n?.x || 0) * d, y = p.y - (n?.y || 0) * d, z = p.z - (n?.z || 0) * d; return this.g.get(cle(Math.floor(x / PAS), Math.floor(y / PAS), Math.floor(z / PAS))); }; let m = v(.03) || v(-.05) || v(.2) || v(-.25); return CL[m?.[0]]?.[0] || 'beton';
  }
}
export const SOLS = { verre: 'carrelage', tissu: 'moquette', brique: 'beton', platre: 'beton', terre: 'gravier' }; export const IMPACTS = { herbe: 'terre', carrelage: 'beton', brique: 'beton', platre: 'beton', tissu: 'bois' };
