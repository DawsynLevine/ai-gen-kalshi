// Motion layer: every visual element gets an entrance/move animation, cued to a word in the
// voiceover. Frames are rendered deterministically by calling seek(t) in the page.
const S = require('./style');
const { W, H, C, esc, GLOW } = S;

// Default animation per element type (override with "anim" on any item).
const DEFAULT_ANIM = {
  label: 'rise', big: 'rise', sub: 'rise', icon: 'pop', icons: 'pop', box: 'pop', stamp: 'slam',
  chart: 'draw', bars: 'grow', phone: 'rise', code: 'pop', bonus: 'pop', trade: 'rise', versus: 'rise',
  figure: 'fadein', say: 'pop', giants: 'fadein', crowd: 'fadein', endcard: 'rise',
};

function countHtml(it, y) {
  const c = it.count, size = it.size || 150;
  return C(y, `<div style="font:800 ${size}px Mono;color:#fff;${GLOW};letter-spacing:-.02em;line-height:1">${esc(c.prefix || '')}<span class="count" data-from="${c.from || 0}" data-to="${c.to}" data-dec="${c.decimals || 0}">${c.from || 0}</span>${esc(c.suffix || '')}</div>`);
}

// Returns [{html, anim, t0, extra}] laid out top to bottom.
function build(items, cfg, cueTime) {
  let y = 330;
  const out = [];
  items.forEach((it, i) => {
    let html = '';
    switch (it.type) {
      case 'label': html = S.label(it.text, y); y += 72; break;
      case 'big': html = it.count ? countHtml(it, y) : S.mono(it.text, y, it.size || 150, it.dim); y += (it.size || 150) + 26; break;
      case 'sub': html = S.sub(it.text, y); y += 48; break;
      case 'icon': html = S.icon(it.icon, it.x || 540, y, it.size || 220, it.label); y += (it.size || 220) + (it.label ? 60 : 30); break;
      case 'icons': html = it.items.map((c, k, a) => S.icon(c.icon, 540 + (k - (a.length - 1) / 2) * 290, y, 160, c.label)).join(''); y += 230; break;
      case 'box': html = S.box(it.text, 540, y); y += 140; break;
      case 'stamp': html = S.stamp(it.text, it.y || Math.max(330, y - 50)); break;
      case 'chart': html = S.chart(y, it.dir); y += 370; break;
      case 'bars': html = S.bars(y, it.a, it.b); y += 330; break;
      case 'phone': html = S.phone(y); y += 600; break;
      case 'code': html = S.codeBox(cfg.code, y); y += 170; break;
      case 'bonus': {
        const n = parseFloat(cfg.bonus.replace(/[^0-9.]/g, ''));
        html = countHtml({ count: { to: n, prefix: '$' }, size: 170 }, y) + C(y + 190, '<div style="font:800 34px Mono;letter-spacing:.35em;color:#ddd">KALSHI</div>');
        y += 270; break;
      }
      case 'trade': html = S.trade(cfg, y + 40); y += 190; break;
      case 'versus': html = S.figure(300, { y: 1000, tag: it.left }) + S.mono('v.', 760, 90, true) + S.icon(it.icon || 'court', 780, 690, 300, it.right); break;
      case 'figure': html = S.figure(it.x || 540, it); break;
      case 'giants': html = [170, 910].map(x => S.figure(x, { gray: true, scale: 2.1, opacity: .55 })).join(''); break;
      case 'crowd': html = [200, 540, 880].map(x => S.figure(x, { gray: true, scale: .8, opacity: .6 })).join(''); break;
      case 'endcard': html = S.endCard(cfg); break;
      case 'say': {
        const fx = it.x || 540, by = it.y || 780;
        html = `<div style="position:absolute;left:${fx}px;top:${by}px;transform:translateX(-50%);white-space:nowrap;background:#fff;color:#000;border-radius:28px;padding:18px 34px;font:800 ${it.size || 44}px Mono;box-shadow:0 0 34px rgba(255,255,255,.55)">${esc(it.text)}<div style="position:absolute;left:50%;bottom:-18px;margin-left:-14px;border:14px solid transparent;border-top-color:#fff;border-bottom:0"></div></div>`;
        break;
      }
      default: throw new Error('Unknown visual type: ' + it.type);
    }
    const anim = it.move || it.anim || (it.count ? 'count' : DEFAULT_ANIM[it.type]);
    const t0 = it.w != null ? cueTime(it.w) : (it.at != null ? it.at : i * 0.18);
    out.push({ html, anim, t0, dist: it.dist || 700 });
  });
  return out;
}

