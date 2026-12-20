// Visual style matched to the IMG_1478 reference: monochrome, glowing monospace numbers,
// boxed micro-labels, karaoke captions, AD tag during the promo.
const path = require('path');
const ROOT = path.join(__dirname, '..');
const MF = 'file://' + path.join(ROOT, 'node_modules/@fontsource/montserrat/files/');
const JF = 'file://' + path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files/');
const W = 1080, H = 1920, FIG_Y = 1190;
const GLOW = 'text-shadow:0 0 18px rgba(255,255,255,.85),0 0 60px rgba(255,255,255,.35)';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const C = (y, inner) => `<div style="position:absolute;left:0;width:${W}px;top:${y}px;text-align:center">${inner}</div>`;
const label = (t, y) => C(y, `<span style="display:inline-block;border:2px solid #9a9a9a;padding:7px 16px;font:700 21px Mono;letter-spacing:.22em;color:#cfcfcf">${esc(t)}</span>`);
const mono = (t, y, size = 150, dim = false) => C(y, `<div style="font:800 ${size}px Mono;color:${dim ? '#888' : '#fff'};${dim ? '' : GLOW};letter-spacing:-.02em;line-height:1">${esc(t)}</div>`);
const sub = (t, y, c = '#8a8a8a') => C(y, `<div style="font:700 19px Mono;letter-spacing:.3em;color:${c}">${esc(t)}</div>`);
const adTag = () => `<div style="position:absolute;right:70px;top:150px;border:2px solid #777;padding:4px 10px;font:700 18px Mono;letter-spacing:.2em;color:#aaa">AD</div>`;

function caption(words, lit) {
  const html = words.map((w, i) => `<span style="color:${i < lit ? '#fff' : '#555'};${i < lit ? 'text-shadow:0 0 14px rgba(255,255,255,.45)' : ''}">${esc(w.toUpperCase())}</span>`).join(' ');
  return C(1480, `<div style="font:800 50px Mont;line-height:1.25;padding:0 90px">${html}</div>`);
}

function figure(x, o = {}) {
  const s = (o.scale || 1) * 1.2, w = 150 * s, h = 235 * s;
  const fill = o.gray ? '#5d5d5d' : '#fff';
  const glow = o.gray ? '' : 'filter:drop-shadow(0 0 14px rgba(255,255,255,.85)) drop-shadow(0 0 40px rgba(255,255,255,.35));';
  let arms = '';
  if (o.arms === 'up') arms = `<path d="M44 112 L18 40 M106 112 L132 40" stroke="${fill}" stroke-width="20" stroke-linecap="round"/>`;
  if (o.arms === 'point') arms = `<path d="M104 120 L160 80" stroke="${fill}" stroke-width="20" stroke-linecap="round"/>`;
  const tag = o.tag ? `<div style="position:absolute;left:50%;top:-56px;transform:translateX(-50%);white-space:nowrap;border:2px solid #fff;border-radius:999px;padding:5px 14px;font:800 17px Mono;letter-spacing:.14em;color:#fff">${esc(o.tag)}</div>` : '';
  return `<div style="position:absolute;left:${x - w / 2}px;top:${(o.y || FIG_Y) - h}px;width:${w}px;height:${h}px;opacity:${o.opacity ?? 1}">${tag}
   <svg width="${w}" height="${h}" viewBox="-20 0 190 235" style="overflow:visible;${glow}">${arms}<circle cx="75" cy="44" r="38" fill="${fill}"/>
   <path d="M75 88 C42 88 36 150 18 235 L132 235 C114 150 108 88 75 88Z" fill="${fill}"/></svg></div>`;
}

