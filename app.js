/* Kiralık Kaleci Eskişehir: ekranlar ve kayıt işlemleri. Kayıtlar claude db'de, belge başına bir kayıt. */
{
const { AY, GUN, p2, iso, gun, ekle, zaman, uzun, kisa, fark, tl, esc, sade, yeniId, tel, telYaz } = K;
const $ = s => document.querySelector(s), main = $('#main'), sheet = $('#sheet'), onayD = $('#onay'), toast = $('#toast');
const S = { maclar: {}, musteriler: {}, kaleciler: {}, sahalar: {}, ayarlar: {}, etkinlikler: {} };
const KOL = Object.keys(S);
const U = { ay: iso(new Date()).slice(0, 7), sec: iso(new Date()), gor: 'ay', donem: 'ay', ara: '', fKaleci: '', fOdeme: '', cok: 200, mAra: '', mSira: 'yeni', esl: 0, kTab: 'mac' };
let db = null, hazir = false, hata = '', taslak = null;
const KAYNAK = { whatsapp: 'WhatsApp', instagram: 'Instagram', telefon: 'Telefon', google: 'Google', tavsiye: 'Tavsiye' };
const VARS = { ucret: 400, pay: 150, hedef: 0, instagram: 'https://www.instagram.com/kiralikkalecieskisehirr/', linktree: 'https://linktr.ee/kiralikkalecieskisehirr', whatsapp: '', google: '', tiktok: '', youtube: '' };
const SABLON = {
  fiyat: ['Ücret sorana', 'Merhaba, maç başı ücretimiz {ücret}. Hangi saha, hangi gün ve saat? Müsaitliği hemen kontrol edeyim.'],
  onay: ['Maç onayı', 'Merhaba, {gün} saat {saat}, {saha} maçınız için kaleciniz hazır. Ücret {ücret}. Kalecimiz: {kaleci}. Görüşmek üzere.'],
  kaleci: ['Kaleciye maç bilgisi', 'Selam {kaleci}, {gün} saat {saat}, {saha}. Müşteri: {müşteri}. Maç ücreti {ücret}. Uygunsan onayla.'],
  odeme: ['Ödeme hatırlatma', 'Selam, {gün} {saha} maçının {kalan} ödemesi bekliyor. Uygun olunca gönderir misin?'],
  alici: ['Seni alacak kişiye', 'Selam {alan}, {gün} saat {saat} {saha} maçına beni sen alıyormuşsun. Kaçta, nerede buluşalım?'],
  geri: ['Eski grubu çağır', 'Selam {müşteri}, Kiralık Kaleci\'den Emre. Maçlar devam ediyor mu? Bu hafta kaleci lazımsa gün ve saati yaz, hemen bakayım.'],
  sabit: ['Sabit gün teklifi', 'Selam {müşteri}, isterseniz gününüzü ayıralım, her hafta kaleciniz hazır olsun. Gelemeyeceğiniz haftayı bir gün önceden haber vermeniz yeterli.'],
  yorum: ['Maç sonrası', 'Maç için teşekkürler {müşteri}. Memnun kaldıysanız Instagram\'da @kiralikkalecieskisehirr hesabımıza bir yorum bırakır mısınız?']
};

/* ---------- veri ---------- */
const ayar = () => ({ ...VARS, ...(S.ayarlar.genel || {}) });
const dizi = k => Object.values(S[k]);
const ben = () => dizi('kaleciler').find(k => k.ben) || { id: 'emre', ad: 'Emre Yılmaz', ben: true };
const ad = (k, id, yok) => S[k][id]?.ad || yok;
const mAd = m => ad('musteriler', m.musteriId, 'Müşteri bilinmiyor'), sAd = m => ad('sahalar', m.sahaId, 'Saha girilmedi'), kAd = m => ad('kaleciler', m.kaleciId, 'Kaleci atanmadı');
const benim = m => m.kaleciId === ben().id;
const kalan = m => m.iptal ? 0 : Math.max(0, (m.pay || 0) - (m.alinan || 0));
const bitti = m => zaman(m).getTime() + (m.sure || 60) * 6e4 < Date.now();
const sirala = (a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat);
const maclar = () => dizi('maclar').sort(sirala);
const gecerli = () => maclar().filter(m => !m.iptal);
/* Etkinlik: maç dışı ücretli iş. Toplam kazanca girer, görev sayısına girmez. */
const etk = () => dizi('etkinlikler').sort((a, b) => b.tarih.localeCompare(a.tarih));
const eBitti = e => e.tarih <= iso(new Date());
const top = (l, f) => l.reduce((a, m) => a + (f(m) || 0), 0);
const ayAdi = a => `${AY[+a.slice(5) - 1]} ${a.slice(0, 4)}`;
const ayEkle = (a, n) => { const d = new Date(+a.slice(0, 4), +a.slice(5) - 1 + n, 1); return iso(d).slice(0, 7); };
const kare = k => k ? `<span class="kare ${k.ben ? 'ben' : ''}">${esc((p => p[1] ? p[0][0] + p[1][0] : p[0].slice(0, 2))((k.ad || '?').trim().replace(/^KK\s+/i, '').split(/\s+/)).toLocaleUpperCase('tr'))}</span>` : '<span class="kare yok">?</span>';

const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const KURULU = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const AZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kuyruk = {};
const uyu = ms => new Promise(r => setTimeout(r, ms));
async function dbYaz(kol, id, veri) {
  for (let i = 0; ; i++) {
    try { const d = db.doc(`${kol}/${id}`); return await (veri ? d.set(veri) : d.delete()); }
    catch (e) { if (i >= 5 || !['resource_exhausted', 'unavailable'].includes(e?.code)) throw e; await uyu(700 * 2 ** i + Math.random() * 400); }
  }
}
function yaz(kol, id, veri) {
  if (!db) { bildir('Kayıt yapılamadı. Uygulamayı kapatıp yeniden aç.'); return Promise.reject(new Error('db yok')); }
  const v = veri && JSON.parse(JSON.stringify({ ...veri, id }));
  if (v) S[kol][id] = v; else delete S[kol][id];
  const a = `${kol}/${id}`;
  const is = (kuyruk[a] || Promise.resolve()).catch(() => {}).then(() => dbYaz(kol, id, v));
  kuyruk[a] = is;
  is.catch(e => bildir(e?.code === 'quota_exceeded' ? 'Depolama doldu, kayıt yapılamadı.' : 'Kaydedilemedi. Bağlantını kontrol edip yeniden dene.'));
  return is;
}
/* Değişikliği yap ve geri alma seçeneği sun */
function degistir(kol, id, veri, mesaj) {
  const once = S[kol][id];
  yaz(kol, id, veri).catch(() => {}); ciz();
  bildir(mesaj, () => { yaz(kol, id, once || null).catch(() => {}); ciz(); });
}

let tz, geriAl = null;
function bildir(m, geri, tus = 'Geri al') {
  geriAl = geri || null;
  toast.innerHTML = `<svg viewBox="-9.5 -9.5 19 19" aria-hidden="true">${TOP}</svg><span>${esc(m)}</span>${geri ? `<button data-act="geri-al">${tus}</button>` : ''}`;
  try { toast.hidePopover(); } catch {}
  /* açık pencerenin üstünde ve tıklanabilir kalsın */
  (onayD.open ? onayD : sheet.open ? sheet : document.body).append(toast);
  try { toast.showPopover(); } catch {}
  clearTimeout(tz); tz = setTimeout(() => { try { toast.hidePopover(); } catch {} }, geri ? 7000 : 3800);
}
function sor(baslik, metin, tus, sil) {
  onayD.innerHTML = `<h2>${esc(baslik)}</h2><p>${esc(metin)}</p><div class="dizi"><button class="btn" value="0">Vazgeç</button><button class="btn ${sil ? 'sil' : 'ana'}" value="1">${esc(tus)}</button></div>`;
  onayD.showModal();
  return new Promise(r => { onayD.onclick = e => { const b = e.target.closest('button'); if (b) { onayD.close(); r(b.value === '1'); } }; onayD.oncancel = () => r(false); });
}
async function kopyala(m) { try { await navigator.clipboard.writeText(m); bildir('Kopyalandı.'); } catch { bildir('Kopyalanamadı. Metni basılı tutup seç.'); } }
async function indir(dosya, veri) {
  const d = await window.claude?.use?.('downloads');
  if (!d) { bildir('Bu görünümde dosya kaydedilemiyor. Uygulamayı tarayıcıda aç.'); return false; }
  try { await d.save({ filename: dosya, data: veri }); return true; }
  catch (e) { if (e?.code !== 'declined') bildir(e?.code === 'host_unavailable' ? 'Dosyayı kaydetmek için uygulamayı tarayıcıda aç.' : 'Dosya kaydedilemedi, yeniden dene.'); return false; }
}

/* ---------- mesajlar ---------- */
const doldur = (k, m = {}) => {
  const c = (S.ayarlar.sablonlar || {})[k] || SABLON[k][1], a = ayar();
  const u = m.id ? (benim(m) ? m.pay : m.ucret || a.ucret) : a.ucret;
  return c.replace(/\{ücret\}/g, tl(u)).replace(/\{kalan\}/g, tl(kalan(m))).replace(/\{gün\}/g, m.tarih ? kisa(m.tarih) : '…').replace(/\{saat\}/g, m.saat || '…').replace(/\{saha\}/g, m.sahaId ? sAd(m) : '…')
    .replace(/\{kaleci\}/g, m.kaleciId ? kAd(m) : '…').replace(/ ?\{alan\}/g, m.alici && alan_(m)?.ad ? ' ' + alan_(m).ad : '').replace(/ ?\{müşteri\}/g, m.musteriId ? ' ' + mAd(m) : '');
};
const wa = (no, metin) => `https://wa.me/${tel(no)}?text=${encodeURIComponent(metin)}`;
const yazBtn = (etiket, no, metin, sinif = '') => tel(no)
  ? `<a class="btn ${sinif}" href="${esc(wa(no, metin))}" target="_blank" rel="noopener">${etiket}</a>`
  : `<button class="btn ${sinif}" data-act="kopya" data-m="${esc(metin)}">${etiket} (kopyala)</button>`;

/* ---------- arama, WhatsApp, yanındaki kişiler ---------- */
const IC_TEL = '<svg class="ic" viewBox="0 0 24 24"><path d="M6 3h3.5l1.8 5-2.4 1.8a13 13 0 0 0 5.3 5.3L16 12.7l5 1.8V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>';
const IC_WA = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 20l1.3-4.2A8.5 8.5 0 1 1 8.5 19zM9 9.5c0 3 2.5 5.5 5.5 5.5"/></svg>';
const kisiler = id => S.musteriler[id]?.kisiler || [];
/* Maça arabayla kim alıyor: müşterinin kendisi ya da yanındaki bir kişi */
const alan_ = m => m.alici === 'musteri' ? S.musteriler[m.musteriId] : m.alici && m.alici !== 'kendim' ? kisiler(m.musteriId).find(k => k.id === m.alici) : null;
const telLink = (no, ad, dar) => `<a class="yuv" href="tel:+${esc(tel(no))}" data-act="ara" data-no="${esc(tel(no))}" aria-label="${esc(ad)}, ara">${IC_TEL}${dar ? '' : 'Ara'}</a>`;
const waLink = (no, ad, metin, dar) => `<a class="yuv wa" href="${esc(metin ? wa(no, metin) : 'https://wa.me/' + tel(no))}" target="_blank" rel="noopener" aria-label="${esc(ad)}, WhatsApp">${IC_WA}${dar ? '' : 'WhatsApp'}</a>`;
const ikili = (no, ad, dar, metin) => tel(no) ? `<span class="ikili">${telLink(no, ad, dar)}${waLink(no, ad, metin, dar)}</span>` : '';
/* Rol, ad ve yanında Ara / WhatsApp */
const ilt = (rol, k, metin, yoksa = '') => `<div class="ilt"><span><small>${rol}</small><strong>${esc(k.ad)}</strong></span>${ikili(k.tel, k.ad, false, metin) || yoksa}</div>`;
const macKisileri = m => {
  const mu = S.musteriler[m.musteriId], al = alan_(m), ka = S.kaleciler[m.kaleciId]; let h = '';
  const ne = !bitti(m) ? 'onay' : kalan(m) && benim(m) ? 'odeme' : 'yorum';
  if (mu) h += ilt(m.alici === 'musteri' ? 'Müşteri, arabayla alıyor' : 'Müşteri', mu, m.iptal ? '' : doldur(ne, m), `<button class="btn" data-act="numara" data-id="${esc(mu.id)}">Numara ekle</button>`);
  if (al && m.alici !== 'musteri') h += ilt('Arabayla alıyor', al, bitti(m) ? '' : doldur('alici', m), `<button class="btn" data-act="kisi-kart" data-id="${esc(m.musteriId)}" data-k="${esc(al.id)}">Numara ekle</button>`);
  if (ka && !ka.ben) h += ilt('Kaleci', ka, bitti(m) ? (kalan(m) ? doldur('odeme', m) : '') : doldur('kaleci', m), `<button class="btn" data-act="kart" data-kol="kaleciler" data-id="${esc(ka.id)}">Numara ekle</button>`);
  return h;
};

/* ---------- parçalar ---------- */
/* Vitrin çizimi: Odunpazarı evleri, halı saha, kale ve kurtarış yapan kaleci */
const TOP = '<circle r="8.5" fill="#fff" stroke="#1a1c14" stroke-width="1.6"/><path d="M0-3.6 3.4-1.1 2.1 2.9-2.1 2.9-3.4-1.1Z" fill="#1a1c14"/><path d="M0-3.6V-8M3.4-1.1 7.6-2.6M2.1 2.9 4.7 6.6M-2.1 2.9-4.7 6.6M-3.4-1.1-7.6-2.6" stroke="#1a1c14" stroke-width="1.5" fill="none"/>';
const FILE = '<svg class="file" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M-5 62Q200 28 405 66M-5 150Q200 128 405 154M-5 236Q200 262 405 232M62-5Q28 150 66 305M160-5Q144 150 158 305M256-5Q272 150 254 305M346-5Q378 150 342 305"/></svg>';
function durum(m) {
  if (m.iptal) return '<small>İptal</small>';
  if (!bitti(m)) return m.alinan >= m.pay && m.pay ? '<small class="ok">Ödendi</small>' : '<small>Planlı</small>';
  if (!kalan(m)) return '<small class="ok">Ödendi</small>';
  return `<small class="red">${m.alinan ? tl(kalan(m)) + ' kaldı' : 'Bekliyor'}</small>`;
}
const satir = m => `<li class="${m.iptal ? 'iptal' : ''}"><button class="sat" data-act="mac" data-id="${esc(m.id)}"><b>${esc(m.saat)}</b><span><strong>${esc(sAd(m))}</strong><small>${esc(mAd(m))}${benim(m) ? '' : `, kaleci ${esc(kAd(m))}`}</small></span><span class="para">${tl(m.pay)}${durum(m)}</span></button></li>`;
function gunlu(l) { let g = ''; return l.map(m => (m.tarih !== g ? (g = m.tarih, `<li class="gun">${kisa(g)}${g.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + g.slice(0, 4) : ''}</li>`) : '') + satir(m)).join(''); }
const kalanSure = m => { const d = zaman(m) - Date.now(); if (d < 0) return 'Maç başladı'; const s = Math.floor(d / 36e5), dk = Math.round(d % 36e5 / 6e4); const f = fark(iso(new Date()), m.tarih); return s < 1 ? `${dk} dakika sonra` : f === 0 ? `Bugün, ${s} saat ${dk} dk sonra` : f === 1 ? 'Yarın' : `${f} gün sonra`; };

const musteriOzet = () => { const o = {}; for (const m of gecerli()) if (m.musteriId) { const x = o[m.musteriId] ||= { n: 0, pay: 0, son: '', ileri: '' }; x.n++; x.pay += m.alinan || 0; if (bitti(m)) { if (m.tarih > x.son) x.son = m.tarih; } else if (!x.ileri) x.ileri = m.tarih; } return o; };
const sahaAra = s => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((s.konum || s.ad) + ' halı saha Eskişehir');

const vitrinSayi = () => { const l = gecerli().filter(bitti); return { n: l.length, s: new Set(l.map(m => m.sahaId).filter(Boolean)).size, m: new Set(l.map(m => m.musteriId).filter(Boolean)).size, ilk: l[0]?.tarih }; };

/* Bekleyen kazanç: ücreti alındı seçilmemiş oynanan ve planlı maçlar, hangi ayda olursa olsun */
const bekleyenOzet = hep => { const l = hep.filter(kalan), o = l.filter(bitti).length, p = l.length - o, e = etk().filter(kalan).length; return l.length + e ? [p && `${p} gidilecek maç`, o && `${o} ödenmeyen maç`, e && `${e} etkinlik`].filter(Boolean).join(', ') : 'Alınacak ücret yok'; };
function bekleyenAc() {
  const l = gecerli().filter(kalan), o = l.filter(bitti).reverse(), p = l.filter(m => !bitti(m)), et = etk().filter(kalan);
  const bol = (t, x) => x.length ? `<section style="margin-top:18px"><div class="satir2"><h3>${t}</h3><b>${tl(top(x, kalan))}</b></div><ul class="liste">${x.map(m => `<li class="satir2"><button class="sat" style="grid-template-columns:minmax(0,1fr) auto" data-act="mac" data-id="${esc(m.id)}"><span><strong>${esc(sAd(m))}</strong><small>${kisa(m.tarih)}, ${esc(benim(m) ? mAd(m) : kAd(m))}</small></span><span class="para">${tl(kalan(m))}</span></button><button class="btn" data-act="odendi" data-id="${esc(m.id)}">Alındı</button></li>`).join('')}</ul></section>` : '';
  ac('Bekleyen kazanç', `<p class="dev">${Math.round(top(l, kalan) + top(et, kalan)).toLocaleString('tr-TR')} <small>TL</small></p><p class="mute">Ücreti alındı olarak işaretlenmemiş bütün maç ve etkinliklerin toplamı.</p>${bol('Oynandı, ödenmedi', o)}${bol('Gidilecek maçlar', p)}${et.length ? `<section style="margin-top:18px"><h3>Etkinlikler</h3><ul class="liste">${et.map(eSatir).join('')}</ul></section>` : ''}${l.length + et.length ? '' : '<p style="margin-top:16px">Bekleyen ödeme yok.</p>'}`);
}

/* ---------- etkinlikler ---------- */
const eSatir = e => `<li><button class="sat" style="grid-template-columns:minmax(0,1fr) auto" data-act="etk" data-id="${esc(e.id)}"><span><strong>${esc(e.ad)}</strong><small>${uzun(e.tarih)}${[e.saat, e.yer, e.kisi].filter(Boolean).map(x => ', ' + esc(x)).join('')}</small></span><span class="para">${tl(e.pay)}${kalan(e) ? `<small class="red">${e.alinan ? tl(kalan(e)) + ' kaldı' : 'Bekliyor'}</small>` : '<small class="ok">Ödendi</small>'}</span></button></li>`;
const EALAN = [['ad', 'Etkinlik', 'text'], ['tarih', 'Tarih', 'date'], ['saat', 'Saat (isteğe bağlı)', 'time'], ['yer', 'Yer', 'text'], ['kisi', 'Kişi ya da kurum', 'text'], ['tel', 'Telefon', 'tel'], ['pay', 'Kazancın (TL)', 'number'], ['alinan', 'Alınan (TL)', 'number'], ['not', 'Not', 'area']];
function etkForm(id) {
  taslak = null; const x = S.etkinlikler[id] || {}, iki = (a, b) => `<div class="iki">${a}${b}</div>`, f = Object.fromEntries(EALAN.map(a => [a[0], alan(a, x[a[0]] ?? (a[0] === 'tarih' ? iso(new Date()) : ''))]));
  ac(id ? 'Etkinliği düzenle' : 'Etkinlik ekle', `${id && x.tel ? `<div class="dizi" style="margin-bottom:16px">${ikili(x.tel, x.kisi || x.ad)}</div>` : ''}<form class="form" id="etform" data-id="${esc(id || '')}" autocomplete="off"><p class="mute">Turnuva, açılış, gösteri gibi maç dışı işler. Kazancı toplama eklenir.</p>${f.ad}${iki(f.tarih, f.saat)}${f.yer}${f.kisi}${f.tel}${iki(f.pay, f.alinan)}${f.not}<p class="uyar red" id="f-hata" role="alert"></p></form>${id ? `<button class="btn ince" style="color:var(--red);margin-top:10px" data-act="etk-sil" data-id="${esc(id)}">Etkinliği sil</button>` : ''}`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="etk-kaydet">Kaydet</button>');
  if (!id) $('#k-ad').focus();
}
function etkKaydet() {
  const f = $('#etform'), id = f.dataset.id, d = Object.fromEntries(new FormData(f)), h = m => { $('#f-hata').textContent = m; };
  d.ad = d.ad.trim(); d.yer = d.yer.trim(); d.kisi = d.kisi.trim(); d.tel = tel(d.tel); d.pay = Math.max(0, +d.pay || 0); d.alinan = Math.max(0, +d.alinan || 0);
  if (!d.ad) return h('Kaydetmek için etkinliğin adını gir.'); if (!/^\d{4}-\d\d-\d\d$/.test(d.tarih)) return h('Tarih gir.'); if (!d.pay) return h('Kazancını gir.'); if (d.alinan > d.pay) return h('Alınan tutar kazançtan fazla olamaz.');
  kapat(); degistir('etkinlikler', id || yeniId('e'), { ...(S.etkinlikler[id] || { eklenme: iso(new Date()) }), ...d }, `${d.ad} kaydedildi.`);
}

/* ---------- ekranlar ---------- */
const E = {
  gorsel: () => HK.ekran(),
  bugun() {
    const b = iso(new Date()), hep = gecerli(), son = hep.filter(m => !bitti(m)), ilk = son[0], buAy = hep.filter(m => m.tarih.slice(0, 7) === b.slice(0, 7));
    const bek = hep.filter(m => bitti(m) && kalan(m)).reverse(), oz = musteriOzet();
    const hafta = son.slice(1).filter(m => fark(b, m.tarih) <= 7);
    const ara = Object.entries(oz).filter(([id, o]) => o.n >= 3 && !o.ileri && S.musteriler[id] && !S.musteriler[id].arama && fark(o.son, b) >= 14).sort((x, y) => y[1].son.localeCompare(x[1].son)).slice(0, 6);
    const c = S.ayarlar.genel?.sonYedek;
    const bos = window.KK_YEREL && !dizi('maclar').length, n = hep.filter(bitti).length, hdf = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000].find(x => x > n) || n + 500, once = [0, 10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500].filter(x => x <= n).at(-1) || 0, oran = (n - once) / (hdf - once);
    const vit = `<section class="vitrin"><picture><source media="(prefers-reduced-motion:reduce)" srcset="sahne.webp"><img class="film" src="sahne-film.webp" alt="Logolu eldivenler halı sahada gelen topu tutuyor" width="1080" height="720"></picture><p class="ad"><img src="logo.png" alt=""><span class="yz" role="img" aria-label="Kiralık Kaleci Eskişehir"><b>KİRALIK KALECİ</b><i>ESKİŞEHİR</i></span></p></section>`;
    if (bos) return vit + kurulum();
    return vit + `<section class="kart">
      ${ilk ? `<div class="bas"><b>${ilk.tarih === b ? 'Bugünkü maç' : 'Sıradaki maç'}</b><span class="rozet">${kalanSure(ilk)}</span></div><p class="saat">${esc(ilk.saat)}</p><p class="yer">${esc(sAd(ilk))}</p><p class="kim">${kisa(ilk.tarih)}. ${benim(ilk) ? 'Kalede sen varsın.' : 'Kaleci: ' + esc(kAd(ilk)) + '.'}</p>
        <div class="dizi"><button class="btn ana" data-act="mac" data-id="${esc(ilk.id)}">Maçı aç</button>${S.sahalar[ilk.sahaId] ? `<a class="btn" href="${esc(sahaAra(S.sahalar[ilk.sahaId]))}" target="_blank" rel="noopener">Yol tarifi</a>` : ''}</div><div class="iltk">${macKisileri(ilk)}</div>`
      : `<div class="bas"><b>Planlı maç yok</b></div><p class="yer">Yeni maç gelince mesajı yapıştır, gerisini uygulama doldursun.</p><div class="dizi"><button class="btn ana" data-act="mac-yeni">Maç ekle</button></div>`}
    </section>
    <div class="serit"><a href="#kazanc"><span>${AY[+b.slice(5, 7) - 1]} kazancın</span><b data-say>${tl(top(buAy, m => m.alinan) + top(etk().filter(e => e.tarih.slice(0, 7) === b.slice(0, 7)), e => e.alinan))}</b><span>${buAy.length} görev${(n => n ? `, ${n} etkinlik` : '')(etk().filter(e => e.tarih.slice(0, 7) === b.slice(0, 7)).length)}</span></a><button data-act="bekleyen"><span>Bekleyen kazanç</span><b data-say>${tl(top(hep, kalan) + top(etk(), kalan))}</b><span>${bekleyenOzet(hep)}</span></button></div>
    <nav class="hizli" aria-label="İşletme kısayolları"><a href="${esc(ayar().instagram)}" target="_blank" rel="noopener"><span><svg class="ic" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/></svg></span>Instagram</a><a href="https://wa.me/" target="_blank" rel="noopener"><span>${IC_WA}</span>WhatsApp</a><a href="#gorsel"><span><svg class="ic" viewBox="0 0 24 24"><path d="M4 17V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zl5-5 4 4 2.5-2.5L20 17M15.5 8.5h.01"/></svg></span>Hikâye hazırla</a><a href="#isletme"><span><svg class="ic" viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/></svg></span>İşletme</a></nav>
    <section class="yol"><p><span>${hdf}. göreve ${hdf - n} kaldı</span><span>${n}</span></p><div class="iz"><svg class="tp" viewBox="-9.5 -9.5 19 19" style="left:${(4 + oran * 78).toFixed(1)}%">${TOP}</svg><svg class="kale" viewBox="0 0 44 30"><path d="M3 30V3h38v27" fill="none" stroke="#fff" stroke-width="3"/><path d="M12 4v26M22 4v26M32 4v26M4 12h36M4 21h36" stroke="#fff" stroke-width=".8" opacity=".8"/></svg></div></section>
    <div class="kol2"><div>
    ${bek.length ? `<section class="sec"><header><h2>Ödeme bekleyenler</h2></header><ul class="liste">${bek.map(m => `<li class="satir2"><button class="sat" style="grid-template-columns:minmax(0,1fr) auto" data-act="mac" data-id="${esc(m.id)}"><span><strong>${esc(benim(m) ? mAd(m) : kAd(m))}</strong><small>${kisa(m.tarih)}, ${esc(sAd(m))}</small></span><span class="para red">${tl(kalan(m))}</span></button><button class="btn ana" data-act="odendi" data-id="${esc(m.id)}">Alındı</button></li>`).join('')}</ul></section>` : ''}
    <section class="sec"><header><h2>Önündeki 7 gün</h2>${son.length ? '<button class="btn ince" data-act="program">Programı kopyala</button>' : ''}</header>${hafta.length ? `<ul class="liste">${gunlu(hafta)}</ul>` : `<p class="mute">${ilk ? 'Sıradaki maçtan sonra kayıt yok.' : 'Bu hafta için kayıt yok.'}</p>`}</section>
    <section class="sec"><header><h2>Son maçlar</h2><a class="btn ince" href="#takvim" data-act="listeye">Tümü</a></header><ul class="liste">${gunlu(maclar().filter(bitti).reverse().slice(0, 5))}</ul></section>
    </div><div>
    ${ara.length ? `<section class="sec"><header><h2>Yazman iyi olur</h2></header><p class="mute kucuk">En az 3 maç yaptığın, iki haftadır çağırmayan gruplar.</p><ul class="liste">${ara.map(([id, o]) => `<li class="satir2"><button class="kisi" style="grid-template-columns:minmax(0,1fr)" data-act="musteri" data-id="${esc(id)}"><span><strong>${esc(S.musteriler[id].ad)}</strong><small>${o.n} görev, son maç ${fark(o.son, b)} gün önce</small></span></button>${ikili(S.musteriler[id].tel, S.musteriler[id].ad, true, doldur('geri', { musteriId: id })) || `<button class="btn" data-act="numara" data-id="${esc(id)}">Numara ekle</button>`}</li>`).join('')}</ul></section>` : ''}
    ${bekleyenR().length ? `<section class="sec"><p class="not"><b>${bekleyenR().length} rehber kaydı eşleşmeyi bekliyor.</b> <a href="#eslestir"><b>Eşleştir</b></a></p></section>` : ''}
    <section class="sec"><p class="not">${window.KK_YEREL && (!c || fark(c, b) >= 7) ? '<b>Yedek zamanı.</b> Kayıtların yalnızca bu cihazda duruyor. ' : ''}${c ? `Son yedek: ${fark(c, b) ? fark(c, b) + ' gün önce' : 'bugün'}.` : 'Henüz yedek almadın.'} <a href="#yedek"><b>Yedekleme</b></a></p></section>
    </div></div>`;
  },
  takvim() {
    const ust = `<div class="ust"><h1>Takvim</h1><div class="chips"><button class="chip" aria-pressed="${U.gor === 'ay'}" data-act="gor" data-v="ay">Ay</button><button class="chip" aria-pressed="${U.gor === 'liste'}" data-act="gor" data-v="liste">Tüm maçlar</button></div></div>`;
    if (U.gor === 'liste') return ust + `<div class="tek"><section class="sec" style="padding-top:4px"><div class="form" style="gap:10px"><input type="search" id="ara" class="ara" style="margin:0" placeholder="Müşteri, saha, kaleci ya da not ara" aria-label="Maç ara" value="${esc(U.ara)}"><div class="iki"><select id="fKaleci" aria-label="Kaleci"><option value="">Tüm kaleciler</option>${kalSira().map(k => `<option value="${esc(k.id)}" ${U.fKaleci === k.id ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select><select id="fOdeme" aria-label="Durum">${[['', 'Tüm durumlar'], ['bek', 'Ödeme bekliyor'], ['od', 'Ödendi'], ['pl', 'Planlı'], ['ip', 'İptal']].map(([v, t]) => `<option value="${v}" ${U.fOdeme === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div><div id="sonuc">${sonuc()}</div></section></div>`;
    const [y, a] = U.ay.split('-').map(Number), ilk = (new Date(y, a - 1, 1).getDay() + 6) % 7, gs = new Date(y, a, 0).getDate(), hep = maclar().filter(m => m.tarih.startsWith(U.ay)), b = iso(new Date());
    const say = hep.filter(m => !m.iptal);
    let h = '<span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span>' + '<i></i>'.repeat(ilk);
    for (let g = 1; g <= gs; g++) { const t = `${U.ay}-${p2(g)}`, l = say.filter(m => m.tarih === t), ev = etk().filter(e => e.tarih === t); h += `<button data-act="gun" data-v="${t}" class="${t === b ? 'bg' : ''}" aria-pressed="${t === U.sec}" aria-label="${kisa(t)}, ${l.length} görev">${g}<span class="nok">${l.slice(0, 4).map(m => `<i class="${bitti(m) && kalan(m) ? 'bek' : benim(m) ? 'ben' : ''}"></i>`).join('')}${ev.length ? '<i class="etk"></i>' : ''}</span></button>`; }
    const sec = hep.filter(m => m.tarih === U.sec), secGor = U.sec.startsWith(U.ay);
    return ust + `<div class="kol2"><div><div class="satir2" id="ayust"><h2>${ayAdi(U.ay)}</h2><div class="ayust"><button data-act="ay" data-v="-1" aria-label="Önceki ay"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-act="ay" data-v="0" style="width:auto;padding:0 8px;font-weight:700">Bugün</button><button data-act="ay" data-v="1" aria-label="Sonraki ay"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
      <div class="tak">${h}</div><p class="anah" style="padding:4px 18px"><span><i class="ben" style="border-radius:50%"></i>Sen</span><span><i style="border-radius:50%"></i>Kadro</span><span><i style="border-radius:50%;background:var(--red)"></i>Ödeme bekliyor</span>${etk().some(e => e.tarih.startsWith(U.ay)) ? '<span><i class="etk" style="border-radius:50%"></i>Etkinlik</span>' : ''}</p></div>
      <div>${secGor ? `<section class="sec"><header><h2>${kisa(U.sec)}</h2><button class="btn ince" data-act="mac-yeni" data-tarih="${U.sec}">Maç ekle</button></header>${(ev => sec.length + ev.length ? `<ul class="liste">${sec.map(satir).join('')}${ev.map(eSatir).join('')}</ul>` : '<p class="mute">Bu gün boş.</p>')(etk().filter(e => e.tarih === U.sec))}</section>` : ''}
      <section class="sec"><header><h2>Ayın özeti</h2></header><p>${say.length ? `${say.length} görev, ${tl(top(say, m => m.alinan))} alındı${top(say, kalan) ? `, ${tl(top(say, kalan))} alınacak` : ''}.` : 'Bu ayda kayıt yok.'}</p></section></div></div>`;
  },
  kazanc() {
    const hep = gecerli(), don = U.donem, sec = hep.filter(m => don === 'ay' ? m.tarih.startsWith(U.ay) : don === 'yil' ? m.tarih.startsWith(U.ay.slice(0, 4)) : true);
    const eSec = etk().filter(e => don === 'ay' ? e.tarih.startsWith(U.ay) : don === 'yil' ? e.tarih.startsWith(U.ay.slice(0, 4)) : true), eAl = top(eSec, e => e.alinan), eBek = top(eSec, kalan);
    const al = top(sec, m => m.alinan) + eAl, benL = sec.filter(benim), kad = sec.filter(m => !benim(m)), bek = top(sec.filter(bitti), kalan), pl = top(sec.filter(m => !bitti(m)), kalan), hepBek = bek + pl + eBek;
    const bAy = U.ay === iso(new Date()).slice(0, 7), on = don === 'ay' ? hep.filter(m => m.tarih.startsWith(ayEkle(U.ay, -1)) && (!bAy || +m.tarih.slice(8) <= new Date().getDate())) : [], onAl = top(on, m => m.alinan) + (don === 'ay' ? top(etk().filter(e => e.tarih.startsWith(ayEkle(U.ay, -1)) && (!bAy || +e.tarih.slice(8) <= new Date().getDate())), e => e.alinan) : 0), a = ayar();
    const yil = U.ay.slice(0, 4), aylar = AY.map((_, i) => { const k = `${yil}-${p2(i + 1)}`, l = hep.filter(m => m.tarih.startsWith(k)); return { k, i, b: top(l.filter(benim), m => m.alinan), d: top(l.filter(m => !benim(m)), m => m.alinan), e: top(etk().filter(e => e.tarih.startsWith(k)), e => e.alinan) }; });
    const mx = Math.max(1, ...aylar.map(x => x.b + x.d + x.e));
    const grup = (f, adf) => { const o = {}; for (const m of sec) { const k = m[f] || ''; const x = o[k] ||= { k, n: 0, p: 0 }; x.n++; x.p += m.alinan || 0; } return Object.values(o).sort((x, y) => y.p - x.p || y.n - x.n).map(x => ({ ...x, ad: adf(x.k) })); };
    const olcek = (l, act, n = 8) => { const m = Math.max(1, ...l.map(x => x.p)); return `<ul class="olc">${l.slice(0, n).map(x => `<li>${x.k && act ? `<button data-act="${act}" data-id="${esc(x.k)}">` : '<div class="s">'}<span><b>${esc(x.ad)}</b> <span class="mute kucuk">${x.n} görev</span></span><b>${tl(x.p)}</b><span class="cub">${x.p ? `<i style="width:${x.p / m * 100}%"></i>` : ''}</span>${x.k && act ? '</button>' : '</div>'}</li>`).join('')}</ul>`; };
    const kaleci = grup('kaleciId', k => ad('kaleciler', k, 'Kaleci atanmadı')), mus = grup('musteriId', k => ad('musteriler', k, 'Müşteri bilinmiyor')), sah = grup('sahaId', k => ad('sahalar', k, 'Saha girilmedi'));
    const kay = grup('kaynak', k => KAYNAK[k] || 'Girilmedi'), gn = [1, 2, 3, 4, 5, 6, 0].map(g => { const l = sec.filter(m => gun(m.tarih).getDay() === g); return { ad: GUN[g], n: l.length, p: top(l, m => m.alinan) }; });
    return `<div class="ust"><h1>Kazanç</h1><div class="chips">${[['ay', 'Ay'], ['yil', 'Yıl'], ['hep', 'Tümü']].map(([v, t]) => `<button class="chip" aria-pressed="${don === v}" data-act="donem" data-v="${v}">${t}</button>`).join('')}</div></div>
    <section class="saha" style="padding-block:22px">${FILE}<div class="satir2"><h1 style="max-width:none">${don === 'ay' ? ayAdi(U.ay) : don === 'yil' ? yil + ' yılı' : 'Tüm zamanlar'}</h1>${don === 'hep' ? '' : `<div class="ayust"><button data-act="ay" data-v="${don === 'yil' ? -12 : -1}" aria-label="Önceki"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-act="ay" data-v="${don === 'yil' ? 12 : 1}" aria-label="Sonraki"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`}</div>
      <p class="dev" style="margin-top:14px"><span data-say>${Math.round(al).toLocaleString('tr-TR')}</span> <small>TL</small></p><p class="kim" style="margin-top:10px">${hepBek ? `<b>${tl(hepBek)} daha bekliyor</b>, alınca ${tl(al + hepBek)} olur. ` : ''}${sec.length} görev${eSec.length ? ` ve ${eSec.length} etkinlikten` : 'den'} sana kalan.${don === 'ay' && (onAl || al) ? ` ${bAy ? 'Geçen ayın bu gününe' : ayAdi(ayEkle(U.ay, -1)).split(' ')[0] + ' ayına'} göre ${al === onAl ? 'aynı' : tl(Math.abs(al - onAl)) + (al > onAl ? ' fazla' : ' az')}.` : ''}</p></section>
    <div class="dort"><div><b>${tl(top(benL, m => m.alinan))}</b><span>kendi maçların, ${benL.length} görev</span></div><div><b>${tl(top(kad, m => m.alinan))}</b><span>kadrodan payın, ${kad.length} görev</span></div><div><b>${tl(eAl)}</b><span>etkinlik kazancı, ${eSec.length} etkinlik</span></div><div><b class="${bek ? 'red' : ''}">${tl(hepBek)}</b><span>bekleyen${bek ? `, ${tl(bek)} kadarı oynandı ama ödenmedi` : ''}</span></div></div>
    <div class="sekme" role="tablist" aria-label="Kazanç türü">${[['mac', 'Maçlar'], ['etk', 'Etkinlikler']].map(([v, t]) => `<button role="tab" aria-selected="${U.kTab === v}" data-act="ktab" data-v="${v}">${t}</button>`).join('')}</div>
    ${U.kTab === 'etk' ? (l => `<section class="sec tek"><header><h2>Tüm etkinlikler</h2><b>${tl(top(l, e => e.alinan))}</b></header><p class="mute">Maç dışı işlerden kazandıkların. Toplam kazancına dahil.</p>${l.length ? `<ul class="liste">${l.map(eSatir).join('')}</ul>` : '<p style="margin-top:14px">Henüz etkinlik yok.</p>'}<button class="btn ana" style="margin-top:16px" data-act="etk-yeni">Etkinlik ekle</button></section>`)(etk()) : `
    ${don === 'ay' ? `<section class="sec tek"><header><h2>Aylık hedef</h2><button class="btn ince" data-act="hedef">${a.hedef ? 'Değiştir' : 'Hedef koy'}</button></header>${a.hedef ? `<div class="cubuk"><i style="width:${Math.min(100, al / a.hedef * 100)}%"></i></div><p>${al >= a.hedef ? `Hedefi ${tl(al - a.hedef)} geçtin.` : `${tl(a.hedef)} hedefine ${tl(a.hedef - al)} kaldı.`}</p>` : '<p class="mute">Bir tutar belirle, ay içinde ne kadar yaklaştığını gör.</p>'}</section>` : ''}
    <section class="sec" style="max-width:1240px"><header><h2>${yil}, ay ay</h2><b>${tl(top(aylar, x => x.b + x.d + x.e))}</b></header><div class="grafik">${aylar.map(x => `<button data-act="aysec" data-v="${x.k}" aria-pressed="${don === 'ay' && x.k === U.ay}" aria-label="${ayAdi(x.k)}: ${tl(x.b + x.d + x.e)}"><span class="kol">${x.b + x.d + x.e ? `${x.e ? `<i class="etk" style="height:${x.e / mx * 100}%"></i>` : ''}${x.d ? `<i style="height:${x.d / mx * 100}%"></i>` : ''}${x.b ? `<i class="ben" style="height:${x.b / mx * 100}%"></i>` : ''}` : '<i class="bos"></i>'}</span>${AY[x.i].slice(0, 3)}</button>`).join('')}</div><p class="anah"><span><i class="ben"></i>Kendi maçların</span><span><i></i>Kadrodan payın</span>${top(aylar, x => x.e) ? '<span><i class="etk"></i>Etkinlik</span>' : ''}</p></section>
    ${sec.length ? `<div class="kol2"><section class="sec"><header><h2>Kaleciye göre</h2></header>${olcek(kaleci, 'kaleci', 20)}</section><section class="sec"><header><h2>Müşteriye göre</h2></header>${olcek(mus, 'musteri')}</section><section class="sec"><header><h2>Sahaya göre</h2></header>${olcek(sah, 'saha')}</section><section class="sec"><header><h2>Güne göre</h2></header>${olcek(gn)}</section><section class="sec"><header><h2>Nereden geldi</h2></header>${olcek(kay)}</section></div>` : '<section class="sec"><p class="mute">Bu dönemde kayıt yok.</p></section>'}`}`;
  },
  defter() {
    const n = k => dizi(k).length;
    return `<div class="ust"><h1>Defter</h1></div><ul class="kapi">
      <li><a href="#musteriler"><i><svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg></i><span><strong>Müşteriler</strong><span class="mute kucuk">Geçmiş, numara, rehberden yükleme</span></span><b>${n('musteriler')}</b></a></li>
      ${rListesi().length ? `<li><a href="#eslestir"><i><svg class="ic" viewBox="0 0 24 24"><path d="M9.5 14.5l5-5M8 11l-2.5 2.5a3.9 3.9 0 0 0 5.5 5.5L13.5 16.5M16 13l2.5-2.5a3.9 3.9 0 0 0-5.5-5.5L10.5 7.5"/></svg></i><span><strong>Rehber eşleştirme</strong><span class="mute kucuk">Numaraları müşterilere bağla</span></span><b>${bekleyenR().length}</b></a></li>` : ''}
      <li><a href="#kaleciler"><i><svg class="ic" viewBox="0 0 24 24"><path d="M7 21v-5L4.5 11a1.5 1.5 0 0 1 2.7-1.3L8 11V5a1.5 1.5 0 0 1 3 0M11 9V3.8a1.5 1.5 0 0 1 3 0V9M14 9V5.5a1.5 1.5 0 0 1 3 0V15l-1 3v3zM7 18h9"/></svg></i><span><strong>Kaleciler</strong><span class="mute kucuk">Kim kaç maça gitti, ne getirdi</span></span><b>${n('kaleciler')}</b></a></li>
      <li><a href="#sahalar"><i><svg class="ic" viewBox="0 0 24 24"><path d="M3 5h18v14H3zM12 5v14M3 9h3v6H3M21 9h-3v6h3"/><circle cx="12" cy="12" r="2.5"/></svg></i><span><strong>Sahalar</strong><span class="mute kucuk">Maç sayısı ve yol tarifi</span></span><b>${n('sahalar')}</b></a></li>
      <li><a href="#mesajlar"><i><svg class="ic" viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5"/></svg></i><span><strong>Hazır mesajlar</strong><span class="mute kucuk">Kopyala, WhatsApp ya da Instagram'da yapıştır</span></span><b>${Object.keys(SABLON).length}</b></a></li>
      <li><a href="#isletme"><i><svg class="ic" viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/></svg></i><span><strong>İşletme ve Instagram</strong><span class="mute kucuk">Bağlantılar, takipçi kaydı, varsayılan ücretler</span></span></a></li>
      <li><a href="#yedek"><i><svg class="ic" viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 16v4h16v-4"/></svg></i><span><strong>Yedekleme</strong><span class="mute kucuk">Yedek al, geri yükle, Excel'e aktar</span></span></a></li></ul>`;
  },
  musteriler() {
    return `${geri()}<div class="ust"><h1>Müşteriler</h1><div class="dizi">${rListesi().length ? '<a class="btn" href="#eslestir">Numara eşleştir</a>' : '<button class="btn" data-act="rehber">Rehberden yükle</button>'}<button class="btn ana" data-act="kart" data-kol="musteriler">Ekle</button></div></div><section class="sec tek" style="padding-top:0"><input type="search" id="mAra" class="ara" placeholder="Ad ya da numara ara" aria-label="Müşteri ara" value="${esc(U.mAra)}"><div class="chips">${[['yeni', 'Son maç'], ['cok', 'En çok'], ['para', 'Kazandıran'], ['uzak', 'Uzun süredir yok'], ['ad', 'A-Z']].map(([v, t]) => `<button class="chip" aria-pressed="${U.mSira === v}" data-act="msira" data-v="${v}">${t}</button>`).join('')}</div><div id="mSonuc">${mSonuc()}</div></section>`;
  },
  eslestir() {
    const l = bekleyenR(), at = rListesi().filter(r => r.atla), top_ = S.ayarlar.rehber?.toplam || rListesi().length, i = Math.min(U.esl, Math.max(0, l.length - 1)), r = l[i];
    const ust = `${geri()}<div class="ust"><h1>Rehber eşleştirme</h1><button class="btn" data-act="rehber">Rehber yükle</button></div>`;
    const atl = at.length ? `<section class="sec tek"><header><h2>Atladıkların</h2></header><ul class="liste">${at.map(x => `<li class="satir2" style="padding:8px 0"><span>${esc(x.ad)}<br><span class="mute kucuk">${esc(telYaz(x.tel))}</span></span><button class="btn" data-act="e-geri" data-id="${esc(x.id)}">Geri al</button></li>`).join('')}</ul></section>` : '';
    if (!r) return ust + `<section class="sec tek" style="padding-top:0"><p>${top_ ? 'Bekleyen kişi kalmadı.' : 'Rehber dosyanı yükle, kişileri burada müşterilerinle eşleştir.'}</p></section>` + atl;
    const on = oneriler(r), ta = temizAd(r.ad);
    return ust + `<div class="kol2"><div><section class="saha esl">${FILE}<div class="satir2"><p><b>${l.length} kişi kaldı</b></p><span class="ayust"><button data-act="e-git" data-v="${i - 1}" ${i ? '' : 'disabled'} aria-label="Önceki kişi"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-act="e-git" data-v="${i + 1}" ${i < l.length - 1 ? '' : 'disabled'} aria-label="Sonraki kişi"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></span></div>
      <h1 style="max-width:none;font-size:25px">${esc(r.ad)}</h1><p class="kim">${esc(telYaz(r.tel) || 'Numara yok')}</p><div class="dizi">${ikili(r.tel, r.ad, false)}</div></section>
      <section class="sec"><header><h2>Bu kim?</h2></header>
      ${on.length ? `<p class="mute kucuk" style="margin-bottom:8px">Benzeyen kayıtlar. Doğruysa dokun.</p><div class="eslb">${on.map(o => `<button data-act="e-bag" data-tip="${o.tip}" data-id="${esc(r.id)}" data-v="${esc(o.id)}"><strong>${esc(o.ad)}</strong><small>${esc(o.alt)}</small></button>`).join('')}</div>` : '<p class="mute kucuk" style="margin-bottom:8px">Benzeyen kayıt bulunamadı.</p>'}
      <div class="eslb iki2"><button data-act="e-sec" data-tip="musteri" data-id="${esc(r.id)}"><strong>${on.length ? 'Başka müşteri' : 'Kayıtlı müşteri'}</strong><small>Listeden seç</small></button><button data-act="e-yeni" data-id="${esc(r.id)}"><strong>Yeni müşteri</strong><small>${esc(ta)} olarak ekle</small></button><button data-act="e-sec" data-tip="kisi" data-id="${esc(r.id)}"><strong>Müşterinin arkadaşı</strong><small>Seni arabayla alan kişi</small></button><button data-act="e-sec" data-tip="kaleci" data-id="${esc(r.id)}"><strong>Kaleci</strong><small>Kadrondan biri</small></button></div>
      <button class="btn ince" data-act="e-atla" data-id="${esc(r.id)}">Atla, şimdilik gerek yok</button></section></div>
      <section class="sec"><header><h2>Bekleyenler</h2></header><ul class="liste">${l.map((x, j) => `<li><button class="kisi" style="grid-template-columns:1fr" data-act="e-git" data-v="${j}" ${j === i ? 'aria-current="true"' : ''}><span><strong>${esc(x.ad)}</strong><small>${esc(telYaz(x.tel))}</small></span></button></li>`).join('')}</ul></section></div>` + atl;
  },
  kaleciler() {
    const hep = gecerli();
    const li = k => { const l = hep.filter(m => m.kaleciId === k.id); return `<li class="${k.ben || !tel(k.tel) ? '' : 'satir2'}"><button class="kisi" data-act="kaleci" data-id="${esc(k.id)}">${kare(k)}<span><strong>${esc(k.ad)}</strong><small>${l.length} görev${k.pasif ? `, ${esc(k.neden || 'pasif')}` : ''}</small></span><span class="para" style="text-align:right"><b>${tl(top(l, m => m.alinan))}</b></span></button>${k.ben ? '' : ikili(k.tel, k.ad, true)}</li>`; };
    const a = kalSira();
    return `${geri()}<div class="ust"><h1>Kaleciler</h1><button class="btn ana" data-act="kart" data-kol="kaleciler">Ekle</button></div><div class="tek"><section class="sec" style="padding-top:0"><header><h2>Maça gidenler</h2></header><ul class="liste">${a.filter(k => !k.pasif).map(li).join('')}</ul></section>${a.some(k => k.pasif) ? `<section class="sec"><header><h2>Artık gitmeyenler</h2></header><p class="mute kucuk">Yeni maç eklerken çıkmazlar, eski maçları durur.</p><ul class="liste">${a.filter(k => k.pasif).map(li).join('')}</ul></section>` : ''}<section class="sec"><p class="mute kucuk">Tutarlar her kalecinin sana getirdiği paydır. Senin satırında maç ücretinin tamamı var.</p></section></div>`;
  },
  sahalar() {
    const hep = gecerli(), l = dizi('sahalar').map(s => { const m = hep.filter(x => x.sahaId === s.id); return { s, n: m.length, p: top(m, x => x.alinan) }; }).sort((a, b) => b.n - a.n || a.s.ad.localeCompare(b.s.ad, 'tr'));
    return `${geri()}<div class="ust"><h1>Sahalar</h1><button class="btn ana" data-act="kart" data-kol="sahalar">Ekle</button></div><section class="sec tek" style="padding-top:0"><ul class="liste">${l.map(({ s, n, p }) => `<li><button class="kisi" style="grid-template-columns:minmax(0,1fr) auto" data-act="saha" data-id="${esc(s.id)}"><span><strong>${esc(s.ad)}</strong><small>${n} görev</small></span><b>${tl(p)}</b></button></li>`).join('')}</ul></section>`;
  },
  mesajlar() {
    return `${geri()}<div class="ust"><h1>Hazır mesajlar</h1></div><section class="sec tek" style="padding-top:0"><p class="mute">Bir maçı ya da müşteriyi açtığında bu metinler ad, gün, saat ve ücretle dolu gelir.</p>${Object.entries(SABLON).map(([k, [t]]) => `<div class="sablon"><h3>${t}</h3><p>${esc((S.ayarlar.sablonlar || {})[k] || SABLON[k][1])}</p><div class="dizi"><button class="btn" data-act="kopya" data-m="${esc(doldur(k))}">Kopyala</button><button class="btn ince" data-act="sablon" data-id="${k}">Düzenle</button></div></div>`).join('')}</section>`;
  },
  isletme() {
    const a = ayar(), t = (S.ayarlar.takipci?.kayit || []).slice().sort((x, y) => x.tarih.localeCompare(y.tarih)), s = t.at(-1), o = t.at(-2);
    const L = [['instagram', 'Instagram hesabı'], ['linktree', 'Linktree'], ['whatsapp', 'WhatsApp'], ['google', 'Google İşletme'], ['tiktok', 'TikTok'], ['youtube', 'YouTube']].filter(([k]) => k === 'whatsapp' ? tel(a[k]) : /^https:\/\//.test(a[k]));
    return `${geri()}<div class="ust"><h1>İşletme</h1><button class="btn" data-act="ayar">Düzenle</button></div>
    <section class="saha">${FILE}<img src="logo.png" alt="Kiralık Kaleci Eskişehir logosu"><h1 class="hesap">@kiralikkalecieskisehirr</h1><p class="saat">${s ? s.sayi.toLocaleString('tr-TR') : '…'}</p><p class="kim">takipçi${s ? `, ${uzun(s.tarih)}` : ''}${s && o ? `. ${uzun(o.tarih)} kaydına göre ${s.sayi - o.sayi >= 0 ? '+' : ''}${s.sayi - o.sayi}` : ''}</p><div class="dizi"><button class="btn koyu" data-act="takipci">Takipçi sayısını gir</button></div></section>
    ${(o => `<div class="dort"><div><b data-say>${o.n}</b><span>görev</span></div><div><b data-say>${o.s}</b><span>farklı saha</span></div><div><b data-say>${o.m}</b><span>müşteri</span></div><div><b data-say>${dizi('kaleciler').filter(k => !k.pasif).length}</b><span>aktif kaleci</span></div></div><div class="dizi" style="padding:14px 14px 0"><button class="btn ana" data-act="kopya" data-m="${esc(`Kiralık Kaleci Eskişehir\n${o.n} maçta, ${o.s} farklı sahada kaledeydik.\nMaçınıza kaleci lazımsa saha, gün ve saati yazın.\n@kiralikkalecieskisehirr`)}">Tanıtım metnini kopyala</button><a class="btn" href="#gorsel">Hikâye hazırla</a></div>`)(vitrinSayi())}
    <div class="kol2"><section class="sec"><header><h2>Bağlantılar</h2></header><ul class="liste">${L.map(([k, n]) => { const u = k === 'whatsapp' ? 'https://wa.me/' + tel(a[k]) : a[k]; return `<li class="satir2" style="padding:8px 0"><a href="${esc(u)}" target="_blank" rel="noopener"><b>${n}</b><br><span class="mute kucuk" style="overflow-wrap:anywhere">${esc(k === 'whatsapp' ? telYaz(a[k]) : u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))}</span></a><button class="btn" data-act="kopya" data-m="${esc(u)}">Kopyala</button></li>`; }).join('')}
      <li style="padding:12px 0"><a href="https://www.instagram.com/accounts/insights/?timeframe=30" target="_blank" rel="noopener"><b>Instagram istatistikleri</b></a></li><li style="padding:12px 0"><a href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener"><b>Instagram mesaj kutusu</b></a></li></ul></section>
    <section class="sec"><header><h2>Varsayılanlar</h2></header><dl class="bilgi"><dt>Maç ücreti</dt><dd>${tl(a.ucret)}</dd><dt>Kadrodan payın</dt><dd>${tl(a.pay)}</dd><dt>Aylık hedef</dt><dd>${a.hedef ? tl(a.hedef) : 'Belirlenmedi'}</dd></dl>${t.length > 1 ? `<h3 class="sec2">Takipçi kaydı</h3><ul class="liste">${t.slice(-8).reverse().map(x => `<li class="satir2" style="padding:8px 0"><span>${uzun(x.tarih)}</span><b>${x.sayi}</b></li>`).join('')}</ul>` : ''}</section></div>`;
  },
  yedek() {
    const c = S.ayarlar.genel?.sonYedek, once = S.ayarlar.onceki;
    return `${geri()}<div class="ust"><h1>Yedekleme</h1></div><div class="tek"><section class="sec" style="padding-top:0"><p>${window.KK_YEREL ? 'Kayıtların yalnızca bu cihazda durur. Haftada bir yedek al. Bilgisayarda görmek için yedeği bilgisayara gönderip oradaki uygulamaya yükle.' : 'Kayıtların Claude hesabında durur, telefonda yazdığın bilgisayarda da görünür. Yedek dosyası, elinde ayrı bir kopya olması içindir.'}</p>
      <p class="mute" style="margin:8px 0 14px">${c ? 'Son yedek: ' + uzun(c) : 'Henüz yedek almadın.'} Şu an ${dizi('maclar').length} görev, ${dizi('musteriler').length} müşteri var.</p><div class="dizi"><button class="btn ana" data-act="yedek-al">Yedek al</button><button class="btn" data-act="csv-al">Excel için CSV indir</button></div></section>
      <section class="sec"><header><h2>Yedekten yükle</h2></header><p style="margin-bottom:12px">Bu uygulamanın yedeğini (.json) ya da eski uygulamanın CSV dosyasını seç. Yüklemeden önce içindekileri görürsün.</p><label class="btn dosya">Dosya seç<input type="file" id="dosya" accept=".json,.csv,application/json,text/csv,text/plain"></label></section>
      ${once ? `<section class="sec"><header><h2>Son yüklemeyi geri al</h2></header><p style="margin-bottom:12px">${uzun(once.tarih)} günü yüklemeden önceki hâl saklandı: ${once.n} görev.</p><button class="btn" data-act="onceki">Önceki hâle dön</button></section>` : ''}
      ${KURULU ? '' : `<section class="sec"><header><h2>Ana ekrana koy</h2></header><ol class="adim"><li>Bu sayfanın bağlantısını Safari'de aç.</li><li>Paylaş düğmesine bas, "Ana Ekrana Ekle"yi seç.</li></ol>${window.KK_KUR ? '<p style="margin-top:12px"><button class="btn" data-act="kur">Bilgisayara kur</button></p>' : ''}</section>`}</div>`;
  }
};
const ALT = { gorsel: 'bugun', eslestir: 'defter', musteriler: 'defter', kaleciler: 'defter', sahalar: 'defter', mesajlar: 'defter', isletme: 'defter', yedek: 'defter' };
const geri = () => '<a class="geri" href="#defter"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Defter</a>';
const kalSira = () => { const c = {}; for (const m of gecerli()) c[m.kaleciId] = (c[m.kaleciId] || 0) + 1; return dizi('kaleciler').sort((a, b) => !!b.ben - !!a.ben || (c[b.id] || 0) - (c[a.id] || 0) || a.ad.localeCompare(b.ad, 'tr')); };
const suz = () => { const q = sade(U.ara); return maclar().reverse().filter(m => (!U.fKaleci || m.kaleciId === U.fKaleci) && (!U.fOdeme || (U.fOdeme === 'ip' ? m.iptal : !m.iptal && (U.fOdeme === 'pl' ? !bitti(m) : U.fOdeme === 'bek' ? bitti(m) && kalan(m) : !kalan(m)))) && (!q || sade([mAd(m), sAd(m), kAd(m), m.not, kisa(m.tarih)].join(' ')).includes(q))); };
const sonuc = () => { const l = suz(), g = l.filter(m => !m.iptal); return `<p class="mute kucuk" style="padding-top:12px">${g.length} görev, ${tl(top(g, m => m.alinan))} alındı</p><ul class="liste" id="maclar">${gunlu(l.slice(0, U.cok)) || '<li style="padding:16px 0">Eşleşen maç yok. Aramayı kısalt ya da süzgeçleri kaldır.</li>'}</ul>${l.length > U.cok ? '<button class="btn" data-act="cok">Daha eskileri göster</button>' : ''}`; };
function mSonuc() {
  const o = musteriOzet(), q = sade(U.mAra), qt = U.mAra.replace(/\D/g, ''), b = iso(new Date());
  let l = dizi('musteriler').map(m => ({ m, ...(o[m.id] || { n: 0, pay: 0, son: '', ileri: '' }) })).filter(x => !q || sade([x.m.ad, ...(x.m.kisiler || []).map(k => k.ad)].join(' ')).includes(q) || (qt.length > 2 && (x.m.tel || '').includes(qt.replace(/^0/, ''))));
  if (U.mSira === 'uzak') l = l.filter(x => x.n >= 2 && !x.ileri && x.son && fark(x.son, b) >= 21);
  const f = { yeni: (a, c) => (c.ileri || c.son).localeCompare(a.ileri || a.son), cok: (a, c) => c.n - a.n, para: (a, c) => c.pay - a.pay, uzak: (a, c) => c.n - a.n, ad: () => 0 }[U.mSira];
  l.sort((a, c) => f(a, c) || a.m.ad.localeCompare(c.m.ad, 'tr'));
  return `<ul class="liste" id="musteriler-l" style="margin-top:8px">${l.slice(0, 400).map(x => `<li class="${tel(x.m.tel) ? 'satir2' : ''}"><button class="kisi" style="grid-template-columns:minmax(0,1fr) auto" data-act="musteri" data-id="${esc(x.m.id)}"><span><strong>${esc(x.m.ad)}</strong><small>${x.n ? `${x.n} görev, ${x.ileri ? 'sıradaki ' + kisa(x.ileri) : x.son ? (fark(x.son, b) ? `son maç ${fark(x.son, b)} gün önce` : 'son maç bugün') : ''}` : x.m.tel ? telYaz(x.m.tel) : 'Henüz maç yok'}${x.n && !x.m.tel ? ', numara yok' : ''}</small></span><b>${x.n ? tl(x.pay) : ''}</b></button>${ikili(x.m.tel, x.m.ad, true)}</li>`).join('') || '<li style="padding:16px 0">Kimse bulunamadı.</li>'}</ul>`;
}

/* İlk açılış: önce ana ekrana ekle, sonra yedeği yükle */
const PAYLAS = '<svg class="ic" viewBox="0 0 24 24" style="vertical-align:-4px"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
function kurulum() {
  if (IOS && !KURULU) return `<section class="kart"><h1>Telefonuna kur</h1><ol class="adim"><li>Safari'de Paylaş düğmesine ${PAYLAS} bas. Görmüyorsan önce alttaki <b>•••</b> düğmesine bas.</li><li><b>Ana Ekrana Ekle</b>'yi seç, sonra <b>Ekle</b>'ye bas.</li><li>Ana ekrandaki logodan aç ve yedeğini orada yükle.</li></ol><p class="not" style="margin-top:16px">Yedeğini bu sayfada değil, ana ekrandan açtığın uygulamada yükle. Safari'deki kayıtlar uygulamaya geçmez.</p></section>`;
  return `<section class="kart"><h1>Hoş geldin Emre</h1><p style="margin:10px 0 16px">Yedek dosyanı seç. Maçların, müşterilerin, eşleştirdiğin numaralar ve ayarların olduğu gibi gelir.</p><div class="dizi"><label class="btn ana dosya">Yedeğimi yükle<input type="file" id="dosya" accept=".json,.csv,application/json,text/csv,text/plain"></label><button class="btn" data-act="mac-yeni">Boş başla</button>${KURULU || !window.KK_KUR ? '' : '<button class="btn" data-act="kur">Bilgisayara kur</button>'}</div></section>`;
}

/* ---------- çizim ---------- */
const sekme = () => { const h = location.hash.slice(1); return E[h] ? h : 'bugun'; };
let sonSekme = '';
let dosyaAcik = 0;
document.addEventListener('click', e => { if (e.target.id === 'dosya') dosyaAcik = Date.now(); }, true);
document.addEventListener('cancel', e => { if (e.target.id === 'dosya') { dosyaAcik = 0; ciz(); } }, true);
function ciz() {
  const t = sekme();
  document.querySelectorAll('#nav [data-t]').forEach(a => { (ALT[t] || t) === a.dataset.t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (t === 'gorsel' && hazir && document.getElementById('hkT')) return;
  /* dosya seçici açıkken ekran yenilenirse seçim kaybolur, seçim bitene kadar bekle */
  if (dosyaAcik && t === sonSekme && Date.now() - dosyaAcik < 3e5) return; dosyaAcik = 0;
  if (!hazir) { main.innerHTML = `<p class="bekle">${esc(hata || 'Kayıtların açılıyor…')}</p>`; return; }
  const od = document.activeElement?.id, ps = document.activeElement?.selectionStart, y = scrollY;
  main.innerHTML = (hata ? `<p class="not" style="margin:12px 18px">${esc(hata)}</p>` : '') + E[t]();
  if (t === 'gorsel') HK.ac();
  if (t !== sonSekme) { scrollTo(0, 0); sonSekme = t; main.classList.add('gir'); clearTimeout(ciz.z); ciz.z = setTimeout(() => main.classList.remove('gir'), 1600); say(); }
  else { scrollTo(0, y); if (od && /^(ara|mAra)$/.test(od)) { const e = document.getElementById(od); e?.focus({ preventScroll: true }); try { e.setSelectionRange(ps, ps); } catch {} } }
}
/* Sayılar ekrana girişte bir kez sayarak gelir */
function say() {
  if (AZ) return;
  document.querySelectorAll('#main [data-say]').forEach(e => { const son = e.textContent, n = Number(son.replace(/\D/g, '')), ek = son.replace(/[\d.]/g, ''); if (!n) return; const t0 = performance.now(); (function f(t) { const o = Math.min(1, (t - t0) / 750); if (!e.isConnected) return; e.textContent = o < 1 ? Math.round(n * (1 - (1 - o) ** 3)).toLocaleString('tr-TR') + ek : son; if (o < 1) requestAnimationFrame(f); })(t0); });
}
function kutla(x, y) {
  if (AZ) return; const r = ['#ffe81a', '#d62420', '#46b553', '#1a1c14', '#fff'];
  for (let i = 0; i < 26; i++) { const e = document.createElement('i'); e.className = 'konf'; const a = Math.random() * 6.283, u = 60 + Math.random() * 130; e.style.cssText = `left:${x}px;top:${y}px;background:${r[i % 5]};--x:${Math.cos(a) * u}px;--y:${Math.sin(a) * u + 90}px;--r:${Math.random() * 720 - 360}deg`; document.body.append(e); setTimeout(() => e.remove(), 1050); }
}
let bekleyen = 0;
const cizSonra = () => { if (!bekleyen) bekleyen = requestAnimationFrame(() => { bekleyen = 0; ciz(); }); };

/* ---------- pencere ---------- */
function ac(baslik, govde, alt = '') {
  let acik = false; try { acik = toast.matches(':popover-open'); } catch {}
  if (toast.parentNode === sheet) document.body.append(toast);
  sheet.innerHTML = `<div class="sh"><h2>${esc(baslik)}</h2><button data-act="kapat" aria-label="Kapat"><svg class="ic" viewBox="0 0 24 24" style="width:26px;height:26px"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="sb">${govde}</div>${alt ? `<div class="sf">${alt}</div>` : ''}`;
  if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0;
  if (acik) { sheet.append(toast); try { toast.showPopover(); } catch {} }
}
function kapat() { if (toast.parentNode !== document.body) document.body.append(toast); taslak = null; if (sheet.open) sheet.close(); }

function macAc(id) {
  const m = S.maclar[id]; if (!m) return; taslak = null;
  const mu = S.musteriler[m.musteriId], ka = S.kaleciler[m.kaleciId], sa = S.sahalar[m.sahaId], b = benim(m);
  const s = zaman(m), e = new Date(s.getTime() + (m.sure || 60) * 6e4), f = d => iso(d).replace(/-/g, '') + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00';
  const gc = 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Europe/Istanbul&text=' + encodeURIComponent(`Maç: ${sAd(m)}`) + `&dates=${f(s)}/${f(e)}&location=${encodeURIComponent(sAd(m) + ' Eskişehir')}&details=` + encodeURIComponent(`Müşteri: ${mAd(m)}\nKaleci: ${kAd(m)}\nÜcret: ${tl(m.ucret || m.pay)}`);
  ac(`${kisa(m.tarih)}, ${m.saat}`, `<h1 style="margin-bottom:16px">${esc(sAd(m))}</h1>${m.iptal ? '<p class="not red" style="margin-bottom:16px"><b>Bu maç iptal edildi.</b> Hesaplara katılmıyor.</p>' : ''}
    <dl class="bilgi"><dt>Müşteri</dt><dd>${mu ? `<button class="btn ince" style="min-height:0;padding:0" data-act="musteri" data-id="${esc(mu.id)}">${esc(mu.ad)}</button>` : esc(mAd(m))}</dd><dt>Kaleci</dt><dd>${esc(kAd(m))}</dd>${m.alici ? `<dt>Yol</dt><dd>${m.alici === 'kendim' ? 'Kendi gidiyor' : alan_(m) ? esc(alan_(m).ad) + ' arabayla alıyor' : 'Belirtilmedi'}</dd>` : ''}
    ${m.ucret && !b ? `<dt>Maç ücreti</dt><dd>${tl(m.ucret)}</dd>` : ''}<dt>${b ? 'Ücret' : 'Senin payın'}</dt><dd>${tl(m.pay)}</dd>${m.ucret && !b ? `<dt>Kaleciye kalan</dt><dd>${tl(m.ucret - m.pay)}</dd>` : ''}
    <dt>Ödeme</dt><dd>${m.iptal ? 'Yok' : kalan(m) ? `<span class="${bitti(m) ? 'red' : ''}">${m.alinan ? `${tl(m.alinan)} alındı, ${tl(kalan(m))} kaldı` : 'Bekliyor'}</span>` : '<span class="ok">Ödendi</span>'}</dd>
    ${m.sure ? `<dt>Süre</dt><dd>${m.sure} dakika</dd>` : ''}${m.kaynak ? `<dt>Nereden geldi</dt><dd>${esc(KAYNAK[m.kaynak] || m.kaynak)}</dd>` : ''}${m.not ? `<dt>Not</dt><dd style="white-space:pre-wrap">${esc(m.not)}</dd>` : ''}</dl>
    <div class="iltk">${macKisileri(m)}</div>
    ${m.iptal ? '' : `<div class="dizi">${kalan(m) ? `<button class="btn ana" data-act="odendi" data-id="${esc(id)}">${tl(kalan(m))} alındı</button>` : ''}
    ${sa ? `<a class="btn" href="${esc(sahaAra(sa))}" target="_blank" rel="noopener">Yol tarifi</a>` : ''}
    ${!bitti(m) ? `<a class="btn" href="${esc(gc)}" target="_blank" rel="noopener">Google Takvim'e ekle</a><button class="btn" data-act="ics" data-id="${esc(id)}">Hatırlatıcı dosyası</button>` : ''}</div>`}
    <div class="dizi sec2">${m.iptal ? '' : `<button class="btn ince" data-act="mac-kopya" data-id="${esc(id)}" data-v="0">Aynı maça kaleci ekle</button><button class="btn ince" data-act="mac-kopya" data-id="${esc(id)}" data-v="7">Gelecek haftaya kopyala</button>`}<button class="btn ince" data-act="iptal" data-id="${esc(id)}">${m.iptal ? 'İptali kaldır' : 'Maçı iptal et'}</button><button class="btn ince red" data-act="mac-sil" data-id="${esc(id)}">Kaydı sil</button></div>`,
    `<button class="btn" data-act="kapat">Kapat</button><button class="btn ana" data-act="mac-duzen" data-id="${esc(id)}">Düzenle</button>`);
}

/* ---------- maç formu ---------- */
const bosTaslak = t => { const a = ayar(); return { id: '', tarih: t || iso(new Date()), saat: '', musteri: '', musteriId: '', tel: '', saha: '', sahaId: '', kaleciId: ben().id, ucret: a.ucret, pay: a.pay, odeme: 'bek', alinan: '', kaynak: 'whatsapp', sure: 60, not: '', tekrar: 0, alici: '', yad: '', ytel: '' }; };
const macTaslak = m => ({ id: m.id, tarih: m.tarih, saat: m.saat, musteri: m.musteriId ? mAd(m) : '', musteriId: m.musteriId || '', tel: '', saha: m.sahaId ? sAd(m) : '', sahaId: m.sahaId || '', kaleciId: m.kaleciId || '', ucret: benim(m) ? m.pay : (m.ucret || ''), pay: benim(m) ? ayar().pay : m.pay, odeme: !kalan(m) && m.pay ? 'od' : m.alinan ? 'kis' : 'bek', alinan: m.alinan && kalan(m) ? m.alinan : '', kaynak: m.kaynak || '', sure: m.sure || '', not: m.not || '', tekrar: 0, alici: m.alici || '', yad: '', ytel: '' });
const formD = t => t.kaleciId === ben().id;
function cakisan(t, k) {
  if (!t.tarih || !/^\d\d:\d\d$/.test(t.saat) || !k) return null; const z = zaman(t);
  return gecerli().find(m => m.id !== t.id && m.kaleciId === k && Math.abs(zaman(m) - z) < 75 * 6e4);
}
function form() {
  const t = taslak, yeni = !t.id, b = iso(new Date()), aktif = kalSira().filter(k => !k.pasif || k.id === t.kaleciId);
  const cok = {}; for (const m of gecerli()) cok[m.sahaId] = (cok[m.sahaId] || 0) + 1;
  const top6 = dizi('sahalar').sort((x, y) => (cok[y.id] || 0) - (cok[x.id] || 0)).slice(0, 5);
  const c = (g, v, e, x = '') => `<button type="button" class="chip ${x}" data-act="f" data-k="${g}" data-v="${esc(v)}" aria-pressed="${String(t[g]) === String(v)}">${e}</button>`;
  ac(yeni ? 'Maç ekle' : 'Maçı düzenle', `<form class="form" id="mform" autocomplete="off">
    ${yeni ? `<div class="alan"><label for="f-mesaj">Gelen mesajı yapıştır</label><textarea id="f-mesaj" rows="2" placeholder="Yarın akşam 9'da Baksan'da maç var, kaleci lazım">${esc(t.mesaj || '')}</textarea><p class="uyar" id="mesaj-not" role="status"></p></div>` : ''}
    <div class="alan"><label for="f-musteri">Müşteri</label><input id="f-musteri" value="${esc(t.musteri)}" placeholder="Adını yaz"><div class="oner" id="o-musteri"></div><p class="uyar mute" id="n-musteri"></p></div>
    <div class="alan" id="telalan"><label for="f-tel">Telefon</label><input id="f-tel" type="tel" inputmode="tel" value="${esc(t.tel)}" placeholder="05xx xxx xx xx"></div>
    <div class="alan"><label for="f-saha">Saha</label><div class="chips" id="c-saha">${top6.map(s => `<button type="button" class="chip" data-act="fsaha" data-id="${esc(s.id)}" aria-pressed="${t.sahaId === s.id}">${esc(s.ad)}</button>`).join('')}</div><input id="f-saha" value="${esc(t.saha)}" placeholder="Başka saha yaz"><div class="oner" id="o-saha"></div><p class="uyar mute" id="n-saha"></p></div>
    <div class="alan"><div class="iki"><div class="alan"><label for="f-tarih">Tarih</label><input id="f-tarih" type="date" value="${esc(t.tarih)}"></div><div class="alan"><label for="f-saat">Saat</label><input id="f-saat" type="time" value="${esc(t.saat)}"></div></div>
      <div class="chips" id="c-zaman">${c('tarih', b, 'Bugün')}${c('tarih', ekle(b, 1), 'Yarın')}${['20:00', '21:00', '21:30', '22:00', '23:00'].map(s => c('saat', s, s)).join('')}</div></div>
    <fieldset class="alan"><legend>Kaleci</legend><div class="chips" id="c-kaleci">${aktif.map(k => c('kaleciId', k.id, esc(k.ben ? 'Ben' : k.ad), cakisan(t, k.id) ? 'dolu' : '')).join('')}${c('kaleciId', '', 'Sonra seç')}</div><p class="uyar red" id="n-kaleci" role="status"></p></fieldset>
    <fieldset class="alan" id="alici-alan"></fieldset>
    <div class="iki" id="para"></div>
    <fieldset class="alan"><legend>Ödeme</legend><div class="chips" id="c-odeme">${c('odeme', 'bek', 'Bekliyor')}${c('odeme', 'od', 'Ödendi')}${c('odeme', 'kis', 'Bir kısmı alındı')}</div><input id="f-alinan" type="number" inputmode="numeric" min="0" placeholder="Alınan tutar (TL)" aria-label="Alınan tutar" value="${esc(t.alinan)}" ${t.odeme === 'kis' ? '' : 'hidden'}></fieldset>
    <fieldset class="alan"><legend>Nereden geldi</legend><div class="chips" id="c-kaynak">${Object.entries(KAYNAK).map(([k, v]) => c('kaynak', k, v)).join('')}</div></fieldset>
    <div class="iki"><div class="alan"><label for="f-sure">Süre (dakika)</label><input id="f-sure" type="number" inputmode="numeric" min="0" value="${esc(t.sure)}"></div>${yeni ? `<div class="alan"><label for="f-tekrar">Her hafta tekrarla</label><select id="f-tekrar">${[[0, 'Tekrarlama'], [3, '4 hafta'], [7, '8 hafta'], [11, '12 hafta']].map(([v, e]) => `<option value="${v}" ${+t.tekrar === v ? 'selected' : ''}>${e}</option>`).join('')}</select></div>` : ''}</div>
    <div class="alan"><label for="f-not">Not</label><textarea id="f-not" rows="2">${esc(t.not)}</textarea></div>
    <p class="uyar red" id="f-hata" role="alert"></p></form>`, `<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="mac-kaydet">Maçı kaydet</button>`);
  formPara(); formAlici(); formNot();
}
/* Seni maça kim götürüyor */
function formAlici() {
  const t = taslak, k = t.musteriId ? kisiler(t.musteriId) : [];
  if (!['', 'kendim', 'musteri', 'yeni'].includes(t.alici) && !k.some(x => x.id === t.alici)) t.alici = '';
  const c = (v, e) => `<button type="button" class="chip" data-act="falici" data-v="${esc(v)}" aria-pressed="${t.alici === v}">${esc(e)}</button>`;
  $('#alici-alan').innerHTML = `<legend>Arabayla kim alıyor?</legend><div class="chips">${c('kendim', formD(t) ? 'Kendim gidiyorum' : 'Kendi gidiyor')}${c('musteri', t.musteri.trim() || 'Müşteri')}${k.map(x => c(x.id, x.ad)).join('')}${c('yeni', 'Başka biri')}</div>${t.alici === 'yeni' ? `<div class="iki" style="margin-top:10px"><div class="alan"><label for="f-yad">Adı</label><input id="f-yad" value="${esc(t.yad)}"></div><div class="alan"><label for="f-ytel">Telefonu</label><input id="f-ytel" type="tel" inputmode="tel" value="${esc(t.ytel)}"></div></div><p class="kucuk mute" style="margin-top:6px">Bu müşterinin yanına kaydedilir, sonraki maçlarda listede çıkar.</p>` : ''}`;
}
function formPara() {
  const t = taslak, b = formD(t);
  $('#para').innerHTML = b ? `<div class="alan"><label for="f-ucret">Alacağın ücret (TL)</label><input id="f-ucret" type="number" inputmode="numeric" min="0" value="${esc(t.ucret)}"></div>`
    : `<div class="alan"><label for="f-ucret">Maç ücreti (TL)</label><input id="f-ucret" type="number" inputmode="numeric" min="0" value="${esc(t.ucret)}"></div><div class="alan"><label for="f-pay">Senin payın (TL)</label><input id="f-pay" type="number" inputmode="numeric" min="0" value="${esc(t.pay)}"></div><p class="kucuk mute" id="n-para" style="grid-column:1/-1"></p>`;
  paraNot();
}
const paraNot = () => { const n = $('#n-para'), t = taslak; if (n) n.textContent = +t.ucret > 0 ? `Kaleciye kalan: ${tl(t.ucret - t.pay)}` : 'Maç ücretini yazarsan kaleciye kalanı da görürsün.'; };
function formNot() {
  const t = taslak; if (!t || !$('#mform')) return;
  $('#n-musteri').textContent = t.musteri.trim() && !t.musteriId ? 'Yeni müşteri olarak kaydedilecek.' : '';
  $('#telalan').hidden = !(t.musteri.trim() && (!t.musteriId || !S.musteriler[t.musteriId]?.tel));
  $('#n-saha').textContent = t.saha.trim() && !t.sahaId ? 'Yeni saha olarak kaydedilecek.' : '';
  const x = cakisan(t, t.kaleciId); $('#n-kaleci').textContent = x ? `Bu saate yakın başka maçı var: ${x.saat} ${sAd(x)}.` : '';
  document.querySelectorAll('#mform [data-act=f]').forEach(b => { b.setAttribute('aria-pressed', String(t[b.dataset.k]) === b.dataset.v); if (b.dataset.k === 'kaleciId') b.classList.toggle('dolu', !!cakisan(t, b.dataset.v)); });
  document.querySelectorAll('#mform [data-act=fsaha]').forEach(b => b.setAttribute('aria-pressed', t.sahaId === b.dataset.id));
  $('#f-alinan').hidden = t.odeme !== 'kis';
}
function oner(kol, alanId, metin) {
  const q = sade(metin), kutu = $('#o-' + alanId); if (!kutu) return; const o = musteriOzet();
  const l = q ? dizi(kol).filter(x => sade(x.ad).includes(q)).sort((a, b) => sade(b.ad).startsWith(q) - sade(a.ad).startsWith(q) || (o[b.id]?.n || 0) - (o[a.id]?.n || 0)).slice(0, 5) : [];
  kutu.innerHTML = l.map(x => `<button type="button" data-act="sec-${alanId}" data-id="${esc(x.id)}">${esc(x.ad)}${o[x.id] ? ` <span class="mute kucuk">${o[x.id].n} görev</span>` : ''}</button>`).join('');
}
/* Müşteri seçilince son maçındaki saha, saat ve ücreti getir */
function musteriSec(id, dokunma = {}) {
  const t = taslak; t.musteriId = id; t.musteri = S.musteriler[id].ad; $('#f-musteri').value = t.musteri; $('#o-musteri').innerHTML = '';
  const s = gecerli().filter(m => m.musteriId === id).at(-1);
  if (s && !t.id) {
    if (!t.alici && s.alici) t.alici = s.alici;
    if (!dokunma.sahaId && !t.sahaId && !t.saha && s.sahaId) { t.sahaId = s.sahaId; t.saha = sAd(s); $('#f-saha').value = t.saha; }
    if (!dokunma.saat && !t.saat) { t.saat = s.saat; $('#f-saat').value = t.saat; }
    const u = gecerli().filter(m => m.musteriId === id && benim(m)).at(-1)?.pay || s.ucret;
    if (!dokunma.ucret && u) { t.ucret = u; $('#f-ucret').value = u; paraNot(); }
  }
  formAlici(); formNot();
}
function mesajUygula(metin) {
  const t = taslak; t.mesaj = metin; if (metin.trim().length < 4) { $('#mesaj-not').textContent = ''; return; }
  const r = K.mesajOku(metin, { sahalar: dizi('sahalar'), musteriler: dizi('musteriler') }), b = [];
  if (r.tarih) { t.tarih = r.tarih; $('#f-tarih').value = r.tarih; b.push(kisa(r.tarih)); }
  if (r.saat) { t.saat = r.saat; $('#f-saat').value = r.saat; b.push(r.saat); }
  if (r.sahaId) { t.sahaId = r.sahaId; t.saha = ad('sahalar', r.sahaId, ''); $('#f-saha').value = t.saha; b.push(t.saha); }
  if (r.ucret) { t.ucret = r.ucret; $('#f-ucret').value = r.ucret; paraNot(); b.push(tl(r.ucret)); }
  if (r.tel) { t.tel = telYaz(r.tel); $('#f-tel').value = t.tel; }
  if (r.kaynak) t.kaynak = r.kaynak;
  if (r.musteriId) { musteriSec(r.musteriId, r); b.push(t.musteri); } else if (r.musteriAd && !t.musteri) { t.musteri = r.musteriAd; $('#f-musteri').value = t.musteri; b.push(t.musteri); }
  $('#mesaj-not').textContent = b.length ? `Bulunan: ${b.join(', ')}. Kontrol et.` : 'Mesajda gün, saat ya da saha bulunamadı. Aşağıdan gir.';
  formNot();
}
function macKaydet() {
  const t = taslak, h = [];
  if (!/^\d{4}-\d\d-\d\d$/.test(t.tarih)) h.push('tarihi'); if (!/^\d\d:\d\d/.test(t.saat)) h.push('saati'); if (!t.saha.trim()) h.push('sahayı'); if (t.alici === 'yeni' && !t.yad.trim()) h.push('seni alacak kişinin adını'); if (['yeni', 'musteri'].includes(t.alici) && !t.musteri.trim()) h.push('müşteriyi');
  if (h.length) { $('#f-hata').textContent = `Kaydetmek için ${h.join(', ').replace(/, ([^,]*)$/, ' ve $1')} gir.`; $('#f-hata').scrollIntoView({ block: 'center' }); return; }
  const bul = (kol, a) => dizi(kol).find(x => sade(x.ad) === sade(a));
  if (!t.sahaId) { const v = bul('sahalar', t.saha); t.sahaId = v ? v.id : yeniId('s'); if (!v) yaz('sahalar', t.sahaId, { ad: t.saha.trim() }).catch(() => {}); }
  if (t.musteri.trim() && !t.musteriId) { const v = bul('musteriler', t.musteri); t.musteriId = v ? v.id : yeniId('c'); if (!v) yaz('musteriler', t.musteriId, { ad: t.musteri.trim(), tel: tel(t.tel), eklenme: iso(new Date()) }).catch(() => {}); }
  if (t.musteriId && t.tel && !S.musteriler[t.musteriId]?.tel) yaz('musteriler', t.musteriId, { ...S.musteriler[t.musteriId], tel: tel(t.tel) }).catch(() => {});
  if (t.alici === 'yeni') { const k = { id: yeniId('k'), ad: t.yad.trim(), tel: tel(t.ytel) }; yaz('musteriler', t.musteriId, { ...S.musteriler[t.musteriId], kisiler: [...kisiler(t.musteriId), k] }).catch(() => {}); t.alici = k.id; }
  const b = formD(t), pay = +(b ? t.ucret : t.pay) || 0, eski = S.maclar[t.id];
  const m = { ...(eski || { eklenme: iso(new Date()) }), tarih: t.tarih, saat: t.saat.slice(0, 5), musteriId: t.musteri.trim() ? t.musteriId : '', sahaId: t.sahaId, kaleciId: t.kaleciId, ucret: b ? pay : (+t.ucret || null), pay, alinan: t.odeme === 'od' ? pay : t.odeme === 'kis' ? Math.min(pay, +t.alinan || 0) : 0, sure: +t.sure || null, kaynak: t.kaynak, not: t.not.trim(), alici: t.alici };
  const ids = []; const n = t.id ? 0 : +t.tekrar || 0, seri = n ? yeniId('h') : null;
  for (let i = 0; i <= n; i++) { const id = t.id || yeniId('m'); ids.push(id); yaz('maclar', id, { ...m, tarih: ekle(m.tarih, i * 7), ...(i ? { alinan: 0 } : {}), ...(seri ? { seri } : {}) }).catch(() => {}); }
  U.sec = m.tarih; U.ay = m.tarih.slice(0, 7); kapat(); ciz();
  bildir(n ? `${n + 1} hafta için maç kaydedildi.` : 'Maç kaydedildi.', () => { ids.forEach(id => yaz('maclar', id, eski || null).catch(() => {})); ciz(); });
}

/* ---------- müşteri / kaleci / saha ---------- */
function kisiAc(kol, id) {
  const x = S[kol][id]; if (!x) return; taslak = null;
  const f = { musteriler: 'musteriId', kaleciler: 'kaleciId', sahalar: 'sahaId' }[kol], l = maclar().filter(m => m[f] === id), g = l.filter(m => !m.iptal), al = top(g, m => m.alinan), bek = top(g.filter(bitti), kalan), son = g.filter(bitti).at(-1);
  const bil = [['Görev', g.length], [kol === 'kaleciler' && !x.ben ? 'Sana getirdiği' : 'Kazandırdığı', tl(al)]];
  if (g.length) bil.push(['Görev başına', tl(al / Math.max(1, g.filter(bitti).length))]);
  if (bek) bil.push(['Bekleyen', `<span class="red">${tl(bek)}</span>`]);
  if (son) bil.push(['Son maç', kisa(son.tarih)]);
  if (kol === 'kaleciler') { const u = g.filter(m => m.ucret && !x.ben); if (u.length) bil.push(['Kendi kazandığı', `${tl(top(u, m => m.ucret - m.pay))} <span class="mute kucuk">(ücreti yazılı ${u.length} görev)</span>`]); if (x.pasif) bil.push(['Durum', esc(x.neden || 'Pasif')]); }
  if (x.instagram) bil.push(['Instagram', `<a href="https://www.instagram.com/${encodeURIComponent(x.instagram)}/" target="_blank" rel="noopener">@${esc(x.instagram)}</a>`]);
  if (kol === 'musteriler' && g.length) { const c = {}, d = {}; g.forEach(m => { c[m.sahaId] = (c[m.sahaId] || 0) + 1; const k = GUN[gun(m.tarih).getDay()]; d[k] = (d[k] || 0) + 1; }); const e = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]; if (g.length > 1) bil.push(['En çok', `${esc(ad('sahalar', e(c)[0], ''))}, ${e(d)[0]}`]); }
  if (x.konum) bil.push(['Adres', esc(x.konum)]);
  if (x.not) bil.push(['Not', esc(x.not)]);
  const m0 = { musteriId: id }, du = kol === 'musteriler' ? `<button class="btn ana" data-act="mac-musteri" data-id="${esc(id)}">Maç ekle</button>${yazBtn('Maça çağır', x.tel, doldur('geri', m0))}${yazBtn('Sabit gün öner', x.tel, doldur('sabit', m0))}`
    : kol === 'sahalar' ? `<a class="btn ana" href="${esc(sahaAra(x))}" target="_blank" rel="noopener">Yol tarifi</a>` : x.ben ? '' : `<button class="btn" data-act="pasif" data-id="${esc(id)}">${x.pasif ? 'Yeniden maça gidiyor' : 'Artık maça gitmiyor'}</button>`;
  const no = kol === 'sahalar' || x.ben ? '' : `<div class="iltk">${ilt('Telefon', { ad: tel(x.tel) ? telYaz(x.tel) : 'Numara yok', tel: x.tel }, '', `<button class="btn" data-act="numara" data-kol="${kol}" data-id="${esc(id)}">Numara ekle</button>`)}</div>`;
  const yan = kol !== 'musteriler' ? '' : `<div class="satir2 sec2"><h2>Yanındaki kişiler</h2><button class="btn ince" data-act="kisi-kart" data-id="${esc(id)}">Kişi ekle</button></div>${kisiler(id).length ? `<div class="iltk">${kisiler(id).map(k => `<div class="ilt"><button class="adb" data-act="kisi-kart" data-id="${esc(id)}" data-k="${esc(k.id)}"><small>${esc(k.not || 'Arabayla alan')}</small><strong>${esc(k.ad)}</strong></button>${ikili(k.tel, k.ad, false) || '<span class="mute kucuk">Numara yok</span>'}</div>`).join('')}</div>` : '<p class="mute kucuk">Seni arabayla alan ya da maçı ayarlayan arkadaşını buraya ekle.</p>'}`;
  ac(x.ad, `<dl class="bilgi">${bil.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${no}<div class="dizi">${du}</div>${yan}${l.length ? `<h2 class="sec2">Maçları</h2><ul class="liste">${gunlu(l.slice().reverse())}</ul>` : ''}
    <div class="dizi sec2">${kol !== 'kaleciler' && dizi(kol).length > 1 ? `<button class="btn ince" data-act="birlestir" data-kol="${kol}" data-id="${esc(id)}">Başka kayıtla birleştir</button>` : ''}${x.ben ? '' : `<button class="btn ince red" data-act="kart-sil" data-kol="${kol}" data-id="${esc(id)}">Sil</button>`}</div>`,
    `<button class="btn" data-act="kapat">Kapat</button><button class="btn ana" data-act="kart" data-kol="${kol}" data-id="${esc(id)}">Düzenle</button>`);
}
const ALAN = {
  musteriler: ['Müşteri', [['ad', 'Ad', 'text'], ['tel', 'Telefon', 'tel'], ['instagram', 'Instagram kullanıcı adı', 'text'], ['not', 'Not', 'area']]],
  kaleciler: ['Kaleci', [['ad', 'Ad', 'text'], ['tel', 'Telefon', 'tel'], ['pay', 'Maç başına senin payın (TL)', 'number'], ['not', 'Not', 'area']]],
  sahalar: ['Saha', [['ad', 'Ad', 'text'], ['konum', 'Adres ya da haritadaki adı', 'text'], ['not', 'Not', 'area']]]
};
const alan = ([k, e, tip], d) => `<div class="alan"><label for="k-${k}">${e}</label>${tip === 'area' ? `<textarea id="k-${k}" name="${k}" rows="2">${esc(d ?? '')}</textarea>` : `<input id="k-${k}" name="${k}" type="${tip}" ${tip === 'number' ? 'inputmode="numeric" min="0"' : ''} ${k === 'instagram' ? 'autocapitalize="none"' : ''} value="${esc(tip === 'tel' ? telYaz(d) : d ?? '')}">`}</div>`;
function kart(kol, id) { taslak = null; const x = S[kol][id] || {}, [n, f] = ALAN[kol]; ac(id ? `${n} bilgilerini düzenle` : `${n} ekle`, `<form class="form" id="kform" data-kol="${kol}" data-id="${esc(id || '')}" autocomplete="off">${f.filter(a => !(x.ben && a[0] === 'pay')).map(a => alan(a, x[a[0]] ?? (a[0] === 'pay' ? ayar().pay : ''))).join('')}<p class="uyar red" id="f-hata" role="alert"></p></form>`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="kart-kaydet">Kaydet</button>'); if (!id) $('#k-ad').focus(); }
function kartKaydet() {
  const f = $('#kform'), { kol, id } = f.dataset, d = Object.fromEntries(new FormData(f)), x = S[kol][id];
  d.ad = d.ad.trim(); if (!d.ad) { $('#f-hata').textContent = 'Kaydetmek için ad gir.'; return; }
  const e = dizi(kol).find(y => y.id !== id && sade(y.ad) === sade(d.ad)); if (e) { $('#f-hata').textContent = `"${e.ad}" zaten kayıtlı.`; return; }
  if ('tel' in d) d.tel = tel(d.tel); if ('pay' in d) d.pay = +d.pay || 0;
  if (d.instagram) d.instagram = d.instagram.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[@/?].*$|^@/g, '') || d.instagram.replace(/^@/, '');
  const y = id || yeniId(kol[0] + 'x'); kapat(); degistir(kol, y, { ...(x || { eklenme: iso(new Date()) }), ...d }, `${d.ad} kaydedildi.`);
}
function birlestir(kol, id) {
  const x = S[kol][id]; ac(`${x.ad} kaydını birleştir`, `<p style="margin-bottom:12px">Hangi kayıt kalsın? ${esc(x.ad)} kaydının maçları seçtiğin kayda geçer, ${esc(x.ad)} silinir.</p><ul class="liste">${dizi(kol).filter(y => y.id !== id).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map(y => `<li><button class="kisi" style="grid-template-columns:1fr" data-act="birles" data-kol="${kol}" data-id="${esc(id)}" data-v="${esc(y.id)}"><strong>${esc(y.ad)}</strong></button></li>`).join('')}</ul>`);
}
function birles(kol, a, b) {
  const f = kol === 'sahalar' ? 'sahaId' : 'musteriId', x = S[kol][a], y = S[kol][b], l = dizi('maclar').filter(m => m[f] === a);
  l.forEach(m => yaz('maclar', m.id, { ...m, [f]: b }).catch(() => {})); yaz(kol, b, { ...x, ...Object.fromEntries(Object.entries(y).filter(([, v]) => v)), ...(kol === 'musteriler' ? { kisiler: [...(y.kisiler || []), ...(x.kisiler || []), ...(x.tel && y.tel && tel(x.tel) !== tel(y.tel) ? [{ id: yeniId('k'), ad: x.ad, tel: x.tel }] : [])] } : {}) }).catch(() => {}); yaz(kol, a, null).catch(() => {});
  kapat(); ciz(); bildir(`${x.ad}, ${y.ad} ile birleştirildi.`, () => { yaz(kol, a, x).catch(() => {}); yaz(kol, b, y).catch(() => {}); l.forEach(m => yaz('maclar', m.id, m).catch(() => {})); ciz(); });
}

/* ---------- rehber ve eşleştirme ---------- */
/* Yüklenen kişiler ayarlar/rehber içinde bekler, eşleşince listeden çıkar */
const rListesi = () => S.ayarlar.rehber?.liste || [];
const bekleyenR = () => rListesi().filter(r => !r.atla);
const bilinenTel = () => new Set([...dizi('musteriler').flatMap(m => [m.tel, ...(m.kisiler || []).map(k => k.tel)]), ...dizi('kaleciler').map(k => k.tel)].map(tel).filter(Boolean));
const AYK = AY.map(sade), GNK = GUN.map(sade);
const DOLGU = new Set(['kk', 'hali', 'saha', 'halisaha', 'yeni', 'musteri', 'no', 'kaleci', 'indirimli', 'tayfa', 'arkadasi', 'arkadas', ...AYK, ...GNK]);
/* "KK Ahmet 5 Mart Saha 19.30-20.30" -> "Ahmet" */
function temizAd(ham) {
  const yer = new Set(dizi('sahalar').flatMap(s => sade(s.ad).split(' ')).concat(['bento', 'cavusoglu', 'sporland', 'ekol', 'elite']));
  const k = ham.replace(/\([^)]*\)/g, ' ').split(/\s+/).filter(w => { const s = sade(w); return s && !/\d/.test(s) && !DOLGU.has(s) && !yer.has(s); });
  return k.join(' ') || ham.replace(/^KK\s+/i, '').trim();
}
const yakin = (a, b) => { if (a === b) return true; if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false; if (a.slice(0, -1) === b.slice(0, -1) && 'dt'.includes(a.at(-1)) && 'dt'.includes(b.at(-1))) return true; return false; };
/* Ada, sahaya ve kayıttaki tarihe bakarak benzeyenleri sıralar. Karar kullanıcıda. */
function oneriler(r) {
  const s = sade(r.ad), kel = s.split(' '), ad1 = sade(temizAd(r.ad)).split(' ').filter(w => w !== 'abi'), hep = gecerli(), out = [], arkadas = /arkadas/.test(s);
  const tr = s.match(new RegExp(`(\\d{1,2}) (${AYK.join('|')})`)), gn = tr && `-${p2(AYK.indexOf(tr[2]) + 1)}-${p2(tr[1])}`;
  for (const m of dizi('musteriler')) {
    const mk = sade(m.ad).split(' ').filter(w => !['abi', 'yeni', 'musteri', 'hoca'].includes(w)), l = hep.filter(x => x.musteriId === m.id); let p = 0;
    if (mk[0] && ad1[0] && yakin(ad1[0], mk[0])) p += 4; else if (mk[0]?.length > 3 && kel.includes(mk[0])) p += 2;
    p += mk.slice(1).filter(w => kel.includes(w)).length;
    if (gn && l.some(x => x.tarih.endsWith(gn))) p += p ? 3 : 1.5;
    if (p && l.some(x => sade(sAd(x)).split(' ').some(w => w.length > 3 && !DOLGU.has(w) && kel.includes(w)))) p += 1;
    if (p < 2) continue;
    const son = l.at(-1), alt = [l.length ? `${l.length} görev, son ${kisa(son.tarih)}, ${sAd(son)}` : 'Henüz maç yok'];
    if (arkadas || (m.tel && tel(m.tel) !== r.tel)) out.push({ tip: 'kisi', id: m.id, ad: `${m.ad} kaydının arkadaşı`, alt: m.tel && !arkadas ? 'Bu müşterinin numarası zaten var' : alt[0], p: arkadas ? p + 1 : p - 1 });
    if (!m.tel) out.push({ tip: 'musteri', id: m.id, ad: m.ad, alt: 'Müşteri, ' + alt[0], p });
  }
  for (const k of dizi('kaleciler')) if (!k.ben && !k.tel) { const kk = sade(k.ad).split(' '); if (kk.every(w => kel.includes(w))) out.push({ tip: 'kaleci', id: k.id, ad: k.ad, alt: 'Kaleci', p: /kaleci/.test(s) ? 9 : 3.5 }); }
  return out.sort((a, b) => b.p - a.p).slice(0, 4);
}
const rYaz = f => { const o = S.ayarlar.rehber || {}; return yaz('ayarlar', 'rehber', { ...o, liste: f(o.liste || []) }).catch(() => {}); };
/* Birden çok belgeyi değiştir, tek düğmeyle geri al */
function eslYaz(isler, mesaj) {
  const once = isler.map(([k, i]) => [k, i, S[k][i] || null]), r0 = S.ayarlar.rehber;
  isler.forEach(([k, i, v]) => yaz(k, i, v).catch(() => {})); return () => { ciz(); bildir(mesaj, () => { once.forEach(([k, i, v]) => yaz(k, i, v).catch(() => {})); yaz('ayarlar', 'rehber', r0).catch(() => {}); ciz(); }); };
}
function bagla(tip, rid, hedef, ek = {}) {
  const r = rListesi().find(x => x.id === rid); if (!r) return; let is, m;
  if (tip === 'musteri') { const x = S.musteriler[hedef]; is = [['musteriler', hedef, x.tel && tel(x.tel) !== r.tel ? { ...x, kisiler: [...(x.kisiler || []), { id: yeniId('k'), ad: temizAd(r.ad), tel: r.tel, not: 'İkinci numara' }] } : { ...x, tel: r.tel }]]; m = x.tel ? `${x.ad} kaydına ikinci numara eklendi.` : `${x.ad} numarası kaydedildi.`; }
  if (tip === 'kaleci') { is = [['kaleciler', hedef, { ...S.kaleciler[hedef], tel: r.tel }]]; m = `${S.kaleciler[hedef].ad} numarası kaydedildi.`; }
  if (tip === 'kisi') { const x = S.musteriler[hedef], k = { id: yeniId('k'), ad: ek.ad || temizAd(r.ad), tel: r.tel, not: ek.not || 'Arabayla alan' }; is = [['musteriler', hedef, { ...x, kisiler: [...(x.kisiler || []), k] }]]; m = `${k.ad}, ${x.ad} yanına eklendi.`; }
  if (tip === 'yeni') { const id = yeniId('c'); is = [['musteriler', id, { ad: ek.ad, tel: r.tel, not: ek.not || '', eklenme: iso(new Date()) }]]; m = `${ek.ad} müşterilere eklendi.`; }
  const son = eslYaz(is, m); rYaz(l => l.filter(x => x.id !== rid)); if (sheet.open) kapat(); son(); if (sekme() === 'eslestir') scrollTo(0, 0);
}
/* Aranabilir seçim penceresi */
let secim = null;
function secAc(baslik, aciklama, kayitlar, sec) {
  taslak = null; secim = { k: kayitlar, sec };
  ac(baslik, `${aciklama ? `<p style="margin-bottom:12px">${aciklama}</p>` : ''}<input type="search" id="s-ara" class="ara" placeholder="Ara" aria-label="Ara"><ul class="liste" id="s-liste">${secListe()}</ul>`);
}
const secListe = () => { const q = sade($('#s-ara')?.value || ''); return secim.k.map((x, i) => [x, i]).filter(([x]) => !q || sade(x.ad + ' ' + (x.alt || '')).includes(q)).map(([x, i]) => `<li><button class="kisi" style="grid-template-columns:1fr" data-act="s-sec" data-v="${i}"><span><strong>${esc(x.ad)}</strong><small>${esc(x.alt || '')}</small></span></button></li>`).join('') || '<li style="padding:16px 0">Eşleşen kayıt yok.</li>'; };
const mSecenek = () => { const o = musteriOzet(); return dizi('musteriler').map(m => ({ id: m.id, ad: m.ad, n: o[m.id]?.n || 0, alt: `${o[m.id] ? `${o[m.id].n} görev, son ${kisa(o[m.id].son || o[m.id].ileri)}` : 'Henüz maç yok'}${m.tel ? ', numarası var' : ''}` })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')); };
function kisiForm(r, mid) {
  taslak = null; ac(`${S.musteriler[mid].ad} yanına ekle`, `<form class="form" id="eform" data-tip="kisi" data-id="${esc(r.id)}" data-v="${esc(mid)}" autocomplete="off"><p class="mute">Rehberde: ${esc(r.ad)}, ${esc(telYaz(r.tel))}</p>${alan(['ad', 'Adı', 'text'], temizAd(r.ad))}${alan(['not', 'Ne yapıyor', 'text'], 'Arabayla alan')}<p class="uyar red" id="f-hata" role="alert"></p></form>`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="e-kaydet">Ekle</button>');
}
function kisiKart(mid, kid) {
  taslak = null; const k = kisiler(mid).find(x => x.id === kid) || {};
  ac(kid ? 'Kişiyi düzenle' : `${S.musteriler[mid].ad} yanına kişi ekle`, `<form class="form" id="pform" data-id="${esc(mid)}" data-k="${esc(kid || '')}" autocomplete="off">${!kid && bekleyenR().length ? `<button type="button" class="btn" data-act="p-rehber" data-id="${esc(mid)}">Rehberden seç</button>` : ''}${alan(['ad', 'Adı', 'text'], k.ad)}${alan(['tel', 'Telefon', 'tel'], k.tel)}${alan(['not', 'Ne yapıyor', 'text'], k.not ?? 'Arabayla alan')}<p class="uyar red" id="f-hata" role="alert"></p>${kid ? `<button type="button" class="btn ince red" style="justify-self:start" data-act="p-sil" data-id="${esc(mid)}" data-k="${esc(kid)}">Kişiyi sil</button>` : ''}</form>`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="p-kaydet">Kaydet</button>');
}
function rehberAc() {
  taslak = null;
  ac('Rehber yükle', `<p><b>iPhone'dan dosyayla</b></p><ol class="adim"><li>Kişiler uygulamasında sol üstten "Listeler"e gir.</li><li>Listeye basılı tut, "Dışa Aktar"ı seç, Dosyalar'a kaydet.</li><li>Aşağıdan o dosyayı seç.</li></ol><p style="margin:14px 0"><label class="btn ana dosya">Rehber dosyası seç<input type="file" id="vcf" accept=".vcf,.csv,.txt,text/vcard,text/x-vcard,text/csv,text/plain"></label></p><p class="mute kucuk">Kişiler önce eşleştirme listesine gelir. Kimin müşteri, kimin arkadaş olduğuna sen karar verirsin.</p>
    <div class="alan sec2"><label for="r-metin">Ya da ad ve numaraları yapıştır</label><textarea id="r-metin" rows="4" placeholder="Ahmet 0532 000 00 00&#10;Mehmet Abi 0533 000 00 00"></textarea></div><p style="margin-top:12px"><button class="btn" data-act="r-oku">Listeyi oku</button></p><p class="uyar red" id="f-hata" role="alert"></p>`);
}
let rehber = [];
function rehberSec(l) {
  if (!l.length) { $('#f-hata').textContent = 'Dosyada kişi bulunamadı. .vcf dosyasını seçtiğinden emin ol.'; return; }
  const b = bilinenTel(), v = new Set(rListesi().map(r => r.tel));
  rehber = l.filter(r => r.tel).map(r => ({ ...r, var: b.has(r.tel) ? 'zaten kayıtlı' : v.has(r.tel) ? 'zaten listede' : '', sec: l.length <= 300 && !b.has(r.tel) && !v.has(r.tel) }));
  rehber.sort((a, c) => !!a.var - !!c.var || a.ad.localeCompare(c.ad, 'tr'));
  ac(`${l.length} kişi bulundu`, `<p style="margin-bottom:10px">Eşleştirme listesine gelecek kişileri işaretle.</p><input type="search" id="r-ara" class="ara" placeholder="Kişi ara" aria-label="Kişi ara"><div class="dizi"><button class="btn ince" data-act="r-hep" data-v="1">Görünenleri işaretle</button><button class="btn ince" data-act="r-hep" data-v="">İşaretleri kaldır</button></div><ul class="liste" id="r-liste"></ul>`, `<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="r-ekle" id="r-ekle"></button>`);
  rListe();
}
const rGor = () => { const q = sade($('#r-ara')?.value || ''); return rehber.map((r, i) => [r, i]).filter(([r]) => !q || sade(r.ad).includes(q) || r.tel.includes(q)); };
function rListe() {
  const g = rGor();
  $('#r-liste').innerHTML = (g.slice(0, 300).map(([r, i]) => `<li><label class="kisi" style="grid-template-columns:24px minmax(0,1fr)"><input type="checkbox" data-r="${i}" ${r.sec ? 'checked' : ''} ${r.var ? 'disabled' : ''}><span><strong>${esc(r.ad)}</strong><small>${esc(telYaz(r.tel))}${r.var ? ', ' + r.var : ''}</small></span></label></li>`).join('') || '<li style="padding:16px 0">Kimse bulunamadı.</li>') + (g.length > 300 ? '<li class="mute" style="padding:12px 0">İlk 300 kişi görünüyor. Aradığın yoksa adını yaz.</li>' : '');
  rSay();
}
const rSay = () => { const n = rehber.filter(r => r.sec).length, b = $('#r-ekle'); b.textContent = n ? `${n} kişiyi listeye ekle` : 'Kişi seç'; b.disabled = !n; };
function rEkle() {
  const l = rehber.filter(r => r.sec).map(r => ({ id: yeniId('r'), ad: r.ad, tel: r.tel }));
  if (rListesi().length + l.length > 1500) { bildir('Listede en çok 1500 kişi durabilir. Aramayla daha az kişi seç.'); return; }
  U.esl = 0; rYaz(x => [...x, ...l]); kapat(); if (sekme() === 'eslestir') ciz(); else location.hash = 'eslestir'; bildir(`${l.length} kişi eşleştirmeye hazır.`);
}

/* ---------- yedek ---------- */
/* Çok sayıda kaydı sırayla yazar, ilerlemeyi gösterir */
async function toplu(isler, baslik) {
  if (!isler.length) { kapat(); ciz(); return true; }
  ac(baslik, `<p id="tp">0 / ${isler.length}</p><div class="cubuk"><i id="tc" style="width:0"></i></div><p class="mute">Bitene kadar uygulamayı kapatma.</p>`);
  let i = 0, n = 0, bozuk = null; toplu.acik = true;
  const kos = async () => { while (i < isler.length && !bozuk) { const [k, id, v] = isler[i++]; try { await yaz(k, id, v); } catch (e) { bozuk = e; } n++; const p = $('#tp'); if (p) { p.textContent = `${n} / ${isler.length}`; $('#tc').style.width = n / isler.length * 100 + '%'; } } };
  await Promise.all([kos(), kos(), kos()]); toplu.acik = false; kapat(); ciz();
  if (bozuk) { bildir(`İşlem yarıda kaldı: ${n - 1} / ${isler.length} kayıt yazıldı. Yeniden dene.`); return false; } return true;
}
const paket = () => ({ uygulama: 'kiralik-kaleci', surum: 1, tarih: new Date().toISOString(), maclar: dizi('maclar'), musteriler: dizi('musteriler'), kaleciler: dizi('kaleciler'), sahalar: dizi('sahalar'), etkinlikler: dizi('etkinlikler'), ayarlar: ['genel', 'sablonlar', 'takipci', 'rehber', 'hikaye'].filter(k => S.ayarlar[k]).map(k => ({ ...S.ayarlar[k], id: k })) });
async function yedekAl() { if (await indir(`kiralik-kaleci-yedek-${iso(new Date())}.json`, JSON.stringify(paket(), null, 1))) { yaz('ayarlar', 'genel', { ...(S.ayarlar.genel || {}), sonYedek: iso(new Date()) }).catch(() => {}); ciz(); bildir('Yedek hazırlandı.'); } }
const csvMetin = () => K.csvYaz([K.SUTUN, ...maclar().map(m => [uzun(m.tarih), m.saat, m.sahaId ? sAd(m) : '', m.musteriId ? mAd(m) : 'Bilinmiyor', telYaz(S.musteriler[m.musteriId]?.tel), '', m.kaleciId ? kAd(m) : '', m.sure || '', m.pay || 0, m.alinan || 0, kalan(m), m.iptal ? 'İptal' : kalan(m) ? (m.alinan ? 'Kısmi' : 'Bekliyor') : 'Ödendi', m.not || '', m.eklenme ? uzun(m.eklenme) : '', m.ucret || '', m.kaynak || '', m.iptal ? 'Evet' : ''])]);
let gelen = null;
const temiz = (l, ks) => (Array.isArray(l) ? l : []).filter(x => x && typeof x === 'object' && /^[\w.~:@+-]{1,100}$/.test(x.id || '') && ks(x));
/* Ek kayıt dosyası: yalnızca yeni kayıt ekler, var olanı hiç değiştirmez. Kişi ve sahaları önce kimlikle, bulamazsa adla eşleştirir. */
function ekOku(d, a, eOk) {
  const y = { tip: 'ek', maclar: [], musteriler: [], kaleciler: [], sahalar: [], ayarlar: [], etkinlikler: [], atla: 0 }, yol = { musteriler: {}, sahalar: {}, kaleciler: {} };
  for (const k in yol) for (const x of [...temiz(d.mevcut?.[k], a), ...temiz(d[k], a)]) { const v = S[k][x.id] || dizi(k).find(z => sade(z.ad) === sade(x.ad)); yol[k][x.id] = v ? v.id : x.id; if (!v) y[k].push(x); }
  for (const x of temiz(d.maclar, m => /^\d{4}-\d\d-\d\d$/.test(m.tarih) && /^\d\d:\d\d$/.test(m.saat))) { const m = { ...x, musteriId: yol.musteriler[x.musteriId] || '', sahaId: yol.sahalar[x.sahaId] || '', kaleciId: yol.kaleciler[x.kaleciId] || '' }; if (S.maclar[m.id] || dizi('maclar').some(z => z.tarih === m.tarih && z.saat === m.saat && z.sahaId === m.sahaId)) y.atla++; else y.maclar.push(m); }
  for (const e of temiz(d.etkinlikler, eOk)) if (S.etkinlikler[e.id]) y.atla++; else y.etkinlikler.push(e);
  return y;
}
function yedekOku(metin) {
  let d = null; try { d = JSON.parse(metin); } catch {}
  if (d) {
    if (d.uygulama === 'kiralik-kaleci-ek' && d.ek) return ekOku(d.ek, x => typeof x.ad === 'string' && x.ad, x => typeof x.ad === 'string' && x.ad && /^\d{4}-\d\d-\d\d$/.test(x.tarih));
    if (!Array.isArray(d.maclar)) return null;
    const a = x => typeof x.ad === 'string' && x.ad, eOk = x => a(x) && /^\d{4}-\d\d-\d\d$/.test(x.tarih);
    return { tip: 'yedek', tarih: d.tarih, maclar: temiz(d.maclar, x => /^\d{4}-\d\d-\d\d$/.test(x.tarih) && /^\d\d:\d\d$/.test(x.saat)), musteriler: temiz(d.musteriler, a), kaleciler: temiz(d.kaleciler, a), sahalar: temiz(d.sahalar, a), ayarlar: temiz(d.ayarlar, x => ['genel', 'sablonlar', 'takipci', 'rehber', 'hikaye'].includes(x.id)), ...(Array.isArray(d.etkinlikler) ? { etkinlikler: temiz(d.etkinlikler, eOk) } : {}) };
  }
  const l = K.csvMac(metin); if (!l.length) return null;
  const y = { tip: 'csv', maclar: [], musteriler: [], kaleciler: [], sahalar: [], ayarlar: [] };
  const bul = (kol, a, ek) => { if (!a || (kol === 'musteriler' && sade(a) === 'bilinmiyor')) return ''; let x = [...dizi(kol), ...y[kol]].find(z => sade(z.ad) === sade(a) || (z.takma || []).some(t => sade(t) === sade(a))); if (!x) y[kol].push(x = { id: yeniId(kol[0] + 'c'), ad: a, ...ek }); return x.id; };
  const anahtar = m => [m.tarih, m.saat, m.musteriId, m.kaleciId].join('|'), varolan = new Set(dizi('maclar').map(anahtar));
  for (const r of l) { const m = { id: yeniId('m'), tarih: r.tarih, saat: r.saat, sahaId: bul('sahalar', r.saha, {}), musteriId: bul('musteriler', r.musteri, { tel: r.tel }), kaleciId: bul('kaleciler', r.kaleci, { pay: ayar().pay }), pay: r.pay, alinan: r.alinan, ucret: r.ucret || (sade(r.kaleci) === sade(ben().ad) ? r.pay : null), sure: r.sure, not: r.not, kaynak: r.kaynak, eklenme: r.eklenme || iso(new Date()), ...(r.iptal ? { iptal: true } : {}) }; const ayniNot = r.not && dizi('maclar').some(x => x.saat === m.saat && x.musteriId === m.musteriId && x.kaleciId === m.kaleciId && (x.not || '').startsWith(r.not) && x.tarih.slice(8) === m.tarih.slice(8)); if (!ayniNot && !varolan.has(anahtar(m))) { varolan.add(anahtar(m)); y.maclar.push(m); } else y.atla = (y.atla || 0) + 1; }
  return y;
}
function yedekSor(metin) {
  gelen = yedekOku(metin); if (!gelen) { bildir('Bu dosya okunamadı. Uygulamanın .json yedeğini ya da maç CSV\'sini seç.'); return; }
  const g = gelen, t = maclar(), s = g.maclar.map(m => m.tarih).sort();
  if (g.tip === 'ek') {
    if (!t.length) { bildir('Önce yedeğini yükle, sonra bu dosyayı ekle.'); return; }
    if (!g.maclar.length && !g.etkinlikler.length) { bildir('Bu dosyadaki kayıtlar zaten uygulamada.'); return; }
    const sat = (b, l) => l.length ? `<dt>${b}</dt><dd>${l.length}</dd>` : '';
    ac('Eklenecek kayıtlar', `<dl class="bilgi">${sat('Maç', g.maclar)}${sat('Etkinlik', g.etkinlikler)}${sat('Yeni müşteri', g.musteriler)}${sat('Yeni saha', g.sahalar)}<dt>Kazanç</dt><dd>${tl(top(g.maclar, m => m.alinan) + top(g.etkinlikler, m => m.alinan))}</dd>${g.atla ? `<dt>Zaten kayıtlı</dt><dd>${g.atla} kayıt atlanacak</dd>` : ''}</dl><p style="margin-bottom:14px">Uygulamadaki ${t.length} görevin, müşterilerin ve numaraların olduğu gibi kalır.</p><button class="btn ana" data-act="y-ekle">Kayıtlarımı ekle</button>`); return;
  }
  ac('Dosyanın içindekiler', `<dl class="bilgi">${g.tarih && !isNaN(new Date(g.tarih)) ? `<dt>Yedek tarihi</dt><dd>${uzun(iso(new Date(g.tarih)))}</dd>` : ''}<dt>${g.tip === 'csv' ? 'Yeni görev' : 'Görev'}</dt><dd>${g.maclar.length}${s.length ? `, ${uzun(s[0])} ile ${uzun(s.at(-1))} arası` : ''}</dd>${g.atla ? `<dt>Zaten kayıtlı</dt><dd>${g.atla} görev atlanacak</dd>` : ''}<dt>Müşteri</dt><dd>${g.musteriler.length}${g.tip === 'yedek' ? `, ${g.musteriler.filter(m => m.tel).length} numara` : ''}</dd>${(n => n ? `<dt>Yanındaki kişi</dt><dd>${n}</dd>` : '')(g.musteriler.reduce((x, m) => x + (Array.isArray(m.kisiler) ? m.kisiler.length : 0), 0))}<dt>Kaleci</dt><dd>${g.kaleciler.length}</dd><dt>Saha</dt><dd>${g.sahalar.length}</dd>${g.etkinlikler?.length ? `<dt>Etkinlik</dt><dd>${g.etkinlikler.length}</dd>` : ''}</dl>
    <p style="margin-bottom:14px">Şu an uygulamada ${t.length} görev var.</p>
    <div class="form"><div><button class="btn ana" data-act="y-ekle">${t.length ? 'Üzerine ekle' : 'Yükle'}</button>${t.length ? '<p class="mute kucuk" style="margin-top:6px">Mevcut kayıtların kalır. Aynı kayıt varsa dosyadaki hâli geçer.</p>' : ''}</div>${g.tip === 'yedek' && t.length ? '<div><button class="btn sil" data-act="y-degis">Hepsini bununla değiştir</button><p class="mute kucuk" style="margin-top:6px">Dosyada olmayan kayıtlar silinir. Önceki hâl saklanır, geri dönebilirsin.</p></div>' : ''}</div>`);
}
const ayni = (a, b) => { const s = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); return a && b && s(a) === s(b); };
function farklar(g, sil) {
  const l = [];
  for (const k of KOL) { const id = new Set(); for (const x of g[k] || []) { id.add(x.id); if (!ayni(S[k][x.id], x)) l.push([k, x.id, x]); } if (sil && k !== 'ayarlar' && g[k]) for (const x of dizi(k)) if (!id.has(x.id)) l.push([k, x.id, null]); }
  return l;
}
/* Yüklemeden önceki hâli parçalar hâlinde sakla */
async function sakla() {
  const p = paket(), s = JSON.stringify(p), n = Math.ceil(s.length / 60000);
  for (let i = 0; i < n; i++) await dbYaz('oncekihal', 'p' + i, { v: s.slice(i * 60000, (i + 1) * 60000) });
  await yaz('ayarlar', 'onceki', { tarih: iso(new Date()), parca: n, n: p.maclar.length });
}
async function yukle(sil) {
  const g = gelen, l = farklar(g, sil); if (!l.length) { kapat(); bildir('Kayıtlar zaten bu dosyayla aynı.'); return; }
  if (sil && !await sor('Tüm kayıtlar değişsin mi?', `${dizi('maclar').length} görevin yerine dosyadaki ${g.maclar.length} görev gelecek. Önceki hâl saklanacak.`, 'Değiştir', true)) return;
  ac('Hazırlanıyor', '<p>Mevcut kayıtların saklanıyor…</p>');
  try { if (dizi('maclar').length) await sakla(); } catch { kapat(); bildir('Önceki hâl saklanamadı, yükleme yapılmadı. Yeniden dene.'); return; }
  if (await toplu(l, 'Yedek yükleniyor')) { if (sekme() !== 'bugun') location.hash = 'bugun'; bildir(g.tip === 'ek' ? `${g.maclar.length} maç${g.etkinlikler.length ? ` ve ${g.etkinlikler.length} etkinlik` : ''} eklendi.` : 'Yedek yüklendi, her şey yerinde.'); kutla(innerWidth / 2, innerHeight / 2); }
}
async function oncekiDon() {
  const o = S.ayarlar.onceki; if (!await sor('Önceki hâle dönülsün mü?', `Kayıtlar ${uzun(o.tarih)} günü yüklemeden önceki hâline döner. Sonradan eklediklerin silinir.`, 'Geri dön', true)) return;
  try { let s = ''; for (let i = 0; i < o.parca; i++) { const d = await db.doc('oncekihal/p' + i).get(); if (!d.exists) throw 0; s += d.data().v; } const g = yedekOku(s); if (!g) throw 0; if (await toplu(farklar(g, true), 'Geri yükleniyor')) { yaz('ayarlar', 'onceki', null).catch(() => {}); ciz(); bildir('Önceki hâle dönüldü.'); } }
  catch { bildir('Saklanan hâl okunamadı.'); }
}

/* ---------- ayar pencereleri ---------- */
const kucukForm = (baslik, id, ic) => { taslak = null; ac(baslik, `<form class="form" id="aform" data-id="${id}" autocomplete="off">${ic}<p class="uyar red" id="f-hata" role="alert"></p></form>`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="a-kaydet">Kaydet</button>'); };
function aKaydet() {
  const f = $('#aform'), d = Object.fromEntries(new FormData(f)), t = f.dataset.id, g = S.ayarlar.genel || {};
  if (t === 'hedef') { kapat(); return degistir('ayarlar', 'genel', { ...g, hedef: +d.hedef || 0 }, 'Hedef kaydedildi.'); }
  if (t === 'takipci') { const n = +d.sayi; if (!n || !d.tarih) { $('#f-hata').textContent = 'Takipçi sayısını ve tarihi gir.'; return; } const k = (S.ayarlar.takipci?.kayit || []).filter(x => x.tarih !== d.tarih); kapat(); return degistir('ayarlar', 'takipci', { kayit: [...k, { tarih: d.tarih, sayi: n }] }, 'Takipçi sayısı kaydedildi.'); }
  if (t.startsWith('s-')) { const k = t.slice(2), s = { ...(S.ayarlar.sablonlar || {}) }; if (d.metin.trim() && d.metin.trim() !== SABLON[k][1]) s[k] = d.metin.trim(); else delete s[k]; kapat(); return degistir('ayarlar', 'sablonlar', s, 'Mesaj kaydedildi.'); }
  for (const k of ['instagram', 'linktree', 'google', 'tiktok', 'youtube']) { d[k] = (d[k] || '').trim(); if (d[k] && !/^https?:\/\//.test(d[k])) d[k] = 'https://' + d[k]; d[k] = d[k].replace(/^http:/, 'https:'); }
  kapat(); degistir('ayarlar', 'genel', { ...g, ...d, ucret: +d.ucret || 0, pay: +d.pay || 0, whatsapp: tel(d.whatsapp) }, 'Bilgiler kaydedildi.');
}

/* ---------- olaylar ---------- */
const A = {
  'geri-al': () => { const g = geriAl; geriAl = null; try { toast.hidePopover(); } catch {} g?.(); },
  kapat, kopya: b => kopyala(b.dataset.m),
  mac: b => macAc(b.dataset.id), musteri: b => kisiAc('musteriler', b.dataset.id), kaleci: b => kisiAc('kaleciler', b.dataset.id), saha: b => kisiAc('sahalar', b.dataset.id),
  'mac-yeni': b => { if (!hazir) return; taslak = bosTaslak(b.dataset.tarih); form(); },
  'mac-musteri': b => { taslak = bosTaslak(); form(); musteriSec(b.dataset.id); },
  'mac-duzen': b => { taslak = macTaslak(S.maclar[b.dataset.id]); form(); },
  'mac-kopya': b => { const m = S.maclar[b.dataset.id], n = +b.dataset.v; taslak = { ...macTaslak(m), id: '', tarih: ekle(m.tarih, n), odeme: 'bek', alinan: '', ...(n ? {} : { kaleciId: '', ucret: m.ucret || ayar().ucret, pay: ayar().pay }) }; form(); },
  'mac-kaydet': macKaydet,
  'mac-sil': async b => { const id = b.dataset.id; if (!await sor('Kayıt silinsin mi?', 'Maç oynanmadıysa silmek yerine iptal edebilirsin, geçmişte görünür.', 'Sil', true)) return; kapat(); degistir('maclar', id, null, 'Kayıt silindi.'); },
  iptal: b => { const m = S.maclar[b.dataset.id]; kapat(); degistir('maclar', m.id, { ...m, iptal: !m.iptal }, m.iptal ? 'Maç yeniden planda.' : 'Maç iptal edildi.'); },
  odendi: b => { const m = S.maclar[b.dataset.id], q = b.getBoundingClientRect(); kutla(q.x + q.width / 2, q.y); if (sheet.open) kapat(); degistir('maclar', m.id, { ...m, alinan: m.pay }, `${tl(kalan(m))} alındı olarak işaretlendi.`); },
  ics: b => { const m = S.maclar[b.dataset.id], f = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), s = zaman(m), t = x => String(x).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); indir(`mac-${m.tarih}.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kiralik Kaleci//TR', 'BEGIN:VEVENT', 'UID:' + m.id + '@kiralikkaleci', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(s), 'DTEND:' + f(new Date(+s + (m.sure || 60) * 6e4)), 'SUMMARY:' + t('Maç: ' + sAd(m)), 'LOCATION:' + t(sAd(m) + ' Eskişehir'), 'DESCRIPTION:' + t(`Müşteri: ${mAd(m)}\nKaleci: ${kAd(m)}\nÜcret: ${tl(m.ucret || m.pay)}`), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Maç', 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')); },
  f: b => { const t = taslak, k = b.dataset.k, onceB = formD(t); t[k] = b.dataset.v; if (k === 'tarih') $('#f-tarih').value = t.tarih; if (k === 'saat') $('#f-saat').value = t.saat; if (k === 'kaleciId') { const x = S.kaleciler[t.kaleciId]; if (x && !x.ben) t.pay = x.pay ?? ayar().pay; if (onceB !== formD(t) || !formD(t)) formPara(); } formNot(); if (k === 'odeme' && t.odeme === 'kis') $('#f-alinan').focus(); },
  kur: async () => { const k = window.KK_KUR; if (!k) return; await k.prompt(); window.KK_KUR = null; ciz(); },
  ktab: b => { U.kTab = b.dataset.v; ciz(); }, etk: b => etkForm(b.dataset.id), 'etk-yeni': () => etkForm(), 'etk-kaydet': etkKaydet, 'etk-sil': async b => { const e = S.etkinlikler[b.dataset.id]; if (!await sor(`${e.ad} silinsin mi?`, `${tl(e.alinan)} toplam kazancından düşer.`, 'Sil', true)) return; kapat(); degistir('etkinlikler', e.id, null, 'Etkinlik silindi.'); },
  hk: b => HK.tik(b), bekleyen: bekleyenAc,
  falici: b => { taslak.alici = taslak.alici === b.dataset.v ? '' : b.dataset.v; formAlici(); if (taslak.alici === 'yeni') $('#f-yad').focus(); },
  ara: b => { if (!window.KK_YEREL) { const n = b.dataset.no; setTimeout(() => bildir('Arama açılmadıysa numara: ' + telYaz(n), () => kopyala(telYaz(n)), 'Kopyala'), 1200); } },
  fsaha: b => { taslak.sahaId = b.dataset.id; taslak.saha = S.sahalar[b.dataset.id].ad; $('#f-saha').value = taslak.saha; $('#o-saha').innerHTML = ''; formNot(); },
  'sec-saha': b => A.fsaha(b), 'sec-musteri': b => musteriSec(b.dataset.id),
  gor: b => { U.gor = b.dataset.v; ciz(); }, listeye: () => { U.gor = 'liste'; if (sekme() === 'takvim') ciz(); }, cok: () => { U.cok += 200; $('#sonuc').innerHTML = sonuc(); },
  gun: b => { U.sec = b.dataset.v; ciz(); },
  ay: b => { const n = +b.dataset.v; if (!n) { U.sec = iso(new Date()); U.ay = U.sec.slice(0, 7); } else U.ay = ayEkle(U.ay, n); ciz(); },
  aysec: b => { U.ay = b.dataset.v; U.donem = 'ay'; ciz(); }, donem: b => { U.donem = b.dataset.v; ciz(); }, msira: b => { U.mSira = b.dataset.v; ciz(); },
  program: () => kopyala('Maç programı\n' + gecerli().filter(m => !bitti(m) && fark(iso(new Date()), m.tarih) <= 7).map(m => `${kisa(m.tarih)} ${m.saat}, ${sAd(m)}: ${kAd(m)}`).join('\n')),
  kart: b => kart(b.dataset.kol, b.dataset.id), 'kart-kaydet': kartKaydet,
  'kart-sil': async b => { const { kol, id } = b.dataset, x = S[kol][id], f = { musteriler: 'musteriId', kaleciler: 'kaleciId', sahalar: 'sahaId' }[kol], n = dizi('maclar').filter(m => m[f] === id).length; if (n) { bildir(kol === 'kaleciler' ? `${n} maçı var, silinemez. "Artık maça gitmiyor"u seç.` : `${n} maçı var, silinemez. Başka kayıtla birleştirebilirsin.`); return; } if (!await sor(`${x.ad} silinsin mi?`, 'Bu kaydın maçı yok.', 'Sil', true)) return; kapat(); degistir(kol, id, null, `${x.ad} silindi.`); },
  birlestir: b => birlestir(b.dataset.kol, b.dataset.id), birles: b => birles(b.dataset.kol, b.dataset.id, b.dataset.v),
  pasif: b => { const k = S.kaleciler[b.dataset.id]; if (k.pasif) { kapat(); return degistir('kaleciler', k.id, { ...k, pasif: false, neden: '' }, `${k.ad} yeniden kadroda.`); } kapat(); degistir('kaleciler', k.id, { ...k, pasif: true, neden: 'Artık gitmiyor' }, `${k.ad} yeni maçlarda çıkmayacak.`); },
  rehber: rehberAc, 'r-oku': () => rehberSec(K.rehberOku($('#r-metin').value)), 'r-hep': b => { rGor().slice(0, 300).forEach(([r]) => { if (!r.var) r.sec = !!b.dataset.v; }); if (!b.dataset.v) rehber.forEach(r => r.sec = false); rListe(); }, 'r-ekle': rEkle,
  'e-git': b => { U.esl = +b.dataset.v; ciz(); scrollTo(0, 0); },
  'e-bag': b => bagla(b.dataset.tip, b.dataset.id, b.dataset.v),
  'e-atla': b => { const r0 = S.ayarlar.rehber; rYaz(l => l.map(x => x.id === b.dataset.id ? { ...x, atla: true } : x)); ciz(); bildir('Kişi atlandı.', () => { yaz('ayarlar', 'rehber', r0).catch(() => {}); ciz(); }); },
  'e-geri': b => { rYaz(l => l.map(x => x.id === b.dataset.id ? { id: x.id, ad: x.ad, tel: x.tel } : x)); ciz(); },
  'e-sec': b => { const { id, tip } = b.dataset, r = rListesi().find(x => x.id === id); if (tip === 'kaleci') return secAc('Hangi kaleci?', esc(r.ad), kalSira().filter(k => !k.ben).map(k => ({ id: k.id, ad: k.ad, alt: k.tel ? 'Numarası var, değişir' : 'Numara yok' })), v => bagla('kaleci', id, v)); secAc(tip === 'kisi' ? 'Kimin arkadaşı?' : 'Hangi müşteri?', esc(r.ad), mSecenek(), v => tip === 'kisi' ? kisiForm(r, v) : bagla('musteri', id, v)); },
  'e-yeni': b => { const r = rListesi().find(x => x.id === b.dataset.id); taslak = null; ac('Yeni müşteri', `<form class="form" id="eform" data-tip="yeni" data-id="${esc(r.id)}" autocomplete="off"><p class="mute">Rehberde: ${esc(r.ad)}, ${esc(telYaz(r.tel))}</p>${alan(['ad', 'Adı', 'text'], temizAd(r.ad))}${alan(['not', 'Not', 'area'], r.ad.replace(/^KK\s+/i, '') !== temizAd(r.ad) ? r.ad.replace(/^KK\s+/i, '') : '')}<p class="uyar red" id="f-hata" role="alert"></p></form>`, '<button class="btn" data-act="kapat">Vazgeç</button><button class="btn ana" data-act="e-kaydet">Müşteri ekle</button>'); },
  'e-kaydet': () => { const f = $('#eform'), d = Object.fromEntries(new FormData(f)); d.ad = d.ad.trim(); if (!d.ad) { $('#f-hata').textContent = 'Kaydetmek için ad gir.'; return; } if (f.dataset.tip === 'yeni' && dizi('musteriler').some(m => sade(m.ad) === sade(d.ad))) { $('#f-hata').textContent = `"${d.ad}" zaten kayıtlı. Adı değiştir ya da "Kayıtlı müşteri"yi seç.`; return; } bagla(f.dataset.tip, f.dataset.id, f.dataset.v, d); },
  's-sec': b => { const s = secim; s.sec(s.k[+b.dataset.v].id); },
  /* Müşteriden rehbere: numarası olmayana bekleyenlerden seç */
  numara: b => { const id = b.dataset.id, kol = b.dataset.kol || 'musteriler', l = bekleyenR(); if (!l.length) return kart(kol, id); const p = r => oneriler(r).find(o => o.id === id && o.tip !== 'kisi')?.p || 0; secAc(`${S[kol][id].ad} için numara seç`, `<button class="btn" data-act="kart" data-kol="${kol}" data-id="${esc(id)}">Numarayı elle yaz</button>`, l.map(r => ({ id: r.id, ad: r.ad, alt: telYaz(r.tel) + (p(r) ? ', benziyor' : ''), p: p(r) })).sort((x, y) => y.p - x.p), v => bagla(kol === 'kaleciler' ? 'kaleci' : 'musteri', v, id)); },
  'kisi-kart': b => kisiKart(b.dataset.id, b.dataset.k),
  'p-rehber': b => { const id = b.dataset.id; secAc(`${S.musteriler[id].ad} yanına kimi ekliyorsun?`, '', bekleyenR().map(r => ({ id: r.id, ad: r.ad, alt: telYaz(r.tel) })), v => kisiForm(rListesi().find(x => x.id === v), id)); },
  'p-kaydet': () => { const f = $('#pform'), d = Object.fromEntries(new FormData(f)), { id, k } = f.dataset, x = S.musteriler[id]; d.ad = d.ad.trim(); if (!d.ad) { $('#f-hata').textContent = 'Kaydetmek için ad gir.'; return; } d.tel = tel(d.tel); degistir('musteriler', id, { ...x, kisiler: k ? kisiler(id).map(y => y.id === k ? { ...y, ...d } : y) : [...kisiler(id), { id: yeniId('k'), ...d }] }, `${d.ad} kaydedildi.`); kisiAc('musteriler', id); },
  'p-sil': b => { const { id, k } = b.dataset, x = S.musteriler[id]; degistir('musteriler', id, { ...x, kisiler: kisiler(id).filter(y => y.id !== k) }, 'Kişi silindi.'); kisiAc('musteriler', id); },
  'yedek-al': yedekAl, 'csv-al': async () => { if (await indir(`kiralik-kaleci-maclar-${iso(new Date())}.csv`, csvMetin())) bildir('CSV hazırlandı.'); }, 'y-ekle': () => yukle(false), 'y-degis': () => yukle(true), onceki: oncekiDon,
  sablon: b => kucukForm(SABLON[b.dataset.id][0], 's-' + b.dataset.id, `<div class="alan"><label for="k-metin">Mesaj</label><textarea id="k-metin" name="metin" rows="6">${esc((S.ayarlar.sablonlar || {})[b.dataset.id] || SABLON[b.dataset.id][1])}</textarea></div><p class="mute kucuk">Kendiliğinden dolan yerler: {müşteri} {gün} {saat} {saha} {ücret} {kaleci} {kalan}. Metni boş bırakırsan ilk hâline döner.</p>`),
  hedef: () => kucukForm('Aylık hedef', 'hedef', alan(['hedef', 'Bir ayda kazanmak istediğin (TL)', 'number'], ayar().hedef || '')),
  takipci: () => kucukForm('Takipçi sayısı', 'takipci', alan(['sayi', 'Takipçi', 'number'], '') + alan(['tarih', 'Tarih', 'date'], iso(new Date()))),
  ayar: () => { const a = ayar(); kucukForm('İşletme bilgileri', 'genel', [['ucret', 'Varsayılan maç ücreti (TL)', 'number'], ['pay', 'Varsayılan payın (TL)', 'number'], ['whatsapp', 'WhatsApp numaran', 'tel'], ['instagram', 'Instagram bağlantısı', 'text'], ['linktree', 'Linktree bağlantısı', 'text'], ['google', 'Google İşletme bağlantısı', 'text'], ['tiktok', 'TikTok bağlantısı', 'text'], ['youtube', 'YouTube bağlantısı', 'text']].map(f => `<div class="alan"><label for="k-${f[0]}">${f[1]}</label><input id="k-${f[0]}" name="${f[0]}" type="${f[2]}" autocapitalize="none" value="${esc(f[2] === 'tel' ? telYaz(a[f[0]]) : a[f[0]])}"></div>`).join('')); },
  'a-kaydet': aKaydet
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) A[b.dataset.act](b); });
sheet.addEventListener('cancel', e => { if (toplu.acik) { e.preventDefault(); return; } e.preventDefault(); kapat(); });
sheet.addEventListener('mousedown', e => { if (e.target === sheet && !taslak && !toplu.acik && !sheet.querySelector('form')) { const r = sheet.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) kapat(); } });
document.addEventListener('submit', e => { e.preventDefault(); sheet.querySelector('.sf .btn.ana')?.click(); });
document.addEventListener('input', e => {
  const i = e.target.id, v = e.target.value;
  if (i === 'ara') { U.ara = v; $('#sonuc').innerHTML = sonuc(); } else if (i === 'mAra') { U.mAra = v; $('#mSonuc').innerHTML = mSonuc(); }
  else if (i === 'r-ara') rListe(); else if (i === 's-ara') $('#s-liste').innerHTML = secListe(); else if (e.target.dataset.r) { rehber[e.target.dataset.r].sec = e.target.checked; rSay(); }
  else if (taslak && i.startsWith('f-')) {
    const k = i.slice(2);
    if (k === 'mesaj') return mesajUygula(v);
    taslak[k] = v;
    if (k === 'musteri') { taslak.musteriId = dizi('musteriler').find(x => sade(x.ad) === sade(v))?.id || ''; oner('musteriler', 'musteri', v); formAlici(); }
    if (k === 'saha') { taslak.sahaId = dizi('sahalar').find(x => sade(x.ad) === sade(v))?.id || ''; oner('sahalar', 'saha', v); }
    if (k === 'ucret' || k === 'pay') paraNot(); formNot();
  }
});
document.addEventListener('change', async e => {
  const i = e.target.id;
  if (i === 'fKaleci' || i === 'fOdeme') { U[i] = e.target.value; $('#sonuc').innerHTML = sonuc(); }
  if (i === 'dosya') dosyaAcik = 0;
  if ((i === 'vcf' || i === 'dosya') && e.target.files[0]) { const m = await e.target.files[0].text().catch(() => ''); e.target.value = ''; i === 'vcf' ? rehberSec(K.rehberOku(m)) : yedekSor(m); }
});
addEventListener('hashchange', () => { if (sheet.open && !toplu.acik) kapat(); ciz(); });
setInterval(() => { if (hazir && sekme() === 'bugun' && !sheet.open && !document.hidden) ciz(); }, 6e4);
document.addEventListener('visibilitychange', () => { if (!document.hidden && hazir) ciz(); });
addEventListener('claude:export', e => { if ($('#maclar')) e.detail.setRows('#maclar', suz().map(m => ({ Tarih: uzun(m.tarih), Saat: m.saat, Saha: sAd(m), Müşteri: mAd(m), Kaleci: kAd(m), 'Sana kalan': tl(m.pay), Alınan: tl(m.alinan), Durum: m.iptal ? 'İptal' : kalan(m) ? 'Bekliyor' : 'Ödendi', Not: m.not || '' }))); if ($('#musteriler-l')) { const o = musteriOzet(); e.detail.setRows('#musteriler-l', dizi('musteriler').map(m => ({ Müşteri: m.ad, Telefon: telYaz(m.tel), Görev: o[m.id]?.n || 0, Kazandırdığı: tl(o[m.id]?.pay), 'Son maç': o[m.id]?.son ? uzun(o[m.id].son) : '' }))); } });

HK.kur({ esc, sade, bildir, indir, bugun: () => iso(new Date()),
  sahalar: () => { const o = {}; for (const m of gecerli()) o[m.sahaId] = (o[m.sahaId] || 0) + 1; return dizi('sahalar').sort((a, b) => (o[b.id] || 0) - (o[a.id] || 0) || a.ad.localeCompare(b.ad, 'tr')); },
  sonSaha: () => { const m = gecerli().filter(x => bitti(x) && x.sahaId).at(-1); return m && S.sahalar[m.sahaId]; },
  duzenler: () => S.ayarlar.hikaye?.l || [], duzenYaz: l => yaz('ayarlar', 'hikaye', { l }).catch(() => {}) });

/* ---------- başlangıç ---------- */
const t0 = performance.now();
function perde() { const p = $('#acilis'); if (!p || p.dataset.g) return; p.dataset.g = 1; setTimeout(() => { p.classList.add('git'); setTimeout(() => p.remove(), 480); }, AZ ? 0 : Math.max(0, 1150 - (performance.now() - t0))); }
setTimeout(perde, 3500);
function basla(d) {
  if (d?.u) Object.assign(U, d.u);
  window.claude?.hot?.snapshot?.(() => ({ u: { ...U }, t: taslak && { ...taslak } }));
  const geriTaslak = d?.t;
  ciz();
  (async () => {
    db = await window.claude?.use?.('db') || null;
    if (!db) { hata = window.KK_YEREL ? 'Kayıtlar açılamadı. Uygulamayı kapatıp yeniden aç.' : 'Kayıtlar açılamadı. Claude hesabınla giriş yapıp sayfayı yeniden aç.'; ciz(); perde(); return; }
    const gelenK = new Set(), kesin = new Set();
    const z = setTimeout(() => { hata = gelenK.size ? 'Bağlantı kurulamadı, gördüklerin eski olabilir.' : 'Kayıtlara ulaşılamıyor. Bağlantını kontrol et, bağlanınca kendiliğinden açılır.'; ciz(); }, 10000);
    for (const k of KOL) db.collection(k).onSnapshot(s => {
      if (s.metadata.fromCache && s.empty && !gelenK.has(k)) return;
      const y = {}; s.docs.forEach(x => { y[x.id] = { ...x.data(), id: x.id }; }); S[k] = y; gelenK.add(k);
      if (!s.metadata.fromCache) kesin.add(k);
      if (kesin.size === KOL.length && !hataK) { clearTimeout(z); hata = ''; }
      if (gelenK.size === KOL.length && !hazir) { hazir = true; perde(); if (geriTaslak && !sheet.open) { taslak = geriTaslak; form(); } }
      cizSonra();
    }, () => { hataK = true; clearTimeout(z); hata = 'Kayıtlarla bağlantı kesildi. Uygulamayı kapatıp yeniden aç.'; ciz(); });
  })();
}
let hataK = false;
const h = window.claude?.hot;
h?.ready ? h.ready(basla) : basla(h?.data);
}
