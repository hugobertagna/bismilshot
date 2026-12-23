// Son de BismilShot. Tirs : vrais enregistrements du domaine public (The Free Firearm Sound Library, CC0), retravaillés.
// Voix, pas, impacts, mécanique et ambiances : créés pour le jeu. Tant que la banque n'est pas chargée, tout est synthétisé ici.
const BPM = 122; // rythme des lumières de la map
const VITESSE = 343, MAXV = 56, MAXH = 12, borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = (a, b) => a + Math.random() * (b - a), un = L => L[Math.floor(Math.random() * L.length)];
// g : force. ref : distance où le son commence à baisser. suite : mécanique après le tir. cad : cadence des tirs entendus au loin
const VOIX = {
  m4: { g: 1, ref: 9, cad: .1, n: [2, 6] }, ak: { g: 1.06, ref: 10, cad: .1, n: [2, 6] }, smg: { g: .84, ref: 7, cad: .071, n: [4, 9] }, pompe: { g: 1.16, ref: 11, cad: .7, n: [1, 3], suite: ['pompe', .32] },
  sniper: { g: 1.28, ref: 16, cad: 1.5, n: [1, 2] }, pistolet: { g: .82, ref: 7, cad: .21, n: [2, 5] }, pa: { g: .78, ref: 6.5, cad: .064, n: [4, 9] }, feutre: { g: .25, ref: 2.6, cad: .12, n: [1, 2] },
};
// lieux : [durée, réverbération grave, aiguë, coupure, montée, échos [retard, force], niveau]
const LIEUX = {
  petite: [.7, .13, .07, 5200, 0, [[.004, .7], [.009, .5], [.014, .42], [.021, .3], [.029, .2]], .50],
  grande: [1.9, .48, .24, 3600, .012, [[.017, .5], [.031, .42], [.047, .36], [.069, .28], [.098, .2]], .46],
  rue: [1.3, .28, .14, 2600, .02, [[.052, .62], [.078, .40], [.121, .46], [.176, .28], [.243, .24], [.365, .16], [.52, .1]], .44],
  ouvert: [2.5, .68, .22, 1100, .22, [[.21, .16], [.40, .20], [.66, .13], [1.02, .10], [1.5, .06]], .40],
};
// fonds discrets seulement : tout coup de feu entendu est un vrai tir de la partie
const AMBIANCES = {
  onde_noire: { boucles: { club: .085 }, ev: { grince: [30, 80, .08] } },
  sainte_brume: { boucles: { vent: .045 }, ev: { grince: [24, 70, .10], drisse: [14, 40, .08] } },
  aeroport: { boucles: { vent: .04, apu: .05 }, ev: { annonce: [35, 90, .12], grince: [30, 80, .09], drisse: [14, 40, .08] } },
  stand: { boucles: { vent: .05 }, ev: {} },
};
export class Son {
  constructor() { this.volume = .8; this.pos = { x: 0, y: 0, z: 0 }; this.voix = new Set(); this.place = { petite: 0, grande: 0, rue: 1, ouvert: 0 }; this.dehors = true; this.dernier = {}; }
  // heure du moteur audio (les tests la fixent eux-mêmes)
  get t() { return this.heure ?? this.c.currentTime; }
  demarrer(contexte) {
    if (this.c) { if (this.volume > 0) this.c.resume(); return this.pret; } const c = this.c = contexte || new (window.AudioContext || window.webkitAudioContext)(); const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 4; lim.attack.value = .002; lim.release.value = .16;
    // dernier garde-fou : la crête s'arrondit, elle ne sature jamais
    const fin = c.createWaveShaper(); fin.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .72 ? a : .72 + .26 * Math.tanh((a - .72) / .26)); }); lim.connect(fin); fin.connect(c.destination);
    this.g = c.createGain(); this.g.connect(lim); const n = this.bruit = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // bus : le monde passe par le filtre de l'ouïe (vie basse, choc), pas ce que le joueur entend dans sa tête
    const G = (v, s) => { const g = c.createGain(); g.gain.value = v; g.connect(s); return g; }, F = (f, s) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = .3; b.connect(s); return b; };
    this.ouie = F(20000, this.g); const B = this.B = { moi: G(.92, this.ouie), autres: G(1, this.ouie), pas: G(1, this.ouie), ui: G(1, this.g), corps: G(1, this.g), dedans: G(1, this.ouie) }; this.voile = F(18000, this.ouie); B.ciel = G(1, this.voile);
    this.envoi = c.createGain(); this.salles = {}; for (const k in LIEUX) { const v = c.createConvolver(); v.buffer = this.salle(LIEUX[k]); const e = c.createGain(), s = c.createGain(); e.gain.value = this.place[k]; s.gain.value = LIEUX[k][6]; e.connect(v); v.connect(s); this.salles[k] = { e, s, on: false }; } this.ouvrir();
    const chauffe = c.createPanner(); chauffe.panningModel = 'HRTF'; chauffe.connect(this.g); setTimeout(() => chauffe.disconnect(), 4000); // charge à l'avance l'écoute en relief
    this.regler(this.volume); if (!contexte) this.minuteur = setInterval(() => this.tic(), 250); return this.pret = this.charger();
  }
  // seuls les lieux audibles sont calculés ; les autres sont débranchés une fois leur traîne éteinte
  ouvrir() { for (const k in this.salles) { const s = this.salles[k]; if (this.place[k] > 0) { s.vide = 0; if (!s.on) { s.on = true; this.envoi.connect(s.e); s.s.connect(this.ouie); } } else if (s.on) { s.vide ||= this.t; if (this.t - s.vide > 3.5) { s.on = false; this.envoi.disconnect(s.e); s.s.disconnect(); } } } }
  // réponse d'un lieu : premiers échos, puis traîne où les aigus meurent avant les graves
  salle([duree, rg, ra, fc, montee, echos]) {
    const c = this.c, S = c.sampleRate, n = Math.floor(duree * S), b = c.createBuffer(2, n, S), k = 1 - Math.exp(-2 * Math.PI * fc / S), kg = 1 - Math.exp(-2 * Math.PI * 420 / S);
    for (let v = 0; v < 2; v++) { const d = b.getChannelData(v); let a = 0, g = 0; for (let i = 0; i < n; i++) { const t = i / S, x = Math.random() * 2 - 1; a += (x - a) * k; g += (x - g) * kg; const m = montee ? 1 - Math.exp(-t / montee) : 1; d[i] = m * (a * Math.exp(-t / ra) * .5 + g * 2.6 * Math.exp(-t / rg)) * Math.min(1, (duree - t) * 6); } let l = 0; for (const [t, f] of echos) { const i0 = Math.floor(t * (1 + (v ? .06 : -.05) * (Math.random() - .2)) * S), w = Math.floor((.0012 + t * .012) * S); l = 0; for (let i = 0; i < w * 5 && i0 + i < n; i++) { l += ((Math.random() * 2 - 1) - l) * k; d[i0 + i] += l * f * 1.5 * Math.exp(-i / w); } } }
    return b;
  }
  async charger() {
    try {
      const u = f => new URL('../assets/sons/' + f, import.meta.url), [i, b] = await Promise.all([fetch(u('banque.json')).then(r => { if (!r.ok) throw r.status; return r.json(); }), fetch(u('banque.bin')).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })]), F = {};
      await Promise.all(Object.entries(i.sons).map(async ([n, [o, l, g, debut, tour]]) => { const a = await this.c.decodeAudioData(b.slice(o, o + l)), k = n.replace(/_\d+$/, ''); (F[k] ??= []).push({ n, a, g: g || 1, debut, tour }); })); for (const k in F) F[k].sort((x, y) => (x.n < y.n ? -1 : 1)); this.F = F; if (this.amb) this.lancer(); return true;
    } catch (e) { console.warn('Sons : banque indisponible, synthèse seule', e); return false; }
  }
  a(n) { return !!this.F?.[n]; }
  // une prise au hasard, jamais deux fois la même de suite
  prise(n, i) { const L = this.F[n]; if (i !== undefined) return L[i % L.length]; if (L.length < 2) return L[0]; let k; do k = Math.floor(Math.random() * L.length); while (k === this.dernier[n]); this.dernier[n] = k; return L[k]; }
  liberer(v, t) { if (v.libre) return; v.libre = true; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + .012); v.s.stop(t + .015); } catch { /* déjà fini */ } this.voix.delete(v); }
  // joue une prise. p : position (null = le joueur), g force, r hauteur, dt retard, ref portée, lp coupure, rev part de réverbération, prio importance
  jouer(n, { p = null, bus, g = 1, r = 1, dt = 0, ref = 4, lp = 0, rev = .15, prio = 1, i, mur, son = true, air = true } = {}) {
    if (this.muet || !this.F?.[n]) return null; const c = this.c, x = this.prise(n, i), P = this.pos; let t = this.t + dt, k = g * x.g, d = 0;
    if (p) { d = Math.hypot(p.x - P.x, (p.y || 0) - P.y, p.z - P.z); k *= d > ref ? ref / (ref + 1.05 * (d - ref)) : 1; if (son) t += Math.min(1.2, d / VITESSE); if (air) lp = Math.min(lp || 2e4, 2e4 * Math.exp(-d / 85)); } if (mur) { k *= .5; lp = Math.min(lp || 2e4, 1500 * Math.exp(-d / 160)); } if (k < .0022) return null;
    if (this.voix.size >= MAXV) { let m = null, bas = 1e9; for (const v of this.voix) { const q = v.prio * v.k / (1 + (t - v.t) * 1.5); if (q < bas) { bas = q; m = v; } } if (bas > prio * k) return null; this.liberer(m, this.t); }
    const s = c.createBufferSource(), v = c.createGain(); s.buffer = x.a; s.playbackRate.value = r; v.gain.value = k; let e = s, F = null, N = null; if (lp && lp < 17000) { F = c.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = Math.max(260, lp); F.Q.value = .4; e.connect(F); e = F; } e.connect(v);
    let R = null; if (rev > .001) { R = c.createGain(); R.gain.value = rev * (p ? Math.min(2.2, 1 + d / 40) : 1); v.connect(R); R.connect(this.envoi); }
    const sortie = this.B[bus || (p ? 'autres' : 'moi')]; if (p) { N = c.createPanner(); let h = 0; for (const w of this.voix) if (w.h) h++; const H = d < 22 && h < MAXH; N.panningModel = H ? 'HRTF' : 'equalpower'; N.distanceModel = 'inverse'; N.rolloffFactor = 0; if (N.positionX) { N.positionX.value = p.x; N.positionY.value = p.y || 0; N.positionZ.value = p.z; } else N.setPosition(p.x, p.y || 0, p.z); v.connect(N); N.connect(sortie); } else v.connect(sortie);
    const o = { s, g: v, k, prio, t, h: N?.panningModel === 'HRTF', d: x.a.duration / r }; this.voix.add(o); s.onended = () => { this.voix.delete(o); s.disconnect(); F?.disconnect(); v.disconnect(); R?.disconnect(); N?.disconnect(); }; s.start(Math.max(0, t)); return o;
  }
  // le reste s'efface un instant derrière une détonation ou un choc
  effacer(f, tenue, retour, L = ['autres', 'ciel', 'dedans', 'pas']) { const t = this.t; for (const n of L) { const p = this.B[n].gain; p.cancelScheduledValues(t); p.setTargetAtTime(f, t, .004); p.setTargetAtTime(1, t + tenue, retour); } }
  // à zéro, la sortie est coupée pour de bon
  regler(v) { this.volume = v = Math.max(0, +v || 0); if (!this.c) return; const p = this.g.gain; p.cancelScheduledValues(0); p.value = v; if (v > 0) { if (this.coupe) { this.g.connect(this.lim); this.coupe = false; } this.c.resume(); } else if (!this.coupe) { this.g.disconnect(); this.coupe = true; this.c.suspend(); } }
  get muet() { return !this.c || this.volume <= 0 || this.bloque; }
  temps() { return performance.now() / 1000 * BPM / 60; }
  env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  osc(type, f, t, a, d, v, sortie, f2) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * .7); this.env(g, t, a, d, v); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + a + d + .02); return o; }
  souffle(type, f, q, t, a, d, v, sortie) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.bruit; b.type = type; b.frequency.value = f; b.Q.value = q; this.env(g, t, a, d, v); s.connect(b); b.connect(g); g.connect(sortie); s.start(t, Math.random() * .7); s.stop(t + a + d + .02); }
  ecoute(p, d) {
    if (this.muet) return; this.pos = p; const L = this.c.listener; if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = d.x; L.forwardY.value = d.y; L.forwardZ.value = d.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(d.x, d.y, d.z, 0, 1, 0); }
  }
  lieu(p, ref = 3) { if (!p) return this.g; const n = this.c.createPanner(); n.panningModel = 'equalpower'; n.distanceModel = 'inverse'; n.refDistance = ref; n.rolloffFactor = 1.1; n.positionX ? (n.positionX.value = p.x, n.positionY.value = p.y, n.positionZ.value = p.z) : n.setPosition(p.x, p.y, p.z); n.connect(this.g); return n; }
  // la voix d'une arme ; sans réglage, elle est déduite de l'ancienne description
  static nom(s = {}) { return s.voix || (s.lourd ? 'sniper' : !s.h ? 'm4' : s.h < .7 ? 'pompe' : s.h < 1 ? 'ak' : s.h > 1.45 ? 'pa' : s.h > 1.3 ? 'smg' : s.h > 1.1 ? 'pistolet' : 'm4'); }
  // o.mur : un mur nous sépare du tireur
  tir(p, son = {}, o = {}) {
    if (this.muet) return; if (son.voix === 'arc') return this.arc(p, o.mur); const n = Son.nom(son), v = son.feutre ? 'feutre' : n, A = VOIX[v] || VOIX.m4; if (!this.a('tir_' + v)) return this.tirSynthese(p, son); const r = (son.grave || 1) * hasard(.975, 1.03) * (son.feutre ? { sniper: .84, ak: .94, pistolet: 1.1, pa: 1.14, smg: 1.08, pompe: .8 }[n] || 1 : 1);
    if (!p) { this.jouer('tir_' + v, { g: A.g * 2.1, r, rev: son.feutre ? .10 : .34, prio: 9 }); if (!son.feutre) this.effacer(v === 'sniper' || v === 'pompe' ? .30 : .48, v === 'sniper' ? .22 : .07, v === 'sniper' ? .5 : .22); if (A.suite) this.jouer(A.suite[0], { g: .24, dt: A.suite[1], rev: .08, prio: 3 }); return; }
    // de près le claquement, de loin le roulement : les deux prises se croisent avec la distance
    const d = Math.hypot(p.x - this.pos.x, (p.y || 0) - this.pos.y, p.z - this.pos.z), q = borne((d - 14) / 46, 0, 1) * (this.a('loin_' + v) ? 1 : 0), pres = Math.sqrt(1 - q), loin = Math.sqrt(q);
    if (pres > .05) this.jouer('tir_' + v, { p, g: A.g * 1.5 * pres, r, ref: A.ref, rev: son.feutre ? .10 : .40, mur: o.mur, prio: 4 }); if (loin > .05) this.jouer('loin_' + v, { p, g: A.g * 1.9 * loin, r, ref: A.ref * 1.5, rev: .30, mur: o.mur, prio: 3.5 });
    if (A.suite && d < 16) this.jouer(A.suite[0], { p, g: .30, dt: A.suite[1], ref: 3, prio: 1.2, mur: o.mur });
  }
  tirSynthese(p, { h = 1, d = 1, v: vol = 1, feutre, lourd } = {}) {
    if (lourd && !feutre) return this.tirLourd(p, vol);
    if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, feutre ? 2.5 : 5), v = (p ? .9 : .5) * vol;
    if (feutre) { this.souffle('bandpass', 900, .7, t, .002, .12, v, s); this.souffle('lowpass', 300, .7, t, .003, .22, v, s); this.osc('sine', 120, t, .001, .09, v * .7, s, 44); return; }
    this.souffle('bandpass', 1500 * h, .5, t, .001, .09 * d, v, s); this.souffle('lowpass', 480 * h, .6, t, .002, .20 * d, v * .9, s); this.osc('sine', 165 * h, t, .001, .10 * d, v * .8, s, 48 * h); this.souffle('highpass', 5200, .8, t + .012, .001, .03, v * .22, s);
  }
  // fusil de précision : claquement sec, coup de poing grave, puis échos qui s'éloignent
  tirLourd(p, vol = 1) {
    if (this.muet) return; const t = this.c.currentTime, fin = this.lieu(p, 14), s = this.c.createWaveShaper(), v = (p ? 1.5 : 1.3) * vol; s.curve = Son.sature ??= Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6)); s.connect(fin);
    // le reste du son s'efface un instant derrière la détonation
    if (!p) { const g = this.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(this.volume * 1.35, t); g.linearRampToValueAtTime(this.volume, t + .9); }
    this.osc('sine', 74, t, .002, .55, v * 1.3, s, 24); this.souffle('lowpass', 210, .5, t + .01, .012, 1.3, v * .75, s);
    this.souffle('highpass', 3600, .7, t, .0006, .035, v * 1.1, s); this.souffle('bandpass', 1150, .5, t, .001, .13, v * 1.2, s); this.souffle('lowpass', 420, .6, t + .004, .003, .42, v * 1.25, s);
    this.osc('sine', 118, t, .001, .30, v * 1.1, s, 29); this.osc('triangle', 210, t, .001, .07, v * .55, s, 60); this.souffle('lowpass', 130, .8, t + .02, .03, .75, v * .8, s);
    [[.15, 1500, .42, .25], [.29, 1050, .32, .34], [.50, 700, .23, .48], [.82, 460, .15, .70], [1.25, 320, .09, 1.0]].forEach(([dt, f, k, l]) => { this.souffle('bandpass', f, .5, t + dt, .018, l, v * k, s); this.souffle('lowpass', f * .3, .7, t + dt, .02, l * 1.2, v * k * .8, s); });
  }
  clic(f = 2400, v = .22, p, dt = 0) { if (this.muet) return; const t = this.c.currentTime + dt, s = this.lieu(p); this.souffle('bandpass', f, 3, t, .001, .035, v, s); this.osc('square', f * .32, t, .001, .02, v * .22, s); }
  // bruits du geste de recharge, calés sur l'animation de chaque arme
  recharge(bruits, p, vit = 1) {
    this.arreterRecharge(p); const suite = p ? null : (this.enRecharge = []), j = !!this.a('insere'); for (const [n, t, g] of bruits) if (j) { const o = this.jouer(n, { p, g: g * (p ? .34 : .19), r: hasard(.97, 1.04) * Math.sqrt(vit), dt: Math.max(0, t / vit), ref: 2.4, rev: .10, prio: 2, bus: p ? 'autres' : 'moi' }); if (suite && o) suite.push(o); } else this.clic({ insere: 1100, retire: 900, tire: 2100, claque: 1300 }[n] || 1600, (p ? .35 : .3) * g, p, t / vit);
  }
  arreterRecharge(p) { if (p || !this.enRecharge) return; for (const o of this.enRecharge) try { if (o.t > this.t) o.s.stop(); } catch { } this.enRecharge = null; }
  verrou(p) { if (this.a('culasse_haut')) { const o = { p, g: p ? .34 : .19, ref: 2.6, rev: .1, prio: 2.5 }; this.jouer('culasse_haut', { ...o, dt: .32 }); this.jouer('culasse_bas', { ...o, dt: .62 }); return; } const v = p ? .3 : .3; this.clic(2100, v, p, .20); this.clic(1250, v * 1.4, p, .44); }
  // l'arme sort, l'arme se cale dans l'épaule, la gâchette claque dans le vide
  equipe(p, dt = 0) { if (!this.a('tissu')) { this.clic(1300, .16, p, dt); return; } this.jouer('tissu', { p, g: .11, dt, ref: 2, rev: .06, prio: 1 }); this.jouer('pose', { p, g: .13, dt: dt + .16, ref: 2, rev: .06, prio: 1 }); }
  vide(p) { if (!this.a('vide')) return this.clic(3000, .25, p); this.jouer('vide', { p, g: .20, ref: 2, rev: .05, prio: 3 }); }
  // sol : beton, bois, metal, moquette, herbe, carrelage, gravier
  pas(p, fort = 1, sol = 'beton', mur) {
    if (this.muet) return; const n = this.a('pas_' + sol) ? 'pas_' + sol : 'pas_beton'; if (!this.a(n)) return this.pasSynthese(p, fort); const D = { moquette: .62, herbe: .78, metal: 1.15, gravier: 1.1 }[sol] || 1;
    this.jouer(n, { p, bus: 'pas', g: (p ? .40 : .062) * fort * D, r: hasard(.93, 1.07), ref: 2.3, rev: sol === 'moquette' ? .04 : .13, prio: p ? 2.2 : .8, mur });
  }
  // n : force de la réception, de .3 à 1.4
  reception(n = 1, sol = 'beton', p = null) { if (this.muet) return; const k = this.a('reception_' + sol) ? 'reception_' + sol : 'reception_beton'; if (!this.a(k)) return this.pasSynthese(p, 1 + n); this.jouer(k, { p, bus: 'pas', g: (p ? .5 : .15) * borne(n, .3, 1.4), r: hasard(.95, 1.04), ref: 2.6, rev: .14, prio: 2 }); if (!p && n > .85) this.jouer('expire', { bus: 'corps', g: .07 * n, r: 1.5, rev: 0, dt: .03 }); }
  elan(p = null) { if (this.a('elan')) this.jouer('elan', { p, bus: 'pas', g: p ? .22 : .08, r: hasard(.95, 1.06), ref: 2, rev: .06 }); else this.pasSynthese(p, .8); }
  glisse(sol = 'beton', p = null) { const k = this.a('glisse_' + sol) ? 'glisse_' + sol : 'glisse_beton'; if (this.a(k)) this.jouer(k, { p, bus: 'pas', g: p ? .45 : .16, r: hasard(.95, 1.05), ref: 2.6, rev: .12, prio: 2 }); else this.pasSynthese(p, 1.8); }
  // matiere : beton, metal, bois, verre, terre, chair, gilet
  impact(p, matiere = 'beton', mur) { const k = this.a(matiere) ? matiere : 'beton'; if (this.a(k)) this.jouer(k, { p, g: { metal: .62, verre: .66, terre: .55, chair: .7, gilet: .8 }[k] || .72, r: hasard(.9, 1.12), ref: 2.6, rev: .22, prio: 1.4, mur }); else this.souffle && !this.muet && this.souffle('bandpass', 1800, .8, this.t, .001, .05, .3, this.lieu(p, 2)); }
  ricochet(p) { if (this.a('ricochet')) this.jouer('ricochet', { p, g: .85, r: hasard(.86, 1.18), ref: 3.4, rev: .30, prio: 1.6 }); }
  douille(p, sol = 'beton', dt = .42) { if (!this.a('douille')) return; const mou = sol === 'moquette' || sol === 'herbe'; this.jouer('douille', { p, bus: 'pas', g: mou ? .03 : p ? .12 : .05, r: hasard(.9, 1.14), dt, ref: 1.6, rev: .10, prio: .5, i: mou ? 4 : Math.floor(Math.random() * 4) }); }
  pasSynthese(p, fort = 1) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2); this.souffle('lowpass', 340 + Math.random() * 200, .8, t, .002, .07, (p ? .5 : .13) * fort, s); this.souffle('bandpass', 1900, 1, t + .01, .001, .025, (p ? .10 : .03) * fort, s); }
  // touche confirmée : un « tic » sec et court, plus clair à la tête
  touche(tete) { if (this.muet) return; const t = this.c.currentTime, h = 1 + Math.random() * .05; this.souffle('highpass', 5200, .8, t, .0005, .022, .34, this.g); this.souffle('bandpass', 2600 * h, 3.5, t, .0005, .035, .42, this.g); this.osc('sine', 1750 * h, t, .0005, .035, .20, this.g, 1150); if (tete) { this.osc('sine', 3150, t + .012, .0005, .13, .17, this.g); this.osc('sine', 4720, t + .012, .0005, .09, .08, this.g); } }
  // élimination : coup sourd puis deux notes qui montent
  mort(tete) { if (this.muet) return; const t = this.c.currentTime + .02; this.osc('sine', 210, t, .001, .12, .55, this.g, 62); this.souffle('bandpass', 1500, 1.2, t, .0005, .05, .34, this.g); [[784, .035], [1175, .10], ...(tete ? [[1568, .165]] : [])].forEach(([f, d]) => { this.osc('triangle', f, t + d, .002, .20, .17, this.g); this.osc('sine', f * 2, t + d, .002, .12, .05, this.g); }); }
  // balle encaissée : choc dans le gilet, puis un râle court. force de 0 à 1
  blesse(force = .4) {
    if (this.muet) return; const f = borne(force, 0, 1), t = this.t; if (!this.a('gilet')) return this.blesseSynthese(); this.jouer(Math.random() < .7 ? 'gilet' : 'chair', { bus: 'corps', g: .62 + .5 * f, r: hasard(.92, 1.08), rev: .06, prio: 8 }); this.jouer('chair', { bus: 'corps', g: .22 + .3 * f, r: hasard(.8, .95), rev: .03, prio: 5, dt: .004 });
    if (t - (this.tCri ?? -9) > .55 - f * .15) { this.tCri = t; this.jouer('douleur', { bus: 'corps', g: .44 + .40 * f, r: hasard(.96, 1.05), dt: hasard(.035, .075), rev: .10, prio: 8, i: un(f < .28 ? [0, 3, 6, 1] : f < .6 ? [1, 4, 8, 0, 5] : [2, 5, 7]) }); }
    this.effacer(1 - .5 * f, .05 + .1 * f, .3); if (f > .42) this.sonne(f);
  }
  // oreilles qui sifflent après un gros choc : le monde s'étouffe puis revient
  sonne(f) { const t = this.t, g = this.c.createGain(); this.choc = Math.max(this.choc || 0, f); this.tChoc = t; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.030 * f, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .9 + 1.6 * f); g.connect(this.B.corps); let n = 0; for (const [h, k] of [[3870, 1], [5230, .4], [3893, .6]]) { const o = this.c.createOscillator(), q = this.c.createGain(); o.frequency.value = h; q.gain.value = k; o.connect(q); q.connect(g); o.start(t); o.stop(t + .95 + 1.6 * f); n++; o.onended = () => { o.disconnect(); q.disconnect(); if (!--n) g.disconnect(); }; } }
  mourir(p = null) { if (this.muet || !this.a('agonie')) return; this.jouer('agonie', { p, bus: p ? 'autres' : 'corps', g: p ? .62 : .66, r: hasard(.94, 1.06), ref: 3, rev: .16, prio: 5 }); if (!p) { this.jouer('gilet', { bus: 'corps', g: 1, r: .8, rev: .1, prio: 8 }); this.sonne(1); } }
  corpsTombe(p = null, sol = 'beton') { if (this.a('corps')) this.jouer('corps', { p, bus: 'pas', g: (p ? .85 : .5) * (sol === 'moquette' || sol === 'herbe' ? .7 : 1), r: hasard(.92, 1.06), dt: .32, ref: 2.8, rev: .16, prio: 2 }); }
  // ouïe et corps selon la vie : à appeler à chaque image
  // o : vise (secondes de visée), blesse (secondes depuis le dernier coup reçu), apnee (souffle retenu)
  etat(vie = 1, vivant = true, o = {}) {
    if (this.muet || !this.B) return; const t = this.t; if (t - (this.tEtat ?? -9) < .07) return; this.tEtat = t; const k = vivant ? borne((.46 - vie) / .40, 0, 1) : 0; if (!vivant && this.vivait) this.choc = Math.max(this.choc || 0, .9); if (vivant && this.vivait === false) this.choc = 0; this.vivait = vivant;
    const s = (this.choc || 0) * Math.exp(-(t - (this.tChoc ?? t)) / .75); if (s < .02) this.choc = 0; const f = 20000 * Math.pow(.085, k) * Math.pow(.05, s); if (Math.abs(f - (this.fOuie ?? 20000)) > 60) { this.fOuie = f; this.ouie.frequency.setTargetAtTime(f, t, s > .3 ? .02 : .16); }
    if (!this.F || !vivant) { this.tCoeur = this.tSouffle = 0; this.retenu = false; return; } const ap = !!o.apnee;
    // cœur : vie basse, ou souffle retenu à la lunette
    const c = Math.max(k, ap ? .16 + .34 * (o.manque || 0) : 0); if (c >= .03) { if (t >= (this.tCoeur || 0)) { this.jouer('coeur', { bus: 'corps', g: .09 + .30 * c, r: ap && k < .1 ? .92 : 1 + .12 * k, rev: 0, prio: 7 }); this.tCoeur = t + 60 / (ap && k < .1 ? 58 + 30 * (o.manque || 0) : 92 + 52 * k); } } else this.tCoeur = 0;
    // souffle : seulement après une longue visée, ou juste après avoir été touché
    const touche = (o.blesse ?? 99) < 5, long = (o.vise || 0) > 5; if (ap || !(touche || long)) { this.inspire = false; this.tSouffle = 0; return; }
    if (t >= (this.tSouffle || 0)) { this.inspire = !this.inspire; const i = this.inspire, m = touche ? .45 + .55 * k : 0, g = m ? (i ? .055 : .075) + .16 * m : i ? .085 : .105, r = m ? .98 + .20 * m : hasard(.84, .89), x = this.jouer(i ? 'inspire' : 'expire', { bus: 'corps', g: g * hasard(.86, 1.12), r: r * hasard(.97, 1.03), rev: .03, prio: 6 }); this.tSouffle = t + (x ? x.d * .88 : .6) + (i ? (m ? .02 : .18) : m ? .26 * (1 - m) : .75); }
  }
  // l'endroit où se trouve le joueur. taille : distance libre moyenne autour de lui, en mètres
  lieuEcoute({ dedans = false, taille = 10 } = {}) {
    this.dehors = !dedans; const m = (a, b) => borne((taille - a) / (b - a), 0, 1), q = dedans ? m(4.5, 13) : m(11, 34), L = dedans ? { petite: 1 - q, grande: q, rue: 0, ouvert: 0 } : { petite: 0, grande: 0, rue: 1 - q, ouvert: q }; this.place = L; if (!this.B || this.muet) return; const t = this.t; for (const k in L) this.salles[k].e.gain.setTargetAtTime(L[k], t, .25); this.ouvrir(); this.abri(dedans);
  }
  abri(d) { if (this.abrite === d || !this.B) return; this.abrite = d; this.voile.frequency.setTargetAtTime(d ? 620 : 18000, this.t, .35); for (const k in this.fond || {}) { const b = this.fond[k]; b.g.gain.setTargetAtTime(b.v * (d && k !== 'club' ? .5 : 1), this.t, .5); } }
  // fond du lieu : une boucle et quelques bruits de décor
  ambiance(id = null, dedans) { if (dedans !== undefined) this.abri(!!dedans); if (this.amb === id) return; this.amb = id; if (this.B) this.lancer(); }
  lancer() {
    if (!this.B) return; const t = this.t; for (const k in this.fond || {}) { const b = this.fond[k]; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, .4); b.s.stop(t + 2.5); } this.fond = {}; this.ev = {}; const A = AMBIANCES[this.amb]; if (!A || !this.F) return;
    for (const k in A.boucles) { const L = this.F['boucle_' + k]; if (!L) continue; const s = this.c.createBufferSource(), g = this.c.createGain(), v = A.boucles[k], a = L[0].a; s.buffer = a; s.loop = true; s.loopStart = L[0].debut; s.loopEnd = L[0].debut + L[0].tour; g.gain.value = 0; g.gain.setTargetAtTime(v * (this.abrite && k !== 'club' ? .5 : 1), t, 1.2); s.connect(g); g.connect(k === 'club' ? this.B.dedans : this.B.ciel); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(t, .3 + Math.random() * 12); this.fond[k] = { s, g, v }; }
    for (const k in A.ev) this.ev[k] = t + hasard(.15, .8) * A.ev[k][1];
  }
  tic() {
    if (!this.F || !this.amb || !this.ev || !this.c) return; const t = this.t; if (this.bloque !== this.gele) { this.gele = this.bloque; this.B.ciel.gain.setTargetAtTime(this.bloque ? 0 : 1, t, .1); this.B.dedans.gain.setTargetAtTime(this.bloque ? 0 : 1, t, .1); } if (this.muet || (typeof document !== 'undefined' && document.hidden && this.heure === undefined)) return; const A = AMBIANCES[this.amb]; if (!A) return;
    for (const k in A.ev) if (t >= this.ev[k]) { const [a, b, g] = A.ev[k]; this.ev[k] = t + hasard(a, b); const an = hasard(0, 6.283), q = this.pos, R = k === 'grince' || k === 'verre_loin' || k === 'drisse' ? 22 : 90; this.jouer(k, { p: { x: q.x + Math.cos(an) * R, y: q.y + 3, z: q.z + Math.sin(an) * R }, bus: 'ciel', g: g * hasard(.45, .75), r: hasard(.92, 1.08), ref: 400, rev: .22, son: false, air: false, prio: .7 }); }
  }
  // thème de l'accueil : v = force, 0 = coupé et déchargé de la lecture
  theme(v) {
    v = Math.max(0, +v || 0); if (!this.c || v === this.vTheme) return; this.vTheme = v; const t = this.c.currentTime;
    if (!v) { if (this.th) { const { s, g } = this.th; this.th = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .12); s.stop(t + .8); } return; }
    if (this.th) { this.th.g.gain.setTargetAtTime(v * .6, t, .25); return; }
    this.thA ??= fetch(new URL('../assets/sons/theme.webm', import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => this.c.decodeAudioData(b)).catch(() => { this.thA = null; return null; });
    this.thA.then(a => { if (!a || !this.vTheme || this.th) return; const s = this.c.createBufferSource(), g = this.c.createGain(), q = this.c.currentTime; s.buffer = a; s.loop = true; s.loopStart = 0; s.loopEnd = Math.min(a.duration, 24 * 4 * 60 / 88); g.gain.value = 0; g.gain.setTargetAtTime(this.vTheme * .6, q, .6); s.connect(g); g.connect(this.g); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(); this.th = { s, g }; });
  }
  lame(p) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2.5); this.souffle('bandpass', 1700, 1.4, t + .05, .05, .11, p ? .5 : .28, s); this.souffle('highpass', 4200, 1, t + .08, .02, .07, p ? .2 : .1, s); }
  entaille(p) { if (this.a('chair')) this.jouer('chair', { p, g: p ? .8 : .55, r: 1.1, ref: 2.5, rev: .08, prio: 3 }); if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2.5), v = p ? .8 : .5; this.souffle('lowpass', 900, .8, t, .001, .09, v, s); this.souffle('bandpass', 3100, 2, t, .001, .05, v * .6, s); this.osc('sine', 150, t, .001, .10, v * .8, s, 55); }
  grimpe() { if (this.a('elan')) { this.jouer('elan', { bus: 'pas', g: .10, rev: .06 }); this.jouer('pose', { bus: 'pas', g: .09, dt: .12, rev: .06 }); return; } if (this.muet) return; const t = this.c.currentTime; this.souffle('lowpass', 700, .7, t, .02, .12, .22, this.g); this.souffle('bandpass', 1300, .9, t + .13, .01, .10, .14, this.g); }
  blesseSynthese() { if (this.muet) return; const t = this.c.currentTime; this.souffle('lowpass', 700, 1, t, .001, .10, .5, this.g); this.osc('sine', 120, t, .001, .12, .4, this.g, 60); }
  // balle qui passe tout près : claquement supersonique, puis sillage
  // vitre : claquement, nappe de verre, puis morceaux au sol
  brise(p) {
    if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 7); this.souffle('highpass', 3800, .6, t, .0008, .22, .85, s); this.souffle('bandpass', 2300, .9, t, .001, .13, .7, s); this.souffle('lowpass', 420, .8, t, .001, .09, .7, s); for (let i = 0; i < 3; i++) if (this.a('verre')) this.jouer('verre', { p, g: 1 - i * .2, r: .72 + i * .22 + Math.random() * .1, dt: i * .035, ref: 6, rev: .2, prio: 3 });
    for (let i = 0; i < 22; i++) { const d = .03 + Math.random() ** 1.6 * .75, f = 2400 + Math.random() * 5200; this.osc('sine', f, t + d, .0006, .03 + Math.random() * .09, .045 + Math.random() * .05, s, f * .97); }
  }
  bip(p, f = 2300) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 9); this.osc('square', f, t, .001, .055, .15, s, f); this.osc('sine', f * 1.5, t, .001, .05, .10, s, f * 1.5); }
  tinte(p) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 3), f = 3000 + Math.random() * 3600; this.osc('sine', f, t, .0006, .07, .10, s, f * .98); this.osc('sine', f * 1.51, t, .0006, .04, .05, s); this.souffle('highpass', 5200, .7, t, .0005, .03, .14, s); }
  // séries d'éliminations. n : 1 engin, 3 bombe
  explosion(p = null, n = 1) {
    if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 16), g = n > 2; this.souffle('highpass', 2600, .5, t, .0006, g ? .5 : .09, .9, s); this.souffle('bandpass', 420, .6, t, .002, g ? 2.6 : .42, 1.5, s); this.souffle('lowpass', 170, .7, t + .01, .02, g ? 7 : 1.5, 1.8, s); this.souffle('lowpass', 520, .5, t + .12, .25, g ? 6 : 1.9, .55, s); this.osc('sine', 74, t, .002, g ? 5 : .9, 1.2, s, 21); this.osc('sine', 46, t + .05, .05, g ? 7 : 1.3, .8, s, 17);
    for (let i = 0; i < (g ? 26 : 9); i++) this.souffle('bandpass', 700 + Math.random() * 2600, 2.2, t + .3 + Math.random() * (g ? 6 : 1.5), .002, .05 + Math.random() * .1, .10 + Math.random() * .16, s); if (!p || g) this.sonne?.(g ? .9 : .4);
  }
  sirene(d = 0) {
    if (this.sir) { const { o, g } = this.sir, t = this.c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .15); for (const x of o) x.stop(t + 1); this.sir = null; } if (!d || this.muet) return; const t = this.c.currentTime, g = this.c.createGain(), f = this.c.createBiquadFilter(), o = [0, 1].map(i => { const x = this.c.createOscillator(); x.type = 'sawtooth'; for (let k = 0; k < d + 1; k += 2) { x.frequency.linearRampToValueAtTime((i ? 1.006 : 1) * 610, t + k + 1); x.frequency.linearRampToValueAtTime((i ? 1.006 : 1) * 290, t + k + 2); } x.frequency.setValueAtTime(290, t); x.connect(f); x.start(t); x.stop(t + d + 1.5); return x; }); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.17, t + .8); f.connect(g); g.connect(this.g); this.sir = { o, g };
  }
  moteur(oui) {
    if (this.mot) { const { o, g } = this.mot, t = this.c.currentTime; g.gain.setTargetAtTime(0, t, .05); for (const x of o) x.stop(t + .4); this.mot = null; } if (!oui || this.muet) return; const t = this.c.currentTime, g = this.c.createGain(), f = this.c.createBiquadFilter(), o = [82, 123.5, 329].map((h, i) => { const x = this.c.createOscillator(); x.type = i === 2 ? 'triangle' : 'sawtooth'; x.frequency.setValueAtTime(h * .7, t); x.frequency.exponentialRampToValueAtTime(h * 1.35, t + 6); x.connect(f); x.start(t); return x; }); f.type = 'lowpass'; f.frequency.value = 760; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.15, t + .2); f.connect(g); g.connect(this.g); this.mot = { o, g };
  }
  siffle(p) { if (this.a('siffle')) return void this.jouer('siffle', { p, g: 2, r: hasard(.92, 1.1), ref: 1.6, rev: .16, prio: 3, son: false }); if (this.muet) return; this.souffle('bandpass', 3200, 2.5, this.c.currentTime, .004, .07, .25, this.lieu(p, 1)); }
  // pistolet laser : claquement d'arc, note qui plonge, puis crépitement
  arc(p, mur) { const t = this.c.currentTime + .005, s = this.lieu(p, 6), v = (p ? 1 : .55) * (mur ? .4 : 1); this.osc('sawtooth', 1900, t, .002, .20, v * .22, s, 210); this.osc('square', 940, t + .01, .002, .26, v * .10, s, 95); this.osc('sine', 128, t, .002, .30, v * .8, s, 42); this.souffle('bandpass', 4200, 1.4, t, .001, .10, v * .55, s); for (let i = 0; i < 5; i++) this.souffle('highpass', 5200, 2, t + .08 + i * hasard(.035, .06), .001, .018, v * (.28 - i * .045), s); }
  // clavier de la mallette
  toucheCode(p, ok) { if (this.muet || !this.c) return; const t = this.c.currentTime + .005, s = p ? this.lieu(p, 3) : this.g, v = p ? .5 : .13; if (ok) { this.osc('square', 1180, t, .002, .09, v, s); this.osc('square', 1570, t + .11, .002, .20, v, s); } else { this.osc('square', 1480 + Math.random() * 60, t, .002, .065, v * .8, s); this.souffle('highpass', 3000, 1, t, .001, .015, v * 1.4, s); } }
  arcImpact(p) { if (this.muet || !this.c) return; const t = this.c.currentTime + .01, s = this.lieu(p, 5); this.osc('sine', 92, t, .002, .38, 1.0, s, 30); this.souffle('lowpass', 900, .6, t, .002, .30, .8, s); this.souffle('bandpass', 3100, 2.2, t, .001, .16, .5, s); this.osc('triangle', 620, t, .002, .24, .16, s, 110); }
  signal(k = 0) { if (this.muet) return; const t = this.c.currentTime; [440, 660, 880].slice(0, k + 1).forEach((f, i) => this.osc('sine', f, t + i * .11, .005, .22, .2, this.g)); }
}
