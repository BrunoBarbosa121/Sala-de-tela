import {abrir,espera,criarRede} from './carregar.mjs';
import fs from 'fs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();

/* ============ ANFITRIÃO NO CELULAR (sem getDisplayMedia) ============ */
const H=abrir({net});await espera(700);
/* iPhone/Android: a função simplesmente não existe no navegador */
H.w.navigator.mediaDevices.getDisplayMedia=undefined;
H.w.document.getElementById('nome').value='Celular';
H.w.document.getElementById('btnHost').click();await espera(2000);
const cod=(H.w.document.getElementById('codeBig').textContent||'').trim();
t('celular cria a sala mesmo sem compartilhar tela',/^[A-Z0-9]{6}$/.test(cod),cod);
t('a sala ficou aberta no aparelho',H.w.eval('naSala')===true);
t('o site marcou o anfitrião sem tela',H.w.eval('HOST_SEM_TELA')===true);
t('o <video> preto some para quem não transmite',H.w.document.getElementById('video').style.display==='none');
t('qualidade de transmissão sai da frente',H.w.document.getElementById('qualSalaBox').hidden===true);
const bt=H.w.document.getElementById('btnTela');
t('botão de tela aparece explicado',bt.hidden===false&&/computador/.test(bt.textContent),bt.textContent);
t('o mural anuncia "só voz" (não finge 1080p)',H.w.eval('dadosSala().q')==='📱 só voz',String(H.w.eval('dadosSala()&&dadosSala().q')));
t('o aviso diz que a sala é pelo celular',/celular/.test(H.w.document.getElementById('status').textContent),
  H.w.document.getElementById('status').textContent);

/* ============ CONVIDADO ENTRA NA SALA DO CELULAR ============ */
const B=abrir({net});await espera(400);
B.w.document.getElementById('codigo').value=cod;
B.w.document.getElementById('btnJoin').click();await espera(3000);
t('o convidado entrou na sala do celular',B.w.eval('naSala')===true);
t('o convidado recebe o aviso "sem compartilhar tela"',
  /sem compartilhar tela/.test(B.w.document.getElementById('status').textContent),
  B.w.document.getElementById('status').textContent);
t('o convidado não fica com o retângulo preto do vídeo',B.w.document.getElementById('video').style.display==='none');

/* ============ ganchos de CSS/JS do celular presentes no arquivo ============ */
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
t('sem rolagem sideways (overflow-x clip)',/overflow-x:clip/.test(html));
t('slider arrastável com o dedo (touch-action none)',/\.barra\{touch-action:none\}/.test(html));
t('grade de extras não estoura em 280px',/minmax\(min\(260px,100%\),1fr\)/.test(html));
t('tela não apaga sozinha na sala (wake lock)',/wakeLock/.test(html));
t('alerta de app embutido (WhatsApp/Instagram)',/FBAN/.test(html)&&/Abrir no navegador/.test(html));
t('CDN do PeerJS com segunda opção',/unpkg\.com\/peerjs/.test(html));

t('sem erros no anfitrião de celular',(H.w.__erros||[]).length===0,JSON.stringify((H.w.__erros||[]).slice(0,2)));
t('sem erros no convidado',(B.w.__erros||[]).length===0,JSON.stringify((B.w.__erros||[]).slice(0,2)));
console.log('\n=== RESULTADO: '+ok+' passaram, '+falhas.length+' falharam ===');
process.exit(falhas.length?1:0);
