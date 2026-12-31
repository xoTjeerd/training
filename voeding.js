// Tab Voeding: barcode scannen, zoeken en macro's per dag. Los van de trainingscode;
// index.html geeft de gedeelde hulpfuncties mee (opslag, sync, vensters) via Voeding(dep).
// Productgegevens: Open Food Facts (openfoodfacts.org, ODbL).
'use strict';
window.Voeding=dep=>{
const {ls,esc,num,uid,$,put,del,sheet,setOnClose,close,ask,toast,render,today,weight,isOpen}=dep;

const MEALS=[['ontbijt','Ontbijt'],['lunch','Lunch'],['diner','Diner'],['snack','Tussendoor']];
const mealN=k=>MEALS.find(x=>x[0]===k)?.[1]||'Tussendoor';
const NUT=[['kcal','Calorieën','kcal'],['p','Eiwit','g'],['c','Koolhydraten','g'],['f','Vet','g']];
// overige voedingsstoffen: sleutel, veld bij Open Food Facts, naam, eenheid, groep, dagwaarde, is dat een maximum?
// dagwaarden: EU-referentie-inname (verordening 1169/2011), vezels en cafeïne volgens EFSA
const EXT=[['fi','fiber','Vezels','g',0,25],['su','sugars','Suikers','g',0,90,1],['sf','saturated-fat','Verzadigd vet','g',0,20,1],['mf','monounsaturated-fat','Enkelvoudig onverzadigd vet','g',0],['pf','polyunsaturated-fat','Meervoudig onverzadigd vet','g',0],['tf','trans-fat','Transvet','g',0],['o3','omega-3-fat','Omega 3','g',0],['o6','omega-6-fat','Omega 6','g',0],['st','starch','Zetmeel','g',0],['po','polyols','Polyolen','g',0],['na','salt','Zout','g',0,6,1],
 ['va','vitamin-a','Vitamine A','µg',1,800],['b1','vitamin-b1','Vitamine B1','mg',1,1.1],['b2','vitamin-b2','Vitamine B2','mg',1,1.4],['b3','vitamin-pp','Vitamine B3','mg',1,16],['b5','pantothenic-acid','Vitamine B5','mg',1,6],['b6','vitamin-b6','Vitamine B6','mg',1,1.4],['b8','biotin','Biotine (B8)','µg',1,50],['b9','vitamin-b9','Foliumzuur (B11)','µg',1,200],['bt','vitamin-b12','Vitamine B12','µg',1,2.5],['vc','vitamin-c','Vitamine C','mg',1,80],['vd','vitamin-d','Vitamine D','µg',1,5],['ve','vitamin-e','Vitamine E','mg',1,12],['vk','vitamin-k','Vitamine K','µg',1,75],
 ['ca','calcium','Calcium','mg',2,800],['fe','iron','IJzer','mg',2,14],['mg','magnesium','Magnesium','mg',2,375],['zn','zinc','Zink','mg',2,10],['ka','potassium','Kalium','mg',2,2000],['ph','phosphorus','Fosfor','mg',2,700],['jo','iodine','Jodium','µg',2,150],['se','selenium','Selenium','µg',2,55],['cu','copper','Koper','mg',2,1],['mn','manganese','Mangaan','mg',2,2],['cl','chloride','Chloride','mg',2,800],['cr','chromium','Chroom','µg',2,40],['mo','molybdenum','Molybdeen','µg',2,40],['fl','fluoride','Fluoride','mg',2,3.5],
 ['cf','caffeine','Cafeïne','mg',3,400,1],['ch','cholesterol','Cholesterol','mg',3],['co','choline','Choline','mg',3]];
const EXG=['Koolhydraten, vetten en zout','Vitaminen','Mineralen','Overig'],UF={g:1,mg:1e3,'µg':1e6};
function cleanX(x){const o={};for(const [k,,,u] of EXT){const v=x?.[k];if(typeof v==='number'&&v>=0&&v<=(u==='g'?100:10*UF[u]))o[k]=+v.toPrecision(4)}return o}
function offX(n){
  const g=k=>num(n[k+'_100g']),o={},fat=g('fat'),carb=g('carbohydrates');
  for(const [k,f,,u] of EXT){let v=g(f);if(k==='na'&&v==null&&g('sodium')!=null)v=g('sodium')*2.5;if(k==='b9'&&v==null)v=g('folates');
    // een 0 is alleen te vertrouwen bij wat op elk etiket staat; bij vitaminen en mineralen is het meestal 'niet ingevuld'; een deel kan niet groter zijn dan het geheel
    if(v==null||!v&&!['fi','su','sf','na'].includes(k)||['sf','mf','pf','tf','o3','o6'].includes(k)&&fat!=null&&v>fat+.1||['su','st','po'].includes(k)&&carb!=null&&v>carb+.1)continue;o[k]=v*UF[u]}
  return cleanX(o);
}
// gemiddelde waarden per 100 g of ml voor eten zonder barcode: naam, kcal, eiwit, koolhydraten, vet, porties, ml
const BASE=[
 ['Appel',54,.3,12,.2,[['1 stuk',135]]],['Banaan',91,1.2,20.4,.3,[['1 stuk',120]]],['Sinaasappel',48,.9,9.5,.2,[['1 stuk',130]]],['Peer',56,.4,12,.3,[['1 stuk',150]]],
 ['Aardbeien',33,.7,6,.4,[['1 schaaltje',150]]],['Blauwe bessen',50,.7,10,.5,[['1 schaaltje',100]]],['Druiven',72,.6,16.5,.2,[['1 tros',125]]],['Avocado',190,1.9,2,19,[['Halve',75]]],
 ['Broccoli, gekookt',30,3,3,.5,[['1 portie',200]]],['Sperziebonen, gekookt',30,2,4,.3,[['1 portie',200]]],['Spinazie, gekookt',23,3,1,.5,[['1 portie',200]]],['Komkommer',13,.7,1.8,.1,[['Kwart',100]]],
 ['Tomaat',20,.8,3,.3,[['1 stuk',90]]],['Paprika',30,1,5,.3,[['1 stuk',160]]],['Wortel',35,.7,7,.2,[['1 stuk',75]]],['Sla, gemengd',15,1.3,1.5,.2,[['1 bakje',75]]],
 ['Aardappelen, gekookt',80,2,17,.1,[['1 stuk',70],['1 portie',200]]],['Zoete aardappel, gekookt',80,1.5,17.5,.1,[['1 portie',200]]],
 ['Witte rijst, gekookt',130,2.7,28,.3,[['1 portie',180]]],['Zilvervliesrijst, gekookt',125,2.8,25.5,1,[['1 portie',180]]],['Pasta, gekookt',150,5.5,30,.9,[['1 portie',220]]],['Volkorenpasta, gekookt',140,5.8,26,1.1,[['1 portie',220]]],
 ['Couscous, gekookt',120,4,23,.5,[['1 portie',180]]],['Quinoa, gekookt',120,4.4,21,1.9,[['1 portie',180]]],['Havermout, droog',370,13,59,7,[['1 portie',50]]],
 ['Volkorenbrood',235,11,39,2.5,[['1 snee',35],['2 sneetjes',70]]],['Witbrood',250,8.5,48,2,[['1 snee',35],['2 sneetjes',70]]],
 ['Kipfilet, bereid',160,30,0,4,[['1 stuk',120]]],['Kipfilet, rauw',110,23,0,1.8,[['1 stuk',150]]],['Biefstuk, bereid',150,28,0,4,[['1 stuk',120]]],['Mager rundergehakt, bereid',210,26,0,12,[['1 portie',100]]],
 ['Zalm, bereid',220,23,0,14,[['1 moot',125]]],['Kabeljauw, bereid',95,21,0,1,[['1 stuk',125]]],['Tonijn op water, uitgelekt',110,25,0,1,[['1 blikje',110]]],['Garnalen, gekookt',90,20,0,1,[['1 portie',100]]],
 ['Ei, gekookt',140,12.5,.5,10,[['1 ei',50],['2 eieren',100]]],['Tofu',125,13,1.5,7.5,[['1 portie',100]]],
 ['Magere kwark',55,9.5,4,.1,[['1 bakje',250]]],['Griekse yoghurt 10%',125,5,4,10,[['1 bakje',150]]],['Magere yoghurt',37,4.5,4.3,.1,[['1 schaaltje',150]]],['Halfvolle melk',47,3.5,4.7,1.5,[['1 glas',200]],1],
 ['Kaas 48+',380,24,0,31,[['Voor 1 snee',20]]],['Hüttenkäse',95,12,2.5,4,[['1 portie',100]]],
 ['Bruine bonen, gekookt',115,8,17,.6,[['1 portie',150]]],['Kikkererwten, uit blik',125,7,17,2.5,[['1 portie',130]]],['Linzen, gekookt',110,9,17,.5,[['1 portie',150]]],
 ['Ongezouten noten',625,18,12,55,[['1 handje',25]]],['Pindakaas',630,24,13,52,[['Voor 1 snee',15]]],['Olijfolie',820,0,0,91,[['1 eetlepel',9]]],['Roomboter',740,.6,.6,82,[['Voor 1 snee',6]]],
 ['Whey-eiwit, naturel',390,77,7,6,[['1 schep',30]]],['Pure chocolade 70%',570,8,40,41,[['1 blokje',10]]],
 ['Koffie, zwart',1,.1,0,0,[['1 kop',125]],1,{cf:40}],['Bier 5%',43,.4,3.3,0,[['1 flesje',300]],1],['Wijn, rood',82,.1,2,0,[['1 glas',125]],1]
].map(([n,kcal,p,c,f,s,ml,x])=>({id:'base:'+n,n,b:'Gemiddelde waarde',kcal,p,c,f,u:ml?'ml':'g',s,...(x&&{x})}));

// ---- gegevens: een document per dag, eigen producten, vaste maaltijden en doelen ----
let days=ls.get('gym.food',{}),prods=ls.get('gym.foodp',{}),meals=ls.get('gym.foodm',[]),goals=ls.get('gym.foodg',{}),favs=ls.get('gym.foodf',{});
let cur=today();
const okDay=k=>/^\d{4}-\d\d-\d\d$/.test(k);
const r1=v=>Math.round(v*10)/10;
const show=(v,k)=>k==='kcal'?String(Math.round(v)):String(r1(v)).replace('.',',');
const nl=v=>v==null?'':String(v).replace('.',',');
const pos=(v,max)=>{const x=num(v);return x!=null&&x>=0&&x<=max?r1(x*10)/10:null};
function cleanItem(x){
  if(!x?.n)return null;const o={id:String(x.id||uid()),n:String(x.n).slice(0,120),m:MEALS.some(q=>q[0]===x.m)?x.m:'snack',g:pos(x.g,10000)||100,u:x.u==='ml'?'ml':'g'};
  for(const [k] of NUT)o[k]=pos(x[k],k==='kcal'?1000:101)||0;
  if(x.b)o.b=String(x.b).slice(0,80);if(x.pid)o.pid=String(x.pid).slice(0,140);if(Array.isArray(x.s))o.s=x.s.filter(q=>Array.isArray(q)&&num(q[1])>0).slice(0,4).map(q=>[String(q[0]).slice(0,30),num(q[1])]);
  if(x.x&&typeof x.x==='object')o.x=cleanX(x.x);
  return o;
}
// recept bij een eigen product: maaltijd, aantal porties, ingrediënten [naam, gram, toelichting] en bereiding
function cleanR(r){
  if(!r||!Array.isArray(r.i))return null;const i=r.i.filter(q=>Array.isArray(q)&&q[0]).slice(0,40).map(q=>[String(q[0]).slice(0,80),pos(q[1],10000)||0,String(q[2]||'').slice(0,60)]);
  return i.length?{k:MEALS.some(q=>q[0]===r.k)?r.k:'diner',n:pos(r.n,100)||1,i,t:String(r.t||'').slice(0,3000)}:null;
}
const cleanItems=a=>(Array.isArray(a)?a:[]).map(cleanItem).filter(Boolean);
const itemsOf=d=>days[d]?.items||[];
const amt=(x,k)=>x[k]*x.g/100;
const total=a=>Object.fromEntries(NUT.map(([k])=>[k,a.reduce((s,x)=>s+amt(x,k),0)]));
function saveDay(d,items){
  if(items.length){days[d]={d,items,m:Date.now()};put('food/'+d,days[d])}else{delete days[d];del('food/'+d)}
  ls.set('gym.food',days);
}
const addItems=(d,a)=>saveDay(d,[...itemsOf(d),...a]);
const saveProd=p=>{prods[p.id]=p;ls.set('gym.foodp',prods);put('foodp/'+p.id,p)};
// favoriet = kopie van het product zelf, zodat hij blijft staan als je het lang niet eet
const saveFavs=()=>ls.set('gym.foodf',favs);
const pidOf=(p,it)=>it?(it.pid||'eigen:'+it.n):p.id;
const asProd=(p,id)=>({id,n:p.n,b:p.b,u:p.u,s:p.s||[],kcal:p.kcal,p:p.p,c:p.c,f:p.f,...(p.x&&{x:p.x}),...(p.r&&{r:p.r})});
function setFav(p,id,on){if(on){favs[id]=asProd(p,id);put('foodf/'+id,favs[id])}else{delete favs[id];del('foodf/'+id)}saveFavs()}
const saveMeals=()=>ls.set('gym.foodm',meals);

const shift=(d,n)=>{const [y,m,q]=d.split('-').map(Number),t=new Date(y,m-1,q+n,12);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const asDate=d=>{const [y,m,q]=d.split('-').map(Number);return new Date(y,m-1,q,12)};
const dname=d=>d===today()?'Vandaag':d===shift(today(),-1)?'Gisteren':asDate(d).toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'});
const mealNow=()=>{const h=new Date().getHours();return h<11?'ontbijt':h<15?'lunch':h>=17&&h<21?'diner':'snack'};
// eerder gegeten producten, nieuwste eerst en elk product een keer
function recent(){
  const seen=new Set(),out=[];
  for(const d of Object.keys(days).sort().reverse()){for(const x of [...itemsOf(d)].reverse()){const k=x.pid||x.n;if(seen.has(k))continue;seen.add(k);out.push({...x,id:x.pid||'eigen:'+x.n,last:x.g})}if(out.length>=60)break}
  return out;
}

// ---- Open Food Facts ----
const OFF='https://world.openfoodfacts.org/api/v2/product/',OFFS='https://search.openfoodfacts.org/search';
const FIELDS='code,product_name,product_name_nl,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,nutriments';
async function getJson(url){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),12000);
  try{const r=await fetch(url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===404)return null;if(!r.ok)throw new Error('http '+r.status);return await r.json()}finally{clearTimeout(t)}
}
function fromOff(p){
  const n=p.nutriments||{},g=k=>num(n[k+'_100g']),kj=g('energy-kj')??g('energy');
  const brand=(Array.isArray(p.brands)?p.brands[0]:String(p.brands||'').split(',')[0])||'';
  const kcal=g('energy-kcal')??(kj!=null?kj/4.184:null);
  const u=p.product_quantity_unit==='ml'||/\d\s*(ml|cl|dl|l|liter)\b/i.test(p.quantity||'')?'ml':'g',s=[],sv=num(p.serving_quantity),pq=num(p.product_quantity);
  if(sv>0&&sv<2000)s.push(['1 portie',sv]);if(pq>0&&pq<=1500&&pq!==sv)s.push(['Hele verpakking',pq]);
  const o={id:'ean:'+p.code,n:(p.product_name_nl||p.product_name||'').trim(),b:brand.replace(/^\w\w:/,'').replace(/-/g,' ').replace(/^./,c=>c.toUpperCase()),u,s,kcal:kcal==null?null:Math.round(kcal*10)/10,p:g('proteins'),c:g('carbohydrates'),f:g('fat'),x:offX(n)};
  for(const [k] of NUT)if(o[k]!=null)o[k]=pos(o[k],k==='kcal'?1000:101);
  return o;
}
const complete=p=>!!p.n&&NUT.every(([k])=>p[k]!=null);
// klopt de energie ongeveer met de macro's? alcohol en vezels geven verschil, dus ruim nemen
const odd=p=>{const e=4*p.p+4*p.c+9*p.f;return p.p+p.c+p.f>105||e>60&&p.kcal<e*.6||p.kcal>e*2+80};
async function byCode(code){
  if(prods['ean:'+code])return prods['ean:'+code];
  const old=recent().find(x=>x.pid==='ean:'+code);
  try{const j=await getJson(OFF+encodeURIComponent(code)+'.json?fields='+FIELDS);return j?.product?fromOff({...j.product,code}):null}
  catch(e){if(old)return old;throw e}
}
async function search(q){
  const j=await getJson(OFFS+'?'+new URLSearchParams({q:q.replace(/[^\p{L}\p{N}\s%.,-]/gu,' '),langs:'nl',page_size:'25',fields:FIELDS}));
  return (j?.hits||[]).map(fromOff).map(p=>prods[p.id]||p).filter(complete);
}
// EAN-8, UPC-A en EAN-13 met controlecijfer
function cleanCode(s){
  const c=String(s||'').replace(/\D/g,'');if(![8,12,13].includes(c.length))return null;
  const d=[...c].map(Number),chk=d.pop(),sum=d.reverse().reduce((a,x,i)=>a+x*(i%2?1:3),0);
  return (10-sum%10)%10===chk?(c.length===12?'0'+c:c):null;
}

