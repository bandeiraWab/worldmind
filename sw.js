// rede primeiro, para atualizações aparecerem; cache só quando estiver sem internet
const C='worldmind-v1';
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r.ok){const copy=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,copy)))}
    return r;
  }).catch(()=>caches.match(e.request).then(r=>r||Response.error())));
});

// aviso de versão nova com o app fechado (só app instalado no Android/Chrome)
async function verificar(){
  const t=await(await fetch('index.html',{cache:'no-cache'})).text(),m=t.match(/const VERSAO='([^']+)'/);
  if(!m)return;
  const c=await caches.open('wm-versao'),atual=await(await c.match('v'))?.text(),avisada=await(await c.match('avisada'))?.text();
  if(!atual||m[1]===atual||m[1]===avisada)return;
  await self.registration.showNotification('🔄 WorldMind atualizado',{body:'Toque para abrir a versão nova.',tag:'versao'});
  await c.put('avisada',new Response(m[1]));
}
self.addEventListener('periodicsync',e=>{if(e.tag==='versao')e.waitUntil(verificar())});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():clients.openWindow(self.registration.scope)));
});
