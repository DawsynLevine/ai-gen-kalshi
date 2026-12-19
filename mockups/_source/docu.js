// "Docu" style, matched to IMG_1478.mov: monochrome, glowing monospace numbers,
// boxed micro-labels, karaoke captions (spoken words white, upcoming gray), AD tag in promo section.
const path = require('path');
const L = require('./lib');
const MF = 'file://' + path.join(__dirname, 'node_modules/@fontsource/montserrat/files/');
const JF = 'file://' + path.join(__dirname, 'node_modules/@fontsource/jetbrains-mono/files/');
const W = 1080, H = 1920;
const BONUS = '$50'; // <- your brief says $50; the example video says $55. Change here.

const C = (y, inner, extra = '') => `<div style="position:absolute;left:0;width:${W}px;top:${y}px;text-align:center;${extra}">${inner}</div>`;
const glow = 'text-shadow:0 0 18px rgba(255,255,255,.85),0 0 60px rgba(255,255,255,.35)';

const boxLabel = (t, y) => C(y, `<span style="display:inline-block;border:2px solid #9a9a9a;padding:7px 16px;font:700 21px Mono;letter-spacing:.22em;color:#cfcfcf">${t}</span>`);
const mono = (t, y, size = 150, color = '#fff') => C(y, `<div style="font:800 ${size}px Mono;color:${color};${color === '#fff' ? glow : ''};letter-spacing:-.02em;line-height:1">${t}</div>`);
const sub = (t, y, c = '#8a8a8a') => C(y, `<div style="font:700 19px Mono;letter-spacing:.3em;color:${c}">${t}</div>`);
const ad = () => `<div style="position:absolute;right:70px;top:150px;border:2px solid #777;padding:4px 10px;font:700 18px Mono;letter-spacing:.2em;color:#aaa">AD</div>`;

function karaoke(text, lit) {
  const ws = text.split(' ');
  const html = ws.map((w, i) => `<span style="color:${i < lit ? '#fff' : '#555'};${i < lit ? 'text-shadow:0 0 14px rgba(255,255,255,.45)' : ''}">${w}</span>`).join(' ');
  return C(1480, `<div style="font:800 50px Mont;line-height:1.25;padding:0 90px">${html}</div>`);
}
const fig = (x, o = {}) => L.figure(x, { y: 1190, ...o });