// ---- barcodelezer (iPhone heeft er geen ingebouwd, dus altijd deze) ----
const LIB_URL='https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js',LIB_SRI='sha384-SC+eeXw6D/wcY+7WXZ/FOrAewXC8KjstorLGl/wE/i/pnh5n3WzfaIuDyOHylAof';
let detP=null;
const detector=()=>detP||(detP=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB_URL;s.integrity=LIB_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>no(new Error('lezer'));document.head.append(s)}).then(()=>{
  const A=window.BarcodeDetectionAPI;
  A.prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?'https://cdn.jsdelivr.net/npm/zxing-wasm@'+A.ZXING_WASM_VERSION+'/dist/reader/'+p:pre+p}});
  return new A.BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});
}).catch(e=>{detP=null;throw e}));
let cam=null,flow=0;
function stopCam(){const c=cam;cam=null;if(c){c.on=false;c.stream?.getTracks().forEach(t=>t.stop())}}
// elk venster van Voeding loopt hierlangs: camera uit, en antwoorden van een vorig venster tellen niet meer
function open(title,html,bind){stopCam();const id=++flow;sheet(title,html,bind);setOnClose(()=>{stopCam();flow++});return id}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cam){stopCam();const n=$('fMsg');if(n)n.textContent='Camera gestopt. Sluit dit venster en scan opnieuw.'}});

