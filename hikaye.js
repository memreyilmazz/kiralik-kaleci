/* Fotoğraflı Instagram hikâyesi düzenleyici. 1080x1920, fotoğraf cihazdan çıkmaz. Dışarıya window.HK verir. */
{
const W = 1080, H = 1920, LS = Object.assign;
const YAZI = {
  kalin: ['Kalın', '900', 'Archivo', 1.02], afis: ['Afiş', '400', 'KKAnton', 1.14], spor: ['Spor', 'italic 800', 'KKBarlow', .98], forma: ['Forma', '400', 'KKSaira', 1.06],
  tombul: ['Tombul', '800', 'KKBaloo', 1.02], firca: ['Fırça', '400', 'KKCaveat', .96], tabela: ['Tabela', '400', 'KKBungee', 1.08], zarif: ['Zarif', 'italic 800', 'KKPlayfair', 1.08], sade: ['Sade', '600', 'Archivo', 1.18]
};
const RENK = ['#ffffff', '#ffe81a', '#1a1c14', '#d62420', '#46b553', '#0f5f2e', '#bfe7ff', '#ff8a1f'];
const FILTRE = { dogal: ['Doğal', 1, 1, 0, 0], canli: ['Canlı', 1.32, 1.1, 0, 4], gece: ['Gece maçı', 1.12, 1.06, 6, 26], sicak: ['Sıcak', 1.12, 1.05, 20, 4], sinema: ['Sinema', .86, 1.22, -10, -4], sb: ['Siyah beyaz', 0, 1.2, 0, 2] };
const DUZEN = { tam: ['Tam ekran', [0, 0, W, H, 0]], cerceve: ['Çerçeveli', [84, 470, 912, 1010, 40]], ust: ['Üstte', [0, 0, W, 1190, 0]], alt: ['Altta', [0, 730, W, 1190, 0]] };
const METIN = [
  ['Kaleciniz mi eksik?', 'Saha ve saati yaz, kaleciniz gelsin.'], ['Bugün de kaledeydik', 'Sıradaki maç sizinki olsun.'], ['Kaleye kim geçecek?', 'Bu soruyu bir daha sormayın.'],
  ['Maç var, kaleci yok mu?', 'DM\'den yaz, hemen ayarlayalım.'], ['Kura çekmeye son', 'Kimse zorla kaleye geçmesin.'], ['Bir maç daha tamam', 'Davet eden ekibe teşekkürler.'],
  ['Eldivenler hazır', 'Geriye sahayı söylemek kalıyor.'], ['Son dakika kaleci mi lazım?', 'Yaz, müsaitsek geliyoruz.'], ['Kadro tamam, kaleci bizden', 'Gün ve saati gönder.'],
  ['Kale bizde, goller sizde', 'Eskişehir\'in kiralık kalecisi.'], ['Her hafta hazır kaleci', 'Gününüzü ayıralım, derdiniz bitsin.'], ['Bu akşam boşuz', 'Maçı olan yazsın.']
];
const el = o => LS({ ac: true, m: '', f: 'kalin', b: 60, r: '#ffffff', v: '', hiza: 'orta', x: 540, y: 960, dy: .5, g: 920, kutu: 'yok', kr: '#1a1c14', buyuk: false, golge: true, don: 0 }, o);
const kur = (foto, baslik, alt, saha, logo, hesap) => ({ zemin: '#ffe81a', foto: LS({ duzen: 'tam', z: 1, x: 0, y: 0, f: 'canli', isik: 0, k: 55, ky: 'iki' }, foto), baslik: el(baslik), alt: el(LS({ bagli: true, ara: 44, b: 48, f: 'sade' }, alt)), saha: el(LS({ ikon: true, b: 50, f: 'kalin', kutu: 'hap', kr: '#ffe81a', r: '#1a1c14', golge: false, y: 1560 }, saha)), logo: LS({ ac: true, x: 540, y: 380, b: 230 }, logo), hesap: el(LS({ m: '@kiralikkalecieskisehirr', b: 36, f: 'sade', y: 1660 }, hesap)) });
/* Hazır düzenler. Instagram'ın üst ve alt düğmelerine denk gelen 250 piksel boş bırakılır. */
const HAZIR = {
  afis: ['Afiş', () => kur({ k: 60 }, { f: 'afis', b: 168, v: '#ffe81a', buyuk: true, y: 1450, dy: 1 }, {}, {}, { y: 370 }, {})],
  kose: ['Köşe', () => kur({ k: 68, ky: 'alt' }, { f: 'spor', b: 176, buyuk: true, hiza: 'sol', x: 84, y: 1440, dy: 1, g: 900 }, { hiza: 'sol', x: 84 }, { hiza: 'sol', x: 84, kutu: 'yok', r: '#ffe81a', b: 56, golge: true, y: 1530 }, { x: 190, y: 380, b: 210 }, { hiza: 'sol', x: 84, y: 1622 })],
  serit: ['Şerit', () => kur({ k: 35 }, { f: 'kalin', b: 118, r: '#1a1c14', kutu: 'satir', kr: '#ffe81a', golge: false, don: -4, y: 1470, dy: 1 }, { kutu: 'satir', kr: '#1a1c14', b: 46, golge: false, ara: 40, don: -4 }, { kr: '#ffffff', y: 1586 }, { x: 540, y: 400, b: 250 }, { y: 1688 })],
  cerceve: ['Çerçeve', () => kur({ duzen: 'cerceve', k: 0 }, { f: 'tabela', b: 92, r: '#1a1c14', golge: false, hiza: 'sol', y: 345, dy: .5, g: 690, x: 306 }, { bagli: false, r: '#1a1c14', golge: false, y: 1552 }, { kr: '#1a1c14', r: '#ffe81a', y: 1440 }, { x: 170, y: 345, b: 230 }, { r: '#1a1c14', golge: false, y: 1640 })],
  yarim: ['Yarım', () => LS(kur({ duzen: 'ust', k: 0 }, { f: 'tombul', b: 132, v: '#ffe81a', golge: false, y: 1300, dy: 0 }, { golge: false, ara: 34 }, { y: 1190 }, { x: 540, y: 350, b: 210 }, { golge: false, y: 1690, r: '#ffe81a' }), { zemin: '#12351f' })],
  imza: ['Sade', () => kur({ k: 40, f: 'dogal', ky: 'alt' }, { f: 'zarif', b: 104, y: 1480, dy: 1 }, { ac: false }, { kutu: 'yok', r: '#ffffff', f: 'sade', b: 46, golge: true, y: 1550 }, { x: 540, y: 1690, b: 150 }, { ac: false })],
  firca: ['Fırça', () => kur({ k: 50, f: 'sicak' }, { f: 'firca', b: 190, v: '#ffe81a', don: -5, y: 1470, dy: 1 }, { f: 'firca', b: 74, don: -5, ara: 34 }, { f: 'firca', b: 64, y: 1570 }, { x: 540, y: 380, b: 240 }, { y: 1680 })]
};
let C = null, D = null, gecmis = [], ileri = [], foto = null, fotoAd = '', islem = {}, sek = 'duzen', hedef = 'baslik', kalip = 'afis', suruk = null, kilavuz = {}, cizNo = 0, logo = null, surgu = false;
const $ = s => document.querySelector(s), kopya = o => JSON.parse(JSON.stringify(o));
const yazi = (e, b = e.b) => `${YAZI[e.f][1]} ${b}px ${YAZI[e.f][2]}, Archivo, Arial, sans-serif`;
const olcC = document.createElement('canvas').getContext('2d');
const metinAl = (d, k) => { const e = d[k], m = k === 'saha' ? (e.m || '') : e.m; return e.buyuk ? m.toLocaleUpperCase('tr') : m; };
/* Metni satırlara böl, sığmayan sözcük varsa küçült */
function yerlestir(d, k) {
  const e = d[k], m = metinAl(d, k).trim(); if (!e.ac || !m) return null;
  let b = e.b; const c = olcC; c.font = yazi(e, b);
  const enU = Math.max(...m.split(/\s+/).map(s => c.measureText(s).width)); if (enU > e.g) { b = Math.floor(b * e.g / enU); c.font = yazi(e, b); }
  const l = []; for (const p of m.split('\n')) { let s = ''; for (const w of p.split(/\s+/)) { const t = s ? s + ' ' + w : w; if (c.measureText(t).width > e.g && s) { l.push(s); s = w; } else s = t; } l.push(s); }
  const ik = e.ikon ? b * .92 : 0, en = l.map(s => c.measureText(s).width + ik), w = Math.max(...en), o = c.measureText('HİŞ'), hi = c.measureText('H').actualBoundingBoxAscent || b * .7;
  const pay = e.kutu === 'yok' ? 0 : b * .34, sy = b * YAZI[e.f][3] * (e.kutu === 'satir' ? 1.42 : 1);
  return { l, b, ik, en, w, hi, pay, sy, h: hi + (l.length - 1) * sy + pay * 2, W: w + (e.kutu === 'yok' ? 0 : b * .9) };
}
function konumla(d) {
  const o = {}, B = yerlestir(d, 'baslik'), A = yerlestir(d, 'alt');
  for (const k of ['baslik', 'alt', 'saha', 'hesap']) { const p = k === 'baslik' ? B : k === 'alt' ? A : yerlestir(d, k); if (p) o[k] = LS(p, { x: d[k].x, y: d[k].y - p.h * d[k].dy }); }
  if (B && A && d.alt.bagli) { const t = B.h + d.alt.ara + A.h, y = d.baslik.y - t * d.baslik.dy; LS(o.baslik, { y }); LS(o.alt, { x: d.baslik.x, y: y + B.h + d.alt.ara, grup: [d.baslik.x, y + t / 2] }); o.baslik.grup = o.alt.grup; }
  for (const k in o) { const p = o[k], hz = d[k].hiza; p.sol = hz === 'sol' ? p.x : hz === 'sag' ? p.x - p.W : p.x - p.W / 2; p.mrk = p.grup || [p.sol + p.W / 2, p.y + p.h / 2]; p.don = p.grup ? d.baslik.don : d[k].don; }
  if (d.logo.ac) o.logo = { sol: d.logo.x - d.logo.b / 2, y: d.logo.y - d.logo.b / 2, W: d.logo.b, h: d.logo.b, don: 0, mrk: [d.logo.x, d.logo.y] };
  return o;
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); };
function dondur(c, p) { if (p.don) { c.translate(...p.mrk); c.rotate(p.don * Math.PI / 180); c.translate(-p.mrk[0], -p.mrk[1]); } }
function metinCiz(c, d, k, p) {
  const e = d[k], ek = e.kutu === 'yok' ? 0 : p.b * .45; c.save(); dondur(c, p); c.font = yazi(e, p.b); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const sx = i => e.hiza === 'sol' ? p.sol + ek : e.hiza === 'sag' ? p.sol + p.W - ek - p.en[i] : p.sol + (p.W - p.en[i]) / 2;
  if (e.kutu !== 'yok') {
    c.fillStyle = e.kr;
    if (e.kutu === 'satir') p.l.forEach((_, i) => { rr(c, sx(i) - ek, p.y + i * p.sy, p.en[i] + ek * 2, p.hi + p.pay * 2, p.b * .16); c.fill(); });
    else if (e.kutu === 'bant') c.fillRect(-300, p.y - p.b * .1, W + 600, p.h + p.b * .2);
    else { rr(c, p.sol, p.y, p.W, p.h, e.kutu === 'hap' ? 999 : p.b * .26); c.fill(); }
  }
  if (e.golge) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = p.b * .22; c.shadowOffsetY = p.b * .04; }
  p.l.forEach((s, i) => {
    const y = p.y + p.pay + p.hi + i * p.sy, x = sx(i); c.fillStyle = e.v && p.l.length > 1 && i === p.l.length - 1 ? e.v : e.r;
    if (p.ik && !i) { const r = p.b * .27, cx = x + p.b * .34, cy = y - p.hi + r * .92; c.beginPath(); c.arc(cx, cy, r, Math.PI * .86, Math.PI * .14); c.quadraticCurveTo(cx + r * .62, cy + r * 1.25, cx, cy + r * 2.15); c.quadraticCurveTo(cx - r * .62, cy + r * 1.25, cx + r * Math.cos(Math.PI * .86), cy + r * Math.sin(Math.PI * .86)); c.moveTo(cx + r * .4, cy); c.arc(cx, cy, r * .4, 0, Math.PI * 2, true); c.closePath(); c.fill('evenodd'); }
    c.fillText(s, x + p.ik, y);
  });
  c.restore();
}
/* Fotoğrafın renk ayarı bir kez hesaplanır, sürgü oynarken küçük kopya kullanılır */
function fotoIsle(d, kucuk) {
  if (!foto) return null; const { f, isik } = d.foto, a = `${f}|${isik}|${kucuk}`; if (islem[a]) return islem[a];
  const F = FILTRE[f], o = Math.min(1, (kucuk ? 1000 : 2600) / Math.max(foto.width, foto.height)), k = document.createElement('canvas'); k.width = Math.round(foto.width * o); k.height = Math.round(foto.height * o);
  const c = k.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, k.width, k.height);
  if (f !== 'dogal' || isik) {
    const g = c.getImageData(0, 0, k.width, k.height), v = g.data, [, sat, kon, sic, par] = F, ek = par + isik * .9;
    const T = new Float32Array(256); for (let i = 0; i < 256; i++) T[i] = (i - 128) * kon + 128 + ek * (1 - Math.abs(i - 128) / 170);
    for (let i = 0; i < v.length; i += 4) { const R = T[v[i]], G = T[v[i + 1]], B = T[v[i + 2]], L = R * .3 + G * .59 + B * .11; v[i] = L + (R - L) * sat + sic; v[i + 1] = L + (G - L) * sat + sic * .25; v[i + 2] = L + (B - L) * sat - sic; }
    c.putImageData(g, 0, 0);
  }
  if (Object.keys(islem).length > 9) islem = {};
  return islem[a] = k;
}
function fotoYer(d) { const [x, y, w, h, r] = DUZEN[d.foto.duzen][1]; if (!foto) return { x, y, w, h, r }; const o = Math.max(w / foto.width, h / foto.height) * d.foto.z, fw = foto.width * o, fh = foto.height * o, mx = (fw - w) / 2, my = (fh - h) / 2; d.foto.x = Math.max(-mx, Math.min(mx, d.foto.x)); d.foto.y = Math.max(-my, Math.min(my, d.foto.y)); return { x, y, w, h, r, fx: x + w / 2 - fw / 2 + d.foto.x, fy: y + h / 2 - fh / 2 + d.foto.y, fw, fh }; }
function boya(c, d, kucuk) {
  const q = fotoYer(d); c.fillStyle = d.zemin; c.fillRect(0, 0, W, H);
  c.save(); if (q.r) { rr(c, q.x, q.y, q.w, q.h, q.r); c.clip(); } else { c.beginPath(); c.rect(q.x, q.y, q.w, q.h); c.clip(); }
  if (foto) { c.imageSmoothingQuality = 'high'; c.drawImage(fotoIsle(d, kucuk), q.fx, q.fy, q.fw, q.fh); }
  else { const g = c.createLinearGradient(0, q.y, 0, q.y + q.h); g.addColorStop(0, '#5a8f63'); g.addColorStop(1, '#234b2f'); c.fillStyle = g; c.fillRect(q.x, q.y, q.w, q.h); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 6; const cy = q.y + q.h * .5; c.beginPath(); c.moveTo(q.x, cy); c.lineTo(q.x + q.w, cy); c.moveTo(q.x + q.w / 2 + 170, cy); c.arc(q.x + q.w / 2, cy, 170, 0, 7); c.stroke(); }
  const k = d.foto.k / 100; if (k) {
    if (d.foto.ky === 'hepsi') { c.fillStyle = `rgba(0,0,0,${k * .62})`; c.fillRect(q.x, q.y, q.w, q.h); }
    else { const G = (a, b, s) => { const g = c.createLinearGradient(0, a, 0, b); for (let i = 0; i <= 6; i++) { const t = i / 6; g.addColorStop(t, `rgba(0,0,0,${(s * (1 - t) * (1 - t) * (1 + 2 * t)).toFixed(3)})`); } c.fillStyle = g; c.fillRect(q.x, q.y, q.w, q.h); }; G(q.y + q.h, q.y + q.h * .3, k * 1.05); if (d.foto.ky === 'iki') G(q.y, q.y + q.h * .36, k * .62); }
  }
  c.restore();
  const o = konumla(d);
  if (o.logo && logo) { c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 26; c.shadowOffsetY = 6; c.imageSmoothingQuality = 'high'; c.drawImage(logo, o.logo.sol, o.logo.y, o.logo.W, o.logo.h); c.restore(); }
  for (const k of ['hesap', 'saha', 'alt', 'baslik']) if (o[k]) metinCiz(c, d, k, o[k]);
  return o;
}
let son = {};
function ciz(kucuk = surgu) {
  const k = $('#hkT'); if (!k || !D) return; const c = k.getContext('2d'); son = boya(c, D, kucuk);
  if (suruk) {
    c.save(); c.setLineDash([18, 14]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.75)'; for (const y of [250, 1670]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.setLineDash([]); c.strokeStyle = '#ffe81a'; c.lineWidth = 4; if (kilavuz.x) { c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); } c.restore();
    const p = son[suruk.k]; if (p) { c.save(); dondur(c, p); c.strokeStyle = '#fff'; c.lineWidth = 5; c.shadowColor = '#000'; c.shadowBlur = 8; rr(c, p.sol - 20, p.y - 20, p.W + 40, p.h + 40, 18); c.stroke(); c.restore(); }
  }
  const b = $('#hkFoto'); if (b) { b.hidden = !!foto; }
}
const iste = () => { if (!cizNo) cizNo = requestAnimationFrame(() => { cizNo = 0; ciz(); }); };
let tz = 0; const kucukler = () => { clearTimeout(tz); tz = setTimeout(() => document.querySelectorAll('[data-hkt]').forEach(k => { const d = kalipKur(k.dataset.hkt), c = k.getContext('2d'); c.setTransform(k.width / W, 0, 0, k.height / H, 0, 0); boya(c, d, true); }), 30); };
const OK_ = { geri: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6', ileri: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6', sifir: 'M4.500 9A8 8 0 1 1 4 13M4 4v5h5' };
const ikon = k => `<svg class="ic" viewBox="0 0 24 24"><path d="${OK_[k].replace('4.500', '4.5')}"/></svg>`;
const tuslar = () => { const g = $('[data-a=geri]'), i = $('[data-a=ileri]'); if (g) { g.disabled = !gecmis.length; i.disabled = !ileri.length; } };
const sakla = () => { const s = JSON.stringify(D); if (gecmis.at(-1) !== s) gecmis.push(s); if (gecmis.length > 60) gecmis.shift(); ileri = []; tuslar(); };
/* Her ayarın yanındaki sıfırlama: seçili düzenin kendi değerine döner */
let vars = null; const VAR = () => { if (vars?.k !== kalip) { const ben = kalip.startsWith('b:') ? C.duzenler()[+kalip.slice(2)]?.d : null, d = ben ? kopya(ben) : HAZIR[HAZIR[kalip] ? kalip : 'afis'][1](), s = C.sonSaha(); if (!ben) [d.baslik.m, d.alt.m] = METIN[0]; d.saha.m = s?.ad || ''; d.saha.id = s?.id || ''; LS(d.foto, { z: 1, x: 0, y: 0 }); vars = { k: kalip, d }; } return vars.d; };
const al = (d, y) => { const [a, b] = y.split('.'); return b ? d[a][b] : d[a]; };
const farkli = l => l.split(',').some(y => al(D, y) !== al(VAR(), y));
const sf = (l, ad) => `<button class="hk-0" data-act="hk" data-a="sifir" data-v="${l}" aria-label="${ad} ayarını sıfırla" title="Sıfırla" ${farkli(l) ? '' : 'disabled'}>${ikon('sifir')}</button>`;
const sfTaze = () => document.querySelectorAll('.hk-0').forEach(b => { b.disabled = !farkli(b.dataset.v); });
/* Kalıp değişince yazı, saha ve fotoğraf yeri korunur */
function kalipKur(k) {
  const ben = k.startsWith('b:') ? C.duzenler()[+k.slice(2)]?.d : null, d = ben ? kopya(ben) : HAZIR[k][1]();
  if (D) { d.baslik.m = D.baslik.m; d.alt.m = D.alt.m; d.saha.m = D.saha.m; d.saha.id = D.saha.id; d.hesap.m = D.hesap.m; if (D.foto.duzen === d.foto.duzen) LS(d.foto, { z: D.foto.z, x: D.foto.x, y: D.foto.y }); d.foto.isik = D.foto.isik; }
  else { [d.baslik.m, d.alt.m] = METIN[0]; const s = C.sonSaha(); d.saha.m = s?.ad || ''; d.saha.id = s?.id || ''; }
  return d;
}

