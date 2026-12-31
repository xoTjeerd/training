// beginscherm Vandaag, het invulscherm voor slaap en energie, en Terugkijken
// opslag: een rij per dag onder dag/<datum>, s = slaap en e = energie (1 tot 10), n = notitie
'use strict';
window.Dag=({ls,esc,$,put,del,ask,toast,render,today,info,busy})=>{
const okDay=k=>/^\d{4}-\d\d-\d\d$/.test(k),sc=v=>Number.isInteger(v)&&v>=1&&v<=10?v:null;
const clean=o=>{if(!o||!okDay(o.d))return null;const s=sc(o.s),e=sc(o.e),n=typeof o.n==='string'?o.n.trim().slice(0,200):'';return s||e||n?{d:o.d,s,e,...(n&&{n}),m:+o.m||0}:null};
const toMap=l=>Object.fromEntries(l.map(clean).filter(Boolean).map(o=>[o.d,o]));
let days=toMap(Object.values(ls.get('gym.dag',{})||{})),all=false,el=null;
const keep=()=>ls.set('gym.dag',days);
function save(o){const c=clean({...o,m:Date.now()});if(c){days[o.d]=c;put('dag/'+o.d,c)}else if(days[o.d]){delete days[o.d];del('dag/'+o.d)}keep()}
const asDate=d=>{const [y,m,q]=d.split('-').map(Number);return new Date(y,m-1,q,12)};
const key=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const back=(d,n)=>{const t=asDate(d);t.setDate(t.getDate()-n);return key(t)};
const cap=s=>s.replace(/^./,c=>c.toUpperCase());
const long=d=>cap(asDate(d).toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long',...(d.slice(0,4)!==today().slice(0,4)&&asDate(today())-asDate(d)>180*864e5?{year:'numeric'}:{})}));
const name=d=>d===today()?'Vandaag':long(d);
const rel=d=>d===today()?'vandaag':d===back(today(),1)?'gisteren':asDate(d).toLocaleDateString('nl-NL',{day:'numeric',month:'short'});
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const MOON=svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z"/>'),BOLT=svg('<path d="M13 3 5 13.500h6L10 21l9-11h-6.500z"/>');
const ICO={home:svg('<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>'),exs:svg('<path d="M5 20v-5M12 20v-9M19 20V5"/>'),body:svg('<path d="M4 20h16M5 15l5-5 4 3 6-7"/>'),
 food:svg('<path d="M12 7c-1.5-1.6-7-2-7 4.5C5 16.500 8 21 10 21c.8 0 1.200-.5 2-.5s1.200.5 2 .5c2 0 5-4.500 5-9.500C19 5 13.500 5.400 12 7zM12 7c0-2 1-3.500 3-4"/>'),
 medi:svg('<path d="M12 5c-2.500 2.500-3.500 5-3.500 7.500S9.500 17.500 12 19c2.500-1.500 3.500-4 3.500-6.500S14.500 7.500 12 5zM8.500 11C6.500 10 4.500 9.800 3 10c.3 5 3.500 9 9 9 5.500 0 8.700-4 9-9-1.500-.2-3.500 0-5.500 1"/>'),hist:svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')};

// ---- beginscherm ----
function draw(m){
  const i=info(),t=i.food.t,g=i.food.g,o=days[today()],kc=Math.round(t.kcal);
  const tile=(a,n,s)=>`<button data-a="${a}">${ICO[a]}<b>${n}</b><small>${esc(s)}</small></button>`;
  $('navL').innerHTML='';$('navT').textContent='';
  m.innerHTML=`<h1>Vandaag</h1><p class="sub" style="margin-bottom:16px">${long(today())}</p>
   <button class="hero cb" data-a="food" aria-label="Voeding: ${kc} kcal en ${Math.round(t.p)} gram eiwit"><div class="fk"><b>${kc}</b><span>${g.kcal?'van '+g.kcal+' kcal':'kcal'}</span><em>${Math.round(t.p)} g eiwit</em></div>${g.kcal?`<div class="bar" style="margin:0"><i style="width:${Math.min(100,t.kcal/g.kcal*100)}%"></i></div>`:''}</button>
   <div class="dgm">${tile('home','Trainingen',i.busy?'bezig':i.last?rel(key(new Date(i.last))):'nog geen')}${tile('food','Voeding',i.food.last?rel(i.food.last):'nog leeg')}${tile('medi','Meditatie',i.medi)}${tile('exs','Oefeningen','gewichten')}${tile('body','Metingen',i.kg?String(i.kg).replace('.',',')+' kg':'nog geen')}${tile('hist','Geschiedenis',i.n+(i.n===1?' sessie':' sessies'))}</div>
   <div class="dgq"><button data-a="slaap" aria-label="Slaap ${o?.s||'niet ingevuld'}, energie ${o?.e||'niet ingevuld'}. Terugkijken"><span>${MOON}Slaap ${o?.s||'–'}</span><span>${BOLT}Energie ${o?.e||'–'}</span></button><button class="nb r" data-a="dagin" data-d="${today()}">${o?.s||o?.e?'Wijzig':'Invullen'}</button></div>`;
}
// ---- terugkijken: de laatste zeven dagen altijd, ook als ze leeg zijn, daarna alleen ingevulde ----
function drawBack(m){
  const wk=Array.from({length:7},(_,n)=>back(today(),n)),old=Object.keys(days).filter(d=>d<wk[6]).sort().reverse(),list=[...wk,...(all?old:old.slice(0,23))];
  const avg=k=>{const v=wk.map(d=>days[d]?.[k]).filter(Boolean);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1).replace('.',','):null},s=avg('s'),e=avg('e');
  m.innerHTML=`<h1>Slaap en energie</h1><p class="sub" style="margin-bottom:16px">${s||e?`Weekgemiddelde: ${[s&&'slaap '+s,e&&'energie '+e].filter(Boolean).join(' en ')}`:'Tik op een dag om je scores in te vullen'}</p>
   <div class="group">${list.map(d=>{const o=days[d];return `<button class="rowb" data-a="dagin" data-d="${d}"><span class="lbl">${name(d)}${o?.n?`<small class="mdo">${esc(o.n)}</small>`:''}</span><span class="dgs${o?.s?'':' no'}" aria-label="Slaap ${o?.s||'leeg'}">${MOON}${o?.s||'–'}</span><span class="dgs${o?.e?'':' no'}" aria-label="Energie ${o?.e||'leeg'}">${BOLT}${o?.e||'–'}</span></button>`}).join('')}</div>
   ${list.length<7+old.length?'<button class="big tint" data-a="dagall" style="margin-top:12px">Toon alles</button>':''}`;
}
// ---- invullen: eerst slaap, dan energie ----
const Q=[{k:'s',c:'sl',i:MOON,q:'Hoe heb je geslapen?',lo:'Slecht',hi:'Top',w:['Heel slecht geslapen','Slecht geslapen','Redelijk geslapen','Goed geslapen','Heerlijk geslapen']},
 {k:'e',c:'en',i:BOLT,q:'Hoeveel energie heb je?',lo:'Leeg',hi:'Vol',w:['Uitgeput','Moe','Redelijk','Fit','Vol energie']}];
const isOpen=()=>!!el?.classList.contains('on');
function fill(d,auto){
  const o={s:null,e:null,n:'',...days[d]},had=!!days[d],h=new Date().getHours();let st=0;
  if(!el){el=document.createElement('div');el.id='dg';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Slaap en energie');document.body.append(el)}
  const shut=()=>{el.classList.remove('on');el.innerHTML='';document.body.style.overflow='';render()};
  const done=()=>{save({d,s:o.s,e:o.e,n:o.n});shut();toast('Opgeslagen')};
  const step=()=>{const q=Q[st];
    el.className='on '+q.c;el.scrollTop=0;
    el.innerHTML=`<div class="dgt">${st?'<button class="nb" id="dgB">&#8249; Slaap</button>':''}</div>
     <div class="dgc"><p class="meta">${d!==today()?long(d):h<12?'Goedemorgen':h<18?'Goedemiddag':'Goedenavond'}</p><i class="dgi">${q.i}</i><h2 id="dgH" tabindex="-1">${q.q}</h2><div class="dgv" id="dgV" aria-hidden="true"></div><p class="meta" id="dgW" aria-live="polite"></p>
      <div class="dgr" id="dgR"><input type="range" id="dgI" min="1" max="10" step="1" aria-label="Score van 1 tot 10"></div><div class="mdl"><span>${q.lo}</span><span>${q.hi}</span></div>
      ${st?`<label for="dgN">Notitie (mag leeg blijven)</label><input class="txt" id="dgN" maxlength="200" autocomplete="off" placeholder="Bijvoorbeeld laat gegeten" value="${esc(o.n||'')}">`:''}</div>
     <div class="dgf"><button class="big" id="dgO">${st?'Opslaan':'Volgende: energie'}</button><button class="nb" id="dgL">${had?'Sluiten':st?'Alleen slaap opslaan':'Later invullen'}</button>${had&&!st?'<button class="nb" id="dgD" style="color:var(--red)">Verwijderen</button>':''}</div>`;
    const I=$('dgI'),R=$('dgR'),show=()=>{const v=o[q.k];$('dgV').textContent=v||'–';$('dgW').textContent=v?q.w[Math.ceil(v/2)-1]:'Schuif of tik op de balk';I.value=v||5;R.classList.toggle('no',!v);R.style.setProperty('--v',((v||5.5)-1)/9);I.setAttribute('aria-valuetext',v?v+', '+q.w[Math.ceil(v/2)-1]:'nog niet ingevuld');$('dgO').disabled=!v};
    // de hele balk reageert op tikken en schuiven; het invoerveld zelf is er voor toetsenbord en VoiceOver
    const at=ev=>{const r=R.getBoundingClientRect(),x=(ev.clientX-r.left-15)/(r.width-30);o[q.k]=Math.min(10,Math.max(1,Math.round(x*9)+1));show()};let drag=false;
    R.onpointerdown=ev=>{drag=true;try{R.setPointerCapture(ev.pointerId)}catch{}at(ev)};R.onpointermove=ev=>{if(drag)at(ev)};R.onpointerup=R.onpointercancel=()=>{drag=false};
    I.oninput=()=>{o[q.k]=+I.value;show()};show();
    if(st){$('dgN').oninput=ev=>{o.n=ev.target.value};$('dgB').onclick=()=>{st=0;step()}}
    $('dgO').onclick=()=>{if(st)return done();st=1;step()};
    $('dgL').onclick=()=>{if(had)return shut();if(st){o.e=null;return done()}if(auto)ls.set('gym.dagskip',d);shut()};
    if(had&&!st)$('dgD').onclick=()=>ask('Scores verwijderen?',name(d)+'.','Verwijder',()=>{save({d});shut();toast('Verwijderd')});
    $('dgH').focus({preventScroll:true})};
  step();document.body.style.overflow='hidden'}
// 's ochtends vanzelf, een keer per dag en nooit over iets anders heen
function prompt(){const h=new Date().getHours(),d=today();if(h<4||h>=12||days[d]?.s||ls.get('gym.dagskip','')===d||isOpen()||busy())return;fill(d,true)}

function click(a,t){
  if(a==='dagin'){if(okDay(t.dataset.d))fill(t.dataset.d);return true}
  if(a==='dagall'){all=true;render();return true}
  return false}
function pull(rows,pending){const L=[];
  for(const r of rows)if(r.k.startsWith('dag/')&&!(r.k in pending))L.push(r.v);
  for(const k in pending)if(k.startsWith('dag/')&&!pending[k]?.__del)L.push(pending[k]);
  days=toMap(L);keep()}
const dump=()=>Object.values(days);
const restore=l=>{for(const o of Object.values(toMap(Array.isArray(l)?l:[])))if(!days[o.d]){days[o.d]=o;put('dag/'+o.d,o)}keep()};
return{draw,drawBack,click,pull,dump,restore,prompt};
};
