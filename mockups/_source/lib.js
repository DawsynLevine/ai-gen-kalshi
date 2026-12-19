// Shared component library for the reference style (black stage, glowing pawn figures).
const path = require('path');
const FONT = 'file://' + path.join(__dirname, 'node_modules/@fontsource/montserrat/files/');
const W = 1080, H = 1920, G = 1340; // ground line y

const ACC = { gold: '#F7C948', red: '#FF2B2B', white: '#FFFFFF' };
let A = ACC.gold; // current accent
function setAccent(name) { A = ACC[name]; }

function md(t) {
  return t
    .replace(/~~(.+?)~~/g, '<span class="strike">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, `<span style="color:${A};text-shadow:0 0 22px ${A}99">$1</span>`)
    .replace(/!!(.+?)!!/g, `<span style="color:${ACC.red};text-shadow:0 0 22px ${ACC.red}99">$1</span>`);
}
const abs = (x, y, inner, extra = '') =>
  `<div style="position:absolute;left:${x}px;top:${y}px;${extra}">${inner}</div>`;
const center = (y, inner, extra = '') =>
  `<div style="position:absolute;left:0;width:${W}px;top:${y}px;text-align:center;${extra}">${inner}</div>`;

// ---------- text ----------
const label = (t, y, c = '#b9b9b9') =>
  center(y, `<div style="font:700 24px Mont,Inter;letter-spacing:.32em;color:${c}">${md(t)}</div>`);
const big = (t, y, size = 150, color = '#fff') =>
  center(y, `<div style="font:900 ${size}px Mont,Inter;color:${color};text-shadow:0 0 30px ${color === '#fff' ? 'rgba(255,255,255,.55)' : color + 'aa'};letter-spacing:-.01em;line-height:1">${md(t)}</div>`);
const headline = (t, y, size = 58) =>
  center(y, `<div style="font:900 ${size}px Mont,Inter;color:#fff;line-height:1.15;padding:0 70px;text-shadow:0 0 18px rgba(255,255,255,.35)">${md(t)}</div>`);
const caption = (w, color = '#fff') =>
  center(G + 70, `<div style="font:800 54px Mont,Inter;color:${color};text-shadow:0 0 16px ${color}88">${w}</div>`);
const tag = (t, y, c = '#8d8d8d') =>
  center(y, `<div style="font:700 19px Mont,Inter;letter-spacing:.3em;color:${c}">${t}</div>`);
const terms = (y) => tag("SUBJECT TO KALSHI'S TERMS", y);
const illus = (y) => tag('ILLUSTRATIVE', y);

function pill(t, x, y, o = {}) {
  const c = o.accent ? A : o.red ? ACC.red : '#fff';
  const fill = o.fill ? `background:${c};color:#000;` : `color:${o.dim ? '#777' : c};`;
  const border = o.dim ? '#555' : c;
  const s = o.strike ? 'text-decoration:line-through;text-decoration-color:' + ACC.red + ';text-decoration-thickness:4px;' : '';
  return `<div style="position:absolute;left:${x}px;top:${y}px;transform:translateX(-50%);white-space:nowrap;border:3px solid ${border};border-radius:999px;padding:10px 26px;font:800 ${o.size || 26}px Mont,Inter;letter-spacing:.08em;${fill}${s}box-shadow:0 0 18px ${border}55">${t}</div>`;
}

// ---------- stage ----------
function stage(spotX = W / 2, opts = {}) {
  let p = '';
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const pc = opts.particles === false ? 0 : 46;
  for (let i = 0; i < pc; i++) {
    const s = 4 + rnd() * 16, x = rnd() * W, y = rnd() * H, o = 0.08 + rnd() * 0.3;
    p += `<div style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:50%;background:${A === ACC.gold ? '#f7d58a' : '#ddd'};opacity:${o};filter:blur(${2 + rnd() * 5}px)"></div>`;
  }
  const spot = opts.spot === false ? '' : `
   <div style="position:absolute;left:${spotX - 420}px;top:-40px;width:840px;height:${G + 60}px;
     clip-path:polygon(38% 0,62% 0,100% 100%,0 100%);
     background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.035));filter:blur(28px)"></div>
   <div style="position:absolute;left:${spotX - 330}px;top:${G - 70}px;width:660px;height:140px;border-radius:50%;
     background:radial-gradient(rgba(255,255,255,.22),transparent 70%);filter:blur(10px)"></div>`;
  const ground = opts.ground === false ? '' :
    `<div style="position:absolute;left:0;top:${G}px;width:${W}px;border-top:3px dashed rgba(255,255,255,.22)"></div>`;
  return spot + ground + p;
}

// ---------- figure (faceless pawn) ----------
function figure(x, o = {}) {
  const s = (o.scale || 1) * 1.2, w = 150 * s, h = 235 * s;
  const fill = o.gray ? '#5d5d5d' : '#ffffff';
  const glow = o.gray ? '' : 'filter:drop-shadow(0 0 14px rgba(255,255,255,.85)) drop-shadow(0 0 40px rgba(255,255,255,.35));';
  let arms = '';
  if (o.arms === 'up') arms = `<path d="M44 112 L18 40 M106 112 L132 40" stroke="${fill}" stroke-width="20" stroke-linecap="round"/>`;
  if (o.arms === 'point') arms = `<path d="M104 120 L160 80" stroke="${fill}" stroke-width="20" stroke-linecap="round"/>`;
  const svg = `<svg width="${w}" height="${h}" viewBox="-20 0 190 235" style="overflow:visible;${glow}">
    ${arms}<circle cx="75" cy="44" r="38" fill="${fill}"/>
    <path d="M75 88 C42 88 36 150 18 235 L132 235 C114 150 108 88 75 88Z" fill="${fill}"/></svg>`;
  const y = (o.y || G) - h;
  let t = o.tag ? `<div style="position:absolute;left:50%;top:-60px;transform:translateX(-50%);white-space:nowrap;border:2px solid ${o.gray ? '#666' : '#fff'};border-radius:999px;padding:5px 14px;font:800 17px Mont,Inter;letter-spacing:.14em;color:${o.gray ? '#888' : '#fff'}">${o.tag}</div>` : '';
  return `<div style="position:absolute;left:${x - w / 2}px;top:${y}px;width:${w}px;height:${h}px;opacity:${o.opacity ?? 1}">${t}${svg}</div>`;
}
function thought(x, y, inner) {
  return `<div style="position:absolute;left:${x - 90}px;top:${y}px;width:180px;height:120px;border:3px solid #fff;border-radius:60px;display:flex;align-items:center;justify-content:center;font:900 54px Mont,Inter;color:#fff;box-shadow:0 0 18px rgba(255,255,255,.4)">${inner}</div>
  <div style="position:absolute;left:${x - 30}px;top:${y + 135}px;width:18px;height:18px;border-radius:50%;background:#fff"></div>
  <div style="position:absolute;left:${x - 45}px;top:${y + 165}px;width:11px;height:11px;border-radius:50%;background:#fff"></div>`;
}

// ---------- promo code card ----------
function codeCard(y, typed = 9, o = {}) {
  const word = 'CHRISTMAS';
  const shown = word.slice(0, typed);
  const cursor = typed < 9 || o.cursor ? `<span style="display:inline-block;width:8px;height:96px;background:${A};margin-left:10px;vertical-align:-12px;box-shadow:0 0 12px ${A}"></span>` : '';
  return `<div style="position:absolute;left:${(W - 820) / 2}px;top:${y}px;width:820px;height:230px;border:3px solid ${A};border-radius:26px;box-shadow:0 0 30px ${A}66, inset 0 0 30px ${A}22;background:rgba(0,0,0,.55)">
    <div style="position:absolute;top:26px;width:100%;text-align:center;font:700 22px Mont,Inter;letter-spacing:.34em;color:#aaa">PROMO CODE</div>
    <div style="position:absolute;top:80px;left:60px;right:60px;height:110px;border-bottom:2px solid #444;text-align:center;font:900 96px Mont,Inter;letter-spacing:.1em;color:${A};text-shadow:0 0 26px ${A}aa;line-height:110px">${shown}${cursor}</div>
  </div>`;
}
function equation(y, text = 'TRADE $25 → **$50 BONUS**', size = 66) {
  return headline(text, y, size) + terms(y + size + 34);
}

// ---------- step ring (C) ----------
function ring(x, y, num, active, total = 3, size = 420) {
  let dots = '';
  for (let i = 0; i < total; i++)
    dots += `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;margin:0 7px;background:${i === active ? ACC.red : '#555'}"></span>`;
  return `<div style="position:absolute;left:${x - size / 2}px;top:${y}px;width:${size}px;height:${size}px;border:3px solid rgba(255,255,255,.45);border-radius:50%;box-shadow:0 0 30px rgba(255,255,255,.12)">
   <svg style="position:absolute;left:${size / 2 - 30}px;top:${size * 0.13}px" width="60" height="26" viewBox="0 0 60 26"><circle cx="12" cy="13" r="9" stroke="#fff" stroke-width="4" fill="none"/><path d="M21 13H56M46 13v9M54 13v7" stroke="#fff" stroke-width="4"/></svg>
   <div style="position:absolute;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;font:900 ${size * 0.42}px Mont,Inter;color:${ACC.red};text-shadow:0 0 30px ${ACC.red}aa">${num}</div>
   <div style="position:absolute;bottom:${size * 0.12}px;width:100%;text-align:center">${dots}</div></div>`;
}

// ---------- phone outline ----------
function phone(x, y, inner = '', w = 400, h = 760) {
  return `<div style="position:absolute;left:${x - w / 2}px;top:${y}px;width:${w}px;height:${h}px;border:4px solid #fff;border-radius:52px;box-shadow:0 0 26px rgba(255,255,255,.3);overflow:hidden">
   <div style="position:absolute;left:${w / 2 - 50}px;top:18px;width:100px;height:24px;border-radius:12px;background:#fff;opacity:.85"></div>${inner}</div>`;
}
function qCard(y, q, yes = '[XX]¢', no = '[XX]¢', w = 840) {
  return `<div style="position:absolute;left:${(W - w) / 2}px;top:${y}px;width:${w}px;border:3px solid #fff;border-radius:24px;padding:34px 40px 30px;box-sizing:border-box;box-shadow:0 0 24px rgba(255,255,255,.25);background:rgba(0,0,0,.5)">
   <div style="font:700 20px Mont,Inter;letter-spacing:.3em;color:#999;text-align:center">MARKET · ILLUSTRATIVE</div>
   <div style="font:900 44px Mont,Inter;color:#fff;text-align:center;margin:18px 0 28px;line-height:1.2">${md(q)}</div>
   <div style="display:flex;gap:24px;justify-content:center">
    <div style="flex:1;text-align:center;border:3px solid ${A};border-radius:999px;padding:14px;font:900 34px Mont,Inter;color:${A}">YES ${yes}</div>
    <div style="flex:1;text-align:center;border:3px solid #666;border-radius:999px;padding:14px;font:900 34px Mont,Inter;color:#888">NO ${no}</div></div></div>`;
}

// ---------- gift box (A) ----------
function gift(x, y, open = false, inner = '') {
  const lidY = open ? -90 : 0, rot = open ? -14 : 0;
  return `<div style="position:absolute;left:${x - 170}px;top:${y}px;width:340px;height:300px">
   <svg width="340" height="300" viewBox="0 0 340 300" style="overflow:visible;filter:drop-shadow(0 0 14px ${A}88)">
    <rect x="30" y="100" width="280" height="200" rx="10" fill="#000" stroke="#fff" stroke-width="5"/>
    <rect x="155" y="100" width="30" height="200" fill="${A}"/>
    <g transform="translate(0 ${lidY}) rotate(${rot} 170 80)">
     <rect x="15" y="55" width="310" height="55" rx="10" fill="#000" stroke="#fff" stroke-width="5"/>
     <rect x="155" y="55" width="30" height="55" fill="${A}"/>
     <path d="M170 55 C120 0 80 30 120 55 M170 55 C220 0 260 30 220 55" stroke="${A}" stroke-width="10" fill="none" stroke-linecap="round"/></g>
   </svg>${inner}</div>`;
}

// ---------- coin arc (A) ----------
function arc(x1, y1, x2, y2, n = 9, lift = 220) {
  const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - lift;
  let dots = '';
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2, y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2;
    dots += `<circle cx="${x}" cy="${y}" r="${i % 2 ? 13 : 9}" fill="${A}" opacity="${0.5 + t * 0.5}"/>`;
  }
  return `<svg style="position:absolute;left:0;top:0;filter:drop-shadow(0 0 10px ${A})" width="${W}" height="${H}">
   <path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" stroke="${A}" stroke-width="3" stroke-dasharray="4 14" fill="none" opacity=".6"/>${dots}</svg>`;
}
function coinStack(x, n = 5, y = G) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<div style="position:absolute;left:${x - 60}px;top:${y - 26 - i * 24}px;width:120px;height:22px;border-radius:50%;border:3px solid ${A};background:#000;box-shadow:0 0 10px ${A}88"></div>`;
  return s;
}

// ---------- hourglass / clock ----------
function hourglass(x, y, s = 1) {
  return `<svg style="position:absolute;left:${x - 90 * s}px;top:${y}px;filter:drop-shadow(0 0 12px ${ACC.red}88)" width="${180 * s}" height="${280 * s}" viewBox="0 0 180 280">
   <path d="M20 10H160M20 270H160M35 10C35 110 145 110 145 140C145 170 35 170 35 270M145 10C145 110 35 110 35 140C35 170 145 170 145 270" stroke="#fff" stroke-width="7" fill="none"/>
   <path d="M60 60H120L90 125Z" fill="${ACC.red}"/><path d="M88 140H92V230H88Z" fill="${ACC.red}"/><path d="M45 265C60 215 120 215 135 265Z" fill="${ACC.red}"/></svg>`;
}
function clock(x, y, s = 260) {
  let ticks = '';
  for (let i = 0; i < 12; i++) ticks += `<line x1="100" y1="12" x2="100" y2="24" stroke="${A}" stroke-width="3" transform="rotate(${i * 30} 100 100)"/>`;
  return `<svg style="position:absolute;left:${x - s / 2}px;top:${y}px;filter:drop-shadow(0 0 14px ${A})" width="${s}" height="${s}" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="92" stroke="${A}" stroke-width="5" fill="none"/>${ticks}
   <path d="M100 100L100 36M100 100L142 124" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="${A}"/></svg>`;
}

// ---------- checklist card (C) ----------
function checklist(y, items, checked, w = 720) {
  const rows = items.map((it, i) => {
    const on = i < checked;
    return `<div style="display:flex;align-items:center;gap:22px;margin:22px 0;font:800 36px Mont,Inter;color:${on ? '#fff' : '#9a9a9a'}">
     <div style="width:42px;height:42px;border-radius:8px;border:3px solid ${on ? A : '#777'};background:${on ? A : 'transparent'};display:flex;align-items:center;justify-content:center;color:#000;font:900 30px Mont,Inter">${on ? '✓' : ''}</div>${md(it)}</div>`;
  }).join('');
  return `<div style="position:absolute;left:${(W - w) / 2}px;top:${y}px;width:${w}px;border:3px solid #fff;border-radius:24px;padding:30px 50px;box-sizing:border-box;box-shadow:0 0 24px rgba(255,255,255,.22);background:rgba(0,0,0,.6)">
   <div style="font:700 22px Mont,Inter;letter-spacing:.34em;color:#aaa;text-align:center">ACTION LIST</div>${rows}</div>`;
}

// ---------- leaderboard (phone content) ----------
function leaderboard(hi = -1, expanded = false) {
  let rows = '';
  for (let i = 0; i < 5; i++) {
    const on = i === hi;
    rows += `<div style="display:flex;align-items:center;gap:16px;margin:0 26px 18px;padding:14px;border:2px solid ${on ? A : '#333'};border-radius:16px;${on ? 'box-shadow:0 0 18px ' + A + '88' : ''}">
     <div style="width:46px;height:46px;border-radius:50%;background:${on ? '#fff' : '#555'}"></div>
     <div style="flex:1"><div style="height:12px;width:${150 - i * 14}px;background:${on ? '#fff' : '#555'};border-radius:6px"></div>
     <div style="height:9px;width:90px;background:#333;border-radius:5px;margin-top:10px"></div></div>
     <div style="font:800 16px Mont,Inter;color:${on ? A : '#666'};letter-spacing:.1em">#${i + 1}</div></div>`;
  }
  const head = `<div style="margin:70px 0 24px;text-align:center;font:800 22px Mont,Inter;letter-spacing:.3em;color:#aaa">TOP TRADERS</div>`;
  return head + rows;
}
function positions() {
  const r = (a, b, c) => `<div style="display:flex;justify-content:space-between;margin:0 30px 14px;padding:14px 16px;border:2px solid #444;border-radius:14px;font:700 18px Mont,Inter;color:#ddd"><span>${a}</span><span style="color:${b === 'YES' ? A : '#888'}">${b}</span><span style="color:#777">${c}</span></div>`;
  return `<div style="margin:70px 0 10px;text-align:center"><div style="width:90px;height:90px;border-radius:50%;background:#fff;margin:0 auto;box-shadow:0 0 20px #fff"></div>
   <div style="font:800 20px Mont,Inter;letter-spacing:.3em;color:#aaa;margin-top:18px">[TRADER]</div></div>
   <div style="font:800 18px Mont,Inter;letter-spacing:.3em;color:${A};margin:26px 30px 12px">OPEN POSITIONS</div>${r('[MARKET NAME]', 'YES', 'OPEN')}${r('[MARKET NAME]', 'NO', 'OPEN')}
   <div style="font:800 18px Mont,Inter;letter-spacing:.3em;color:#888;margin:22px 30px 12px">CLOSED POSITIONS</div>${r('[MARKET NAME]', 'YES', 'CLOSED')}${r('[MARKET NAME]', 'NO', 'CLOSED')}`;
}
function bell(x, y) {
  return `<svg style="position:absolute;left:${x - 70}px;top:${y}px;filter:drop-shadow(0 0 12px ${A})" width="140" height="150" viewBox="0 0 140 150">
   <path d="M70 18C42 18 30 40 30 66V100L16 120H124L110 100V66C110 40 98 18 70 18Z" stroke="#fff" stroke-width="6" fill="none"/>
   <path d="M55 130A15 15 0 0 0 85 130" stroke="#fff" stroke-width="6" fill="none"/><circle cx="108" cy="26" r="16" fill="${A}"/></svg>`;
}
function icon(kind, x, y, s = 120, c = '#fff') {
  const P = {
    cloud: '<path d="M30 80H95A22 22 0 0 0 92 36A30 30 0 0 0 36 44A19 19 0 0 0 30 80Z"/>',
    snow: '<path d="M30 70H95A22 22 0 0 0 92 26A30 30 0 0 0 36 34A19 19 0 0 0 30 70Z"/><path d="M45 88v16M38 96h14M78 88v16M71 96h14"/>',
    trophy: '<path d="M40 20H85V50A22 22 0 0 1 40 50Z M40 28H25A16 16 0 0 0 42 56 M85 28H100A16 16 0 0 1 83 56 M62 72V90 M45 100H80"/>',
    chart: '<path d="M18 100H108 M22 84L48 60L66 72L102 30 M86 30H102V46"/>',
    news: '<path d="M22 22H92V102H30A8 8 0 0 1 22 94Z M92 44H104V94A8 8 0 0 1 96 102 M34 40H80M34 58H80M34 76H66"/>',
  };
  return `<svg style="position:absolute;left:${x - s / 2}px;top:${y}px;filter:drop-shadow(0 0 10px ${c}88)" width="${s}" height="${s}" viewBox="0 0 125 125"><g stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round">${P[kind]}</g></svg>`;
}

