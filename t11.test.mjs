import {abrir,espera} from './carregar.mjs';
import {criarRede} from './net.mjs';
let ok=0,falhas=[];
const t=(n,c)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n)}};
const net=criarRede();

/* anfitrião abre sala (mesmo SOZINHO) */
const H=abrir({net});await espera(200);
H.w.document.getElementById('btnHost').click();await espera(900);
const cod=(H.w.document.getElementById('codeBig').textContent||'').trim();
t('o anfitrião criou a sala',/^[A-Z0-9]{6}$/.test(cod));
t('a sala tem porta fixa no ar',H.w.eval(`!!(lobby.porta&&lobby.porta.peer)`));

/* outro aparelho, sem digitar nada, precisa achar essa sala */
const B=abrir({net});await espera(200);
let achou=null;
for(let i=0;i<80;i++){await espera(250);
  const l=B.w.SDT.salasAbertas();
  const alvo=l.find(x=>x.c===cod);
  if(alvo){achou=alvo;break}
}
t('a sala aparece na lista do outro aparelho',!!achou);
t('aparece mesmo com o anfitrião sozinho',!!achou&&achou.k<=1);
t('a busca é pelo vizinho de código (sem digitar nada)',B.w.eval('lobby.lista.length')>0);
t('a sala fica marcada como viva por 3 min',B.w.eval('LED.VIDA')===180000);

/* some? só depois de 3 min. Aqui basta checar que não expira em poucos segundos */
const aindaTem=async(ms)=>{const fim=Date.now()+ms;while(Date.now()<fim){await espera(500);
  if(!B.w.SDT.salasAbertas().some(x=>x.c===cod))return false}return true};
t('não desaparece em 5 s',await aindaTem(5000));
t('sem erros no anfitrião',H.erros.length===0);
t('sem erros no espectador',B.erros.length===0);
console.log('\n=== RESULTADO: '+ok+' passaram, '+falhas.length+' falharam ===');
if(H.erros.length)console.log('H',H.erros.slice(0,2));
if(B.erros.length)console.log('B',B.erros.slice(0,2));
process.exit(falhas.length?1:0);
