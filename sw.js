const C='sala-de-tela-v27';
const ARQ=['./','index.html','manifest.json','icon-192.png','icon-512.png','sons/faaah.mp3','faaah.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ARQ)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
/* pedido da página para jogar fora o cache velho antes de recarregar */
self.addEventListener('message',e=>{
  const d=e.data||{};
  if(d.t==='limpar'){
    e.waitUntil(caches.keys()
      .then(k=>Promise.all(k.map(x=>caches.delete(x))))
      .then(()=>{if(e.ports&&e.ports[0])e.ports[0].postMessage({t:'limpo'})})
      .catch(()=>{if(e.ports&&e.ports[0])e.ports[0].postMessage({t:'limpo'})}));
  }
});