const ICONS = {
  ballot: '<rect x="20" y="45" width="85" height="65" rx="6"/><path d="M45 45V30H80V45 M48 30L62 12L76 30"/><text x="62" y="88" font-size="18" text-anchor="middle" fill="#fff" stroke="none" font-family="Mono" font-weight="800">VOTE</text>',
  court: '<path d="M14 44L62 16L110 44Z M22 52H102 M30 56V96 M50 56V96 M74 56V96 M94 56V96 M16 102H108 M12 112H112"/>',
  gavel: '<path d="M30 40L62 8L84 30L52 62Z M58 56L104 102 M14 112H70"/>',
  cloud: '<path d="M30 80H95A22 22 0 0 0 92 36A30 30 0 0 0 36 44A19 19 0 0 0 30 80Z"/>',
  snow: '<path d="M30 70H95A22 22 0 0 0 92 26A30 30 0 0 0 36 34A19 19 0 0 0 30 70Z"/><path d="M45 88v16M38 96h14M78 88v16M71 96h14"/>',
  chart: '<path d="M18 100H108 M22 84L48 60L66 72L102 30 M86 30H102V46"/>',
  chartdown: '<path d="M18 100H108 M22 30L48 54L66 42L102 90 M86 90H102V74"/>',
  pct: '<circle cx="38" cy="38" r="14"/><circle cx="86" cy="86" r="14"/><path d="M96 24L28 100"/>',
  coin: '<circle cx="62" cy="62" r="40"/><circle cx="62" cy="62" r="30" opacity=".5"/><text x="62" y="76" font-size="40" text-anchor="middle" fill="#fff" stroke="none" font-family="Mono" font-weight="800">$</text>',
  trophy: '<path d="M40 20H85V50A22 22 0 0 1 40 50Z M40 28H25A16 16 0 0 0 42 56 M85 28H100A16 16 0 0 1 83 56 M62 72V90 M45 100H80"/>',
  news: '<path d="M22 22H92V102H30A8 8 0 0 1 22 94Z M92 44H104V94A8 8 0 0 1 96 102 M34 40H80M34 58H80M34 76H66"/>',
  bank: '<path d="M14 44L62 16L110 44Z M22 52H102 M30 56V96 M50 56V96 M74 56V96 M94 56V96 M16 102H108"/>',
  rocket: '<path d="M62 10C80 28 84 56 76 84H48C40 56 44 28 62 10Z M48 70L32 92H48 M76 70L92 92H76 M54 92L62 112L70 92"/><circle cx="62" cy="46" r="8"/>',
  clock: '<circle cx="62" cy="62" r="46"/><path d="M62 62V30 M62 62L84 74"/>',
  calendar: '<rect x="18" y="26" width="88" height="80" rx="8"/><path d="M18 48H106 M40 16V34 M84 16V34"/>',
  phone: '<rect x="36" y="8" width="52" height="108" rx="10"/><path d="M54 18H70"/>',
  building: '<rect x="30" y="14" width="64" height="98"/><path d="M44 30H54M70 30H80M44 50H54M70 50H80M44 70H54M70 70H80M54 112V92H70V112"/>',
  ball: '<circle cx="62" cy="62" r="44"/><path d="M62 40L80 53L73 74H51L44 53Z M62 18V40 M80 53L102 46 M73 74L86 96 M51 74L38 96 M44 53L22 46"/>',
  glove: '<path d="M40 50C40 30 54 20 70 22C90 24 98 40 96 60L92 84H48L40 70Z M48 84V104H92V84 M40 60C30 58 26 70 34 78L44 80"/>',
  thermo: '<path d="M54 20A8 8 0 0 1 70 20V76A18 18 0 1 1 54 76Z"/><path d="M62 40V86"/>',
};
function icon(kind, x, y, s = 200, lab = '') {
  const l = lab ? `<div style="position:absolute;top:${s + 10}px;width:100%;text-align:center;font:700 17px Mono;letter-spacing:.25em;color:#8a8a8a">${esc(lab)}</div>` : '';
  return `<div style="position:absolute;left:${x - s / 2}px;top:${y}px;width:${s}px"><svg style="filter:drop-shadow(0 0 10px rgba(255,255,255,.6))" width="${s}" height="${s}" viewBox="0 0 125 125"><g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">${ICONS[kind] || ICONS.coin}</g></svg>${l}</div>`;
}
const stamp = (t, y) => C(y, `<span style="display:inline-block;transform:rotate(-9deg);background:#fff;color:#000;border:6px solid #000;outline:4px solid #fff;padding:10px 34px;font:800 60px Mono;letter-spacing:.06em;box-shadow:0 0 40px rgba(255,255,255,.6)">${esc(t)}</span>`);
const box = (t, x, y) => C(y, `<span style="display:inline-block;border:3px solid #fff;border-radius:10px;padding:26px 44px;font:800 34px Mono;color:#fff;white-space:nowrap;box-shadow:0 0 22px rgba(255,255,255,.35)">${esc(t)}</span>`);

