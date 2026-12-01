import {abrir,espera,criarRede} from './carregar.mjs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();
const H=abrir({net});await espera(700);
H.w.document.getElementById('nome').value='Dono';
H.w.document.getElementById('btnHost').click();await espera(1800);
const cod=(H.w.document.getElementById('codeBig').textContent||'').trim();
const B=abrir({net});await espera(400);
for(let i=0;i<26;i++){await espera(250);if(B.w.SDT.salasAbertas().find(x=>x.c===cod))break}
B.w.document.querySelector('#salas .sala-item button').click();await espera(2600);
t('os dois na sala',H.w.eval('naSala')&&B.w.eval('naSala'));

/* 1) o bitrate pedido fica guardado e é reaplicado */
const callH=H.w.eval('callsHost[0]');
t('o anfitrião tem chamada de tela',!!callH);
H.w.eval('limitarBitrate(callsHost[0],6000,0)');await espera(300);
t('bitrate guardado',H.w.eval('BITRATE[callsHost[0]]')===6000,String(H.w.eval('BITRATE[callsHost[0]]')));
t('aplicou no sender',H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')===6000000,
  String(H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')));
/* simula a renegociação do WebRTC zerando as params */
H.w.eval('callsHost[0].peerConnection._params={encodings:[{}]}');
H.w.eval('reaplicarQualidadeTudo("teste")');await espera(200);
t('depois da queda, o bitrate volta sozinho',
  H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')===6000000,
  String(H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')));

/* 2) queda/volta de conexão dispara o reforço automático */
const quedasAntes=H.w.eval('MOEDA.quedas');
H.w.eval('callsHost[0].cair()');await espera(150);
t('a queda é contada',H.w.eval('MOEDA.quedas')>quedasAntes);
H.w.eval('callsHost[0].peerConnection._params={encodings:[{}]}');
H.w.eval('callsHost[0].voltar()');await espera(1800);
t('a volta reaplica a qualidade',H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')===6000000,
  String(H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')));
/* 3) evento "online" do navegador também reaplica */
H.w.eval('callsHost[0].peerConnection._params={encodings:[{}]}');
H.w.dispatchEvent(new H.w.Event('online'));await espera(1900);
t('quando o navegador volta online, reaplica',H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')===6000000);
/* 4) recebo o pedido de nitidez e a lista mostra o novo valor */
H.w.eval('aplicarPedidoQualidade({t:"qual",nome:"*",kbps:9000})');await espera(200);
t('pedido de nitidez aplica 9 Mbps',H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')===9000000);
t('sem erro nos dois',(H.w.__erros||[]).length===0&&(B.w.__erros||[]).length===0,
  JSON.stringify((H.w.__erros||[]).concat(B.w.__erros||[]).slice(0,2)));
console.log(ok+'/'+(ok+falhas.length)+' passaram');
process.exit(falhas.length?1:0);
