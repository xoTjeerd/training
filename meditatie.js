// tab Meditatie: 1 tot 20 minuten, 3 gongs bij het begin en 2 aan het einde, daarna een score van 1 tot 10
// opslag: een rij per keer onder medi/<id>, met dezelfde wachtrij als de rest van de app
window.Meditatie=({ls,esc,uid,$,put,del,sheet,close,ask,toast,render})=>{
const clean=o=>{if(!o||typeof o.id!=='string'||!(o.ts>0)||!(o.sec>0&&o.sec<=1200))return null;
  return{id:o.id,ts:+o.ts,sec:Math.round(o.sec),plan:Math.min(20,Math.max(1,Math.round(o.plan)||Math.ceil(o.sec/60))),score:Number.isInteger(o.score)&&o.score>=1&&o.score<=10?o.score:null,...(typeof o.note==='string'&&o.note.trim()?{note:o.note.trim().slice(0,500)}:{})}};
const sorted=l=>l.map(clean).filter(Boolean).sort((a,b)=>b.ts-a.ts);
let list=sorted(ls.get('gym.medi',[])||[]),all=false;
let min=Math.min(20,Math.max(1,Math.round(ls.get('gym.medimin',10))||10));
const keep=()=>ls.set('gym.medi',list);
const save=o=>{list=sorted([o,...list.filter(x=>x.id!==o.id)]);keep();put('medi/'+o.id,o)};
const mm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const mins=s=>s%60?mm(s)+' min':s/60+' min';
const tot=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' u'+(m%60?' '+m%60+' min':'')};
const when=ts=>new Date(ts).toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short',...(new Date(ts).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})+' · '+new Date(ts).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
const weekStart=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()};

// ---- geluid: de hele meditatie is een geluidsspoor (aftellen, 3 gongs, stilte, 2 gongs) ----
// iOS zet een webapp stil bij een vergrendeld scherm, maar een spoor dat al speelt loopt door, net als muziek
const RATE=8000,TAIL=15,GAP=5,BEGIN=3,END=2; // hoogste boventoon is 1411 Hz, dus 8000 per seconde is genoeg
let au=null,url=null,offT,syncT=0,one=null;
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}};
// een klankschaal: boventonen die langzaam uitsterven
function tone(){if(one)return one;one=new Float32Array(TAIL*RATE);
  for(const [r,v,d] of [[1,.55,15],[1.006,.4,15],[2.01,.5,12],[2.74,.45,10],[2.755,.3,10],[4.1,.22,6],[5.35,.16,4],[7.2,.08,2]]){const w=2*Math.PI*196*r/RATE,k=Math.log(v/.0001)/(d*RATE),n=Math.min(one.length,d*RATE);
    for(let i=0;i<n;i++)one[i]+=v*Math.exp(-k*i)*Math.sin(w*i)*Math.min(1,i/96)}
  for(let i=1;i<=RATE;i++)one[one.length-i]*=i/RATE;
  return one}
function gongs(n){const g=tone(),x=new Float32Array(((n-1)*GAP+TAIL)*RATE),o=new Int16Array(x.length);let top=0;
  for(let k=0;k<n;k++)for(let i=0;i<g.length;i++)x[k*GAP*RATE+i]+=g[i];
  for(const v of x)top=Math.max(top,Math.abs(v));for(let i=0;i<x.length;i++)o[i]=x[i]/top*30000;return o}
function track(plan){const a=gongs(BEGIN),z=gongs(END),lead=LEAD/1000*RATE,quiet=plan*60*RATE-a.length,len=(lead+a.length+quiet+z.length)*2,h=new DataView(new ArrayBuffer(44));
  const str=(p,t)=>[...t].forEach((c,i)=>h.setUint8(p+i,c.charCodeAt(0)));
  str(0,'RIFF');h.setUint32(4,36+len,true);str(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,RATE,true);h.setUint32(28,RATE*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);str(36,'data');h.setUint32(40,len,true);
  const sec=new Int16Array(RATE),parts=[];for(let q=quiet;q>0;q-=RATE)parts.push(q>=RATE?sec:sec.subarray(0,q));
  return new Blob([h,new Int16Array(lead),a,...parts,z],{type:'audio/wav'})}
