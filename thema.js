// donker na zonsondergang, licht na zonsopkomst. Tijden voor het midden van Nederland; wordt in <head> geladen, voordat er iets te zien is
window.Thema=(()=>{
const LAT=52.1,LON=5.2,R=Math.PI/180,DAY=864e5,get=()=>{try{return JSON.parse(localStorage.getItem('gym.theme'))||'auto'}catch{return'auto'}};
// zonsopkomst en -ondergang (ms) van de dag waarin t valt
function sun(t){const n=Math.floor(t/DAY)+2440588-2451545+.0008-LON/360,M=(357.5291+.98560028*n)%360,C=1.9148*Math.sin(M*R)+.02*Math.sin(2*M*R)+.0003*Math.sin(3*M*R),L=(M+C+282.9372)%360,
  noon=2451545+n+.0053*Math.sin(M*R)-.0069*Math.sin(2*L*R),d=Math.asin(Math.sin(L*R)*Math.sin(23.44*R)),h=Math.acos((Math.sin(-.833*R)-Math.sin(LAT*R)*Math.sin(d))/(Math.cos(LAT*R)*Math.cos(d)))/R/360,ms=j=>(j-2440587.5)*DAY;
  return{up:ms(noon-h),down:ms(noon+h)}}
const mq=matchMedia('(prefers-color-scheme: dark)');
const night=(t=Date.now())=>{const s=sun(t);return t<s.up||t>=s.down};
function apply(){const v=get(),dark=v==='dark'||(v!=='light'&&(mq.matches||night()));
  document.documentElement.dataset.theme=dark?'dark':'light';document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.content=dark?'#000000':'#f2f2f7'})}
apply();mq.addEventListener?.('change',apply);setInterval(apply,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply()});
return{get,sun,night,apply,set(v){try{localStorage.setItem('gym.theme',JSON.stringify(v))}catch{}apply()}}})();
