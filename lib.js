/* Saf yardımcılar: tarih, metin, CSV, rehber, mesaj okuma. Ekrana dokunmaz. */
const K = (() => {
  const AY = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const GUN = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const gun = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ekle = (s, n) => { const d = gun(s); d.setDate(d.getDate() + n); return iso(d); };
  const zaman = m => { const d = gun(m.tarih); const [h, k] = (m.saat || '00:00').split(':').map(Number); d.setHours(h, k); return d; };
  const uzun = s => { const d = gun(s); return `${d.getDate()} ${AY[d.getMonth()]} ${d.getFullYear()}`; };
  const kisa = s => { const d = gun(s); return `${d.getDate()} ${AY[d.getMonth()]} ${GUN[d.getDay()]}`; };
  const fark = (a, b) => Math.round((gun(b) - gun(a)) / 864e5);
  const tl = n => Math.round(n || 0).toLocaleString('tr-TR') + ' TL';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sade = s => String(s ?? '').toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const yeniId = o => o + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* Telefon: 90XXXXXXXXXX biçimi */
  const tel = s => {
    let r = String(s ?? '').trim(); const arti = /^\s*(\+|00)/.test(r); r = r.replace(/\D/g, '').replace(/^00/, '');
    if (!r) return '';
    if (r.length === 10 && r[0] !== '0' && !arti) return '90' + r;
    if (r.length === 11 && r[0] === '0') return '9' + r;
    return r;
  };
  const telYaz = s => { const t = tel(s); return /^90\d{10}$/.test(t) ? `0${t.slice(2, 5)} ${t.slice(5, 8)} ${t.slice(8, 10)} ${t.slice(10)}` : (t ? '+' + t : ''); };

  /* CSV */
  const csvOku = metin => {
    metin = metin.replace(/^\ufeff/, '');
    const ilk = metin.split(/\r?\n/, 1)[0], ay = (ilk.split(';').length >= ilk.split(',').length) ? ';' : ',';
    const out = []; let sat = [], h = '', q = false;
    for (let i = 0; i < metin.length; i++) {
      const c = metin[i];
      if (q) { if (c === '"') { if (metin[i + 1] === '"') { h += '"'; i++; } else q = false; } else h += c; }
      else if (c === '"') q = true;
      else if (c === ay) { sat.push(h); h = ''; }
      else if (c === '\n') { sat.push(h.replace(/\r$/, '')); out.push(sat); sat = []; h = ''; }
      else h += c;
    }
    if (h || sat.length) { sat.push(h.replace(/\r$/, '')); out.push(sat); }
    return out.filter(s => s.some(x => x.trim()));
  };
  const tarihOku = s => {
    s = String(s ?? '').trim(); let m;
    if (m = s.match(/^(\d{4})-(\d\d)-(\d\d)/)) return m[0];
    if (m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)) return `${m[3]}-${p2(m[2])}-${p2(m[1])}`;
    if (m = s.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})/)) { const i = AY.findIndex(a => sade(a) === sade(m[2])); if (i >= 0) return `${m[3]}-${p2(i + 1)}-${p2(m[1])}`; }
    return '';
  };
  const SUTUN = ['Tarih','Saat','Saha/Konum','Müşteri Adı','Müşteri Telefonu','Takım/Grup','Kaleci','Süre','Toplam Ücret','Alınan','Kalan','Ödeme Durumu','Notlar','Eklenme Tarihi','Maçın Tam Ücreti','Nereden Geldi','İptal'];
  /* Eski uygulamanın CSV'si de, bu uygulamanınki de okunur */
  const csvMac = metin => {
    const t = csvOku(metin); if (!t.length) return [];
    const bas = t[0].map(sade), k = ad => bas.indexOf(sade(ad));
    if (k('Tarih') < 0 || k('Saat') < 0) return [];
    const al = (s, ad) => { const i = k(ad); return i < 0 ? '' : (s[i] ?? '').replace(/[\u202a-\u202e]/g, '').trim(); };
    const say = x => Number(String(x).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
    return t.slice(1).map(s => {
      const pay = say(al(s, 'Toplam Ücret'));
      return { tarih: tarihOku(al(s, 'Tarih')), saat: al(s, 'Saat').padStart(5, '0'), saha: al(s, 'Saha/Konum'), musteri: al(s, 'Müşteri Adı'), tel: tel(al(s, 'Müşteri Telefonu')),
        kaleci: al(s, 'Kaleci'), sure: say(al(s, 'Süre')) || null, pay, alinan: k('Alınan') < 0 ? pay : say(al(s, 'Alınan')), not: al(s, 'Notlar'), eklenme: tarihOku(al(s, 'Eklenme Tarihi')),
        ucret: say(al(s, 'Maçın Tam Ücreti')) || null, kaynak: al(s, 'Nereden Geldi'), iptal: al(s, 'İptal') === 'Evet' };
    }).filter(m => m.tarih && /^\d\d:\d\d$/.test(m.saat));
  };
  const csvYaz = satirlar => '\ufeff' + satirlar.map(s => s.map(h => { h = String(h ?? ''); if (/^[=@]/.test(h)) h = "'" + h; return `"${h.replace(/"/g, '""')}"`; }).join(';')).join('\r\n');

  /* Rehber: vCard 2.1 / 3.0 / 4.0, CSV ya da düz satırlar */
  const qp = s => { try { return decodeURIComponent(s.replace(/=\r?\n/g, '').replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch { return s; } };
  const rehberOku = metin => {
    const out = [];
    if (/BEGIN:VCARD/i.test(metin)) {
      const duz = metin.replace(/=\r?\n(?=[^\r\n]*)/g, m => m === '=\n' || m === '=\r\n' ? '=\u0001' : m).replace(/\r?\n[ \t]/g, '').replace(/=\u0001/g, '');
      for (const b of duz.split(/BEGIN:VCARD/i).slice(1)) {
        let ad = '', n = '', org = ''; const no = [];
        for (const l of b.split(/\r?\n/)) {
          const i = l.indexOf(':'); if (i < 0) continue;
          const bas = l.slice(0, i).replace(/^item\d+\./i, ''), anahtar = bas.split(';')[0].toUpperCase();
          let v = l.slice(i + 1); if (/QUOTED-PRINTABLE/i.test(bas)) v = qp(v);
          v = v.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').trim();
          if (anahtar === 'FN') ad = v;
          else if (anahtar === 'N') { const p = v.split(';'); n = [p[1], p[2], p[0]].filter(Boolean).join(' '); }
          else if (anahtar === 'ORG') org = v.replace(/;+/g, ' ').trim();
          else if (anahtar === 'TEL') { const t = tel(v.replace(/^tel:/i, '')); if (t) no.push(t); }
        }
        ad = (ad || n || org).trim();
        if (ad || no[0]) out.push({ ad: ad || telYaz(no[0]), tel: no.find(x => /^905/.test(x)) || no[0] || '' });
      }
    } else for (const l of metin.split(/\r?\n/)) {
      const m = l.match(/(\+?\d[\d\s()./-]{8,}\d)/); const no = m ? tel(m[1]) : '';
      const ad = l.replace(m ? m[1] : '', '').replace(/["\t;,|:]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
      if (ad && /[a-zçğıöşü]/i.test(ad) && !/^(ad|isim|name)\b.*(tel|phone|numara)/i.test(ad)) out.push({ ad, tel: no });
    }
    const g = new Set(); return out.filter(x => { const k = sade(x.ad) + x.tel; return !g.has(k) && g.add(k); });
  };

  /* WhatsApp / Instagram mesajından maç bilgisi */
  const mesajOku = (ham, { sahalar = [], musteriler = [], simdi = new Date() } = {}) => {
    const r = {}; let gonderen = '';
    let t = ham.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},? \d{1,2}[:.]\d{2}(?:[:.]\d{2})?\]?\s*-?\s*([^:\n]{1,40}):/gm, (_, a) => { gonderen = gonderen || a.trim(); return ' '; });
    const no = t.match(/(?:\+?90|0)?[\s(]*5\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?!\d)/);
    if (no) { r.tel = tel(no[0]); t = t.replace(no[0], ' '); }
    const para = t.match(/(\d{1,2}\.\d{3}|\d{3,4})\s*(?:tl|₺|lira)/i);
    if (para) { r.ucret = Number(para[1].replace('.', '')); t = t.replace(para[0], ' '); }
    const k = ' ' + t.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ') + ' ';
    const bugun = iso(simdi);
    /* saat */
    let s, h = null, dk = 0, kalan = k;
    const aksam = /aksam|gece|bu gece/.test(k), sabah = /sabah|ogle(?!nden sonra)/.test(k);
    if (s = k.match(/(?<!\d)([01]?\d|2[0-4])\s?:\s?([0-5]\d)/)) { h = +s[1]; dk = +s[2]; }
    else if (s = k.match(/(?<![\d.])([01]?\d|2[0-3])\.(00|15|30|45)(?![\d.])/)) { h = +s[1]; dk = +s[2]; }
    else if (s = k.match(/(?<![\d.])([01]?\d|2[0-4])\s*bucuk/)) { h = +s[1]; dk = 30; }
    else if (s = k.match(/saat(?:i|ler)?\s*([01]?\d|2[0-4])(?![\d.])/)) h = +s[1];
    else if (s = k.match(/(?:aksam|gece)\s*(?:saat\s*)?([01]?\d|2[0-4])(?![\d.])/)) h = +s[1];
    else if (s = k.match(/(?<![\d.])([01]?\d|2[0-4])\s*-\s*([01]?\d|2[0-4])(?![\d.])/)) h = +s[1];
    else if (s = k.match(/(?<![\d.])([01]?\d|2[0-4])\s?['’]?\s?(?:de|da|te|ta)(?=[ .,!?])/)) h = +s[1];
    if (h !== null) {
      kalan = k.replace(s[0], ' ');
      if (h === 24) h = 0;
      else if (h === 12 && /gece/.test(k)) h = 0;
      else if (h >= 1 && h <= 11 && !sabah && !(/gece/.test(k) && h <= 4) && !/^0/.test(s[1])) h += 12;
      r.saat = p2(h) + ':' + p2(dk);
    }
    /* gün */
    let g; const bg = simdi.getDay();
    const ayAd = AY.map(a => a.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    const yil = (ay, gn) => { let y = simdi.getFullYear(); if (fark(bugun, `${y}-${p2(ay)}-${p2(gn)}`) < -60) y++; return `${y}-${p2(ay)}-${p2(gn)}`; };
    if ((g = kalan.match(new RegExp(`(?<!\\d)([12]?\\d|3[01])\\s*(${ayAd.join('|')})`)))) r.tarih = yil(ayAd.indexOf(g[2]) + 1, +g[1]);
    else if ((g = kalan.match(/(?<!\d)([12]?\d|0\d|3[01])[./](0?[1-9]|1[0-2])(?:[./](\d{4}|\d{2}))?(?!\d)/))) r.tarih = g[3] ? `${g[3].length === 2 ? '20' + g[3] : g[3]}-${p2(g[2])}-${p2(g[1])}` : yil(+g[2], +g[1]);
    else if (/obur ?gun|yarindan sonra/.test(k)) r.tarih = ekle(bugun, 2);
    else if (/ yarin/.test(k)) r.tarih = ekle(bugun, 1);
    else {
      const ad = [['pazartesi', 1], ['cumartesi', 6], ['sali', 2], ['carsamba', 3], ['persembe', 4], ['cuma', 5], ['pazar', 0], ['pzt', 1], ['cmt', 6]].find(([a]) => new RegExp(`[ ,.]${a}`).test(k));
      if (ad) { let f = (ad[1] - bg + 7) % 7; if (/haftaya|gelecek hafta|onumuzdeki hafta/.test(k)) f = f + (((ad[1] + 6) % 7) > ((bg + 6) % 7) || f === 0 ? 7 : 0); r.tarih = ekle(bugun, f); }
      else if (/bugun|bu aksam|bu gece|aksama/.test(k)) r.tarih = bugun;
    }
    if (r.tarih && isNaN(gun(r.tarih))) delete r.tarih;
    /* saha: ayırt edici kelimeler */
    const duz = ' ' + sade(t) + ' ', bosK = new Set(['hali', 'saha', 'spor', 'arena', 'halisaha', 'yeni']);
    let en = 0;
    for (const x of sahalar) {
      const kl = sade(x.ad).split(' ').filter(w => w.length > 2 && !bosK.has(w));
      const tam = duz.includes(' ' + sade(x.ad)) ? 5 : 0, p = tam + kl.filter(w => duz.includes(' ' + w)).length;
      if (p > en) { en = p; r.sahaId = x.id; }
    }
    /* müşteri: telefon, sonra ad, sonra gönderen */
    const m = (r.tel && musteriler.find(x => (x.tel && tel(x.tel) === r.tel) || (x.kisiler || []).some(k => k.tel && tel(k.tel) === r.tel))) || (gonderen && musteriler.find(x => sade(x.ad) === sade(gonderen)))
      || musteriler.filter(x => sade(x.ad).length > 2 && duz.includes(' ' + sade(x.ad) + ' ')).sort((a, b) => b.ad.length - a.ad.length)[0];
    if (m) r.musteriId = m.id; else if (gonderen) { if (/^[+\d\s()-]+$/.test(gonderen)) r.tel = r.tel || tel(gonderen); else r.musteriAd = gonderen; }
    if (/instagram\.com/i.test(ham)) r.kaynak = 'instagram';
    return r;
  };
  return { AY, GUN, p2, iso, gun, ekle, zaman, uzun, kisa, fark, tl, esc, sade, yeniId, tel, telYaz, csvOku, csvMac, csvYaz, SUTUN, tarihOku, rehberOku, mesajOku };
})();
if (typeof module !== 'undefined') module.exports = K;
