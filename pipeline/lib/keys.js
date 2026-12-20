// "Keys" style: 16:9 black stage, faint dot grid, glowing white figures with poseable arms,
// one red accent, bold uppercase headlines, numbered chapter circles, glowing cards.
// Modeled on the red "7 keys" reference video. Every element is animated by seek(t),
// so frames render deterministically.
const S = require('./style');
const W = 1920, H = 1080, FLOOR = 965, RED = '#ff2b1c';
const esc = S.esc;
const RED_GLOW = 'text-shadow:0 0 22px rgba(255,43,28,.75),0 0 4px rgba(255,43,28,.9)';
const WHITE_GLOW = 'text-shadow:0 0 18px rgba(255,255,255,.45)';

// "TALK IS *CHEAP*": words between asterisks turn red.
const rich = s => esc(s).replace(/\*([^*]+)\*/g, `<span style="color:${RED};${RED_GLOW}">$1</span>`);
const pos = (x, y) => `position:absolute;left:${x}px;top:${y}px`;
const A = (it, a, d) => `data-a="${it.anim || a}" data-t="${it.t0}" data-d="${it.d || d}"` +
  (it.out != null ? ` data-out="${it.out}"` : '') + (it.dim != null ? ` data-dim="${it.dim}"` : '');

const POSES = { down: [12, -12], point: [-100, -12], up: [-150, 150], wave: [-150, -12], hips: [35, -35] };

function figure(it) {
  const s = it.scale || 1, gray = !!it.gray;
  const fill = gray ? '#7b7b7b' : '#fff';
  const glow = gray ? 'none' : 'drop-shadow(0 0 16px rgba(255,255,255,.75)) drop-shadow(0 0 4px #fff)';
  const arm = (side) => `<g class="arm-${side}"><rect x="${side === 'r' ? 178 : 38}" y="150" width="44" height="190" rx="22" fill="${fill}"/></g>`;
  const poses = (it.poses || []).map(p => ({ t: p.t0, a: POSES[p.pose] || POSES.down }));
  poses.unshift({ t: -1, a: POSES[it.pose || 'down'] });
  const moves = (it.moves || []).map(m => ({ t: m.t0, x: m.x }));
  moves.unshift({ t: -1, x: it.x });
  const tag = it.tag ? `<div style="position:absolute;left:50%;top:-56px;transform:translateX(-50%);white-space:nowrap;border:2px solid ${gray ? '#666' : '#fff'};color:${gray ? '#888' : '#fff'};border-radius:999px;padding:6px 18px;font:700 20px Inter;letter-spacing:.18em">${esc(it.tag)}</div>` : '';
  return `<div class="fig" ${A(it, 'rise', .5)} data-poses='${JSON.stringify(poses)}' data-moves='${JSON.stringify(moves)}'
    style="position:absolute;left:0;top:${FLOOR - 400 * s - (it.lift || 0)}px;width:${260 * s}px;height:${400 * s}px;" data-base="translateX(-50%)" data-sc="${s}">
    <div style="position:absolute;left:50%;bottom:-18px;width:${230 * s}px;height:${34 * s}px;transform:translateX(-50%);border-radius:50%;background:#000;border:2px solid #2a2a2a"></div>
    ${tag}
    <svg width="${260 * s}" height="${400 * s}" viewBox="0 0 260 400" style="overflow:visible;filter:${glow}">
      ${arm('l')}${arm('r')}
      <rect x="62" y="140" width="136" height="245" rx="38" fill="${fill}"/>
      <circle cx="130" cy="72" r="62" fill="${fill}"/>
    </svg></div>`;
}

