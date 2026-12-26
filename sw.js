// rede primeiro, para atualizações aparecerem; cache só quando estiver sem internet
const C='worldmind-v1';
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r.ok){const copy=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,copy)))}
    return r;
  }).catch(()=>caches.match(e.request).then(r=>r||Response.error())));
});