function iconBox(t, x, y, w = 170, h = 96) {
  return `<div style="position:absolute;left:${x - w / 2}px;top:${y}px;width:${w}px;height:${h}px;border:3px solid #fff;border-radius:10px;display:flex;align-items:center;justify-content:center;font:800 30px Mono;color:#fff;box-shadow:0 0 22px rgba(255,255,255,.35)">${t}</div>`;
}
function stamp(t, y) {
  return C(y, `<span style="display:inline-block;transform:rotate(-9deg);background:#fff;color:#000;border:6px solid #000;outline:4px solid #fff;padding:10px 34px;font:800 64px Mono;letter-spacing:.06em;box-shadow:0 0 40px rgba(255,255,255,.6)">${t}</span>`);
}
function svgIcon(kind, x, y, s = 170, labelText = '') {
  const P = {
    ballot: '<rect x="20" y="45" width="85" height="65" rx="6"/><path d="M45 45V30H80V45 M48 30L62 12L76 30"/><text x="62" y="88" font-size="18" text-anchor="middle" fill="#fff" stroke="none" font-family="Mono" font-weight="800">VOTE</text>',
    court: '<path d="M14 44L62 16L110 44Z M22 52H102 M30 56V96 M50 56V96 M74 56V96 M94 56V96 M16 102H108 M12 112H112"/>',
    gavel: '<path d="M30 40L62 8L84 30L52 62Z M58 56L104 102 M14 112H70"/>',
    cloud: '<path d="M30 80H95A22 22 0 0 0 92 36A30 30 0 0 0 36 44A19 19 0 0 0 30 80Z"/>',
    chart: '<path d="M18 100H108 M22 84L48 60L66 72L102 30 M86 30H102V46"/>',
    pct: '<circle cx="38" cy="38" r="14"/><circle cx="86" cy="86" r="14"/><path d="M96 24L28 100"/>',
    coin: '<circle cx="62" cy="62" r="40"/><circle cx="62" cy="62" r="30" opacity=".5"/><text x="62" y="76" font-size="40" text-anchor="middle" fill="#fff" stroke="none" font-family="Mono" font-weight="800">$</text>',
  };
  const lab = labelText ? `<div style="position:absolute;top:${s + 10}px;width:100%;text-align:center;font:700 17px Mono;letter-spacing:.25em;color:#8a8a8a">${labelText}</div>` : '';
  return `<div style="position:absolute;left:${x - s / 2}px;top:${y}px;width:${s}px"><svg style="filter:drop-shadow(0 0 10px rgba(255,255,255,.6))" width="${s}" height="${s}" viewBox="0 0 125 125"><g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">${P[kind]}</g></svg>${lab}</div>`;
}
function lineChart(y, progress = 1, drop = false) {
  const pts = [[0, 300], [60, 270], [110, 285], [170, 235], [230, 250], [290, 190], [350, 205], [410, 140], [470, 150], [530, 80], [600, 40]];
  const n = Math.max(2, Math.round(pts.length * progress));
  const d = pts.slice(0, n).map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
  return `<svg style="position:absolute;left:${(W - 640) / 2}px;top:${y}px;filter:drop-shadow(0 0 8px #fff)" width="640" height="340" viewBox="-20 0 640 340">
   <path d="M0 330H620 M0 330V0" stroke="#555" stroke-width="2" fill="none"/><path d="${d}" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/></svg>`;
}
function phoneCoin(y) {
  return `<div style="position:absolute;left:${(W - 300) / 2}px;top:${y}px;width:300px;height:560px;border:4px solid #fff;border-radius:44px;box-shadow:0 0 24px rgba(255,255,255,.35)">
   <div style="position:absolute;left:100px;top:16px;width:100px;height:8px;border-radius:4px;background:#bbb"></div></div>` + svgIcon('coin', W / 2, y + 220, 120);
}
function codeBox(y, w = 600) {
  return `<div style="position:absolute;left:${(W - w) / 2}px;top:${y}px;width:${w}px;padding:22px 0;border:4px dashed #cfcfcf;border-radius:16px;background:rgba(255,255,255,.12);text-align:center;font:800 72px Mono;letter-spacing:.08em;color:#fff;${glow};box-shadow:0 0 30px rgba(255,255,255,.2)">CHRISTMAS</div>`;
}
function tradeArrow(y) {
  return `<div style="position:absolute;left:150px;top:${y}px;font:800 96px Mono;color:#fff;${glow}">$25</div>
   <div style="position:absolute;left:150px;top:${y - 40}px;font:700 18px Mono;letter-spacing:.3em;color:#888">YOU TRADE</div>
   <div style="position:absolute;left:400px;top:${y + 52}px;width:240px;border-top:5px dotted #bbb"></div>
   <div style="position:absolute;right:150px;top:${y}px;font:800 96px Mono;color:#fff;${glow}">${BONUS}</div>
   <div style="position:absolute;right:150px;top:${y - 40}px;font:700 18px Mono;letter-spacing:.3em;color:#888">BONUS</div>`;
}
const DISC = ['AD · 18+ · NEW USERS ONLY · [CONFIRM ELIGIBILITY]', 'BONUS PAID AS TRADING CREDIT · TERMS APPLY · [CONFIRM]', 'NOT FINANCIAL ADVICE · TRADING INVOLVES RISK OF LOSS'];
function endCard() {
  return C(520, `<div style="font:800 76px Mono;letter-spacing:.3em;color:#fff;${glow}">KALSHI</div>`) + sub('ENTER CODE', 650, '#aaa') + codeBox(700) +
    sub(`TRADE $25 → GET ${BONUS} BONUS`, 880, '#ddd') + C(940, `<span style="display:inline-block;border:2px solid #aaa;padding:6px 16px;font:700 20px Mono;letter-spacing:.22em;color:#ddd">LINK IN BIO</span>`) +
    DISC.map((d, i) => sub(d, 1030 + i * 34, '#8a8a8a')).join('');
}

function page(body, o = {}) {
  const bg = o.flash ? 'radial-gradient(ellipse at 50% 45%,#8a8a8a,#2a2a2a 55%,#050505 90%)' : 'radial-gradient(ellipse at 50% 40%,#1d1d1d,#080808 55%,#000 85%)';
  return `<!doctype html><html><head><style>
  @font-face{font-family:Mont;font-weight:800;src:url(${MF}montserrat-latin-800-normal.woff2)}
  @font-face{font-family:Mono;font-weight:700;src:url(${JF}jetbrains-mono-latin-700-normal.woff2)}
  @font-face{font-family:Mono;font-weight:800;src:url(${JF}jetbrains-mono-latin-800-normal.woff2)}
  html,body{margin:0;background:#000}.frame{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${bg}}
  </style></head><body><div class="frame">${body}</div></body></html>`;
}

module.exports = { W, H, BONUS, C, boxLabel, mono, sub, ad, karaoke, fig, iconBox, stamp, svgIcon, lineChart, phoneCoin, codeBox, tradeArrow, endCard, page };