/* ---------- panel ---------- */
const esc = s => C.esc(s), cip = (a, v, t, bas, ek = '') => `<button class="chip" data-act="hk" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!bas}" ${ek}>${t}</button>`;
const surg = (y, t, mn, mx, v, ad = 1) => `<div class="hk-s"><label for="hk-${y}">${t}</label><input id="hk-${y}" type="range" data-hk="${y}" min="${mn}" max="${mx}" step="${ad}" value="${v}">${sf(y, t)}</div>`;
const renkler = (y, t, v, bos) => `<div class="hk-r"><span>${t}</span>${sf(y, t)}<div>${bos ? `<button class="yk" data-act="hk" data-a="deg" data-y="${y}" data-v="" aria-pressed="${!v}" aria-label="Yok"></button>` : ''}${RENK.map(r => `<button style="background:${r}" data-act="hk" data-a="deg" data-y="${y}" data-v="${r}" aria-pressed="${v === r}" aria-label="${t} ${r}"></button>`).join('')}<label style="background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)"><input type="color" data-hk="${y}" value="${/^#/.test(v) ? v : '#ffffff'}" aria-label="${t}, başka renk"></label></div></div>`;
const satir = (t, y, ic) => `<div class="hk-r"><span>${t}</span>${sf(y, t)}<div class="chips">${ic}</div></div>`;
const ac = (k, t) => `<label class="hk-ac"><b>${t}</b><input type="checkbox" data-hk="${k}.ac" ${D[k].ac ? 'checked' : ''}></label>`;
function stil(k) {
  const e = D[k], yk = k === 'alt' && e.bagli ? 'baslik' : k;
  return `<div class="hk-r"><span>Yazı tipi</span>${sf(k + '.f', 'Yazı tipi')}<div class="hk-f chips">${Object.entries(YAZI).map(([i, y]) => `<button data-act="hk" data-a="deg" data-y="${k}.f" data-v="${i}" aria-pressed="${e.f === i}" style="font:${y[1]} 21px ${y[2]},Archivo">${y[0]}</button>`).join('')}</div></div>
  ${surg(k + '.b', 'Boyut', 24, k === 'baslik' ? 300 : 160, e.b)}${renkler(k + '.r', 'Renk', e.r)}${k === 'baslik' ? renkler('baslik.v', 'Son satır', e.v, true) : ''}
  ${satir('Arka plan', k + '.kutu', [['yok', 'Yok'], ['satir', 'Satır'], ['kutu', 'Kutu'], ['hap', 'Oval'], ['bant', 'Bant']].map(([v, t]) => cip('deg', v, t, e.kutu === v, `data-y="${k}.kutu"`)).join(''))}${e.kutu !== 'yok' ? renkler(k + '.kr', 'Arka plan rengi', e.kr) : ''}
  ${satir('Hizala', D.alt.bagli && (k === 'baslik' || k === 'alt') ? 'baslik.hiza,alt.hiza,baslik.x,alt.x' : k + '.hiza,' + k + '.x', [['sol', 'Sola'], ['orta', 'Ortala'], ['sag', 'Sağa']].map(([v, t]) => cip('hiza', v, t, e.hiza === v, `data-y="${k}"`)).join(''))}
  ${satir('Yeri', `${yk}.x,${yk}.y,${yk}.dy`, [['330', 'Üst'], ['960', 'Orta'], ['1540', 'Alt']].map(([v, t]) => cip('yer', v, t, false, `data-y="${k}"`)).join(''))}
  ${surg(k + '.g', 'Satır genişliği', 300, 1000, e.g, 10)}${k === 'alt' && e.bagli ? '' : surg(k + '.don', 'Eğim', -20, 20, e.don)}
  ${satir('Efektler', `${k}.buyuk,${k}.golge${k === 'alt' ? ',alt.bagli' : k === 'saha' ? ',saha.ikon' : ''}`, cip('ters', k + '.buyuk', 'BÜYÜK HARF', e.buyuk) + cip('ters', k + '.golge', 'Gölge', e.golge) + (k === 'alt' ? cip('ters', 'alt.bagli', 'Başlığın altında dursun', e.bagli) : k === 'saha' ? cip('ters', 'saha.ikon', 'Konum işareti', e.ikon) : ''))}`;
}
const PANEL = {
  duzen: () => `<div class="hk-k">${[...Object.keys(HAZIR), ...C.duzenler().map((_, i) => 'b:' + i)].map(k => `<div><button data-act="hk" data-a="kalip" data-v="${k}" aria-pressed="${kalip === k}"><canvas data-hkt="${k}" width="216" height="384"></canvas>${esc(k[1] === ':' ? C.duzenler()[+k.slice(2)].ad : HAZIR[k][0])}</button>${k[1] === ':' ? `<button class="hk-x" data-act="hk" data-a="dsil" data-v="${k.slice(2)}" aria-label="Bu düzeni sil">×</button>` : ''}</div>`).join('')}</div><button class="btn" data-act="hk" data-a="dkaydet">Bu düzeni kaydet</button><p class="mute kucuk">Beğendiğin ayarları kaydet, sonraki maçta yalnızca fotoğrafı değiştir.</p>`,
  foto: () => `<div class="dizi"><button class="btn ana" data-act="hk" data-a="foto">${foto ? 'Fotoğrafı değiştir' : 'Galeriden fotoğraf seç'}</button>${foto ? '<button class="btn" data-act="hk" data-a="ortala">Ortala</button>' : ''}</div>
  ${satir('Fotoğrafın yeri', 'foto.duzen,foto.x,foto.y', Object.entries(DUZEN).map(([v, [t]]) => cip('deg', v, t, D.foto.duzen === v, 'data-y="foto.duzen"')).join(''))}${D.foto.duzen === 'tam' ? '' : renkler('zemin', 'Zemin rengi', D.zemin)}
  ${surg('foto.z', 'Yakınlaştır', 1, 4, D.foto.z, .02)}${satir('Renk havası', 'foto.f', Object.entries(FILTRE).map(([v, [t]]) => cip('deg', v, t, D.foto.f === v, 'data-y="foto.f"')).join(''))}
  ${surg('foto.isik', 'Parlaklık', -60, 80, D.foto.isik)}${surg('foto.k', 'Karartma', 0, 100, D.foto.k)}${satir('Karartma yeri', 'foto.ky', [['iki', 'Üst ve alt'], ['alt', 'Yalnızca alt'], ['hepsi', 'Her yer']].map(([v, t]) => cip('deg', v, t, D.foto.ky === v, 'data-y="foto.ky"')).join(''))}`,
  yazi: () => `<div class="hk-m">${METIN.map(([b, a], i) => `<button data-act="hk" data-a="metin" data-v="${i}" aria-pressed="${D.baslik.m === b}"><b>${esc(b)}</b>${esc(a)}</button>`).join('')}</div>
  <div class="chips">${cip('hedef', 'baslik', 'Başlık', hedef !== 'alt')}${cip('hedef', 'alt', 'Alt yazı', hedef === 'alt')}</div>${(k => `${ac(k, 'Göster')}<div class="hk-y"><textarea data-hk="${k}.m" rows="2" maxlength="140" aria-label="${k === 'alt' ? 'Alt yazı' : 'Başlık'}">${esc(D[k].m)}</textarea>${sf(k + '.m', 'Yazı')}</div>${stil(k)}`)(hedef === 'alt' ? 'alt' : 'baslik')}`,
  saha: () => `${ac('saha', 'Saha adını göster')}<div class="hk-y"><select data-hk="saha.id" aria-label="Saha"><option value="">Saha seç</option>${C.sahalar().map(s => `<option value="${esc(s.id)}" ${s.id === D.saha.id ? 'selected' : ''}>${esc(s.ad)}</option>`).join('')}</select>${sf('saha.id,saha.m', 'Saha')}</div>${stil('saha')}`,
  logo: () => `${ac('logo', 'Logoyu göster')}${surg('logo.b', 'Boyut', 100, 620, D.logo.b)}${satir('Yeri', 'logo.x,logo.y', [['190,370', 'Sol üst'], ['540,370', 'Üst orta'], ['890,370', 'Sağ üst'], ['190,1560', 'Sol alt'], ['540,1560', 'Alt orta'], ['890,1560', 'Sağ alt']].map(([v, t]) => cip('lyer', v, t, D.logo.x + ',' + D.logo.y === v)).join(''))}
  <hr>${ac('hesap', 'Hesap adını göster')}<div class="hk-y"><input data-hk="hesap.m" value="${esc(D.hesap.m)}" maxlength="60" aria-label="Hesap adı" autocapitalize="off">${sf('hesap.m', 'Hesap adı')}</div>${stil('hesap')}`
};
const SEK = { duzen: 'Düzen', foto: 'Fotoğraf', yazi: 'Yazılar', saha: 'Saha', logo: 'Logo' };
function panel() {
  const p = $('#hkP'); if (!p) return; const kay = [...p.querySelectorAll('.hk-m,.hk-f,.hk-k')].map(x => [x.className, x.scrollLeft]);
  p.innerHTML = PANEL[sek](); kay.forEach(([k, l]) => { const x = p.querySelector('.' + k); if (x) x.scrollLeft = l; }); document.querySelectorAll('.hk-t button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === sek)); if (sek === 'duzen') kucukler();
}
const ekran = () => { if (!D) D = kalipKur(kalip); return `<a class="geri" href="#bugun"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Bugün</a><div class="hk"><div class="hk-on"><div class="hk-c"><canvas id="hkT" width="${W}" height="${H}" role="img" aria-label="Hikâye önizlemesi. Yazı, logo ve fotoğraf parmakla taşınır."></canvas><button id="hkFoto" class="btn ana" data-act="hk" data-a="foto">Fotoğraf seç</button></div>
  <div class="hk-b"><h1>Hikâye hazırla</h1><p class="mute kucuk">Parmağınla taşı, iki parmakla büyüt.</p><button class="btn" data-act="hk" data-a="foto">Fotoğraf</button><div class="hk-g"><button class="btn" data-act="hk" data-a="geri" aria-label="Geri al" title="Geri al" ${gecmis.length ? '' : 'disabled'}>${ikon('geri')}</button><button class="btn" data-act="hk" data-a="ileri" aria-label="İleri al" title="İleri al" ${ileri.length ? '' : 'disabled'}>${ikon('ileri')}</button></div><button class="btn ana" data-act="hk" data-a="indir">Kaydet</button></div></div>
  <div class="hk-a"><div class="hk-t" role="tablist">${Object.entries(SEK).map(([k, t]) => `<button role="tab" data-act="hk" data-a="sek" data-v="${k}" aria-selected="${sek === k}">${t}</button>`).join('')}</div><div id="hkP" class="hk-p"></div></div></div>`; };
const koy = (y, v) => { const [a, b] = y.split('.'); if (b) D[a][b] = v; else D[a] = v; };
/* ---------- fotoğraf ---------- */
const girdi = document.createElement('input'); girdi.type = 'file'; girdi.accept = 'image/*'; girdi.id = 'hkDosya'; girdi.hidden = true; document.body.append(girdi);
girdi.addEventListener('change', async () => { const f = girdi.files[0]; girdi.value = ''; if (!f) return; const u = URL.createObjectURL(f);
  try { const i = new Image(); i.src = u; await i.decode(); const o = Math.min(1, 3200 / Math.max(i.naturalWidth, i.naturalHeight)), k = document.createElement('canvas'); k.width = Math.round(i.naturalWidth * o); k.height = Math.round(i.naturalHeight * o); const c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, k.width, k.height); foto = k; islem = {}; vars = null; LS(D.foto, { z: 1, x: 0, y: 0 }); ciz(); panel(); }
  catch { C.bildir('Bu fotoğraf açılamadı. Başka bir fotoğraf seç.'); } finally { URL.revokeObjectURL(u); } });
