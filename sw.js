const SCOPE=new URL(self.registration.scope).pathname;
const P='dompetku:'+SCOPE+':';
const V=P+'v42';
const LEGACY=/^dompetku-v\d+$/;
const CORE=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
// only clean up this site's own old caches, so the dev and stable sites never delete each other's
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith(P)&&k!==V)||(LEGACY.test(k)&&!/-dev\//.test(SCOPE))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin===location.origin){
    if(!u.pathname.startsWith(SCOPE))return;
    // network first for the app page so updates arrive, cache fallback when offline
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{cacheName:V}).then(r=>r||caches.match(SCOPE+'index.html',{cacheName:V})||caches.match('index.html'))));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(V).then(x=>x.put(e.request,c));return n})));
  }
});
