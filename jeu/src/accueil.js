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
// ciel de fumée éclairé par derrière, et silhouettes de toits : un décor inventé, tiré d'un bruit
export function decorMenu() {
  const W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, '#080908'); f.addColorStop(.42, '#14140f'); f.addColorStop(.78, '#4a3a22'); f.addColorStop(1, '#6d4c26'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  const h = g.createRadialGradient(W * .93, H * .34, 10, W * .93, H * .34, W * .46); h.addColorStop(0, 'rgba(255,206,128,.80)'); h.addColorStop(.25, 'rgba(226,142,66,.38)'); h.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = h; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 190; i++) { const x = W * (.28 + r() * .8), y = H * (r() * .95), q = 60 + r() * 210, k = r() < .55 ? '12,11,9' : '214,160,96', d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${k},${.03 + r() * .08})`); d.addColorStop(1, `rgba(${k},0)`); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (const [y0, col, pas, am] of [[.60, 'rgba(58,44,27,.78)', 120, 120], [.70, 'rgba(24,20,14,.92)', 170, 130]]) { g.fillStyle = col; let x = W * .3; while (x < W) { const w = pas * (.45 + r()), y = H * y0 - r() * am; g.fillRect(x, y, w + 1, H); if (r() < .5) g.fillRect(x + w * .3, y - 34 - r() * 40, 4, 80); if (r() < .35) g.fillRect(x + w * .55, y - 22, w * .22, 30); x += w; } }
  const b = g.createLinearGradient(0, H * .55, 0, H); b.addColorStop(0, 'rgba(9,9,7,0)'); b.addColorStop(1, 'rgba(9,9,7,.96)'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  const p = g.createLinearGradient(0, 0, W * .6, 0); p.addColorStop(0, 'rgba(8,9,8,.95)'); p.addColorStop(1, 'rgba(8,9,8,0)'); g.fillStyle = p; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