function scan(meal){
  const id=open('Barcode scannen',`<div class="fcam"><video id="fVid" playsinline muted autoplay></video><i></i></div>
   <p class="meta" id="fMsg" role="status" style="text-align:center;margin:10px 0 14px">Camera starten...</p>
   <form id="fCf" class="vid"><input class="txt" id="fCode" inputmode="numeric" autocomplete="off" placeholder="Of typ de cijfers" aria-label="Barcode"><button class="btn" style="padding:0 16px">Zoek</button></form>
   <label class="big tint" for="fPic" style="margin-top:10px;cursor:pointer">Foto van barcode kiezen</label><input type="file" id="fPic" accept="image/*" style="display:none">`,()=>{
    $('fCf').onsubmit=ev=>{ev.preventDefault();const c=cleanCode($('fCode').value);if(!c)return $('fMsg').textContent='Deze cijfers kloppen niet. Controleer de barcode.';lookup(c,meal)};
    $('fPic').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;$('fMsg').textContent='Foto lezen...';
      try{const det=await detector(),bmp=await createImageBitmap(f),r=await det.detect(bmp);bmp.close?.();if(id!==flow)return;const c=r.map(x=>cleanCode(x.rawValue)).find(Boolean);if(c)return lookup(c,meal);$('fMsg').textContent='Geen barcode gevonden op deze foto.'}
      catch{if(id===flow)$('fMsg').textContent='De foto lezen lukte niet. Typ de cijfers in.'}};
  });
  startCam(id,meal);
}
async function startCam(id,meal){
  const msg=t=>{if(id===flow&&$('fMsg'))$('fMsg').textContent=t},me=cam={on:true,stream:null};
  let st;
  try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}
  catch(e){return msg(e?.name==='NotAllowedError'?'Geen toegang tot de camera. Sta dit toe in je instellingen, of typ de cijfers.':'De camera werkt hier niet. Typ de cijfers of kies een foto.')}
  if(!me.on||id!==flow)return st.getTracks().forEach(t=>t.stop());
  me.stream=st;const v=$('fVid');v.srcObject=st;try{await v.play()}catch{}
  let det;try{det=await detector()}catch{return msg('De barcodelezer laden lukte niet. Heb je internet? Je kunt de cijfers ook typen.')}
  msg('Houd de barcode in het kader');
  let prev=null;
  while(me.on&&id===flow){
    try{if(v.readyState>=2){const r=await det.detect(v),c=r.map(x=>cleanCode(x.rawValue)).find(Boolean);
      // twee keer achter elkaar dezelfde code, zodat een leesfout niet het verkeerde product geeft
      if(c&&c===prev&&me.on&&id===flow){try{navigator.vibrate?.(60)}catch{}return lookup(c,meal)}if(c)prev=c}}catch{}
    await new Promise(r=>setTimeout(r,120));
  }
}
async function lookup(code,meal){
  const id=open('Product zoeken',`<p class="empty">Barcode ${esc(code)} opzoeken...</p>`);
  let p;try{p=await byCode(code)}catch{
    if(id!==flow)return;
    open('Geen verbinding',`<p class="meta" style="margin:0 0 14px">Ik kon barcode ${esc(code)} nu niet opzoeken. Probeer het opnieuw of vul het product zelf in.</p><div class="row2"><button class="big tint" id="fMan">Zelf invullen</button><button class="big" id="fRe">Opnieuw</button></div>`,()=>{$('fMan').onclick=()=>form({id:'ean:'+code,u:'g'},meal);$('fRe').onclick=()=>lookup(code,meal)});return}
  if(id!==flow)return;
  if(p&&complete(p))return portion(p,meal);
  form(p||{id:'ean:'+code,u:'g'},meal,p?'Van dit product ontbreken waarden. Vul ze aan vanaf het etiket.':'Dit product staat nog niet in Open Food Facts. Vul het één keer in vanaf het etiket, daarna herkent de scanner het.');
}

