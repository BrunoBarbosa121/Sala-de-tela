/* Cache do site: guarda a página, a biblioteca das chamadas e os sons para o
   site continuar de pé quando a internet cair. A PÁGINA em si vem SEMPRE da
   rede (senão a versão velha volta do cache e o site "não atualiza"). */
const C='sala-de-tela-v40';
const ARQ=['./','index.html','manifest.json','icon-192.png','icon-512.png','peerjs.min.js',
  'faaah.mp3','sons/faaah.mp3','ayyy-ayyy-ayyy-scream.mp3','Song of Honor - Elden Ring.mp3'];

self.addEventListener('install',e=>{
  /* um arquivo faltando não pode derrubar o resto: guarda um por um */
  e.waitUntil(caches.open(C).then(c=>Promise.all(ARQ.map(u=>c.add(u).catch(()=>{})))));
  self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});

function ehPagina(req,url){
  return req.mode==='navigate'||/text\/html/.test(req.headers.get('accept')||'')||/\.(html|json)$/.test(url.pathname);
}
function ehSom(url){return /\.(mp3|ogg|wav|m4a)$/i.test(url.pathname)}

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;

  /* página: rede primeiro (versão nova sempre vence), cache só se a rede falhar */
  if(ehPagina(e.request,url)){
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
    return;
  }

  /* sons e biblioteca: cache primeiro (não gasta internet à toa e funciona offline) */
  if(ehSom(url)||/\.js$/.test(url.pathname)){
    e.respondWith(
      caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(resp=>{
        if(resp&&resp.ok){const copia=resp.clone();caches.open(C).then(c=>c.put(e.request,copia)).catch(()=>{})}
        return resp;
      }).catch(()=>r))
    );
    return;
  }

  /* resto (ícones etc.): rede com cache de reserva */
  e.respondWith(
    fetch(e.request).then(r=>{
      if(r&&r.ok){const copia=r.clone();caches.open(C).then(c=>c.put(e.request,copia)).catch(()=>{})}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}))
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
