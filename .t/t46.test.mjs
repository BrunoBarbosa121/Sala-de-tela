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

/* ---- VISTORIA DA TELA (dono) ---- */
H.w.eval('marcarAdmin()');await espera(400);
H.w.eval('alternarZonaAdmin(true)');await espera(400);
const d=H.w.document;
const box=d.getElementById('diagTela');
t('a vistoria aparece na caixa do admin',!!box,box&&box.textContent);
t('versão 2026.11.30-25',H.w.SDT.versao==='2026.11.30-25');
/* gera tráfego no fake e mede */
H.w.eval('(function(){var c=callsHost[0],n=0;var t=setInterval(function(){c.peerConnection.enviar(9000000);if(++n>8)clearInterval(t)},120)})()');
await espera(1300);
const r=await H.w.eval('vistoriarTela()');
t('a medição traz dados',!!r&&r.ok===true,JSON.stringify(r&&r.linhas&&r.linhas.slice(0,4)));
const linhas=(r&&r.linhas||[]).map(x=>x[0]);
t('mostra resolução, bitrate, fps e perda',
  linhas.includes('resolução')&&linhas.includes('recebendo')&&linhas.includes('quadros')&&linhas.includes('perda'),linhas.join(','));
t('mostra o estado da conexão',linhas.includes('conexão')&&r.estado==='connected',r.estado);
const resol=(r.linhas.find(x=>x[0]==='resolução')||[])[1];
t('a resolução medida faz sentido ('+resol+')',/1280×720|1920×1080|—/.test(resol));
const kbps=(r.linhas.find(x=>x[0]==='enviando')||[])[1];
t('mede o bitrate real ('+kbps+')',/kbps/.test(kbps));
t('a tela do admin mostra os itens',/resolução|conexão/i.test(box.textContent),box.textContent.slice(0,120));
/* botões da vistoria */
const medir=d.getElementById('diagAgora'), consertar=d.getElementById('diagConsertar');
t('tem botão de medir agora',!!medir&&typeof medir.onclick==='function');
t('tem botão de reaplicar',!!consertar&&typeof consertar.onclick==='function');
H.w.eval('callsHost[0].peerConnection._params={encodings:[{}]}');
consertar.click();await espera(400);
t('"Reaplicar qualidade" funciona',H.w.eval('callsHost[0].peerConnection._params.encodings[0].maxBitrate')>0);
const n0=(H.w.__erros||[]).length;
medir.click();await espera(600);
t('"Medir agora" não quebra',(H.w.__erros||[]).slice(n0).length===0,(H.w.__erros||[]).slice(n0)[0]);
/* a vistoria roda sozinha a cada 3 s com admin */
const antes=H.w.eval('DIAG.quando');
await espera(3600);
t('a vistoria se atualiza sozinha',H.w.eval('DIAG.quando')>antes);
/* sem admin, para de medir */
H.w.eval('desligarAdmin(false)');await espera(3400);
const q1=H.w.eval('DIAG.quando');
await espera(3400);
t('sem admin, ninguém mede',H.w.eval('DIAG.quando')===q1);
t('sem erro nos dois',(H.w.__erros||[]).length===0&&(B.w.__erros||[]).length===0,
  JSON.stringify((H.w.__erros||[]).concat(B.w.__erros||[]).slice(0,2)));
console.log(ok+'/'+(ok+falhas.length)+' passaram');
process.exit(falhas.length?1:0);