// ---------- end card + disclaimer ----------
const DISCLAIMER = "PROMO CODE CHRISTMAS · $50 BONUS AFTER TRADING $25 · [TERMS LINE] · SUBJECT TO KALSHI'S TERMS · NOT FINANCIAL ADVICE · TRADING INVOLVES RISK OF LOSS · 18+ · AVAILABILITY VARIES · [#AD / REFERRAL DISCLOSURE]";
function disclaimer(y = 1440) {
  return center(y, `<div style="font:700 19px Mont,Inter;letter-spacing:.14em;line-height:1.7;color:#9a9a9a;padding:0 90px">${DISCLAIMER}</div>`);
}
function endCard() {
  return stage(W / 2) + label('REMEMBER', 640) + big('CHRISTMAS.', 700, 150, A) +
    pill('[LINK IN BIO]', W / 2, 900, { accent: true }) + equation(1010, 'TRADE $25 → **$50 BONUS**', 50) + disclaimer(1400);
}

function page(body) {
  return `<!doctype html><html><head><style>
  @font-face{font-family:Mont;font-weight:600;src:url(${FONT}montserrat-latin-600-normal.woff2)}
  @font-face{font-family:Mont;font-weight:700;src:url(${FONT}montserrat-latin-700-normal.woff2)}
  @font-face{font-family:Mont;font-weight:800;src:url(${FONT}montserrat-latin-800-normal.woff2)}
  @font-face{font-family:Mont;font-weight:900;src:url(${FONT}montserrat-latin-900-normal.woff2)}
  html,body{margin:0;background:#000}
  .frame{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#0c0c0c,#000 70%)}
  .strike{position:relative;color:#8a8a8a}
  .strike:after{content:'';position:absolute;left:-6px;right:-6px;top:52%;height:6px;background:${ACC.red};box-shadow:0 0 12px ${ACC.red}}
  </style></head><body><div class="frame">${body}</div></body></html>`;
}

module.exports = { W, H, G, ACC, setAccent, get A() { return A; }, md, abs, center, label, big, headline, caption, tag, terms, illus, pill, stage, figure, thought, codeCard, equation, ring, phone, qCard, gift, arc, coinStack, hourglass, clock, checklist, leaderboard, positions, bell, icon, disclaimer, endCard, page };
