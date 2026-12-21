const CACHE='music-stand-v2';
const FILES=['./','./index.html','./lib/pdf.min.js','./lib/pdf.worker.min.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const WAIT=3000; // on a weak signal, open the saved copy after this long
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
// only this app's own old caches: beta/ keeps its own
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^music-stand-v\d+$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  if(r.mode==='navigate'){
    const home=new URL('./',self.registration.scope).href,url=r.url.split(/[?#]/)[0];
    if(url!==home&&url!==home+'index.html')return;
    // newest page first; it is saved even if it arrives after the saved copy has opened, ready for next time
    const net=(async()=>{const res=await fetch(r);if(res.ok)try{const c=await caches.open(CACHE);await c.put('./index.html',res.clone())}catch(err){}return res})();
    e.waitUntil(net.catch(()=>{}));
    e.respondWith((async()=>{
      const saved=await caches.match('./index.html',{cacheName:CACHE});if(!saved)return net;
      const got=await Promise.race([net.catch(()=>null),new Promise(f=>setTimeout(f,WAIT,null))]);
      return got&&got.status<500?got:saved;
    })());
    return;
  }
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;
    try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch(err){return Response.error()}
  })());
});
