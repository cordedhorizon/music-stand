const CACHE='music-stand-v2';
const FILES=['./','./index.html','./lib/pdf.min.js','./lib/pdf.worker.min.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==='navigate'){
      const home=new URL('./',self.registration.scope).href,isHome=r.url.split(/[?#]/)[0]===home||r.url.split(/[?#]/)[0]===home+'index.html';
      try{const res=await fetch(r);if(res.ok&&isHome)c.put('./index.html',res.clone());return res}catch(err){return (isHome&&await c.match('./index.html'))||Response.error()}
    }
    const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;
    try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch(err){return Response.error()}
  })());
});