// ---- vensters ----
const line=x=>`${show(x.kcal,'kcal')} kcal · ${show(x.p)} g eiwit per 100 ${x.u}`;
const star='<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>';
const recOf=(p,it)=>p.r||prods[pidOf(p,it)]?.r||favs[pidOf(p,it)]?.r;
// een recept reken je per portie; het gewicht is dat van de rauwe ingrediënten en zegt weinig over wat je opschept
const perPor=p=>{const g=p.s?.[0]?.[1]||100;return `${show(p.kcal*g/100,'kcal')} kcal · ${show(p.p*g/100)} g eiwit per portie`};
const porLbl=q=>{const n=Math.round(q.g/q.s[0][1]*100)/100;return cnt(n)+' '+porName(q.s[0][0],n)};
const rcard=r=>`<details class="frec"><summary>Recept bekijken</summary><p class="hd">Ingrediënten voor ${nl(r.n)} ${r.n===1?'portie':'porties'}</p><ul>${r.i.map(([n,g,t])=>`<li><span>${esc(n)}${t?`<small>${esc(t)}</small>`:''}</span><b>${nl(g)} g</b></li>`).join('')}</ul>${r.t?`<p class="hd">Bereiding</p><p class="ftx">${esc(r.t)}</p>`:''}</details>`;
const prow=(p,i,l)=>`<button class="rowb" data-${l}="${i}"><span class="lbl">${esc(p.n)}<small>${p.r?mealN(p.r.k)+' · '+perPor(p):(p.b?esc(p.b)+' · ':'')+line(p)}</small></span><span class="chev">&#8250;</span></button>`;
function add(meal){
  const all=recent(),recs=Object.values(prods).filter(p=>p.r).map(p=>({...p,last:all.find(r=>r.id===p.id)?.last})).sort((a,b)=>a.n.localeCompare(b.n,'nl')),isR=id=>!!prods[id]?.r,fav=Object.values(favs).filter(p=>!isR(p.id)).map(p=>({...p,...prods[p.id],last:all.find(r=>r.id===p.id)?.last})).sort((a,b)=>a.n.localeCompare(b.n,'nl')),rec=all.filter(r=>!favs[r.id]&&!isR(r.id));
  const has=new Set([...recs,...fav,...rec].map(p=>p.id)),own=Object.values(prods).filter(p=>complete(p)&&!has.has(p.id)),local=[...recs,...fav,...rec,...own,...BASE.filter(b=>!prods[b.id]&&!has.has(b.id))];
  let list=[],online=[];
  const id=open('Toevoegen aan '+mealN(meal).toLowerCase(),`<button class="big" id="fScan">${ico} Barcode scannen</button>
   <form id="fSf" class="vid" style="margin-top:12px"><input class="txt" id="fQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Zoek een product" aria-label="Zoek een product"><button class="btn" style="padding:0 16px">Zoek</button></form>
   <div id="fL"></div><button class="big tint" id="fOwn" style="margin-top:16px">Zelf een product invullen</button>`,b=>{
    const draw=()=>{const q=$('fQ').value.trim().toLowerCase(),w=q.split(/\s+/);
      list=q?local.filter(p=>w.every(x=>(p.n+' '+(p.b||'')).toLowerCase().includes(x))).slice(0,12):rec.slice(0,12);
      $('fL').innerHTML=(!q&&recs.length?`<p class="hd">Recepten</p><div class="group">${recs.map((p,i)=>prow(p,i,'fr')).join('')}</div>`:'')+(!q&&fav.length?`<p class="hd">Favorieten</p><div class="group">${fav.map((p,i)=>prow(p,i,'ff')).join('')}</div>`:'')+(!q&&meals.length?`<p class="hd">Vaste maaltijden</p><div class="group">${meals.map((m,i)=>`<div class="lrow"><button class="rowb" data-fm="${i}"><span class="lbl">${esc(m.n)}<small>${show(total(m.items).kcal,'kcal')} kcal · ${show(total(m.items).p)} g eiwit</small></span></button><button class="xs" data-fx="${i}" aria-label="${esc(m.n)} verwijderen">&#x2715;</button></div>`).join('')}</div>`:'')+
       (list.length?`<p class="hd">${q?'Eerder gebruikt en basisproducten':'Laatst gegeten'}</p><div class="group">${list.map((p,i)=>prow(p,i,'fp')).join('')}</div>`:'')+
       (online.length?`<p class="hd">Open Food Facts</p><div class="group">${online.map((p,i)=>prow(p,i,'fo')).join('')}</div>`:'')+(q?'<p class="hd" id="fN" role="status"></p>':'')};
    draw();$('fQ').oninput=()=>{online=[];draw()};
    $('fScan').onclick=()=>scan(meal);
    $('fOwn').onclick=()=>form({n:$('fQ').value.trim(),u:'g'},meal);
    $('fSf').onsubmit=async ev=>{ev.preventDefault();const q=$('fQ').value.trim();if(q.length<2)return;const c=cleanCode(q);if(c)return lookup(c,meal);
      $('fQ').blur();$('fN').textContent='Online zoeken...';let r,err;try{r=await search(q)}catch{err=1}
      if(id!==flow||$('fQ').value.trim()!==q)return;online=r||[];draw();$('fN').textContent=err?'Online zoeken lukte niet. Probeer het zo nog eens.':online.length?'':'Online niets gevonden. Probeer een ander woord of vul het zelf in.'};
    b.addEventListener('click',ev=>{const t=ev.target.closest('[data-fr],[data-ff],[data-fp],[data-fo],[data-fm],[data-fx]');if(!t)return;const s=t.dataset;
      if(s.fr)return portion(recs[+s.fr],meal);if(s.ff)return portion(fav[+s.ff],meal);if(s.fp)return portion(list[+s.fp],meal);if(s.fo)return portion(online[+s.fo],meal);
      const m=meals[+(s.fm??s.fx)];
      if(s.fx)return ask('Vaste maaltijd verwijderen?',m.n+' verdwijnt uit je lijst. Dagen waarop je hem at blijven hetzelfde.','Verwijder',()=>{meals=meals.filter(x=>x.id!==m.id);saveMeals();del('foodm/'+m.id);render()});
      addItems(cur,m.items.map(x=>({...x,id:uid(),m:meal})));close();render();toast(m.n+' toegevoegd')});
  });
}
// '1 kop' x 2 = '2 koppen'; namen zonder aantal ('Halve') worden '2 x halve'
const PLUR={portie:'porties',stuk:'stuks',snee:'sneetjes',ei:'eieren',glas:'glazen',kop:'koppen',moot:'moten',schep:'scheppen',tros:'trossen',eetlepel:'eetlepels',espresso:"espresso's"};
const cnt=n=>n===.5?'½':nl(n);
function porName(name,n){const q=/^1 ([^,]+)/.exec(name);if(!q)return '× '+name.replace(/^[A-Z]/,c=>c.toLowerCase());const w=q[1];return n<=1?w:PLUR[w]||(/je$/.test(w)?w+'s':w)}
function portion(p,meal,it){
  let m=it?it.m:meal;const fid=pidOf(p,it),R=recOf(p,it),one=(p.s||[]).some(x=>/^1 /.test(x[0])),chips=(p.s||[]).filter(x=>!(one&&/^[2-9] /.test(x[0])));if(!(R&&chips.length)&&!chips.some(x=>x[1]===100))chips.push(['100 '+p.u,100]);
  // past de vorige hoeveelheid op een portie? dan daarmee beginnen, anders zelf invullen
  const g0=it?it.g:p.last||chips[0][1],fit=x=>{const n=g0/x[1],k=x[0].startsWith('100 ')?1:2;return n>=1/k&&n<=20&&Math.abs(n*k-Math.round(n*k))<.001};
  let ci=chips.findIndex(fit),n=ci<0?1:Math.round(g0/chips[ci][1]*2)/2;
  open(p.n,`<div class="fhd"><p class="meta">${p.b?esc(p.b)+' · ':''}${R?perPor(p):line(p)}</p>${R?'':`<button class="ffav" id="fFav" aria-pressed="${!!favs[fid]}">${star} Favoriet</button>`}</div>${odd(p)?'<p class="fwarn">De calorieën en macro\'s passen niet goed bij elkaar. Controleer het etiket.</p>':''}
   <div class="fchips">${chips.map(([n],i)=>`<button class="pill" data-c="${i}">${esc(n.replace(/^1 (.)/,(_,c)=>c.toUpperCase()))}</button>`).join('')}${R&&ci>=0?'':'<button class="pill" data-c="-1">Zelf invullen</button>'}</div>
   <div class="fst" id="fT"><button data-n="-1" aria-label="Minder">&#8722;</button><span aria-live="polite"><b id="fN2"></b><small id="fN3"></small></span><button data-n="1" aria-label="Meer">+</button></div>
   <div class="fld" id="fH"><label for="fG">Hoeveelheid (${p.u})</label><input class="txt" id="fG" inputmode="decimal" style="background:var(--card)" value="${esc(nl(g0))}"></div>
   <div class="fmac" id="fM" aria-live="polite"></div>
   <div class="seg" id="fS">${MEALS.map(([k,n])=>`<button data-m="${k}" style="font-size:13px">${n}</button>`).join('')}</div>
   <div${R&&!it?' style="margin-top:16px"':' class="row2"'}>${it?'<button class="big tint" id="fDel" style="color:var(--red)">Verwijder</button>':R?'':'<button class="big tint" id="fEd">Waarden wijzigen</button>'}<button class="big" id="fOk">${it?'Bewaar':'Voeg toe'}</button></div>
   ${it&&!R?'<p class="note"><button class="nb" id="fEd" style="display:inline-flex">Waarden wijzigen</button></p>':''}${R?rcard(R):''}`,b=>{
    const g=()=>pos($('fG').value,10000),draw=()=>{const v=g()||0;$('fM').innerHTML=NUT.map(([k,n,u])=>`<span><b>${show(p[k]*v/100,k)}${u==='g'?' g':''}</b><small>${k==='kcal'?'kcal':n}</small></span>`).join('');
      b.querySelectorAll('[data-c]').forEach(x=>{x.classList.toggle('on',+x.dataset.c===ci);x.setAttribute('aria-pressed',+x.dataset.c===ci)});
      $('fT').style.display=ci<0?'none':'';$('fH').style.display=ci<0?'':'none';if(ci>=0){$('fN2').textContent=cnt(n);$('fN3').textContent=porName(chips[ci][0],n)+(R?'':' · '+nl(v)+' '+p.u);b.querySelector('[data-n="-1"]').disabled=n<=.5}
      if(!it)$('fOk').textContent=ci>=0&&n!==1?'Voeg '+cnt(n)+' toe':'Voeg toe';b.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m))};
    draw();$('fG').oninput=draw;$('fG').onfocus=ev=>ev.target.select();
    b.addEventListener('click',ev=>{const t=ev.target.closest('[data-c],[data-n],[data-m]');if(!t)return;const s=t.dataset;if(s.m){m=s.m;return draw()}
      if(s.c){ci=+s.c;n=1}else if(R)n=Math.max(.5,n+.5*+s.n);else n=+s.n>0?(n<1?1:n+1):n<=1?.5:n-1;if(ci>=0)$('fG').value=nl(r1(chips[ci][1]*n*10)/10);draw();if(s.c==='-1')$('fG').focus()});
    if(!R)$('fFav').onclick=()=>{const on=!favs[fid];setFav(p,fid,on);$('fFav').setAttribute('aria-pressed',on);toast(on?'Bij je favorieten gezet':'Uit je favorieten gehaald')};
    if(!R)$('fEd').onclick=()=>form(p,m,'',it);
    if(it)$('fDel').onclick=()=>{saveDay(cur,itemsOf(cur).filter(x=>x.id!==it.id));close();render();toast(it.n+' verwijderd')};
    $('fOk').onclick=()=>{const v=g();if(!v)return toast('Vul een hoeveelheid in');
      const o=cleanItem({...p,id:it?it.id:uid(),pid:it?it.pid:p.id,g:v,m});
      if(it)saveDay(cur,itemsOf(cur).map(x=>x.id===it.id?o:x));else addItems(cur,[o]);close();render();toast(it?'Bewaard':o.n+' toegevoegd')};
  });
}
// product zelf invullen of verbeteren; wordt bewaard en gaat daarna voor op Open Food Facts
function form(p,meal,note,it){
  open(p.kcal!=null?'Waarden wijzigen':'Product invullen',`${note?`<p class="meta" style="margin:0 0 12px">${esc(note)}</p>`:''}
   <div class="fld"><label for="fn">Naam</label><input class="txt" id="fn" value="${esc(p.n||'')}"></div>
   <div class="fchips" id="fU"><button class="pill" data-u="g">Per 100 g</button><button class="pill" data-u="ml">Per 100 ml</button></div>
   <div class="std" style="grid-template-columns:repeat(2,minmax(0,1fr))">${NUT.map(([k,n,u])=>`<div><label for="f-${k}">${n} (${u})</label><input class="txt" id="f-${k}" inputmode="decimal" value="${esc(nl(p[k]))}"></div>`).join('')}</div>
   <p class="err" id="fErr" role="alert"></p><button class="big" id="fSave">Bewaar product</button>`,b=>{
    let u=p.u||'g';const du=()=>b.querySelectorAll('[data-u]').forEach(x=>{x.classList.toggle('on',x.dataset.u===u);x.setAttribute('aria-pressed',x.dataset.u===u)});du();
    $('fU').onclick=ev=>{const t=ev.target.closest('[data-u]');if(t){u=t.dataset.u;du()}};
    $('fSave').onclick=()=>{const o={id:it?pidOf(p,it):p.id||'eigen:'+uid(),n:$('fn').value.trim().slice(0,120),b:p.b&&p.b!=='Gemiddelde waarde'?p.b:'Eigen product',u,s:p.s||[],...(p.x&&{x:p.x}),...(recOf(p,it)&&{r:recOf(p,it)})};
      for(const [k] of NUT)o[k]=pos($('f-'+k).value,k==='kcal'?1000:101);
      if(!complete(o))return $('fErr').textContent='Vul een naam en alle vier de waarden in. Gebruik 0 als er niets in zit.';
      if(o.p+o.c+o.f>105)return $('fErr').textContent='Eiwit, koolhydraten en vet zijn samen meer dan 100 gram. Controleer het etiket.';
      saveProd(o);if(favs[o.id])setFav(o,o.id,true);if(it){const x=cleanItem({...it,...o,id:it.id,pid:o.id,g:it.g,m:meal});saveDay(cur,itemsOf(cur).map(y=>y.id===it.id?x:y));render();return portion(x,meal,x)}
      portion({...o,last:p.last},meal)};
  });
}
// overige stoffen van een item: uit het item of product zelf, anders eerder opgehaald (alleen op dit toestel bewaard)
let xc=ls.get('gym.foodx',{});
const extOf=it=>it.x||prods[it.pid]?.x||favs[it.pid]?.x||BASE.find(b=>b.id===it.pid)?.x||xc[it.pid]?.x;
async function fillX(items){
  const ids=[...new Set(items.filter(i=>/^ean:\d+$/.test(i.pid||'')&&!extOf(i)).map(i=>i.pid))];
  const r=await Promise.allSettled(ids.map(async id=>{const j=await getJson(OFF+id.slice(4)+'.json?fields=nutriments');xc[id]={x:offX(j?.product?.nutriments||{})}}));
  if(ids.length)ls.set('gym.foodx',xc);return r.every(x=>x.status==='fulfilled');
}
const fx=v=>String(v>=100?Math.round(v):v>=1?r1(v):+v.toPrecision(2)).replace('.',',');
function overview(){
  const d=cur,a=itemsOf(d),t=total(a),N=a.length;
  const body=st=>{
    const rows=EXT.map(([k,,n,u,g,ref,max])=>{let v=0,c=0;for(const i of a){const q=extOf(i)?.[k];if(typeof q==='number'){v+=q*i.g/100;c++}}return {n,u,g,ref,max,v,c}});
    const row=x=>{const pc=x.ref?Math.round(x.v/x.ref*100):null;return `<div class="fnr"><span class="lbl">${x.n}${x.c<N?`<small>bekend bij ${x.c} van ${N}</small>`:''}</span><span class="fnv"><b>${fx(x.v)} ${x.u}</b>${pc!=null?`<small${x.max&&pc>100?' class="over"':''}>${pc}% van ${x.max?'max. ':''}${nl(x.ref)} ${x.u}</small>`:''}</span></div>`};
    const no=rows.filter(x=>!x.c).map(x=>x.n);
    return `<div class="group" style="padding:16px;margin-bottom:0"><div class="fmac l">${NUT.slice(0,2).map(([k,n,u])=>`<span><small>${n}</small><b style="font-size:28px">${show(t[k],'kcal')}${u==='g'?' g':''}</b>${goals[k]?`<div class="bar"><i style="width:${Math.min(100,t[k]/goals[k]*100)}%"></i></div><small>van ${goals[k]} ${u}</small>`:''}</span>`).join('')}</div>
      <div class="fmac l" style="margin-top:14px">${NUT.slice(2).map(([k,n])=>`<span><small>${n}</small><b>${show(t[k],'kcal')} g</b>${goals[k]?`<small>van ${goals[k]} g</small>`:''}</span>`).join('')}</div></div>
     ${N?EXG.map((h,g)=>{const q=rows.filter(x=>x.g===g&&x.c);return q.length?`<p class="hd">${h}</p><div class="group">${q.map(row).join('')}</div>`:''}).join(''):'<p class="empty">Nog niets ingevuld op deze dag.</p>'}
     <p class="note" role="status">${st===0?'Voedingsstoffen ophalen...':st===2?'Niet alles kon worden opgehaald. Open dit scherm later nog eens.':''}</p>
     ${N&&st?`${no.length?`<p class="hd">Geen gegevens</p><p class="meta" style="margin:0 16px">${no.join(', ')}</p>`:''}
     <p class="meta" style="margin:14px 16px 0">Staat er dat iets niet bij alle producten bekend is, dan kreeg je er waarschijnlijk meer van binnen. Percentages zijn van de Europese dagwaarde voor een gemiddelde volwassene.</p>`:''}
     <button class="big tint" id="oG" style="margin-top:16px">${goals.kcal?'Dagdoelen aanpassen':'Dagdoelen instellen'}</button>`};
  const put2=st=>{$('oB').innerHTML=body(st);$('oG').onclick=goalSheet};
  const id=open('Dagoverzicht · '+dname(d).replace(/^./,c=>c.toUpperCase()),'<div id="oB"></div>',()=>put2(0));
  fillX(a).then(ok=>{if(id===flow&&$('oB'))put2(ok?1:2)});
}
// uit welke producten komen de calorieën, eiwit, koolhydraten of vet van deze dag? hoogste bovenaan
function source(k){
  const d=cur,a=itemsOf(d),t=total(a);
  open('Waar zit het in? · '+dname(d).replace(/^./,c=>c.toUpperCase()),'<div id="sB"></div>',b=>{
    const show2=()=>{
      const [,n,u]=NUT.find(x=>x[0]===k),g=goals[k],un=u==='g'?' g':' kcal',val=v=>show(v,k)+un;
      const rows=a.map(x=>({x,v:amt(x,k)})).sort((q,w)=>w.v-q.v),has=q=>q.v>=(k==='kcal'?.5:.05),yes=rows.filter(has),no=[...new Set(rows.filter(q=>!has(q)).map(q=>q.x.n))];
      $('sB').innerHTML=`<div class="seg fsg" role="group" aria-label="Kies wat je wilt zien">${NUT.map(([q,l])=>`<button data-k="${q}" aria-pressed="${q===k}">${l}</button>`).join('')}</div>
       <div class="fk" style="margin:16px 0 0"><b>${val(t[k])}</b><span>${g?'van '+g+un:''}</span></div>
       ${yes.length?`<div class="group" style="margin-top:12px">${yes.map(({x,v})=>{const pc=v/t[k]*100;return `<div class="fsr"><div><span class="lbl">${esc(x.n)}<small>${esc(recOf(x,x)&&x.s?.[0]?porLbl(x):nl(x.g)+' '+x.u)} · ${mealN(x.m)}</small></span><span class="fnv"><b>${val(v)}</b><small>${pc<1?'minder dan 1':Math.round(pc)}%</small></span></div><div class="bar"><i style="width:${pc}%"></i></div></div>`}).join('')}</div>`:`<p class="empty">${a.length?'Niets in wat je deze dag hebt ingevuld.':'Nog niets ingevuld op deze dag.'}</p>`}
       ${no.length&&yes.length?`<p class="hd">Geen ${n.toLowerCase()}</p><p class="meta" style="margin:0 16px">${no.map(esc).join(', ')}</p>`:''}
       <button class="big tint" id="sO" style="margin-top:16px">Alle voedingsstoffen</button>`;
      $('sO').onclick=overview;
    };
    b.addEventListener('click',ev=>{const q=ev.target.closest('[data-k]');if(q){k=q.dataset.k;show2();b.querySelector(`[data-k="${k}"]`).focus()}});
    show2();
  });
}
function goalSheet(){
  const w=weight();
  open('Dagdoelen',`<p class="meta" style="margin:0 0 4px">Laat leeg wat je niet wilt bijhouden.</p><div class="std" style="grid-template-columns:repeat(2,minmax(0,1fr))">${NUT.map(([k,n,u])=>`<div><label for="g-${k}">${n} (${u})</label><input class="txt" id="g-${k}" inputmode="numeric" value="${goals[k]||''}"></div>`).join('')}</div>
   <p class="hd" style="margin:12px 0 0">Eiwit bij krachttraining: vaak 1,6 tot 2,2 g per kilo${w?`. Bij ${nl(w)} kg is dat ${Math.round(w*1.6)} tot ${Math.round(w*2.2)} g`:' lichaamsgewicht'}.</p>
   <button class="big" id="gOk" style="margin-top:16px">Bewaar</button>`,()=>{$('gOk').onclick=()=>{const o={};for(const [k] of NUT){const v=pos($('g-'+k).value,20000);if(v)o[k]=Math.round(v)}goals=o;ls.set('gym.foodg',goals);put('state/food',goals);close();render();toast('Doelen bewaard')}});
}
function saveMeal(meal){
  const a=itemsOf(cur).filter(x=>x.m===meal);if(!a.length)return;
  open('Vaste maaltijd bewaren',`<p class="meta" style="margin:0 0 12px">${a.map(x=>esc(x.n)).join(', ')}</p><div class="fld"><label for="mN">Naam</label><input class="txt" id="mN" value="${esc(mealN(meal))}"></div><button class="big" id="mOk" style="margin-top:16px">Bewaar</button>`,()=>{
    $('mOk').onclick=()=>{const n=$('mN').value.trim().slice(0,60);if(!n)return toast('Geef de maaltijd een naam');const m={id:uid(),n,items:a.map(x=>({...x}))};meals=[...meals,m];saveMeals();put('foodm/'+m.id,m);close();toast(n+' bewaard als vaste maaltijd')}});
}

