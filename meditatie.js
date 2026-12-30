// tab Meditatie: 1 tot 20 minuten, gong bij begin en einde, daarna een score van 1 tot 10
// opslag: een rij per keer onder medi/<id>, met dezelfde wachtrij als de rest van de app
window.Meditatie=({ls,uid,$,put,del,sheet,close,ask,toast,render})=>{
const clean=o=>{if(!o||typeof o.id!=='string'||!(o.ts>0)||!(o.sec>0&&o.sec<=1200))return null;
  return{id:o.id,ts:+o.ts,sec:Math.round(o.sec),plan:Math.min(20,Math.max(1,Math.round(o.plan)||Math.ceil(o.sec/60))),score:Number.isInteger(o.score)&&o.score>=1&&o.score<=10?o.score:null}};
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

// ---- geluid: een klankschaal, opgebouwd uit boventonen die langzaam uitsterven ----
let ac=null,out=null,gongAt=0,offT;
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}};
const acOn=()=>{clearTimeout(offT);session('playback');try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume?.()?.catch?.(()=>{})}catch{}};
// na de laatste gong uitklinken en dan het geluid weer vrijgeven
const acOff=ms=>{clearTimeout(offT);offT=setTimeout(()=>{if(run)return;mute();try{ac?.suspend?.()?.catch?.(()=>{})}catch{}session('ambient')},ms)};
const mute=()=>{try{out?.disconnect()}catch{}out=null;gongAt=0};
function gong(wait=0){try{if(!ac)return;
  const m=ac.createGain(),c=ac.createDynamicsCompressor(),t=ac.currentTime+Math.max(.03,wait);m.gain.value=.5;m.connect(c).connect(ac.destination);
  [[1,.55,15],[1.006,.4,15],[2.01,.5,12],[2.74,.45,10],[2.755,.3,10],[4.1,.22,6],[5.35,.16,4],[7.2,.08,2]].forEach(([r,v,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=196*r;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(m);o.start(t);o.stop(t+d+.05)});
  return{m,t}}catch{}}
// de eindgong staat vooraf klaar op de klok van het geluid, dus die is op tijd ook als het scherm even hapert
function plan(){mute();const left=endAt()-Date.now();if(left>0){const g=gong(left/1000);if(g){out=g.m;gongAt=g.t}}}

// ---- lopende meditatie: tijden staan op het apparaat, zodat hij blijft kloppen als iOS de app afsluit ----
let run=null,iv=null,wl=null,gonged=false,el=null;
const LEAD=5000;
const now=()=>run.paused||Date.now();
const startAt=()=>run.t0+LEAD+run.pt;
const endAt=()=>startAt()+run.plan*60000;
const store=()=>ls.set('gym.medirun',run);
const wake=()=>{try{if(!wl&&!document.hidden)navigator.wakeLock?.request('screen').then(w=>{if(!run)return w.release();wl=w;w.addEventListener('release',()=>{if(wl===w)wl=null})}).catch(()=>{})}catch{}};
const wakeOff=()=>{const w=wl;wl=null;try{w?.release()?.catch?.(()=>{})}catch{}};
function build(){if(el)return;el=document.createElement('div');el.id='md';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Meditatie');
  el.innerHTML='<div class="mdm"><div class="mdh" id="mdH"></div><div class="mdr"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94"/><circle id="mdC" cx="100" cy="100" r="94" pathLength="100"/></svg><div class="mdt" id="mdT" role="timer"></div></div><div class="mdn" id="mdN"></div></div><div class="mdb"><button class="big" id="mdP"></button><button class="big" id="mdS">Stop</button></div>';
  document.body.append(el);
  el.addEventListener('pointerdown',()=>{if(run&&!run.paused&&ac?.state!=='running'){acOn();if(gonged)plan()}});
  $('mdP').onclick=()=>{if(!run)return;run.paused?resume():pause()};$('mdS').onclick=stop}
function open(){build();el.classList.add('on');document.body.style.overflow='hidden';clearInterval(iv);iv=setInterval(tick,200);wake();tick()}
function shut(){clearInterval(iv);iv=null;run=null;store();wakeOff();el?.classList.remove('on');document.body.style.overflow=''}
function start(){if(run)return;mute();acOn();gonged=false;run={t0:Date.now(),pt:0,paused:null,plan:min};store();open()}
function pause(){if(!run||run.paused||Date.now()<startAt())return;run.paused=Date.now();store();mute();tick()}
function resume(){if(!run?.paused)return;run.pt+=Date.now()-run.paused;run.paused=null;store();acOn();plan();wake();tick()}
function tick(){if(!run)return;const n=now(),pre=startAt()-n;
  $('mdP').style.visibility=pre>0?'hidden':'';$('mdP').textContent=run.paused?'Verder':'Pauze';
  if(pre>0){$('mdH').textContent='Ga rustig zitten';$('mdT').textContent=Math.ceil(pre/1000);$('mdN').textContent=run.plan+(run.plan===1?' minuut':' minuten');$('mdC').style.strokeDasharray='0 100';return}
  if(!gonged){gonged=true;if(pre>-3000)gong();plan()}
  const left=endAt()-n;if(left<=0)return finish();
  $('mdH').textContent=run.paused?'Gepauzeerd':'';$('mdT').textContent=mm(Math.ceil(left/1000));$('mdN').textContent='';
  $('mdC').style.strokeDasharray=(100-left/(run.plan*600))+' 100'}
function finish(){const late=Date.now()-endAt();
  // speelde de klaargezette gong niet (geluid stond stil), dan alsnog, maar niet lang na afloop
  if(!(gongAt&&ac&&ac.state==='running'&&ac.currentTime>=gongAt-.4)){mute();if(late<60000)gong()}
  const o={id:'m'+run.t0+uid(),ts:run.t0+LEAD,sec:run.plan*60,plan:run.plan,score:null};
  save(o);shut();acOff(16000);render();rate(o,true)}
function stop(){if(!run)return;
  const pre=startAt()-now(),s=Math.floor(-pre/1000);
  if(pre>0){shut();mute();acOff(0);return}
  pause();
  sheet('Meditatie stoppen?',`<p style="margin:0">Je bent ${mm(s)} van de ${run.plan}:00 minuten bezig geweest.</p><div class="mdq">${s>=60?'<button class="big" data-q="save">Stoppen en opslaan</button>':''}<button class="big tint" data-q="go">Verder mediteren</button><button class="big tint" data-q="drop" style="color:var(--red)">Stoppen zonder opslaan</button></div>`,b=>{
    b.addEventListener('click',ev=>{const q=ev.target.closest('[data-q]')?.dataset.q;if(!q)return;close();if(q==='go')return resume();
      const o={id:'m'+run.t0+uid(),ts:run.t0+LEAD,sec:s,plan:run.plan,score:null};shut();mute();acOff(0);if(q==='save'){save(o);render();rate(o,true)}})})}

function rate(o,fresh){let sc=o.score;
  sheet(fresh?'Hoe ging het?':'Meditatie',`<p class="meta">${fresh?mins(o.sec)+' gemediteerd':when(o.ts)+' · '+mins(o.sec)}</p>
   <div class="mds" role="group" aria-label="Score van 1 tot 10">${Array.from({length:10},(_,i)=>`<button data-s="${i+1}" aria-pressed="${sc===i+1}">${i+1}</button>`).join('')}</div>
   <div class="mdl"><span>Onrustig</span><span>Heel goed</span></div>
   <button class="big" id="mdOk" style="margin-top:16px" ${sc?'':'disabled'}>Opslaan</button>
   ${fresh?'<button class="big tint" id="mdNo" style="margin-top:8px">Zonder score</button>':'<button class="big tint" id="mdDel" style="margin-top:8px;color:var(--red)">Verwijderen</button>'}`,b=>{
    b.addEventListener('click',ev=>{const t=ev.target.closest('[data-s]');if(!t)return;sc=+t.dataset.s;b.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x===t));$('mdOk').disabled=false});
    $('mdOk').onclick=()=>{save({...o,score:sc});close();render();toast('Score opgeslagen')};
    if(fresh)$('mdNo').onclick=close;
    else $('mdDel').onclick=()=>ask('Meditatie verwijderen?',when(o.ts)+', '+mins(o.sec)+'.','Verwijder',()=>{list=list.filter(x=>x.id!==o.id);keep();del('medi/'+o.id);render();toast('Verwijderd')})})}

