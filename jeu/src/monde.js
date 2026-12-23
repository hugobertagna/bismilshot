// Collisions, tirs contre le décor et navigation. Repère glTF : mètres, Y en haut.
export const RAYON = 0.30, MARCHE = 0.36, DEBOUT = 1.86, ACCROUPI = 1.15;

export class Monde {
  constructor(carte) {
    this.carte = carte;
    this.boites = carte.boites_collision.liste.map(([x, y, z, hx, hy, hz, a, genre], i) => ({
      i, x, y, z, hx, hy, hz, c: Math.cos(a), s: Math.sin(a), genre, bas: y - hy, haut: y + hy, r: Math.hypot(hx, hz),
      dur: genre === 'solide', vu: 0,
    }));
    const L = this.lim = carte.limites_xz; this.x0 = Math.floor(L[0]) - 1; this.z0 = Math.floor(L[2]) - 1; this.nx = Math.ceil(L[1]) + 1 - this.x0; this.nz = Math.ceil(L[3]) + 1 - this.z0; this.tour = 0;
    this.cases = Array.from({ length: this.nx * this.nz }, () => []);
    for (const b of this.boites) {
      const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + 0.35, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + 0.35;
      for (let i = this.ci(b.x - ex); i <= this.ci(b.x + ex); i++) for (let j = this.cj(b.z - ez); j <= this.cj(b.z + ez); j++) this.cases[i * this.nz + j].push(b);
    }
    this.navigation();
  }
  ci(x) { return Math.max(0, Math.min(this.nx - 1, Math.floor(x - this.x0))); }
  cj(z) { return Math.max(0, Math.min(this.nz - 1, Math.floor(z - this.z0))); }
  // vitre brisée ou remise en place
  retirer(b) { for (const L of this.cases) { const i = L.indexOf(b); if (i >= 0) L.splice(i, 1); } }
  remettre(b) { const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + 0.35, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + 0.35; for (let i = this.ci(b.x - ex); i <= this.ci(b.x + ex); i++) for (let j = this.cj(b.z - ez); j <= this.cj(b.z + ez); j++) this.cases[i * this.nz + j].push(b); }
  proches(x, z) { return this.cases[this.ci(x) * this.nz + this.cj(z)]; }
  // distance horizontale d'un point à une boîte (0 = dedans)
  ecart(b, x, z) {
    const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    return Math.hypot(Math.max(Math.abs(lx) - b.hx, 0), Math.max(Math.abs(lz) - b.hz, 0));
  }
  sol(x, y, z, r = RAYON * 0.7) {
    let h = -50;
    for (const b of this.proches(x, z)) if (b.haut <= y + MARCHE && b.haut > h && this.ecart(b, x, z) < r) h = b.haut;
    return h;
  }
  plafond(x, y, z) {
    let h = 50;
    for (const b of this.proches(x, z)) if (b.bas > y + 0.5 && b.bas < h && this.ecart(b, x, z) < RAYON * 0.7) h = b.bas;
    return h;
  }
  // repousse un cylindre hors des boîtes
  pousser(p, haut) {
    for (let k = 0; k < 3; k++) {
      let bouge = false;
      for (const b of this.proches(p.x, p.z)) {
        if (b.haut <= p.y + MARCHE || b.bas >= p.y + haut) continue;
        const dx = p.x - b.x, dz = p.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
        const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qz = Math.max(-b.hz, Math.min(b.hz, lz));
        let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), n;
        if (d >= RAYON) continue;
        if (d > 1e-5) { n = (RAYON - d) / d; ex *= n; ez *= n; }
        else if (b.hx - Math.abs(lx) < b.hz - Math.abs(lz)) { ex = Math.sign(lx || 1) * (b.hx - Math.abs(lx) + RAYON); ez = 0; }
        else { ez = Math.sign(lz || 1) * (b.hz - Math.abs(lz) + RAYON); ex = 0; }
        p.x += ex * b.c + ez * b.s; p.z += -ex * b.s + ez * b.c; bouge = true;
      }
      if (!bouge) break;
    }
  }
  // vrai si le déplacement a franchi une boîte (mur mince, coin de meuble)
  traverse(ax, az, c) {
    const dx = c.p.x - ax, dz = c.p.z - az, d = Math.hypot(dx, dz); if (d < 1e-4) return false;
    for (const h of [MARCHE + .1, c.haut * .55, c.haut - .1]) if (this.rayon(ax, c.p.y + h, az, dx / d, 0, dz / d, d, false)) return true;
    return false;
  }
  dedans(p) { const L = this.lim; return p.x > L[0] && p.x < L[1] && p.z > L[2] && p.z < L[3] && p.y > -.15 && p.y < (this.carte.plafond || 5.5); }
  // muret, caisse ou fenêtre devant soi : renvoie le trajet pour monter dessus ou passer par-dessus, sinon null
  grimpable(c, dx, dz) {
    const p = c.p, y0 = p.y, max = y0 + (c.ausol ? 1.62 : 1.28); let h = -9;
    for (const d of [RAYON + .08, RAYON + .28]) for (const b of this.proches(p.x + dx * d, p.z + dz * d)) if (b.haut > y0 + MARCHE && b.haut <= max && b.haut > h && b.bas < y0 + 1.3 && this.ecart(b, p.x + dx * d, p.z + dz * d) < .06) h = b.haut;
    if (h < 0 && h < y0) return null; const libre = (x, z, y, H) => { for (const b of this.proches(x, z)) if (b.haut > y + .06 && b.bas < y + H && this.ecart(b, x, z) < RAYON * .9) return false; return true; };
    // la place au-dessus de la tête, puis la place à l'arrivée (accroupi si besoin)
    if (!libre(p.x, p.z, h - .02, 1.15)) return null; for (const d of [.62, .85, 1.1]) { const x = p.x + dx * d, z = p.z + dz * d; if (!this.dedans({ x, y: h + .02, z }) || !libre(x, z, h, ACCROUPI)) continue; if (this.rayon(p.x, h + .3, p.z, dx, 0, dz, d, false)) return null; return { x0: p.x, y0, z0: p.z, x, y: h + .02, z, t: 0, d: .24 + (h - y0) * .17, bas: !libre(x, z, h, DEBOUT) }; } return null;
  }
  // corps : {p, v, ausol, haut}. Déplacement complet avec marches et gravité.
  bouger(c, dt) {
    const d = Math.hypot(c.v.x, c.v.z) * dt, n = Math.max(1, Math.ceil(d / 0.12));
    for (let i = 0; i < n; i++) {
      const ax = c.p.x, az = c.p.z; c.p.x += c.v.x * dt / n; c.p.z += c.v.z * dt / n; this.pousser(c.p, c.haut);
      if (this.traverse(ax, az, c)) { c.p.x = ax; c.p.z = az; c.v.x = c.v.z = 0; }
      if (c.ausol) { const s = this.sol(c.p.x, c.p.y, c.p.z); if (s > c.p.y - 0.4 && s > -40) c.p.y = s; else { c.ausol = false; c.v.y = 0; } }
    }
    if (!c.ausol) {
      c.v.y -= 14 * dt; let y = c.p.y + c.v.y * dt;
      if (c.v.y > 0) { const t = this.plafond(c.p.x, c.p.y, c.p.z); if (y + c.haut > t) { y = t - c.haut; c.v.y = 0; } }
      else { const s = this.sol(c.p.x, c.p.y, c.p.z); if (y <= s) { y = s; c.ausol = true; c.chute = -c.v.y; c.v.y = 0; } }
      c.p.y = y;
    }
    // filet de sécurité : jamais hors des murs, retour au dernier sol sûr
    if (this.dedans(c.p)) { if (c.ausol) { const s = c.sur ??= { x: 0, y: 0, z: 0 }; s.x = c.p.x; s.y = c.p.y; s.z = c.p.z; } }
    else { const s = c.sur || { x: 0, y: 0, z: 3 }; c.p.x = s.x; c.p.y = s.y + .02; c.p.z = s.z; c.v.x = c.v.y = c.v.z = 0; this.retours = (this.retours || 0) + 1; }
  }
  // rayon contre le décor. balle = traverse verre et petits meubles.
  rayon(ox, oy, oz, dx, dy, dz, max, balle = true) {
    const tour = ++this.tour; let tm = max, best = null, ax = 0, sg = 1;
    let i = Math.floor(ox - this.x0), j = Math.floor(oz - this.z0); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
    const ix = Math.abs(dx) < 1e-9 ? 1e9 : 1 / Math.abs(dx), iz = Math.abs(dz) < 1e-9 ? 1e9 : 1 / Math.abs(dz);
    let tx = (dx > 0 ? this.x0 + i + 1 - ox : ox - this.x0 - i) * ix, tz = (dz > 0 ? this.z0 + j + 1 - oz : oz - this.z0 - j) * iz, t = 0;
    while (t < tm && i >= 0 && j >= 0 && i < this.nx && j < this.nz) {
      for (const b of this.cases[i * this.nz + j]) {
        if (b.vu === tour) continue; b.vu = tour;
        if (balle && !b.dur) continue;
        const X = ox - b.x, Y = oy - b.y, Z = oz - b.z, o = [X * b.c - Z * b.s, Y, X * b.s + Z * b.c], e = [dx * b.c - dz * b.s, dy, dx * b.s + dz * b.c], h = [b.hx, b.hy, b.hz];
        let t0 = 1e-4, t1 = tm, A = -1, S = 1;
        for (let k = 0; k < 3; k++) {
          if (Math.abs(e[k]) < 1e-9) { if (Math.abs(o[k]) > h[k]) { t1 = -1; break; } continue; }
          let a = (-h[k] - o[k]) / e[k], c = (h[k] - o[k]) / e[k], s = -1; if (a > c) { [a, c] = [c, a]; s = 1; }
          if (a > t0) { t0 = a; A = k; S = s; } if (c < t1) t1 = c; if (t0 > t1) break;
        }
        if (t0 <= t1 && A >= 0 && t0 < tm && !(b.leve && oy + dy * t0 < b.bas + b.leve)) { tm = t0; best = b; ax = A; sg = S; }
      }
      if (tx < tz) { t = tx; tx += ix; i += si; } else { t = tz; tz += iz; j += sj; }
    }
    if (!best) return null;
    const b = best, n = ax === 1 ? { x: 0, y: sg, z: 0 } : ax === 0 ? { x: b.c * sg, y: 0, z: -b.s * sg } : { x: b.s * sg, y: 0, z: b.c * sg };
    return { t: tm, n, b };
  }
  voit(a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1; return !this.rayon(a.x, a.y, a.z, x / d, y / d, z / d, d - 0.05); }

  // ---------- navigation : grille de 30 cm sur plusieurs étages ----------
  navigation() {
    const G = this.pas = 0.3, L0 = this.lim, X0 = this.ox = L0[0] - .45, Z0 = this.oz = L0[2] - .4, NX = this.gx = Math.ceil((L0[1] - L0[0] + 1) / G), NZ = this.gz = Math.ceil((L0[3] - L0[2] + 1) / G), R = 0.33;
    const L = Array.from({ length: NX * NZ }, () => []);
    for (const b of this.boites) {
      const i0 = Math.max(0, Math.floor((b.x - b.r - R - X0) / G)), i1 = Math.min(NX - 1, Math.ceil((b.x + b.r + R - X0) / G)), j0 = Math.max(0, Math.floor((b.z - b.r - R - Z0) / G)), j1 = Math.min(NZ - 1, Math.ceil((b.z + b.r + R - Z0) / G));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (this.ecart(b, X0 + (i + .5) * G, Z0 + (j + .5) * G) < R) L[i * NZ + j].push(b);
    }
    const niveaux = L.map(l => {
      const n = []; for (const b of l) { const y = b.haut; if (y > -1 && !n.some(q => Math.abs(q - y) < .02) && !l.some(q => q.bas < y + DEBOUT && q.haut > y + .012)) n.push(y); } return n;
    });
    const deb = [], cx = [], cy = []; let N = 0; for (let c = 0; c < niveaux.length; c++) { deb.push(N); for (const y of niveaux[c]) { cx.push(c); cy.push(y); N++; } } deb.push(N);
    this.nc = cx; this.ny_ = cy; this.deb = deb; const V = this.vois = Array.from({ length: N }, () => []);
    const lien = (n, c) => { for (let m = deb[c]; m < deb[c + 1]; m++) { const d = cy[m] - cy[n]; if (d <= .35 && d >= -.5) return m; } return -1; };
    for (let n = 0; n < N; n++) {
      const c = cx[n], i = Math.floor(c / NZ), j = c % NZ, k = {};
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i + a >= 0 && i + a < NX && j + b >= 0 && j + b < NZ) { const m = lien(n, (i + a) * NZ + j + b); if (m >= 0) { V[n].push(m, G); k[a + ',' + b] = 1; } }
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (k[a + ',0'] && k['0,' + b]) { const m = lien(n, (i + a) * NZ + j + b); if (m >= 0) V[n].push(m, G * 1.414); }
    }
    this.gc = new Float32Array(N); this.gt = new Int32Array(N); this.gp = new Int32Array(N); this.fait = new Int32Array(N); this.run = 0; this.N = N;
    // garde seulement ce qui est accessible à pied depuis le centre de la piste
    const a = this.noeud(...(this.carte.depart_navigation || [0, 0, 3])); this.ok = new Uint8Array(N); const q = [a]; this.ok[a] = 1;
    while (q.length) { const n = q.pop(), v = V[n]; for (let k = 0; k < v.length; k += 2) if (!this.ok[v[k]]) { this.ok[v[k]] = 1; q.push(v[k]); } }
    this.libres = []; for (let n = 0; n < N; n++) if (this.ok[n]) this.libres.push(n);
  }
  // Départs abrités, cherchés dans la map : assez de place, peu de longues lignes de tir, et loin des entrées. bases : ceux de chaque camp, sans vue sur l'autre.
  get abris() {
    if (this.abris_) return this.abris_; const D = this.carte.departs, P = [], pas = Math.max(3.2, Math.sqrt((this.lim[1] - this.lim[0]) * (this.lim[3] - this.lim[2])) / 22), vus = new Map(), DIR = Array.from({ length: 20 }, (_, i) => [Math.sin(i * Math.PI / 10), Math.cos(i * Math.PI / 10)]);
    for (const n of this.libres) { const p = this.pos(n), k = Math.floor(p.x / pas) + ',' + Math.floor(p.z / pas) + ',' + Math.round(p.y / 2); if (this.vois[n].length < 16) continue; (vus.get(k) || vus.set(k, []).get(k)).push(p); }
    for (const L of vus.values()) {
      let m = null; for (let q = 0; q < Math.min(6, L.length); q++) {
        const p = L[Math.floor((q + .5) * L.length / Math.min(6, L.length))]; let s = 0, long = 0, pres = 9, cap = 0, best = -1; const T = DIR.map(([x, z]) => { const h = this.rayon(p.x, p.y + 1.5, p.z, x, 0, z, 60); return h ? h.t : 60; });
        T.forEach((t, i) => { s += Math.min(t, 40); long = Math.max(long, t); pres = Math.min(pres, t); const v = Math.min(t, 14) + .5 * Math.min(T[(i + 1) % 20], 14) + .5 * Math.min(T[(i + 19) % 20], 14); if (v > best) { best = v; cap = i; } }); s /= 20; if (pres < .55 || p.y > (this.carte.depart_max ?? 6)) continue;
        const n = s + long * .10; if (!m || n < m.n) m = { n, long, position: [p.x, p.y, p.z], rotation_y_deg: cap * 18 };
      } if (m) P.push(m);
    }
    P.sort((a, b) => a.n - b.n); const points = P.slice(0, Math.max(24, Math.min(90, Math.round(P.length * .5)))), c = L => L.reduce((s, x) => [s[0] + x.position[0] / L.length, s[1] + x.position[2] / L.length], [0, 0]), A = c(D.equipe_a), B = c(D.equipe_b), d2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2, t = p => ((p.position[0] - A[0]) * (B[0] - A[0]) + (p.position[2] - A[1]) * (B[1] - A[1])) / d2;
    // camps : ce qui ne voit rien de l'autre côté, regroupé
    const cote = q => [...points, ...(q ? D.equipe_b : D.equipe_a)].filter(p => (q ? 1 - t(p) : t(p)) < .22), H = p => ({ x: p.position[0], y: p.position[1] + 1.55, z: p.position[2] }), brut = [cote(0), cote(1)];
    const bases = brut.map((L, q) => { const S = L.filter(p => !brut[1 - q].some(o => this.voit(H(p), H(o)))), g = q ? B : A; return S.sort((a, b) => Math.hypot(a.position[0] - g[0], a.position[2] - g[1]) - Math.hypot(b.position[0] - g[0], b.position[2] - g[1])).slice(0, 9); });
    return this.abris_ = { points, bases };
  }
  pos(n) { const c = this.nc[n]; return { x: this.ox + (Math.floor(c / this.gz) + .5) * this.pas, y: this.ny_[n], z: this.oz + (c % this.gz + .5) * this.pas }; }
  noeud(x, y, z, seul = false) {
    const i = Math.floor((x - this.ox) / this.pas), j = Math.floor((z - this.oz) / this.pas); let b = -1, bd = 1e9;
    for (let r = 0; r < 5 && b < 0; r++) for (let a = -r; a <= r; a++) for (let e = -r; e <= r; e++) {
      if (Math.max(Math.abs(a), Math.abs(e)) !== r || i + a < 0 || j + e < 0 || i + a >= this.gx || j + e >= this.gz) continue; const c = (i + a) * this.gz + j + e;
      for (let m = this.deb[c]; m < this.deb[c + 1]; m++) { if (seul && !this.ok[m]) continue; const d = Math.abs(this.ny_[m] - y) * 3 + Math.hypot(a, e); if (Math.abs(this.ny_[m] - y) < 1.2 && d < bd) { bd = d; b = m; } }
    }
    return b;
  }
  chemin(a, b) {
    const A = this.noeud(a.x, a.y, a.z, true), B = this.noeud(b.x, b.y, b.z, true); if (A < 0 || B < 0) return null; const run = ++this.run, H = [], F = [], P = n => this.pos(n), pb = P(B);
    const h = n => { const p = P(n); return Math.hypot(p.x - pb.x, p.z - pb.z) + Math.abs(p.y - pb.y) * 1.6; };
    const push = (n, f) => { let i = H.length; H.push(n); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = n; F[i] = f; };
    const pop = () => { const r = H[0], n = H.pop(), f = F.pop(); if (H.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= H.length) break; if (k + 1 < H.length && F[k + 1] < F[k]) k++; if (F[k] >= f) break; H[i] = H[k]; F[i] = F[k]; i = k; } H[i] = n; F[i] = f; } return r; };
    this.gc[A] = 0; this.gt[A] = run; this.gp[A] = -1; push(A, h(A));
    while (H.length) {
      const n = pop(); if (this.fait[n] === run) continue; this.fait[n] = run; if (n === B) break; const v = this.vois[n];
      for (let k = 0; k < v.length; k += 2) { const m = v[k], g = this.gc[n] + v[k + 1]; if (this.gt[m] !== run || g < this.gc[m] - 1e-6) { this.gc[m] = g; this.gt[m] = run; this.gp[m] = n; push(m, g + h(m) * 1.05); } }
    }
    if (this.fait[B] !== run) return null; const c = []; for (let n = B; n >= 0; n = this.gp[n]) c.push(n); c.reverse();
    // raccourcis en ligne droite quand tout le trajet est praticable
    const out = [], ligne = (m, n) => { const p = P(m), q = P(n), d = Math.hypot(q.x - p.x, q.z - p.z), k = Math.ceil(d / .15); let y = p.y; for (let i = 1; i <= k; i++) { const x = p.x + (q.x - p.x) * i / k, z = p.z + (q.z - p.z) * i / k, e = Math.floor((x - this.ox) / this.pas) * this.gz + Math.floor((z - this.oz) / this.pas); let ok = false; for (let r = this.deb[e]; r < this.deb[e + 1]; r++) if (Math.abs(this.ny_[r] - y) < .05) { ok = true; break; } if (!ok) return false; } return Math.abs(q.y - y) < .05; };
    let i = 0; while (i < c.length - 1) { let j = i + 1; for (let k = Math.min(c.length - 1, i + 40); k > i + 1; k -= 2) if (ligne(c[i], c[k])) { j = k; break; } out.push(P(c[j])); i = j; }
    return out;
  }
  zone(p) {
    let r = 'piste'; for (const [n, z] of Object.entries(this.carte.zones)) if (Math.abs(p.x - z.centre[0]) <= z.taille_xz[0] / 2 && Math.abs(p.z - z.centre[2]) <= z.taille_xz[1] / 2 && (z.centre[1] > 2) === (p.y > 2.6)) r = n;
    return r;
  }
}
