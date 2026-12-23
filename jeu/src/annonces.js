// Voix radio : drone, missile, bombe et R&D. Un fichier par phrase dans assets/annonces, à remplacer librement (même nom, ou voir annonces.json).
const DOS = './assets/annonces/';
export class Annonces {
  constructor(S) { this.S = S; this.L = {}; this.file = []; this.fin = 0; this.volume = .9; }
  async charger() { try { const j = await (await fetch(DOS + 'annonces.json')).json(); for (const [k, v] of Object.entries(j.voix || {})) this.L[k] = { url: DOS + v.fichier, texte: v.texte }; } catch { /* sans voix, le jeu marche pareil */ } }
  async son(k) { const e = this.L[k]; if (!e || !this.S.c) return null; return e.b ??= await (e.p ??= fetch(e.url).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => b && this.S.c.decodeAudioData(b)).catch(() => null)); }
  // urgent : coupe la phrase en cours ; sinon elle attend son tour, et se perd si elle arrive trop tard
  async dire(k, urgent = false) {
    this.derniere = k; const S = this.S; if (!this.L[k] || S.muet || !S.c || !S.B || this.volume <= 0) return; const t0 = S.c.currentTime, b = await this.son(k); if (!b) return; const c = S.c, t = c.currentTime; if (t - t0 > 2.5) return;
    if (urgent && this.en) { try { this.en.stop(); } catch { /* déjà finie */ } this.fin = 0; } const d = Math.max(t, this.fin + .12); if (d - t > 5) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = .85 * this.volume; s.connect(g); g.connect(S.B.ui); s.start(d); this.fin = d + b.duration; this.en = s; s.onended = () => { if (this.en === s) this.en = null; s.disconnect(); g.disconnect(); };
  }
}