function draw(m){
  const w=list.filter(x=>x.ts>=weekStart()),sum=l=>l.reduce((a,x)=>a+x.sec,0),sc=list.filter(x=>x.score),avg=sc.length?(sc.reduce((a,x)=>a+x.score,0)/sc.length).toFixed(1).replace('.',','):'–';
  const shown=all?list:list.slice(0,20);
  $('navL').innerHTML='';$('navT').textContent='';
  m.innerHTML=`<h1>Meditatie</h1><p class="sub">${w.length?`Deze week ${w.length} keer, ${tot(sum(w))}`:'Deze week nog niet gemediteerd'}</p>
   <div class="hero mdc"><div class="mdp"><button data-a="mdmin" data-n="-1" aria-label="Minuut minder">&#8722;</button><div><b id="mdV">${min}</b><span id="mdU">${min===1?'minuut':'minuten'}</span></div><button data-a="mdmin" data-n="1" aria-label="Minuut meer">+</button></div>
    <input type="range" id="mdI" min="1" max="20" step="1" value="${min}" aria-label="Aantal minuten"><div class="mdl"><span>1</span><span>20</span></div>
    <button class="big" data-a="mdgo" style="margin-top:14px">Start</button></div>
   <div class="mdst"><div><b>${list.length}</b><small>keer</small></div><div><b>${tot(sum(list))}</b><small>totaal</small></div><div><b>${avg}</b><small>gem. score</small></div></div>
   <p class="hd">Geschiedenis</p><div class="group">${shown.map(x=>`<button class="rowb" data-a="mdopen" data-id="${x.id.replace(/[^\w-]/g,'')}"><span class="lbl">${mins(x.sec)}<small>${when(x.ts)}</small></span>${x.score?`<span class="mdx" aria-label="Score ${x.score}">${x.score}</span>`:'<span class="meta">Geen score</span>'}<span class="chev">&#8250;</span></button>`).join('')||'<p class="empty" style="padding:16px">Nog geen meditaties.</p>'}</div>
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
  if(!run.paused&&Date.now()<endAt()){try{ac?.resume?.()?.catch?.(()=>{})}catch{}if(gonged)plan()}tick()});
function pull(rows,pending){const L=[];
  for(const r of rows)if(r.k.startsWith('medi/')&&!(r.k in pending))L.push(r.v);
  for(const k in pending)if(k.startsWith('medi/')&&!pending[k]?.__del)L.push(pending[k]);
  list=sorted(L);keep()}
const dump=()=>list;
const restore=d=>{for(const o of sorted(Array.isArray(d)?d:[]))if(!list.some(x=>x.id===o.id))save(o)};
// app opnieuw geopend tijdens een meditatie: verdergaan, of afronden als de tijd intussen voorbij is
function revive(){const r=ls.get('gym.medirun',null);if(run||!r)return;
  if(!(r.t0>0&&r.t0<=Date.now()&&r.pt>=0&&r.plan>=1&&r.plan<=20)||Date.now()-r.t0>6*36e5)return ls.set('gym.medirun',null);
  run=r;gonged=Date.now()>=startAt();open()}
return{draw,click,pull,dump,restore,revive};
};
