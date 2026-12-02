// Renderar textkaruseller (1080x1350) för glowup 2027 utan foto, i samma stil som Q4 2026.
// Kör: node glowup/2027/verktyg/rendera_karuseller.mjs [till-datum, t.ex. 2027-03-31]
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import url from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const ut = path.join(root, 'karuseller');
const till = process.argv[2] || '2027-03-31';
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/glowup-2027.json'), 'utf8'));
const mandag = JSON.parse(fs.readFileSync(path.join(here, 'mandagskort.json'), 'utf8'));
const f = n => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ut, 'fonts', n)).toString('base64');
const css = `
@font-face{font-family:Cg;src:url(${f('cormorant-garamond-latin-500-normal.woff2')})}
@font-face{font-family:Cg;font-style:italic;src:url(${f('cormorant-garamond-latin-400-italic.woff2')})}
@font-face{font-family:In;src:url(${f('inter-latin-400-normal.woff2')})}
@font-face{font-family:Jb;src:url(${f('jetbrains-mono-latin-400-normal.woff2')})}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;background:#F5F0EA;color:#2C2C2C;position:relative;overflow:hidden}
.top{position:absolute;top:100px;left:100px;font:400 22px/1 Jb;letter-spacing:.28em;color:#5d6b5f}
.bot{position:absolute;bottom:100px;left:100px;right:100px;display:flex;justify-content:space-between;font:400 22px/1 Jb;letter-spacing:.06em;color:#6b6b6b}
.mid{position:absolute;left:100px;width:880px;top:50%;transform:translateY(-50%)}
h1{font:500 100px/1.04 Cg;letter-spacing:-.01em}
h1 em{font-style:italic;font-weight:400;color:#A8786C}
.sub{margin-top:44px;font:400 38px/1.42 In;color:#4a4a4a;max-width:860px}
.num{font:400 28px/1 Jb;color:#A8786C;margin-bottom:28px}
h2{font:500 72px/1.1 Cg;margin-bottom:40px}
p{font:400 38px/1.5 In;color:#4a4a4a;margin-top:22px;max-width:860px}
`;
const sid = (h) => `<div class="top">FOCUS+ · PROTOCOL</div>${h}<div class="bot"><span>glowup.architect</span><span>focus-plus.space</span></div>`;
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const emOk = s => esc(s).replace(/&lt;em>/g,'<em>').replace(/&lt;\/em>/g,'</em>');
function html(sl){
  if (sl.type === 'hook') return sid(`<div class="mid"><h1>${emOk(sl.text)}</h1>${sl.sub?`<div class="sub">${esc(sl.sub)}</div>`:''}</div>`);
  return sid(`<div class="mid"><div class="num">${esc(sl.num||'')}</div><h2>${esc(sl.h)}</h2>${(sl.p||[]).map(x=>`<p>${esc(x)}</p>`).join('')}</div>`);
}
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const manifest = [];
async function shot(sl, fil){
  await page.setContent(`<!doctype html><html><head><meta charset=utf-8><style>${css}</style></head><body>${html(sl)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  // krymp rubriken om den inte får plats
  await page.evaluate(() => { for (const el of document.querySelectorAll('h1,h2')) { let s=parseFloat(getComputedStyle(el).fontSize); const mid=document.querySelector('.mid'); while (mid.getBoundingClientRect().height > 980 && s > 40) { s -= 4; el.style.fontSize = s+'px'; } } });
  await page.screenshot({ path: path.join(ut, fil) });
}
for (const x of data.filter(x => x.kind !== 'reel' && x.date <= till)) {
  const filer = [];
  let i = 0;
  for (const sl of x.slides) {
    i++;
    if (sl.shared) { filer.push(sl.shared + '.png'); continue; }
    const fil = `${x.id}-${i}.png`; await shot(sl, fil); filer.push(fil);
  }
  manifest.push({ id: x.id, date: x.date, time_cet: x.time_cet, caption: x.caption, filer });
}
for (const m of mandag) {
  const fil = `${m.id}-1.png`; await shot({ type: 'hook', text: m.hook, sub: m.sub }, fil);
  manifest.push({ id: m.id, postiz_id: m.postiz_id, date: m.date, filer: [fil, 'cta-reset.png'] });
}
fs.writeFileSync(path.join(ut, 'manifest.json'), JSON.stringify(manifest, null, 1));
await browser.close();
console.log('klart', manifest.length, 'inlägg');
