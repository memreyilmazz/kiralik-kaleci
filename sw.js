const V='kk-9fe74b8b',D=["./", "app.css", "app.js", "archivo-ext.woff2", "archivo.woff2", "ikon-180.png", "ikon-192.png", "ikon-512.png", "ikon-maske.png", "index.html", "lib.js", "logo.png", "manifest.webmanifest", "yerel.js"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(D)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kk-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