// ---- scherm ----
const ico='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M8 8v8M12 8v8M16 8v8"/></svg>';
function week(){
  const ds=Array.from({length:7},(_,i)=>shift(cur,i-6)),v=ds.map(d=>total(itemsOf(d))),n=v.filter(x=>x.kcal>0);if(n.length<2)return '';
  const mx=Math.max(goals.kcal||0,...v.map(x=>x.kcal)),avg=k=>show(n.reduce((s,x)=>s+x[k],0)/n.length,'kcal');
  return `<p class="hd">Zeven dagen</p><div class="group" style="padding:14px 16px"><div class="fwk">${ds.map((d,i)=>`<button data-a="fgo" data-d="${d}" aria-label="${esc(dname(d))}: ${show(v[i].kcal,'kcal')} kcal"${d===cur?' aria-current="date"':''}><span><i style="height:${v[i].kcal/mx*100}%"></i></span><small>${asDate(d).toLocaleDateString('nl-NL',{weekday:'short'}).slice(0,2)}</small></button>`).join('')}</div>
   <p class="meta" style="margin-top:10px">Gemiddeld <b>${avg('kcal')} kcal</b> en <b>${avg('p')} g eiwit</b> op ${n.length} ingevulde dagen</p></div>`;
}
function draw(m){
  $('navL').innerHTML='';$('navT').textContent='';
  const a=itemsOf(cur),t=total(a),gk=goals.kcal,left=gk?Math.round(gk-t.kcal):null;
  m.innerHTML=`<h1 style="margin-bottom:8px">Voeding</h1>
   <div class="fday"><button class="nb" data-a="fday" data-n="-1" aria-label="Vorige dag">&#8249;</button><b>${esc(dname(cur))}</b><button class="nb r" data-a="fday" data-n="1" aria-label="Volgende dag"${cur>=today()?' disabled':''}>&#8250;</button></div>
   <div class="hero cb"><button class="cb" data-a="fsrc" data-k="kcal" aria-label="Calorieën per product: ${show(t.kcal,'kcal')} kcal"><div class="fk"><b>${show(t.kcal,'kcal')}</b><span>${gk?'van '+gk+' kcal':'kcal'}</span><em>${left==null?'':left>=0?'nog '+left:Math.abs(left)+' erboven'}</em></div>
    ${gk?`<div class="bar"><i style="width:${Math.min(100,t.kcal/gk*100)}%"></i></div>`:''}</button>
    <div class="fmac l">${NUT.slice(1).map(([k,n])=>`<button class="cb" data-a="fsrc" data-k="${k}" aria-label="${n} per product: ${show(t[k],'kcal')} gram"><small class="fgo">${n}<i>&#8250;</i></small><b>${show(t[k],'kcal')} g</b>${goals[k]?`<div class="bar"><i style="width:${Math.min(100,t[k]/goals[k]*100)}%${t[k]>=goals[k]&&k==='p'?';background:var(--green)':''}"></i></div><small>van ${goals[k]} g</small>`:''}</button>`).join('')}</div><button class="cb fmo" data-a="fover">Alle voedingsstoffen<i>&#8250;</i></button></div>
   <button class="big" data-a="fscan">${ico} Barcode scannen</button>
   ${MEALS.map(([k,n])=>{const x=a.filter(q=>q.m===k);return `<div class="fmh"><p class="hd"><b>${n}</b>${x.length?' '+show(total(x).kcal,'kcal')+' kcal · '+Math.round(total(x).p)+' g eiwit':''}</p>${x.length>1?`<button class="nb" data-a="fsave" data-m="${k}">Bewaar</button>`:''}</div><div class="group">${x.map(q=>`<button class="rowb" data-a="fitem" data-id="${esc(q.id)}"><span class="lbl">${esc(q.n)}<small>${recOf(q,q)&&q.s?.[0]?porLbl(q):nl(q.g)+' '+q.u} · ${show(amt(q,'p'))} g eiwit</small></span><span class="fv">${show(amt(q,'kcal'),'kcal')}</span></button>`).join('')}<button class="rowb fadd" data-a="fadd" data-m="${k}">Toevoegen</button></div>`}).join('')}
   ${week()}
   <p class="note">Productgegevens van <a href="https://nl.openfoodfacts.org" target="_blank" rel="noopener" style="color:var(--blue)">Open Food Facts</a>, ingevuld door vrijwilligers.</p>`;
}
function click(a,t){
  if(a==='fscan')scan(mealNow());
  else if(a==='fadd')add(t.dataset.m);
  else if(a==='fover')overview();
  else if(a==='fsrc')source(t.dataset.k);
  else if(a==='fsave')saveMeal(t.dataset.m);
  else if(a==='fday'){const d=shift(cur,+t.dataset.n);if(d<=today()){cur=d;render()}}
  else if(a==='fgo'){cur=t.dataset.d;render()}
  else if(a==='fitem'){const it=itemsOf(cur).find(x=>x.id===t.dataset.id);if(it)portion(it,it.m,it)}
  else return false;
  return true;
}
// na een nacht op de achtergrond weer op vandaag beginnen
let seen=today();document.addEventListener('visibilitychange',()=>{const n=today();if(!document.hidden&&seen!==n){if(cur===seen){cur=n;if(!isOpen())render()}seen=n}});

// ---- sync en back-up ----
function load(k,v,to){
  if(k.startsWith('food/')){const d=k.slice(5),items=cleanItems(v?.items);if(okDay(d)&&items.length)to.days[d]={d,items,m:v.m||0}}
  else if(k.startsWith('foodp/')){const c=v&&cleanItem({...v,pid:null});if(c)to.prods[k.slice(6)]={id:k.slice(6),n:c.n,b:c.b,u:c.u,s:c.s||[],kcal:c.kcal,p:c.p,c:c.c,f:c.f,...(c.x&&{x:c.x}),...(cleanR(v.r)&&{r:cleanR(v.r)})}}
  else if(k.startsWith('foodf/')){const c=v&&cleanItem({...v,pid:null}),id=k.slice(6);if(c)to.favs[id]=asProd({...c,r:cleanR(v.r)},id)}
  else if(k.startsWith('foodm/')){const items=cleanItems(v?.items);if(v?.n&&items.length)to.meals.push({id:k.slice(6),n:String(v.n).slice(0,60),items})}
  else if(k==='state/food'){to.goals={};for(const [q] of NUT){const x=pos(v?.[q],20000);if(x)to.goals[q]=x}}
}
const store=()=>{ls.set('gym.food',days);ls.set('gym.foodp',prods);saveFavs();saveMeals();ls.set('gym.foodg',goals)};
// rijen uit het account, met wat nog in de wachtrij staat eroverheen
function pull(rows,pending){
  const to={days:{},prods:{},favs:{},meals:[],goals:{}};
  for(const r of rows)if(!(r.k in pending))load(r.k,r.v,to);
  for(const k in pending)if(!pending[k]?.__del)load(k,pending[k],to);
  ({days,prods,favs,meals,goals}=to);store();
}
const dump=()=>({days:Object.values(days),prods:Object.values(prods),favs:Object.values(favs),meals,goals});
// back-up terugzetten: vult aan, overschrijft geen dagen die er al zijn
function restore(d){
  if(!d)return 0;const to={days:{},prods:{},favs:{},meals:[],goals:{}};let n=0;
  for(const x of d.days||[])load('food/'+x?.d,x,to);for(const x of d.prods||[])if(x?.id)load('foodp/'+x.id,x,to);for(const x of d.favs||[])if(x?.id)load('foodf/'+x.id,x,to);for(const x of d.meals||[])if(x?.id)load('foodm/'+x.id,x,to);load('state/food',d.goals,to);
  for(const k in to.days)if(!days[k]){days[k]=to.days[k];put('food/'+k,days[k]);n++}
  for(const k in to.prods)if(!prods[k]){prods[k]=to.prods[k];put('foodp/'+k,prods[k])}
  for(const k in to.favs)if(!favs[k]){favs[k]=to.favs[k];put('foodf/'+k,favs[k])}
  for(const m of to.meals)if(!meals.some(x=>x.id===m.id)){meals.push(m);put('foodm/'+m.id,m)}
  if(!Object.keys(goals).length&&Object.keys(to.goals).length){goals=to.goals;put('state/food',goals)}
  store();return n;
}
// voor het beginscherm: totaal van vandaag, doelen en de laatste ingevulde dag
const day=()=>({t:total(itemsOf(today())),g:goals,last:Object.keys(days).sort().pop()});
return {draw,click,pull,dump,restore,day};
};
