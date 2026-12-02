import {abrir,espera,criarRede} from './carregar.mjs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();
const H=abrir({net});await espera(700);
const d=H.w.document;
/* ---- o que o celular precisa ---- */
const vp=d.querySelector('meta[name=viewport]').content;
t('viewport cobre a área segura (notch)',/viewport-fit=cover/.test(vp),vp);
t('campo não faz o iPhone dar zoom (16px no CSS)',/@media\(max-width:700px\).*?input,select,textarea\{font-size:16px/s.test(d.querySelector('style').textContent));
t('alvos de toque de 44px',/min-height:44px/.test(d.querySelector('style').textContent));
t('área segura do iPhone usada no layout',/env\(safe-area-inset-bottom\)/.test(d.querySelector('style').textContent));
t('modo app no iOS declarado',!!d.querySelector('meta[name=apple-mobile-web-app-capable]'));
t('sala rolada até o vídeo ao entrar (função existe)',/scrollIntoView\(\{block:'start'/.test(d.documentElement.outerHTML));
t('o HUD do admin é preso pelo tamanho real',/hud.offsetWidth/.test(d.documentElement.outerHTML));
t('tela cheia cai para o <video> quando o cartão não deixa',/webkitEnterFullscreen/.test(d.documentElement.outerHTML));
t('versão nova publicada','2026.11.30-25'===H.w.SDT.versao);
/* celular estreito: a chamada nasce recolhida */
Object.defineProperty(H.w,'innerWidth',{value:390,configurable:true});
H.w.matchMedia=(q)=>({matches:/max-width:700px/.test(q),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
const H2=abrir({net:criarRede()});await espera(500);
Object.defineProperty(H2.w,'innerWidth',{value:390,configurable:true});
H2.w.matchMedia=(q)=>({matches:/max-width:700px/.test(q),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
H2.w.eval('CFG.min=TELA_ESTREITA();aplicarChamada()');
t('no celular a chamada nasce recolhida',H2.w.eval('CFG.min && document.getElementById("chamada").classList.contains("min")')===true);
/* e a tecla "/" continua abrindo a IA sem quebrar no toque */
t('nada quebrou ao carregar',(H.w.__erros||[]).length===0&&(H2.w.__erros||[]).length===0,
  JSON.stringify((H.w.__erros||[]).concat(H2.w.__erros||[]).slice(0,3)));
console.log(ok+'/'+(ok+falhas.length)+' passaram');
process.exit(falhas.length?1:0);
