const C='sala-de-tela-v37';
const ARQ=['./','index.html','manifest.json','icon-192.png','icon-512.png','sons/faaah.mp3','faaah.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ARQ)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))) });
/* A PÁGINA VEM SEMPRE DA REDE. O cache é só a rede de segurança quando a
   internet cai. Antes, uma resposta velha guardada aqui podia vencer e o site
   antigo (com aquele teste automático barulhento) reaparecia após atualizar. */
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  e.respondWith(
    fetch(e.request,{cache:'no-store'}).then(r=>{
      try{
        const ct=r.headers.get('content-type')||'';
        if(r&&r.ok&&/text\/html|application\/json|text\/css|javascript/.test(ct)){
          const copia=r.clone();
          caches.open(C).then(c=>c.put(e.request,copia)).catch(()=>{});
        }
      }catch(_){}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./')))
  );
});
/* o service worker novo assume na hora (sem esperar fechar todas as abas) */
self.addEventListener('message',e=>{
  const d=e.data||{};
  if(d.t==='assumir'){try{self.skipWaiting()}catch(_){}}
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