function chart(y, dir = 'up') {
  let pts = [[0, 300], [60, 270], [110, 285], [170, 235], [230, 250], [290, 190], [350, 205], [410, 140], [470, 150], [530, 80], [600, 40]];
  if (dir === 'crash') pts = pts.slice(0, 9).concat([[500, 320], [600, 325]]);
  if (dir === 'down') pts = pts.map(([x, v]) => [x, 340 - v]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
  return `<svg style="position:absolute;left:${(W - 640) / 2}px;top:${y}px;filter:drop-shadow(0 0 8px #fff)" width="640" height="340" viewBox="-20 0 640 340">
   <path d="M0 330H620 M0 330V0" stroke="#555" stroke-width="2" fill="none"/><path class="draw" pathLength="1" stroke-dasharray="1" d="${d}" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/></svg>`;
}
function bars(y, a, b) {
  return `<div style="position:absolute;left:300px;top:${y + 260 - a.h}px;width:160px;height:${a.h}px;background:#555"></div><div style="position:absolute;left:300px;width:160px;top:${y + 275}px;text-align:center;font:700 18px Mono;letter-spacing:.2em;color:#888">${esc(a.label)}</div>
   <div style="position:absolute;left:620px;top:${y + 260 - b.h}px;width:160px;height:${b.h}px;background:#fff;box-shadow:0 0 30px rgba(255,255,255,.5)"></div><div style="position:absolute;left:620px;width:160px;top:${y + 275}px;text-align:center;font:700 18px Mono;letter-spacing:.2em;color:#ddd">${esc(b.label)}</div>
   <div style="position:absolute;left:260px;top:${y + 262}px;width:560px;border-top:2px solid #555"></div>`;
}
function phone(y) {
  return `<div style="position:absolute;left:${(W - 300) / 2}px;top:${y}px;width:300px;height:560px;border:4px solid #fff;border-radius:44px;box-shadow:0 0 24px rgba(255,255,255,.35)">
   <div style="position:absolute;left:100px;top:16px;width:100px;height:8px;border-radius:4px;background:#bbb"></div></div>` + icon('coin', W / 2, y + 220, 120);
}
function codeBox(code, y, w = 600) {
  return `<div style="position:absolute;left:${(W - w) / 2}px;top:${y}px;width:${w}px;padding:22px 0;border:4px dashed #cfcfcf;border-radius:16px;background:rgba(255,255,255,.12);text-align:center;font:800 72px Mono;letter-spacing:.08em;color:#fff;${GLOW}">${esc(code)}</div>`;
}
function trade(cfg, y) {
  return `<div style="position:absolute;left:150px;top:${y}px;font:800 96px Mono;color:#fff;${GLOW}">${cfg.trade}</div>
   <div style="position:absolute;left:150px;top:${y - 40}px;font:700 18px Mono;letter-spacing:.3em;color:#888">YOU TRADE</div>
   <div style="position:absolute;left:400px;top:${y + 52}px;width:240px;border-top:5px dotted #bbb"></div>
   <div style="position:absolute;right:150px;top:${y}px;font:800 96px Mono;color:#fff;${GLOW}">${cfg.bonus}</div>
   <div style="position:absolute;right:150px;top:${y - 40}px;font:700 18px Mono;letter-spacing:.3em;color:#888">BONUS</div>`;
}
function endCard(cfg) {
  return C(520, `<div style="font:800 76px Mono;letter-spacing:.3em;color:#fff;${GLOW}">KALSHI</div>`) + sub('ENTER CODE', 650, '#aaa') + codeBox(cfg.code, 700) +
    sub(`TRADE ${cfg.trade} → GET ${cfg.bonus} BONUS`, 880, '#ddd') + C(940, `<span style="display:inline-block;border:2px solid #aaa;padding:6px 16px;font:700 20px Mono;letter-spacing:.22em;color:#ddd">LINK IN BIO</span>`) +
    cfg.disclaimer.map((d, i) => sub(d, 1030 + i * 34)).join('');
}

// Lays out a scene's declarative "visual" list top-to-bottom.
function layout(items, cfg) {
  let y = 330, out = '';
  for (const it of items) {
    switch (it.type) {
      case 'label': out += label(it.text, y); y += 72; break;
      case 'big': out += mono(it.text, y, it.size || 150, it.dim); y += (it.size || 150) + 26; break;
      case 'sub': out += sub(it.text, y); y += 48; break;
      case 'icon': out += icon(it.icon, 540, y, it.size || 220, it.label); y += (it.size || 220) + (it.label ? 60 : 30); break;
      case 'icons': it.items.forEach((c, i, a) => { out += icon(c.icon, 540 + (i - (a.length - 1) / 2) * 290, y, 160, c.label); }); y += 230; break;
      case 'box': out += box(it.text, 540, y); y += 140; break;
      case 'stamp': out += stamp(it.text, Math.max(330, y - 150)); break;
      case 'chart': out += chart(y, it.dir); y += 370; break;
      case 'bars': out += bars(y, it.a, it.b); y += 330; break;
      case 'phone': out += phone(y); y += 600; break;
      case 'code': out += codeBox(cfg.code, y); y += 170; break;
      case 'bonus': out += mono(cfg.bonus, y, 170) + C(y + 190, '<div style="font:800 34px Mono;letter-spacing:.35em;color:#ddd">KALSHI</div>'); y += 270; break;
      case 'trade': out += trade(cfg, y + 40); y += 190; break;
      case 'versus': out += figure(300, { y: 1000, tag: it.left }) + mono('v.', 760, 90, true) + icon(it.icon || 'court', 780, 690, 300, it.right); break;
      case 'figure': out += figure(540, it); break;
      case 'crowd': out += [200, 540, 880].map(x => figure(x, { gray: true, scale: .8, opacity: .6 })).join(''); break;
      case 'endcard': out += endCard(cfg); break;
      default: throw new Error('Unknown visual type: ' + it.type);
    }
  }
  return out;
}

function page(body, flash) {
  const bg = flash ? 'radial-gradient(ellipse at 50% 45%,#8a8a8a,#2a2a2a 55%,#050505 90%)' : 'radial-gradient(ellipse at 50% 40%,#1d1d1d,#080808 55%,#000 85%)';
  return `<!doctype html><html><head><style>
  @font-face{font-family:Mont;font-weight:800;src:url(${MF}montserrat-latin-800-normal.woff2)}
  @font-face{font-family:Mono;font-weight:700;src:url(${JF}jetbrains-mono-latin-700-normal.woff2)}
  @font-face{font-family:Mono;font-weight:800;src:url(${JF}jetbrains-mono-latin-800-normal.woff2)}
  html,body{margin:0;background:#000}.f{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${bg}}
  </style></head><body><div class="f">${body}</div></body></html>`;
}

module.exports = { W, H, FIG_Y, GLOW, esc, C, label, mono, sub, adTag, caption, figure, icon, stamp, box, chart, bars, phone, codeBox, trade, endCard, layout, page, ICONS };