/* ---------- dokunma ---------- */
function bagla() {
  const k = $('#hkT'), P = new Map(), n = e => { const r = k.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const bul = ([x, y]) => ['baslik', 'alt', 'saha', 'hesap', 'logo'].find(i => { const p = son[i]; if (!p) return false; const a = -p.don * Math.PI / 180, dx = x - p.mrk[0], dy = y - p.mrk[1], X = p.mrk[0] + dx * Math.cos(a) - dy * Math.sin(a), Y = p.mrk[1] + dx * Math.sin(a) + dy * Math.cos(a); return X > p.sol - 26 && X < p.sol + p.W + 26 && Y > p.y - 26 && Y < p.y + p.h + 26; }) || 'foto';
  k.addEventListener('pointerdown', e => { e.preventDefault(); k.setPointerCapture(e.pointerId); P.set(e.pointerId, n(e)); if (P.size === 1) { let i = bul(n(e)); suruk = { k: i, hd: i === 'alt' && D.alt.bagli ? 'baslik' : i, n: n(e), d: kopya(D), oynadi: false }; } else if (P.size === 2 && suruk) { const [a, b] = [...P.values()]; suruk.m = Math.hypot(a[0] - b[0], a[1] - b[1]); suruk.d = kopya(D); } iste(); });
  k.addEventListener('pointermove', e => {
    if (!suruk || !P.has(e.pointerId)) return; P.set(e.pointerId, n(e)); const s = suruk, o = s.d[s.hd], h = D[s.hd];
    if (!s.oynadi) { const [x, y] = n(e); if (P.size === 1 && Math.hypot(x - s.n[0], y - s.n[1]) < 10) return; s.oynadi = true; sakla(); surgu = s.k === 'foto'; }
    if (P.size >= 2) { const [a, b] = [...P.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]) / s.m; if (s.k === 'foto') h.z = Math.max(1, Math.min(4, o.z * q)); else { const t = D[s.k]; t.b = Math.round(Math.max(24, Math.min(s.k === 'logo' ? 620 : 300, s.d[s.k].b * q))); } }
    else if (!s.m) { const [x, y] = n(e); h.x = o.x + x - s.n[0]; h.y = o.y + y - s.n[1]; kilavuz.x = false; if (s.hd !== 'foto') { if ((s.hd === 'logo' || h.hiza === 'orta') && Math.abs(h.x - 540) < 16) { h.x = 540; kilavuz.x = true; } h.x = Math.max(0, Math.min(W, h.x)); h.y = Math.max(60, Math.min(H - 40, h.y)); } }
    iste();
  });
  const bit = e => { if (!P.delete(e.pointerId) || P.size) return; const s = suruk; suruk = null; kilavuz = {}; surgu = false; if (s) { const y = { baslik: 'yazi', alt: 'yazi', saha: 'saha', hesap: 'logo', logo: 'logo', foto: foto ? 'foto' : sek }[s.k]; if (s.k === 'baslik' || s.k === 'alt') hedef = s.k; if (s.k !== 'foto' || !s.oynadi) sek = y; panel(); } ciz(); };
  k.addEventListener('pointerup', bit); k.addEventListener('pointercancel', bit);
  k.addEventListener('wheel', e => { e.preventDefault(); if (!foto) return; D.foto.z = Math.max(1, Math.min(4, D.foto.z * (e.deltaY < 0 ? 1.05 : .95))); iste(); }, { passive: false });
}
/* ---------- olaylar ---------- */
let surTut = null;
document.addEventListener('input', e => {
  const y = e.target.dataset?.hk; if (!y || !D) return; const t = e.target;
  if (surTut !== t) { sakla(); surTut = t; }
  if (y === 'saha.id') { const s = C.sahalar().find(x => x.id === t.value); D.saha.id = t.value; D.saha.m = s?.ad || ''; if (s) D.saha.ac = true; ciz(); panel(); return; }
  koy(y, t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value); surgu = t.type === 'range'; iste(); sfTaze();
});
document.addEventListener('change', e => { if (!e.target.dataset?.hk || !D) return; surTut = null; surgu = false; ciz(); if (e.target.type === 'color') panel(); else sfTaze(); });
const IS = {
  sek: v => { sek = v; panel(); const a = $('.hk-a'), y = a.getBoundingClientRect().top - ($('.hk-on').getBoundingClientRect().bottom); if (y < 0) scrollBy(0, y); },
  hedef: v => { hedef = v; panel(); }, foto: () => girdi.click(), ortala: () => { sakla(); LS(D.foto, { z: 1, x: 0, y: 0 }); ciz(); panel(); },
  kalip: v => { sakla(); D = kalipKur(v); kalip = v; ciz(); panel(); },
  metin: v => { sakla(); [D.baslik.m, D.alt.m] = METIN[+v]; ciz(); panel(); },
  deg: (v, b) => { sakla(); koy(b.dataset.y, v); ciz(); panel(); }, ters: v => { sakla(); const [a, c] = v.split('.'); if (v === 'alt.bagli' && D.alt.bagli && son.alt) { D.alt.y = son.alt.y; D.alt.dy = 0; } D[a][c] = !D[a][c]; ciz(); panel(); },
  hiza: (v, b) => { sakla(); const h = [b.dataset.y]; if (h[0] === 'baslik' && D.alt.bagli) h.push('alt'); if (h[0] === 'alt' && D.alt.bagli) h.push('baslik'); for (const k of h) { D[k].hiza = v; D[k].x = v === 'sol' ? 84 : v === 'sag' ? W - 84 : 540; } ciz(); panel(); },
  yer: (v, b) => { sakla(); let k = b.dataset.y; if (k === 'alt' && D.alt.bagli) k = 'baslik'; D[k].y = +v; D[k].dy = v === '330' ? 0 : v === '960' ? .5 : 1; ciz(); },
  lyer: v => { sakla(); [D.logo.x, D.logo.y] = v.split(',').map(Number); ciz(); panel(); },
  geri: () => { const g = gecmis.pop(); if (g) { ileri.push(JSON.stringify(D)); D = JSON.parse(g); } ciz(); panel(); tuslar(); },
  ileri: () => { const g = ileri.pop(); if (g) { gecmis.push(JSON.stringify(D)); D = JSON.parse(g); } ciz(); panel(); tuslar(); },
  sifir: v => { sakla(); for (const y of v.split(',')) koy(y, al(VAR(), y)); ciz(); panel(); },
  dkaydet: () => { const l = C.duzenler(); if (l.length >= 8) return C.bildir('En çok 8 düzen saklanır. Önce birini sil.'); const d = kopya(D); let n = l.length + 1; while (l.some(x => x.ad === 'Benim ' + n)) n++; C.duzenYaz([...l, { ad: 'Benim ' + n, d }]); kalip = 'b:' + l.length; vars = null; panel(); C.bildir('Düzen kaydedildi.'); },
  dsil: v => { const l = C.duzenler(); C.duzenYaz(l.filter((_, i) => i !== +v)); kalip = 'afis'; vars = null; panel(); C.bildir('Düzen silindi.', () => { C.duzenYaz(l); panel(); }); },
  indir: async (v, b) => {
    if (!foto) { C.bildir('Önce sahanın fotoğrafını seç.'); return girdi.click(); }
    b.disabled = true; try { await fontlar(); const k = document.createElement('canvas'); k.width = W; k.height = H; boya(k.getContext('2d'), D, false); const p = await new Promise(r => k.toBlob(r, 'image/png')); const s = C.sade(D.saha.m || '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (p && await C.indir(`hikaye-${s ? s + '-' : ''}${C.bugun()}.png`, p)) C.bildir('Hikâyen hazır.'); } finally { b.disabled = false; }
  }
};
const fontlar = () => Promise.all(Object.values(YAZI).map(y => document.fonts.load(`${y[1]} 60px ${y[2]}`, 'Şığİ').catch(() => {})));
window.HK = {
  kur: c => { C = c; }, ekran, tik: b => IS[b.dataset.a]?.(b.dataset.v, b),
  ac: async () => { bagla(); panel(); ciz(); if (!logo) { const i = new Image(); i.src = 'logo.png'; await i.decode().catch(() => {}); logo = i; } await fontlar(); ciz(); if (sek === 'duzen') kucukler(); }
};
}
