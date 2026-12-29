const cacheName='ritme-1';
const assets=['./','./index.html','./style.css','./app.js','./night.svg','./day.svg','./jakarta.woff2','./logo.svg','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ritme-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===req.url))return;
 event.respondWith(fetch(req).catch(()=>caches.match(req)));
});
