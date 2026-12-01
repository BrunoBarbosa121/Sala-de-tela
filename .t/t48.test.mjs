import {abrir,espera,criarRede} from './carregar.mjs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();
const H=abrir({net});await espera(700);
H.w.document.getElementById('nome').value='Dono';
H.w.document.getElementById('btnHost').click();await espera(1800);
const cod=H.w.document.getElementById('codeBig').textContent.trim();
const B=abrir({net,ips:['203.0.113.77']});await espera(400);
for(let i=0;i<26;i++){await espera(250);if(B.w.SDT.salasAbertas().find(x=>x.c===cod))break}
B.w.document.querySelector('#salas .sala-item button').click();await espera(2600);

/* ---- 1) o IP de quem entra chega ao anfitrião ---- */
/* o site busca o IP 2,6 s depois de abrir; o convidado já está na sala */
const antes=H.w.eval('JSON.stringify(Object.values(pessoas).map(function(p){return p.ip||""}))');
let achouIP='';
for(let i=0;i<40;i++){await espera(250);
  achouIP=H.w.eval('(Object.values(pessoas).map(function(p){return p.ip||""}).filter(Boolean)[0])||""');
  if(achouIP)break}
t('o anfitrião recebe o IP de quem entrou ('+achouIP+')',achouIP==='203.0.113.77',antes);
t('o convidado também sabe o próprio IP',B.w.eval('ONL.ip')==='203.0.113.77',B.w.eval('ONL.ip'));

/* ---- 2) mandar o perfil na mão não pode estourar ---- */
let estourou='';
try{H.w.eval('peloNaSalaEnviarIP()')}catch(e){estourou=String(e&&e.message||e)}
try{B.w.eval('peloNaSalaEnviarIP()')}catch(e){estourou+=String(e&&e.message||e)}
t('peloNaSalaEnviarIP() roda sem erro',estourou==='',estourou);

/* ---- 3) desmarcar "mostrar meu IP" para de mandar ---- */
B.w.eval('localStorage.setItem("sdt-ipoff","1")');
t('com "não mostrar" desligado, o perfil vai sem IP',
  B.w.eval('(function(){try{return podeCompartilharIP()===false}catch(e){return false}})()')===true);
let estourou2='';
try{B.w.eval('peloNaSalaEnviarIP()')}catch(e){estourou2=String(e&&e.message||e)}
t('e mesmo assim não estoura',estourou2==='',estourou2);
B.w.eval('localStorage.setItem("sdt-ipoff","0")');

/* ---- 4) a voz que sai leva as interações (mix ligado = faixa refeita) ---- */
B.w.eval('montarSaidaVoz()');await espera(120);
B.w.eval('ligarMixInteracao()');await espera(200);
t('o mix de interações monta',B.w.eval('!!(MIX.dest&&MIX.ativo)'));
B.w.eval('SAIDA.stream=null');
B.w.eval('ligarMixNaVoz()');await espera(200);
t('ligar o mix refaz a faixa de saída (não fica sem voz)',
  B.w.eval('!!(SAIDA.stream&&SAIDA.stream.getAudioTracks().length)'),
  String(B.w.eval('SAIDA.stream')));
t('e não chama função que não existe',!/is not defined/.test(String(B.w.eval('(window.__erros||[]).join(" ")'))));

/* ---- 5) a página abre limpa (o fluxo de IP roda sozinho aos 2,6 s) ---- */
await espera(1500);
const erros=(H.w.__erros||[]).concat(B.w.__erros||[]);
t('nenhum erro na página',erros.length===0,JSON.stringify(erros.slice(0,2)));

console.log(ok+'/'+(ok+falhas.length)+' passaram');
process.exit(falhas.length?1:0);
