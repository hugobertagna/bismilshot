// Tous les bruitages sont synthétisés ici : aucun fichier audio.
const BPM = 122; // rythme des lumières de la map
export class Son {
  constructor() { this.volume = .8; this.pos = { x: 0, y: 0, z: 0 }; }
  demarrer() {
    if (this.c) { if (this.volume > 0) this.c.resume(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.connect(c.destination);
    this.g = c.createGain(); this.g.connect(lim); const n = this.bruit = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.regler(this.volume);
  }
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
  // chaque arme a sa voix : h hauteur, d durée, v volume, feutre = silencieux
  tir(p, { h = 1, d = 1, v: vol = 1, feutre, lourd } = {}) {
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
  recharge(genre, p, vit = 1) { const v = p ? .35 : .3, c = (f, k, t) => this.clic(f, v * k, p, t / vit); if (genre === 'Poing') { c(1700, .9, .26); c(1000, .7, .5); c(1200, 1.3, 1.17); c(2300, 1.4, 1.46); return; } c(1500, 1, .42); c(900, .8, .62); c(1800, 1, 1.72); c(1100, 1.4, 2.05); if (genre === 'Recharge_complete') { c(2100, 1.2, 2.52); c(1300, 1.5, 2.72); } }
  verrou(p) { const v = p ? .3 : .3; this.clic(2100, v, p, .20); this.clic(1250, v * 1.4, p, .44); }
  pas(p, fort = 1) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2); this.souffle('lowpass', 340 + Math.random() * 200, .8, t, .002, .07, (p ? .5 : .13) * fort, s); this.souffle('bandpass', 1900, 1, t + .01, .001, .025, (p ? .10 : .03) * fort, s); }
  // touche confirmée : un « tic » sec et court, plus clair à la tête
  touche(tete) { if (this.muet) return; const t = this.c.currentTime, h = 1 + Math.random() * .05; this.souffle('highpass', 5200, .8, t, .0005, .022, .34, this.g); this.souffle('bandpass', 2600 * h, 3.5, t, .0005, .035, .42, this.g); this.osc('sine', 1750 * h, t, .0005, .035, .20, this.g, 1150); if (tete) { this.osc('sine', 3150, t + .012, .0005, .13, .17, this.g); this.osc('sine', 4720, t + .012, .0005, .09, .08, this.g); } }
  // élimination : coup sourd puis deux notes qui montent
  mort(tete) { if (this.muet) return; const t = this.c.currentTime + .02; this.osc('sine', 210, t, .001, .12, .55, this.g, 62); this.souffle('bandpass', 1500, 1.2, t, .0005, .05, .34, this.g); [[784, .035], [1175, .10], ...(tete ? [[1568, .165]] : [])].forEach(([f, d]) => { this.osc('triangle', f, t + d, .002, .20, .17, this.g); this.osc('sine', f * 2, t + d, .002, .12, .05, this.g); }); }
  lame(p) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2.5); this.souffle('bandpass', 1700, 1.4, t + .05, .05, .11, p ? .5 : .28, s); this.souffle('highpass', 4200, 1, t + .08, .02, .07, p ? .2 : .1, s); }
  entaille(p) { if (this.muet) return; const t = this.c.currentTime, s = this.lieu(p, 2.5), v = p ? .8 : .5; this.souffle('lowpass', 900, .8, t, .001, .09, v, s); this.souffle('bandpass', 3100, 2, t, .001, .05, v * .6, s); this.osc('sine', 150, t, .001, .10, v * .8, s, 55); }
  grimpe() { if (this.muet) return; const t = this.c.currentTime; this.souffle('lowpass', 700, .7, t, .02, .12, .22, this.g); this.souffle('bandpass', 1300, .9, t + .13, .01, .10, .14, this.g); }
  blesse() { if (this.muet) return; const t = this.c.currentTime; this.souffle('lowpass', 700, 1, t, .001, .10, .5, this.g); this.osc('sine', 120, t, .001, .12, .4, this.g, 60); }
  siffle(p) { if (this.muet) return; this.souffle('bandpass', 3200, 2.5, this.c.currentTime, .004, .07, .25, this.lieu(p, 1)); }
  signal(k = 0) { if (this.muet) return; const t = this.c.currentTime; [440, 660, 880].slice(0, k + 1).forEach((f, i) => this.osc('sine', f, t + i * .11, .005, .22, .2, this.g)); }
}
