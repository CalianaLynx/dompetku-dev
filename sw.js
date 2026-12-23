const SCOPE=new URL(self.registration.scope).pathname;
const P='dompetku:'+SCOPE+':';
const V=P+'v57';
const FONT=P+'font';
const LEGACY=/^dompetku-v\d+$/;
const CORE=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// only clean up this site's own old caches, so the dev and stable sites never delete each other's
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith(P)&&k!==V&&k!==FONT)||(LEGACY.test(k)&&!/-dev\//.test(SCOPE))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const isPage=u=>u.pathname===SCOPE||u.pathname===SCOPE+'index.html';
const keyOf=(r,u)=>isPage(u)?SCOPE+'index.html':r;
async function refresh(r,u,opt){const n=await fetch(u.href,opt);if(n.ok){const c=await caches.open(V);await c.put(keyOf(r,u),n.clone())}return n}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(!u.pathname.startsWith(SCOPE)||u.pathname.endsWith('/sw.js'))return;
    // the app asks for a fresh page itself (update check): network first
    if(r.cache==='no-store'||r.cache==='reload'){e.respondWith(refresh(r,u,{cache:'no-store'}).catch(()=>caches.match(keyOf(r,u),{cacheName:V})));return}
    // otherwise open instantly from the phone and refresh the copy in the background
    e.respondWith(caches.match(keyOf(r,u),{cacheName:V}).then(hit=>{
      const net=refresh(r,u,{cache:'no-cache'});
      if(hit){e.waitUntil(net.catch(()=>{}));return hit}
      return net}));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r,{cacheName:FONT}).then(h=>h||fetch(r).then(n=>{const c=n.clone();e.waitUntil(caches.open(FONT).then(x=>x.put(r,c)));return n})));
  }
});
