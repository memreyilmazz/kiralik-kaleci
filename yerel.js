/* Claude dışında çalışan sürüm: kayıtlar bu cihazda, IndexedDB'de durur. app.js'in beklediği db ve downloads arayüzünü sağlar. */
{
window.KK_YEREL = true;
const ac = new Promise((ok, no) => { const r = indexedDB.open('kiralik-kaleci', 1); r.onupgradeneeded = () => r.result.createObjectStore('belge'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const bellek = {}, dinle = [];
const yayin = 'BroadcastChannel' in window ? new BroadcastChannel('kiralik-kaleci') : null;
const oku = async () => { const d = await ac; await new Promise((ok, no) => { const t = d.transaction('belge'), s = t.objectStore('belge'), k = s.getAllKeys(), v = s.getAll(); t.oncomplete = () => { for (const x in bellek) delete bellek[x]; k.result.forEach((y, i) => { const [c, id] = y.split('/'); (bellek[c] ||= {})[id] = v.result[i]; }); ok(); }; t.onerror = () => no(t.error); }); };
const hazir = oku(); navigator.storage?.persist?.().catch(() => {});
const kare = c => { const docs = Object.entries(bellek[c] || {}).map(([id, v]) => ({ id, exists: true, data: () => structuredClone(v), metadata: { fromCache: false, hasPendingWrites: false } })); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } }; };
const haber = c => dinle.filter(x => x.c === c).forEach(x => x.f(kare(c)));
const yaz = async (yol, v) => {
  await hazir; const d = await ac, [c, id] = yol.split('/');
  await new Promise((ok, no) => { const t = d.transaction('belge', 'readwrite'), s = t.objectStore('belge'); v ? s.put(v, yol) : s.delete(yol); t.oncomplete = ok; t.onerror = t.onabort = () => no({ code: t.error?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'invalid_argument', message: String(t.error) }); });
  if (v) (bellek[c] ||= {})[id] = v; else if (bellek[c]) delete bellek[c][id];
  haber(c); yayin?.postMessage(c);
};
if (yayin) yayin.onmessage = async e => { await oku(); haber(e.data); };
const db = {
  doc: yol => ({ set: v => yaz(yol, structuredClone(v)), delete: () => yaz(yol, null), get: async () => { await hazir; const [c, id] = yol.split('/'), v = bellek[c]?.[id]; return { id, exists: !!v, data: () => v && structuredClone(v), metadata: { fromCache: false } }; } }),
  collection: c => ({ onSnapshot: (f, hata) => { const x = { c, f }; dinle.push(x); hazir.then(() => f(kare(c)), e => hata?.({ code: 'unavailable', message: String(e) })); return () => dinle.splice(dinle.indexOf(x), 1); } })
};
const TUR = { json: 'application/json', csv: 'text/csv', ics: 'text/calendar', png: 'image/png' };
const downloads = { save: async ({ filename, data }) => {
  const f = new File([data], filename, { type: TUR[filename.split('.').pop()] || 'text/plain' });
  /* telefonda paylaşım penceresi: Dosyalar'a kaydet, WhatsApp, e-posta */
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return { status: 'saved' }; } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return { status: 'saved' };
} };
window.claude = { use: async n => n === 'db' ? db : n === 'downloads' ? downloads : null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.KK_KUR = e; });
if ('serviceWorker' in navigator) {
  /* yeni sürüm gelince, açık form yoksa ekran kendiliğinden yenilenir; kayıtlar IndexedDB'de kalır */
  const eskiVar = !!navigator.serviceWorker.controller; let r = null, son = Date.now();
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(x => { r = x; }).catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && r && Date.now() - son > 6e5) { son = Date.now(); r.update().catch(() => {}); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (eskiVar && !document.querySelector('dialog[open]') && !document.getElementById('hkT')) location.reload(); });
}
}
