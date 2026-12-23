// Accueil de BismilShot : logo au pochoir et décor du menu, entièrement dessinés ici.
import * as THREE from 'three';

// lettres : [largeur, tracé]. Coins cassés, attaches de pochoir ajoutées ensuite.
const L = {
  B: [66, 'M0 0H54L66 12V42L58 50L66 58V88L54 100H0ZM21 19V41H45V19ZM21 59V81H45V59Z'], I: [21, 'M0 0H21V100H0Z'], S: [64, 'M12 0H64V19H21V40H52L64 52V88L52 100H0V81H43V60H12L0 48V12Z'],
  M: [84, 'M0 0H22L42 38L62 0H84V100H63V40L49 66H35L21 40V100H0Z'], L: [56, 'M0 0H21V80H56V100H0Z'], H: [66, 'M0 0H21V40H45V0H66V100H45V60H21V100H0Z'], T: [62, 'M0 0H62V20H41V100H21V20H0Z'],
};
export function dessinerLogo(e) {
  const n = 'l' + Math.random().toString(36).slice(2, 7); let x = 0, a = '', b = ''; const mot = 'BISMILSHOT', coupes = [];
  [...mot].forEach((c, i) => {
    if (c === 'O') { b += `<g transform="translate(${x} 0)"><path fill-rule="evenodd" d="M50 2A48 48 0 1 1 49.9 2ZM50 20A30 30 0 1 0 50.1 20Z"/><path d="M47 -8H53V34H47ZM47 66H53V108H47ZM-6 47H34V53H-6ZM66 47H106V53H66Z"/><circle cx="50" cy="50" r="5"/></g>`; for (const r of [45, 135, 225, 315]) coupes.push(`<rect x="${x + 47}" y="-4" width="6" height="28" transform="rotate(${r} ${x + 50} 50)"/>`); x += 112; return; }
    const [w, d] = L[c], g = `<path fill-rule="evenodd" transform="translate(${x} 0)" d="${d}"/>`; if (i < 6) a += g; else b += g; if (c === 'B') coupes.push(`<rect x="${x + 30}" y="-2" width="5" height="104"/>`); if (c === 'H') coupes.push(`<rect x="${x + 30.5}" y="30" width="5" height="40"/>`); if (c === 'S') coupes.push(`<rect x="${x + 30}" y="-2" width="5" height="24"/><rect x="${x + 30}" y="78" width="5" height="24"/>`); x += w + (i === 5 ? 20 : 9);
  });
  const W = x - 9; e.innerHTML = `<svg viewBox="-8 -12 ${W + 16} 124" role="img" aria-label="BismilShot"><defs><mask id="${n}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${W + 40}" height="140"><rect x="-20" y="-20" width="${W + 40}" height="140" fill="#fff"/><g fill="#000">${coupes.join('')}<path d="M-10 71L${W + 10} 34V36.5L-10 74.5Z"/></g></mask></defs><g mask="url(#${n})"><g fill="#ece6d6">${a}</g><g fill="#d8452a">${b}</g></g></svg>`;
}
// ---------------------------------------------------------------- décor : le poste de commandement, à l'aube, et son commandant
// Deux rendus maison (scène et personnage BismilShot : Orsan Veld), codés en puissance pour garder les ombres et la brume lumineuse.
const VUE = 1 / 1.07, FORMAT = 16 / 9, CALME = matchMedia('(prefers-reduced-motion: reduce)');
const LAMPE = [.265, .27], PORTE = [.70, .36]; // dans l'image, depuis le haut à gauche
const CADRE = [.413, .055, .3969, .945]; // place du commandant dans l'image : gauche, haut, largeur, hauteur
const visible = id => { const e = document.getElementById(id); return e && !e.hidden; };
// décode une image en lumière linéaire ; la transparence reste telle quelle
function lire(url, fait) {
  const f16 = THREE.DataUtils.toHalfFloat, im = new Image(); im.onload = () => {
    const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const s = g.getImageData(0, 0, W, H).data, d = new Uint16Array(W * H * 4), L = Uint16Array.from({ length: 256 }, (_, i) => f16(3 * (i / 255) ** 2.4)), A = Uint16Array.from({ length: 256 }, (_, i) => f16(i / 255));
    for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4, o = (H - 1 - y) * W * 4; x < W; x++, i += 4, o += 4) { d[o] = L[s[i]]; d[o + 1] = L[s[i + 1]]; d[o + 2] = L[s[i + 2]]; d[o + 3] = A[s[i + 3]]; }
    fait(d, W, H);
  }; im.src = url;
}
// le commandant : une toile collée à l'écran, qui respire et suit la souris un peu plus que le décor
function commandant(v) {
  const t = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const u = { uT: { value: t }, uR: { value: new THREE.Vector4(0, 0, 1, 1) }, uS: { value: 0 }, uV: { value: 0 }, uL: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, fog: false,
    vertexShader: 'uniform vec4 uR; varying vec2 vU; void main() { vU = uv; gl_Position = vec4(uR.xy + uv * uR.zw, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uT; uniform float uS, uV, uL; varying vec2 vU;
      void main() {
        // poitrine et épaules se soulèvent, la tête suit à peine
        float c = smoothstep(0.98, 0.62, vU.y) * smoothstep(0.0, 0.34, vU.y), h = smoothstep(0.60, 0.95, vU.y);
        vec2 p = vU; p.y -= uS * (0.0036 * c + 0.0021 * h); p.x += (vU.x - 0.46) * uS * -0.0060 * c + uV * 0.0016 * h;
        vec4 k = texture2D(uT, p); if (k.a < 0.004) discard; gl_FragColor = vec4(k.rgb * mix(1.0, uL, 0.35), k.a);
      }` }));
  m.frustumCulled = false; m.renderOrder = -5; m.visible = false; m.userData.pret = false; lire('./assets/menu/commandant.webp', (d, W, H) => { t.dispose(); t.image = { data: d, width: W, height: H }; t.needsUpdate = true; m.userData.pret = true; });
  m.onBeforeRender = () => {
    const n = performance.now() / 1000, mou = CALME.matches ? 0 : 1, dx = v.x * .020, dy = v.y * .010, x0 = (CADRE[0] - dx - (v.u - v.w / 2)) / v.w, y1 = 1 - (CADRE[1] + dy - (1 - v.v - v.h / 2)) / v.h;
    u.uR.value.set(x0 * 2 - 1, (y1 - CADRE[3] / v.h) * 2 - 1, CADRE[2] / v.w * 2, CADRE[3] / v.h * 2); const r = n * 1.35; u.uS.value = mou * (Math.sin(r) + .28 * Math.sin(r * 2 + .6)); u.uV.value = mou * (Math.sin(n * .31) + .5 * Math.sin(n * .73)); u.uL.value = v.lampe ?? 1; m.material.uniformsNeedUpdate = true;
  }; return m;
}
export function decorMenu() {
  const f16 = THREE.DataUtils.toHalfFloat, t = new THREE.DataTexture(new Uint16Array([f16(.012), f16(.013), f16(.012), f16(1)]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  lire('./assets/menu/hangar.webp', (d, W, H) => { t.dispose(); t.image = { data: d, width: W, height: H }; t.needsUpdate = true; });
  // cadrage : remplit l'écran sans déformer, suit la souris de loin, et recule quand on montre l'opérateur en pied
  const v = { u: .5, v: .5, h: VUE, w: VUE, x: 0, y: 0, mx: 0, my: 0, vu: 0 }; addEventListener('pointermove', e => { v.mx = e.clientX / innerWidth - .5; v.my = e.clientY / innerHeight - .5; }, { passive: true });
  let avant = 0; t.updateMatrix = () => {
    const n = performance.now(), dt = Math.min(.1, (n - avant) / 1000), k = avant ? 1 - Math.exp(-dt * 4) : 1, a = innerWidth / innerHeight, arme = visible('classes'), pied = visible('perso'), etroit = innerWidth <= 900; avant = v.vu = n;
    const h = Math.min(arme ? .62 : pied ? .985 : VUE, .985 * FORMAT / a), w = h * a / FORMAT; v.h += (h - v.h) * k; v.w = v.h * a / FORMAT; const mou = CALME.matches ? 0 : 1; v.x += (v.mx * mou - v.x) * (1 - Math.exp(-dt * 2.2)); v.y += (v.my * mou - v.y) * (1 - Math.exp(-dt * 2.2));
    const cu = arme ? .20 : etroit ? .60 : .5, cv = arme ? .60 : .5; v.cu = (v.cu ?? cu) + (cu - (v.cu ?? cu)) * k; v.cv = (v.cv ?? cv) + (cv - (v.cv ?? cv)) * k;
    const borne = (x, l) => Math.max(l / 2, Math.min(1 - l / 2, x)); v.u = borne(v.cu + v.x * .024 + Math.sin(n / 5200) * .003 * mou, v.w); v.v = borne(v.cv - v.y * .016 + Math.sin(n / 7100) * .002 * mou, v.h);
    t.matrix.set(v.w, 0, v.u - v.w / 2, 0, v.h, v.v - v.h / 2, 0, 0, 1);
  };
  t.commandant = commandant(v); ambiance(v); return t;
}
// poussière dans la lumière, brume qui dérive et lampe fatiguée, dessinées par-dessus l'image
function ambiance(v) {
  const c = document.createElement('canvas'); c.id = 'ambiance'; c.setAttribute('aria-hidden', 'true'); document.getElementById('ecran').after(c); const g = c.getContext('2d'), al = (a, b) => a + Math.random() * (b - a);
  const rond = (n, L) => { const q = document.createElement('canvas'); q.width = q.height = n; const x = q.getContext('2d'), d = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); L.forEach(([p, a]) => d.addColorStop(p, a)); x.fillStyle = d; x.fillRect(0, 0, n, n); return q; };
  const grain = rond(32, [[0, 'rgba(255,240,214,1)'], [.55, 'rgba(255,236,206,.75)'], [.8, 'rgba(255,232,198,.18)'], [1, 'rgba(255,230,190,0)']]), voile = rond(256, [[0, 'rgba(214,206,192,.5)'], [.5, 'rgba(206,200,190,.18)'], [1, 'rgba(200,196,188,0)']]), nuit = rond(256, [[0, 'rgba(8,9,9,.80)'], [.45, 'rgba(8,9,9,.52)'], [1, 'rgba(8,9,9,0)']]);
  const P = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2, a: al(0, 6.3), s: al(.4, 1) })), F = Array.from({ length: 7 }, (_, i) => ({ x: i / 7, y: al(.44, .60), r: al(.20, .38), s: al(.004, .010), a: al(.35, .9) }));
  const G = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() })); let av = 0, panne = 0, attente = 4, k = 1; const jour = (u, w) => { const a = Math.max(0, w - LAMPE[1]), l = Math.exp(-(((u - LAMPE[0]) / (.02 + a * .50)) ** 2)) * (a > 0 && a < .30 ? 1 : 0), p = Math.exp(-(((u - PORTE[0]) / .19) ** 2) - ((w - PORTE[1] - .10) / .30) ** 2); return Math.min(1, l * .9 + p * .75); };
  (function tour(n) {
    requestAnimationFrame(tour); if (n - av < 31) return; const dt = Math.min(.1, (n - av) / 1000), la = n - v.vu < 250 && !CALME.matches && !visible('classes'); av = n; c.hidden = !la; if (!la) return;
    const W = Math.round(innerWidth / 1.5), H = Math.round(innerHeight / 1.5); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.clearRect(0, 0, W, H); const X = u => (u - v.u + v.w / 2) / v.w * W, Y = w => (w - (1 - v.v) + v.h / 2) / v.h * H, E = H / v.h;
    // la lampe grésille de temps en temps
    if ((attente -= dt) < 0) { panne = al(.15, .7); attente = al(6, 17); } const but = panne > 0 ? (Math.random() < .5 ? al(.1, .5) : 1) : 1; panne -= dt; k += (but - k) * Math.min(1, dt * 26); v.lampe = k; if (k < .985) { const r = E * .62; g.globalAlpha = 1 - k; g.drawImage(nuit, X(LAMPE[0]) - r / 2, Y(LAMPE[1] + .13) - r / 2, r, r); }
    g.globalCompositeOperation = 'lighter'; for (const f of F) { f.x = (f.x + f.s * dt + 1.3) % 1.3; const r = f.r * E * 1.7, u = f.x - .15; g.globalAlpha = f.a * .16 * (.35 + jour(u, f.y)) * Math.min(1, f.x * 6, (1.3 - f.x) * 6); g.drawImage(voile, X(u) - r / 2, Y(f.y) - r * .22, r, r * .44); }
    // pluie, seulement dans l'ouverture de la porte et hors de la silhouette du commandant
    const x0 = X(.755), x1 = X(.868), y0 = Y(.205), y1 = Y(.60); g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.lineCap = 'round'; for (const p of G) { p.y += dt * (1.5 + 1.5 * p.z); if (p.y > 1.1) { p.y = -.1; p.x = Math.random(); } const l = (.020 + .050 * p.z) * E, x = x0 + p.x * (x1 - x0), y = y0 + p.y * (y1 - y0); g.globalAlpha = .05 + .13 * p.z; g.strokeStyle = '#fff'; g.lineWidth = .5 + p.z * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * .10, y + l); g.stroke(); } g.restore();
    for (const p of P) { p.a += dt * p.s; p.x = (p.x + dt * (.004 + .010 * p.z) * (1 + .6 * Math.sin(p.a)) + 1) % 1; p.y = (p.y + dt * .006 * Math.sin(p.a * .7 + p.s * 9) - dt * .0016 + 1) % 1; const q = 1 + p.z * .25, u = .5 + (p.x - .5) * 1.1 + (v.u - .5) * p.z * -.6, l = jour(u, p.y), r = (1 + p.z * 5.2) * H / 720 * q; g.globalAlpha = Math.max(.02, l * (p.y < .72 && Math.abs(u - LAMPE[0]) < .2 ? k : 1)) * (.62 - .42 * p.z) * (.7 + .3 * Math.sin(p.a * 2)); g.drawImage(grain, X(u) - r, Y(p.y) - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  })(0);
}
