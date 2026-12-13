/* WM-501 • standalone audio transport. No external CSS, dependencies or network calls. */
(() => {
'use strict';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const svg=(body,box='0 0 24 24')=>`<svg viewBox="${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const playlistIcon=svg('<path d="M3 5h17M3 11h10M3 17h7"/><path fill="currentColor" d="M16 14v7l6-3.5z"/>');
const shade=(name,colors,vertical=false)=>`<linearGradient id="${name}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
const logo=`<path d="M-1 0v35q0 8 8 8h2q8 0 8-8V0m0 35q0 8 8 8h2q8 0 8-8V0
 M48 43V16c0-21 32-21 32 0v27M64 24v2
 M93 0v34q0 9 9 9h11
 M124 0v43m29-43v8q0 12-13 12h-16m15 0q14 0 14 13v10
 M166 43V8c0-11 18-11 18 0v35m0-35c0-11 18-11 18 0v35
 M215 43V16c0-21 32-21 32 0v27m-16-19v2
 M260 43V16c0-21 32-21 32 0v27" fill="none" stroke-width="8.2" stroke-linecap="round"/>`;
// The fixed pin stays centered. A single white segment on the rim and three
// broad spokes make both the angle and the direction readable at small sizes.
function spindle(cx){
 return `<div class="bearing" style="left:${cx/6}%">
  <div class="rotor">
   <svg aria-hidden="true" viewBox="-26 -26 52 52">
    <circle r="24.8" fill="#08090b" stroke="#656669" stroke-width="1.1"/>
    <circle r="21.4" fill="#101114" stroke="#38393c" stroke-width="2.8"/>
    ${repeat(3,i=>`<g transform="rotate(${120*i})">
     <path d="M-5 -20 Q-1 -23 5 -20L3 -7H-3Z" fill="${['#ffffff','#bfc1c4','#9fa2a6'][i]}"/>
     <path d="M-1.6 -11V-14H1.6V-11Z" transform="rotate(60)" fill="#a0a2a5"/>
    </g>`)}
    <path d="M-13.8 -16.4 A21.5 21.5 0 0 1 13.8 -16.4" stroke="#fff" stroke-width="5.1" fill="none"/>
    <circle r="10.2" fill="#a4a5a7"/>
    <circle r="7.6" fill="#111215"/>
   </svg>
  </div>
  <span></span>
 </div>`;
}
function face(){
return `<svg class="face" aria-hidden="true" viewBox="0 34 600 380">
<defs>
${shade('plate','f5f6f7 eeeff0 e9eaeb edeeef e8e9ea',true)}
${shade('stamp','a6a8aa c9cbcd 919396 b0b2b4',true)}
${shade('slot','77797c b6b7ba ffffff',true)}
${shade('bezel','323337 191a1d 0b0c0e 1c1d21',true)}
${shade('tape','73767a d1d2d3 bfc0c2',true)}
<g id="word">${logo}</g>
<text id="sony" font-family="Georgia,'Times New Roman',serif" font-size="31" font-weight="bold" stroke-width="1" textLength="126" lengthAdjust="spacingAndGlyphs">SONY</text>
<clipPath id="slotClip"><rect x="73" y="184" width="454" height="48" rx="24"/></clipPath>
</defs>
<rect y="34" width="600" height="380" rx="4" fill="url(#plate)"/>
<path d="M4 35H596" stroke="#fff" stroke-width="1.5"/>
<!-- The lower door and lettering are proportioned to the front-facing reference. -->
<path d="M54 414V354Q54 298 110 298H490Q546 298 546 354V414" fill="#f0f1f2" stroke="#c9cbcd" stroke-width="3"/>
<path d="M56 413V354Q56 300 110 300H490Q544 300 544 354V413" stroke="#fff" stroke-width="3.5" fill="none"/>
<path d="M54 414V354Q54 301 108 299" fill="none" stroke="#bdbfc1" stroke-width="2"/>
<path d="M55 412H545" stroke="#cdced0" stroke-width="2"/>
<g transform="translate(169 339) scale(.9 .84)">
 <use href="#word" stroke="white" transform="translate(-1.2 -1.4)"/>
 <use href="#word" stroke="#87898c" transform="translate(.9 1.15)"/>
 <use href="#word" stroke="url(#stamp)"/>
</g>
<g transform="translate(423 94) scale(1 .91)">
 <use href="#sony" fill="white" stroke="white" transform="translate(-1 -1)"/>
 <use href="#sony" fill="#737578" stroke="#737578" transform="translate(1 1)"/>
 <use href="#sony" fill="url(#stamp)" stroke="url(#stamp)"/>
</g>
<g font-family="Arial, sans-serif" fill="#494b4f">
 <rect x="49" y="74" width="68" height="13" fill="none" stroke="#636568"/>
 <path fill-rule="evenodd" d="M51 76h8v9h-8zM52 77v7a3.5 3.5 0 0 0 0-7m8-1h8v9h-8zm7 1a3.5 3.5 0 0 0 0 7v-7"/>
 <text x="70" y="84.5" font-size="9.3" font-weight="bold" textLength="45" lengthAdjust="spacingAndGlyphs">DOLBY NR</text>
 <text x="124" y="85" font-size="11" letter-spacing=".4">CASSETTE PLAYER WM-501</text>
 <rect x="49" y="95" width="28" height="11.5" fill="#a0a2a4"/>
 <text x="81" y="107" font-family="'Times New Roman',serif" font-size="16" letter-spacing="-.25">AUTO REVERSE</text>
</g>
<g transform="translate(489 111)">${repeat(7,j=>repeat(7,i=>{
 const r=.96+Math.max(0,2.5-Math.abs(i-3.6-j*.25)*.7);
 return `<circle cx="${i*8}" cy="${j*8+.9}" r="${r+.25}" fill="white"/><circle cx="${i*8}" cy="${j*8}" r="${r}" fill="#383a3e"/>`}))}</g>
<rect x="65" y="178" width="470" height="60" rx="30" fill="url(#slot)"/>
<rect x="68" y="181" width="464" height="54" rx="27" fill="url(#bezel)" stroke="#616469"/>
<rect x="73" y="184" width="454" height="48" rx="24" fill="#111216" stroke="#090a0d"/>
<g clip-path="url(#slotClip)">
 <rect x="144" y="193" width="312" height="30" fill="url(#tape)"/>
 ${[187,424].map(cx=>`<circle class="pack" cx="${cx}" cy="208" r="30" fill="#242629" stroke="#111215" stroke-width="2"/>`).join('')}
 <rect x="237" y="195" width="128" height="26" rx="12" fill="#707174" stroke="#e2e3e4" stroke-width="1.4"/>
 <rect x="240" y="197" width="122" height="21" rx="10" fill="url(#bezel)"/>
 ${repeat(21,i=>`<path d="M${251+5*i} 214v-${i%5?5:10}" stroke="#c1c3c5" stroke-width="1.15"/>`)}
 <path class="needle" d="M251 199v17" stroke="white" stroke-width="2.6"/>
 <g font-family="Arial,sans-serif" font-size="15" font-weight="bold" letter-spacing=".6" fill="#dedfe1">
 <text x="95" y="214">REV</text><text x="464" y="214">FWD</text></g>
 <path class="revLed" d="M81 208l8-5v10z"/><path class="fwdLed" d="M519 208l-8-5v10z"/>
</g></svg>
<div class="window" aria-hidden="true">${spindle(187)}${spindle(424)}</div>`;
}
const css=`
:host{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:min(315px,calc(100vw - 36px),105vh);z-index:9999;display:block;container-type:inline-size;font-family:Arial,sans-serif;color:#f7f6f4;--accent:#eee;--dim:#aaa9a8;color-scheme:dark}
:host([expanded]){position:relative;right:auto;bottom:auto;width:min(564px,88vw,75vh);z-index:1}
*{box-sizing:border-box}
button,input{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;border:none;padding:0;background:transparent;margin:0;-webkit-tap-highlight-color:transparent}
button:focus-visible,input:focus-visible{outline:2px solid #fff;outline-offset:4px}
[hidden]{display:none!important}
.device{position:relative;width:100%;aspect-ratio:600/380;user-select:none;-webkit-user-select:none;isolation:isolate}
.face{position:absolute;width:100%;height:100%;inset:0}
.revLed,.fwdLed{fill:#56595c}
.playing .fwdLed,.forward .fwdLed,.rewind .revLed{fill:white}
.window{position:absolute;top:39.473684%;width:100%;height:12.631579%;overflow:hidden;pointer-events:none}
.window:after{content:'';position:absolute;inset:0 12.17%;border-radius:50px;background:linear-gradient(178deg,#ffffff22,transparent 48%,#0001 75%);box-shadow:inset 0 .25cqw .42cqw #0006,inset 0 -.2cqw .3cqw #0006}
.bearing{position:absolute;top:50%;width:8.666667%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#141517}
.bearing span{position:absolute;border-radius:50%;inset:40.5%;background:#ededee;border:.3cqw solid #7d7f80;box-shadow:0 0 0 .3cqw #101113}
.rotor{display:block;width:100%;height:100%;transform-origin:50% 50%;will-change:transform}
.rotor svg{display:block;width:100%;height:100%}
/* Only the ends of the keys protrude above the rectangular face.
   Their transparent hit boxes extend slightly onto the face for touch. */
.keys{position:absolute;left:0;right:0;top:0;height:0}
.key,.mute,.wheel{position:absolute;top:0;left:var(--pos);width:var(--hit,8.8%);height:max(44px,8cqw);transform:translate(-50%,-50%);isolation:isolate}
.key,.mute{--h:3.5cqw;--w:3.9cqw}
.key.rewind{--pos:49.8%}
.key.forward{--pos:58.5%}
.key.play{--pos:67.9%;--w:6.5cqw;--hit:9.7%}
.key.stop{--pos:78.1%;--w:6.5cqw;--hit:10%}
.mute{--pos:35.6%;--h:2.05cqw;--w:2.65cqw;--hit:10%}
.wheel{--pos:12.8%;--hit:21%}
.key:before,.mute:before,.knurl{
 content:'';position:absolute;bottom:50%;left:50%;width:var(--w);height:var(--h);transform:translateX(-50%);
 border-radius:.65cqw .65cqw 0 0;border:1px solid #111214;border-bottom:none;
 background:linear-gradient(90deg,#494b4f,#cbced1 10%,#797d81 18%,#3f4145 26%,#242629 66%,#929497 82%,#f9f9fa 89%,#53555a);
 box-shadow:inset 0 .27cqw #e0e1e3,inset 0 -.34cqw #101113;
 transition:height .12s ease,filter .12s ease;pointer-events:none
}
.key:is(.play,.stop):before{
 background:linear-gradient(90deg,#494b4f,#e0e2e4 7%,#999b9e 14%,#6a6c70 22%,#55575a 68%,#b6b9bc 83%,#f5f6f7 91%,#56585c);
}
.key:active:before,.mute:active:before,.playing .play:before,.forward .forward:before,.rewind .rewind:before,.mute[aria-pressed=true]:before{height:calc(var(--h) * .45)}
.key:focus-visible,.mute:focus-visible,.wheel:focus-within{outline:none}
.key:focus-visible:before,.mute:focus-visible:before,.wheel:focus-within .knurl{outline:2px solid #888;outline-offset:2px}
.key:after,.mute:after,.wheel:after{position:absolute;content:attr(aria-label);left:50%;bottom:calc(50% + 5.2cqw);transform:translateX(-50%);padding:5px 9px;border-radius:4px;background:#101113;color:white;font:13px Arial,sans-serif;white-space:nowrap;pointer-events:none;opacity:0}
.key:focus-visible:after,.mute:focus-visible:after,.wheel:focus-within:after{opacity:1}
@media(hover:hover){
 .key:hover:before,.mute:hover:before,.wheel:hover .knurl{filter:brightness(1.35)}
 .key:hover:after,.mute:hover:after,.wheel:hover:after{opacity:1;transition:opacity .12s .22s}
}
.knurl{width:96%;height:1.64cqw;border-radius:.6cqw .6cqw 0 0;background:repeating-linear-gradient(90deg,#191a1c 0 .52cqw,#929599 .55cqw .85cqw);box-shadow:inset 0 .22cqw #b7b8ba}
.wheel input,.seek input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
.seek:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.mark{position:absolute;left:calc(5% + 90% * var(--v,.5));bottom:50%;height:1.42cqw;width:.65cqw;transform:translateX(-50%);background:white}
.wheel:after{content:attr(data-vol)}
.info{position:relative;display:flex;gap:16px;align-items:center;margin:clamp(22px,6.8cqw,42px) 4px 0}
.cover{width:54px;height:54px;border-radius:6px;overflow:hidden;flex:none;box-shadow:0 3px 8px #0004}
.cover svg{filter:grayscale(1);width:100%;height:100%}
.credit{flex:auto;min-width:0;text-align:left}
.name{display:flex;align-items:center;gap:9px;font-size:18px;font-weight:600;letter-spacing:-.4px}
.title{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.meta{display:block;margin-top:5px;color:var(--dim);font-size:14px}
.eq{height:14px;display:flex;gap:2px;align-items:center;flex:none}
.eq i{width:2px;height:90%;background:var(--accent);transform:scaleY(.46);animation:pulse .53s ease alternate infinite paused}
.eq i:nth-child(2){height:55%;animation-delay:-.45s}.eq i:nth-child(3){height:80%;animation-delay:-.25s}.eq i:nth-child(4){height:70%;animation-delay:-.13s}
.playing .eq i,.forward .eq i,.rewind .eq i{animation-play-state:running}
@keyframes pulse{from{transform:scaleY(.22)}to{transform:scaleY(1.15)}}
.time{color:var(--dim);font:14px ui-monospace,'Courier New',monospace;white-space:nowrap}.time b{font-weight:400;color:#fafafa}
.list{width:30px;height:42px;display:grid;place-items:center;flex:none;color:#d0cfcd}
.list svg{width:23px}
.list:hover,.list[aria-expanded=true]{color:var(--accent)}
.seek{position:relative;margin:8px 5px 0;height:24px;display:flex;align-items:center}
.line{width:100%;height:4px;background:#ffffff32;border-radius:5px}
.filled{height:4px;position:relative;background:var(--accent);width:0;border-radius:4px}
.filled:after{content:'';background:var(--accent);position:absolute;right:-5px;top:-3px;width:10px;height:10px;border-radius:50%}
.seek:hover .filled:after{box-shadow:0 0 0 5px #ffffff30}
.queue{position:absolute;bottom:105%;right:0;width:min(330px,100%);padding:8px;background:#1a1b1c;border:1px solid #fff2;border-radius:12px;box-shadow:0 16px 35px #0008;max-height:min(43vh,280px);overflow:auto;z-index:3}
.options{display:grid;gap:10px;margin:6px 8px 4px;padding:12px 0 4px;border-top:1px solid #ffffff24}
.options label{display:flex;gap:10px;align-items:center;color:#e2e2e2;cursor:pointer;font-size:14px}
.options input{accent-color:#ddd;width:16px;height:16px}
.queue button{display:flex;align-items:center;width:100%;text-align:left;gap:15px;padding:12px 10px;font-size:15px;border-radius:6px}
.queue button span{color:#aaa;font:13px monospace}
.queue button:hover{background:#fff1}
.queue button[aria-current=true]{color:var(--accent)}
.queue strong{font-weight:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:host(:not([expanded])) .info,:host(:not([expanded])) .seek{display:none}

.notice{position:absolute;left:50%;top:64%;transform:translate(-50%,-50%);padding:5px 10px;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:4px;background:#131415f5;color:#fff;font-size:13px;pointer-events:none}
@container(max-width:440px){


.info{gap:10px}.cover{width:42px;height:42px}.time{font-size:12px}.meta{font-size:12px}.name{font-size:16px}.list{width:25px}.eq{display:none}}
@container(max-width:330px){.cover{display:none}}
@media(prefers-reduced-motion:reduce){.eq i{animation:none}}
`;
const clock=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
/* Generate a spring latch, a motor winding up under load, tape hiss, then a hard stop. */
function motorBuffer(ctx,dir){
 const sr=ctx.sampleRate, b=ctx.createBuffer(1,Math.round(sr*.88),sr), y=b.getChannelData(0);
 let phase=0,slow=0,fast=0;
 for(let i=0;i<y.length;i++){
   const t=i/sr, n=Math.random()*2-1;
   slow+=.12*(n-slow);fast+=.53*(n-fast);
   const speed=(1-Math.exp(-18*Math.max(0,t-.048)))*Math.min(1,Math.max(0,(.79-t)*9));
   const rpm=(dir<0?34:39)*speed*(.95+.15*t+.017*Math.sin(67*t)+.006*Math.sin(230*t));
   phase+=rpm*2*Math.PI/sr;
   const whirr=.13*Math.sin(phase*3)+.046*Math.sin(phase*11+.6*Math.sin(phase*2))+.023*Math.sin(phase*27)+.018*Math.sin(phase*39);
   let sample=speed*(whirr+.32*slow+.16*(fast-slow))*(.82+.18*Math.sin(phase));
   for(const at of [0,.029,.746,.792]){
     const u=t-at;
     if(u<0||u>.085)continue;
     const w=at===0||at===.746?1:.58;
     sample+=w*(Math.exp(-150*u)*(.67*n+.23*Math.sin(10400*u))+Math.exp(-61*u)*(.28*Math.sin(1350*u)+.2*Math.sin(2670*u)));
   }
   y[i]=Math.tanh(sample*1.5);
 }
 return b;
}
function motorURL(dir){
 const rate=32000;
 const pcm=motorBuffer({sampleRate:rate,createBuffer(_,n){
  const samples=new Float32Array(n);
  return {getChannelData:()=>samples};
 }},dir).getChannelData(0);
 const bytes=new ArrayBuffer(44+pcm.length*2),data=new DataView(bytes);
 const u32=(i,x)=>data.setUint32(i,x,true),u16=(i,x)=>data.setUint16(i,x,true);
 const tag=(i,x)=>[...x].forEach((c,n)=>data.setUint8(i+n,c.charCodeAt(0)));
 tag(0,'RIFF');u32(4,bytes.byteLength-8);tag(8,'WAVEfmt ');u32(16,16);
 u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
 tag(36,'data');u32(40,pcm.length*2);
 pcm.forEach((x,i)=>data.setInt16(44+i*2,Math.round(x*32767),true));
 return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
}
function cover(index){
 const [a,b,c]=[['#ffd28a','#fa6532','#391b25'],['#dbf0cc','#55afac','#103539'],['#f2b5a5','#7974b9','#23203c']][index%3];
 return `<svg viewBox="0 0 80 80" aria-hidden="true"><defs>${shade('sky',b.slice(1)+' '+a.slice(1),true)}</defs><rect width="80" height="80" fill="url(#sky)"/><circle cx="47" cy="32" r="17" fill="#fff0c3"/><path fill="${c}" opacity=".63" d="M0 44L12 40 18 43 37 35 54 42 72 32 80 31V80H0Z"/><path fill="${c}" d="M0 38L12 42 21 45 27 44 44 52 52 51 72 43 80 40V80H0Z"/><path d="M0 56H80L50 60 66 62 30 66 42 63 8 62 40 60Z" fill="${b}"/><path d="M0 60l27 6 40 3 13-7v18H0Z" fill="#14161e"/><rect width="80" height="80" fill="none"/></svg>`;
}
class Walkman extends HTMLElement{
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  const key=(action,title)=>`<button type="button" class="key ${action}" aria-label="${title}"></button>`;
  root.innerHTML=`<style>${css}</style><div class="player" role="group" aria-label="Walkman WM-501">
   <div class="device">${face()}
    <div class="keys">
     <label class="wheel" data-vol="50%"><span class="knurl"></span><span class="mark"></span><input type="range" min="0" max="100" value="50" aria-label="Volume"></label>
     <button class="mute" aria-label="Mute" aria-pressed="false"></button>
     ${key('rewind','Previous track')}${key('forward','Next track')}${key('play','Play')}${key('stop','Stop')}
    </div>
    <div class="notice" hidden role="status"></div>
   </div>
   <div class="info"><div class="cover"></div><div class="credit" aria-live="polite"><div class="name"><span class="title"></span><span class="eq"><i></i><i></i><i></i><i></i></span></div><span class="meta"></span></div>
    <div class="time"><b>0:00</b> / <span>0:00</span></div>
    <button class="list" title="Playlist" aria-label="Playlist" aria-expanded="false">${playlistIcon}</button>
    <div class="queue" aria-label="Tracks" hidden>
     <div class="tracks"></div>
     <div class="options">
      <label><input type="checkbox" class="autoSound">Winding sound on auto-advance</label>
      <label><input type="checkbox" class="motion">Animate reels</label>
     </div>
    </div>
   </div>
   <div class="seek"><div class="line"><div class="filled"></div></div><input type="range" aria-label="Seek" min="0" max="1000" step="1" value="0"></div>
  </div>`;
  const $=s=>root.querySelector(s);
  this.$=$;
  this.audio=new Audio();
  const a=this.audio;
  this._tracks=[];this.index=0;this.ticket=0;this.speed=0;
  this.rotors=[...root.querySelectorAll('.rotor')];
  this.packs=[...root.querySelectorAll('.pack')];
  this.angles=[-37,88];
  this.angularVelocity=[0,0];
  this.frame=null;
  this.rotors.forEach((r,i)=>r.style.transform='rotate('+this.angles[i]+'deg)');
  this.drawReels=this.drawReels.bind(this);
  $('.motion').checked=true;
  $('.motion').onchange=()=>this.syncReels();

  this.volume=.5;this.muted=false;
  a.volume=.5;a.preload='metadata';
  $('.play').onclick=()=>this.toggle();
  $('.stop').onclick=()=>{this.latch();this.stop()};
  $('.forward').onclick=()=>this.skip(1);
  $('.rewind').onclick=()=>this.skip(-1);
  $('.mute').onclick=()=>{
   if(!this.volume){this.volume=this.lastVolume||.5;this.muted=false}
   else this.muted=!this.muted;
   this.changeVolume();
  };
  $('.wheel input').oninput=e=>{this.volume=+e.target.value/100;this.muted=false;this.changeVolume()};
  $('.wheel').addEventListener('wheel',e=>{
   e.preventDefault();this.volume=Math.max(0,Math.min(1,this.volume-Math.sign(e.deltaY)*.05));
   this.muted=false;this.changeVolume();
  },{passive:false});
  $('.seek input').oninput=e=>{
   if(this.wind||!Number.isFinite(a.duration))return;
   a.currentTime=+e.target.value/1000*a.duration;this.progress();
  };
  $('.list').onclick=()=>this.queue($('.queue').hidden);
  this.outside=e=>{if(!e.composedPath().includes($('.queue'))&&!e.composedPath().includes($('.list')))this.queue(false)};
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){this.queue(false);$('.list').focus()}});
  for (const ev of ['durationchange','timeupdate','loadedmetadata','seeked'])a.addEventListener(ev,()=>this.progress());
  a.onplaying=()=>{if(!this.wind)this.state('playing')};
  a.onpause=()=>{if(!this.wind&&a.paused)this.state('')};
  a.onwaiting=()=>{if(!this.wind)this.state('waiting')};
  a.onended=()=>{if(a.ended&&!this.wind)this.advance()};
  a.onerror=()=>{if(a.error&&!this.wind){this.state('');this.message('Unable to play this track')}};
 }
 get autoSound(){return this.$('.autoSound').checked}
 set autoSound(value){this.$('.autoSound').checked=!!value}
 advance(){
  if(!this._tracks.length||this.wind)return;
  if(this.autoSound){this.skip(1);return}
  this.select((this.index+1)%this._tracks.length);
  this.start();
 }
 connectedCallback(){document.addEventListener('pointerdown',this.outside)}
 disconnectedCallback(){document.removeEventListener('pointerdown',this.outside);this.stop()}
 set tracks(items){
  if(!Array.isArray(items)||!items.length)return;
  this.stop();this._tracks=items.map(t=>typeof t==='string'?{src:t,title:t.split('/').pop()}:t);
  this.$('.tracks').replaceChildren(...this._tracks.map((t,i)=>{
    let btn=document.createElement('button');
    btn.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span><strong></strong>';
    btn.lastChild.textContent=t.title||'Track '+(i+1);
    btn.onclick=()=>{this.queue(false);this.$('.list').focus();if(i===this.index&&!this.wind)this.start();else this.skip(i<this.index?-1:1,i)};
    return btn;
  }));
  this.select(0);
 }
 get tracks(){return this._tracks.slice()}
 select(i){
  const $=this.$, track=this._tracks[i];this.index=i;
  this.audio.src=track.src;
  $('.title').textContent=track.title||'Track '+(i+1);
  $('.title').title=$('.title').textContent;
  $('.meta').textContent=track.artist||'Track '+String(i+1).padStart(2,'0')+' of '+String(this._tracks.length).padStart(2,'0');
  $('.cover').innerHTML=cover(i);
  [...$('.tracks').children].forEach((item,n)=>item.setAttribute('aria-current',n===i));
  this.progress();
  this.dispatchEvent(new CustomEvent('trackchange',{detail:{index:i,track}}));
 }
 queue(open){this.$('.queue').hidden=!open;this.$('.list').setAttribute('aria-expanded',String(open))}
 message(text){
  const box=this.$('.notice');clearTimeout(this.tip);box.textContent=text;box.hidden=!text;
  if(text)this.tip=setTimeout(()=>box.hidden=true,2300);
 }
 unlock(){
  try{
   if(!this.ctx){
    const C=window.AudioContext||window.webkitAudioContext;
    this.ctx=new C();
    this.fx=this.ctx.createGain();this.fx.connect(this.ctx.destination);
    this.fx.gain.value=this.muted?0:this.volume*.94;
    this.buffers={};
   }
   if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
  }catch{}
 }
 changeVolume(){
  const $=this.$,mute=this.muted||!this.volume;
  if(this.volume)this.lastVolume=this.volume;
  this.audio.muted=mute;this.audio.volume=this.volume;
  if(this.wind?.clip){this.wind.clip.muted=mute;this.wind.clip.volume=this.volume*.94}
  if(this.fx)this.fx.gain.setTargetAtTime(mute?0:this.volume*.94,this.ctx.currentTime,.01);
  $('.wheel input').value=Math.round(this.volume*100);
  $('.wheel').style.setProperty('--v',this.volume);
  $('.knurl').style.backgroundPosition=(this.volume*30)+'px 0';
  $('.wheel').dataset.vol=mute?'Muted':Math.round(this.volume*100)+'%';
  $('.mute').setAttribute('aria-pressed',String(mute));
  $('.mute').setAttribute('aria-label',mute?'Unmute':'Mute');
 }
 progress(){
  const a=this.audio,$=this.$,p=Number.isFinite(a.duration)&&a.duration?Math.min(1,a.currentTime/a.duration):0;
  this.fraction=p;
  $('.filled').style.width=p*100+'%';$('.seek input').value=p*1000;
  $('.seek input').setAttribute('aria-valuetext',clock(a.currentTime)+' of '+clock(a.duration));
  $('.time b').textContent=clock(a.currentTime);$('.time span').textContent=clock(a.duration);
  $('.needle').setAttribute('transform','translate('+100*p+' 0)');
  this.syncReels();
 }
 state(mode){
  const $=this.$,active=mode==='playing'||mode==='waiting';
  $('.player').className='player '+mode;
  $('.play').setAttribute('aria-label',this.wind?'Cancel skip':active?'Pause':'Play');
  $('.seek input').disabled=!!this.wind;
  this.speed=mode==='playing'?1:mode==='forward'?4.8:mode==='rewind'?-4.8:0;
  this.syncReels();
 }
 syncReels(){
  const p=this.fraction||0;
  this.packs.forEach((pack,i)=>{
   const radius=Math.sqrt(27**2+(40**2-27**2)*(i?p:1-p));
   pack.setAttribute('r',radius.toFixed(2));
   this.angularVelocity[i]=-250*34/radius;
  });
  if(!this.speed||!this.$('.motion').checked){
   if(this.frame!==null)cancelAnimationFrame(this.frame);
   this.frame=null;
   return;
  }
  if(this.frame===null){
   this.lastFrame=performance.now();
   this.frame=requestAnimationFrame(this.drawReels);
  }
 }
 drawReels(now){
  const seconds=Math.max(0,Math.min((now-this.lastFrame)/1000,.15));
  this.lastFrame=now;
  let speed=this.speed;
  if(this.wind){
   const f=(now-this.wind.time)/880;
   speed*=Math.max(.08,Math.min(1,f*6,(.95-f)*6));
  }
  for(let i=0;i<2;i++){
   this.angles[i]=(this.angles[i]+seconds*speed*this.angularVelocity[i])%360;
   this.rotors[i].style.transform='rotate('+this.angles[i]+'deg)';
  }
  this.frame=requestAnimationFrame(this.drawReels);
 }
 cancel(){
  this.ticket++;
  if(this.wind){
   clearTimeout(this.wind.timer);
   if(this.wind.clip){
    this.wind.clip.onended=null;this.wind.clip.pause();
    URL.revokeObjectURL(this.wind.clip.src);
   }
   if(this.wind.node){this.wind.node.onended=null;this.wind.node.stop();this.wind.node.disconnect()}
   this.wind=null;
  }
  this.message('');
 }
 stop(){
  this.cancel();this.audio.pause();if(this.audio.readyState)this.audio.currentTime=0;
  this.state('');this.progress();
 }
 latch(){
  this.unlock();
  if(!this.fx||this.muted||!this.volume)return;
  const node=this.ctx.createBufferSource();
  node.buffer=this.buffers[1]??=motorBuffer(this.ctx,1);
  node.connect(this.fx);node.start(0,.746,.115);
  node.onended=()=>node.disconnect();
 }
 toggle(){
  this.latch();
  if(this.wind||!this.audio.paused){this.cancel();this.audio.pause();this.state('')}
  else this.start();
 }
 async start(){
  if(!this._tracks.length){this.message('Load music first');return}
  this.unlock();this.message('');
  const t=++this.ticket;
  this.state('waiting');
  try{await this.audio.play()}
  catch(e){if(this.ticket===t){this.state('');this.message(e.name==='NotAllowedError'?'Press play to continue':'Unable to play this track')}}
 }
 skip(dir=1,target){
  const n=this._tracks.length;
  if(!n)return;
  const next=target??(((this.wind?.target??this.index)+dir+n)%n);
  this.cancel();this.unlock();this.audio.pause();
  const ticket=this.ticket;
  const wind=this.wind={target:next,time:performance.now()};
  this.state(dir>0?'forward':'rewind');
  const finish=()=>{
   if(this.ticket!==ticket||this.wind!==wind)return;
   this.cancel();this.select(next);this.start();
  };
  if(this.ctx&&this.fx&&this.ctx.state==='running'){
   const node=wind.node=this.ctx.createBufferSource();
   node.buffer=this.buffers[dir]??=motorBuffer(this.ctx,dir);
   node.connect(this.fx);node.onended=finish;node.start();
  }
  if(!wind.node&&!this.muted&&this.volume){
   // An inactive audio context can occur after a browser suspends a tab.
   // Use a short local WAV clip as a fallback, without needing network access.
   const clip=wind.clip=new Audio(motorURL(dir));
   clip.volume=this.volume*.94;
   clip.onended=finish;
   clip.play().catch(()=>{});
  }
  wind.timer=setTimeout(finish,wind.node||wind.clip?1250:880);
 }
}
if(!customElements.get('wm-501'))customElements.define('wm-501',Walkman);
})();