function cloud(it) {
  const inner = it.icon ? `<svg width="80" height="80" viewBox="0 0 125 125"><g stroke="#ddd" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round">${S.ICONS[it.icon] || ''}</g></svg>`
    : `<span style="font:800 ${it.size || 40}px Inter;color:${it.red ? RED : '#bbb'}">${rich(it.text || '$')}</span>`;
  return `<div ${A(it, 'pop', .45)} style="${pos(it.x, it.y)}">
    <svg width="260" height="190" viewBox="0 0 260 190" style="position:absolute;left:-130px;top:-95px;overflow:visible">
      <path d="M60 140 C20 140 18 92 52 84 C46 44 98 30 116 56 C130 22 190 26 192 66 C236 64 246 124 204 140 Z" fill="#0a0a0a" stroke="#cfcfcf" stroke-width="3.5"/>
      <circle cx="${it.tail === 'r' ? 190 : 70}" cy="166" r="11" fill="none" stroke="#cfcfcf" stroke-width="3.5"/>
      <circle cx="${it.tail === 'r' ? 204 : 56}" cy="192" r="6" fill="none" stroke="#cfcfcf" stroke-width="3.5"/>
    </svg>
    <div style="position:absolute;left:0;top:-8px;transform:translate(-50%,-50%);white-space:nowrap">${inner}</div></div>`;
}

const keySvg = (c, s = 1) => `<svg width="${110 * s}" height="${44 * s}" viewBox="0 0 110 44" style="overflow:visible;filter:drop-shadow(0 0 8px ${c === '#fff' ? 'rgba(255,255,255,.7)' : 'rgba(255,43,28,.9)'})"><g stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"><circle cx="20" cy="22" r="14"/><path d="M34 22H100 M84 22V36 M96 22V32"/></g></svg>`;

