import {abrir,espera,criarRede} from './carregar.mjs';
import fs from 'fs';
let ok=0,falhas=[];
const t=(n,c,ex)=>{if(c)ok++;else{falhas.push(n);console.log('  FALHOU',n,ex||'')}};
const net=criarRede();
const H=abrir({net});await espera(700);
const d=H.w.document;

/* ---- a tela de busca de salas não tem mais botão de IA ---- */
t('sem botão de IA na tela de busca de salas',d.getElementById('btnIA')===null);
t('nada de IA dentro do painel inicial',!d.querySelector('#inicio button') ||
  ![...d.querySelectorAll('#inicio button')].some(b=>b.id==='btnIA'));
t('Atualizar e “mostrar a minha” continuam na busca',
  !!d.getElementById('btnSalas')&&!!d.getElementById('chkLobby'));

/* ---- a IA mora dentro da sala, na barra da chamada ---- */
const bIA=d.getElementById('btnIAChamada');
t('botão 🤖 existe na barra da chamada',!!bIA&&bIA.closest('#chBar')!==null);

/* ---- CSS do mobile (rodada 2) ---- */
const css=d.querySelector('style').textContent;
t('toque sem atraso de zoom duplo',css.includes('touch-action:manipulation'));
t('botão Entrar da lista vira faixa inteira no celular',css.includes('.sala-item button{flex:1 1 100%;width:100%}'));
t('chamada aberta não come a tela toda',css.includes('#chamada{max-height:52dvh}'));
t('sem parágrafo de apresentação em tela pequena',css.includes('p.sub{display:none}'));
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
t('áudio destrava no toque de entrar/criar',html.includes("ctx.resume().catch"));
t('teclado do celular com ir/enviar',html.includes('enterkeyhint="go"')&&html.includes('enterkeyhint="send"'));
t('versão 2026.12.26-2',H.w.SDT.versao==='2026.12.26-2',H.w.SDT.versao);

/* ---- fluxo completo no celular: cria sala (sem tela) e abre a IA ---- */
H.w.navigator.mediaDevices.getDisplayMedia=undefined;
d.getElementById('nome').value='Celular';
d.getElementById('btnHost').click();await espera(2000);
const cod=(d.getElementById('codeBig').textContent||'').trim();
t('celular cria a sala',/^[A-Z0-9]{6}$/.test(cod),cod);
bIA.click();await espera(600);
t('o 🤖 da chamada abre a IA dentro da sala',d.getElementById('iaChat').classList.contains('on'));
t('sem erros',(H.w.__erros||[]).length===0,JSON.stringify((H.w.__erros||[]).slice(0,2)));
console.log('\n=== RESULTADO: '+ok+' passaram, '+falhas.length+' falharam ===');
process.exit(falhas.length?1:0);
