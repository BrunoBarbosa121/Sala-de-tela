import {JSDOM,VirtualConsole} from 'jsdom';
import fs from 'fs';
import path from 'path';
const ROOT='/home/user/Sala-de-tela';
function nodeAudio(){
  const p=()=>({value:1,setTargetAtTime(){},linearRampToValueAtTime(){},setValueAtTime(){},cancelScheduledValues(){},exponentialRampToValueAtTime(){}});
  const g={connect(){return g},disconnect(){},gain:p(),frequency:p(),Q:{value:1},type:'lowpass',delayTime:p(),
    start(){},stop(){},onended:null,buffer:null,loop:false,playbackRate:{value:1},pan:{value:0},curve:null,
    oversample:'none',channelCount:1,channelCountMode:'max',threshold:p(),knee:p(),ratio:p(),attack:p(),release:p(),
    getByteFrequencyData(){},getFloatFrequencyData(){},getByteTimeDomainData(){},getFloatTimeDomainData(a){if(a&&a.fill)a.fill(0.05)},
    fftSize:32,frequencyBinCount:16,smoothingTimeConstant:.8,parameters:{get:()=>({value:1})},
    stream:{getAudioTracks:()=>[{stop(){},enabled:true,kind:'audio'}],getVideoTracks:()=>[]}};
  return g;
}
/* chamada falsa com peerConnection de mentira: dá para simular queda de rede */
export function criarRede(){
  const servidores=new Map();
  class FakePC{
    constructor(){this.connectionState='connected';this.iceConnectionState='connected';this._l={};
      this._params={encodings:[{}]};this._stats={recv:{bytesReceived:0,framesDecoded:0,packetsLost:0,jitter:0},
        env:{bytesSent:0,framesEncoded:0}};this._w=1280;this._h=720;this.renegociacoes=0}
    addEventListener(t,f){(this._l[t]=this._l[t]||[]).push(f)}
    removeEventListener(t,f){this._l[t]=(this._l[t]||[]).filter(x=>x!==f)}
    _dispara(t){const e={type:t};(this._l[t]||[]).slice().forEach(f=>{try{f(e)}catch(_){}})}
    getSenders(){const pc=this;return [{track:{kind:'video',contentHint:''},
      getParameters:()=>({encodings:[Object.assign({},pc._params.encodings[0])]}),
      setParameters:(p)=>{pc._params=p;return Promise.resolve()}}]}
    async getStats(){
      const m=new Map();
      m.set('i',Object.assign({type:'inbound-rtp',kind:'video',frameWidth:this._w,frameHeight:this._h},this._stats.recv));
      m.set('o',Object.assign({type:'outbound-rtp',kind:'video'},this._stats.env));
      return m;
    }
    enviar(bits){this._stats.env.bytesSent+=bits/8;this._stats.recv.bytesReceived+=bits/8;
      this._stats.recv.framesDecoded+=30;this._stats.env.framesEncoded+=30}
  }
  class DataConn{
    constructor(){this.open=false;this.h={};this.par=null;this.peer=''}
    on(t,fn){this.h[t]=fn;return this}
    send(msg){const d=this.par;if(!this.open||!d)return;
      setTimeout(()=>{try{d.h.data&&d.h.data(JSON.parse(JSON.stringify(msg)))}catch(e){}},0)}
    close(){if(!this.open)return;this.open=false;try{this.h.close&&this.h.close()}catch(e){}
      const p=this.par;if(p&&p.open){p.open=false;try{p.h.close&&p.h.close()}catch(e){}}}
  }
  class Peer{
    constructor(id){
      this.id=id||('p'+Math.random().toString(36).slice(2,10));
      this.open=false;this.destroyed=false;this.disconnected=false;this._h={};
      setTimeout(()=>{if(this.destroyed)return;
        if(servidores.has(this.id)){this._emitir('error',{type:'unavailable-id'});return}
        servidores.set(this.id,this);this.open=true;this._emitir('open')},5);
    }
    _emitir(t,arg){(this._h[t]||[]).forEach(f=>{try{f(arg)}catch(e){}})}
    on(t,fn){if(!this._h[t])this._h[t]=[];this._h[t].push(fn);return this}
    reconnect(){this.disconnected=false}
    destroy(){this.destroyed=true;this.open=false;if(servidores.get(this.id)===this)servidores.delete(this.id)}
    connect(id){
      const eu=this,call=new DataConn(),rec=new DataConn();
      call.par=rec;rec.par=call;call.peer=id;rec.peer=eu.id;
      const alvo=servidores.get(id);
      if(!alvo){setTimeout(()=>eu._emitir('error',{type:'peer-unavailable'}),10);return call}
      setTimeout(()=>{if(eu.destroyed||alvo.destroyed)return;
        alvo._emitir('connection',rec);call.open=true;rec.open=true;
        setTimeout(()=>{try{call.h.open&&call.h.open()}catch(e){}},1);
        setTimeout(()=>{try{rec.h.open&&rec.h.open()}catch(e){}},2)},8);
      return call;
    }
    call(target,stream,meta){
      const meu=new CallFake(meta,stream);
      const alvo=servidores.get(target);
      if(!alvo){setTimeout(()=>this._emitir('error',{type:'peer-unavailable'}),10);return meu}
      const la=new CallFake(meta,stream);
      meu.par=la;la.par=meu;meu.peer=target;la.peer=this.id;
      setTimeout(()=>{alvo._emitir('call',la)},10);
      return meu;
    }
  }
  class CallFake{
    constructor(meta,stream){this.metadata=meta||{};this.open=false;this.h={};this.entrada=stream;this.par=null;
      this.peerConnection=new FakePC()}
    on(t,fn){this.h[t]=fn;return this}
    _fire(t,arg){try{this.h[t]&&this.h[t](arg)}catch(e){}}
    answer(s){this.outra=s;setTimeout(()=>{this._fire('stream',s);if(this.par)this.par._fire('stream',this.entrada)},15)}
    close(){this._fire('close')}
    /* simula: internet caiu e voltou */
    cair(){this.peerConnection.connectionState='disconnected';this.peerConnection.iceConnectionState='disconnected';
      this.peerConnection._dispara('connectionstatechange');this.peerConnection._dispara('iceconnectionstatechange')}
    voltar(){this.peerConnection.connectionState='connected';this.peerConnection.iceConnectionState='connected';
      this.peerConnection._dispara('connectionstatechange');this.peerConnection._dispara('iceconnectionstatechange')}
  }
  return {Peer,servidores,FakePC};
}
export function criarVoz(){
  const falas=[];
  class Utterance{constructor(t){this.text=t;this.lang='';this.rate=1;this.pitch=1;this.volume=1;this.voice=null}}
  const inst={falas,cancelado:0,
    getVoices(){return [{name:'Luciana (pt-BR)',lang:'pt-BR'}]},
    speak(u){falas.push({texto:u.text,lang:u.lang})},cancel(){inst.cancelado++}};
  return {Utterance,inst,falas};
}
function instalarStubs(w,net,voz,opts){
  opts=opts||{};
  class AC{
    constructor(){this.state='running';this.sampleRate=48000;this.currentTime=0;this.destination=nodeAudio()}
    resume(){this.state='running';return Promise.resolve()}
    close(){this.state='closed';return Promise.resolve()}
    suspend(){return Promise.resolve()}
    createGain(){return nodeAudio()}
    createBiquadFilter(){return nodeAudio()}
    createOscillator(){return nodeAudio()}
    createDelay(){return nodeAudio()}
    createAnalyser(){return nodeAudio()}
    createDynamicsCompressor(){return nodeAudio()}
    createPanner(){return nodeAudio()}
    createBufferSource(){return nodeAudio()}
    createConvolver(){return nodeAudio()}
    createMediaStreamSource(){return nodeAudio()}
    createMediaElementSource(){return nodeAudio()}
    createScriptProcessor(){const n=nodeAudio();n.onaudioprocess=null;return n}
    createMediaStreamDestination(){const d=nodeAudio();d.stream=new w.MediaStream([{kind:'audio',stop(){},enabled:true}]);return d}
    createBuffer(ch,len){return {length:len||1,getChannelData:()=>new Float32Array(len||1),numberOfChannels:1,sampleRate:48000}}
    decodeAudioData(){return Promise.resolve({duration:60,length:60*48000,sampleRate:48000,numberOfChannels:1,getChannelData:()=>new Float32Array(1)})}
  }
  w.AudioContext=AC;w.webkitAudioContext=AC;
  w.MediaStream=class{
    constructor(t){this.t=t||[]}
    getTracks(){return this.t.slice()}
    getAudioTracks(){return this.t.filter(x=>x&&x.kind==='audio')}
    getVideoTracks(){return this.t.filter(x=>x&&x.kind==='video')}
    addTrack(t){this.t.push(t)}
    removeTrack(){}
    clone(){return new w.MediaStream(this.t.slice())}
  };
  w.HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
  w.HTMLMediaElement.prototype.pause=function(){};
  w.HTMLMediaElement.prototype.load=function(){};
  w.HTMLMediaElement.prototype.captureStream=function(){return new w.MediaStream([])};
  w.HTMLCanvasElement.prototype.captureStream=function(){return new w.MediaStream([{kind:'video',stop(){},enabled:true}])};
  const ctx2d=()=>{const c={};
    ['fillRect','clearRect','beginPath','arc','fill','stroke','moveTo','lineTo','save','restore','translate','rotate',
     'scale','closePath','fillText','strokeText','drawImage','setTransform','quadraticCurveTo','bezierCurveTo',
     'clip','rect','ellipse','setLineDash','roundRect'].forEach(k=>c[k]=()=>{});
    c.createLinearGradient=()=>({addColorStop(){}});c.createRadialGradient=()=>({addColorStop(){}});
    c.measureText=()=>({width:10});c.canvas={width:900,height:460};return c};
  w.HTMLCanvasElement.prototype.getContext=function(){return ctx2d()};
  w.HTMLCanvasElement.prototype.toDataURL=function(){return ''};
  const telaFake={kind:'video',stop(){},enabled:true,contentHint:'',
    getSettings:()=>({width:1920,height:1080}),applyConstraints:()=>Promise.resolve()};
  w.navigator.mediaDevices={
    getUserMedia:async()=>new w.MediaStream([{kind:'audio',stop(){},enabled:true,label:'mic'}]),
    getDisplayMedia:async()=>new w.MediaStream([telaFake,{kind:'audio',stop(){},enabled:true}])
  };
  w.Peer=net.Peer;w.alert=()=>{};w.confirm=()=>true;w.scrollTo=()=>{};
  if(voz){w.SpeechSynthesisUtterance=voz.Utterance;w.speechSynthesis=voz.inst}
  w.fetch=(url)=>{const u=String(url);
    if(/versao\.json/.test(u))return Promise.resolve({ok:true,json:async()=>({v:opts.versaoRemota||'2026.11.30-24'}),headers:{get:()=>'application/json'},clone(){return this}});
    if(/ipify|ipapi|ipinfo/.test(u)){const ip=(opts.ips&&opts.ips[0])||'203.0.113.77';
      return Promise.resolve({ok:true,json:async()=>({ip}),text:async()=>ip,headers:{get:()=>'application/json'},clone(){return this}})};
    return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(64),headers:{get:()=>'audio/mpeg'},clone(){return this}})};
  try{w.navigator.clipboard={writeText:async()=>{}}}catch(e){}
  w.__erros=[];w.addEventListener('error',e=>w.__erros.push(String(e.message||e)));
}
export function abrir({net,html,voz,versaoRemota,ips}={}){
  const arquivo=html||path.join(ROOT,'index.html');
  const src=fs.readFileSync(arquivo,'utf8');
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(!/Not implemented/.test(e.message))console.log('  [jsdom]',e.message.slice(0,240))});
  const v=voz||criarVoz();
  const dom=new JSDOM(src,{url:'https://exemplo.local/Sala-de-tela/',runScripts:'dangerously',
    pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){instalarStubs(w,net||criarRede(),v,{versaoRemota,ips})}});
  return {w:dom.window,dom,voz:v};
}
export const espera=ms=>new Promise(r=>setTimeout(r,ms));