function build(items, cfg, cue) {
  return items.map((raw, i) => {
    const it = { ...raw };
    it.t0 = raw.w != null ? cue(raw.w) : raw.at != null ? raw.at : i * 0.15;
    if (raw.outW != null) it.out = cue(raw.outW);
    if (raw.dimW != null) it.dim = cue(raw.dimW);
    if (raw.typeW != null) it.typeAt = cue(raw.typeW);
    (it.poses || []).forEach(p => { p.t0 = p.w != null ? cue(p.w) : p.at || 0; });
    (it.moves || []).forEach(m => { m.t0 = m.w != null ? cue(m.w) : m.at || 0; });
    const y = it.y;
    switch (it.type) {
      case 'headline':
        return `<div ${A(it, 'rise', .5)} style="${pos(it.x || W / 2, y || 120)};white-space:nowrap;font:800 ${it.size || 66}px Inter;letter-spacing:.005em;color:#fff;${WHITE_GLOW}">${rich(it.text)}</div>`;
      case 'small':
        return `<div ${A(it, 'rise', .5)} style="${pos(it.x || W / 2, y || 70)};white-space:nowrap;font:700 ${it.size || 22}px Inter;letter-spacing:.32em;color:#9a9a9a">${rich(it.text)}</div>`;
      case 'pill': {
        const red = it.color !== 'white';
        return `<div ${A(it, 'pop', .45)} style="${pos(it.x || W / 2, y || 120)};white-space:nowrap;border-radius:999px;padding:18px 46px;font:700 ${it.size || 32}px Inter;letter-spacing:.07em;${red ? `background:${RED};color:#fff;box-shadow:0 0 40px rgba(255,43,28,.7)` : 'background:#fff;color:#000;box-shadow:0 0 30px rgba(255,255,255,.5)'}">${esc(it.text)}</div>`;
      }
      case 'figure': return figure(it);
      case 'cloud': return cloud(it);
      case 'block':
        return `<div ${A(it, 'slam', .35)} style="position:absolute;left:${it.x}px;top:${FLOOR - (it.size || 250)}px;width:${it.size || 250}px;height:${it.size || 250}px;border-radius:16px;background:linear-gradient(160deg,#ff4a3a,#d51808);box-shadow:0 0 50px rgba(255,43,28,.55)" data-base=""></div>`;
      case 'keys': {
        const n = it.n || 5, cx = it.x || W / 2, cy = y || 360, rad = it.r || 330;
        return Array.from({ length: n }, (_, k) => {
          const ang = Math.PI * (1.08 + 0.84 * k / (n - 1));
          const red = k === n - 1 && it.lastRed !== false;
          return `<div data-a="float" data-t="${it.t0 + k * 0.12}" data-d="0.4" data-ph="${k}" style="${pos(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.55)}">${keySvg(red ? RED : '#fff', 1.1)}</div>`;
        }).join('');
      }
      case 'chapter': {
        const n = it.n, of = it.of || 5;
        const dots = Array.from({ length: of }, (_, k) => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin:0 7px;background:${k === n - 1 ? RED : '#555'};${k === n - 1 ? 'box-shadow:0 0 10px ' + RED : ''}"></span>`).join('');
        return `<div ${A(it, 'pop', .55)} style="${pos(W / 2, y || 520)}">
          <svg width="560" height="560" viewBox="0 0 560 560" style="position:absolute;left:-280px;top:-280px;overflow:visible">
            <circle class="draw" pathLength="1" stroke-dasharray="1" cx="280" cy="280" r="250" fill="none" stroke="#5a5a5a" stroke-width="3" transform="rotate(-90 280 280)"/></svg>
          <div style="position:absolute;left:0;top:-185px;transform:translateX(-50%)">${keySvg('#fff', .8)}</div>
          <div style="position:absolute;left:0;top:-30px;transform:translate(-50%,-50%);font:800 230px Inter;letter-spacing:-.02em;color:${RED};${RED_GLOW}">${String(n).padStart(2, '0')}</div>
          <div style="position:absolute;left:0;top:118px;transform:translateX(-50%);white-space:nowrap;font:800 44px Inter;color:#fff;${WHITE_GLOW}">${rich(it.title || '')}</div>
          <div style="position:absolute;left:0;top:205px;transform:translateX(-50%);white-space:nowrap">${dots}</div></div>`;
      }
      case 'card': {
        const rows = (it.rows || []).map((r, k) => {
          const rt = r.w != null ? cue(r.w) : it.t0 + 0.6 + k * 0.5;
          const val = r.value != null ? `<span data-base="" data-a="type" data-t="${rt}" data-d="${Math.max(.3, String(r.value).length * 0.055)}" data-text="${esc(r.value)}" style="display:inline-block;min-width:330px;padding-bottom:10px;border-bottom:3px solid #4a4a4a;font:800 ${it.vsize || 44}px Inter;color:${r.red ? RED : '#fff'};${r.red ? RED_GLOW : WHITE_GLOW}"></span>` : '';
          const lab = r.label != null ? `<span style="display:inline-block;width:${it.lw || 290}px;font:700 ${it.lsize || 38}px Inter;color:${r.labelRed ? RED : '#c8c8c8'};${r.labelRed ? RED_GLOW : ''}">${rich(r.label)}</span>` : '';
          const check = r.check ? `<span data-base="" data-a="check" data-t="${rt}" data-d="0.25" style="display:inline-block;vertical-align:middle;width:40px;height:40px;margin-right:24px;border:3px solid #9a9a9a;border-radius:8px;position:relative"><span class="tick" style="position:absolute;inset:-3px;border-radius:8px;background:${RED};box-shadow:0 0 14px ${RED};opacity:0;color:#fff;font:900 30px Inter;text-align:center;line-height:40px">✓</span></span>` : '';
          const rowAnim = r.value != null || r.check ? '' : ` data-a="rise" data-t="${rt}" data-d="0.4"`;
          return `<div${rowAnim} style="margin:${it.gap || 34}px 0;white-space:nowrap" data-base="">${check}${lab}${val}</div>`;
        }).join('');
        const title = it.title ? `<div style="text-align:center;font:700 26px Inter;letter-spacing:.3em;color:#bdbdbd;margin-bottom:8px">${esc(it.title)}</div>` : '';
        return `<div ${A(it, 'pop', .5)} style="${pos(it.x || W / 2, y || 560)};padding:44px 70px;border:3.5px solid #f2f2f2;border-radius:28px;background:rgba(14,14,14,.95);box-shadow:0 0 34px rgba(255,255,255,.4),inset 0 0 22px rgba(255,255,255,.12)">${title}${rows}</div>`;
      }
      case 'code': {
        const code = cfg.code;
        return `<div ${A(it, 'pop', .5)} style="${pos(it.x || W / 2, y || 580)};padding:50px 80px 56px;border:3.5px solid #f2f2f2;border-radius:28px;background:rgba(14,14,14,.95);box-shadow:0 0 34px rgba(255,255,255,.4)">
          <div style="text-align:center;font:700 26px Inter;letter-spacing:.3em;color:#bdbdbd">SIGN UP</div>
          <div style="margin-top:34px;font:700 30px Inter;letter-spacing:.12em;color:#c8c8c8">PROMO CODE</div>
          <div style="margin-top:16px;width:640px;height:118px;border:3px solid #6a6a6a;border-radius:16px;display:flex;align-items:center;padding:0 36px;box-sizing:border-box">
            <span data-base="" data-a="type" data-t="${it.typeAt != null ? it.typeAt : it.t0 + .5}" data-d="${code.length * 0.09}" data-text="${esc(code)}" style="font:800 74px Inter;letter-spacing:.08em;color:${RED};${RED_GLOW}"></span>
            <span data-base="" data-a="blink" data-t="0" data-d="1" style="display:inline-block;width:5px;height:70px;background:#fff;margin-left:8px"></span></div></div>`;
      }
      case 'bars': {
        const bars = it.bars.map((b, k) => {
          const h = b.h, bt = b.w != null ? cue(b.w) : it.t0 + k * 0.4;
          return `<div style="display:inline-block;vertical-align:bottom;margin:0 34px;text-align:center">
            <div data-a="rise" data-t="${bt + .35}" data-d="0.4" style="font:800 64px Inter;color:${b.red ? RED : '#fff'};${b.red ? RED_GLOW : WHITE_GLOW};margin-bottom:14px" data-base="">${esc(b.value)}</div>
            <div data-a="grow" data-t="${bt}" data-d="0.6" style="width:190px;height:${h}px;border-radius:10px 10px 0 0;${b.red ? `background:linear-gradient(180deg,#ff4a3a,#c81606);box-shadow:0 0 40px rgba(255,43,28,.55)` : 'background:#3d3d3d;border:2px solid #777;box-sizing:border-box'}" data-base=""></div>
            <div style="margin-top:18px;font:700 24px Inter;letter-spacing:.25em;color:#9a9a9a">${esc(b.label)}</div></div>`;
        }).join(`<div style="display:inline-block;vertical-align:bottom;margin:0 0 150px;font:800 70px Inter;color:#777">${esc(it.join || '→')}</div>`);
        return `<div ${A(it, 'fade', .3)} style="position:absolute;left:${it.x || W / 2}px;top:${FLOOR}px;white-space:nowrap" data-base="translate(-50%,-100%)">${bars}</div>`;
      }
      case 'stairs': {
        const n = it.n || 5, bw = 150, base = it.x || 620;
        const st = Array.from({ length: n }, (_, k) => {
          const h = 90 + k * 95, red = k === n - 1;
          return `<div data-a="grow" data-t="${it.t0 + k * 0.14}" data-d="0.45" style="position:absolute;left:${base + k * bw}px;top:${FLOOR - h}px;width:${bw - 4}px;height:${h}px;box-sizing:border-box;${red ? `background:linear-gradient(180deg,#ff4a3a,#b81404);box-shadow:0 0 40px rgba(255,43,28,.5)` : 'background:#121212;border:2px solid #4c4c4c'}" data-base=""><div style="position:absolute;top:10px;width:100%;text-align:center;font:700 24px Inter;color:${red ? '#fff' : '#9a9a9a'}">${k + 1}</div></div>`;
        }).join('');
        return st;
      }
      case 'markets': {
        const cards = it.items.map((m, k) => {
          const mt = m.w != null ? cue(m.w) : it.t0 + k * 0.35;
          return `<div data-a="pop" data-t="${mt}" data-d="0.45" style="display:inline-block;vertical-align:top;margin:0 22px;width:430px;padding:34px 34px 30px;box-sizing:border-box;border:3px solid #eee;border-radius:24px;background:rgba(14,14,14,.95);box-shadow:0 0 26px rgba(255,255,255,.3);white-space:normal" data-base="">
            <svg width="86" height="86" viewBox="0 0 125 125" style="filter:drop-shadow(0 0 8px rgba(255,255,255,.6))"><g stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round">${S.ICONS[m.icon] || ''}</g></svg>
            <div style="margin:18px 0 26px;min-height:96px;font:800 38px Inter;color:#fff;line-height:1.2">${esc(m.q)}</div>
            <div style="display:flex;justify-content:space-between;font:800 30px Inter;color:${RED};${RED_GLOW}"><span>YES</span><span>${esc(m.yes || '[XX%]')}</span></div>
            <div style="height:12px;margin:10px 0 18px;border-radius:6px;background:#2a2a2a"><div data-a="growx" data-t="${mt + .3}" data-d="0.7" style="width:${m.bar || 60}%;height:100%;border-radius:6px;background:${RED};box-shadow:0 0 12px ${RED}" data-base=""></div></div>
            <div style="display:flex;justify-content:space-between;font:800 30px Inter;color:#888"><span>NO</span><span>${esc(m.no || '[XX%]')}</span></div></div>`;
        }).join('');
        return `<div style="${pos(W / 2, y || 560)};transform:translate(-50%,-50%);white-space:nowrap">${cards}</div><div ${A({ ...it, t0: it.t0 + .8 }, 'fade', .4)} style="${pos(W / 2, (y || 560) + 300)};font:700 20px Inter;letter-spacing:.3em;color:#6a6a6a">ILLUSTRATIVE · PRICES CHANGE</div>`;
      }
      case 'timeline': {
        const xs = it.labels.map((_, k) => 260 + k * (1400 / (it.labels.length - 1)));
        const nodes = it.labels.map((l, k) => {
          const nt = it.at_w && it.at_w[k] != null ? cue(it.at_w[k]) : it.t0 + k * 0.6;
          const last = k === it.labels.length - 1;
          return `<div data-a="pop" data-t="${nt}" data-d="0.35" style="${pos(xs[k], FLOOR)}"><div style="width:26px;height:26px;border-radius:50%;background:${last ? RED : '#fff'};box-shadow:0 0 16px ${last ? RED : '#fff'}"></div>
            <div style="position:absolute;left:50%;top:48px;transform:translateX(-50%);white-space:nowrap;font:800 34px Inter;color:${last ? RED : '#fff'};${last ? RED_GLOW : ''}">${esc(l)}</div></div>`;
        }).join('');
        const t1 = it.at_w ? cue(it.at_w[it.at_w.length - 1]) : it.t0 + it.labels.length * 0.6;
        return `<div style="position:absolute;left:${xs[0]}px;top:${FLOOR - 2}px;width:${xs[xs.length - 1] - xs[0]}px;height:4px;background:#333" data-base=""></div>
          <div data-a="growx" data-t="${it.t0}" data-d="${Math.max(.5, t1 - it.t0)}" style="position:absolute;left:${xs[0]}px;top:${FLOOR - 2}px;width:${xs[xs.length - 1] - xs[0]}px;height:4px;background:${RED};box-shadow:0 0 12px ${RED}" data-base=""></div>${nodes}`;
      }
      case 'hourglass':
        return `<div ${A(it, 'pop', .5)} style="${pos(it.x || W / 2, y || 640)}"><svg width="120" height="180" viewBox="0 0 120 180" style="overflow:visible;filter:drop-shadow(0 0 10px rgba(255,255,255,.5))">
          <g data-sand="top"><path d="M22 18 L98 18 L60 90 Z" fill="${RED}" style="filter:drop-shadow(0 0 10px ${RED})"/></g>
          <g data-sand="bot"><path d="M60 90 L98 162 L22 162 Z" fill="${RED}" style="filter:drop-shadow(0 0 10px ${RED})"/></g>
          <path d="M14 10H106 M14 170H106 M22 10 L60 90 L22 170 M98 10 L60 90 L98 170" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
      case 'endcard': {
        const d = cfg.disclaimer.map(l => `<div>${esc(l)}</div>`).join('');
        return `<div ${A(it, 'rise', .5)} style="${pos(W / 2, 250)};font:700 24px Inter;letter-spacing:.4em;color:#9a9a9a">REMEMBER</div>
          <div ${A({ ...it, t0: it.t0 + .2 }, 'pop', .5)} style="${pos(W / 2, 360)};white-space:nowrap;font:800 120px Inter;color:#fff;${WHITE_GLOW}">CODE <span style="color:${RED};${RED_GLOW}">${esc(cfg.code)}.</span></div>
          <div ${A({ ...it, t0: it.t0 + .5 }, 'pop', .5)} style="${pos(W / 2, 600)}"><svg width="110" height="165" viewBox="0 0 120 180" style="overflow:visible;filter:drop-shadow(0 0 10px rgba(255,255,255,.5))">
            <g data-sand="top"><path d="M22 18 L98 18 L60 90 Z" fill="${RED}"/></g><g data-sand="bot"><path d="M60 90 L98 162 L22 162 Z" fill="${RED}"/></g>
            <path d="M14 10H106 M14 170H106 M22 10 L60 90 L22 170 M98 10 L60 90 L98 170" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
          <div ${A({ ...it, t0: it.t0 + .8 }, 'rise', .5)} style="${pos(W / 2, 780)};white-space:nowrap;font:800 40px Inter;color:#fff">TRADE ${esc(cfg.trade)} · GET A <span style="color:${RED};${RED_GLOW}">${esc(cfg.bonus)} BONUS</span></div>
          <div ${A({ ...it, t0: it.t0 + 1 }, 'pop', .4)} style="${pos(W / 2, 860)};border:2.5px solid #fff;border-radius:999px;padding:10px 34px;font:700 26px Inter;letter-spacing:.2em;color:#fff">LINK IN BIO</div>
          <div ${A({ ...it, t0: it.t0 + 1.1 }, 'fade', .5)} style="${pos(W / 2, 985)};text-align:center;font:600 19px Inter;letter-spacing:.14em;line-height:1.6;color:#8a8a8a">${d}</div>`;
      }
      default: throw new Error('keys style: unknown element type ' + it.type);
    }
  }).join('\n');
}

function scenePage(els, { dur, cam, floor = true, ad = true, shake = [] }) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#030303}
  #bg{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.6px,transparent 1.8px);background-size:34px 34px}
  #vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 35%,rgba(0,0,0,.85) 100%);pointer-events:none}
  #stage{position:absolute;inset:0;transform-origin:50% 55%}
  [data-a]{will-change:transform,opacity}
  </style></head><body><div id="bg"></div><div id="stage"><div id="world" style="position:absolute;inset:0">
  ${floor ? `<div style="position:absolute;left:-2000px;right:-2000px;top:${FLOOR}px;border-top:3px dashed #3a3a3a"></div>` : ''}
  ${els}</div></div><div id="vig"></div>
  ${ad ? `<div style="position:absolute;right:46px;top:38px;border:2px solid #777;border-radius:6px;padding:4px 12px;font:700 20px Inter;letter-spacing:.15em;color:#999">AD</div>` : ''}
  <script>
  const DUR=${dur}, CAM=${JSON.stringify(cam || [])}, SHAKE=${JSON.stringify(shake)};
  const cl=p=>Math.max(0,Math.min(1,p)), eo=p=>1-Math.pow(1-p,3), io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
  const back=p=>{const c=1.6;return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2)};
  let E=[];
  function init(){E=[...document.querySelectorAll('[data-a]')].map(el=>({el,a:el.dataset.a,t:+el.dataset.t,d:+el.dataset.d||.5,
    out:el.dataset.out!=null?+el.dataset.out:null,dim:el.dataset.dim!=null?+el.dataset.dim:null,base:el.dataset.base!=null?el.dataset.base:'translate(-50%,-50%)',
    text:el.dataset.text,poses:el.dataset.poses?JSON.parse(el.dataset.poses):null,moves:el.dataset.moves?JSON.parse(el.dataset.moves):null,sc:+el.dataset.sc||1,ph:+el.dataset.ph||0}));
    E.forEach(o=>{if(o.a==='slam')SHAKE.push(o.t+o.d*.6)});}
  function track(list,t,dur,key){let cur=list[0],prev=list[0];for(const k of list){if(k.t<=t){prev=cur;cur=k}}
    const p=io(cl((t-cur.t)/dur));return {cur,prev,p};}
  function seek(t){
    for(const o of E){
      const p=cl((t-o.t)/o.d), e=eo(p); let op=1, tr='', el=o.el;
      switch(o.a){
        case 'rise': op=e; tr='translateY('+((1-e)*34)+'px)'; break;
        case 'fade': op=e; break;
        case 'pop': op=cl(p*2); tr='scale('+(0.7+0.3*back(p))+')'; break;
        case 'slam': op=cl(p*3); tr='scale('+(1.5-0.5*eo(p))+')'; break;
        case 'grow': tr='scaleY('+e+')'; el.style.transformOrigin='50% 100%'; op=p>0?1:0; break;
        case 'growx': tr='scaleX('+e+')'; el.style.transformOrigin='0 50%'; break;
        case 'type': { const n=Math.round(cl(p)*o.text.length); if(el._n!==n){el.textContent=o.text.slice(0,n)||'\\u200b';el._n=n} break; }
        case 'check': { el.querySelector('.tick').style.opacity=p>0?1:0; el.style.borderColor=p>0?'${RED}':'#9a9a9a'; break; }
        case 'blink': op=(Math.floor(t*2.2)%2)?0:1; break;
        case 'float': op=e; tr='translateY('+(Math.sin(t*1.6+o.ph)*10+(1-e)*30)+'px)'; break;
      }
      if(o.poses){ // figure: arms + walking
        const ap=track(o.poses,t,.35);
        const la=ap.prev.a[1]+(ap.cur.a[1]-ap.prev.a[1])*ap.p, ra=ap.prev.a[0]+(ap.cur.a[0]-ap.prev.a[0])*ap.p;
        el.querySelector('.arm-r').setAttribute('transform','rotate('+ra+' 200 168)');
        el.querySelector('.arm-l').setAttribute('transform','rotate('+la+' 60 168)');
        const mv=track(o.moves,t,.9); const x=mv.prev.x+(mv.cur.x-mv.prev.x)*mv.p;
        const moving=mv.p>0&&mv.p<1&&mv.cur.x!==mv.prev.x;
        const bob=moving?-Math.abs(Math.sin(t*11))*14*o.sc:Math.sin(t*1.8)*2;
        el.style.left=x+'px'; tr+=' translateY('+bob+'px)';
      }
      if(o.out!=null) op*=1-cl((t-o.out)/.3);
      if(o.dim!=null) op*=1-.65*cl((t-o.dim)/.4);
      el.style.opacity=op; el.style.transform=o.base+' '+tr;
    }
    document.querySelectorAll('circle.draw').forEach(c=>{const o=E.find(x=>x.el.contains(c));const p=o?eo(cl((t-o.t)/1.0)):1;c.style.strokeDashoffset=1-p});
    document.querySelectorAll('[data-sand]').forEach(g=>{const p=cl(t/Math.max(1,DUR));const top=g.dataset.sand==='top';
      g.setAttribute('transform',top?'translate(0 '+(18+72*p)+') scale(1 '+(1-p*.85)+') translate(0 -18)':'translate(0 162) scale(1 '+(0.15+p*.85)+') translate(0 -162)')});
    // camera: optional pans, slow push-in, shake on slams, quick fade from black
    let cx=0; if(CAM.length){const c=track([{t:-1,x:0}].concat(CAM),t,1.1);cx=c.prev.x+(c.cur.x-c.prev.x)*c.p}
    let sx=0,sy=0; for(const s of SHAKE){const k=t-s; if(k>0&&k<.3){const a=(1-k/.3)*12; sx+=Math.sin(k*90)*a; sy+=Math.cos(k*70)*a}}
    document.getElementById('world').style.transform='translateX('+(-cx)+'px)';
    const st=document.getElementById('stage'); st.style.transform='translate('+sx+'px,'+sy+'px) scale('+(1+.035*t/DUR)+')';
    st.style.opacity=cl(t/.18);
  }
  </script></body></html>`;
}

module.exports = { W, H, FLOOR, RED, build, scenePage };