const SEEK = `
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const inout=x=>{x=Math.min(1,Math.max(0,x));return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const back=x=>{x=Math.min(1,x);const c=1.7;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
let EL=[];
function init(){EL=[...document.querySelectorAll('.el')].map(el=>{
  const r=[...el.children].reduce((a,c)=>{const b=c.getBoundingClientRect();return b.width?{l:Math.min(a.l,b.left),t:Math.min(a.t,b.top),r:Math.max(a.r,b.right),b:Math.max(a.b,b.bottom)}:a},{l:1e9,t:1e9,r:-1e9,b:-1e9});
  if(r.r>r.l) el.style.transformOrigin=((r.l+r.r)/2)+'px '+((r.t+r.b)/2)+'px';
  return el;});}
function fmt(v,dec){return v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})}
function seek(t){
  let shake=0;
  for(const el of EL){
    const d=t-(+el.dataset.t0), a=el.dataset.a, dist=+el.dataset.dist;
    let o=1,tx=0,ty=0,sc=1,rot=0,blur=0,filt='';
    if(d<0){ if(['jump','fall','shrink','walkforward','pulse','float'].includes(a)){el.style.opacity=1;el.style.transform='none';el.style.filter='';} else el.style.opacity=0; continue;}
    switch(a){
      case 'rise': {const p=ease(d/.55);o=p;ty=(1-p)*44;blur=(1-p)*10;break;}
      case 'count': {const p=ease(d/.55);o=p;ty=(1-p)*44;blur=(1-p)*10;break;}
      case 'fadein': o=ease(d/.6);break;
      case 'pop': {const p=d/.45;o=Math.min(1,d/.15);sc=p<1?.55+.45*back(p):1;break;}
      case 'slam': {const p=Math.min(1,d/.16);o=p;sc=2.3-1.3*ease(p);if(d>.14&&d<.5)shake=Math.max(shake,(.5-d)*30);break;}
      case 'draw': o=1;break;
      case 'grow': {const p=ease(d/.9);o=1;el.style.clipPath='inset('+((1-p)*100)+'% 0 0 0)';break;}
      case 'walkin': {const p=Math.min(1,d/1.8);tx=-dist*(1-inout(p));ty=p<1?-Math.abs(Math.sin(d*9))*16:0;o=Math.min(1,d/.3);break;}
      case 'walkinright': {const p=Math.min(1,d/1.8);tx=dist*(1-inout(p));ty=p<1?-Math.abs(Math.sin(d*9))*16:0;o=Math.min(1,d/.3);break;}
      case 'walkout': {const p=Math.min(1,d/1.8);tx=dist*inout(p);ty=p<1?-Math.abs(Math.sin(d*9))*16:0;break;}
      case 'walkforward': {const p=Math.min(1,d/2.4);sc=1+.35*inout(p);ty=-Math.abs(Math.sin(d*8))*10*(1-p);break;}
      case 'jump': {o=1;const k=Math.max(0,1-d/2.6);ty=-Math.abs(Math.sin(d*6.5))*90*k;break;}
      case 'fall': {const p=ease(d/.7);rot=-80*p;ty=40*p;filt='grayscale(1) brightness('+(1-.55*p)+')';break;}
      case 'shrink': {const p=ease(d/1);sc=1-.45*p;filt='brightness('+(1-.4*p)+')';break;}
      case 'float': o=Math.min(1,d/.4);ty=Math.sin(d*2.2)*9;break;
      case 'pulse': o=1;sc=1+.04*Math.sin(d*5);break;
    }
    el.style.opacity=o;
    el.style.transform='translate('+tx+'px,'+ty+'px) scale('+sc+') rotate('+rot+'deg)';
    el.style.filter=(blur>.1?'blur('+blur+'px) ':'')+filt;
    if(a==='draw'){const p=inout(d/1.6);el.querySelectorAll('.draw').forEach(x=>x.style.strokeDashoffset=1-p);}
    el.querySelectorAll('.count').forEach(c=>{const p=ease(d/1.3);const f=+c.dataset.from,to=+c.dataset.to;c.textContent=fmt(f+(to-f)*p,+c.dataset.dec);});
  }
  const st=document.getElementById('stage');
  const sx=shake?Math.sin(t*90)*shake:0, sy=shake?Math.cos(t*70)*shake:0;
  st.style.transform='translate('+sx+'px,'+sy+'px) scale('+(1+.045*t/DUR)+')';
  document.getElementById('flash').style.opacity=FLASH?Math.max(0,.7*(1-t/.45)):0;
  // karaoke captions
  let ci=0; for(let i=0;i<CAP.length;i++){ if(CAP[i].times[0]<=t+.001) ci=i; }
  const ch=CAP[ci]; if(!ch) return;
  const lit=ch.times.filter(x=>x<=t+.001).length;
  document.getElementById('cap').innerHTML=ch.words.map((w,i)=>'<span style="display:inline-block;margin:0 13px;transform:scale('+(i===lit-1?1.05:1)+');color:'+(i<lit?'#fff':'#555')+';'+(i<lit?'text-shadow:0 0 14px rgba(255,255,255,.45)':'')+'">'+w+'</span>').join('');
}`;

function scenePage(els, caps, opts) {
  const body = els.map(e => `<div class="el" data-a="${e.anim}" data-t0="${e.t0.toFixed(3)}" data-dist="${e.dist}" style="position:absolute;inset:0;opacity:0">${e.html}</div>`).join('');
  const page = S.page(`<div id="stage" style="position:absolute;inset:0;transform-origin:50% 45%">${body}</div>
   ${opts.ad ? S.adTag() : ''}
   <div style="position:absolute;left:0;width:${W}px;top:1480px;text-align:center"><div id="cap" style="font:800 50px Mont;line-height:1.3;padding:0 90px"></div></div>
   <div id="flash" style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#fff,rgba(255,255,255,.2) 60%,transparent);opacity:0;pointer-events:none"></div>`, false);
  return page.replace('</body>', `<script>const CAP=${JSON.stringify(caps)};const DUR=${opts.dur.toFixed(3)};const FLASH=${opts.flash ? 'true' : 'false'};${SEEK}</script></body>`);
}

module.exports = { build, scenePage };
