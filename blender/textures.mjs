// Do'kon yozuvlari, plakatlar, pol, yog'och va ko'cha manzarasi rasmlari (HTML ko'rinishida).
// node textures.mjs <chiqish papkasi>
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[2];
const RED = '#e2182a', GREEN = '#0f7a3e';

const page = (name, w, h, body, css = '') => writeFileSync(join(out, name + '.html'),
  `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Segoe UI',Arial;position:relative}${css}</style>${body}`);

// ---------- Yozuvlar atlasi: 2048 x 3072 ----------
const signs = [
  ['logo', RED, '', 'KORZINKA', "har kuni arzon narxlar"],
  ['kolbasa', '#8c0f18', '🌭', 'KOLBASALAR', "go'sht va dudlangan mahsulotlar"],
  ['kassa', GREEN, '🛒', 'KASSA 1', "naqd · karta · QR"],
  ['ichimlik', '#0b57b8', '🥤', 'ICHIMLIKLAR', ''],
  ['sut', '#1b86d6', '🥛', 'SUT MAHSULOTLARI', ''],
  ['chips', '#e08a00', '🍟', 'CHIPS VA GAZAK', ''],
  ['shirin', '#8a3ac8', '🍫', 'SHIRINLIKLAR', ''],
  ['choy', '#6b3a14', '☕', 'QAHVA · NONUSHTA', ''],
  ['bakaleya', '#b3761a', '🌾', 'BAKALEYA', ''],
  ['sous', '#c43a12', '🥫', 'SOUS · KONSERVA', ''],
  ['uy', '#0a8a8a', '🧼', 'UY UCHUN', ''],
  ['meva', '#3f8f1c', '🍎', 'MEVA-SABZAVOT', ''],
  ['non', '#a8621c', '🍞', 'ISSIQ NON', ''],
  ['kirish', '#2b3440', '🚪', 'KIRISH · CHIQISH', ''],
  ['javob', '#ffd400', '', 'NARXIGA JAVOB!', ''],
  ['tolov', '#ffffff', '', '', '']
];
let html = '', cells = {};
const put = (k, x, y, w, h, inner, bg, col = '#fff') => {
  cells[k] = [(x + 2) / 2048, 1 - (y + h - 2) / 3072, (x + w - 2) / 2048, 1 - (y + 2) / 3072];
  html += `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};color:${col};overflow:hidden">${inner}</div>`;
};
signs.forEach(([k, bg, ic, t, s], i) => {
  const x = i % 2 * 1024, y = (i / 2 | 0) * 256;
  if (k === 'tolov') {
    const chip = (n, c, b) => `<span style="display:inline-block;background:${b};color:${c};font:900 58px 'Segoe UI Black';padding:22px 30px;border-radius:18px;margin:0 9px">${n}</span>`;
    return put(k, x, y, 1024, 256, `<div style="height:100%;display:flex;align-items:center;justify-content:center;white-space:nowrap">${chip('HUMO', '#fff', '#c79a3a')}${chip('UZCARD', '#fff', '#0a4da2')}${chip('VISA', '#fff', '#1a1f71')}${chip('QR', '#fff', '#111')}</div>`, bg);
  }
  const dark = k === 'javob';
  put(k, x, y, 1024, 256, `<div style="height:100%;display:flex;align-items:center;justify-content:center;gap:34px;white-space:nowrap;background:linear-gradient(180deg,rgba(255,255,255,.16),transparent 60%)">
    ${ic ? `<span style="font-size:${s ? 128 : 116}px">${ic}</span>` : ''}
    <span style="text-align:${ic ? 'left' : 'center'}"><b style="font:900 ${t.length > 14 ? 70 : t.length > 11 ? 82 : k === 'logo' ? 150 : 104}px/1 'Segoe UI Black';letter-spacing:${k === 'logo' ? 6 : 0}px">${t}</b>${s ? `<br><i style="font:600 42px 'Segoe UI';opacity:.92">${s}</i>` : ''}</span></div>`,
    bg, dark ? '#d3121c' : '#fff');
});
const poster = (k, i, bg, inner, col) => put(k, i % 4 * 512, 2048 + (i / 4 | 0) * 512, 512, 512, `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">${inner}</div>`, bg, col);
const P = (e, a, b, p, o) => `<div style="font-size:150px;line-height:1.1">${e}</div><b style="font:900 46px/1.05 'Segoe UI Black'">${a}</b><span style="font:600 28px 'Segoe UI'">${b}</span><div style="margin-top:14px;background:#ffd400;color:#c4121b;font:900 64px/1 'Segoe UI Black';padding:12px 26px;border-radius:14px">${p}</div>${o ? `<s style="font:600 30px 'Segoe UI';margin-top:6px">${o}</s>` : ''}`;
poster('p1', 0, 'linear-gradient(#e2182a,#a80d18)', P('🌭', 'Sutli Extra', 'Sherin sosiska 700 g', '66 900', ''));
poster('p2', 1, 'linear-gradient(#0b57b8,#07306b)', P('☕', 'Nescafe Classic', 'eriydigan qahva 95 g', '44 990', ''));
poster('p3', 2, 'linear-gradient(#0f7a3e,#074a24)', P('🍎', 'Olma «Piros»', '1 kg', '12 990', ''));
poster('p4', 3, 'linear-gradient(#6a4aa0,#3d2768)', P('🍫', 'Nestle shokolad', 'sutli 75 g', '12 990', ''));
poster('soat', 4, '#fff', `<svg viewBox="-100 -100 200 200" width="512" height="512"><circle r="96" fill="#fff" stroke="#222" stroke-width="7"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0-84V-70" stroke="#222" stroke-width="5" transform="rotate(${i * 30})"/>`).join('')}<path d="M0 8V-46" stroke="#111" stroke-width="7" transform="rotate(300)"/><path d="M0 10V-66" stroke="#111" stroke-width="4" transform="rotate(60)"/><circle r="6" fill="${RED}"/></svg>`);
poster('halol', 5, '#0f7a3e', `<div style="border:12px solid #fff;border-radius:50%;width:400px;height:400px;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font:900 104px/1 'Segoe UI Black'">YANGI</b><span style="font:600 38px 'Segoe UI'">har kuni keltiriladi</span></div>`);
poster('pol', 6, '#ffd400', `<b style="font:900 74px/1.1 'Segoe UI Black'">KASSA</b><div style="font-size:220px;line-height:1">⬆</div><b style="font:900 44px 'Segoe UI Black'">SHU YERDA</b>`, '#111');
poster('bejik', 7, '#fff', `<b style="font:900 66px 'Segoe UI Black';color:${RED}">KORZINKA</b><b style="font:900 100px 'Segoe UI Black';color:#111">Nilufar</b><span style="font:600 50px 'Segoe UI';color:#444">sotuvchi</span>`);
page('signs', 2048, 3072, html);
writeFileSync(join(out, 'signs.json'), JSON.stringify(cells));

// ---------- Pol: 2x2 kafel ----------
page('floor', 1024, 1024, `<svg width="1024" height="1024"><defs>
<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="5" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .40  0 0 0 0 .37  .9 .5 0 0 -.62"/></filter>
<filter id="s" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="9" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .28  0 0 0 0 .25  0 3 0 0 -1.9"/></filter></defs>
<rect width="1024" height="1024" fill="#d9d6cf"/>
${[[0, 0, '#dedbd4'], [512, 0, '#d6d3cb'], [0, 512, '#d4d1ca'], [512, 512, '#dddad3']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="512" height="512" fill="${c}"/>`).join('')}
<rect width="1024" height="1024" filter="url(#n)" opacity=".5"/><rect width="1024" height="1024" filter="url(#s)" opacity=".5"/>
<g stroke="#a9a59c" stroke-width="5"><path d="M0 512H1024M512 0V1024"/><path d="M0 1H1024M1 0V1024" stroke-width="5"/></g>
<g stroke="#f4f2ec" stroke-width="2" opacity=".7"><path d="M0 516H1024M516 0V1024"/></g></svg>`);

// ---------- Yog'och ----------
page('wood', 512, 512, `<svg width="512" height="512"><defs><filter id="w" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .11" numOctaves="4" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .30  0 0 0 0 .16  0 0 0 0 .06  0 2.4 0 0 -.95"/></filter></defs>
<rect width="512" height="512" fill="#c08a52"/><rect width="512" height="512" filter="url(#w)"/>
<g stroke="#5a3618" stroke-width="3" opacity=".7">${[0, 128, 256, 384].map(y => `<path d="M0 ${y + 1}H512"/>`).join('')}</g></svg>`);

// ---------- Oyna ortidagi ko'cha ----------
let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
let b = '';
for (let x = -40; x < 2048;) {
  const w = 150 + r() * 170, h = 190 + r() * 230, c = ['#d9c9b0', '#c9b49a', '#e6dccb', '#b8a690', '#cfd6da'][r() * 5 | 0];
  b += `<rect x="${x}" y="${560 - h}" width="${w}" height="${h}" fill="${c}"/>`;
  for (let i = 18; i < w - 26; i += 38) for (let j = 22; j < h - 70; j += 48) b += `<rect x="${x + i}" y="${560 - h + j}" width="22" height="30" fill="#6f8ba3" opacity="${.55 + r() * .4}"/>`;
  x += w + r() * 24;
}
let trees = '';
for (let i = 0; i < 13; i++) { const x = 60 + i * 160 + r() * 50; trees += `<rect x="${x - 6}" y="500" width="12" height="90" fill="#6b4a2c"/>`; for (let k = 0; k < 7; k++) trees += `<circle cx="${x - 40 + r() * 80}" cy="${440 + r() * 70}" r="${26 + r() * 20}" fill="${['#5a8f3a', '#6fa648', '#4a7d30'][k % 3]}"/>`; }
let cars = '';
for (let i = 0; i < 7; i++) { const x = 90 + i * 290 + r() * 60, c = ['#fff', '#d8dadd', '#2b2f36', '#fff', '#b3202a', '#8fa3b5', '#fff'][i]; cars += `<g transform="translate(${x} 610)"><path d="M0 40Q0 14 24 12L52-14Q58-20 70-20H128Q140-20 148-12L172 12Q196 14 198 40V54H0Z" fill="${c}"/><path d="M34 12L58-10H92V12ZM98 12V-10H128Q134-10 138-6L156 12Z" fill="#33414d"/><circle cx="42" cy="54" r="19" fill="#1b1b1b"/><circle cx="42" cy="54" r="9" fill="#aab"/><circle cx="156" cy="54" r="19" fill="#1b1b1b"/><circle cx="156" cy="54" r="9" fill="#aab"/></g>`; }
// oynadan tashqari fokusdan chiqqan va yorug'roq – suratdagidek
page('street', 2048, 768, `<svg width="2048" height="768" style="filter:blur(5px) brightness(1.13) saturate(.72);transform:scale(1.03)"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb8ea"/><stop offset="1" stop-color="#eaf4fb"/></linearGradient></defs><rect width="2048" height="600" fill="url(#a)"/>${b}${trees}<rect y="588" width="2048" height="26" fill="#cfcac0"/><rect y="614" width="2048" height="154" fill="#7d7f83"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 135}" y="704" width="70" height="9" fill="#eee"/>`).join('')}${cars}</svg>`);
console.log('ok');