const quietNow=()=>{clearTimeout(offT);try{au?.pause()}catch{}session('ambient');try{if(navigator.mediaSession){navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none'}}catch{}};
function load(){clearTimeout(offT);if(!au){au=new Audio();au.preload='auto';au.addEventListener('ended',()=>{if(!run)quietNow()})}
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(track(run.plan));au.src=url}
const spot=()=>(now()-run.t0-run.pt)/1000; // plek in het spoor
function play(){session('playback');try{const at=spot();if(at>1||au.currentTime>1)au.currentTime=at;au.play()?.catch?.(()=>{})}catch{}
  try{const ms=navigator.mediaSession;if(ms){ms.metadata=new MediaMetadata({title:'Meditatie',artist:run.plan+(run.plan===1?' minuut':' minuten'),artwork:[{src:'icons/icon-192.png',sizes:'192x192',type:'image/png'}]});ms.playbackState='playing';
    ms.setActionHandler('play',resume);ms.setActionHandler('pause',pause)}}catch{}}
// gelijk houden met de klok, bijvoorbeeld na een telefoontje
function keepUp(){if(!au||run.paused||Date.now()-syncT<3000)return;syncT=Date.now();if(au.paused){if(!au.ended)play()}else if(au.readyState&&Math.abs(au.currentTime-spot())>1.5)au.currentTime=spot()}

// ---- lopende meditatie: tijden staan op het apparaat, zodat hij blijft kloppen als iOS de app afsluit ----
let run=null,iv=null,wl=null,el=null;
const LEAD=5000;
const now=()=>run.paused||Date.now();
const startAt=()=>run.t0+LEAD+run.pt;
const endAt=()=>startAt()+run.plan*60000;
const store=()=>ls.set('gym.medirun',run);
const wake=()=>{try{if(!wl&&!document.hidden)navigator.wakeLock?.request('screen').then(w=>{if(!run)return w.release();wl=w;w.addEventListener('release',()=>{if(wl===w)wl=null})}).catch(()=>{})}catch{}};
const wakeOff=()=>{const w=wl;wl=null;try{w?.release()?.catch?.(()=>{})}catch{}};
function build(){if(el)return;el=document.createElement('div');el.id='md';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Meditatie');
  el.innerHTML='<div class="mdm"><div class="mdh" id="mdH"></div><div class="mdr"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94"/><circle id="mdC" cx="100" cy="100" r="94" pathLength="100"/></svg><div class="mdt" id="mdT" role="timer"></div></div><div class="mdn" id="mdN"></div></div><div class="mdb"><button class="big" id="mdP"></button><button class="big" id="mdS">Stop</button></div><div id="mdF"></div>';
  document.body.append(el);
  el.addEventListener('pointerdown',()=>{if(run&&!run.paused&&au?.paused)play()});
  $('mdP').onclick=()=>{if(!run)return;run.paused?resume():pause()};$('mdS').onclick=stop}
function open(){build();el.classList.remove('rate');el.classList.add('on');document.body.style.overflow='hidden';clearInterval(iv);iv=setInterval(tick,200);wake();tick()}
function shut(){clearInterval(iv);iv=null;run=null;store();wakeOff();el?.classList.remove('on');document.body.style.overflow=''}
function start(){if(run)return;run={t0:Date.now(),pt:0,paused:null,plan:min};load();run.t0=syncT=Date.now();play();store();open()}
function pause(){if(!run||run.paused||Date.now()<startAt())return;run.paused=Date.now();store();au?.pause();try{navigator.mediaSession.playbackState='paused'}catch{}tick()}
function resume(){if(!run?.paused)return;run.pt+=Date.now()-run.paused;run.paused=null;store();syncT=Date.now();play();wake();tick()}
function tick(){if(!run)return;const n=now(),pre=startAt()-n;if(n<endAt())keepUp();
  $('mdP').style.visibility=pre>0?'hidden':'';$('mdP').textContent=run.paused?'Verder':'Pauze';
  if(pre>0){$('mdH').textContent='Ga rustig zitten';$('mdT').textContent=Math.ceil(pre/1000);$('mdN').textContent=run.plan+(run.plan===1?' minuut':' minuten');$('mdC').style.strokeDasharray='0 100';return}
  const left=endAt()-n;if(left<=0)return finish();
  $('mdH').textContent=run.paused?'Gepauzeerd':'';$('mdT').textContent=mm(Math.ceil(left/1000));$('mdN').textContent=!run.paused&&au?.paused?'Tik op het scherm voor geluid':'';
  $('mdC').style.strokeDasharray=(100-left/(run.plan*600))+' 100'}
function finish(){const late=Date.now()-endAt();
  // het spoor speelt de eindgongs zelf; stond het stil, dan alsnog, maar niet lang na afloop
  if(au?.paused&&!au.ended&&late<60000){try{au.currentTime=(LEAD+run.plan*60000)/1000;au.play()?.catch?.(()=>{})}catch{}}
  const o={id:'m'+run.t0+uid(),ts:run.t0+LEAD,sec:run.plan*60,plan:run.plan,score:null};
  save(o);shut();offT=setTimeout(()=>{if(!run)quietNow()},((END-1)*GAP+TAIL+2)*1000);render();rate(o,true)}
function stop(){if(!run)return;
  const pre=startAt()-now(),s=Math.floor(-pre/1000);
  if(pre>0){shut();quietNow();return}
  pause();
  sheet('Meditatie stoppen?',`<p style="margin:0">Je bent ${mm(s)} van de ${run.plan}:00 minuten bezig geweest.</p><div class="mdq">${s>=60?'<button class="big" data-q="save">Stoppen en opslaan</button>':''}<button class="big tint" data-q="go">Verder mediteren</button><button class="big tint" data-q="drop" style="color:var(--red)">Stoppen zonder opslaan</button></div>`,b=>{
    b.addEventListener('click',ev=>{const q=ev.target.closest('[data-q]')?.dataset.q;if(!q)return;close();if(q==='go')return resume();
      const o={id:'m'+run.t0+uid(),ts:run.t0+LEAD,sec:s,plan:run.plan,score:null};shut();quietNow();if(q==='save'){save(o);render();rate(o,true)}})})}

// score en notitie, op hetzelfde donkere scherm als de meditatie; ook om later iets te wijzigen
function rate(o,fresh){let sc=o.score;build();
  const f=$('mdF');f.innerHTML=`<button class="x" id="mdX" aria-label="Sluiten">&#x2715;</button><h2>${fresh?'Hoe ging het?':'Meditatie'}</h2><p class="meta">${fresh?mins(o.sec)+' gemediteerd':when(o.ts)+' · '+mins(o.sec)}</p>
   <div class="mds" id="mdG" role="group" aria-label="Score van 1 tot 10">${Array.from({length:10},(_,i)=>`<button data-s="${i+1}" aria-label="${i+1}"><i style="height:${10+9*(i+1)}%"></i></button>`).join('')}</div>
   <div class="mdl"><span>Onrustig</span><span>Heel goed</span></div><div class="mdv" id="mdW" aria-live="polite"></div>
   <label for="mdO">Notitie (mag leeg blijven)</label><textarea id="mdO" maxlength="500" rows="3" placeholder="Wat merkte je?"></textarea>
   <div class="mdz"><button class="big" id="mdOk">Opslaan</button>${fresh?'<button class="big tint" id="mdNo">Zonder score</button>':'<button class="big tint" id="mdDel" style="color:var(--red)">Verwijderen</button>'}</div>`;
  const G=$('mdG'),show=()=>{G.querySelectorAll('button').forEach(b=>{const n=+b.dataset.s;b.classList.toggle('on',n<=(sc||0));b.setAttribute('aria-pressed',n===sc)});$('mdW').textContent=sc||'–';$('mdOk').disabled=fresh&&!sc};
  const shutF=()=>{el.classList.remove('on','rate');f.innerHTML='';document.body.style.overflow='';render()};
  const done=(score,msg)=>{const{note:_,...r}=o;save(clean({...r,score,note:$('mdO').value}));shutF();if(msg)toast(msg)};
  $('mdO').value=o.note||'';show();
  // tikken of met je vinger over de balken schuiven
  const at=ev=>{const r=G.getBoundingClientRect();sc=Math.min(10,Math.max(1,Math.ceil((ev.clientX-r.left)/r.width*10)));show()};let drag=false;
  G.onpointerdown=ev=>{drag=true;try{G.setPointerCapture(ev.pointerId)}catch{}at(ev)};G.onpointermove=ev=>{if(drag)at(ev)};G.onpointerup=G.onpointercancel=()=>{drag=false};
  G.onclick=ev=>{const b=ev.target.closest('[data-s]');if(b&&!ev.detail){sc=+b.dataset.s;show()}}; // toetsenbord en VoiceOver
  $('mdOk').onclick=()=>done(sc,'Opgeslagen');
  // bij een nieuwe meditatie blijft een getypte notitie altijd bewaard
  $('mdX').onclick=()=>fresh?done(null,$('mdO').value.trim()?'Notitie opgeslagen':''):shutF();
  if(fresh)$('mdNo').onclick=$('mdX').onclick;
  else $('mdDel').onclick=()=>ask('Meditatie verwijderen?',when(o.ts)+', '+mins(o.sec)+'.','Verwijder',()=>{list=list.filter(x=>x.id!==o.id);keep();del('medi/'+o.id);shutF();toast('Verwijderd')});
  el.classList.add('on','rate');el.scrollTop=0;document.body.style.overflow='hidden'}

function draw(m){
  const w=list.filter(x=>x.ts>=weekStart()),sum=l=>l.reduce((a,x)=>a+x.sec,0),sc=list.filter(x=>x.score),avg=sc.length?(sc.reduce((a,x)=>a+x.score,0)/sc.length).toFixed(1).replace('.',','):'–';
  const shown=all?list:list.slice(0,20);
  $('navL').innerHTML='';$('navT').textContent='';
  m.innerHTML=`<h1>Meditatie</h1><p class="sub">${w.length?`Deze week ${w.length} keer, ${tot(sum(w))}`:'Deze week nog niet gemediteerd'}</p>
   <div class="hero mdc"><div class="mdp"><button data-a="mdmin" data-n="-1" aria-label="Minuut minder">&#8722;</button><div><b id="mdV">${min}</b><span id="mdU">${min===1?'minuut':'minuten'}</span></div><button data-a="mdmin" data-n="1" aria-label="Minuut meer">+</button></div>
    <input type="range" id="mdI" min="1" max="20" step="1" value="${min}" aria-label="Aantal minuten"><div class="mdl"><span>1</span><span>20</span></div>
    <button class="big" data-a="mdgo" style="margin-top:14px">Start</button></div>
   <div class="mdst"><div><b>${list.length}</b><small>keer</small></div><div><b>${tot(sum(list))}</b><small>totaal</small></div><div><b>${avg}</b><small>gem. score</small></div></div>
   <p class="hd">Geschiedenis</p><div class="group">${shown.map(x=>`<button class="rowb" data-a="mdopen" data-id="${x.id.replace(/[^\w-]/g,'')}"><span class="lbl">${mins(x.sec)}<small>${when(x.ts)}</small>${x.note?`<small class="mdo">${esc(x.note)}</small>`:''}</span>${x.score?`<span class="mdx" aria-label="Score ${x.score}">${x.score}</span>`:'<span class="meta">Geen score</span>'}<span class="chev">&#8250;</span></button>`).join('')||'<p class="empty" style="padding:16px">Nog geen meditaties.</p>'}</div>
   ${list.length>shown.length?'<button class="big tint" data-a="mdall" style="margin-top:12px">Toon alles</button>':''}`;
  $('mdI').oninput=ev=>setMin(+ev.target.value)}
function setMin(n){min=Math.min(20,Math.max(1,n));ls.set('gym.medimin',min);$('mdV').textContent=min;$('mdU').textContent=min===1?'minuut':'minuten';if(+$('mdI').value!==min)$('mdI').value=min}
function click(a,t){
  if(a==='mdmin'){setMin(min+ +t.dataset.n);return true}
  if(a==='mdgo'){start();return true}
  if(a==='mdall'){all=true;render();return true}
  if(a==='mdopen'){const o=list.find(x=>x.id===t.dataset.id);if(o)rate(o,false);return true}
  return false}
document.addEventListener('visibilitychange',()=>{if(!run||document.hidden)return;wake();
  syncT=0;tick()});
function pull(rows,pending){const L=[];
  for(const r of rows)if(r.k.startsWith('medi/')&&!(r.k in pending))L.push(r.v);
  for(const k in pending)if(k.startsWith('medi/')&&!pending[k]?.__del)L.push(pending[k]);
  list=sorted(L);keep()}
const dump=()=>list;
const restore=d=>{for(const o of sorted(Array.isArray(d)?d:[]))if(!list.some(x=>x.id===o.id))save(o)};
// app opnieuw geopend tijdens een meditatie: verdergaan, of afronden als de tijd intussen voorbij is
function revive(){const r=ls.get('gym.medirun',null);if(run||!r)return;
  if(!(r.t0>0&&r.t0<=Date.now()&&r.pt>=0&&r.plan>=1&&r.plan<=20)||Date.now()-r.t0>6*36e5)return ls.set('gym.medirun',null);
  run=r;if(now()<endAt()){load();if(!run.paused)play()}open()}
// voor het beginscherm: hoeveel deze week
const week=()=>tot(list.filter(x=>x.ts>=weekStart()).reduce((a,x)=>a+x.sec,0));
return{draw,click,pull,dump,restore,revive,week};
};
