import {abrir,espera,criarRede} from './carregar.mjs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();
const H=abrir({net});await espera(700);
H.w.document.getElementById('btnHost').click();await espera(1700);
const cod=H.w.document.getElementById('codeBig').textContent.trim();
const B=abrir({net});await espera(400);
for(let i=0;i<26;i++){await espera(250);if(B.w.SDT.salasAbertas().find(x=>x.c===cod))break}
B.w.document.querySelector('#salas .sala-item button').click();await espera(2600);

/* ---- queda de internet do CONVIDADO (quem assiste) ---- */
B.w.eval('marcarAdmin()');await espera(200);
/* descobre a chamada da tela que o convidado recebe */
const temCall=B.w.eval('Object.keys(EMISSOR_POR_PEER).length>0||Object.keys(SOU_EMISSOR).length>0');
t('o bitrate do pedido também fica guardado no lado de quem assiste',B.w.eval('Object.values(BITRATE).some(function(v){return v===6000})')===true,JSON.stringify(B.w.eval('BITRATE')));
t('o convidado tem a chamada da tela do anfitrião',temCall===true);
/* ele pediu nitidez ao entrar */
t('o convidado pediu nitidez ao conectar',B.w.eval('Object.keys(qualDesejada).length>0')===true);
/* anfitrião guardou o bitrate pedido */
t('o anfitrião guardou o bitrate',Object.keys(H.w.eval('BITRATE')).length>0,
  JSON.stringify(H.w.eval('BITRATE')));
/* simula renegociação (o WebRTC esquece as params) */
H.w.eval('callsHost.forEach(function(c){c.peerConnection._params={encodings:[{}]}})');
H.w.eval('reaplicarQualidadeTudo("teste do convidado")');await espera(300);
const voltou=H.w.eval('callsHost.map(function(c){return c.peerConnection._params.encodings[0].maxBitrate||0})');
t('o anfitrião reaplicou para todos os convidados',voltou.every(v=>v>0),JSON.stringify(voltou));
/* o convidado detecta a queda e volta, sem sair da sala */
const caiu=B.w.eval('(function(){var c=EMISSOR_POR_PEER.host||Object.keys(SOU_EMISSOR).map(function(k){return SOU_EMISSOR[k]})[0]||Object.keys(EMISSOR_POR_PEER).map(function(k){return EMISSOR_POR_PEER[k]})[0];if(!c)return "sem";c.cair();return c.peerConnection.connectionState})()');
t('a chamada do convidado pode cair no teste ('+caiu+')',caiu==='disconnected'||caiu==='sem');
await espera(300);
const voltou2=B.w.eval('(function(){var c=EMISSOR_POR_PEER.host||Object.keys(SOU_EMISSOR).map(function(k){return SOU_EMISSOR[k]})[0]||Object.keys(EMISSOR_POR_PEER).map(function(k){return EMISSOR_POR_PEER[k]})[0];if(!c)return "sem";c.voltar();return c.peerConnection.connectionState})()');
await espera(1600);
t('depois da volta, ele continua na sala',B.w.eval('naSala')===true);
t('e a sala não foi fechada',H.w.eval('naSala')===true);
/* o convidado reenviou o pedido de nitidez (o anfitrião recebeu) */
H.w.eval('callsHost.forEach(function(c){c.peerConnection._params={encodings:[{}]}})');
await espera(5000);
const voltou3=H.w.eval('callsHost.map(function(c){return c.peerConnection._params.encodings[0].maxBitrate||0})');
t('o pedido de nitidez foi refeito depois da queda',voltou3.every(v=>v>0),JSON.stringify(voltou3));
/* o site continua funcionando normalmente */
B.w.eval('tocarHonraSala()');await espera(400);
t('o resto do site segue de pé',H.w.eval('HONRA.ultima')>0);
t('sem erro nos dois',(H.w.__erros||[]).length===0&&(B.w.__erros||[]).length===0,
  JSON.stringify((H.w.__erros||[]).concat(B.w.__erros||[]).slice(0,2)));
console.log(ok+'/'+(ok+falhas.length)+' passaram');
process.exit(falhas.length?1:0);
