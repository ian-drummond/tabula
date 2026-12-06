
"use strict";
/* ---------- constants ---------- */
const SPHERES=["💼 Veracross","🎓 Gordon College","🏕️ Asbury Grove","📚 Core Homeschool Learning","🏠 Personal"];
const DEFAULT_SPHERE="🏠 Personal";
const SPH_KEY={veracross:0,gordon:1,asbury:2,core:3,personal:4,home:4};
const WD=["S","M","T","W","R","F","S"],WDN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],WDL=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const FIELDS=[["person","People"],["coll","Collection"],["event","Event"],["sphere","Sphere"],["kind","Kind"],["list","List"],["status","Status"],["star","Priority"],["carried","Migrated"],["month","Month"],["date","Logged"],["due","Due / day"],["source","Source"]];
const SORTS=[["date","Due / day"],["logged","Logged"],["text","Title"],["star","Priority"],["status","Status"],["created","Added"]];
const ATN=window.tabulaAttention;
/* settings that follow the owner across devices (src/prefs.ts): read from localStorage as before, changed only through PREF.set.
   When another device's settings arrive, the cached ones are dropped and the page redrawn. */
const PREF=window.tabulaPrefs||{set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(_){}},event:"tabula:prefs"};
window.addEventListener(PREF.event,()=>{CAP=ATN.priorityCap(localStorage.getItem("bj_prio_cap"));S._dash=null;if(S.ready)bgRender()});
/* the daily priority cap is a setting (bj_prio_cap, synced); 3 by default */
let CAP=ATN.priorityCap(localStorage.getItem("bj_prio_cap"));
/* due periods, durations and capacity (src/dates.ts): a task due within a week or a month, `minutes` on a task */
const DT=window.tabulaDates;
/* short descriptive titles (src/titles.ts): needsTitle, localTitle, splitTitle */
const TT=window.tabulaTitles;
const TL=window.tabulaLessons;
const TS=window.tabulaSensitive;
/* the Timeline layout (src/timeline.ts): coming up, a Today line, then the past by year and month */
const TLN=window.tabulaTimeline;
/* what each day held, for the Month grid, the Year in days and photos on a timeline (src/dayActivity.ts) */
const DAYS=window.tabulaDays;
/* lenses and the Digest for a page's connected items (src/lens.ts, src/digest.ts; docs/product/plan-connected-views.md) */
const LNS=window.tabulaLens,DG=window.tabulaDigest;
/* ---------- interface icons: one 16-pt line set (docs/DESIGN.md: no emoji in the interface) ---------- */
const ICON={
 today:'<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/><circle cx="8" cy="10.2" r="1.3" fill="currentColor" stroke="none"/>',
 inbox:'<path d="M2 9.5 4 3h8l2 6.5V13H2z"/><path d="M2 9.5h3.5l1 1.5h3l1-1.5H14"/>',
 review:'<circle cx="8" cy="8" r="6"/><path d="m5.5 8 1.8 1.8 3.5-3.5"/>',
 tasks:'<path d="M7 4h6.5M7 8h6.5M7 12h6.5"/><path d="m2 4 1 1 1.7-1.9M2 8l1 1 1.7-1.9M2 12l1 1 1.7-1.9"/>',
 next:'<path d="M3 8h9.5M9 4.5 12.5 8 9 11.5"/>',
 waiting:'<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.3 1.5"/>',
 someday:'<path d="M4.3 12a3 3 0 0 1 .3-6A4 4 0 0 1 12 6.4 2.8 2.8 0 0 1 11.8 12z"/>',
 notes:'<path d="M4 2h5.5L13 5.5V14H4z"/><path d="M9.5 2v3.5H13M6.5 8.5h4M6.5 11h4"/>',
 docs:'<path d="M4 2h5.5L13 5.5V14H4z"/><path d="M9.5 2v3.5H13M6.5 12l4-4M7.5 8h3v3"/>',
 people:'<circle cx="8" cy="5.5" r="2.5"/><path d="M3 14a5 5 0 0 1 10 0"/>',
 events:'<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/><path d="M5.5 9.5h2M5.5 11.5h5"/>',
 colls:'<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
 images:'<rect x="2" y="3" width="12" height="10" rx="2"/><circle cx="6" cy="7" r="1.3"/><path d="m2.5 12 3.5-3 2.5 2 2-1.5 3 2.5"/>',
 view:'<path d="M4.5 2h7v12L8 11.2 4.5 14z"/>',
 gear:'<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.7M8 12.5v1.7M1.8 8h1.7M12.5 8h1.7M3.6 3.6l1.2 1.2M11.2 11.2l1.2 1.2M3.6 12.4l1.2-1.2M11.2 4.8l1.2-1.2"/>',
 sidebar:'<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M6.2 3v10"/>',
 chev:'<path d="m6 4 4 4-4 4"/>',
 more:'<circle cx="3.5" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1.2" fill="currentColor" stroke="none"/>',
 plus:'<path d="M8 3v10M3 8h10"/>',
 check:'<path d="m3.5 8.5 3 3 6-7"/>',
 menu:'<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
 back:'<path d="M13 8H3M7.5 3.5 3 8l4.5 4.5"/>',
 close:'<path d="M4 4l8 8M12 4l-8 8"/>',
 filter:'<path d="M2 4h12M4 8h8M6 12h4"/>',
 viewopts:'<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6h12M6 6v7.5"/>',
 expand:'<path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9"/>',
 fwd:'<path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5"/>',
 ask:'<path d="M3 3h10a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H8.5l-3 2.5V11.5H3A1.5 1.5 0 0 1 1.5 10V4.5A1.5 1.5 0 0 1 3 3z"/>',
 chevd:'<path d="m4 6 4 4 4-4"/>',
 chevl:'<path d="M10 2.5 4.5 8l5.5 5.5"/>',
 mic:'<rect x="6" y="1.8" width="4" height="7.4" rx="2"/><path d="M3.5 7.6a4.5 4.5 0 0 0 9 0M8 12.1v2.1"/>',
 up:'<path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7"/>'
};
Object.assign(ICON,{clip:'<path d="M12.6 7.6 8 12.2a3.1 3.1 0 0 1-4.4-4.4l5-5a2.1 2.1 0 0 1 3 3l-5 5a1 1 0 0 1-1.5-1.4l4.4-4.4"/>',chain:'<path d="M6.8 9.2a2.3 2.3 0 0 0 3.2 0l2.4-2.4a2.3 2.3 0 0 0-3.2-3.2l-.8.8M9.2 6.8a2.3 2.3 0 0 0-3.2 0L3.6 9.2a2.3 2.3 0 0 0 3.2 3.2l.8-.8"/>'});
Object.assign(ICON,{pin:'<path d="M6 2.5h4l-.6 4.2 2.1 2H4.5l2.1-2z"/><path d="M8 8.7v4.8"/>',search:'<circle cx="7" cy="7" r="4.3"/><path d="m10.3 10.3 3.2 3.2"/>',chev2:'<path d="m3.5 4 4 4-4 4M8.5 4l4 4-4 4"/>',edit:'<path d="M2.5 13.5l.7-3.1L10.9 2.7a1.6 1.6 0 0 1 2.3 2.3L5.6 12.8z"/><path d="M9.6 4l2.4 2.4"/>',migrate:'<path d="M3 12.5V9.5a3 3 0 0 1 3-3h7M10 3.5l3 3-3 3"/>',clock:'<circle cx="8" cy="8.5" r="5.3"/><path d="M8 5.8v2.9l1.9 1.2"/>',tag:'<path d="M2.5 3.2v4.1l6.2 6.2a1 1 0 0 0 1.4 0l3.4-3.4a1 1 0 0 0 0-1.4L7.3 2.5H3.2a.7.7 0 0 0-.7.7z"/><circle cx="5.4" cy="5.4" r="1"/>',selbox:'<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M5.5 8.2l1.8 1.8 3.4-3.8"/>',swap:'<path d="M3 5h9M9 2l3 3-3 3M13 11H4M7 8l-3 3 3 3"/>',unlink:'<path d="M6.8 9.2 5.4 10.6a2.3 2.3 0 0 1-3.2-3.2L3.6 6M9.2 6.8l1.4-1.4a2.3 2.3 0 0 1 3.2 3.2L12.4 10"/><path d="M5 5 3.3 3.3M11 11l1.7 1.7"/>',resize:'<path d="M2 8h12M5 5 2 8l3 3M11 5l3 3-3 3"/>',minimize:'<path d="M3.5 12.5h9"/>',lock:'<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"/>',bang:'<path d="M8 2.5v7"/><circle cx="8" cy="12.7" r=".7" fill="currentColor"/>',sort:'<path d="M2 4h3.5M8.5 4H14M2 8h7.5M12.5 8H14M2 12h1.5M6.5 12H14"/><circle cx="7" cy="4" r="1.5"/><circle cx="11" cy="8" r="1.5"/><circle cx="5" cy="12" r="1.5"/>',refresh:'<path d="M13 8a5 5 0 1 1-1.6-3.7"/><path d="M13 2.8v2.7h-2.7"/>',grip:'<circle cx="6" cy="4" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="4" r="1" fill="currentColor" stroke="none"/><circle cx="6" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="6" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="12" r="1" fill="currentColor" stroke="none"/>'});
function ic(n,c){return`<svg class="ic${c?" "+c:""}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]||""}</svg>`}
function sphLabel(sp){return`<i class="dot" style="background:${tintFor("sphere:"+sp)}"></i>${esc(sphName(sp))}`}
function sphName(sp){return String(sp).replace(/^[\p{Extended_Pictographic}️‍\s]+/u,"")||String(sp)}
/* ---------- state ---------- */
const BR=()=>window.tabulaBrand||{name:"Second Thoughts",slug:"second-thoughts",tagline:""};
const S={imgs:[],assets:null,reveal:{},relTab:"event",orgs:[],items:[],people:[],events:[],colls:[],props:[],views:[],ready:false,db:null,sample:null,mcp:null,dl:null,dict:null,
  view:"daily",ptabs:[],showTr:{},arg:"",date:today(),range:"day",expanded:{},moreOpen:{},detailMode:'auto',mopen:{},prioOpen:false,dgroup:null,filt:{},fq:{},adv:{},modes:{},groups:{},sorts:{},tabs:{},base:{},fields:{chips:1,detail:1,due:1},
  q:"",busy:"",loadErr:"",collapsed:{},trail:false};
let SEED_TRIED=false,qaTarget=null;
function today(){return ymd(new Date())}
function ymd(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function pd(s){const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)}
function addDays(s,n){const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"x"}
function weekStart(s){const d=pd(s);d.setDate(d.getDate()-d.getDay());return ymd(d)}
function weekNo(s){const d=pd(s),j=new Date(d.getFullYear(),0,1);const st=new Date(j);st.setDate(j.getDate()-j.getDay());return Math.floor((d-st)/604800000)+1}
/* Dates read naturally everywhere, always with the day of the week; the year only when it isn't this year (docs/DESIGN.md, Copy).
   shortDate "Mon, Nov 9" · longDate "Monday, Nov 9" · dlabel "Today · Tuesday, Dec 1" · groupLabel for group headings. */
const yrSfx=d=>d.getFullYear()!==new Date().getFullYear()?", "+d.getFullYear():"";
function dlabel(s){return natDay(s)}
function longDate(s){const d=pd(s);return WDL[d.getDay()]+", "+MON[d.getMonth()]+" "+d.getDate()+yrSfx(d)}
function groupLabel(k){k=String(k==null?"":k);if(/^\d{4}-\d\d-\d\d$/.test(k))return natDay(k);{const p=DT.groupKeyLabel(k,today());if(p)return p}
  if(/^\d{4}-\d\d$/.test(k)){const[y,m]=k.split("-");return["January","February","March","April","May","June","July","August","September","October","November","December"][+m-1]+" "+y}
  return k}
function shortDate(s){if(!/^\d{4}-\d\d-\d\d/.test(String(s||"")))return String(s||"");const d=pd(String(s).slice(0,10));return WDN[d.getDay()]+", "+MON[d.getMonth()]+" "+d.getDate()+yrSfx(d)}
function rel(s){if(!s)return"";const t=today(),n=Math.round((pd(s)-pd(t))/86400000);
  if(n===0)return"Today";if(n===1)return"Tomorrow";if(n===-1)return"Yesterday";if(n>1&&n<7)return WDN[pd(s).getDay()];return shortDate(s)}
function toast(m,ms){const t=document.getElementById("toast");t.textContent=m;t.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display="none",ms||2800)}
function hue(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h}
function initials(n){const p=String(n).trim().split(/\s+/);return((p[0]||"?")[0]+(p.length>1?p[p.length-1][0]:"")).toUpperCase()}
function avatar(n,cls){return`<i class="av ${cls||""}" style="background:hsl(${hue(n)} 50% 42%)">${esc(initials(n))}</i>`}
/* ---------- data layer ---------- */
const COLS={caps:"caps",imgs:"imgs",orgs:"orgs",items:"items",people:"people",events:"events",colls:"colls",props:"props",views:"views",tags:"tags"};
function ref(c,id){return S.db.doc(c+"/"+id)}
/* A save is tried twice. If it still fails, the screen goes back to what is really stored and says so (roadmap 1.3). */
/* tags step 5b: an item is stored with its full tag list and its sphere, without `colls` (src/tags.ts › itemRecord). If the tags
   layer fails, the item is stored as it is, old fields and all, so nothing is lost. */
function itemRec(it){try{return TG.itemRecord(it,tagCat())}catch(e){return{...it}}}
/* the reverse, on load: `colls` comes back from the tags. Items read before the tag list arrived are read again once it has. */
const HYD=new WeakSet();
function hydrateItem(o){try{if(TG.hydrate(o,tagCat()))HYD.add(o)}catch(e){}return o}
function rehydrateItems(){S._tc=null;const c=tagCat();(S.items||[]).forEach(o=>{if(HYD.has(o)&&Array.isArray(o.tags))o.colls=TG.toLegacy(o.tags.filter(x=>typeof x==="string"),c).colls});S._m=null}
async function save(c,obj){if(!S.db){toast("Database not available");return false}if(c==="items")HYD.delete(obj);
  for(let t=0;t<2;t++){try{await ref(c,obj.id).set(c==="items"?itemRec(obj):{...obj});return true}catch(e){
    if(t===0&&navigator.onLine!==false){await new Promise(r=>setTimeout(r,800));continue}
    toast("Not saved ("+(navigator.onLine===false?"no connection":(e.message||e.code||"error"))+"). Showing what is stored.",7000);
    try{const d=await ref(c,obj.id).get();const a=S[c];if(Array.isArray(a)){const i=a.findIndex(x=>x.id===obj.id);if(d.exists){const o={id:obj.id,...d.data()};if(c==="items")hydrateItem(o);if(i<0)a.push(o);else a[i]=o}else if(i>=0)a.splice(i,1);if(c==="items")S._m=null;render()}}catch(_){}
    return false}}}
/* two devices (roadmap 1.4, src/merge.ts): a save that met another device's edit was merged; if both changed the same field,
   this device's value was kept and Undo puts the other device's back. A save to something deleted elsewhere is dropped. */
const CONFLICT_WORDS={text:"title",name:"name",detail:"notes",date:"day",due:"due date",time:"time",status:"status",sphere:"sphere",list:"list",star:"priority"};
window.addEventListener("tabula:conflict",e=>{const d=e.detail||{},L=S[d.coll],o=Array.isArray(L)?L.find(x=>x.id===d.id):null,nm="“"+String((o&&(o.text||o.name))||"This").slice(0,40)+"”";
  if(d.deleted){toast(nm+" was deleted on another device, so this change wasn't saved. Archived › Deleted can restore it.",7000);return}
  const cs=(d.conflicts||[]).filter(c=>c.field!=="tags"&&c.field!=="colls");if(!cs.length)return;
  const words=[...new Set(cs.map(c=>CONFLICT_WORDS[c.field]||c.field))].join(", ");
  toastUndo(nm+" was also changed on another device. Kept your "+words+"; Undo keeps the other.",async()=>{const x=Array.isArray(S[d.coll])?S[d.coll].find(y=>y.id===d.id):null;if(!x)return;
    cs.forEach(c=>{if(c.theirs===undefined)delete x[c.field];else x[c.field]=c.theirs});upsertLocal(d.coll,x);await save(d.coll,x);render()})});
async function del(c,id){try{await ref(c,id).delete()}catch(e){toast("Delete failed ("+(navigator.onLine===false?"no connection":"error")+")")}}
function upsertLocal(c,obj){if(c==="items"){S._m=null;S._tlv=(S._tlv||0)+1;if(obj.colls===undefined)hydrateItem(obj)}if(c==="colls"||c==="tags")S._tc=null;if(!S[c])S[c]=[];if((c==="people"||c==="colls")){const ak="arch_"+c;S[ak]=(S[ak]||[]).filter(x=>x.id!==obj.id);if(obj.archivedAt){S[c]=S[c].filter(x=>x.id!==obj.id);S[ak].push(obj);return}}const a=S[c];const i=a.findIndex(x=>x.id===obj.id);if(i<0)a.push(obj);else a[i]=obj}
async function saveItem(it){fixTime(it);if(!it.loggedAt&&!it.logged&&it.created&&Date.now()-it.created<60000)it.loggedAt=localIso();it.people=it.people||[];it.events=it.events||[];it.colls=it.colls||[];it.updated=Date.now();upsertLocal("items",it);await save("items",it);render()}
function subscribe(){
  const timer=setTimeout(()=>{if(!S.ready){S.loadErr="Still waiting for the database… your data may be out of date.";render()}},10000);
  let got=new Set();const names=Object.keys(COLS);
  names.forEach(c=>{
    S.db.collection(c).onSnapshot(snap=>{
      if(c==="items")S._m=null;if(c==="tags"||c==="colls")S._tc=null;
      S[c]=snap.docs.map(d=>{const o={id:d.id,...d.data()};if(c==="items"){hydrateItem(o);o.people=o.people||[];o.events=o.events||[];o.colls=o.colls||[]}if(c==="people"&&o.fullName!==undefined){if(o.fullName&&o.fullName!==o.name&&o.fullName.split(/\s+/).length>=o.name.split(/\s+/).length){o.akas=[...new Set([...(o.akas||[]),o.name])];o.name=o.fullName}delete o.fullName;o._fix=1}return o});
      if(c==="people"||c==="colls"){S["arch_"+c]=S[c].filter(o=>o.archivedAt);S[c]=S[c].filter(o=>!o.archivedAt)}
      if(c==="people")S.people.filter(x=>x._fix).forEach(x=>{delete x._fix;save("people",x)});
      if(c==="tags"||c==="colls")rehydrateItems();
      got.add(c);
      if(got.size>=names.length&&!S.ready){S.ready=true;clearTimeout(timer);S.loadErr="";Promise.resolve(maybeSeed()).then(()=>autoDedupeTasks()).then(()=>sweepTimes()).then(()=>reassignWhose().catch(()=>{})).then(()=>sweepPeople()).then(()=>purgeArchive()).then(()=>loadColors()).then(()=>loadTrust()).then(()=>migratePeopleNames()).then(()=>loadIgn()).then(()=>googleReturn()).then(()=>{render();launchCapture();fixSpheresOnce();bgEnrich();bgMine();bgFit();pullForwarded();setTimeout(()=>placePhotos(),1500)}).catch(()=>{})}
      bgRender();
    },err=>{S.loadErr="Database error: "+(err.code||err.message);render()});
  });
}
async function maybeSeed(){
  if(SEED_TRIED)return;SEED_TRIED=true;
  const SEEDV=5;let meta=null;
  try{const m=await S.db.doc("meta/seed").get();meta=m.exists?m.data():null}catch(e){}
  const ver=meta?meta.v:(S.items.length?1:0);
  if(ver>=SEEDV)return;
  try{
    if(window.tabulaApp)return;const r=await fetch("seed.json");if(!r.ok)return;const seed=await r.json();
    if(ver<5){
      const old=S.items.filter(i=>/^ev/.test(i.id));
      const edited=old.filter(i=>i.updated),fresh=old.filter(i=>!i.updated);
      S.busy="Upgrading imported logs (deduped, one task = one record)…";render();
      for(let i=0;i<fresh.length;i+=15)await Promise.all(fresh.slice(i,i+15).map(o=>del("items",o.id)));
      S.items=S.items.filter(i=>!fresh.includes(i));
      for(const c of ["people","events","colls"]){const o=S[c].filter(x=>/^(p|e|c)-/.test(x.id)&&!x.edited);for(let i=0;i<o.length;i+=15)await Promise.all(o.slice(i,i+15).map(x=>del(c,x.id)));S[c]=S[c].filter(x=>!o.includes(x))}
      const am={};(seed.people||[]).forEach(pp=>(pp.akas||[]).forEach(a=>am["p-"+slug(a)]=pp.id));
      for(const it of edited){const np=[...new Set((it.people||[]).map(x=>am[x]||x))];if(np.join()!==(it.people||[]).join()){it.people=np;await save("items",it)}}
      const em=seed.entityMap||{};for(const it of edited){const ne=[...new Set((it.events||[]).map(x=>em[x]||x))];if(ne.join()!==(it.events||[]).join()){it.events=ne;await save("items",it)}}
      for(const sp of seed.people||[]){const ex=S.people.find(x=>x.id===sp.id);if(ex&&ex.edited){let ch=false;for(const f of["email","phone","company","role","rel"])if(!ex[f]&&sp[f]){ex[f]=sp[f];ch=true}if(ch)await save("people",ex)}}
      seed.items=(seed.items||[]).filter(n=>!edited.some(e=>e.date===n.date&&e.kind===n.kind&&sameEv(e.text,n.text)));
      seed.people=(seed.people||[]).filter(pp=>!S.people.some(x=>x.id===pp.id));
      seed.events=(seed.events||[]).filter(pp=>!S.events.some(x=>x.id===pp.id));
      seed.colls=(seed.colls||[]).filter(pp=>!S.colls.some(x=>x.id===pp.id));
    }
    await importBundle(seed,"Seeded from Evernote Bullet Journal");
    await S.db.doc("meta/seed").set({v:SEEDV,at:Date.now()});
  }catch(e){S.busy="";toast("Seeding failed: "+(e.code||e.message))}
}
async function importBundle(b,msg){
  const jobs=[];
  for(const c of Object.keys(COLS)){(b[c]||[]).forEach(o=>{if(!o.id)o.id=uid(c[0]);jobs.push([c,o])})}
  S.busy="Importing "+jobs.length+" records…";render();
  for(let i=0;i<jobs.length;i+=15)await Promise.all(jobs.slice(i,i+15).map(([c,o])=>save(c,o)));
  if(b.meta&&S.db){try{if(Array.isArray(b.meta.spheres)&&b.meta.spheres.length)await S.db.doc("meta/spheres").set({list:b.meta.spheres});if(b.meta.trust){S.trust=b.meta.trust;await saveTrust()}if(b.meta.maint)await S.db.doc("meta/maint").set(b.meta.maint)}catch(e){}}
  S.busy="";toast((msg||"Imported")+": "+jobs.length+" records");render();
}
/* ---------- duplicates & helpers ---------- */
const TPAT="(?:noon|midnight|\\d{1,2}(?::\\d{2})?\\s*(?:[ap]\\.?m\\.?|[ap](?![a-z]))|(?:[01]?\\d|2[0-3]):[0-5]\\d)";
const TIMERE=new RegExp("^\\s*("+TPAT+"(?:\\s*[-–]\\s*"+TPAT+")?)\\s*[-–:]?\\s+(?=\\S)","i");
const TFIND=new RegExp("\\b("+TPAT+")","i");
function normTime(s){s=String(s||"").trim();if(/^all[ -]?day$/i.test(s))return"all day";const m=s.match(new RegExp("^[^\\d\\w]*("+TPAT+")","i"));if(!m)return"";let t=m[1].toLowerCase().replace(/\./g,"");
  if(t==="noon")return"12:00 PM";if(t==="midnight")return"12:00 AM";
  const x=t.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?m?$/);if(!x)return"";let h=+x[1],mi=x[2]||"00",ap=x[3];
  if(!ap){if(h>23)return"";ap=h>=12?"p":"a";if(h>12)h-=12;if(h===0)h=12}else{if(h<1||h>12)return""}
  return h+":"+mi+" "+(ap==="p"?"PM":"AM")}
function normRange(s){s=String(s||"").trim();const parts=s.split(/\s*[-–]\s*/);if(parts[1]&&/^\d{1,2}(:\d\d)?$/.test(parts[0])){const ap=(parts[1].match(/[ap]\.?m?\.?$/i)||[""])[0];if(ap)parts[0]+=ap}const a=normTime(parts[0]);if(!a)return s;const b=parts[1]?normTime(parts[1]):"";return b?a+" – "+b:a}
function cleanTitle(it){const m=String(it.text||"").match(TIMERE);return{t:m?it.text.replace(TIMERE,""):it.text,time:normRange(it.time||(m?m[1]:""))}}
function evKey(t){return String(t||"").toLowerCase().replace(TIMERE,"").replace(/^\s*ian:\s*/,"").replace(/@.*$/,"").replace(/<>/g," ").replace(/\bwith\b/g,"w").replace(/\bw\/\s*/g,"w ").replace(/[^a-z0-9]+/g," ").trim()}
function sameEv(a,b){const x=evKey(a),y=evKey(b);if(!x||!y)return false;if(x===y)return true;if(x.length>=8&&y.length>=8&&(x.startsWith(y)||y.startsWith(x)))return true;const A=new Set(x.split(" ")),B=new Set(y.split(" "));let c=0;A.forEach(w=>B.has(w)&&c++);return c/Math.max(A.size,B.size)>=0.8&&Math.min(A.size,B.size)>=2}
const richer=(a,b)=>((b.detail||"").length-(a.detail||"").length)||((b.people||[]).length-(a.people||[]).length)||((a.created||0)-(b.created||0));
function dupGroups(list){
  const out=[],byKey=new Map();
  list.filter(i=>i.kind==="task"||i.kind==="event").forEach(i=>{const k=i.date+"|"+i.kind;if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(i)});
  byKey.forEach(arr=>{const used=new Set();arr.forEach(a=>{if(used.has(a.id))return;const g=[a];used.add(a.id);arr.forEach(b=>{if(!used.has(b.id)&&sameEv(a.text,b.text)){g.push(b);used.add(b.id)}});if(g.length>1)out.push(g.sort(richer))})});
  return out;
}
function dedupeShow(list){const drop=new Set();dupGroups(list).forEach(g=>g.slice(1).forEach(i=>drop.add(i.id)));return list.filter(i=>!drop.has(i.id))}
function pendingMerges(){return new Set(S.props.filter(p=>(p.status==="pending"||p.status==="snoozed")&&p.kind==="merge").map(p=>p.keepId))}
function dupCount(){const pm=pendingMerges();return dupGroups(V().filter(i=>i.kind==="task"||i.kind==="event")).filter(g=>!pm.has(g[0].id)).length}
async function proposeMerges(date){
  const pm=pendingMerges();let n=0;
  for(const g of dupGroups(V().filter(i=>(i.kind==="task"||i.kind==="event")&&(!date||i.date===date)))){
    if(pm.has(g[0].id))continue;
    await addProp({kind:"merge",date:g[0].date,keepId:g[0].id,dropIds:g.slice(1).map(i=>i.id),reason:"Same "+g[0].kind+" appears "+g.length+"× on this day",item:{text:g[0].text}});n++}
  return n;
}
async function applyMerge(p){
  const keep=S.items.find(i=>i.id===p.keepId);if(!keep)return;
  for(const did of p.dropIds||[]){const o=S.items.find(i=>i.id===did);if(!o)continue;
    ["people","events","colls"].forEach(f=>keep[f]=[...new Set([...(keep[f]||[]),...(o[f]||[])])]);
    if(o.detail&&!(keep.detail||"").includes(o.detail))keep.detail=((keep.detail||"")+"\n"+o.detail).trim();
    if(!keep.time&&o.time)keep.time=o.time;
    if(o.star)keep.star=true;
    S.items=S.items.filter(i=>i.id!==did);delete S.expanded[did];await del("items",did)}
  const c=cleanTitle(keep);if(c.t!==keep.text&&keep.kind==="event"){keep.text=c.t;keep.time=c.time}
  await saveItem(keep);
}
function toastUndo(m,fn,editFn){const t=document.getElementById("toast");t.innerHTML=esc(m)+' <button id="tundo" style="margin-left:8px">Undo</button>'+(editFn?' <button id="tedit">Edit</button>':"");t.style.display="block";clearTimeout(toast.t);
  document.getElementById("tundo").onclick=async()=>{t.style.display="none";await fn()};if(editFn)document.getElementById("tedit").onclick=()=>{t.style.display="none";editFn()};toast.t=setTimeout(()=>t.style.display="none",5000);
  /* owner, 2026-12-02: it stayed too long. It closes after 5 seconds, or at the next click anywhere else. */
  toastUndo.at=Date.now()}
/* Inbox: Enter in an entry's Revise box sends it; Esc closes it */
document.addEventListener("keydown",e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains("capfix"))return;
  if(e.key==="Enter"){e.preventDefault();const b=t.closest("[data-cap]");const btn=b&&b.querySelector('[data-act="capfix"]');if(btn)btn.click()}
  else if(e.key==="Escape"){S.capFixOpen=null;paintContent()}});
document.addEventListener("pointerdown",e=>{const t=document.getElementById("toast");if(!t||t.style.display==="none"||!t.querySelector("#tundo")||t.contains(e.target)||Date.now()-(toastUndo.at||0)<400)return;t.style.display="none"},true);
function lastName(p){const n=String(p.name).trim().split(/\s+/);return(n.length>1?n[n.length-1]:n[0]).toLowerCase()}
function firstName(p){return String(p.name).trim().split(/\s+/)[0].toLowerCase()}
function personStats(p){
  const its=V().filter(i=>(i.people||[]).includes(p.id));
  const open=its.filter(isOpen).sort((a,b)=>(a.due||a.date).localeCompare(b.due||b.date));
  const last=its.map(i=>i.date).sort().pop();
  return{n:its.length,open,last}
}
function mergeSuggest(){
  const out=[];S.people.forEach(a=>{if(String(a.name).trim().split(/\s+/).length!==1)return;
    const m=S.people.filter(b=>b.id!==a.id&&String(b.name).trim().split(/\s+/).length>1&&firstName(b)===a.name.toLowerCase());
    if(m.length===1)out.push([a,m[0]])});
  /* two records with the same full name are the same person far more often than not (owner, 2026-12-03: two "Mike Agostino"s) */
  const by=new Map(),norm=p=>String(p.name).trim().toLowerCase().replace(/\s+/g," ");
  S.people.filter(p=>!p.ignored&&norm(p)&&p.kind!=="group").forEach(p=>{const k=norm(p);if(!by.has(k))by.set(k,[]);by.get(k).push(p)});
  by.forEach(L=>{if(L.length<2)return;const w=L.slice().sort((x,y)=>cntFor("person",y.id)-cntFor("person",x.id));w.slice(1).forEach(o=>out.push([o,w[0]]))});
  return out;
}
async function mergePeople(fromId,toId,o){
  const from=S.people.find(p=>p.id===fromId),to=S.people.find(p=>p.id===toId);if(!from||!to||from===to)return;
  for(const it of S.items.filter(i=>(i.people||[]).includes(fromId))){it.people=[...new Set(it.people.map(x=>x===fromId?toId:x))];it.updated=Date.now();await save("items",it)}
  to.akas=[...new Set([...(to.akas||[]),from.name,...(from.akas||[])])];to.edited=true;
  for(const f of["email","phone","company","org","orgRel","role","rel","rels","context","nick","photo","photoImg"])if((!to[f]||(Array.isArray(to[f])&&!to[f].length))&&from[f])to[f]=from[f];
  await save("people",to);S.people=S.people.filter(p=>p.id!==fromId);await del("people",fromId);if(o&&o.quiet)return;toast(from.name+" merged into "+to.name);render();
}
/* merge any number of people into one, with Undo (their records and every item that named them are put back) */
async function mergePeopleSet(ids,keepId){
  const keep=S.people.find(p=>p.id===keepId),others=ids.filter(id=>id!==keepId).map(id=>S.people.find(p=>p.id===id)).filter(Boolean);
  if(!keep||!others.length)return;
  const oids=new Set(others.map(p=>p.id)),its=S.items.filter(i=>(i.people||[]).some(x=>oids.has(x))),cp=L=>L.map(x=>JSON.parse(JSON.stringify(x)));
  const snapP=cp([keep,...others]),snapI=cp(its);
  for(const o of others)await mergePeople(o.id,keep.id,{quiet:true});
  if(S.psel)S.psel.ids={};
  toastUndo((others.length>1?others.length+" people":others[0].name)+" merged into "+keep.name+".",async()=>{
    for(const s of snapP){upsertLocal("people",s);await save("people",s)}for(const s of snapI){upsertLocal("items",s);await save("items",s)}render()});
  render();
}
/* People page: Select, then More › Merge… (owner, 2026-12-03: "an easy way to select duplicates and merge them") */
const pselOn=()=>!!(S.psel&&S.psel.on&&S.view==="people");
function pselBar(){const ids=Object.keys(S.psel.ids).filter(id=>S.people.some(p=>p.id===id)),n=ids.length,sh=S.pshown||[],all=sh.length&&sh.every(id=>S.psel.ids[id]);
  return`<div class="panel bulkbar tselbar" style="padding:var(--s2) var(--s3)"><div class="row"><label><input type="checkbox" data-act="psall" ${all?"checked":""}> Select all</label><span class="mute">${n?n+" selected":sh.length+" shown"}</span><span class="sp"></span>${n>1?`<span class="mwrap"><button class="lnk" data-act="imenu" aria-haspopup="menu">More ▾</button><div class="menu imenu" role="menu"><button data-act="pbulk" data-v="merge" role="menuitem">Merge ${n} People…</button></div></span>`:""}<button class="lnk" data-act="pselect">Cancel</button></div></div>`}
document.addEventListener("click",e=>{if(!pselOn())return;const r=e.target.closest&&e.target.closest("#content .pcrow");if(!r||e.target.closest("a,.menu"))return;
  e.preventDefault();e.stopPropagation();const id=r.dataset.pid;if(S.psel.ids[id])delete S.psel.ids[id];else S.psel.ids[id]=true;paintContent()},true);
function openPeopleMerge(L){
  L=L.slice().sort((a,b)=>cntFor("person",b.id)-cntFor("person",a.id));
  openModal(`<h3 style="margin-top:0">Merge people</h3><p class="mute dsm">Pick the one to keep. Everything the others are tagged in moves to it, and their names are kept as “also appears as”. Undo puts everything back.</p>${L.map((p,i)=>`<label class="mlr" style="display:flex;gap:var(--s2);align-items:center"><input type="radio" name="pm_keep" value="${esc(p.id)}" ${i?"":"checked"}> <span class="ttl">${esc(dispName(p))}</span> <span class="mute dsm">${esc([p.rel,p.company,cntFor("person",p.id)+(cntFor("person",p.id)===1?" item":" items")].filter(Boolean).join(" · "))}</span></label>`).join("")}
  <div class="row"><button class="pri" id="pm_ok">Merge People</button><button id="pm_c">Cancel</button></div>`);
  g("pm_c").onclick=closeModal;
  g("pm_ok").onclick=async()=>{const k=(document.querySelector('input[name="pm_keep"]:checked')||{}).value;closeModal();await mergePeopleSet(L.map(p=>p.id),k)}}
function prioAdvice(date){
  const open=V().filter(i=>isOpen(i)&&(i.date===date||i.due===date||(date===today()&&overdue(i))));
  const starred=open.filter(i=>i.star);
  const cand=open.filter(i=>!i.star).map(i=>{let sc=0,why=[];
    if(i.due&&i.due<=date){sc+=4;why.push(i.due<date?"overdue":"due today")}
    const c=carriedN(i);if(c){sc+=Math.min(c,4);why.push("migrated "+c+"×")}
    if(i.monthly){sc-=3}if((i.people||[]).length){sc+=1;why.push("involves "+pname(i.people[0]))}
    if(/\b(send|submit|deadline|call|email|schedule|set mtg|book|pay)\b/i.test(i.text)){sc+=1;why.push("concrete action")}
    return{i,sc,why:why.join(" · ")||"open on this day"}}).sort((a,b)=>b.sc-a.sc).slice(0,5);
  return{starred,cand,room:Math.max(0,CAP-starred.length)};
}
function prioPanel(date){
  const a=prioAdvice(date);
  const line=(i,why,btn)=>`<div class="it" data-id="${esc(i.id)}">${leadIcon(i)}<div class="mid"><div class="ttl"><span data-act="edit">${esc(i.text)}</span></div><div class="dt">${esc(why)}</div></div><button data-act="star" data-id="${esc(i.id)}">${btn}</button></div>`;
  return`<div class="panel"><h2>Priorities for ${esc(shortDate(date))} <span class="c">${a.starred.length} of ${CAP}</span><span class="sp"></span><label class="mute dsm">Daily limit <select data-act="prioCap" aria-label="Daily priority limit">${[1,2,3,4,5,6,8,10].map(n=>`<option value="${n}" ${n===CAP?"selected":""}>${n}</option>`).join("")}</select></label><button class="lnk" data-act="prio">Close</button></h2>
  <p class="mute" style="margin:0 0 6px">Keep ${CAP} or fewer ★ per day so the day stays focused. ${a.starred.length>CAP?"You are over the cap: un-star "+(a.starred.length-CAP)+".":a.room?"Room for "+a.room+" more.":"The cap is full: un-star one to add another."}</p>
  ${a.starred.length?`<div class="sub">Starred now</div>`+a.starred.map(i=>line(i,"keep, or lower if the day is crowded","★ Un-star")).join(""):""}
  ${a.cand.length?`<div class="sub">Suggested to star</div>`+a.cand.map(c=>line(c.i,c.why,"☆ Star")).join(""):`<p class="mute">No other open tasks on this day.</p>`}</div>`;
}
/* ---------- item helpers ---------- */
const fname=id=>{const p=S.people.find(p=>p.id===id)||(S.arch_people||[]).find(p=>p.id===id)||{};return p.name?dispName(p):id};
const pfull=id=>{const p=S.people.find(p=>p.id===id)||(S.arch_people||[]).find(p=>p.id===id)||{};return p.name||id};
const pname=id=>{const p=S.people.find(p=>p.id===id)||(S.arch_people||[]).find(p=>p.id===id)||{};return p.name?dispName(p):id};
const ename=id=>{const it=itemById(id);return it?evLabel(it):id};
const cname=id=>(S.colls.find(p=>p.id===id)||(S.arch_colls||[]).find(p=>p.id===id)||{}).name||id;
const monthOf=d=>d?d.slice(0,7):"";
/* A task is ONE record. Carrying it forward moves the record (history keeps the earlier days); legacy "migrated" stubs are hidden everywhere. */
const vis=i=>i.status!=="migrated"&&!i.archivedAt;
const heldDone=i=>!!(S.hold&&S.hold[i.id]>Date.now()&&i.status==="done");
const isOpen=i=>i.kind==="task"&&((i.status||"open")==="open"||heldDone(i))&&i.list!=="someday";
/* where completed tasks go in every list (src/doneTasks.ts): in place, at the bottom of their section, or hidden. More (…) chooses;
   it follows the owner to every device. A task just ticked is held in place for a moment first (heldDone). */
const doneMode=()=>{const T=window.tabulaDone;try{return T?T.doneModeOf(localStorage.getItem("bj_done")):"keep"}catch(_){return"keep"}};
const doneNow=i=>i.kind==="task"&&i.status==="done"&&!heldDone(i);
const doneArr=list=>{const T=window.tabulaDone;return T?T.arrangeDone(list,doneMode(),doneNow):list};
const DONE_VIEWS=new Set(["daily","month","year","list","person","org","coll","tag","event","obj","weekly","search"]);
const hideDoneIn=key=>{const T=window.tabulaDone;return!!T&&T.hidesDone(doneMode(),{tab:S.tabs[key],statusFilter:(S.filt[key]||{}).status,ruleFields:advLive(S.adv[key]).map(c=>c.f)})};
const listOf=i=>i.kind==="task"?(i.list||"next"):"";
const LISTNAMES={next:"Next actions",waiting:"Waiting for",someday:"Someday/Maybe"};
const V=()=>S.items.filter(vis);
function carriedN(i){return(i.history||[]).length}
/* tags read layer (src/tags.ts, docs/product/plan-tags.md): spheres and collections read as one kind of tag. The catalog is
   built from SPHERES and colls and rebuilt on each paint or collection change; nothing is stored in the new shape yet. */
const TG=window.tabulaTags;
/* Starting signals and meanings for the built-in spheres (by position, as the old keyword rules were) and for Shows & Movies.
   They are only defaults: once a tag's signals or definition are edited (Library › Tags, details), the tags record wins. */
const SPH_SEED=[
  {k:["veracross","knowledge base","support team","release note","release notes","kb article","help center","pendo","chatbot","rollout"],d:"My employer, an EdTech company: support, knowledge and product teams, customers."},
  {k:["gordon","latin","syllabus","student","students","quiz","midterm","task force"],d:"Where I teach Latin and chair or consult on the AI advisory task force: faculty, deans, provost, students."},
  {k:["asbury","grove"],d:"My camp-meeting residential community."},
  {k:["core homeschool","core board","990"],d:"A homeschool organization I run."},
  {k:[],d:"Family, friends, church, home."}];
const COLL_SEED={"c-shows":["watched","watching","episode","episodes","movie","film"]};
function tagCat(){if(S._tc)return S._tc;
  const c=TG.buildCatalog({spheres:SPHERES,colls:S.colls,archColls:S.arch_colls||[],defaultSphere:DEFAULT_SPHERE,colors:S.colors||{},records:S.tags||[]});
  const rec=id=>(S.tags||[]).find(r=>r.id===id)||{};
  SPHERES.slice(0,SPH_BASE).forEach((sp,i)=>{const t=c.byId.get(c.bySphere.get(sp)),sd=SPH_SEED[i];if(!t||!sd)return;if(!rec(t.id).signals)t.signals={keywords:sd.k.slice()};if(rec(t.id).definition===undefined&&!t.definition)t.definition=sd.d});
  Object.entries(COLL_SEED).forEach(([id,k])=>{const t=c.byId.get(id);if(t&&!rec(id).signals)t.signals={keywords:k.slice()}});
  return S._tc=c}
const sphereOfTag=id=>{const t=id&&tagCat().byId.get(id);return t&&t.legacy&&t.legacy.sphere||null};
/* an AI's sphere answer (exact value, name or path) back to a sphere, or null */
const aiSphere=v=>TG.resolveSphere(v,tagCat());
/* what the AI is told about the spheres: the exact values to return and what each means, from the tags */
function aiSphereText(){return TG.sphereChoices(tagCat()).map(x=>JSON.stringify(x.value)+(x.path!==x.name?" (under "+x.path.split(" › ").slice(0,-1).join(" › ")+")":"")+(x.definition?" = "+x.definition:"")).join("; ")}
/* tags in the owner's own branches that the AI may suggest (Behavior › AI suggests tags from here) */
/* the tags the AI may suggest: every tag it can file items under, except those set to "The AI may suggest it: off" (and the
   tags inside them). Tags under a "one per item" rule say so. Kept short: name, where it sits, and its definition. */
function aiTagNames(){const c=tagCat();if((c.byId.get(TG.ROOT_COLLS).rules||{}).ai==="off")return[];
  const off=t=>[t.id,...TG.ancestors(t.id,c)].some(a=>{const r=c.byId.get(a);return r&&r.rules&&r.rules.ai==="off"});
  return TG.treeOrder(c,TG.ROOT_COLLS).map(id=>c.byId.get(id)).filter(t=>t&&!t.archived&&TG.fileable(t.id,c)&&!off(t)).map(t=>{const own=TG.ruleOwner(t.id,c),par=t.parent&&t.parent!==TG.ROOT_COLLS?c.byId.get(t.parent).name:"";
    return t.name+(par?" (in "+par+(own&&own!==t.id&&TG.rulesFor(t.id,c).perItem==="one"?", one per item":"")+")":"")+(t.definition?" ("+t.definition.slice(0,80)+")":"")})}
function aiTagText(){return""}
function aiCollText(){return aiTagNames().join("; ")}
/* learning: confirming an item filed under a sphere records its calendar or email domain on that sphere's tag (and on no other) */
async function tgLearnSignal(kind,value,sphere){const c=tagCat(),v=String(value||"").trim(),id=c.bySphere.get(sphere);if(!v||!id||!c.byId.has(id))return;
  if(TG.signalTag(kind,v,c)===id)return;const recs=[];
  c.tags.forEach(t=>{const L=(t.signals&&t.signals[kind])||[];if(t.id!==id&&L.some(x=>x.toLowerCase()===v.toLowerCase()))recs.push({id:t.id,signals:{...(t.signals||{}),[kind]:L.filter(x=>x.toLowerCase()!==v.toLowerCase())}})});
  const t=c.byId.get(id);recs.push({id,signals:{...(t.signals||{}),[kind]:[...((t.signals&&t.signals[kind])||[]),v]}});await tgSave(recs)}
const tagsOfIt=it=>TG.tagsOf(it,tagCat());
const collsOfIt=it=>TG.toLegacy(tagsOfIt(it),tagCat()).colls;
/* tags that aren't collections or spheres (made with New Tag or #): shown with the collections wherever an item lists its tags */
const plainTagsOfIt=it=>{const c=tagCat();return tagsOfIt(it).map(id=>c.byId.get(id)).filter(t=>t&&t.parent&&!t.legacy&&!t.group&&!t.archived)};
function sphereOfIt(it){const c=tagCat(),t=TG.tagsUnder(it,TG.ROOT_SPHERES,c)[0],x=t&&c.byId.get(t);return(x&&x.legacy&&x.legacy.sphere)||it.sphere||DEFAULT_SPHERE}
function tagPathsOfIt(it){const c=tagCat(),out=new Set();tagsOfIt(it).forEach(t=>{if(!c.byId.has(t))return;[t,...TG.ancestors(t,c)].forEach(a=>{if(c.byId.get(a).parent)out.add(TG.pathOf(a,c,false))})});return out.size?[...out]:["—"]}
const KINDS_PL={task:"Tasks",note:"Notes",event:"Events",document:"Documents",image:"Images"},KINDS_ORDER=["Tasks","Notes","Events","Documents","Images","Other"];
function fieldVals(it,f){
  switch(f){
    case"kind":return[it.kind||"task"];case"kinds":return[KINDS_PL[it.kind||"task"]||"Other"];case"list":return[it.kind==="task"?(LISTNAMES[listOf(it)]||"Next actions"):"—"];case"status":return[it.kind==="task"?(heldDone(it)?"Open":(({open:"Open",done:"Done",dropped:"Dropped"})[it.status||"open"]||"Open")):"—"];
    case"sphere":return[sphereOfIt(it)];case"tag":return tagPathsOfIt(it);case"date":return[(it.history&&it.history[0])||it.date||"—"];case"month":return[monthOf(it.date)||"—"];
    case"due":return[it.kind==="task"?DT.dueGroupKey(it):(tday(it)||"—")];case"dueband":{const d=tday(it),t=today();return[!d?"No date":d<t?"Overdue":d===t?"Today":d<=addDays(t,7)?"Next 7 days":"Later"]}case"star":return[it.star?"⭐ High":"Normal"];
    case"carried":{const n=carriedN(it);return[n===0?"Never":n>=3?"3+ times":n+"×"]}
    case"person":return(it.people&&it.people.length)?it.people.map(pname):["—"];
    case"event":return(it.events&&it.events.length)?it.events.map(ename):["—"];
    case"coll":{const cs=collsOfIt(it);return cs.length?cs.map(cname):["—"]}
    case"source":return[(it.src&&it.src.name)||"—"];
  }return["—"];
}
function matches(it,filt,q){
  for(const[f,v]of Object.entries(filt||{})){if(!v)continue;if(!fieldVals(it,f).includes(v))return false}
  if(q){const h=(it.text+" "+(it.detail||"")+" "+fieldVals(it,"person").join(" ")+" "+fieldVals(it,"event").join(" ")+" "+fieldVals(it,"coll").join(" ")+" "+((it.src&&it.src.name)||"")).toLowerCase();
    if(!q.toLowerCase().split(/\s+/).every(w=>h.includes(w)))return false}
  return true;
}
/* ---------- rules: the complex search (docs/DESIGN.md › Views). On top of the one-value filters, any number of rules, matched
   all or any: Field · is / is not / contains / is empty / is set (dates: is before / is after / is on) · value. One level, no
   nesting. The rules, like the filters, are what a saved view keeps (S.adv[key] = {m:"all"|"any", c:[{f,o,v}]}). ---------- */
const ADVF=[["text","Text"],["tag","Tag"],["dueday","Due date"],...FIELDS.filter(([f])=>!["month","date","due"].includes(f))];
const advOps=f=>f==="dueday"?[["before","is before"],["after","is after"],["on","is on"],["empty","has none"],["set","has a date"]]
  :f==="text"?[["has","contains"],["nothas","doesn't contain"]]
  :[["is","is"],["not","is not"],["has","contains"],["empty","is empty"],["set","is set"]];
const advNoVal=o=>o==="empty"||o==="set";
const advLive=A=>((A&&A.c)||[]).filter(c=>c.f&&(advNoVal(c.o)||(c.v!=null&&String(c.v).trim()!=="")));
function advTest(it,c){
  const o=c.o,v=String(c.v==null?"":c.v).trim().toLowerCase();
  if(c.f==="text"){const h=(it.text+" "+(it.detail||"")).toLowerCase(),hit=v.split(/\s+/).every(w=>h.includes(w));return o==="nothas"?!hit:hit}
  if(c.f==="dueday"){const d=tday(it)||"";if(o==="empty")return!d;if(o==="set")return!!d;if(!d)return false;return o==="before"?d<c.v:o==="after"?d>c.v:d===c.v}
  const vals=fieldVals(it,c.f).map(x=>x.toLowerCase()),none=vals.length===1&&vals[0]==="—";
  if(o==="empty")return none;if(o==="set")return!none;
  if(o==="is")return vals.includes(v);if(o==="not")return!vals.includes(v);
  const has=vals.some(x=>x.includes(v));return o==="has"?has:!has;
}
function advMatch(it,A){const cs=advLive(A);if(!cs.length)return true;return A.m==="any"?cs.some(c=>advTest(it,c)):cs.every(c=>advTest(it,c))}
const advSum=(c,n)=>{const f=(ADVF.find(x=>x[0]===c.f)||[,c.f])[1],o=(advOps(c.f).find(x=>x[0]===c.o)||[,c.o])[1];return f+" "+o+(advNoVal(c.o)?"":" "+(c.v||"…"))};
function advHtml(key,items){
  const A=S.adv[key]||{m:"all",c:[]},opt=f=>{if(f==="text"||f==="dueday")return[];const set=new Set();items.forEach(i=>fieldVals(i,f).forEach(v=>{if(v!=="—")set.add(v)}));return[...set].sort().slice(0,200)};
  const rows=A.c.map((c,i)=>{const nov=advNoVal(c.o),o=opt(c.f);
    const val=nov?"":c.f==="dueday"?`<input type="date" data-act="advv" data-i="${i}" value="${esc(c.v||"")}" aria-label="Date">`
      :`<input data-act="advv" data-i="${i}"${o.length?` list="adv-${esc(key)}-${i}"`:""} value="${esc(c.v||"")}" placeholder="${c.f==="text"?"Words":"Value"}" aria-label="Value">${o.length?`<datalist id="adv-${esc(key)}-${i}">${o.map(v=>`<option value="${esc(v)}"></option>`).join("")}</datalist>`:""}`;
    return`<div class="advrow" data-i="${i}" data-sum="${esc(advSum(c))}"><select data-act="advf" data-i="${i}" aria-label="Field">${ADVF.map(([f,l])=>`<option value="${f}"${c.f===f?" selected":""}>${l}</option>`).join("")}</select><select data-act="advo" data-i="${i}" aria-label="Condition">${advOps(c.f).map(([x,l])=>`<option value="${x}"${c.o===x?" selected":""}>${l}</option>`).join("")}</select>${val}<button class="lnk" data-act="advdel" data-i="${i}" title="Remove this rule" aria-label="Remove this rule">${ic("close")}</button></div>`}).join("");
  return`<div class="ctlr rx"><div class="ctll">Rules</div><div class="ctlc advc">${A.c.length>1?`<span class="advm">Match <select data-act="advm" aria-label="Match all or any">${[["all","all"],["any","any"]].map(([v,l])=>`<option value="${v}"${A.m===v?" selected":""}>${l}</option>`).join("")}</select> of these:</span>`:""}${rows}<span class="advb"><button class="lnk" data-act="advadd">${ic("plus")}<span>Add a rule</span></button>${S.view==="list"&&key==="list-"+S.arg&&(A.c.length||Object.values(S.filt[key]||{}).some(Boolean)||S.fq[key])?`<button class="lnk" data-act="saveview">${ic("view")}<span>Save as a View…</span></button>`:""}</span></div></div>`;
}
function sortItems(a,key){
  const s=S.sorts[key]||{f:"date",d:1};const f=s.f,dir=s.d;
  const val=i=>f==="date"||f==="due"?(tday(i)||"9999"):f==="logged"?((i.history&&i.history[0])||i.date||"9999"):f==="text"?i.text.toLowerCase():f==="star"?(i.star?0:1):f==="status"?(i.status||"open"):f==="created"?(i.created||0):(i[f]||"9999");
  a.sort((x,y)=>{const a1=val(x),b1=val(y);const c=a1<b1?-1:a1>b1?1:0;return(c*dir)||(x.date||"").localeCompare(y.date||"")||(x.order||0)-(y.order||0)||(x.created||0)-(y.created||0)});
  /* every section is sorted here, so this is where completed tasks drop to the bottom of their section */
  if(doneMode()==="bottom"){const r=doneArr(a);a.length=0;a.push(...r)}
  return a;
}
function spShort(s){return s.replace(/^\S+\s/,"")}
function srcLabel(s){
  if(!s)return"";const n=(s.name||"").toLowerCase(),l=(s.link||"").toLowerCase();
  if(n.startsWith("quick add"))return"";
  if(n.startsWith("evernote")||l.startsWith("evernote:"))return"Evernote";
  if(/google calendar|^calendar/.test(n))return"Calendar";
  return linkLabel(s.link)||(s.name||"").split(/[:(]/)[0].trim().slice(0,16);
}
function linkLabel(u){
  const l=String(u||"").toLowerCase();if(!l)return"";
  if(l.startsWith("evernote:"))return"Evernote";if(l.includes("docs.google.com/document"))return"Google Doc";if(l.includes("docs.google.com/spreadsheets"))return"Google Sheet";
  if(l.includes("docs.google.com/presentation"))return"Google Slides";if(l.includes("drive.google.com"))return"Google Drive";if(l.includes("slack.com"))return"Slack";if(l.includes("mail.google"))return"Gmail";
  if(l.includes("claude.ai"))return"Claude";
  try{if(/^https?:/.test(l))return new URL(u).hostname.replace(/^www\./,"")}catch(e){}return"Link";
}
function srcChip(it){const s=it.src;if(!s||!(s.name||s.link))return"";if(/^(Quick add|Added on event|Added from a linked item)$/.test(s.name||"")&&!s.link)return"";const lab=srcLabel(s);if(!lab)return"";
  const tip=esc((s.name||"")+(s.loc?" · "+s.loc:""));
  return s.link&&/^https?:|^evernote:/.test(s.link)?`<a class="chip src" title="${tip}" href="${esc(s.link)}" target="_blank" rel="noopener">⎘ ${esc(lab)}</a>`:`<span class="chip mu" title="${tip}">⎘ ${esc(lab)}</span>`}
function chips(it){
  let h="";
  (it.people||[]).forEach(p=>h+=`<span class="chip" data-go="person:${esc(p)}">${avatarP(p)}${esc(pname(p))}</span>`);
  (it.events||[]).forEach(p=>h+=`<span class="chip" data-go="event:${esc(p)}">🗓️ ${esc(ename(p))}</span>`);
  collsOfIt(it).forEach(p=>h+=`<span class="chip" data-go="coll:${esc(p)}">${collMark(p)} ${esc(cname(p))}</span>`);
  plainTagsOfIt(it).forEach(t=>h+=`<span class="chip" data-go="tag:${esc(t.id)}">${ic("tag")} ${esc(t.name)}</span>`);
  (it.links||[]).forEach(l=>h+=`<a class="chip src" href="${esc(l.url)}" target="_blank" rel="noopener">⎘ ${esc(l.label||linkLabel(l.url))}</a>`);
  return h+srcChip(it);
}
function duePill(it){
  if(it.kind!=="task"||!isOpen(it)||!it.due)return"";const d=it.due,late=d<today();
  if(isFuzzy(it))return`<span class="pill" data-go="month:${esc(monthOf(d))}" title="Approximate date">${esc(dateLabel(it))}</span>`;
  /* due within a week or a month: "This week", "December"; late only once it has ended */
  const pr=DT.duePeriod(it);if(pr&&pr.kind!=="day")return`<span class="pill ${pr.end<today()?"late":""}" role="button" tabindex="0" data-act="chipdue" title="Due any time ${pr.kind==="week"?"in the week of "+esc(shortDate(pr.start)):"in "+esc(groupLabel(pr.start.slice(0,7)))}. Click to change">${esc(DT.dueLabel(it,today()))}</span>`;
  return`<span class="pill ${late?"late":""}" role="button" tabindex="0" data-act="chipdue" title="Due ${esc(shortDate(d))}. Click to change">${esc(rel(d))}</span>`;
}
function nextMon(){const d=pd(today());let n=(8-d.getDay())%7;if(n===0)n=7;return addDays(today(),n)}
function expHtml(it,o){
  o=o||{};
  const k=it.kind||"task",st=it.status||"open",id=esc(it.id);
  const seg=(f,opts,cur)=>`<span class="qb segq">${opts.map(([v,l])=>`<button data-act="setf" data-id="${id}" data-f="${f}" data-v="${v}" class="${cur===v?"on":""}">${l}</button>`).join("")}</span>`;
  const chs=(arr,fn,ent)=>(arr||[]).map(x=>`<span class="ch" data-go="${ent==="person"?"person:"+esc(x):ent==="event"?"event:"+esc(x):ent==="rel"?"item:"+esc(x):"coll:"+esc(x)}" style="cursor:pointer">${ent==="person"?avatarP(x):""}${esc(fn(x))}<b data-act="rment" data-id="${id}" data-ent="${ent}" data-eid="${esc(x)}">×</b></span>`).join("");
  const dl=(ent,arr)=>`<datalist id="dl-${ent}-${id}">${arr.map(x=>`<option value="${esc(x.name)}"></option>`).join("")}</datalist>`;
  const dlv=(ent,vals)=>`<datalist id="dl-${ent}-${id}">${vals.map(x=>`<option value="${esc(x)}"></option>`).join("")}</datalist>`;
  const add=(ent,ph,arr)=>ent==="event"||ent==="rel"||ent==="person"||ent==="coll"?`<span class="pw"><input class="add" data-pick="1" autocomplete="off" data-ent="${ent}" placeholder="${ph}" style="width:${ent==="rel"?260:200}px"></span>`:`<input class="add" list="dl-${ent}-${id}" data-ent="${ent}" placeholder="${ph}">${ent==="event"?dlv(ent,dedupeShow(V().filter(i=>i.kind==="event"&&i.id!==it.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,300).map(evLabel)):ent==="rel"?dlv(ent,V().filter(i=>i.id!==it.id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,400).map(itemLabel)):dl(ent,arr)}`;
  const back=V().filter(i=>i.id!==it.id&&((i.events||[]).includes(it.id)||(i.related||[]).includes(it.id)));
  /* Due: a day, or within a week or a month (src/dates.ts); the quick picks follow the choice */
  const dk=DT.dueKindOf(it),dpr=DT.duePeriod(it);
  const dueQ=dk==="week"?[["week","This Week"],["next","Next Week"],["clear","Clear"]]:dk==="month"?[["month","This Month"],["nextm","Next Month"],["clear","Clear"]]:[["today","Today"],["tomorrow","Tomorrow"],["nextmon","Next Mon"],["clear","Clear"]];
  const dueIn=dk==="month"?`<input type="month" data-f="due" aria-label="Due month" value="${esc(dpr?dpr.start.slice(0,7):"")}">`:`<input type="date" data-f="due" aria-label="${dk==="week"?"Any day in the week it's due":"Due date"}" value="${esc(dpr?dpr.start:(it.due||""))}">`;
  const dueKindSeg=`<span class="seg dkseg" role="radiogroup" aria-label="Due on a day, or within a week or a month">${[["day","Day"],["week","Week"],["month","Month"]].map(([v,l])=>`<button type="button" data-act="duekind" data-id="${id}" data-v="${v}" role="radio" aria-checked="${dk===v}" class="${dk===v?"on":""}">${l}</button>`).join("")}</span>`;
  const durV=+it.minutes||0;
  const lk=[];if(it.src&&(it.src.name||it.src.link)){const sc=srcChip(it);if(sc)lk.push(sc)}
  (it.links||[]).forEach((l,n)=>lk.push(`<span class="ch"><a href="${esc(l.url)}" target="_blank" rel="noopener">⎘ ${esc(l.label||linkLabel(l.url))}</a><b data-act="rment" data-id="${id}" data-ent="link" data-eid="${n}">×</b></span>`));
  const canMig=isOpen(it);
  const isEv=k==="event",tr0=it.transcript||"";
  const isMtg=isEv&&(it.sub==="meeting"||tr0||it.summary||MEETRE.test(String(cleanTitle(it).t||it.text||"")));
  const mOpen=(S.mtgOpen&&S.mtgOpen[it.id]!==undefined)?S.mtgOpen[it.id]:isMtg;
  const mStat=[tr0?tr0.split(/\s+/).length.toLocaleString()+" words":"no transcript",it.summary?"summary ready":""].filter(Boolean).join(" · ");
  const row=(l,c)=>`<div class="xr"><label>${l}</label><div>${c}</div></div>`;
  /* quick picks are quiet text links on their own line, never a wall of buttons beside the field (owner, 2026-12-04) */
  const qlinks=(act,arr)=>`<div class="xq">${arr.map(([v,l,c])=>`<button type="button" data-act="${act}" data-id="${id}" data-v="${v}"${c?` class="${c}"`:""}>${l}</button>`).join("")}</div>`;
  /* optional fields (start, duration, repeat) show once they have a value, or when asked for */
  const opened=f=>!!(S.openF&&S.openF[it.id+":"+f]);
  const showStart=!!it.start||opened("start"),showDur=!!durV||opened("dur"),showRep=!!it.recur||opened("rep");
  const meetH=isEv?`<details class="xs xmeet" data-mid="${id}" ${mOpen?"open":""}><summary><span class="xt">Meeting summary</span><span class="mute dsm">${esc(mStat)}</span></summary><div class="xg">${meetingSec(it)}</div></details>`:"";if(o.meetOnly)return meetH;
  const ftH=`<div class="ft"><span>Originally logged ${esc(shortDate(carriedN(it)?it.history[0]:it.date))}${carriedN(it)?" · moved "+carriedN(it)+"× · now on "+esc(shortDate(it.date)):""}</span><span class="sp"></span>
    ${o.insp||o.panel?"":`${canMig?`<button data-act="mig" data-id="${id}">Migrate to…</button><button data-act="drop" data-id="${id}">Drop</button>`:""}<button class="warn" data-act="delitem" data-id="${id}">Archive</button><button data-act="collapse" data-id="${id}">Close</button>`}</div>`;
  /* Read first (owner, 2026-12-06: "most of the time I am just looking at info"): every field shows as formatted text, long notes
     clamp with More, and each section's heading has an Edit pencil. Edit turns the whole item into the fields below; Done (in the
     bar at the top) turns it back. An untitled item opens ready to edit. docs/DESIGN.md › Reading and editing. */
  if(!xEditing(it)){
    const xh=t=>`<div class="xt xth"><span>${t}</span><button type="button" class="xedb" data-act="xedit" data-id="${id}" title="Edit these details" aria-label="Edit ${esc(String(t).toLowerCase())}">${ic("edit")}Edit</button></div>`;
    const vrow=(l,c)=>c?`<div class="xr xrv"><label>${l}</label><div class="xv">${c}</div></div>`:"";
    const card=(t,rows)=>rows.trim()?`<div class="xs">${xh(t)}<div class="xg">${rows}</div></div>`:"";
    const rch=(go,label,lead)=>`<span class="ch" data-go="${go}" role="link" tabindex="0">${lead||""}${esc(label)}</span>`;
    const quiet=s=>`<span class="mute">${s}</span>`;
    /* Notes, images and files */
    const d=String(it.detail||"").trim(),ms=imgsOf(it.id).slice().sort((a,b)=>(a.created||0)-(b.created||0)),kI=keyImg(it),fs=it.files||[];
    const longN=d.length>360||d.split("\n").length>7,openN=!!S.moreOpen[it.id];
    const noteR=d?`<div class="xnote mkd${longN&&!openN?" xclamp":""}">${inlineImgs(mdRender(it,d),1)}</div>${longN?`<button type="button" class="lnk xmorel" data-act="moretxt" data-id="${id}" aria-expanded="${openN}">${openN?"Less":"More"}</button>`:""}`:"";
    const thumbs=ms.length?`<div class="kst xthumbs">${ms.map(m=>`<div class="kth${kI&&kI.id===m.id?" key":""}"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" draggable="false" data-act="imgview" data-iid="${esc(m.id)}" title="${esc(m.desc||"Open the image")}"></div>`).join("")}</div>`:"";
    const filesR=fs.length?`<div class="xfiles">${fs.map(f=>`<a class="ch" href="${esc(fileHref(f))}" target="_blank" rel="noopener" data-aid="${esc(f.aid||"")}">${ic("clip")}${esc(f.name)}</a>`).join("")}</div>`:"";
    const notesH=o.panel||!(noteR||thumbs||filesR)?"":`<div class="xs">${xh(k==="document"?"Saved text":"Notes")}<div class="xg xgv">${keyHero(it)}${noteR}${thumbs}${filesR}</div></div>`;
    /* When */
    const ct=isEv?cleanTitle(it):null,late=k==="task"&&isOpen(it)&&!!it.due&&tday(it)<today();
    const relD=s=>{const r=rel(s);return r?` <span class="mute dsm">${esc(r)}</span>`:""};
    const whenR=(k==="task"?"":vrow(isEv?"Date":k==="document"?"Added":"Day",it.date?(isFuzzy(it)?`<b>${esc(dateLabel(it))}</b>`:esc(longDate(it.date))+relD(it.date)):quiet("No date")))
      +(isEv&&((ct&&ct.time)||it.time||it.end)?vrow("Time",esc([(ct&&ct.time)||it.time||"",it.end?"through "+longDate(it.end):""].filter(Boolean).join(" "))):"")
      +(k==="task"?vrow("Due",it.due?`<span class="${late?"xlate":""}">${esc(dueText(it,true))}</span>${late?` <span class="mute dsm">Overdue</span>`:""}`:quiet("No due date")):"")
      +(k==="task"&&it.start?vrow("Starts",esc(longDate(it.start))+relD(it.start)):"")
      +(k==="task"&&durV?vrow("Duration",esc(DT.fmtMinutes(durV))):"")
      +(k==="task"&&it.recur?vrow("Repeats",esc(it.recur[0].toUpperCase()+it.recur.slice(1))):"");
    /* Details */
    const stT=st==="done"?"Done"+(it.doneAt?` <span class="mute dsm">${esc(fmtDT(it.doneAt))}</span>`:""):st==="dropped"?"Dropped":esc(({next:"Next action",waiting:"Waiting for",someday:"Someday"})[listOf(it)]||"Open");
    const tagR=`<span class="ch"><i class="dot" style="background:${tintFor("sphere:"+sphereOfIt(it))}"></i>${esc(sphName(sphereOfIt(it)))}</span>${collsOfIt(it).map(c=>rch("coll:"+esc(c),cname(c))).join("")}${(()=>{const c=tagCat();return TG.tagsOf(it,c).filter(x=>{const t=c.byId.get(x);return t&&!t.legacy}).map(x=>rch("tag:"+esc(x),TG.pathOf(x,c,false))).join("")})()}`;
    const wh=isEv&&whoseOf(it)==="other"?"Someone else's"+(whoPersonOf(it)?" ("+pname(whoPersonOf(it))+")":""):"";
    const detR=(k==="task"?vrow("Status",stT):"")
      +(k==="document"?vrow("Link",docChip(it)||quiet("No link yet")):"")
      +(isEv&&it.sub==="meeting"?vrow("Kind","Meeting"):"")
      +(it.star?vrow("Priority",`<span class="xprio">${ic("bang")}Priority</span>`):"")
      +(it.sensitive?vrow("Sensitive",`${ic("lock")} ${it.sensWhy?esc("Why: "+it.sensWhy):"Hidden in lists until opened."} <button data-act="unreveal" data-id="${id}" class="lnk">Hide Again</button>`):"")
      +vrow("Tags",tagR)
      +(isEv&&it.etype?vrow("Type",esc(etE(it.etype)+" "+etL(it.etype))+(it.etypeAuto?` <span class="mute dsm">${it.etypeAI?"AI guess":"guessed"}</span>`:"")):"")
      +(wh?vrow("Whose",esc(wh)):"")
      +(isEv&&it.main?vrow("Highlight","★ Main event of the day"):"")
      +(isEv&&it.shortTitle?vrow("Short title",esc(it.shortTitle)):"");
    /* Connections */
    const lkR=[];{const sc=srcChip(it);if(sc)lkR.push(sc)}(it.links||[]).forEach(l=>lkR.push(`<a class="ch" href="${esc(l.url)}" target="_blank" rel="noopener">${ic("chain")}${esc(l.label||linkLabel(l.url))}</a>`));
    const relR=(it.events||[]).map(x=>rch("event:"+esc(x),ename(x))).join("")+(it.related||[]).map(x=>{const r=itemById(x);return rch("item:"+esc(x),r?itemLabel(r):x)}).join("");
    const conR=vrow("People",(it.people||[]).map(p=>rch("person:"+esc(p),pname(p),avatarP(p))).join(""))
      +vrow("Related",relR)
      +(back.length?vrow(isEv?"Linked here":"Linked from",back.slice(0,16).map(b=>rch((b.kind==="event"?"event:":"item:")+esc(b.id),itemLabel(b))).join("")+(back.length>16?quiet(" and "+(back.length-16)+" more"):"")):"")
      +vrow("Links",lkR.join(""));
    /* More: rarely needed, folded */
    const moreR=vrow("Type",esc(kindName(it)))
      +(k!=="task"&&isFuzzy(it)?vrow("Date is",esc(({week:"Week only",month:"Month only",season:"Season only",year:"Year only"})[it.datePrec]||"Exact day")+(it.dateApprox?" (around)":"")):"")
      +(it.loggedAt?vrow("Logged",esc(fmtDT(it.loggedAt))):"")
      +(k==="task"&&nmig(it)?vrow("Migrated",`${nmig(it)}×${(it.migs||[]).length?` <span class="mute dsm">${(it.migs||[]).map(m=>esc(shortDate(m.from)+" → "+shortDate(m.to))).join(", ")}</span>`:""}`):"");
    const titleR=o.panel?"":`<div class="xtr"><div class="xtitle xtitle-r" data-act="xedit" data-id="${id}" data-focus="text" role="button" tabindex="0" title="Click to edit the title">${esc(it.text)||quiet("Untitled")}</div></div>`;
    return`<div class="exp xread${o.insp?" in-insp":""}${o.panel?" in-panel":""}" data-xid="${id}">
   ${titleR?`<div class="xhead">${titleR}</div>`:""}
   ${notesH}
   ${o.panel?"":meetH}
   ${card("When",whenR)}
   ${card("Details",detR)}
   ${card("Connections",conR)}
   <details class="xs xadv" data-mid="${id}" ${S.xmore&&S.xmore[it.id]?"open":""}><summary><span class="xt">More</span><span class="mute dsm">Type, log times${k==="task"?", history":""}</span></summary><div class="xg">${moreR}</div></details>
   ${ftH}</div>`;
  }
  return`<div class="exp xediting${o.insp?" in-insp":""}${o.panel?" in-panel":""}" data-xid="${id}">
   <div class="xebar"><span>Editing</span><span class="sp"></span><button type="button" class="xedb xdone" data-act="xedit" data-id="${id}" title="Done editing">Done</button></div>
   <div class="xhead">${o.panel?"":`<div class="xtr"><textarea class="xtitle" data-f="text" rows="1" aria-label="Title">${esc(it.text)}</textarea></div>`}
    <div class="xg xprops">${k==="document"?row("Link",`${docChip(it)||`<span class="mute dsm">No link yet.</span>`} <button class="lnk" data-act="doclink" data-id="${id}">${window.tabulaDocuments.docUrl(it)?"Change Link…":"Add Link…"}</button>`):""}${isEv?row("Kind",seg("sub",[["","Event"],["meeting","Meeting"]],it.sub||"")):""}${k==="task"?row("Status",seg("status",[["open","Open"],["done","Done"],["dropped","Dropped"]],st))+row("List",seg("list",[["next","Next"],["waiting","Waiting"],["someday","Someday"]],listOf(it))):""}${row("Priority",`<button class="tbi${it.star?" on":""}" data-act="star" data-id="${id}" title="${it.star?"Priority. Click to clear":"Mark as priority"}" aria-label="Priority" aria-pressed="${!!it.star}">${ic("bang")}</button>`)}${row("Sensitive",`<button class="tbi${it.sensitive?" on":""}" data-act="sens" data-id="${id}" title="${it.sensitive?sensTip(it):"Mark sensitive: hidden in lists until opened"}" aria-label="Sensitive" aria-pressed="${!!it.sensitive}">${ic("lock")}</button>${it.sensitive?` <span class="mute dsm">${it.sensWhy?esc("Why: "+it.sensWhy):"Hidden in lists until opened."}</span> <button data-act="unreveal" data-id="${id}" class="lnk">Hide Again</button>`:""}`)}</div></div>
   ${o.panel?"":`<div class="xs"><div class="xt">${k==="document"?"Saved text":"Notes"}</div><div class="kwrap">${keyHero(it)}<div class="kmain">${noteEditor(it)}</div></div><div class="xg">${`<div class="xr">${imagesRow(it)}</div><div class="xr">${filesRow(it)}</div>`}</div></div>`}
   ${o.panel?"":meetH}
   <div class="xs"><div class="xt">When</div><div class="xg">
    ${k==="task"?"":row(isEv?"Date":k==="document"?"Added":"Day",`<div class="xdate"><input type="date" data-f="date" value="${esc(it.date||"")}"></div><div class="mute dsm">${isFuzzy(it)?`<b>${esc(dateLabel(it))}</b>`:esc(rel(it.date))}</div>`)}
    ${isEv?row("Time",`<div class="xdate"><input data-f="time" placeholder="e.g. 10:00 AM" aria-label="Time" value="${esc(it.time||"")}" style="width:128px"> <span class="mute dsm">through</span> <input type="date" data-f="end" aria-label="Ends on" value="${esc(it.end||"")}"></div>`):""}
    ${k==="task"?row("Due",`${dueKindSeg}<div class="xdate">${dueIn}${dk!=="day"&&dpr?`<span class="mute dsm">${esc(DT.dueLabel(it,today()))}</span>`:""}</div>${qlinks("duebtn",dueQ.filter(([v])=>v!=="clear"||it.due).map(([v,l])=>[v,l,v==="clear"?"mu":""]))}${dk!=="day"?`<div class="mute dsm">Shows every day of the ${dk} and is overdue only once it ends.</div>`:""}`):""}
    ${k==="task"&&showStart?(()=>{const t0=today(),bound=dpr?dpr.end:(it.due||""),sq=[["today","Today",t0],["tomorrow","Tomorrow",addDays(t0,1)],["nextmon","Next Mon",nextMon()]].filter(x=>!bound||x[2]<=bound).map(x=>[x[0],x[1]]);if(it.start)sq.push(["clear","Clear","mu"]);return row("Starts",`<div class="xdate"><input type="date" data-f="start" value="${esc(it.start||"")}" aria-label="Start date"></div>${qlinks("startbtn",sq)}<div class="mute dsm">Shows every day from here to the due day.</div>`)})():""}
    ${k==="task"&&showDur?row("Duration",`<span class="qb segq">${[15,30,60,90].map(n=>`<button data-act="setdur" data-id="${id}" data-v="${n}" class="${durV===n?"on":""}" title="${n} minutes">${DT.fmtMinutes(n)}</button>`).join("")}</span><div class="xdate"><input data-f="minutes" class="durin" placeholder="or 45, 1h30" aria-label="Duration" value="${durV&&![15,30,60,90].includes(durV)?esc(DT.fmtMinutes(durV)):""}"></div>${durV?qlinks("setdur",[["","Clear","mu"]]):""}`):""}
    ${k==="task"&&showRep?row("Repeats",`<select data-f="recur">${["","daily","weekly","monthly","yearly"].map(r=>`<option value="${r}" ${(it.recur||"")===r?"selected":""}>${r||"Doesn't repeat"}</option>`).join("")}</select>`):""}
    ${k==="task"&&!(showStart&&showDur&&showRep)?`<div class="xr xadd"><span class="mute dsm">Add</span>${[[showStart,"start","Start date"],[showDur,"dur","Duration"],[showRep,"rep","Repeat"]].filter(x=>!x[0]).map(x=>`<button class="lnk" data-act="showf" data-id="${id}" data-f="${x[1]}">${x[2]}</button>`).join("")}</div>`:""}
   </div></div>
   <div class="xs"><div class="xt">Details</div><div class="xg">
    ${row("Tags",`<span class="chip tgchip" data-act="tgsph" data-id="${id}" role="button" tabindex="0" title="Change the sphere (one per item)"><i class="dot" style="background:${tintFor("sphere:"+sphereOfIt(it))}"></i>${esc(sphName(sphereOfIt(it)))}</span>${chs(collsOfIt(it),cname,"coll")}${(()=>{const c=tagCat();return TG.tagsOf(it,c).filter(x=>{const t=c.byId.get(x);return t&&!t.legacy}).map(x=>`<span class="ch" data-go="tag:${esc(x)}" style="cursor:pointer">${esc(TG.pathOf(x,c,false))}<b data-act="tgunfile" data-id="${id}" data-t="${esc(x)}" title="Remove this tag" aria-label="Remove ${esc(c.byId.get(x).name)}">×</b></span>`).join("")})()}<button class="lnk" data-act="tgadd" data-id="${id}">+ Tag…</button>`)}
    ${isEv?row("Type",`<div class="qb">${seg("etype",ETYPES.map(([v,e,l])=>[v,e+" "+l]),it.etype||"")}</div>${it.etypeAuto?`<div class="mute dsm">${it.etypeAI?"AI guess":"guessed"}, tap to confirm</div>`:""}`):""}
    ${isEv?row("Whose",`${seg("whose",[["mine","Mine"],["other","Someone else's"]],whoseOf(it))} ${(it.whoseAuto||!it.whose)?`<span class="mute dsm">auto-set${whoPersonOf(it)?" ("+esc(pname(whoPersonOf(it)))+")":""}, tap to confirm</span>`:""}`):""}
    ${isEv?row("Highlight",seg("main",[["0","Regular"],["1","★ Main event of the day"]],it.main?"1":"0")):""}
    ${isEv?row("Short title",`<input data-f="shortTitle" placeholder="${esc(autoShort(it))}" value="${esc(it.shortTitle||"")}" style="width:min(100%,320px)"> <button class="lnk" data-act="shortregen" data-id="${id}" title="Rebuild from the event title">Regenerate</button><div class="mute dsm">Shown for main events in the monthly log. Blank uses the auto version.</div>`):""}
   </div></div>
   <div class="xs"><div class="xt">Connections</div><div class="xg">
    ${row("People",`${chs(it.people,pname,"person")}${add("person","+ Person…",S.people)}`)}
    ${row("Related",`${chs(it.events,ename,"event")}${chs(it.related,x=>{const o=itemById(x);return o?itemLabel(o):x},"rel")}${add("rel","+ Add related…")}${isEv?` <button data-act="newnote" data-id="${id}" class="xsens">+ New note</button>`:""}${back.length?`<div class="mute dsm" style="margin-top:3px">${isEv?"Notes and items linked here":"Linked from"}: ${back.slice(0,16).map(b=>`<span class="ch" data-go="${b.kind==="event"?"event":"item"}:${esc(b.id)}" style="cursor:pointer">${esc(itemLabel(b))}</span>`).join("")}</div>`:""}`)}
    ${row("Links",`${lk.join("")}<input class="add" data-ent="link" placeholder="Paste a link, press Enter" style="width:210px">`)}
   </div></div>
   <details class="xs xadv" data-mid="${id}" ${S.xmore&&S.xmore[it.id]?"open":""}><summary><span class="xt">More</span><span class="mute dsm">Type, log times${k==="task"?", history":""}</span></summary><div class="xg">
    ${row("Type",seg("kind",[["task","Task"],["event","Event"],["note","Note"],["document","Document"]],k))}
    ${k==="task"?"":row("Date is",`<div class="xdate"><select data-f="datePrec" aria-label="How exact is this date"><option value="day" ${!isFuzzy(it)?"selected":""}>Exact day</option><option value="week" ${it.datePrec==="week"?"selected":""}>Week only</option><option value="month" ${it.datePrec==="month"?"selected":""}>Month only</option><option value="season" ${it.datePrec==="season"?"selected":""}>Season only</option><option value="year" ${it.datePrec==="year"?"selected":""}>Year only</option></select>${isFuzzy(it)?` <label class="mute dsm"><input type="checkbox" data-f="dateApprox" ${it.dateApprox?"checked":""}> around</label>`:""}</div>`)}
    ${row("Logged",`<div class="xdate"><input type="datetime-local" data-f="loggedAt" aria-label="Logged at" value="${esc((it.loggedAt||"").slice(0,16))}"> <button class="lnk" data-act="lognow" data-id="${id}">Now</button></div>`)}
    ${k==="task"?row("On day",`<div class="xdate"><input type="date" data-f="date" aria-label="The daily page this task sits on" title="The daily page this task sits on. It moves forward when the task is migrated." value="${esc(it.date||"")}"></div><div class="mute dsm">${it.status==="done"&&it.doneAt?"Completed "+esc(fmtDT(it.doneAt)):"Due "+esc(dueText(it))} · Migrated ${nmig(it)}×${(it.migs||[]).length?" ("+(it.migs||[]).map(m=>esc(shortDate(m.from)+"→"+shortDate(m.to))).join(", ")+")":""}</div>`):""}
   </div></details>
   ${ftH}</div>`;
}
/* An item's details read as text until Edit; S.xedit remembers the choice per item until the page changes */
function xEditing(it){const v=S.xedit&&S.xedit[it.id];return v!==undefined?!!v:!String(it.text||"").trim()}
function detailHtml(it){
  const d=(it.detail||"").trim();if(!d)return"";const mo=S.moreOpen[it.id],long=d.length>90||d.includes("\n");
  return`<div class="clamp1 ${mo?"open":""}">${mo?'<div class="mkd">'+inlineImgs(mdRender(it,d),1)+'</div>':inlineImgs(linkTerms(it,mdPlain(d).replace(/\s*\n\s*/g," · ")),0)}</div>${long?`<button class="lnk" data-act="moretxt" data-id="${esc(it.id)}">${mo?"show less ▴":"show more ▾"}</button>`:""}`;
}
const SVGI={
 cal:'<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2.5"/><path d="M3 8.5h14M7 2.8v3M13 2.8v3"/></svg>',
 calMain:'<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2.5" fill="currentColor"/><path d="M3 8.5h14M7 2.8v3M13 2.8v3" stroke="var(--bg)"/><path d="M7 2.8v3M13 2.8v3"/></svg>',
 ppl:'<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="7" r="2.6"/><circle cx="13.6" cy="8.2" r="2.1"/><path d="M2.8 16c.4-2.8 2.4-4.2 4.7-4.2s4.3 1.4 4.7 4.2M12.6 12.2c2.2-.3 4 .9 4.6 3.4"/></svg>',
 userM:'<svg viewBox="0 0 20 20" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="10" cy="6.5" r="3.3"/><path d="M3.5 17c.5-3.6 3-5.4 6.5-5.4s6 1.8 6.5 5.4z"/></svg>',
 userO:'<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 2" aria-hidden="true"><circle cx="10" cy="6.5" r="3"/><path d="M3.7 16.6c.5-3.4 2.9-5 6.3-5s5.8 1.6 6.3 5z"/></svg>',
 note:'<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.8h7.2L16 6.6V16a1.4 1.4 0 0 1-1.4 1.4H5A1.4 1.4 0 0 1 3.6 16V4.2A1.4 1.4 0 0 1 5 2.8z"/><path d="M12 2.8v4h4M6.5 10h7M6.5 13h5"/></svg>',
 doc:'<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.8h7.2L16 6.6V16a1.4 1.4 0 0 1-1.4 1.4H5A1.4 1.4 0 0 1 3.6 16V4.2A1.4 1.4 0 0 1 5 2.8z"/><path d="M12 2.8v4h4M7.5 14l5-5M8.5 9h4v4"/></svg>'
};
/* What kind of thing an item is, as an emoji on a tinted tile (owner, 2026-12-04: "make tasks and events and what not emoji, and more
   clearly differentiate them"). One place decides it: rows, Inbox cards, Today's blocks and an item's own page all read these. A
   task's own mark on a row stays its check circle, which also completes it. kindKey: task, event, meeting, note or document. */
const KIND_EMO={task:"✅",event:"🗓️",meeting:"🤝",note:"📝",document:"📄"},KIND_WORD={task:"Task",event:"Event",meeting:"Meeting",note:"Note",document:"Document"};
const kindKey=it=>{const k=it.kind||"task";return k==="event"&&(it.sub==="meeting"||it.transcript||it.summary)?"meeting":k};
const kindTile=(key,cls)=>`<span class="ktile k-${key}${cls?" "+cls:""}" aria-hidden="true">${KIND_EMO[key]||"📝"}</span>`;
function leadIcon(it){
  const k=it.kind||"task",st=it.status||"open",kk=kindKey(it);
  if(k==="task"){const dn=st==="done";return`<span class="chk ${st}" data-act="cycle" data-tip="${dn?"Mark not done":"Mark complete"}" role="button" aria-label="${dn?"Mark not done":"Mark complete"}">${dn?"✓":st==="dropped"?"–":""}</span>`}
  return`<span class="gl kl" data-act="edit" title="${KIND_WORD[kk]||"Note"}${it.main?" · main event":""}">${kindTile(kk,it.main?"main":"")}</span>`}
/* a document's link, as a small chip that opens it in a new tab (src/documents.ts); nothing for other kinds or a document with no link */
function docChip(it){if(it.kind!=="document")return"";const u=window.tabulaDocuments.docUrl(it);
  if(u){const l=(it.doc&&it.doc.label)||"Link";return`<a class="cb" href="${esc(u)}" target="_blank" rel="noopener" title="Open the ${esc(l)}">${esc(l)}</a>`}
  const f=it.doc&&it.doc.provider==="upload"?(it.files||[])[0]:null;
  return f?`<a class="cb" href="${esc(fileHref(f))}" target="_blank" rel="noopener" data-aid="${esc(f.aid||"")}" title="Open the file kept in the app">File</a>`:""}
/* Documents (docs/product/plan-documents.md). A document is made from a link or a file, then its text is read: a web page through the
   `fetch-doc` function, a Word, PDF or text file in the browser (src/docText.ts). The text goes in `detail` (searchable); text the owner
   has edited is never replaced. The title is the one the source gave (a dragged link carries its text), else the page's or file's own,
   else a name made from the address. A file already saved is never added twice. */
async function readDocument(it){const DD=window.tabulaDocuments,u=DD.docUrl(it);
  if(!u)return{status:"none",note:"There's no link to read.",words:0,edited:false};
  let res;try{res=await DD.readFromLink(u,window.tabulaFetchDoc,window.tabulaDriveDoc)}catch(e){res={status:"failed",text:"",note:"Couldn't read it."}}
  const r=DD.applyRead(it,res);await saveItem(it);
  return{status:res.status,note:res.note,words:DD.wordCount(res.text),edited:r.edited}}
const docSay=r=>r.status==="ok"?r.words.toLocaleString()+" words saved":(r.note||"no text");
/* the AI gives a document a one-line summary and, when its title says nothing ("Untitled document", "IMG_1234"), a clear one, from the first
   part of its saved text (src/docAi.ts). Silent about failure: it only returns why, and the summary can be asked for again. */
async function aiDocument(it){const DD=window.tabulaDocuments,no=why=>({titled:false,summarized:false,why});
  if(!S.sample)return no("AI is not available here.");
  if(!it.doc||!String(it.detail||"").trim())return no("There is no saved text to read.");
  const ctx={spheres:aiSphereText(),people:S.people.filter(p=>!p.ignored&&!p.isSelf).slice(0,250).map(p=>p.name+((p.akas||[]).length?" [also "+p.akas.slice(0,3).join(", ")+"]":"")).join("; "),tags:aiCollText(),lessons:aiLessons("document")};
  let out=null;try{out=await S.sample.json(DD.docPrompt(it.text,it.detail,ctx),{modelTier:"quick"})}catch(e){out=null}
  const ai=DD.parseAi(out);if(!ai.title&&!ai.summary)return no("The AI couldn't read it right now.");
  const r=DD.applyAi(it,ai);await saveItem(it);
  try{r.proposed=!!(await proposeDocTags(it,ai))}catch(e){r.proposed=false}
  return r}
/* the people, tags and sphere the AI found in a document go to the Inbox as one suggestion, and only when it worked something out
   (docSuggestions in src/docAi.ts: names and tags the owner already has, nothing the document carries or was turned down). Adding a
   document never waits for this: the document is saved first. */
async function proposeDocTags(it,ai){const DD=window.tabulaDocuments,c=tagCat();
  const mine=S.props.filter(p=>p.kind==="docTags"&&p.targetId===it.id);
  if(mine.some(p=>p.status==="pending"||p.status==="snoozed"))return null;
  const no=mine.filter(p=>p.status==="rejected"),pn=id=>(S.people.find(x=>x.id===id)||{}).name||"";
  const s=DD.docSuggestions(ai,{sphere:aiSphere,defaultSphere:DEFAULT_SPHERE,
    person:n=>{const k=engCanon(n),p=S.people.find(x=>x.name===k);return p&&!p.ignored&&!p.isSelf?p.name:null},
    tag:n=>{const t=TG.findTag(n,c);return t&&!(t.legacy&&t.legacy.sphere)&&TG.fileable(t.id,c)?t.name:null},
    current:{sphere:sphereOfIt(it),people:(it.people||[]).map(pn),tags:TG.tagsOf(it,c).map(id=>(c.byId.get(id)||{}).name||"")},
    refused:{sphere:no.map(p=>p.item&&p.item.sphere).filter(Boolean),people:no.flatMap(p=>p.tagPeople||[]),tags:no.flatMap(p=>p.tagColls||[])}});
  if(!DD.worthAsking(s))return null;
  const item={kind:"document",text:it.text,sphere:s.sphere||sphereOfIt(it)};
  const p=await addProp({kind:"docTags",targetId:it.id,date:it.date||today(),srcType:"document",src:{name:"Document"},reason:"The AI read the document and found who and what it's about",
    sphereFrom:sphereOfIt(it),tagPeople:s.people,tagColls:s.tags,ai:TL.snapOf(item,s.people),item});
  if(S.view==="review")render();return p}
async function addDocument(url,title,o){o=o||{};const DD=window.tabulaDocuments,p=DD.parseLink(url);
  if(!p){toast("That doesn't look like a web address.");return null}
  const have=V().find(i=>i.kind==="document"&&i.doc&&(p.fileId?i.doc.fileId===p.fileId:i.doc.url===p.url));
  if(have){toast("Already saved as a document: "+shortOf(have).slice(0,40),5000);return have}
  const it=DD.newDocument(p.url,{id:uid("i"),today:today(),sphere:DEFAULT_SPHERE,title,src:{name:o.from||"Link",loc:p.host}});
  await saveItem(it);
  toast("Added. Reading its text…",20000);
  const r=await readDocument(it);
  let ai=null;if(r.status==="ok"&&S.sample){toast("Naming it…",20000);ai=await aiDocument(it)}
  toastUndo("Added document: "+shortOf(it).slice(0,50)+" · "+docSay(r)+(ai&&ai.proposed?" · suggestions in the Inbox":""),async()=>{S.items=S.items.filter(i=>i.id!==it.id);S._m=null;await del("items",it.id);render()},()=>openItem(it.id));
  return it}
/* documents from files on the computer: the text is read here. The original goes where Settings › Appearance says: in the owner's Drive
   (the document is then a Drive document, linked by file id, so Read Text Again works), in the app's storage, or nowhere (links only).
   A file with no readable text is only added if its original is kept somewhere. */
async function addDocumentFiles(files){const DD=window.tabulaDocuments,DP=window.tabulaDrop,added=[],mode=attachMode();
  const sorted=DP.sortDrop([...files],mode),gone=DP.refusedText(sorted.refused);
  if(gone)toast(gone,8000);
  /* on the Documents page a picture is a document too */
  for(const f of [...sorted.files,...sorted.images]){
    const readable=DP.canRead(f);if(readable)toast("Reading "+f.name+"…",30000);
    const res=readable?await DD.textFromFile(f):{status:"none",text:"",note:"Too large to read its text here. The file is kept."},title=res.title||DD.stemTitle(f.name);
    const drv=mode==="drive"?await fileToDrive(f):null,file=!drv&&mode!=="link"?await fileToApp(f):null;
    if(res.status!=="ok"&&!drv&&!file){toast("Nothing was added for "+f.name+": "+(res.note||"no text")+(mode==="link"?" Files are not kept (Settings › Appearance).":""),8000);continue}
    const base={id:uid("i"),today:today(),sphere:DEFAULT_SPHERE};
    let it;
    if(drv){it=DD.newDocument(drv.link,{...base,title,src:{name:"File",loc:"Drive"}});Object.assign(it.doc,{fileName:f.name,mime:f.type,bytes:f.size})}
    else it=DD.newFileDocument({...base,title,fileName:f.name,mime:f.type,bytes:f.size});
    DD.applyRead(it,res);it.doc.titleAuto=true;if(file)it.files=[file];
    await saveItem(it);
    if(res.status==="ok"&&S.sample){toast("Naming "+f.name+"…",20000);await aiDocument(it)}
    added.push({it,res:{status:res.status,note:res.note,words:DD.wordCount(res.text)}})}
  if(!added.length)return;
  const first=added[0];
  toastUndo(added.length===1?"Added document: "+shortOf(first.it).slice(0,50)+" · "+docSay(first.res):"Added "+added.length+" documents.",async()=>{for(const a of added){S.items=S.items.filter(i=>i.id!==a.it.id);await del("items",a.it.id)}S._m=null;render()},added.length===1?()=>openItem(first.it.id):null)}
function pickDocumentFiles(){const i=document.createElement("input");i.type="file";i.multiple=true;i.onchange=()=>{if(i.files.length)addDocumentFiles(i.files)};i.click()}
/* under a document's property line: what was read, and a way to read it again */
function docNote(x){const d=x.kind==="document"&&x.doc;if(!d)return"";const DD=window.tabulaDocuments;
  const m=d.textStatus==="ok"?DD.wordCount(x.detail).toLocaleString()+" words saved from "+(d.provider==="upload"?"the file":"the link")+(d.fetchedAt?" · "+shortDate(ymd(new Date(d.fetchedAt))):"")+(d.truncated?" · long, so the end was cut off":""):(d.note||"No text saved yet.");
  const sum=d.summary?`<p class="dsm">${esc(d.summary)}</p>`:"",canSum=!d.summary&&S.sample&&d.textStatus==="ok"&&String(x.detail||"").trim();
  return sum+`<p class="mute dsm">${esc(m)}${DD.docUrl(x)?` <button class="lnk" data-act="docread" data-id="${esc(x.id)}">Read Text Again</button>`:""}${canSum?` <button class="lnk" data-act="docsum" data-id="${esc(x.id)}">Summarize</button>`:""}</p>`}
async function openNewDocument(){const url=await askText("Link to the document (a Google Doc, a Drive file or any web page):","https://");if(url)await addDocument(url)}
/* drag anything into the app to capture it (src/drop.ts). Outside an item: a link becomes a document, dragged words open a new capture
   with them filled in, a file becomes a document (its original kept as Settings › Appearance says), and a picture is shrunk, kept in the
   app (its original in Drive with My Google Drive on) and the Shared photos sheet asks where it goes; on the Documents page a picture is a
   document. Too-large files are refused with a toast. A drag that started inside the app is never read, and a file dropped on an item
   goes to that item (the handlers further down). Paste a link on the Documents page too. */
async function dropPhotos(fs){toast("Adding "+fs.length+" picture"+(fs.length>1?"s":"")+"…",30000);let n=0;
  for(const f of fs){const m=await addImage(f,"",{src:"Dropped",place:"ask",max:1280});if(m)n++}
  if(!n){toast("Couldn't add the picture");return}
  toast("Added "+n+" picture"+(n>1?"s":"")+".");await placePhotos(true)}
async function captureDrop(fs,onDocs){const DP=window.tabulaDrop,s=DP.sortDrop(fs,attachMode()),gone=DP.refusedText(s.refused);
  if(gone)toast(gone,8000);
  if(onDocs){if(s.files.length||s.images.length)await addDocumentFiles([...s.files,...s.images]);return}
  if(s.files.length)await addDocumentFiles(s.files);
  if(s.images.length)await dropPhotos(s.images)}
function captureDroppedText(text){const now=Date.now(),D={id:uid("d"),text,pill:"auto",created:now,updated:now,day:today()};draftPutLocal(D);openNew(undefined,undefined,D.id)}
(function(){
  let inApp=false,lit=false;
  const editable=t=>!!(t&&t.closest&&t.closest("input,textarea,select,[contenteditable='true'],[contenteditable='']"));
  const types=e=>[...((e.dataTransfer&&e.dataTransfer.types)||[])];
  const wordy=e=>{const t=types(e);return !inApp&&!t.includes("Files")&&(t.includes("text/uri-list")||t.includes("text/x-moz-url")||t.includes("text/html")||t.includes("text/plain"))&&!editable(e.target)};
  const light=v=>{if(lit===v)return;lit=v;const h=document.getElementById("content");if(h)h.classList.toggle("docdrop",v)};
  const onDocs=()=>S.view==="list"&&S.arg==="documents";
  const inZone=t=>!!(t&&t.closest&&(t.closest("[data-kdz]")||t.closest(".it[data-id]")));
  const filey=e=>{const t=types(e);return !inApp&&t.includes("Files")&&!editable(e.target)&&!inZone(e.target)};
  /* a dropped folder is a file too; mark it so it is refused by name */
  const dropped=dt=>{const its=[...(dt.items||[])].filter(i=>i.kind==="file");return[...dt.files].map((f,k)=>{let d=false;try{const en=its[k]&&its[k].webkitGetAsEntry&&its[k].webkitGetAsEntry();d=!!(en&&en.isDirectory)}catch(_){}if(d)f.dir=true;return f})};
  document.addEventListener("dragstart",()=>{inApp=true},true);
  document.addEventListener("dragend",()=>{inApp=false;light(false)},true);
  document.addEventListener("dragover",e=>{if(!wordy(e)&&!filey(e))return;e.preventDefault();try{e.dataTransfer.dropEffect="copy"}catch(_){}light(true)});
  document.addEventListener("dragleave",e=>{if(lit&&!e.relatedTarget)light(false)});
  document.addEventListener("drop",e=>{light(false);
    if(filey(e)){e.preventDefault();const fs=dropped(e.dataTransfer);if(fs.length)captureDrop(fs,onDocs());return}
    if(!wordy(e))return;e.preventDefault();const dt=e.dataTransfer;
    const w=window.tabulaDrop.dropIntent({uriList:dt.getData("text/uri-list"),mozUrl:dt.getData("text/x-moz-url"),text:dt.getData("text/plain"),html:dt.getData("text/html")});
    if(w.kind==="link"){addDocument(w.link.url,w.link.title,{from:"Dropped link"});return}
    if(w.kind==="text"){captureDroppedText(w.text);return}
    toast("Nothing to capture in that. Try a file, a picture, a link or some text.",5000)});
  document.addEventListener("paste",e=>{if(S.view!=="list"||S.arg!=="documents"||editable(e.target))return;const c=e.clipboardData;if(!c)return;
    const d=window.tabulaDocuments.linkFromDrop({text:c.getData("text/plain"),html:c.getData("text/html")});if(!d)return;e.preventDefault();addDocument(d.url,d.title,{from:"Pasted link"})});
})();
async function completeTask(it){
  S.hold=S.hold||{};S.holdT=S.holdT||{};S.spawned=S.spawned||{};
  it.status="done";it.doneAt=localIso();S.hold[it.id]=Date.now()+2000;
  clearTimeout(S.holdT[it.id]);
  S.holdT[it.id]=setTimeout(async()=>{delete S.hold[it.id];delete S.holdT[it.id];
    if(it.status==="done"&&it.recur&&!S.spawned[it.id]){try{S.spawned[it.id]=await spawnRecurring(it)}catch(e){}}
    if(typing())S.dirty=true;else paintContent()},2000);
  await saveItem(it);
  const nm=String(it.text||"");toastUndo("Completed: "+(nm.length>40?nm.slice(0,40)+"…":nm),()=>reopenTask(it));
}
async function reopenTask(it){
  S.hold=S.hold||{};S.holdT=S.holdT||{};S.spawned=S.spawned||{};
  clearTimeout(S.holdT[it.id]);delete S.holdT[it.id];delete S.hold[it.id];
  it.status="open";it.doneAt=null;await saveItem(it);
  const sp=S.spawned[it.id];if(sp){delete S.spawned[it.id];S.items=S.items.filter(i=>i.id!==sp);S._m=null;try{await del("items",sp)}catch(e){}paintContent()}
}
/* how long a task takes: a small quiet pill after the title ("30m", "1h30"); on an open task without one, "+ time" shows only
   while the row is hovered. Either opens the duration picker. */
function durPill(it){if((it.kind||"task")!=="task")return"";const m=+it.minutes||0;
  if(m>0)return`<button type="button" class="dur" data-act="durpick" title="Takes about ${esc(DT.fmtMinutes(m))}. Click to change" aria-label="Duration ${esc(DT.fmtMinutes(m))}. Change">${esc(DT.fmtMinutes(m))}</button>`;
  return isOpen(it)&&!it.sensitive?`<button type="button" class="dur ghost" data-act="durpick" title="How long will it take?" aria-label="Add a duration">+ time</button>`:""}
const DUR_PICKS=[15,30,45,60,90,120];
function durMenu(it,el){closeDurMenu();const m=document.createElement("div");m.id="durm";m.className="selmenu";m.setAttribute("role","menu");
  const cur=+it.minutes||0;
  m.innerHTML=`<div class="opts">${DUR_PICKS.map(n=>`<div class="opt${cur===n?" cur":""}" role="menuitem" data-dm="${n}">${DT.fmtMinutes(n)}</div>`).join("")}${cur?`<div class="opt ink2" role="menuitem" data-dm="0">No Duration</div>`:""}</div>`;
  document.body.appendChild(m);const r=el.getBoundingClientRect(),w=m.getBoundingClientRect();
  m.style.left=Math.max(4,Math.min(r.left,innerWidth-w.width-6))+"px";m.style.top=(r.bottom+2+w.height>innerHeight?Math.max(4,r.top-w.height-2):r.bottom+2)+"px";
  m.addEventListener("mousedown",e=>e.preventDefault());
  m.addEventListener("click",async e=>{const o=e.target.closest("[data-dm]");if(!o)return;closeDurMenu();const n=+o.dataset.dm,was=it.minutes;
    if(n>0)it.minutes=n;else delete it.minutes;await saveItem(it);
    toastUndo(n>0?"Takes "+DT.fmtMinutes(n)+": "+String(it.text||"").slice(0,40):"No duration on "+String(it.text||"").slice(0,40),async()=>{if(was)it.minutes=was;else delete it.minutes;await saveItem(it)})})}
function closeDurMenu(){const m=document.getElementById("durm");if(m)m.remove()}
/* chip editing on rows: clicking a task's due chip or its list chip opens a small menu for just that field (the row itself
   still opens the full editor). Shares the duration picker's popover, so the same close rules apply. */
function chipPop(el,html,onPick){closeDurMenu();const m=document.createElement("div");m.id="durm";m.className="selmenu";m.setAttribute("role","menu");
  m.innerHTML=`<div class="opts">${html}</div>`;document.body.appendChild(m);const r=el.getBoundingClientRect(),w=m.getBoundingClientRect();
  m.style.left=Math.max(4,Math.min(r.left,innerWidth-w.width-6))+"px";m.style.top=(r.bottom+2+w.height>innerHeight?Math.max(4,r.top-w.height-2):r.bottom+2)+"px";
  m.addEventListener("mousedown",e=>{if(!e.target.closest("input"))e.preventDefault()});
  m.addEventListener("click",e=>{const o=e.target.closest("[data-cv]");if(!o)return;closeDurMenu();onPick(o.dataset.cv)});
  const di=m.querySelector("input[type=date]");if(di)di.addEventListener("change",()=>{if(!di.value)return;closeDurMenu();onPick("d:"+di.value)});
  const ti=m.querySelector("input[data-cvin]");if(ti){let fired=false;const go=()=>{if(fired||!ti.value.trim())return;fired=true;closeDurMenu();onPick("in:"+ti.value.trim())};ti.addEventListener("change",go);ti.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();e.stopPropagation();go()}})}}
const copt=(v,l,cur,cls)=>`<div class="opt${cur?" cur":""}${cls?" "+cls:""}" role="menuitem" data-cv="${esc(v)}">${l}</div>`;
function dueMenu(it,el){const t=today(),pk=DT.dueKindOf(it),cd=it.due||"";
  const wk0=DT.periodFrom("week",t,0),wk1=DT.periodFrom("week",t,1),mo0=DT.periodFrom("month",t,0);
  const html=copt("d:"+t,"Today",pk==="day"&&cd===t)+copt("d:"+addDays(t,1),"Tomorrow",pk==="day"&&cd===addDays(t,1))
    +copt("w:"+wk0,"This Week",pk==="week"&&cd===wk0)+copt("w:"+wk1,"Next Week",pk==="week"&&cd===wk1)+copt("m:"+mo0,"This Month",pk==="month"&&cd===mo0)
    +`<label class="opt mdate">Pick a Date <input type="date" aria-label="Pick a due date" value="${esc(pk==="day"?cd:"")}"></label>`
    +(cd?copt("go","Go to That Day",false,"ink2")+copt("none","No Due Date",false,"ink2"):"");
  chipPop(el,html,async v=>{
    if(v==="go"){const pr=DT.duePeriod(it);location.hash=pr&&pr.kind==="month"?"#month:"+pr.start.slice(0,7):"#day:"+(pr?pr.start:cd);return}
    const prev={date:it.date,history:[...(it.history||[])],due:it.due,status:it.status,migs:[...(it.migs||[])],ord:it.ord,logged:it.logged,dueKind:it.dueKind,monthly:it.monthly};
    const back=async()=>{Object.assign(it,prev);if(!prev.dueKind)delete it.dueKind;if(!prev.monthly)delete it.monthly;await saveItem(it)};
    const nm=String(it.text||"").slice(0,40);
    if(v==="none"){setDue(it,"day",null);await saveItem(it);toastUndo("No due date on "+nm,back);return}
    const [k,d]=[v[0],v.slice(2)];
    if(k==="d"){if(d===tday(it)&&!DT.isPeriod(it))return;await migrate(it,d,true);toastUndo("Due "+shortDate(d)+": "+nm,back);return}
    const kind=k==="w"?"week":"month";if(pk===kind&&cd===d)return;
    it.migs=[...(it.migs||[]),{from:tday(it),to:d,at:localIso()}];setDue(it,kind,d);await saveItem(it);
    toastUndo("Due "+DT.periodLabel(kind,d,t).toLowerCase()+": "+nm,back)})}
function listMenu(it,el){const cur=listOf(it);
  chipPop(el,copt("next","Next Action",cur==="next")+copt("waiting","Waiting For",cur==="waiting")+copt("someday","Someday",cur==="someday"),async v=>{
    if(v===cur)return;const prev={list:it.list,due:it.due,date:it.date,dueKind:it.dueKind,monthly:it.monthly};setList(it,v);if(!it.due){delete it.dueKind;delete it.monthly}await saveItem(it);
    toastUndo((v==="next"?"Back to next actions":v==="waiting"?"Waiting for":"Someday")+": "+String(it.text||"").slice(0,40),async()=>{for(const f of ["list","due","date","dueKind","monthly"])if(prev[f]===undefined)delete it[f];else it[f]=prev[f];await saveItem(it)})})}
document.addEventListener("mousedown",e=>{if(!(e.target.closest&&e.target.closest("#durm,[data-heard],[data-act=durpick],[data-act=chipdue],[data-act=chiplist],[data-act=wrmore],[data-act=chipfu]")))closeDurMenu()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDurMenu()});
window.addEventListener("scroll",e=>{if(!(e.target&&e.target.closest&&e.target.closest("#durm")))closeDurMenu()},true);
function itemRow(it,o){
  o=o||{};const k=it.kind||"task",st=it.status||"open",open=S.expanded[it.id];
  const lead=leadIcon(it);
  const car=carriedN(it)?`<span class="cb" title="Originally logged ${esc(it.history[0])}; moved ${carriedN(it)}×">Moved ${carriedN(it)}×</span>`:"";
  const left=o.showDate&&k==="task"&&isOpen(it)&&tday(it)<today()?`<span class="cb od" role="button" tabindex="0" data-act="chipdue" title="Click to change the due date. Due ${esc(tday(it))}; logged ${esc((it.history&&it.history[0])||it.date)}">Overdue · ${esc(dueText(it))}</span>`:k==="task"&&isOpen(it)&&tstart(it)!==tday(it)?spanLabel(it):(o.showDate&&it.date&&tday(it)!==S.date&&!(k==="task"&&isOpen(it))?`<span class="cb">${esc(shortDate(tday(it)))}</span>`:"");
  const c=k==="event"?cleanTitle(it):{t:it.text,time:it.time};
  const lt=k==="note"&&it.loggedAt&&it.loggedAt.length>10?`<span class="tm" title="Logged ${esc(fmtDT(it.loggedAt))}">${esc(normTime(it.loggedAt.slice(11,16)))}</span>`:"";
  const onEv=k==="note"&&(it.events||[]).length?`<span class="cb" data-go="event:${esc(it.events[0])}" style="cursor:pointer" title="Attached to this event">↳ ${esc(evLabel(itemById(it.events[0])||{text:"event",date:""}))}</span>`:"";
  const full=S.detailMode==="all"&&!open;
  const acs0=`<span class="ac"><button class="lnk" data-act="popout" title="Open full page" aria-label="Open full page">${ic("expand")}</button><button class="lnk" data-act="edit" title="Open" aria-label="Open">${ic("edit")}</button></span>`;
  if(it.sensitive&&!(open&&S.reveal[it.id]))return maskRow(it,lead,acs0);
  const sr=tselOn()&&tselRowOk(it);
  return`<div class="it ${k==="task"?st:""}${S.sel===it.id?" sel":""}${sr?" selrow"+(S.tsel.ids[it.id]?" picked":""):""}" data-id="${esc(it.id)}"${!it.sensitive&&!o.noDrag&&!sr?DRAGA:""}>${sr?`<input type="checkbox" class="tsb" data-act="tsel" ${S.tsel.ids[it.id]?"checked":""} aria-label="Select this ${k==="task"?"task":k==="event"?"event":"note"}">`:lead}
   <div class="mid"><div class="ttl">${it.sensitive?`<span class="sens" title="${sensTip(it)}">${ic("lock")}</span>`:""}${it.star?`<span class="star prio" title="Priority">${ic("bang")}</span> `:""}${c.time&&k==="event"?`<span class="tm">${esc(c.time)}</span>`:lt}<span data-act="edit">${mdTitle(it,c.t)}</span>${durPill(it)}${left}${car}${lbadge(it)}${onEv}${docChip(it)}</div>
    ${k==="document"&&it.doc&&it.doc.summary?`<div class="dt dsum" title="${esc(it.doc.summary)}">${esc(it.doc.summary)}</div>`:""}
    ${full?detailHtml(it):""}
    ${full?`<div>${chips(it)}</div>`:""}</div>
   ${keyThumb(it)}<div class="rt">${heldDone(it)?`<button class="lnk undo-i" data-act="undone" data-id="${esc(it.id)}">Undo</button>`:""}${S.fields.due?duePill(it):""}</div>
   <span class="ac">${S.fields.due&&duePill(it)?`<span class="acdue">${duePill(it)}</span>`:""}${S._unlinkFor?`<button class="lnk" data-act="unlink2" title="Unlink from this page" aria-label="Unlink from this page">${ic("unlink")}</button>`:""}<button class="lnk" data-act="star" title="Priority" aria-label="Priority">${ic("bang")}</button><button class="lnk" data-act="popout" title="Open full page" aria-label="Open full page">${ic("expand")}</button>${isOpen(it)?`<button class="lnk" data-act="qmig" aria-label="Move on" title="${DT.isPeriod(it)?"Move to "+(tday(it)<today()?"this ":"the next ")+DT.dueKindOf(it):"Migrate to "+(tday(it)<today()?"today":"tomorrow")}">${ic("migrate")}</button>`:""}<button class="lnk" data-act="edit" title="Open" aria-label="Open">${ic("edit")}</button></span></div>`;
}
/* ---------- list / table / board with filters ---------- */
function itemsView(items,key,defGroup,opts){
  opts=opts||{};S.base[key]=items;
  /* a page with lenses: the Show row is its lenses, a Narrow row suggests chips, and View gains Span, Detail and Mentions */
  const lp=(S.lensPg||{})[key],lcur=lp&&lensCur(key),lsp=(lcur&&lcur.spec)||{};
  if(lp)opts={...opts,pre:lensRow(key,items,((S.tlx||{})[key]||{}).mentions)};
  const lsel=(act,cur,L,lab)=>`<span class="lnw"><span class="mute">${lab}</span><select data-act="${act}" aria-label="${lab}">${L.map(([v,l])=>`<option value="${v}" ${cur===v?"selected":""}>${l}</option>`).join("")}</select></span>`;
  const filt=S.filt[key]||(S.filt[key]={}),q=S.fq[key]||"";
  const mode=S.modes[key]||"list",group=S.groups[key]!=null?S.groups[key]:(defGroup||"");
  const sort=S.sorts[key]||{f:"date",d:1};
  const opt=f=>{const set=new Set();items.forEach(i=>fieldVals(i,f).forEach(v=>set.add(v)));return[...set].sort()};
  let h="";
  if(opts.tabs){const tab=S.tabs[key]||"Open";
    if(tab!=="Open")h+=quietBack("Open tasks",` data-vk="${key}"`,`data-act="tab" data-v="Open"`)+`<h2 class="quiettitle">${esc(tab)} <span class="c">${opts.counts[tab]}</span></h2>`}
  h+=`<div class="ctlp" data-vk="${key}">${opts.pre?`<div class="ctlr"><div class="ctll">Show</div><div class="ctlc">${opts.pre}</div></div>`:""}${lp?lensChips(key,applyFilters(items,key)):""}<div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="fq" placeholder="Search" value="${esc(q)}" style="width:170px">
    ${FIELDS.map(([f,l])=>{const o=opt(f);return o.length>12?`<input class="pillsel ${filt[f]?"on":""}" list="fl-${key}-${f}" data-act="filtq" data-f="${f}" placeholder="${l}…" value="${esc(filt[f]||"")}" style="width:${filt[f]?150:110}px"><datalist id="fl-${key}-${f}">${o.map(v=>`<option value="${esc(v)}"></option>`).join("")}</datalist>`:`<select class="pillsel ${filt[f]?"on":""}" data-act="filt" data-f="${f}"><option value="">${l}</option>${o.map(v=>`<option ${filt[f]===v?"selected":""}>${esc(v)}</option>`).join("")}</select>`}).join("")}</div></div>${opts.noRules?"":advHtml(key,items)}<div class="ctlr"><div class="ctll">View</div><div class="ctlc"><div class="seg">${["table","list","board"].map(m=>`<button class="${mode===m?"on":""}" data-act="mode" data-v="${m}">${({table:"Table",list:"List",board:"Board"})[m]}</button>`).join("")}</div>
    <div class="seg" role="radiogroup" aria-label="Layout">${[["list","List"],["cards","Cards"],["board","Board"],["timeline","Timeline"]].map(([v,l])=>`<button data-act="mode" data-v="${v}" role="radio" aria-checked="${mode===v}" class="${mode===v?"on":""}">${l}</button>`).join("")}</div> <span class="mute">${mode==="board"?"Columns":"Group"}</span><select data-act="group"><option value="">${mode==="board"?"Status":"No grouping"}</option>${FIELDS.map(([f,l])=>`<option value="${f}" ${group===f?"selected":""}>${l}</option>`).join("")}</select>
    <span class="mute">Sort</span><select data-act="sortf">${SORTS.map(([f,l])=>`<option value="${f}" ${sort.f===f?"selected":""}>${l}</option>`).join("")}</select><button data-act="sortdir">${sort.d>0?"↑":"↓"}</button>
    ${lp?lsel("lensspan",lsp.span||"all",LNS.SPANS,"Span")+(mode==="timeline"?lsel("lensdetail",lsp.detail||"all",LNS.DETAILS,"Detail")+(lp.kind==="person"?lsel("lensment",lsp.mentions||"with",[["with","Shown"],["only","Only Mentions"],["no","Hidden"]],"Mentions"):""):""):""}
    <button data-act="fields">Fields</button><span class="sp"></span><span class="mute" id="cnt-${key}"></span><button data-act="more">⋯</button></div></div></div>`;
  h+=`<div id="res-${key}">${photoStrip(key)}${itemsBody(applyFilters(items,key),mode,group,key)}</div>`;return h;
}
function applyFilters(items,key){const A=S.adv[key],lc=(S.lensPg||{})[key]&&(S.lens||{})[key],hd=hideDoneIn(key);return(lc?lensPassOf(items,lc.spec):items).filter(i=>!(hd&&doneNow(i))&&matches(i,S.filt[key],S.fq[key]||"")&&advMatch(i,A))}
function groupOf(list,group,key){
  if(!group)return[["",list]];const m=new Map();
  list.forEach(it=>fieldVals(it,group).forEach(v=>{if(!m.has(v))m.set(v,[]);m.get(v).push(it)}));
  let ks=[...m.keys()];
  if(group==="kinds")ks.sort((a,b)=>KINDS_ORDER.indexOf(a)-KINDS_ORDER.indexOf(b));
  else if(group==="status")ks.sort((a,b)=>["Open","Done","Dropped","—"].indexOf(a)-["Open","Done","Dropped","—"].indexOf(b));
  else if(group==="sphere")ks.sort((a,b)=>SPHERES.indexOf(a)-SPHERES.indexOf(b));
  else if(group==="dueband"){const B=["Overdue","Today","Next 7 days","Later","No date"];ks.sort((a,b)=>B.indexOf(a)-B.indexOf(b))}
  else if(group==="carried")ks.sort().reverse();else ks.sort();
  return ks.map(k=>[k,sortItems(m.get(k),key)]);
}
/* Timeline layout (src/timeline.ts; docs/product/plan-person-timeline.md): coming up, a Today line, then the past by year and month.
   On a person's page S.tlx[key] adds mentions (named but not linked) and their organization changes as milestones. */
/* ---------- Lenses (src/lens.ts): named ways to look at one page's connected items. A page that has them registers itself in
   S.lensPg[key] (person, organization, tag and collection pages). Choosing a lens sets the page's ordinary controls (rules, group,
   layout), so Filter and View show what it does, plus a span, a detail level and how mentions show, kept in S.lens[key]. ---------- */
const lensFields=()=>ADVF.map(x=>x[0]);
const savedLenses=()=>(S.views||[]).map(v=>LNS.lensOfRecord(v,lensFields())).filter(Boolean);
const lensList=key=>{const p=(S.lensPg||{})[key];return p?LNS.lensesFor(savedLenses(),p):[]};
function lensUse(key,l){const s=JSON.parse(JSON.stringify(l.spec||{}));(S.lens=S.lens||{})[key]={id:l.id,name:l.name,spec:s};
  S.adv[key]=s.adv?JSON.parse(JSON.stringify(s.adv)):{m:"all",c:[]};S.filt[key]={};S.fq[key]="";
  if(s.mode)S.modes[key]=s.mode;else delete S.modes[key];
  if(s.mode==="timeline"&&!S.sorts[key])S.sorts[key]={f:"date",d:-1};
  if(s.group!=null)S.groups[key]=s.group;else delete S.groups[key];
  if(S.dgOpen)delete S.dgOpen[key];if(S.tlLim)delete S.tlLim[key]}
/* the lens a page is on; a first visit opens on its default (a tag or organization page keeps its own layout until a lens is picked) */
function lensCur(key){const p=(S.lensPg||{})[key];if(!p)return null;
  const w=S.lensWant;if(w&&w.id===p.id){S.lensWant=null;lensUse(key,w.lens)}
  if(!(S.lens||{})[key]){const d=LNS.defaultLens(lensList(key),p);if(d.builtin&&d.id==="all"&&p.kind!=="person")(S.lens=S.lens||{})[key]={id:d.id,name:d.name,spec:{}};else lensUse(key,d)}
  return S.lens[key]}
const lensUp=i=>TLN.isUpcoming(i,tday(i)||"",today(),isOpen);
const lensPassOf=(items,spec)=>LNS.lensPass(items,spec,{today:today(),dayOf:i=>tday(i)||"",upcoming:lensUp});
/* what the page shows right now as one spec (the lens plus any rules and filters added since), for saving and comparing */
function lensSpecNow(key){const c=lensCur(key)||{spec:{}},A=JSON.parse(JSON.stringify(S.adv[key]||{m:"all",c:[]}));A.c=advLive(A);
  Object.entries(S.filt[key]||{}).forEach(([f,v])=>{if(v&&lensFields().includes(f))A.c.push({f,o:"is",v})});
  return LNS.cleanSpec({...c.spec,adv:A,group:S.groups[key]!=null?S.groups[key]:c.spec.group,mode:S.modes[key]||c.spec.mode},lensFields())}
/* the assistant opens a page on a lens (src/commands.ts `set_page_lens`) */
function lensOpen(kind,id,l){S.lensWant={id,lens:l};const h="#"+(kind==="person"?"person:":kind==="org"?"org:":"tag:")+id;if(location.hash===h)paintContent();else location.hash=h}
/* Describe a View: the owner's words become a lens. The AI runs once, here; the page then draws from the settings it gave,
   shown in the ordinary controls to check. Nothing is saved until the owner saves it as a lens. */
function openLensDescribe(key){const p=S.lensPg[key];
  openModal(`<h3 style="margin-top:0">Describe a View</h3><textarea id="ld_t" style="min-height:96px;width:100%" aria-label="How this page should show what is connected" placeholder="How should this page show what is connected to ${esc(p.name)}? For example: lead with school and activities, fold the practices, and leave out errands."></textarea><p class="mute">The page is set up from what you write and shown for you to check. Nothing is saved until you save it as a lens.</p><div class="row"><button class="pri" id="ld_ok">Show It</button><button id="ld_c">Cancel</button></div>`);
  g("ld_c").onclick=closeModal;g("ld_t").focus();
  g("ld_ok").onclick=async()=>{const text=g("ld_t").value.trim();if(!text){g("ld_t").focus();return}
    if(!S.sample||!S.sample.json){toast("The AI isn't available right now. Set the view with Filter and View instead.");return}
    const items=S.base[key]||[],vals={},opts={};
    ["coll","sphere","person","list","status","source"].forEach(f=>{const m=new Map();items.forEach(i=>fieldVals(i,f).forEach(v=>{if(v!=="—")m.set(v,(m.get(v)||0)+1)}));vals[f]=[...m.entries()].sort((a,b)=>b[1]-a[1]);opts[f]=vals[f].map(x=>x[0])});
    let r=null;try{r=await S.sample.json(LNS.describePrompt(text,{kind:p.kind,name:p.name,rel:(p.attrs||{}).rel,values:vals,labels:Object.fromEntries(ADVF),today:today()}),{modelTier:"quick"})}catch(e){r=null}
    const d=LNS.parseDescribed(r,lensFields());
    if(!d){toast("That didn't work. Try again, or set the view with Filter and View.");return}
    closeModal();lensUse(key,{id:"described",name:d.name,spec:LNS.resolveValues(d.spec,opts,sphName)});S.lens[key].applies=d.applies;paintContent();
    toast("Showing “"+d.name+"”. Check it, then save it as a lens from the … menu.",7000)}}
function lensRow(key,items,mentions){const c=lensCur(key),L0=lensList(key),L=L0.some(l=>l.id===c.id)?L0:[{id:c.id,name:c.name,spec:c.spec},...L0];
  const n=l=>{const s=l.spec,A=s.adv;let a=s.mentions==="only"?[]:lensPassOf(items,s);if(s.mentions&&s.mentions!=="no"&&mentions)a=a.concat(lensPassOf(mentions,s));if(A)a=a.filter(i=>advMatch(i,A));return s.detail==="highlights"?a.filter(isHl).length:a.length};
  return`<div class="seg lensseg" role="radiogroup" aria-label="Lens">${L.map(l=>`<button data-act="lens" data-v="${esc(l.id)}" role="radio" aria-checked="${c.id===l.id}" class="${c.id===l.id?"on":""}">${esc(l.name)} <span class="c">${n(l)}</span></button>`).join("")}</div><button class="lensm" data-act="lensmenu" title="Lens options" aria-label="Lens options" aria-haspopup="menu">${ic("more")}</button>`}
/* the lens menu: save what the page shows as a lens, for this page, the pages a rule picks, or every page of the kind */
function lensMenu(key,el){const c=lensCur(key),cur=lensList(key).find(l=>l.id===c.id),mine=cur&&!cur.builtin,changed=cur&&!LNS.sameSpec(lensSpecNow(key),cur.spec);
  chipPop(el,copt("describe","Describe a View…")+(mine&&changed?copt("update","Save Changes to “"+esc(cur.name)+"”"):"")+copt("save","Save as a Lens…")+(mine?copt("edit","Rename or Move “"+esc(cur.name)+"”…")+copt("del","Delete “"+esc(cur.name)+"”",0,"red"):"")+copt("groups","Groupings…"),v=>lensMenuDo(key,v))}
async function lensMenuDo(key,v){const c=lensCur(key),rec=S.views.find(x=>x.id===c.id&&x.lens);
  if(v==="describe")return openLensDescribe(key);
  if(v==="groups")return openGroupings(key);
  if(v==="save")return openLensSave(key,null);
  if(!rec)return;
  if(v==="edit")return openLensSave(key,rec);
  if(v==="update"){const was=rec.lens.spec;rec.lens={...rec.lens,spec:lensSpecNow(key)};upsertLocal("views",rec);await save("views",rec);S.lens[key].spec=JSON.parse(JSON.stringify(rec.lens.spec));paintContent();
    toastUndo("Saved the changes to “"+rec.lens.name+"”.",async()=>{rec.lens={...rec.lens,spec:was};upsertLocal("views",rec);await save("views",rec);paintContent()});return}
  if(v==="del"){await del("views",rec.id);S.views=S.views.filter(x=>x!==rec);delete S.lens[key];paintContent();
    toastUndo("Deleted the lens “"+rec.lens.name+"”.",async()=>{upsertLocal("views",rec);await save("views",rec);paintContent()})}}
function openLensSave(key,rec){const p=S.lensPg[key],L=rec&&rec.lens,noun=({person:"Person",org:"Organization",coll:"Collection",tag:"Tag"})[p.kind];
  const opts=[["page","Only "+p.name]],A=p.attrs||{};
  if(p.kind==="person"){(A.rel||[]).forEach(v=>opts.push(["w:rel:"+v,"People Whose Relationship Is "+v]));(A.type||[]).forEach(v=>opts.push(["w:type:"+v,"People of Type "+v]));(A.org||[]).forEach(v=>opts.push(["w:org:"+v,"People at "+v]));(A.area||[]).forEach(v=>opts.push(["w:area:"+v,"People in "+v]))}
  opts.push(["all","Every "+noun]);
  /* a described view arrives with a name and a guess at where it belongs ("my kids": people with this relationship) */
  const tmp=!rec&&S.lens[key]&&S.lens[key].id==="described"?S.lens[key]:null,relOpt=opts.find(o=>o[0].startsWith("w:rel:"));
  const cur=L?(L.page?"page":L.where?"w:"+L.where.f+":"+L.where.v:"all"):tmp&&tmp.applies==="all"?"all":tmp&&tmp.applies==="relationship"&&relOpt?relOpt[0]:"page";
  if(!opts.some(o=>o[0]===cur))opts.push([cur,"People Where "+L.where.f+" Is "+L.where.v]);
  openModal(`<h3 style="margin-top:0">${rec?"Rename or Move the Lens":"Save as a Lens"}</h3><div class="f"><label for="ls_n">Name</label><input id="ls_n" value="${esc(L?L.name:tmp?tmp.name:"")}" placeholder="For example School and activities" maxlength="40"><label for="ls_w">Use it on</label><select id="ls_w">${opts.map(([v,l])=>`<option value="${esc(v)}"${v===cur?" selected":""}>${esc(l)}</option>`).join("")}</select></div><p><label><input type="checkbox" id="ls_d"${L&&L.def?" checked":""}> Open those pages on this lens</label></p><p class="mute">${rec?"The lens keeps what it shows; this changes its name and where it appears.":"Saves what this page shows now: its rules, grouping, layout, span and detail. It appears in the Show row."}</p><div class="row"><button class="pri" id="ls_ok">Save</button><button id="ls_c">Cancel</button></div>`);
  g("ls_c").onclick=closeModal;g("ls_n").focus();g("ls_n").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();g("ls_ok").click()}};
  g("ls_ok").onclick=async()=>{const name=g("ls_n").value.trim(),w=g("ls_w").value,def=g("ls_d").checked;if(!name){g("ls_n").focus();return}
    const lens={name,pageKind:p.kind,def,spec:L?L.spec:lensSpecNow(key)};
    if(w==="page")lens.page=p.id;else if(w.startsWith("w:")){const i=w.indexOf(":",2);lens.where={f:w.slice(2,i),v:w.slice(i+1)}}
    const v=rec?{...rec,lens}:{id:uid("v"),lens,order:S.views.length};closeModal();
    /* one default per target: saving this lens as the one a page opens on takes that mark off its twins */
    const same=o=>o.id!==v.id&&o.lens&&o.lens.def&&o.lens.pageKind===p.kind&&(o.lens.page||"")===(lens.page||"")&&JSON.stringify(o.lens.where||null)===JSON.stringify(lens.where||null);
    if(def)for(const o of S.views.filter(same)){o.lens={...o.lens,def:false};upsertLocal("views",o);await save("views",o)}
    upsertLocal("views",v);await save("views",v);S.lens[key]={id:v.id,name,spec:JSON.parse(JSON.stringify(lens.spec))};paintContent();toast(rec?"Saved.":"Saved the lens “"+name+"”.")}}
/* suggested chips: what most often appears on the items shown (collections, spheres, other people, kinds); a tap adds it as a rule */
function lensChips(key,shown){const p=S.lensPg[key],A=S.adv[key]||{c:[]},has=(f,v)=>A.c.some(r=>r.f===f&&r.o==="is"&&String(r.v||"").toLowerCase()===v.toLowerCase())||(S.filt[key]||{})[f]===v;
  const F=LNS.facets(shown,["coll","sphere","person","kind"],fieldVals,{skip:(f,v)=>has(f,v)||(f==="person"&&p.kind==="person"&&v===p.name)||(f==="coll"&&p.kind!=="person"&&p.kind!=="org"&&v===p.name)});
  const lab=x=>x.f==="sphere"?sphName(x.v):x.f==="kind"?(KINDS_PL[x.v]||x.v):x.f==="person"?"With "+x.v:x.v;
  return F.length?`<div class="lensch" role="group" aria-label="Narrow to">${F.map(x=>`<span class="lfc" role="button" tabindex="0" data-act="facet" data-f="${esc(x.f)}" data-v="${esc(x.v)}" title="Show only these">${esc(lab(x))} <span class="c">${x.n}</span></span>`).join("")}</div>`:""}
const isHl=i=>!!(i.main||i.hl||(i.kind!=="task"&&i.star));
/* names the owner gave to titles that are one thread ("ortho appt" is Orthodontist), read by the Digest's runs */
const DG_ID="dg-groups",dgGroups=()=>(((S.views||[]).find(v=>v.id===DG_ID)||{}).dg||{}).groups||{};
/* Groupings: the owner confirms which titles are one thread; the AI may suggest some, from the titles on this page. Kept in one
   `views` record (dg-groups), so they follow the owner to every device and every page's Digest reads them. */
function openGroupings(key,st){const G=st?st.G:{...dgGroups()},props=st?st.props:[],off=st?st.off:new Set(),by={};
  Object.entries(G).forEach(([t,n])=>(by[n]=by[n]||[]).push(t));
  const cur=Object.entries(by).map(([n,ts])=>`<div class="setrow"><div><b>${esc(n)}</b><div class="mute dsm">${esc(ts.join(" · "))}</div></div><button class="lnk" data-gx="${esc(n)}" title="Stop grouping these" aria-label="Stop grouping ${esc(n)}">${ic("close")}</button></div>`).join("");
  const pr=props.map((g,i)=>`<label class="setrow"><div><b>${esc(g.name)}</b><div class="mute dsm">${esc(g.shown.join(" · "))}</div></div><input type="checkbox" data-gp="${i}"${off.has(i)?"":" checked"} aria-label="Group these as ${esc(g.name)}"></label>`).join("");
  openModal(`<h3 style="margin-top:0">Groupings</h3><p class="mute">Things with different titles that are one thread. The Digest counts each group as one run, on every page.</p>${cur||pr?"":`<p class="mute">None yet. Suggest Groupings looks through the titles on this page.</p>`}${cur}${pr?`<div class="sub">Suggested</div>${pr}`:""}<div class="row"><button class="pri" id="gg_ok">Save</button><button id="gg_ai">Suggest Groupings</button><button id="gg_c">Cancel</button></div>`);
  const b=g("mbox"),state=()=>({G,props,off});
  g("gg_c").onclick=closeModal;
  b.querySelectorAll("[data-gx]").forEach(x=>x.onclick=()=>{Object.keys(G).forEach(t=>{if(G[t]===x.dataset.gx)delete G[t]});openGroupings(key,state())});
  b.querySelectorAll("[data-gp]").forEach(x=>x.onchange=()=>{if(x.checked)off.delete(+x.dataset.gp);else off.add(+x.dataset.gp)});
  g("gg_ai").onclick=async()=>{if(!S.sample||!S.sample.json){toast("The AI isn't available right now.");return}
    const tc=DG.titleCounts((S.base[key]||[]).filter(i=>!isHl(i)),i=>cleanTitle(i).t||i.text||"");let r=null;
    try{r=await S.sample.json(DG.groupPrompt(tc,G),{modelTier:"quick"})}catch(e){r=null}
    const found=DG.parseGroups(r,tc,G);if(!found.length){toast(r?"Nothing here looks like one thing under two names.":"That didn't work. Try again.");return}
    openGroupings(key,{G,props:found,off:new Set()})};
  g("gg_ok").onclick=async()=>{const groups={...G};props.forEach((p,i)=>{if(!off.has(i))p.titles.forEach(t=>groups[t]=p.name)});
    const was=(S.views||[]).find(v=>v.id===DG_ID),rec={id:DG_ID,dg:{groups}};closeModal();upsertLocal("views",rec);await save("views",rec);paintContent();
    toastUndo("Saved the groupings.",async()=>{const back=was||{id:DG_ID,dg:{groups:{}}};upsertLocal("views",back);await save("views",back);paintContent()})}}
function dgSummary(s){const p=[];if(s.since&&s.since<today().slice(0,4))p.push("Since "+s.since);
  if(s.next)p.push("Next: "+(s.next.type==="item"?cleanTitle(s.next.item).t||s.next.item.text:s.next.text)+", "+shortDate(s.next.day));
  if(s.open)p.push(s.open+" open task"+(s.open===1?"":"s"));if(s.mostly.length)p.push("Mostly "+s.mostly.join(", "));
  return p.length?`<p class="dgs">${esc(p.join(" · "))}</p>`:""}
function dgFoldRow(f,g){const n=f.n,one={task:"task",event:"event",note:"note",document:"document"},pl=(k,c)=>c+" "+(c===1?one[k]||k:(KINDS_PL[k]||k).toLowerCase());
  const parts=f.parts?Object.entries(f.parts).map(([k,c])=>pl(k,c)).join(", "):"";let t="",m="";
  if(f.what==="run"){t=f.title;m=f.next?n+" coming":n+" times"}
  else if(f.what==="done")t=n+" tasks done";
  else if(f.what==="mention")t="Mentioned "+n+" times";
  else if(f.what==="more"){t=n+" more";m=parts}
  else if(f.what==="bundle"){t=f.title||"From one capture";m=parts}
  else{t=n+(f.hl?" other":"")+" thing"+(n===1?"":"s");m=f.mostly&&f.mostly.length?"mostly "+f.mostly.join(", "):parts}
  const when=f.next?"Next "+shortDate(f.next):f.what==="year"||!f.first?"":f.first===f.last?shortDate(f.first):DG.rangeLabel(f.first,f.last);
  return`<div class="tle dgf${f.kind?" k-"+esc(f.kind):""}"><span class="tld"></span><div class="tlt">${esc(when)}</div><button class="dgb" data-act="dgfold" data-id="${esc(g+"§"+f.id)}" aria-expanded="${!!f.open}">${ic(f.open?"chevd":"chev")}<span class="dgt">${esc(t)}</span>${m?`<span class="dgm">${esc(m)}</span>`:""}</button></div>`}
function tlBody(list,key){
  const x=(S.tlx||{})[key]||{},c=(S.lens||{})[key],sp=(c&&c.spec)||{},s=S.sorts[key]||{f:"date",d:1},detail=sp.detail||"all",group=S.groups[key]||"";
  const men=x.mentions&&sp.mentions!=="no"&&!group?applyFilters(x.mentions,key):[],items=sp.mentions==="only"?[]:list;
  /* organization changes join the rail only when nothing narrows the page */
  const plain=!advLive(S.adv[key]).length&&!S.fq[key]&&!Object.values(S.filt[key]||{}).some(Boolean)&&!(sp.kinds||[]).length&&sp.scope!=="open"&&sp.mentions!=="only"&&!group;
  const from=LNS.spanStart(sp.span,today()),ms=plain?(x.milestones||[]).filter(m=>!from||m.day>=from):[];
  const base={today:today(),dayOf:i=>tday(i)||"",isOpen,order:s.d<0?"newest":"oldest",mentions:men,milestones:ms},O=(S.dgOpen||{})[key]||new Set();
  const build=(its,g)=>detail==="all"?TLN.buildTimeline(its,{...base,limit:((S.tlLim||{})[key])||60})
    :DG.buildDigest(its,{...base,detail,isHighlight:isHl,isDone:i=>i.kind==="task"&&(i.status==="done"||i.status==="dropped")&&!heldDone(i),titleOf:i=>cleanTitle(i).t||i.text||"",areaOf:i=>sphName(sphereOfIt(i)),open:new Set([...O].filter(k=>k.startsWith(g+"§")).map(k=>k.slice(g.length+1))),groups:dgGroups()});
  if(group){const gs=groupOf(items.slice(),group,key).filter(([,a])=>a.length);if(!gs.length)return`<p class="mute">Nothing matches.</p>`;
    return gs.map(([k,a])=>`<div class="gt">${esc(groupLabel(k))} <span class="c">${a.length}</span></div>${tlDraw(build(a,k),key,k,x)}`).join("")}
  return tlDraw(build(items,""),key,"",x)}
function tlDraw(r,key,g,x){
  if(!r.rows.length)return`<p class="mute">Nothing matches.</p>`;
  const sum=r.rows.find(e=>e.type==="summary"),rows=r.rows.filter(e=>e.type!=="summary");
  if(!rows.length)return`<p class="mute">Nothing matches.</p>`;
  const phM=x&&x.pid?personDayPhotos(x.pid):null;
  const when=e=>e.type==="milestone"?(e.prec==="year"?e.day.slice(0,4):shortDate(e.day)):e.item.datePrec&&e.item.datePrec!=="day"?dateLabel(e.item):e.day?shortDate(e.day):"";
  const row=e=>{if(e.type==="year")return`<h3 class="tly">${esc(e.label)}</h3>`;if(e.type==="month")return`<div class="tlm">${esc(e.label)}</div>${tlPhotos(phM,e)}`;if(e.type==="today")return`<div class="tlnow"><span>Today</span></div>`;
    if(e.type==="fold")return dgFoldRow(e,g);
    if(e.type==="milestone")return`<div class="tle tlms${e.sub?" dgsub":""}"><span class="tld"></span><div class="tlt">${esc(when(e))}</div><div class="tlmt">${esc(e.text)}</div></div>`;
    const i=e.item,k=i.kind||"task";
    return`<div class="tle k-${esc(k)}${e.mention?" tlx":""}${e.sub?" dgsub":""}"><span class="tld"></span><div class="tlt">${esc(when(e))}${e.mention?` · Mentioned <button class="lnk tlln" data-act="tllink" data-id="${esc(i.id)}" title="Link to ${esc(x.name||"this person")}" aria-label="Link to ${esc(x.name||"this person")}">${ic("chain")}</button>`:""}</div>${itemRow(i,{showDate:0})}</div>`};
  return`${sum&&!g?dgSummary(sum):""}<div class="tlv" data-vk="${esc(key)}">${rows.map(row).join("")}${r.more?`<button class="lnk tlmore" data-act="tlmore">Show Earlier (${r.more})</button>`:""}</div>`}
function itemsBody(list,mode,group,key){
  if(!list.length&&!(mode==="timeline"&&((S.tlx||{})[key]||{}).pid))return`<p class="mute">Nothing matches.</p>`;
  const gs=groupOf(list,group,key);
  if(mode==="cards"){const a=sortItems(list.slice(),key);return`<div class="cardgrid">${a.map(i=>`<div class="panel card" data-id="${esc(i.id)}">${keyThumb(i,"mkt")}<div class="mute dsm">${esc(({task:"Task",event:"Event",note:"Note"})[i.kind]||"")} · ${esc(dateLabel(i)||shortDate(tday(i)))}</div><b data-act="edit" style="cursor:pointer">${esc(safeTitle(i))}</b>${(i.people||[]).length?`<div class="mute dsm">${esc((i.people||[]).slice(0,4).map(pname).join(", "))}</div>`:""}</div>`).join("")}</div>`}
  if(mode==="timeline")return tlBody(list,key);
  if(mode==="board"){const g=group?gs:groupOf(list,"status",key);
    return`<div class="board">${g.map(([k,a])=>`<div class="col"><h3>${esc(groupLabel(k))} <span class="mute">${a.length}</span></h3>${a.map(i=>itemRow(i,{showDate:1})).join("")}</div>`).join("")}</div>`}
  if(mode==="table"){
    const rows=a=>a.map(i=>`<tr data-id="${esc(i.id)}"><td>${esc(tday(i)?shortDate(tday(i)):"")}</td><td>${esc(i.kind||"task")}</td><td>${i.kind==="task"?esc(fieldVals(i,"status")[0]):""}</td><td>${keyThumb(i,"tb")}${i.star?"★ ":""}<span data-act="edit" style="cursor:pointer">${esc(i.text)}</span></td><td>${esc(i.sphere||"")}</td><td>${esc(i.due?shortDate(i.due):"")}</td><td>${carriedN(i)||""}</td><td>${chips(i)}</td></tr>`).join("");
    return`<div class="tw"><table><thead><tr><th>Due / day</th><th>Type</th><th>Status</th><th>Title</th><th>Sphere</th><th>Due</th><th>Migrated</th><th>Links</th></tr></thead><tbody>${gs.map(([k,a])=>(group?`<tr><td class="bg2" colspan="8" ><b>${esc(groupLabel(k))}</b> <span class="mute">${a.length}</span></td></tr>`:"")+rows(sortItems(a,key))).join("")}</tbody></table></div>`}
  return gs.map(([k,a])=>`${group?`<div class="gt">${esc(groupLabel(k))} <span class="c">${a.length}</span></div>`:""}<div>${a.map(i=>itemRow(i,{showDate:!group||group!=="date",sphere:1})).join("")}</div>`).join("");
}
/* ---------- lists (task pages) ---------- */
const LISTS={
 tasks:{title:"All tasks",sub:"Every task. A migrated task lives only on its latest day.",base:i=>i.kind==="task",tabs:1,group:""},
 today:{title:"Due today",sub:"Open tasks sitting on or due today, and those due within this week or month.",base:i=>isOpen(i)&&dueOn(i,today())},
 week:{title:"This week",sub:()=>shortDate(weekStart(today()))+" to "+shortDate(addDays(weekStart(today()),6)),base:i=>isOpen(i)&&inRange(i,weekStart(today()),addDays(weekStart(today()),6)),group:"date"},
 next:{title:"Next week",sub:()=>shortDate(addDays(weekStart(today()),7))+" to "+shortDate(addDays(weekStart(today()),13)),base:i=>isOpen(i)&&inRange(i,addDays(weekStart(today()),7),addDays(weekStart(today()),13)),group:"date"},
 prio:{title:"Priorities",sub:"Open tasks marked high priority (cap "+CAP+" per day).",base:i=>isOpen(i)&&i.star},
 notes:{title:"Notes",sub:"Notes and ideas, newest first.",base:i=>i.kind==="note",group:""},
 documents:{title:"Documents",sub:"Files and pages kept elsewhere, with a link and the saved text. Drop a link or a file here, or paste a link.",base:i=>i.kind==="document",group:""},
 all:{title:"All items",sub:"Every task, note, event and document. Open Filter to add rules, then save the search as a view.",base:i=>true,group:"kinds"},
 overdue:{title:"Overdue",sub:"Open tasks left on an earlier day or past their due date.",base:i=>overdue(i)},
 lnext:{title:"Next actions",sub:"Tasks you can do next.",base:i=>isOpen(i)&&listOf(i)==="next",group:"sphere"},
 lwait:{title:"Waiting for",sub:"Things you are waiting on. The due date is when to check back.",base:i=>isOpen(i)&&listOf(i)==="waiting",group:"person"},
 lsome:{title:"Someday/Maybe",sub:"Parked ideas with no day. They stay off your daily log until you make them a next action.",base:i=>i.kind==="task"&&(i.status||"open")==="open"&&i.list==="someday",group:"sphere"}
};
/* Quiet counts (docs/DESIGN.md): what you set aside (done, dropped, dismissed, snoozed, ignored, archived) is never a tab or a
   section, only one line of counts at the end of the list it came from. Zero counts are left out. parts: [label, n, attributes]. */
function quietLine(parts,attrs){const p=parts.filter(x=>x[1]);return p.length?`<p class="quiet"${attrs||""}>${p.map(([l,n,a])=>`<button class="lnk" ${a}>${esc(l)} ${n}</button>`).join(`<span aria-hidden="true">·</span>`)}</p>`:""}
function quietBack(label,attrs,what){return`<div class="quiethead"${attrs||""}><button class="lnk" ${what}>${ic("back")}<span>${esc(label)}</span></button></div>`}
/* an open task with a start date shows on every day from its start to its due day (docs/DESIGN.md › Start and due) */
/* a task due within a week or month shows on every day of it, the same way (src/dates.ts) */
const tstart=i=>{const e=tday(i);if(i.kind!=="task"||!e||!isOpen(i))return e;let s=DT.dueFrom(i)||e;if(i.start&&i.start<s)s=i.start;return s<e?s:e};
function inRange(i,a,b){return tday(i)>=a&&tstart(i)<=b}
/* on a task that spans days: "Due today", or "Due Fri, Dec 11" on the days before it, so the due day stands out */
function spanLabel(it){if(tstart(it)===tday(it)||DT.isPeriod(it))return"";const d=tday(it),ref=S.view==="daily"&&S.range==="day"?S.date:today();
  if(d<today())return"";return d===ref?`<span class="cb due" title="Started ${esc(shortDate(it.start))}">Due ${d===today()?"today":esc(shortDate(d))}</span>`:ref<d?`<span class="cb" title="Started ${esc(shortDate(it.start))}">Due ${esc(shortDate(d))}</span>`:""}
function overdue(i){return isOpen(i)&&tday(i)<today()}
function pageList(k){
  const L=LISTS[k];if(!L)return"<p>Unknown list.</p>";
  const all=V().filter(L.base);const key="list-"+k;
  let items=all,opts={};
  let tail="";
  if(L.tabs){const c={Open:0,Done:0,Dropped:0};all.forEach(i=>c[({open:"Open",done:"Done",dropped:"Dropped"})[i.status||"open"]]++);
    const tab=S.tabs[key]||"Open";items=all.filter(i=>fieldVals(i,"status")[0]===tab);opts={tabs:1,counts:c};
    if(tab==="Open")tail=quietLine([["Done",c.Done,`data-act="tab" data-v="Done"`],["Dropped",c.Dropped,`data-act="tab" data-v="Dropped"`]],` data-vk="${key}"`)}
  S.exView={key};
  const sub=typeof L.sub==="function"?L.sub():L.sub;
  const tq=k==="notes"||k==="documents"||k==="all"?"":[["today","Due today"],["week","This week"],["next","Next week"],["prio","Priorities"],["overdue","Overdue"],["lnext","Next actions"],["lwait","Waiting for"],["lsome","Someday"],["tasks","All tasks"]].map(([v,l])=>{const n=V().filter(LISTS[v].base).filter(i=>v==="tasks"?isOpen(i):true).length;return`<a href="#list:${v}" class="${k===v?"on":""}">${l} <span class="mute">${n}</span></a>`}).join("");
  if(tq)opts.pre=`<div class="seg">${tq}</div>`;
  return`<p class="mute lsub" style="margin:0 0 4px">${esc(sub)} · ${items.length} item${items.length===1?"":"s"}</p>`+quickBar()+(tselOn()?tselBar(key):"")+itemsView(items,key,L.group||"",opts)+tail;
}
/* ---------- quick add ---------- */
function quickBar(){return"";
  return`<div class="quick"><input class="qa" placeholder="Add anything: a task, event or note. Just write it naturally (people, dates and times are picked up for you)" autocomplete="off"><button class="pri" data-act="qadd">Add</button></div>`;
}
async function ensureEntity(c,name){
  const hit=S[c].find(x=>x.name.toLowerCase()===name.toLowerCase());if(hit)return hit.id;
  const o={id:slug(name)+"-"+Math.random().toString(36).slice(2,5),name,created:Date.now()};upsertLocal(c,o);await save(c,o);return o.id;
}
/* ---------- effective day, lookups, smart add ---------- */
/* the day an item is due or on. A task due within a week or a month is due on the last day of it (src/dates.ts). */
function tday(i){return DT.effDay(i)}
/* due on day d, or within a week or month that includes d */
const dueOn=(i,d)=>tday(i)===d||(i.kind==="task"&&DT.isPeriod(i)&&DT.dueCovers(i,d));
/* "This week", "December" for a period; the day otherwise */
const dueText=(i,long)=>DT.dueLabel(i,today())||(long?longDate:shortDate)(tday(i));
function itemById(id){if(!S._m){S._m=new Map();S.items.forEach(i=>S._m.set(i.id,i))}return S._m.get(id)}
function evLabel(it){return safeTitle(it)+" · "+shortDate(it.date)}
function itemLabel(it){return(it.kind==="event"?"◯ ":it.kind==="task"?"• ":"– ")+safeTitle(it).slice(0,60)+" · "+shortDate(it.date)}
function nameTerms(){
  const fc={};S.people.filter(p=>!p.isSelf).forEach(p=>{const f=p.name.split(/\s+/)[0].toLowerCase();fc[f]=(fc[f]||0)+1});
  const m=[];S.people.filter(p=>!p.isSelf).forEach(p=>{const names=new Set([p.name,...(p.akas||[]),...nicksOf(p),...(p.preferred?[p.preferred,p.preferred+" "+pLast(p)]:[])]);const f=pFirst(p);if(f.length>=3&&fc[f.toLowerCase()]===1)names.add(f);names.forEach(n=>{if(!n||n.length<2)return;if(!/\s/.test(n)&&(fc[n.toLowerCase()]||0)>1)return;m.push([n,p.id])})});return m;
}
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const NAMESKIP=/^(text|email|ask|tell|see|ping|thank|help|send|remind|invite|review|plan|prep|follow|schedule|check|talk|chat|pray|bring|get|give|take|about|per|re|dr|mr|mrs|ms|coach|pastor|rev|prof|uncle|aunt|the|and|with|for|from|call|meet|meeting|lunch|dinner|coffee|breakfast|visit|trip|party|pick|drop|doctor|dentist|class|school|church|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|today|tomorrow|tonight|morning|afternoon|evening)$/i;
function nameClash(t,idx,len,p){
  const toks=String(p.name).toLowerCase().split(/\s+/);
  const before=t.slice(0,idx).match(/([A-Z][a-z]{2,})\s+$/),after=t.slice(idx+len).match(/^\s+([A-Z][a-z]{2,})(?![A-Za-z])/);
  const bad=w=>w&&!toks.includes(w.toLowerCase())&&!NAMESKIP.test(w);
  return !!((before&&bad(before[1]))||(after&&bad(after[1])));
}
/* Is this match really a name? (docs/product/capture-examples.md) A one-word name must be written as a proper noun (capital
   first letter), must not be part of a contraction ("I don't" is not Don), and a name that is also an everyday word
   (Will, Mark, May, Grant…) does not count at the start of a sentence ("Will you…", "Mark the date"). Full names
   ("don humpton") still match in any case. t is plain text or escaped HTML; st/len locate the match. */
const NAMEWORDS=new Set("will mark may june april august rose joy hope faith grace bill art pat sue don jack frank rich chase drew gene guy ray sky summer autumn dawn amber ruby pearl iris lily daisy holly ivy mercy sunny dale glen reed wade cliff rob carol bob penny sandy dusty rusty buck hunter grant earl major king page lane bud wes ben".split(" "));
function nameHit(t,st,len){const w=t.slice(st,st+len);if(/\s/.test(w))return true;
  if(w[0]===w[0].toLowerCase())return false;
  if((/^(['’]|&#39;)[a-z]/i.test(t.slice(st+len,st+len+6))&&!/^(['’]|&#39;)s(?![a-z])/i.test(t.slice(st+len,st+len+7)))||/(['’]|&#39;)$/.test(t.slice(Math.max(0,st-5),st)))return false;
  if(NAMEWORDS.has(w.toLowerCase())&&!/^(['’]|&#39;)s(?![a-z])/i.test(t.slice(st+len,st+len+7))){const pre=t.slice(0,st).replace(/(["“(\s]|&quot;)+$/,"");if(pre===""||/[.!?:;\n]$/.test(pre))return false}
  return true}
function findPeople(t,ctx){const ids=[],hits=[];
  nameTerms().forEach(([n,id])=>{const re=new RegExp("(^|[^A-Za-z])("+reEsc(n)+")(?![A-Za-z])","ig");let m;
    while((m=re.exec(t))){const st=m.index+m[1].length,en=st+n.length;
      if(!nameHit(t,st,n.length)){if(re.lastIndex<=m.index)re.lastIndex=m.index+1;continue}
      if(!/\s/.test(n)){const p=S.people.find(x=>x.id===id);if(p&&nameClash(t,st,n.length,p))continue}
      hits.push({st,en,id});if(re.lastIndex<=m.index)re.lastIndex=m.index+1}});
  hits.forEach(h=>{if(ids.includes(h.id))return;if(hits.some(o=>o.id!==h.id&&o.st<=h.st&&o.en>=h.en&&(o.en-o.st)>(h.en-h.st)))return;ids.push(h.id)});
  const am=ambigTokens();Object.keys(am).forEach(tok=>{const re=new RegExp("(^|[^A-Za-z])("+reEsc(tok)+")(?![A-Za-z])","ig");let m,ok=false;while((m=re.exec(t))){if(!nameHit(t,m.index+m[1].length,tok.length))continue;const after=t.slice(m.index+m[0].length);if(!/^\s+[A-Z][a-z]{2,}/.test(after)||/^\s+(and|the|but|said|told|asked|wants|called|will|was|is)\b/i.test(after)){ok=true;break}}
    if(ok&&!am[tok].some(id=>ids.includes(id)||((ctx&&ctx.people)||[]).includes(id))){const id=pickPerson(tok,am[tok],t,ctx);if(id&&!ids.includes(id))ids.push(id);else if(!id&&ctx&&ctx.unresolved)ctx.unresolved.push({tok,ids:am[tok]})}});return ids}
function linkTerms(it,raw){
  const terms=new Map();
  (it.people||[]).forEach(id=>{const p=S.people.find(x=>x.id===id);if(!p)return;[p.name,...(p.akas||[]),...nicksOf(p),p.name.split(/\s+/)[0]].forEach(n=>{if(n&&n.length>=3&&!/[&<>"']/.test(n))terms.set(n.toLowerCase(),"person:"+id)})});
  (it.colls||[]).forEach(id=>{const c=S.colls.find(x=>x.id===id);if(c&&!/[&<>"']/.test(c.name))terms.set(c.name.toLowerCase(),"coll:"+id)});
  [...(it.events||[]),...(it.related||[])].forEach(id=>{const o=S.items.find(x=>x.id===id);if(!o)return;const t=cleanTitle(o).t;[t,shortOf(o)].forEach(n=>{n=String(n||"").trim();if(n.length>=6&&!/[&<>"']/.test(n))terms.set(n.toLowerCase(),(o.kind==="event"?"event:":"item:")+id)})});
  const h=esc(raw);if(!terms.size)return h;
  const keys=[...terms.keys()].sort((a,b)=>b.length-a.length).map(reEsc);
  return h.replace(new RegExp("(^|[^A-Za-z])("+keys.join("|")+")(?![A-Za-z])","gi"),(m,pre,t,off,all)=>{const go=terms.get(t.toLowerCase());
    if(/^person:/.test(go)&&!nameHit(all,off+pre.length,t.length))return m;
    return pre+`<a class="tl" data-go="${esc(go)}">${t}</a>`});
}
const WDLOW=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
const MNL3=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function fmtMin(m){m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mi=m%60;return(h%12||12)+":"+String(mi).padStart(2,"0")+" "+(h>=12?"PM":"AM")}
function parseWhen(t,loose){
  let s=" "+String(t||"")+" ",date=null,time="";
  const lc0=s.toLowerCase();
  const part=/\b(tonight|tomorrow night|this evening|this afternoon|afternoon|evening)\b/.test(lc0)?"pm":/\b(this morning|morning)\b/.test(lc0)?"am":"";
  const apOf=x=>x?(/^p/i.test(x)?"pm":"am"):"";
  const guess=h=>part==="am"?"am":part==="pm"?"pm":(h>=7&&h<=11)?"am":"pm";
  const to24=(h,ap)=>ap==="pm"?(h%12)+12:(h%12);
  const RNG=/(^|[^\d\/:.\-])(?:(from|between|at)\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(-|–|—|to|until|till|and)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?![\d\/:\-]|\s*(?:am|pm|a\.m|p\.m)\b)/i;
  const m=s.match(RNG);
  if(m){
    const pre=(m[2]||"").toLowerCase(),sep=m[6].toLowerCase(),H1=+m[3],H2=+m[7],M1=+(m[4]||0),M2=+(m[8]||0);
    let a1=apOf(m[5]),a2=apOf(m[9]);
    const before=s.slice(0,m.index+m[1].length);
    const bare=!a1&&!a2&&!m[4]&&!m[8];
    let ok=H1<=24&&H2<=24&&M1<60&&M2<60&&!(sep==="and"&&pre!=="between")&&!/\b(chapters?|ch|pages?|pp|sections?|lessons?|weeks?|days?|verses?|lines?|vol|no|ex|exercises?|units?|#)\.?\s*$/i.test(before);
    if(ok&&bare&&!(pre||part||loose))ok=false;
    if(ok){
      let st,en;
      if(H1>12||H2>12){st=H1*60+M1;en=H2*60+M2}
      else{
        if(!a1&&a2){a1=a2;if(to24(H1,a1)*60+M1>=to24(H2,a2)*60+M2)a1=a1==="pm"?"am":"pm"}
        if(!a1)a1=guess(H1);
        st=to24(H1,a1)*60+M1;
        if(a2)en=to24(H2,a2)*60+M2;
        else{en=(H2%12)*60+M2+(st>=720?720:0);while(en<=st)en+=720}
      }
      time=fmtMin(st)+" – "+fmtMin(en);
      s=s.replace(RNG,"$1 ");
    }
  }
  if(!time){
    let x;
    const one=(re,fn)=>{if(time)return;const mm=s.match(re);if(mm){const r=fn(mm);if(r){time=r;s=s.replace(re,"$1 ")}}};
    one(/(^|[^\d\/:.\-])(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])/i,mm=>{const h=+mm[2];if(h<1||h>12)return"";return fmtMin(to24(h,apOf(mm[4]))*60+ +(mm[3]||0))});
    one(/(^|[^\w])(?:at\s+)?(noon|midnight)\b/i,mm=>/noon/i.test(mm[2])?"12:00 PM":"12:00 AM");
    one(/(^|[^\d\/:.\-])(\d{1,2}):(\d{2})(?![\d:])/,mm=>{const h=+mm[2],mi=+mm[3];if(h>23||mi>59)return"";return h>12||h===0?fmtMin(h*60+mi):fmtMin(to24(h,guess(h))*60+mi)});
    one(/(^|[^\d\/:.\-])at\s+(\d{1,2})(?![\d\/:\-])/i,mm=>{const h=+mm[2];if(h<1||h>12)return"";return fmtMin(to24(h,guess(h))*60)});
  }
  const D=(re,fn)=>{if(date)return;const mm=s.match(re);if(mm){const d=fn(mm);if(d){date=d;s=s.replace(re," ")}}};
  D(/\b(?:the )?day after tomorrow\b/i,()=>addDays(today(),2));
  D(/\btomorrow\b/i,()=>addDays(today(),1));
  D(/\byesterday\b/i,()=>addDays(today(),-1));
  D(/\b(?:today|tonight|this (?:morning|afternoon|evening))\b/i,()=>today());
  D(/\bin (\d+) (day|week)s?\b/i,mm=>addDays(today(),+mm[1]*(mm[2].toLowerCase()==="week"?7:1)));
  D(/\b(?:(next|this|on|by|before)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,mm=>{const idx=WDLOW.indexOf(mm[2].toLowerCase());let n=(idx-pd(today()).getDay()+7)%7;if(n===0&&/next/i.test(mm[1]||""))n=7;return addDays(today(),n)});
  D(/\b(?:on\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s*(\d{4}))?/i,mm=>{const mi=MNL3.indexOf(mm[1].slice(0,3).toLowerCase()),dd=+mm[2];if(dd<1||dd>31)return null;const y0=pd(today()).getFullYear();if(mm[3])return ymd(new Date(+mm[3],mi,dd));let d=ymd(new Date(y0,mi,dd));if(d<today())d=ymd(new Date(y0+1,mi,dd));return d});
  D(/\b(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/,mm=>{const mo=+mm[1],dd=+mm[2];if(mo<1||mo>12||dd<1||dd>31)return null;const y0=pd(today()).getFullYear();if(mm[3])return ymd(new Date(mm[3].length===2?2000+ +mm[3]:+mm[3],mo-1,dd));let d=ymd(new Date(y0,mo-1,dd));if(d<today())d=ymd(new Date(y0+1,mo-1,dd));return d});
  if(date||time)s=s.replace(/\b(?:in the |this )?(?:morning|afternoon|evening|tonight)\b/ig," ");
  let clean=s.replace(/\s+,/g,",").replace(/([,;])\s*(?=[,;])/g,"").replace(/,\s*(with|w\/)\b/ig," $1").replace(/\s{2,}/g," ").replace(/^[\s,;:\-–]+|[\s,;:\-–]+$/g,"");
  clean=clean.replace(/\s+\b(?:at|on|from|by|for|this|next|until|till)\s*$/i,"").trim();
  return{date,time,clean:clean||String(t||"").trim()};
}
/* hint: a one-tap date chip under a quick-add box ("today", "tomorrow", "week", "next", "someday"); it wins over the words */
function smartParse(txt,preset,hint){
  let t=txt.trim().replace(/^[-–•o]\s+/,m=>m),star=false;
  /* how long it takes ("30m", "1h30", "half an hour") and a week or month to do it in ("this week", "eom"), read first and taken
     out of the title, so they can't be mistaken for a time of day (src/dates.ts) */
  const dur=DT.parseDuration(t);if(dur&&dur.clean)t=dur.clean;
  let period=DT.parsePeriod(t,today());
  if(/(^|\s)!(\s|$)/.test(t)){star=true;t=t.replace(/(^|\s)!(\s|$)/g," ").trim()}
  if(/\b(urgent|asap|high priority|top priority|important)\b/i.test(t))star=true;
  const people=findPeople(t);
  const taskVerb=/^(call|email|send|buy|get|set|schedule|book|pay|finish|write|review|update|prepare|follow up|check|fix|make|order|renew|submit|draft|plan|pick up|drop off|ask|remind|read|clean|talk to|text|need to|have to|remember to|don't forget|todo|to do|should|edit|upload|post|print|return|pack|sort|organize|organise|file|share|publish|record|transcribe|scan|back up|backup|label|archive|create|build|design|proofread|revise|research|find|look up|look into|figure out|decide|choose|confirm|cancel|reschedule|register|sign up|sign|fill out|complete|deliver|mail|ship|wash|repair|replace|install|set up|take|bring|invite|thank|tag|caption)\b/i.test(t);
  const evWord=/\b(lunch|dinner|breakfast|coffee|meeting|mtg|appointment|party|game|concert|flight|trip|visit|dentist|doctor|reunion|luncheon|wedding|service|class|practice|rehearsal|show|movie|brunch|date night|interview|call w|call with)\b/i.test(t);
  const noteWord=/^(idea|note|thought|reflection|i (think|realized|noticed|wonder|learned)|remember when|quote)\b|\?\s*$/i.test(t)||(t.length>140&&!taskVerb);
  const when=parseWhen(t,preset==="event"||(evWord&&!taskVerb));
  if(period&&when.date)period=null;/* an exact day ("Friday this week") wins */
  const actCue=taskVerb||star||when.date||period||wordsOf(t)<6||/\b(need|needs|must|todo|to do|by (mon|tue|wed|thu|fri|sat|sun)\w*|due)\b/i.test(t);
  let kind,why;
  if(preset){kind=preset;why="you chose "+preset}
  else if(noteWord){kind="note";why=/\?\s*$/.test(t)?"it ends in a question":t.length>140&&!taskVerb?"it is long and has no action in it":"it opens like a thought or idea"}
  else if(when.time||(evWord&&!taskVerb)){kind="event";why=when.time?"it has a time ("+when.time+")":"it mentions an occasion with no action to take"}
  else if(actCue){kind="task";why=taskVerb?"it starts with an action word":star?"you marked it important":when.date?"it has a date to act by":wordsOf(t)<6?"it is short, so I assumed an action":"it says something needs doing"}
  else{kind="note";why="it describes something and I found no action or date to act on"}
  if(!preset){const L=learnedKind(t,kind);if(L){kind=L.kind;why=L.why}}
  const unknown=[];const m=t.matchAll(/\b(?:w\/|with|and)\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]+)?)/g);
  /* "Lunch with Jen Thursday": a day or month word after the name is not part of it */
  for(const x of m){const nm=x[1].replace(/\s(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Today|Tomorrow|Tonight|Noon|Next|This)[a-z]*$/,"");if(!S.people.some(p=>p.name.toLowerCase().startsWith(nm.split(" ")[0].toLowerCase())||(p.akas||[]).some(a=>a.toLowerCase()===nm.toLowerCase())))unknown.push(nm)}
  const colls=[];S.colls.forEach(c=>{if(new RegExp("\\b"+reEsc(c.name)+"\\b","i").test(t))colls.push(c.id)});
  TG.keywordTags(t,tagCat(),TG.ROOT_COLLS).forEach(id=>{const x=tagCat().byId.get(id);if(x&&x.legacy&&x.legacy.coll&&!colls.includes(id))colls.push(id)});
  /* the people named decide first: their tags (or, until tagged, their area), Personal only when nothing more specific */
  let sphere=null;{const ps=people.map(id=>sphereOfPerson(S.people.find(p=>p.id===id))).filter(Boolean);sphere=ps.find(s=>s!==DEFAULT_SPHERE)||null}
  if(!sphere)sphere=kwSphere(t);
  const list=/^\s*(waiting\s+(on|for)\b|wf\s*:)/i.test(t)?"waiting":/^\s*(someday\b|maybe\s*:)/i.test(t)?"someday":"";if(list&&!preset)kind="task";
  const fuzzy=(!when.date&&kind!=="task")?parseFuzzy(t):null;
  /* a period and a length belong to tasks; anything else keeps its words */
  let text=(kind==="event"&&(when.date||when.time)&&when.clean)?when.clean:t,minutes=null,dueKind=null,list2=list;
  /* the due day is its own field, so "tomorrow" or "by Friday" leaves the title ("Call the plumber", due tomorrow) */
  if(kind==="task"){if(period){text=period.clean||text;dueKind={kind:period.kind,due:period.due}}else if(when.date&&when.clean&&when.clean.trim().length>=3)text=when.clean.trim();if(dur)minutes=dur.minutes}
  else if(dur&&dur.clean)text=(kind==="event"&&(when.date||when.time)&&when.clean)?when.clean:txt.trim();
  /* the one-tap chip */
  const wh={...when};
  /* an event with a start time and a length gets its end ("at 10 for 90 min" → 10:00 AM – 11:30 AM) */
  if(kind==="event"&&dur&&wh.time&&!/–/.test(wh.time)){const st=timeMin(wh.time);if(st!=null&&st>=0)wh.time=wh.time+" – "+fmtMin(st+dur.minutes)}
  if(hint&&kind==="task"){dueKind=null;if(hint==="today")wh.date=today();else if(hint==="tomorrow")wh.date=addDays(today(),1);else if(hint==="week"||hint==="next")dueKind={kind:"week",due:DT.periodFrom("week",today(),hint==="next"?1:0)};else if(hint==="someday")list2="someday";if(hint==="week"||hint==="next"||hint==="someday")wh.date=null}
  return{kind,why,fuzzy,star,when:wh,people,colls,unknown,sphere,text,list:list2,minutes,period:dueKind};
}
/* a parsed task's due: {due, dueKind} for the record (no dueKind for a day) */
function parsedDue(p,base){if(p.list==="someday")return{due:null};if(p.period)return{due:p.period.due,dueKind:p.period.kind};return{due:p.when.date||base}}
async function addQuick(txt,date,sphereOverride,preset,hint){
  if(!txt||!txt.trim())return;const p=smartParse(txt,preset,hint);
  const people=[...p.people];
  for(const n of p.unknown){const e={id:slug(n)+"-"+Math.random().toString(36).slice(2,5),name:n,area:"Unsorted",areaGuess:true,created:Date.now()};upsertLocal("people",e);await save("people",e);people.push(e.id)}
  const base=date||(S.view==="daily"?S.date:today());
  const it={id:uid("i"),kind:p.kind,text:p.text,date:base,sphere:sphereOverride||p.sphere||DEFAULT_SPHERE,star:p.star,people,events:[],related:[],colls:p.colls,created:Date.now(),src:{name:"Quick add"},history:[]};
  if(p.kind==="task"){it.status="open";Object.assign(it,parsedDue(p,base));if(it.dueKind==="month")it.monthly=true;if(p.minutes)it.minutes=p.minutes;it.logged=base}
  if(it.kind==="task"&&p.list){it.list=p.list;if(p.list==="someday")it.due=null;else if(p.list==="waiting"&&!p.when.date&&!p.period)it.due=addDays(base>today()?base:today(),7)}
  if(it.kind==="event"){it.etype=guessEtype(it);it.etypeAuto=true}
  if(base===today())it.loggedAt=localIso();
  if(p.kind==="event"){it.date=p.when.date||base;if(p.when.time)it.time=p.when.time}
  else if(p.when.date)it.date=p.when.date;
  await saveItem(it);
  if(it.kind==="note")await autoTag(it);else{const c2={sphere:it.sphere,people:it.people,unresolved:[]};findPeople((it.text||"")+"\n"+(it.detail||""),c2);if(c2.unresolved.length)setTimeout(()=>resolveAmbig(it,c2.unresolved),400)}
  const stars=V().filter(i=>isOpen(i)&&i.star&&tday(i)===tday(it)).length;
  const bits=[({task:"Task",event:"Event",note:"Note"})[it.kind],it.sphere.replace(/^\S+\s/,""),dueText(it)];if(it.minutes)bits.push(DT.fmtMinutes(it.minutes));if(it.kind==="event"&&it.time)bits.push(it.time);
  if(people.length)bits.push(people.map(pname).join(", "));if(p.colls.length)bits.push(p.colls.map(cname).join(", "));if(p.star)bits.push("★"+(stars>CAP?" (over cap)":""));
  toastUndo("Added: "+bits.join(" · "),async()=>{S.items=S.items.filter(i=>i.id!==it.id);S._m=null;await del("items",it.id);render()},()=>openItem(it.id));
}
/* ---------- quick add preview ----------
   Under a quick-add box, as you type: one quiet line of chips showing what will be created, read by the same parser the add
   uses (smartParse): kind, title, day or period, time, length, sphere, #tags, @people. A task with no date gets one-tap date
   chips (Today, Tomorrow, This Week, Next Week, Someday); the one picked is sent with the add as a hint. */
const QA_WHEN=[["today","Today"],["tomorrow","Tomorrow"],["week","This Week"],["next","Next Week"],["someday","Someday"]];
function qaPreviewHtml(text,preset,sphere,hint,base){
  const t=String(text||"").trim();if(!t)return"";
  let p,raw;try{p=smartParse(t,preset,hint);raw=hint?smartParse(t,preset):p}catch{return""}
  const ch=(l,cls,tip)=>`<span class="chip${cls?" "+cls:""}"${tip?` title="${esc(tip)}"`:""}>${l}</span>`;
  const b=base||today(),title=String(p.text||"");
  const out=[ch(esc(({task:"Task",event:"Event",note:"Note"})[p.kind]||"Note"),"pvk"),ch(esc(title.slice(0,60)+(title.length>60?"…":"")),"pvt",title)];
  const taps=raw.kind==="task"&&!raw.when.date&&!raw.period&&!raw.list;
  if(p.kind==="task"){if(!taps){if(p.list==="someday")out.push(ch("Someday"));else if(p.period)out.push(ch(esc(DT.periodLabel(p.period.kind,p.period.due,today()))));else out.push(ch(esc(rel(p.when.date||b))))}
    else if(!hint&&b!==today()&&b!==addDays(today(),1))out.push(ch(esc(rel(b))));
    if(p.list==="waiting")out.push(ch("Waiting for"))}
  else if(p.kind==="event"){out.push(ch(esc(rel(p.when.date||b))));if(p.when.time)out.push(ch(esc(p.when.time)))}
  else if(p.fuzzy)out.push(ch(esc(p.fuzzy.label)));else if(p.when.date)out.push(ch(esc(rel(p.when.date))));
  if(p.kind==="task"&&p.minutes)out.push(ch(esc(DT.fmtMinutes(p.minutes)),"",`Takes about ${DT.fmtMinutes(p.minutes)}`));
  const sp=sphere||p.sphere||(guessSphere({title:t})||{}).sphere||DEFAULT_SPHERE;if(sp)out.push(ch(`<i class="dot" style="background:${tintFor("sphere:"+sp)}"></i>${esc(sphName(sp))}`));
  (p.colls||[]).forEach(c=>out.push(ch("#"+esc(cname(c)))));
  (p.people||[]).forEach(id=>out.push(ch("@"+esc(pname(id)))));
  (p.unknown||[]).forEach(n=>out.push(ch("@"+esc(n),"","New person")));
  if(p.star)out.push(ch(ic("bang")+"Priority"));
  /* no hint yet: the day it would land on shows as picked */
  const dflt=!hint?(b===today()?"today":b===addDays(today(),1)?"tomorrow":""):hint;
  return out.join("")+(taps?`<span class="pvtaps" role="group" aria-label="When">${QA_WHEN.map(([v,l])=>`<button type="button" class="chip${dflt===v?" chip-acc":""}" data-qaw="${v}" aria-pressed="${hint===v}">${l}</button>`).join("")}</span>`:"");
}
/* the preview line under a .qa box: made on first input, kept as the box's next sibling */
function qaPaint(inp){const q=inp.closest(".quick");if(!q||!document.contains(inp))return;let pv=q.nextElementSibling;
  if(!pv||!pv.classList.contains("qapv")){pv=document.createElement("div");pv.className="qapv";pv.setAttribute("aria-live","polite");q.insertAdjacentElement("afterend",pv)}
  pv._toggle=v=>{if(inp.dataset.when===v)delete inp.dataset.when;else inp.dataset.when=v;qaPaint(inp);inp.focus()};
  pv.innerHTML=qaPreviewHtml(inp.value,inp.dataset.kind||undefined,inp.dataset.sphere||undefined,inp.dataset.when||undefined,S.view==="daily"?S.date:today())}
/* the hint goes with the add, and the line clears */
function qaTakeHint(inp){const h=inp.dataset.when||undefined;delete inp.dataset.when;const q=inp.closest(".quick"),pv=q&&q.nextElementSibling;if(pv&&pv.classList.contains("qapv"))pv.innerHTML="";return h}
{let qaT=null;
  document.addEventListener("input",e=>{const t=e.target;if(!t.classList||!t.classList.contains("qa"))return;if(!t.value.trim())delete t.dataset.when;clearTimeout(qaT);qaT=setTimeout(()=>qaPaint(t),120)});
  document.addEventListener("mousedown",e=>{if(e.target.closest&&e.target.closest("[data-qaw]"))e.preventDefault()});
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-qaw]");if(!b)return;const pv=b.closest(".qapv");if(pv&&pv._toggle)pv._toggle(b.dataset.qaw)})}

/* ---------- smart capture, step 1: the raw entry is kept, a proposal waits in the Inbox ---------- */
const attachMode=()=>{const A=window.tabulaAppearance,a=A&&A.get&&A.get().attach;return a==="link"||a==="drive"?a:"app"};
const fileFromLink=u=>{u=String(u||"").trim();if(!/^https?:\/\/\S+$/i.test(u))return null;let n=u;try{const x=new URL(u);n=(x.hostname.replace(/^www\./,"")+x.pathname).replace(/\/$/,"").slice(0,60)}catch(e){}return{id:uid("f"),name:n,where:"link",link:u,at:Date.now()}};
/* a file added to an item or document: kept in the owner's Drive (a "Second Thoughts" folder; the link is made from the file id, so moving it
   in Drive keeps it working), in the app's own storage, or not at all, as Settings › Appearance says. Drive takes files up to 500 MB
   (src/drop.ts; over 10 MB the browser sends them straight to Drive); a Drive that can't be reached falls back to the app's storage
   (25 MB) with a note. */
const DRIVE_MAX=500*1024*1024;
async function fileToDrive(file){if(file.size>DRIVE_MAX||!window.tabulaDriveUpload)return null;
  const big=file.size>10*1024*1024;if(big)toast("Uploading "+file.name+" ("+window.tabulaDrop.sizeText(file.size)+") to Drive…",120000);
  let r;try{r=await window.tabulaDriveUpload(file)}catch(e){r={ok:false,reason:"network"}}
  if(r&&r.ok&&r.link)return{id:uid("f"),name:file.name,type:file.type||"",size:file.size,where:"drive",link:r.link,fileId:r.fileId,at:Date.now()};
  toast("Couldn't put "+file.name+" in Drive. "+window.tabulaDocuments.whyUpload(r&&r.reason)+(file.size>25*1024*1024?" It's too large to keep in the app, so it wasn't added.":" Keeping it in the app instead."),7000);return null}
async function fileToApp(file){if(!S.assets||!S.assets.uploadFile){toast("File storage isn't available here. Add a link instead.");return null}
  if(file.size>25*1024*1024){if(attachMode()!=="drive")toast(file.name+" is over 25 MB. Add a link to it instead, or choose My Google Drive in Settings › Appearance.");return null}
  try{const up=await S.assets.uploadFile(file);return{id:uid("f"),name:file.name,type:file.type||"",size:file.size,where:"app",aid:up.id,at:Date.now()}}catch(e){toast("Couldn't upload "+file.name+".");return null}}
async function fileFromUpload(file){return(attachMode()==="drive"&&await fileToDrive(file))||fileToApp(file)}
const fileHref=f=>f.where==="app"?(window.tabulaAssetUrl?window.tabulaAssetUrl(f.aid):""):f.link;
function fileChips(files,cap,itemId){return(files||[]).map(f=>`<span class="chip"><a href="${esc(fileHref(f))}" target="_blank" rel="noopener" data-aid="${esc(f.aid||"")}">${esc(f.name)}</a> <button class="lnk" data-act="filerm" data-fid="${esc(f.id)}" ${cap?`data-cap="${esc(cap)}"`:""} aria-label="Remove ${esc(f.name)}">×</button></span>`).join("")}
function fileAddBtns(cap){return`${attachMode()!=="link"?`<button class="lnk" data-act="fileadd">Attach File</button><input type="file" multiple hidden data-act="filepick" ${cap?`data-cap="${esc(cap)}"`:""}>`:""}<button class="lnk" data-act="linkadd" ${cap?`data-cap="${esc(cap)}"`:""}>Add Link</button>`}
function filesRow(it){return`<label>Files</label><div class="row" style="gap:var(--s2);flex-wrap:wrap" data-id="${esc(it.id)}">${fileChips(it.files)}${fileAddBtns("")}<span class="mute dsm">${({app:"Stored in the app.",drive:"Kept in your Google Drive, in a Second Thoughts folder.",link:"Links only; nothing is stored in the app."})[attachMode()]}</span></div>`}
/* ---------- approximate dates: a year, a season or a month instead of an exact day ----------
   it.date still holds a real date (the middle of the period) so sorting works; it.datePrec is "month", "season" or "year"
   (none or "day" = exact), it.dateApprox marks "around", it.dateText keeps the writer's words. */
const SEASON_MID={spring:"04-15",summer:"07-15",fall:"10-15",winter:"01-15"};
const seasonOfMonth=m=>m>=3&&m<=5?"spring":m>=6&&m<=8?"summer":m>=9&&m<=11?"fall":"winter";
function fuzzyNorm(prec,date){const y=+String(date).slice(0,4);if(!y)return date;
  if(prec==="week"){const full=/^\d{4}-\d\d-\d\d$/.test(String(date))?String(date):y+"-07-01";return addDays(full,-((pd(full).getDay()+6)%7)+2)}
  if(prec==="year")return y+"-07-01";
  if(prec==="month")return y+"-"+(String(date).slice(5,7)||"06")+"-15";
  if(prec==="season")return y+"-"+SEASON_MID[seasonOfMonth(+String(date).slice(5,7)||7)];
  return date}
const isFuzzy=i=>!!(i&&i.datePrec&&i.datePrec!=="day");
function dateLabel(i){if(!isFuzzy(i))return i&&i.date?shortDate(i.date):"";const d=pd(i.date),y=d.getFullYear(),c=i.dateApprox?"c. ":"";
  if(i.datePrec==="week"){const mon=addDays(i.date,-2),my=pd(mon).getFullYear();return c+"Week of "+shortDate(mon)+(my!==new Date().getFullYear()?", "+my:"")}
  if(i.datePrec==="year")return c+y;if(i.datePrec==="month")return c+MON[d.getMonth()]+" "+y;
  const se=seasonOfMonth(d.getMonth()+1);return c+se[0].toUpperCase()+se.slice(1)+" "+y}
const MON3=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function parseFuzzy(t){let m;const cap=x=>x[0].toUpperCase()+x.slice(1);
  if(m=t.match(/\b(?:the\s+)?week\s+of\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*((?:19|20)\d\d))?/i)){const mo=MON3.indexOf(m[1].toLowerCase().slice(0,3))+1,yr=m[3]||String(new Date().getFullYear()),iso=yr+"-"+String(mo).padStart(2,"0")+"-"+String(+m[2]).padStart(2,"0"),w=fuzzyNorm("week",iso);return{prec:"week",date:w,label:"Week of "+shortDate(addDays(w,-2))}}
  if(m=t.match(/\b(spring|summer|fall|autumn|winter)\s+(?:of\s+)?((?:19|20)\d\d)\b/i)){const se=m[1].toLowerCase().replace("autumn","fall");return{prec:"season",date:m[2]+"-"+SEASON_MID[se],label:cap(se)+" "+m[2]}}
  if(m=t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s+(?:of\s+)?((?:19|20)\d\d)\b/i)){const mo=MON3.indexOf(m[1].toLowerCase().slice(0,3))+1;return{prec:"month",date:m[2]+"-"+String(mo).padStart(2,"0")+"-15",label:cap(m[1].toLowerCase())+" "+m[2]}}
  if(m=t.match(/\b(?:around|circa|about|roughly|c\.|ca\.)\s+((?:19|20)\d\d)\b/i))return{prec:"year",date:m[1]+"-07-01",label:"c. "+m[1],approx:true}
  if(m=t.match(/\b(?:in|during|back in)\s+((?:19|20)\d\d)\b/i))return{prec:"year",date:m[1]+"-07-01",label:m[1]}
  return null}
function fuzzyFromOutput(x){const d=String(x&&x.date||"");if(/^\d{4}$/.test(d)||/^\d{4}-\d\d$/.test(d)){const prec=/^\d{4}$/.test(d)?"year":"month";return{prec:["year","month","season","week"].includes(x.datePrec)?x.datePrec:prec,date:fuzzyNorm(["year","month","season","week"].includes(x.datePrec)?x.datePrec:prec,d),label:String(x.dateText||"").slice(0,40),approx:!!x.dateApprox}}
  if(["year","month","season","week"].includes(x&&x.datePrec)&&/^\d{4}-\d\d-\d\d$/.test(d))return{prec:x.datePrec,date:fuzzyNorm(x.datePrec,d),label:String(x.dateText||"").slice(0,40),approx:!!x.dateApprox};return null}
/* a task or note that mentions an event: find the event, or offer to create it */
const EV_STOP=new Set(["the","and","with","for","from","show","photos","photo","edit","about","after","before","during","this","that","some","all","new","old","our","my","of","at","to","in","on"]);
function eventRefFor(text){
  const m=String(text).match(/\b(?:from|for|at|after|before|during|of|about|re:?)\s+(?:the\s+|our\s+|my\s+)?(.+?)[.!?]*$/i);if(!m)return null;
  const phrase=m[1].trim();if(!phrase)return null;
  const evW=/\b(lunch|dinner|breakfast|coffee|meeting|mtg|appointment|party|game|concert|flight|trip|visit|reunion|wedding|service|class|practice|rehearsal|show|movie|brunch|recital|performance|pops|gala|festival|retreat|conference|workshop|ceremony|graduation|play|musical|tour|picnic|banquet)\b/i;
  const caps=(phrase.match(/\b[A-Z][a-z]{2,}\b/g)||[]).length;
  if(!evW.test(phrase)&&caps<2)return null;
  const tok=x=>String(x).toLowerCase().match(/[a-z0-9]{3,}/g)||[],pt=tok(phrase).filter(w=>!EV_STOP.has(w)),td=pd(today());
  if(pt.length<1)return null;
  let best=null;
  V().filter(e=>e.kind==="event"&&!e.archivedAt&&Math.abs((pd(e.date)-td)/864e5)<=400).forEach(e=>{const et=new Set(tok(cleanTitle(e).t+" "+(e.detail||"").slice(0,120)));const n=pt.filter(w=>et.has(w)).length;
    if(n>=2||(pt.length===1&&n===1&&pt[0].length>=5)){const d=Math.abs((pd(e.date)-td)/864e5);if(!best||n>best.n||(n===best.n&&d<best.d))best={e,n,d}}});
  return best?{event:best.e}:{phrase:phrase.replace(/\s+(on|at|next|this|last)\s+.*$/i,"").trim()||phrase}}
async function captureToInbox(text,day,sphere,dictated,preset,files,hint){
  const raw0=text;if(capFmtOn()&&S.sample){toast("Formatting and saving…",4000);text=await formatLight(text)}
  const c=await saveCapture(raw0,{type:"quick",src:{name:"Quick add",loc:dictated?"dictated":"typed"},day});if(c&&(files&&files.length||text!==raw0)){if(files&&files.length)c.files=files;if(text!==raw0)c.formatted=text;await save("caps",c)}
  const p=smartParse(text,preset,hint),base=day||today();
  const item={kind:p.kind,text:p.text,sphere:sphere||p.sphere||(guessSphere({title:text})||{}).sphere||DEFAULT_SPHERE,star:p.star||undefined,date:base,created:Date.now(),history:[],src:{name:"Quick add"}};
  /* a long quick line keeps a short title and its full wording in the body; the AI's reading, when it runs, gives a better title */
  {const st=TT.splitTitle(item.text,"");if(st.changed){item.text=st.text;item.detail=st.detail}}
  if(c&&!c.title){c.title=item.text;c.titleAuto=true;await save("caps",c)}
  if(p.kind==="task"){Object.assign(item,parsedDue(p,base));if(item.dueKind==="month")item.monthly=true;if(p.minutes)item.minutes=p.minutes;item.logged=base;if(p.list)item.list=p.list;if(p.list==="someday")item.due=null}
  else if(p.kind==="event"){item.date=p.when.date||base;if(p.when.time)item.time=p.when.time;item.etype=guessEtype(item);item.etypeAuto=true}
  else if(p.when.date)item.date=p.when.date;
  if(p.fuzzy&&item.kind!=="task"){item.date=p.fuzzy.date;item.datePrec=p.fuzzy.prec;item.dateText=p.fuzzy.label;if(p.fuzzy.approx)item.dateApprox=true}
  Object.keys(item).forEach(k=>item[k]===undefined&&delete item[k]);
  const prop=await addProp({kind:"add",date:item.date,src:{name:"Quick add",loc:dictated?"dictated":"typed"},capture:c&&c.id,original:raw0,guessKind:p.kind,ruleKey:"quick:"+p.kind,item,tagPeople:[...p.people.map(pfull),...p.unknown.filter(n=>!isIgnored(n))],tagColls:p.colls.map(cname),...(p.kind!=="event"?(()=>{const r=eventRefFor(p.text);return r?(r.event?{linkEvents:[r.event.id]}:{eventOffer:{title:r.phrase}}):{}})():{}),reason:"I read this as "+(p.kind==="event"?"an event":"a "+p.kind)+" because "+p.why+"."});
  S.inboxTab="New";S.inboxFocus=prop.id;
  const worthAi=S.sample&&c&&!preset,newPpl=p.unknown.filter(n=>!isIgnored(n)).length;
  /* you picked the type yourself: no reading needed, so it is added at once (with Undo) unless it names someone new */
  if(!worthAi&&preset&&directOn()&&!newPpl){await acceptProp(prop.id,1,{auto:true});addedToast([prop.id]);render();return}
  if(worthAi)toast("Reading it…",8000);
  else toastGo("Saved to your Inbox for review.","Review",()=>{S.inboxFocus=prop.id;location.hash="#review"},12000);
  render();
  if(worthAi)await reviseCapture(c.id,"",{quiet:true,card:true});
}
/* "Added: Call the plumber" with Undo and Edit, after something went straight in */
function addedToast(pids){const ps=pids.map(id=>S.props.find(x=>x.id===id)).filter(Boolean),its=ps.map(p=>itemById(p.createdId)).filter(Boolean);if(!its.length)return;
  const one=its[0],where=one.kind==="task"?(tday(one)===today()?" to Today":" for "+shortDate(tday(one))):one.kind==="event"?" on "+shortDate(one.date):"";
  const m=its.length===1?"Added "+(one.kind==="note"?"a note":"a"+(one.kind==="event"?"n event":" task"))+where+": "+String(one.text).slice(0,60):"Added "+its.length+" items";
  toastUndo(m,async()=>{for(const p of ps)await undoAuto(p.id,1);toast("Undone.")},()=>openItem(one.id))}
/* Everything in a capture was added without asking (auto-confirm), so the From your note card does not open: list what was made,
   so nothing has to be hunted for (owner, 2026-12-03 and 2026-12-05). Done is the one primary button; Undo All is a text link. */
function addedSheet(pids,lead){const ps=pids.map(id=>S.props.find(x=>x.id===id)).filter(Boolean),its=ps.map(p=>itemById(p.createdId)).filter(Boolean);if(!its.length)return;
  {const t=document.getElementById("toast");if(t)t.style.display="none"}
  const kw={task:"Task",event:"Event",note:"Note"},when=x=>x.kind==="task"?(tday(x)?"Due "+shortDate(tday(x)):""):x.date?shortDate(x.date)+(x.time&&x.kind==="event"?" · "+x.time:""):"";
  openModal(`<h3 style="margin-top:0">Added ${its.length===1?"1 item":its.length+" items"}</h3>${lead?`<p class="mute dsm">${esc(lead)}</p>`:""}
  <div id="as_l" style="max-height:50vh;overflow:auto">${its.map(x=>`<div class="mlr" data-id="${esc(x.id)}" style="cursor:pointer"><span class="ttl">${esc(String(x.text||"Untitled").slice(0,120))}</span><div class="mute dsm">${kw[x.kind]||"Item"}${when(x)?" · "+esc(when(x)):""}</div></div>`).join("")}</div>
  <div class="row"><button class="pri" id="as_ok">Done</button><span class="sp"></span><button class="lnk" id="as_undo">Undo All</button></div>`);
  g("as_ok").onclick=closeModal;
  g("as_l").onclick=e=>{const r=e.target.closest("[data-id]");if(!r)return;closeModal();openItem(r.dataset.id)};
  g("as_undo").onclick=async()=>{closeModal();for(const p of ps)await undoAuto(p.id,1);toast("Undone.");render()}}
/* the AI reads a capture again (optionally with the owner's correction) and replaces its pending proposals */
async function reviseCapture(capId,fix,o){
  o=o||{};const cap=(S.caps||[]).find(k=>k.id===capId);if(!cap||!S.sample){if(!o.quiet)toast("AI is not available here.");return}
  if(S.capBusy===capId&&!o.inCard)return;
  const old=S.props.filter(p=>p.capture===capId&&p.status==="pending"&&p.item),jr=cap.type==="journal";
  /* the correction box keeps focus after its Revise button is clicked (Safari doesn't focus buttons), and render() waits while you
     type: let go of it, or the Inbox never repaints to show the reading or its result (owner, 2026-12-05) */
  {const a=document.activeElement;if(a&&a.classList&&a.classList.contains("capfix"))a.blur()}
  S.capBusy=capId;render();
  /* a long capture is read from its note as it is now (edited, formatted), so processing again picks up your changes */
  const note0=jr?capNoteOf(cap):null;if(note0&&!cap.noteId)cap.noteId=note0.id;
  let text=(note0&&String(note0.detail||"").trim()?note0.detail:"")||cap.formatted||cap.text;
  if(fix&&fix.trim()){const F=capFound(cap),done=capProps(capId).filter(p=>p.status==="accepted");
    text+="\n\n---\nThe owner looked at my first reading and says: "+fix.trim()+"\nMy current reading (JSON): "+JSON.stringify(old.map(p=>({kind:p.item.kind,text:p.item.text,date:p.item.date,due:p.item.due||null,list:p.item.list||null,people:p.tagPeople||[]})))
      +(done.length?"\nAlready added by the owner (do not output these again unless the correction changes them): "+JSON.stringify(done.map(p=>({kind:p.item.kind,text:p.item.text}))):"")
      +(F.people.some(f=>f.status==="pending")?"\nMy current reading of new people (JSON): "+JSON.stringify(F.people.filter(f=>f.status==="pending").map(f=>({name:f.name,org:f.org,role:f.role,rel:f.rel,how:f.how}))):"")
      +"\nRe-read the original text above the line and apply the correction. Output the full corrected set.";}
  const day=cap.day||today(),lo=addDays(day,-400),hi=addDays(day,400),evs=V().filter(i=>i.kind==="event"&&!i.archivedAt&&i.date>=lo&&i.date<=hi).sort((a,b)=>Math.abs(pd(a.date)-pd(day))-Math.abs(pd(b.date)-pd(day))).slice(0,150);
  let res=null,err=null;
  try{res=await engineRun({type:jr?"journal":"quick",text,day,events:evs,what:jr?"a spoken or typed journal entry":"a quick entry typed or dictated into a planner",entities:true})}catch(e){res=null;err=e}
  S.capBusy=null;
  const empty=res&&!((res.outputs||[]).length||(res.moves||[]).length||(res.contacts||[]).length);
  /* the AI didn't answer: a capture never processed is marked failed (with why); one already processed keeps what it has */
  if(!res&&!fix){const was=capProc(cap).status;if(was!=="ok"){setProc(cap,"failed",aiWhy(err));await save("caps",cap)}
    if(o.again){toast("Processing didn't work ("+aiWhy(err)+"). Nothing was changed; try again in a moment.",7000);render();return}}
  /* read fine but found nothing: processed, and whatever is still waiting from an earlier reading is kept */
  if(empty&&!fix){setProc(cap,"ok");cap.result=cap.result||{n:0,auto:0,dup:0};await save("caps",cap);if(o.again)toast("Processed. Nothing new to pull out of it.",5000);render();return}
  if(!res||(empty&&fix)){if(!o.quiet||fix)toast(jr?"I couldn't re-read that. Nothing was changed.":"I couldn't re-read that. Your first reading is still in the Inbox.",5000);render();if(o.inCard)paintCapCard();return}
  if(!o.card||fix)setProc(cap,"ok");
  /* a long note still titled with its first words gets the AI's title, as a first processing would have given it */
  if(jr&&note0&&cap.titleAuto&&res.title&&!fix){note0.text=res.title.slice(0,100);cap.title=note0.text;delete cap.titleAuto;await saveItem(note0)}
  /* a quick capture is listed in Captures by the AI's title too, not by its first words */
  if(!jr&&res.title&&!fix&&(!cap.title||cap.titleAuto)){cap.title=res.title.slice(0,100);delete cap.titleAuto}
  capPrepare(res);
  const keepFocus=old.find(p=>p.id===S.inboxFocus);
  for(const p of old){S.props=S.props.filter(x=>x.id!==p.id);await del("props",p.id)}
  for(const p of capMoves(capId).filter(p=>p.status!=="accepted")){S.props=S.props.filter(x=>x.id!==p.id);await del("props",p.id)}
  if(cap.found){cap.found.people=cap.found.people.filter(f=>f.status!=="pending");cap.found.orgs=cap.found.orgs.filter(f=>f.status!=="pending")}
  const note=jr&&cap.noteId&&S.items.find(i=>i.id===cap.noteId);
  const r=await engineFile(res.outputs,jr?{type:"journal",day,taskOnDue:true,src:{name:"Capture",loc:cap.title||""},parent:cap.noteId,sphere:note&&note.sphere,evIds:new Set(evs.map(e=>e.id)),reason:fix?"Revised with your correction":"From your capture",capture:cap.id,noDirect:true,mapName:capMapName}
    :{type:"quick",day:cap.day,src:cap.src||{name:"Quick add"},capture:cap.id,sphere:null,reason:fix?"Revised with your correction":"Read by AI from your entry",origText:cap.text,evIds:new Set(evs.map(e=>e.id)),noDirect:!!fix||!!o.card,mapName:capMapName});
  if(keepFocus){const np=S.props.find(p=>p.capture===capId&&p.status==="pending");if(np)S.inboxFocus=np.id}
  if(o.card&&!fix){S.capBusy=null;await capAfterRead(cap,res,r,"");return}
  await capFileMoves(cap,res);await capFindEntities(cap,res);
  if(o.inCard){toast("Updated.",3000);render();paintCapCard();return}
  if(!r.n&&!r.auto){toast("Everything in it is already there.",5000)}
  else if(r.auto&&!r.n)addedToast(r.autoIds||[]);
  else if(fix)toast("Updated.",4000);
  else toastGo((r.auto?r.auto+" added · ":"")+(r.n===1?"1 item in your Inbox for review":r.n+" items in your Inbox for review"),"Review",()=>{S.inboxTab="New";location.hash="#review";render()},12000);
  render();
}
async function acceptCapture(capId){const ps=S.props.filter(p=>p.capture===capId&&isNew(p));for(const p of ps)await acceptProp(p.id,1);toast("Confirmed "+ps.length);render()}
/* ---------- pages ---------- */
function bySphere(items){const m=new Map();SPHERES.forEach(s=>m.set(s,[]));items.forEach(i=>{const s=i.sphere||DEFAULT_SPHERE;if(!m.has(s))m.set(s,[]);m.get(s).push(i)});return m}
function prioChip(date){const n=V().filter(i=>isOpen(i)&&i.star&&i.date===date).length;return`<button class="chip ${n>CAP?"fl":"mu"}" data-act="prio" title="Priorities today: ${n} of ${CAP}. Click for suggestions" aria-label="Priorities today: ${n} of ${CAP}" style="cursor:pointer">${ic("bang")} ${ATN.priorityMeter(n,CAP)}${n>CAP?" · over":""}</button>`}
function prioNudge(it){if(!it||!it.star)return;const n=V().filter(i=>isOpen(i)&&i.star&&i.date===it.date).length,m=ATN.priorityToast(n,CAP);if(m)toast(m,4000)}
function timeMin(s){const t=normTime(s);if(t==="all day")return -1;const m=t.match(/^(\d+):(\d\d) (AM|PM)$/);if(!m)return null;let h=+m[1]%12;if(m[3]==="PM")h+=12;return h*60+ +m[2]}
function dayList(range,base){if(range==="day")return[base];const ws=weekStart(base),st=range==="week"?ws:addDays(ws,7);return[0,1,2,3,4,5,6].map(n=>addDays(st,n))}
const ETYPES=[["local","📍","Local"],["milestone","🏆","Milestone"],["trip","✈️","Trip"],["visitor","🏠","Visitor"],["gathering","🎉","Gathering"],["family","👪","Family"],["call","📞","Call / message"],["health","🩺","Health"],["work","💼","Work"],["other","•","Other"]];
const etE=v=>(ETYPES.find(e=>e[0]===v)||[])[1]||"",etL=v=>(ETYPES.find(e=>e[0]===v)||[])[2]||"Untyped";
function guessEtype(it){const t=((it.text||"")+" "+(it.detail||"").slice(0,200)).toLowerCase();
  if(/\b(voicemail|phone call|call with|called|zoom call|facetime|text from)\b/.test(t))return"call";
  if(/\b(graduat|ordain|ordination|belt test|black belt|karate|promotion|award|achiev|certificat|diploma|marathon|triathlon|accepted|offer letter|retire|first day|first time)\b/.test(t))return"milestone";
  if(/\b(trip|flight|flying|airport|train to|road trip|vacation|cruise|drive to|driving to|travel|hotel|fly to|ferry)\b/.test(t))return"trip";
  if(/\b(visit(?:s|ing|ors?)?|in from|house ?guests?|staying with us|come to town|coming to town)\b/.test(t)&&!/\b(visit the|visit to)\b/.test(t))return"visitor";
  if(/\b(birthday|party|wedding|memorial|funeral|reunion|christmas|thanksgiving|thanksmas|brunch|celebration|holiday|easter|bbq|cookout)\b/.test(t))return"gathering";
  if(/\b(doctor|dentist|physical|blood|orthodont|surgery|x-?ray|appointment|vet\b|therapy|checkup|clinic)\b/.test(t))return"health";
  if(it.sub==="meeting"||/veracross|gordon/i.test(it.sphere||""))return"work";
  if(/\b(kids?|david|catherine|penny|school|recital|curriculum night|iep)\b/.test(t))return"family";
  return"local"}
function evTtl(it,c,dl,o){
  const wo=whoseOf(it)==="other",wp=whoPersonOf(it);
  const sensH=it.sensitive?`<span class="sens" title="${sensTip(it)}">${ic("lock")}</span>`:"";
  const etbH=it.etype?`<span class="etb ${it.etypeAuto?"g":""}" title="${esc(etL(it.etype))}${it.etypeAuto?" (guessed)":""}">${esc(etL(it.etype))}</span>`:"";
  const notesH=!o.nonotes&&evNotes(it).length?`<span class="cb" data-act="edit" title="Notes attached to this event">✎ ${evNotes(it).length}</span>`:"";
  const dateH=o.showDate?` <span class="mute dsm">${esc(rel(it.date))}</span>`:"";
  const sphH=o.sphX!=null?o.sphX:(it.sphere?`<span class="etb">${sphLabel(it.sphere)}</span>`:"");
  const whoH=`<span class="wb ${wo?"o":"m"}" data-act="togwhose" role="button" aria-label="Toggle mine / not mine" title="${wo?"Not mine"+(it.whose?"":" (guessed from the title)")+" — click to mark as mine":"Mine"+(it.whose?"":" (assumed)")+" — click to mark as not mine"}">${wo?SVGI.userO:SVGI.userM}</span>`;
  const ttl=`<span data-act="edit">${mdTitle(it,c.t)}</span>`;
  if(o.grid)return`<div class="ttl eg"><span class="tm">${c.time?esc(c.time):""}</span><span class="tc">${sensH}${ttl}${notesH}${dateH}</span><span class="bd"><span class="wcol">${whoH}</span><span class="tcol">${o.sph?sphH:o.notype?"":etbH}</span></span></div>`;
  return`<div class="ttl">${sensH}${c.time?`<span class="tm">${esc(c.time)}</span>`:""}${ttl}${etbH}${whoH}${notesH}${dateH}</div>`;
}
function evRow(it,o){o=o||{};
  const open=S.expanded[it.id],has=it.detail&&it.detail.trim(),c=cleanTitle(it),dl=o.detail||"normal";
  const show=has&&!open&&!o.nonotes&&dl!=="compact"&&S.detailMode!=="none";
  const glyph=leadIcon(it);
  const acs=`<span class="ac">${S._unlinkFor?`<button class="lnk" data-act="unlink2" title="Unlink from this page" aria-label="Unlink from this page">${ic("unlink")}</button>`:""}<button class="lnk" data-act="popout" title="Open full page" aria-label="Open full page">${ic("expand")}</button><button class="lnk" data-act="edit" title="Open" aria-label="Open">${ic("edit")}</button></span>`;
  if(it.sensitive&&!(open&&S.reveal[it.id]))return maskRow(it,glyph,acs);
  const ims=o.imgs?imgsOf(it.id):[],th=ims.length?(ims.find(m=>m.id===it.thumb)||ims[0]):null;
  const full=dl==="full"&&!open;
  return`<div class="it ${it.main?"ismain":""} ${whoseOf(it)==="other"?"other":""}" data-id="${esc(it.id)}"${!o.noDrag?DRAGA:""}>${glyph}
   <div class="mid">${evTtl(it,c,dl,o)}
    ${show?detailHtml(it):""}${full?`<div>${chips(it)}</div>`:""}</div>
   ${th?`<img class="evthumb" data-act="imgview" data-iid="${esc(th.id)}" src="${esc(imgSrc(th))}" alt="" title="${esc(th.desc||"")}">`:""}${acs}</div>`;
}
function attentionItems(){
  const a=[],td=today(),open=V().filter(isOpen),pn=inboxNew(),od=open.filter(overdue).sort((x,y)=>tday(x).localeCompare(tday(y))),stale=open.filter(i=>(carriedN(i)-(i.carryAck||0))>=3);
  const over=[...new Set(open.filter(i=>i.star).map(i=>i.date))].filter(d=>open.filter(i=>i.star&&i.date===d).length>CAP).length;
  const dyn=S.colls.filter(c=>c.dynamic&&(!c.lastRun||Date.now()-c.lastRun>30*864e5)).length;
  const chase=open.filter(i=>listOf(i)==='waiting'&&tday(i)<=td).sort((x,y)=>tday(x).localeCompare(tday(y)));
  const dc=dupCount(),cu=cuQueue().length,pl=p=>p.item?p.item.text:(p.kind==='merge'?'Merge duplicates':propLabel(p));
  if(pn.length)a.push({em:'📥',n:pn.length,chip:pn.length+' in Inbox',title:'Inbox to process',sub:pl(pn[0]),hot:1,go:'review',daily:1});
  if(!V().some(i=>i.date===td))a.push({em:'📓',chip:"Today isn't set up",title:"Today isn't set up",sub:'Pull in calendar items and review the day.',hot:1,act:'setup',d:td,daily:S.date===td});
  if(dc)a.push({em:'🧹',n:dc,chip:dc+' duplicate'+(dc>1?'s':'')+' to merge',title:'Duplicates to merge',sub:'Same item logged more than once.',hot:1,act:'dupes',daily:1});
  if(od.length)a.push({em:'⏳',n:od.length,chip:od.length+' overdue',title:'Overdue',sub:od[0].text,act:'triage',k:'overdue',daily:1});
  if(chase.length)a.push({em:'📨',n:chase.length,chip:chase.length+' waiting to chase',title:'Waiting for: time to chase',sub:chase[0].text,act:'triage',k:'chase',daily:1});
  if(stale.length)a.push({em:'🔁',n:stale.length,chip:stale.length+' migrated 3+ times',title:'Migrated 3+ times',sub:'Do it, move it to Waiting or Someday, or drop it.',act:'triage',k:'stale',daily:1});
  if(over)a.push({em:'❗',n:over,chip:'over '+CAP+' priorities',title:'Over the priority cap',sub:over+' day'+(over>1?'s have':' has')+' more than '+CAP+' starred.',hot:1,act:'triage',k:'prio',daily:1});
  if(wkDue())a.push({em:'🧭',chip:'Weekly review due',title:'Weekly review due',sub:S.lastWeekly?'Last done '+shortDate(ymd(new Date(S.lastWeekly.at))):'Not done yet',go:'weekly',daily:1});
  if(dyn)a.push({em:'✨',n:dyn,chip:dyn+' collection'+(dyn>1?'s':'')+' to refresh',title:'Collections to refresh',sub:'Dynamic collections not swept in 30+ days.',go:'colls',daily:1});
  const cq=cuQueue(),ck=cq.length;if(ck&&sweepQuota('pc')>0)a.push({em:'👥',n:Math.min(ck,sweepQuota('pc')),chip:Math.min(ck,sweepQuota('pc'))+' people to review',title:'People to review',sub:ck+' waiting.',go:'cleanup',daily:0});
  { const sg=sweepSuggestions().length;if(sg)a.push({em:'',n:sg,chip:sg+' sweep suggestion'+(sg>1?'s':''),title:'Sweep suggestions',sub:'The app noticed data going stale or a sweep you ignore.',go:'sweeps',daily:0}) }
  return a;
}
function attTile(x){return `<div class='tile ${x.hot?'hot':''}' ${x.go?`data-go='${esc(x.go)}'`:`data-act='${x.act}'${x.d?` data-d='${x.d}'`:''}${x.k?` data-k='${x.k}'`:''}`}><span class='em'>${x.em}</span><div style='min-width:0'><b>${esc(x.title)}</b><div class='mute' style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>${esc(x.sub||'')}</div></div>${x.n!=null?`<span class='num'>${x.n}</span>`:''}</div>`}
function attStripV1(){
  const a=attentionItems().filter(x=>!(x.act==='setup'&&!x.daily));if(!a.length)return '';const o=S.attOpen;
  return `<div class='panel tint' style='--tc:var(--orange)'><h2 data-act='attt' style='cursor:pointer;margin:0'><span>${o?'▾':'▸'}</span> Needs your attention <span class='c'>${a.length}</span></h2>${o?`<div class='tiles' style='margin-top:8px'>${a.map(attTile).join('')}</div>`:''}</div>`;
}
function attStripChips(){const a=attentionItems().filter(x=>x.daily);return a.length?`<div class='strip'>${a.map(x=>`<span class='sg${x.hot?' hot':''}' ${x.go?`data-go='${esc(x.go)}'`:`data-act='${x.act}'${x.d?` data-d='${x.d}'`:''}${x.k?` data-k='${x.k}'`:''}`}>${x.em} ${esc(x.chip)}</span>`).join('')}</div>`:''}
function agoDays(s){return s?Math.max(0,Math.round((pd(today())-pd(String(s).slice(0,10)))/86400000)):0}
const wkDue=()=>!S.lastWeekly||agoDays(ymd(new Date(S.lastWeekly.at)))>=7;
const lbadge=i=>i.kind==='task'&&i.list==='waiting'?`<span class='cb' role='button' tabindex='0' data-act='chiplist' title='Waiting for. Click to change the list'>Waiting</span>`+(ATN.needsFollowUp(i,today(),Date.now())?`<span class='cb fu' role='button' tabindex='0' data-act='chipfu' title='Time to check in: the check-back day has come, or nothing has changed for 7 days. Click for options'>Follow up ▾</span>`:''):i.kind==='task'&&i.list==='someday'?`<span class='cb' role='button' tabindex='0' data-act='chiplist' title='Someday. Click to change the list'>💭 someday</span>`:'';
function setList(it,v){
  const was=listOf(it);
  if(v==='next')delete it.list;else it.list=v;
  if(v==='someday')it.due=null;
  else if(v==='waiting'){if(!it.due||it.due<=today())it.due=addDays(today(),7);toast('Check back '+shortDate(it.due))}
  else if(was==='someday'&&!it.due)it.due=it.date>=today()?it.date:today();
}
function clar(p,tab){
  if(tab!=='New'||p.kind!=='add'||!p.item)return '';
  const it=p.item,k=it.kind||'note';
  return `<div class='row' style='margin:var(--s2) 0 0 24px;gap:var(--s2)'>`+
   `<select data-act='pfield' data-f='kind'>${['task','event','note'].map(x=>`<option ${k===x?'selected':''}>${x}</option>`).join('')}</select>`+
   (k==='task'?`<select data-act='pfield' data-f='list'>${[['next','Next action'],['waiting','Waiting for'],['someday','Someday/Maybe']].map(([v,l])=>`<option value='${v}' ${(it.list||'next')===v?'selected':''}>${l}</option>`).join('')}</select>`:'')+
   `<input type='date' data-act='pfield' data-f='date' value='${esc(it.date||p.date||'')}'>`+
   `<select data-act='pfield' data-f='sphere'>${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select></div>`;
}
function wrRow(i,btns,meta){return `<div class='it' data-id='${esc(i.id)}'><span class='chk' data-act='cycle' data-tip='Mark complete'></span><div class='mid'><div class='ttl'><span data-act='edit'>${esc(i.text)}</span>${i.star?`<span class='star prio' title='Priority'>${ic('bang')}</span>`:''}</div><div class='dt'>${meta}</div><div class='pc-acts wr-acts'>${btns}</div></div></div>`}
/* weekly review rows: one main action, one quiet one, the rest in a … menu (the same popover as the row chips); every action has Undo.
   On a Waiting for task the due day is the day to check back. */
const WR_MORE={
  loose:[["tomorrow","Tomorrow"],["week","This Week"],["nextweek","Next Week"],["date"],["wait","Waiting For"],["some","Someday"],["drop","Drop"]],
  wait:[["tomorrow","Check Back Tomorrow"],["checknext","Check Back Next Week"],["date"],["next","Do It Myself"],["drop","Drop"]],
  some:[["tomorrow","Do Tomorrow"],["week","This Week"],["date"],["done","Complete"],["drop","Drop"]],
  /* the Follow up chip on a Waiting for row: the question first, then what each answer does */
  fu:[["done","Yes: Complete"],["chase","Not yet, I nudged them: Chased"],["tomorrow","Not yet: Check Back Tomorrow"],["date"],["next","I'll Do It Myself"],["drop","No Longer Needed: Drop"]]};
function wrMore(it,el,step){
  const html=(step==="fu"?`<div class="opt-h">Did they do it?</div>`:"")+(WR_MORE[step]||[]).map(([v,l])=>v==="date"?`<label class="opt mdate">${step==="wait"||step==="fu"?"Check Back On":"Pick a Date"} <input type="date" aria-label="Pick a date"></label>`:copt(v,l,false,v==="drop"?"red":"")).join("");
  chipPop(el,html,v=>wrApply(it,v))}
async function wrApply(it,v){
  const t=today(),nm=String(it.text||"").slice(0,40),prev=JSON.parse(JSON.stringify(it)),waiting=listOf(it)==="waiting";
  const back=async()=>{for(const k of Object.keys(it))if(!(k in prev))delete it[k];Object.assign(it,prev);await saveItem(it)};
  const day=v==="tomorrow"?addDays(t,1):v==="checknext"?nextMon():v.startsWith("d:")?v.slice(2):null;let msg="";
  if(v==="done"){it.status="done";it.doneAt=localIso();msg="Completed"}
  else if(v==="drop"){it.status="dropped";it.droppedOn=t;msg="Dropped"}
  else if(v==="chase"){setDue(it,"day",addDays(t,7));it.chased=(it.chased||0)+1;msg="Chased. Check back "+shortDate(it.due)}
  else if(v==="next"){setList(it,"next");msg="Moved to Next actions"}
  else if(v==="wait"){setList(it,"waiting");msg="Waiting for. Check back "+shortDate(it.due)}
  else if(v==="some"){setList(it,"someday");delete it.dueKind;delete it.monthly;msg="Moved to Someday"}
  else if(v==="today"){if(listOf(it)==="someday")setList(it,"next");await migrate(it,t,true);msg="Moved to today"}
  else if(day&&waiting){setDue(it,"day",day);msg="Check back "+shortDate(day)}
  else if(day){if(listOf(it)==="someday")setList(it,"next");await migrate(it,day,true);msg="Moved to "+shortDate(day)}
  else if(v==="week"||v==="nextweek"){if(listOf(it)==="someday")setList(it,"next");const d=DT.periodFrom("week",t,v==="week"?0:1);setDue(it,"week",d);msg="Due "+DT.periodLabel("week",d,t).toLowerCase()}
  else return;
  await saveItem(it);toastUndo(msg+": "+nm,back)}
function pageWeekly(){
  const td=today(),open=V().filter(isOpen),nb=(v,l,c,tip)=>`<button type='button' data-act='wr' data-v='${v}'${c?` class='${c}'`:''}${tip?` title='${tip}'`:''}>${l}</button>`,
    mb=step=>`<button type='button' class='tbi' data-act='wrmore' data-step='${step}' title='More' aria-label='More actions' aria-haspopup='menu'>${ic('more')}</button>`;
  const inbox=inboxNew().length;
  const loose=open.filter(i=>listOf(i)==='next'&&(overdue(i)||(carriedN(i)-(i.carryAck||0))>=3)).sort((a,b)=>carriedN(b)-carriedN(a)||tday(a).localeCompare(tday(b)));
  const wait=open.filter(i=>listOf(i)==='waiting').sort((a,b)=>loggedOf(a).localeCompare(loggedOf(b)));
  const some=V().filter(i=>i.kind==='task'&&(i.status||'open')==='open'&&i.list==='someday').sort((a,b)=>(a.created||0)-(b.created||0));
  const a1=addDays(td,1),a2=addDays(td,7);
  const aT=open.filter(i=>{const d=tday(i);return d>=a1&&d<=a2}).length,aE=V().filter(i=>i.kind==='event'&&i.date>=a1&&i.date<=a2).length;
  const hd=(n,t,c,ok)=>`<h2>${ok?`<span class='wrok' title='Done'>${ic('check')}</span>`:n+'.'} ${t} <span class='c'>${c}</span></h2>`;
  const more=(arr,k,go)=>arr.length>k?`<p class='mute'>+${arr.length-k} more · <a class='acc' data-go='${go}' style='cursor:pointer'>see all</a></p>`:'';
  const lw=S.lastWeekly?ymd(new Date(S.lastWeekly.at)):'';
  let h=`<p class='mute' style='margin:0 0 6px'>${lw?'Last review '+esc(shortDate(lw))+' ('+agoDays(lw)+' days ago).':'No review recorded yet.'} Work top to bottom. Each step ticks itself off as you clear it.</p>`;
  h+=`<div class='panel'>${hd(1,'Clear the Inbox',inbox,!inbox)}${inbox?`<p class='mute'>${inbox} item${inbox>1?'s':''} waiting to be confirmed, snoozed or dismissed.</p><button class='pri' data-go='review'>Open Inbox</button>`:`<p class='mute'>Inbox is clear.</p>`}</div>`;
  h+=`<div class='panel'>${hd(2,'Loose ends: overdue or migrated 3+ times',loose.length,!loose.length)}<p class='mute' style='margin:0 0 4px'>For each one: do it, move it to Waiting for, park it as Someday, or drop it.</p>${loose.slice(0,12).map(i=>wrRow(i,nb('today','Do Today','pri')+nb('done','Complete','','Already done: mark it complete')+mb('loose'),(overdue(i)?'Overdue · '+esc(shortDate(tday(i))):'')+((carriedN(i)-(i.carryAck||0))>=3?(overdue(i)?' · ':'')+'Moved '+carriedN(i)+'×':''))).join('')||`<p class='mute'>Nothing stuck.</p>`}${more(loose,12,'list:overdue')}</div>`;
  h+=`<div class='panel'>${hd(3,'Waiting for: chase or close',wait.length,!wait.length)}${wait.slice(0,15).map(i=>wrRow(i,nb('done','Complete','pri','They did it: mark it complete')+nb('chase','Chased','','You nudged them: check back in a week')+mb('wait'),'waiting '+agoDays(loggedOf(i))+' days'+((i.people||[]).length?' · '+esc((i.people||[]).map(pname).join(', ')):'')+' · check back '+esc(shortDate(tday(i))))).join('')||`<p class='mute'>Nothing waiting.</p>`}${more(wait,15,'list:lwait')}</div>`;
  h+=`<div class='panel'>${hd(4,'Skim Someday/Maybe',some.length,!some.length)}${some.length?`<p class='mute' style='margin:0 0 4px'>Oldest first. Make one a next action if it is time, or drop it.</p>`:''}${some.slice(0,8).map(i=>wrRow(i,nb('next','Make Next Action','pri','Bring it back to your Next actions')+mb('some'),'parked '+agoDays(i.created?ymd(new Date(i.created)):i.date)+' days')).join('')||`<p class='mute'>Nothing parked.</p>`}${more(some,8,'list:lsome')}</div>`;
  h+=`<div class='panel'>${hd(5,'Look ahead','',false)}<p class='mute'>Next 7 days: ${aT} task${aT===1?'':'s'} and ${aE} event${aE===1?'':'s'}.</p><button data-act='wrahead'>See next week</button></div>`;
  { const sw=maintCats().length,sg=sweepSuggestions().length; h+=`<div class='panel'><h2>Sweeps <span class='c'>${sw}</span></h2><p class='mute'>${sw?sw+' regular review'+(sw>1?'s have':' has')+' items waiting.':'Nothing waiting.'}${sg?' '+sg+' suggestion'+(sg>1?'s':'')+' from the app.':''}</p><button data-go='sweeps'>Open Sweeps</button></div>` }
  h+=`<div class='panel'><h2>Finish</h2><p class='mute'>Mark the review done so the reminder resets for a week.</p><button class='pri' data-act='wrdone'>Finish review</button></div>`;
  return h;
}
function attStripOld(){
  const t=[],pn=inboxNew().length,od=V().filter(overdue).length,stale=V().filter(i=>isOpen(i)&&(carriedN(i)-(i.carryAck||0))>=3).length;
  const over=[...new Set(V().filter(i=>isOpen(i)&&i.star).map(i=>i.date))].filter(d=>V().filter(i=>isOpen(i)&&i.star&&i.date===d).length>CAP).length;
  const dyn=S.colls.filter(c=>c.dynamic&&(!c.lastRun||Date.now()-c.lastRun>30*864e5)).length;
  if(pn)t.push(`<span class="sg hot" data-go="review">📥 ${pn} in Inbox</span>`);
  if(!V().some(i=>i.date===today())&&S.date===today())t.push(`<span class="sg hot" data-act="setup" data-d="${today()}">📓 Today isn't set up</span>`);
  const dc=dupCount();if(dc)t.push(`<span class="sg hot" data-act="dupes">🧹 ${dc} duplicate${dc>1?"s":""} to merge</span>`);
  if(od)t.push(`<span class="sg" data-act="triage" data-k="overdue">⏳ ${od} overdue</span>`);
  if(stale)t.push(`<span class="sg" data-act="triage" data-k="stale">🔁 ${stale} migrated 3+ times</span>`);
  if(over)t.push(`<span class="sg hot" data-act="triage" data-k="prio">❗ over ${CAP} priorities</span>`);
  if(dyn)t.push(`<span class="sg" data-go="colls">✨ ${dyn} collection${dyn>1?"s":""} to refresh</span>`);
  return t.length?`<div class="strip">${t.join("")}</div>`:"";
}
const TRI={chase:{t:"Waiting for: time to chase",d:"Nudge the person, then push the check-back date.",f:()=>V().filter(i=>isOpen(i)&&listOf(i)==="waiting"&&tday(i)<=today())},
 overdue:{t:"Overdue tasks",d:"Decide what happens to each one.",f:()=>V().filter(overdue)},
 stale:{t:"Migrated 3+ times",d:"These keep getting carried. Do it, re-date it, or drop it.",f:()=>V().filter(i=>isOpen(i)&&(carriedN(i)-(i.carryAck||0))>=3)},
 prio:{t:"Too many priorities",d:"More than "+CAP+" starred on a day. Un-star, move or finish some.",f:()=>{const days=[...new Set(V().filter(i=>isOpen(i)&&i.star).map(i=>i.date))].filter(d=>V().filter(i=>isOpen(i)&&i.star&&i.date===d).length>CAP);return V().filter(i=>isOpen(i)&&i.star&&days.includes(i.date))}}};
function openTriage(k){const T=TRI[k];if(!T)return;S.triK=k;
  const list=T.f().sort((a,b)=>(tday(a)).localeCompare(tday(b)));
  openModal(`<div class="sheet-h"><h3>${T.t} <span class="mute">${list.length}</span></h3><p class="mute">${T.d}</p></div>
   <div id="trl">${list.length?list.map(i=>`<div class="trr" data-id="${esc(i.id)}"><div class="trt"><span class="trn">${i.star?`<span class="star prio" title="Priority">${ic("bang")}</span> `:""}${esc(safeTitle(i))}</span><div class="mute dsm">${esc(shortDate(tday(i)))} · ${esc(sphName(i.sphere||DEFAULT_SPHERE))}${carriedN(i)?" · Moved "+carriedN(i)+"×":""}</div></div>
    <div class="tra"><button data-tz="done">Done</button><button data-tz="today">Today</button>${k==="chase"?`<button data-tz="chase" title="Chased; check back in a week">Chased</button>`:""}<span class="mwrap"><button class="tbi" data-act="imenu" title="More" aria-label="More actions" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu">
     <button data-tz="tmr" role="menuitem">Tomorrow</button><label class="mdate">Pick a Date <input type="date" data-tz="date" aria-label="Pick a new date"></label>
     ${k==="stale"?`<button data-tz="someday" role="menuitem">Move to Someday</button><button data-tz="waiting" role="menuitem">Move to Waiting For</button>`:""}<button data-tz="star" role="menuitem">${i.star?"Remove Priority":"Make Priority"}</button><button data-tz="open" role="menuitem">Open</button><hr><button data-tz="drop" role="menuitem" class="red">Drop</button></div></span></div></div>`).join(""):`<p class="mute">All clear.</p>`}</div>
   <div class="sh-f">${list.length?`<button data-tz="alltoday">Move All to Today</button>`:""}<span class="sp"></span><button class="pri" data-tz="close">Done</button></div>`);
  const box=g("mbox");
  const act=async(btn)=>{const k2=btn.dataset.tz,row=btn.closest(".trr"),it=row&&S.items.find(i=>i.id===row.dataset.id);
    if(k2==="close"){closeModal();return}
    if(k2==="alltoday"){for(const i of T.f()){await migrate(i,today(),true);if(k==="stale"){i.carryAck=carriedN(i);await saveItem(i)}}openTriage(k);return}
    if(!it)return;
    if(k2==="open"){closeModal();openItem(it.id);return}
    if(k2==="done"){it.status="done";it.doneAt=localIso();await saveItem(it)}
    else if(k2==="today")await migrate(it,today(),true);
    else if(k2==="tmr")await migrate(it,addDays(today(),1),true);
    else if(k2==="star"){it.star=!it.star;await saveItem(it);prioNudge(it)}
    else if(k2==="chase"){it.due=addDays(today(),7);await saveItem(it)}
    else if(k2==="someday"){setList(it,"someday");await saveItem(it)}
    else if(k2==="waiting"){setList(it,"waiting");await saveItem(it)}
    else if(k2==="drop"){it.status="dropped";it.doneAt=localIso();await saveItem(it)}
    if(k==="stale"&&it.status!=="done"&&it.status!=="dropped"){it.carryAck=carriedN(it);await saveItem(it)}
    openTriage(k)};
  box.onclick=e=>{const b=e.target.closest("button[data-tz]");if(b)act(b)};
  box.onchange=async e=>{const t=e.target;if(t.dataset.tz==="date"&&t.value){const it=S.items.find(i=>i.id===t.closest(".trr").dataset.id);if(it){await migrate(it,t.value,true);openTriage(k)}}}}
const GROUPS=[["","None"],["kinds","Kind (tasks, notes, events)"],["sphere","Sphere"],["list","List"],["due","Due date"],["dueband","Overdue, today, next 7 days"],["date","Logged"],["star","Priority"],["person","Person"],["event","Event"],["coll","Collection"],["carried","Migrated"]];
function taskGroups(tasks,days,range,doneList){
  const tail=doneList&&doneList.length?`<div class="sub">Done · ${doneList.length}</div>`+sortItems(doneList.slice(),"daily").map(i=>itemRow(i,{showDate:1})).join(""):"";
  if(!tasks.length)return`<p class="mute">Nothing open.</p>`+tail;
  const grp=S.dgroup!=null?S.dgroup:(range==="day"?"sphere":"due");
  S.sorts.daily=S.sorts.daily||{f:"star",d:1};
  const lab=k=>/^\d{4}-\d\d-\d\d$/.test(k)?longDate(k):(DT.groupKeyLabel(k,today())||k),nw=k=>k===today()?" now":"";
  if(!grp)return sortItems(tasks.slice(),"daily").map(i=>itemRow(i,{showDate:1})).join("")+tail;
  return groupOf(tasks,grp,"daily").map(([k,a])=>`<div class="sub${nw(k)}">${grp==="sphere"?sphLabel(k):esc(lab(k))} · ${a.length}</div>`+a.map(i=>itemRow(i,{showDate:grp!=="due"})).join("")).join("")+tail;
}
/* one header bar for pages: a card of labelled rows (Show, Sweeps...), controls at the left, extras at the right */
const pbar=rows=>`<div class="pbar">${rows.map(r=>`<div class="pbr"><span class="pbl">${esc(r.l)}</span><div class="pbc">${r.c||""}</div>${r.x?`<div class="pbx">${r.x}</div>`:""}</div>`).join("")}</div>`;
function sweptAgo(){if(S.busy)return esc(S.busy);if(!S.lastSweep)return"Not swept yet";const m=Math.max(0,Math.round((Date.now()-S.lastSweep.at)/6e4));return"Swept "+(m<1?"just now":m<60?m+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago")+(S.lastSweep.n!=null?" · "+S.lastSweep.n+" new":"")}
/* turns orange when the last sweep is over a day old (replaces the old "Sweep" attention tile, owner 2026-12-06) */
const sweepBtn=()=>{const due=!S.busy&&ATN.sweepDue(S.lastSweep&&S.lastSweep.at,Date.now());return`<button class="tbi${due?" due":""}" data-act="isweep" ${S.busy?"disabled":""} title="${due?"Sweep is due. ":""}Sweep now: check calendars, mail and duplicates for new proposals" aria-label="Sweep now">${ic("refresh")}</button>`};
/* another device may have swept since this one loaded: re-read when the app comes back into view */
document.addEventListener("visibilitychange",async()=>{if(document.hidden||!S.db)return;try{const sw=await S.db.doc("meta/sweep").get();const v=sw.exists?sw.data():null;if(v&&(!S.lastSweep||v.at>S.lastSweep.at)){S.lastSweep=v;render()}}catch(e){}});
/* Today's stepper (docs/DESIGN.md › Page header bar): earlier or later by a day or by a week. It is not the toolbar's back and forward,
   which walk your history. In the week views one step is a week. A swipe across the page (phone), a trackpad swipe or ← → (desktop) are its twins (src/gestures.ts). */
function dayStepper(range,cls,d,title){
  const day=range==="day",b=(n,l,i,f)=>`<button data-act="day" data-n="${n}" title="${l}" aria-label="${l}">${ic(i,f)}</button>`;
  /* « ‹ [date] › »: the date picker sits between the arrows (the week views show their range there) */
  const mid=day?`<input type="date" class="dpick" value="${esc(d)}" data-act="pickday" aria-label="Go to a date">`:`<b class="drange">${esc(title)}</b>`;
  return`<span class="seg stepper${cls?" "+cls:""}" role="group" aria-label="Step through days">${day?b(-7,"Back a week","chev2","flip"):""}${b(day?-1:-7,day?"Back a day":"Back a week","chev","flip")}${mid}${b(day?1:7,day?"Forward a day":"Forward a week","chev")}${day?b(7,"Forward a week","chev2"):""}</span>`}
function pageDaily(){
  const d=S.date,days=dayList(S.range,d),a=days[0],b=days[days.length-1];
  const inR=i=>i.date>=a&&i.date<=b,inT=i=>{const x=tday(i);return x>=a&&tstart(i)<=b};
  const evsAll=dedupeShow(V().filter(i=>i.kind==="event"&&inR(i))).sort((x,y)=>x.date.localeCompare(y.date)||((timeMin(cleanTitle(x).time||x.time)??9999)-(timeMin(cleanTitle(y).time||y.time)??9999))||x.text.localeCompare(y.text));
  const evs=evsAll.filter(evfPass);
  const tasks=V().filter(i=>isOpen(i)&&(inT(i)||(S.range==="day"&&d===today()&&overdue(i))));
  const done=V().filter(i=>i.kind==="task"&&i.status==="done"&&!heldDone(i)&&inT(i));
  const notes=V().filter(i=>i.kind==="note"&&inR(i));
  const props=S.props.filter(p=>p.status==="pending"&&p.date>=a&&p.date<=b);
  const trail=S.range==="day"?V().filter(i=>i.kind==="task"&&(i.history||[]).includes(d)&&tday(i)!==d):[];
  const title=S.range==="day"?dlabel(d):shortDate(a)+" – "+shortDate(b);
  /* day bar (docs/DESIGN.md): step through days, jump to a date; the toolbar owns Day/Week/Month/Year */
  const nrev=attStrip(d,props.length,true),vOpen=!!(S.copen&&S.copen.daily&&S.copen.daily.v);
  let h=pbar([
   {l:"Show",c:`<span class="seg">${[["day","Today"],["week","This Week"],["next","Next Week"]].map(([k,l])=>`<button data-act="showrange" data-v="${k}" class="${S.range===k?"on":""}">${l}</button>`).join("")}</span>
     ${dayStepper(S.range,"",d,title)}
     <span class="mute dsm">Week ${weekNo(d)} · <a href="#month:${monthOf(d)}">${monthLog(d)}</a></span>`,
    x:`${dayStepper(S.range,"stepm",d,title)}${S.range==="day"&&(S.layout||"cols")!=="cols"?prioChip(d):""}<button class="tbtn${S.attOpen?" on":""}" data-act="attopen" aria-expanded="${!!S.attOpen}" title="Things that need you">Review${nrev?` · ${nrev}`:""}</button><button class="tbtn${vOpen?" on":""}" data-act="dayview" aria-expanded="${vOpen}">${ic("viewopts")}<span>View</span></button>`},
   {l:"Sweeps",c:`${sweepBtn()}<span class="mute dsm">${sweptAgo()}</span>`,x:`<button class="lnk" data-go="review">Inbox${inboxNew().length?" ("+inboxNew().length+")":""}</button>`}]);
  h+=attStrip(d,props.length)+(S.prioOpen&&S.range==="day"?prioPanel(d):"");
  if(tselOn()){S.tsel.shown=tasks.map(i=>i.id);h+=tselBar("daily")}
  const blank=S.range==="day"&&d===today()&&!S.addIn&&!(evsAll.length+tasks.length+done.length+notes.length);
  /* empty Today: the tagline, and the three sections collapsed to one line each; Add opens the full layout */
  const lb=blank?`<p class="empty">${esc(BR().tagline)}</p><div class="panel blank">${[["Events","event"],["Tasks","task"],["Notes &amp; ideas","note"]].map(([l,k])=>`<h2>${l} <span class="c">0</span><span class="sp"></span><button class="lnk" data-act="addin" data-k="${k}">Add</button></h2>`).join("")}</div>`:layoutBody({evs,evsAll,tasks,done,notes,days});
  h+=`<div class="ctlp" data-vk="daily"><div class="ctlr"><div class="ctll">View</div><div class="ctlc"><span class="mute">Layout</span><div class="seg">${[["cols","Columns"],["sphere","By Sphere"],["flow","Timeline"]].map(([k,l])=>`<button data-act="layout" data-v="${k}" class="${(S.layout||"cols")===k?"on":""}">${l}</button>`).join("")}</div>${S.layout==="sphere"?S._ctl:""}</div></div><div class="ctlr"><div class="ctll">View</div><div class="ctlc dashopts"><span class="mute">Blocks</span>${dash().blocks.map(b=>`<label class="dopt"><input type="checkbox" data-act="dashon" data-id="${b.id}" ${b.on?"checked":""}> ${esc(DASH_BLOCKS[b.id])}</label>`).join("")}<span class="sp"></span><label class="dopt"><input type="checkbox" data-act="dashsmall" ${dash().small?"checked":""}> Smaller text</label><label class="dopt"><input type="checkbox" data-act="dashmore" ${dash().more?"checked":""}> More detail</label><button class="lnk" data-act="dashreset">Reset Layout</button></div></div></div>`;
  h+=lb;
  if(trail.length)h+=`<label class="mute"><input type="checkbox" data-act="trail" ${S.trail?"checked":""}> Show ${trail.length} task${trail.length>1?"s":""} migrated away from this day (history only) (not counted)</label>`+(S.trail?`<div class="panel">${trail.map(i=>`<div class="it"><span class="gl">↪</span><div class="mid"><div class="ttl ink2" >${esc(i.text)}</div><div class="dt">now on <a href="#day:${esc(i.date)}">${esc(shortDate(i.date))}</a></div></div></div>`).join("")}</div>`:"");
  return h;
}
function pageMonthOld(){
  const ym=S.arg||monthOf(today()),[y,m]=ym.split("-").map(Number),days=new Date(y,m,0).getDate(),last=ym+"-"+String(days).padStart(2,"0");
  const prev=ymd(new Date(y,m-2,1)).slice(0,7),next=ymd(new Date(y,m,1)).slice(0,7);
  let h=`<div class="row"><a href="#month:${prev}"><button>‹</button></a><b class="t-head" >${MON[m-1]} ${y}</b><a href="#month:${next}"><button>›</button></a>${ym===monthOf(today())?`<span class="chip chip-acc" >This month</span>`:`<a href="#month:${monthOf(today())}"><button>This month</button></a>`}<a href="#year:${y}">${y} Yearly log</a><span class="sp"></span><button data-act="mall">${S.mallOpen?"Collapse all days":"Expand all days"}</button></div>
  <h2 class="t-body" style="margin:14px 0 4px">📅 Calendar</h2>`;
  for(let d=1;d<=days;d++){
    const ds=ym+"-"+String(d).padStart(2,"0"),dow=new Date(y,m-1,d).getDay();
    if(dow===0&&d>1)h+=`<div class="mwk">Week ${weekNo(ds)}</div>`;
    const its=dedupeShow(V().filter(i=>i.date===ds)),evs=its.filter(i=>i.kind==="event"),rest=its.filter(i=>i.kind!=="event");
    const nOpen=rest.filter(isOpen).length,isOpenDay=S.mallOpen||S.mopen[ds];
    const mains=evs.filter(e=>e.main).slice(0,2),others=evs.filter(e=>!mains.includes(e));
    const evl=e=>`<span class="kev" data-go="event:${esc(e.id)}" title="${esc(mdStrip(cleanTitle(e).t))}">${e.etype?etE(e.etype)+" ":""}${mdTitle(null,cleanTitle(e).t)}</span>`;
    const keys=mains.map(e=>`<span class="kev mainev" data-go="event:${esc(e.id)}" title="Main event">★ ${mdTitle(null,cleanTitle(e).t)}</span>`).join(" ")+(others.length?`<div class="kother">${others.slice(0,6).map(evl).join(" ")}${others.length>6?` <span class="mute">+${others.length-6}</span>`:""}</div>`:"");
    h+=`<div class="mrow ${ds===today()?"t":""} ${its.length?"":"emp"}"><div class="md"><b>${d}</b><span>${WDN[dow]}</span></div><div class="mb"><span class="mq">${[["task","＋ Task"],["event","＋ Event"],["note","＋ Note"]].map(([k,l])=>`<button class="lnk" data-act="mq" data-d="${ds}" data-k="${k}">${l}</button>`).join("")}</span>`;
    if(!its.length)h+=`<span class="mute">—</span>`;
    else{
      h+=`<div class="mh"><a class="dl" href="#day:${ds}">Daily log</a><div class="mkeys">${keys}</div><span class="sp"></span><span class="mute">${evs.length?evs.length+" event"+(evs.length>1?"s":"")+" · ":""}${nOpen} open task${nOpen===1?"":"s"} · ${its.length} item${its.length===1?"":"s"}</span><button class="lnk" data-act="mday" data-d="${ds}">${isOpenDay?"▴":"▾"}</button></div>`;
      if(isOpenDay)h+=`<div style="margin-top:var(--s2)">${[...evs,...rest].map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")}</div>`;
    }
    h+=`</div></div>`;
  }
  if(apxM.length)h+=`<div class="panel" style="margin-top:16px"><h2>Approximate dates <span class="c">${apxM.length}</span></h2><p class="mute dsm">Logged for this month, not a particular day.</p>${apxM.map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")}</div>`;
  const mt=V().filter(i=>i.kind==="task"&&i.monthly&&monthOf(i.due)===ym);
  h+=`<div class="panel" style="margin-top:16px"><h2>✅ Tasks <span class="c">${mt.length}</span></h2>${mt.length?doneArr(sortItems(mt,"mt")).map(i=>itemRow(i)).join(""):`<p class="mute">No tasks parked on this month.</p>`}</div>`;
  const fut=V().filter(i=>(i.kind==="task"||i.kind==="event")&&((i.date>last&&i.date<addDays(last,400))||(i.kind==="task"&&isOpen(i)&&i.due>last&&i.date<=last))).sort((a,b)=>(a.date).localeCompare(b.date));
  h+=`<div class="panel"><h2>🗓️ Future log <span class="c">${fut.length}</span></h2>${fut.length?dedupeShow(fut).map(i=>itemRow(i,{showDate:1})).join(""):`<p class="mute">Nothing logged beyond this month.</p>`}</div>`;
  const sh=V().filter(i=>(i.colls||[]).includes("c-shows")&&monthOf(i.date)===ym);
  h+=`<div class="panel"><h2>📺 Shows &amp; Movies <span class="c">${sh.length}</span></h2>${sh.length?sh.map(i=>itemRow(i)).join(""):`<p class="mute">None logged.</p>`}</div>`;
  return h;
}
/* ---------- monthly log: main events | all events ---------- */
const MAIN_CAP=2,MAIN_MIN=3,MAIN_MIN2=5;
function evSortList(a){return a.slice().sort((x,y)=>((timeMin(cleanTitle(x).time||x.time)??9999)-(timeMin(cleanTitle(y).time||y.time)??9999))||String(x.text).localeCompare(String(y.text)))}
function mainScore(e,rc){
  let s=0;const c=cleanTitle(e),t=String(c.t||"").toLowerCase();
  const W={milestone:5,trip:4,gathering:3,visitor:3,family:2,health:1,local:1,work:0,call:-1,other:0};
  s+=W[e.etype||guessEtype(e)]??0;
  if(e.detail&&e.detail.trim().length>20)s+=1;
  s+=Math.min(2,evNotes(e).length);
  if(imgsOf(e.id).length)s+=2;
  s+=Math.min(1.5,(e.people||[]).length*0.5);
  if(e.end&&e.end>e.date)s+=2;
  s+=whoseOf(e)==="other"?-1.5:0.5;
  if(e.sub==="meeting"||MEETRE.test(t))s-=2;
  if((rc.get(evKey(c.t))||0)>=4)s-=3;
  if(/\b(birthday|anniversary|wedding|graduation|funeral|memorial|recital|concert|game|party|reunion|ordination|baptism|christening)\b/.test(t))s+=2;
  if(/\b(standup|stand-up|1:1|sync|check-in|office hours)\b/.test(t))s-=1;
  return s;
}
async function saveMany(arr){
  arr.forEach(it=>{it.updated=Date.now();upsertLocal("items",it)});
  for(let i=0;i<arr.length;i+=15)await Promise.all(arr.slice(i,i+15).map(it=>save("items",it)));
  render();
}
async function bulkMain(items,fn,msg){
  const snap=items.map(it=>({it,main:it.main,mainGuess:it.mainGuess,mainNo:it.mainNo,shortTitle:it.shortTitle}));
  items.forEach(fn);
  items.forEach(e=>{if(e.main&&e.kind==="event"&&!(e.shortTitle||"").trim())e.shortTitle=autoShort(e)});
  /* a guess that can no longer be confirmed goes with the change that made it moot: once a day has its two main events, its other
     guesses are dropped, so a day you have settled never leaves a guess behind for the Clear button */
  const mains=new Map();V().filter(i=>i.kind==="event"&&i.main).forEach(i=>mains.set(i.date,(mains.get(i.date)||0)+1));
  const extra=V().filter(e=>e.kind==="event"&&e.mainGuess&&!e.main&&!items.includes(e)&&(mains.get(e.date)||0)>=MAIN_CAP);
  extra.forEach(e=>{snap.push({it:e,main:e.main,mainGuess:e.mainGuess,mainNo:e.mainNo,shortTitle:e.shortTitle});e.mainGuess=false});
  const all=[...items,...extra];
  await saveMany(all);
  toastUndo(msg,async()=>{snap.forEach(s=>{["main","mainGuess","mainNo","shortTitle"].forEach(k=>{if(s[k]===undefined)delete s.it[k];else s.it[k]=s[k]})});await saveMany(snap.map(s=>s.it))});
}
async function mainAct(it,mode){
  if(mode==="on"||mode==="ok"){
    const n=V().filter(i=>i.kind==="event"&&i.date===it.date&&i.main&&i.id!==it.id).length;
    if(n>=MAIN_CAP){toast("A day can have two main events at most. Remove one first.");return}
  }
  const msg={on:"Main event set",ok:"Main event confirmed",off:"Removed from main events",no:"Guess dismissed"}[mode]||"Updated";
  /* the same event on two calendars shows once (dedupeShow); the copy you can't see must not keep a guess alive */
  const twins=V().filter(i=>i.kind==="event"&&i.id!==it.id&&i.date===it.date&&sameEv(i.text,it.text)&&(i.mainGuess||i.main));
  await bulkMain([it,...twins],e=>{
    if(e!==it){e.mainGuess=false;if(mode==="on"||mode==="ok")e.main=false;return}
    if(mode==="on"||mode==="ok"){e.main=true;e.mainGuess=false;delete e.mainNo}
    else if(mode==="off"){e.main=false;e.mainGuess=false}
    else{e.main=false;e.mainGuess=false;e.mainNo=true}
  },msg+": "+safeTitle(it).slice(0,34));
}
async function guessMains(ym){
  const rc=new Map();
  V().filter(i=>i.kind==="event").forEach(e=>{const k=evKey(cleanTitle(e).t);if(k)rc.set(k,(rc.get(k)||0)+1)});
  const evs=dedupeShow(V().filter(i=>i.kind==="event"&&monthOf(i.date)===ym));
  const byDay=new Map();
  evs.forEach(e=>{if(!byDay.has(e.date))byDay.set(e.date,[]);byDay.get(e.date).push(e)});
  const plan=new Map();let days=0;
  byDay.forEach(list=>{
    if(list.some(e=>e.main))return;
    list.forEach(e=>{if(e.mainGuess)plan.set(e,false)});
    const sc=list.filter(e=>!e.mainNo).map(e=>[mainScore(e,rc),e]).sort((a,b)=>b[0]-a[0]);
    const pick=[];
    if(sc[0]&&sc[0][0]>=MAIN_MIN)pick.push(sc[0][1]);
    if(pick.length&&sc[1]&&sc[1][0]>=MAIN_MIN2)pick.push(sc[1][1]);
    pick.forEach(e=>plan.set(e,true));
    if(pick.length)days++;
  });
  const items=[...plan.keys()].filter(e=>plan.get(e)!==!!e.mainGuess);
  if(!items.length){toast(days?"Guesses are already up to date.":"Nothing stood out this month.");return}
  await bulkMain(items,e=>{e.mainGuess=plan.get(e)},days?"Guessed main events for "+days+" day"+(days===1?"":"s")+". Confirm or dismiss each ✨.":"Cleared old guesses. Nothing else stood out.");
}
async function confirmGuesses(ym){
  const cnt={};V().filter(i=>i.kind==="event"&&i.main).forEach(i=>cnt[i.date]=(cnt[i.date]||0)+1);
  const gs=dedupeShow(V().filter(i=>i.kind==="event"&&i.mainGuess&&!i.main&&monthOf(i.date)===ym)).filter(e=>{if((cnt[e.date]||0)>=MAIN_CAP)return false;cnt[e.date]=(cnt[e.date]||0)+1;return true});
  if(!gs.length)return;
  await bulkMain(gs,e=>{e.main=true;e.mainGuess=false;delete e.mainNo},"Confirmed "+gs.length+" main event"+(gs.length>1?"s":""));
}
async function clearGuesses(ym){
  const gs=V().filter(i=>i.kind==="event"&&i.mainGuess&&!i.main&&monthOf(i.date)===ym);
  if(!gs.length)return;
  await bulkMain(gs,e=>{e.mainGuess=false},"Cleared "+gs.length+" guess"+(gs.length>1?"es":""));
}
function autoShort(it){
  let t=String(cleanTitle(it).t||"").trim();
  if(it.sensitive)return safeTitle(it);
  t=t.replace(/^\s*ian\s*:\s*/i,"").replace(/\([^)]*\)/g,"").replace(/\bw\/\s*/gi,"with ");
  t=t.split(/\s+(?:at|@)\s+|\s[-–—]\s|\s*\|\s*/i)[0];
  const m=t.match(/^(.*?\bwith\s+)(.+)$/i);
  if(m){const names=m[2].split(/\s*(?:,|&|\+|\band\b)\s*/i).map(x=>x.trim()).filter(Boolean);
    if(names.length)t=m[1]+(names.length>1?names.slice(0,-1).join(", ")+" and "+names[names.length-1]:names[0])}
  t=t.replace(/\s{2,}/g," ").replace(/[\s,;:]+$/,"").trim();
  if(t.length>44){const c=t.slice(0,44),i=c.lastIndexOf(" ");t=(i>16?c.slice(0,i):c).replace(/[\s,;:]+$/,"")+"…"}
  return t||String(cleanTitle(it).t||"").trim();
}
const shortOf=it=>it.sensitive?safeTitle(it):((it.shortTitle||"").trim()||autoShort(it));
function mevChip(e,zone){
  const c=cleanTitle(e),t=safeTitle(e),tm=(c.time||"").split(" – ")[0];
  const st=e.main?"main":e.mainGuess?"guess":"none",oth=whoseOf(e)==="other";
  if(zone==="main")return`<div class="mev mm ${st==="guess"?"guess":""} ${oth?"oth":""}"${DRAGA} data-id="${esc(e.id)}">${keyThumb(e,"mkt")}<span class="mt" data-go="event:${esc(e.id)}">${st==="guess"?"✨":"★"} ${esc(shortOf(e))}</span>${st==="guess"?`<span class="mbt"><button data-act="mshort" title="Edit short title">✎</button><button class="mok" data-act="mainOk" title="Confirm as a main event">✓</button><button class="mno" data-act="mainNo" title="Not a main event">✕</button></span>`:`<span class="mbt"><button data-act="mshort" title="Edit short title">✎</button><button class="mno" data-act="mainTog" title="Remove from main events">×</button></span>`}</div>`;
  const star=st==="main"?`<button class="mst on" data-act="mainTog" title="Main event. Click to remove">★</button>`:st==="guess"?`<button class="mst gs" data-act="mainOk" title="Guessed main event. Click to confirm">✨</button>`:`<button class="mst" data-act="mainTog" title="Set as a main event">☆</button>`;
  return`<div class="mev ${st==="main"?"ism":""} ${st==="guess"?"guess":""} ${oth?"oth":""}"${DRAGA} data-id="${esc(e.id)}">${star}${keyThumb(e,"mkt")}<span class="mt" data-go="event:${esc(e.id)}">${tm?`<span class="mtm">${esc(tm)}</span> `:""}${e.etype?etE(e.etype)+" ":""}${esc(t)}</span></div>`;
}
function monthRow(ds,d,dow,its,openDay){
  const evs=evSortList(its.filter(i=>i.kind==="event")),rest=its.filter(i=>i.kind!=="event");
  const mains=evs.filter(e=>e.main||e.mainGuess);
  const nOpen=rest.filter(isOpen).length;
  const cnt=[evs.length?evs.length+" event"+(evs.length>1?"s":""):"",nOpen?nOpen+" open task"+(nOpen>1?"s":""):"",its.length?its.length+" item"+(its.length>1?"s":""):""].filter(Boolean);
  return`<div class="mg ${ds===today()?"t":""} ${its.length?"":"emp"} ${openDay&&its.length?"open":""}" data-d="${ds}">
   <div class="mgd"><a href="#day:${ds}" title="Open this day's log"><b>${d}</b><span>${WDN[dow]}</span></a>${its.length?`<button class="lnk" data-act="mday" data-d="${ds}" title="${openDay?"Hide":"Show"} everything on this day">${openDay?"▴":"▾"}</button>`:""}</div>
   <div class="mzone mmain" data-zone="main" data-d="${ds}">${mains.map(e=>mevChip(e,"main")).join("")||`<span class="mph">—</span>`}</div>
   <div class="mzone mall2" data-zone="all" data-d="${ds}">${mevCell(ds,evs)}</div>
   <div class="mcn">${cnt.map(x=>`<div>${x}</div>`).join("")}<span class="mq">＋ ${["task","event","note"].map(k=>`<button class="lnk" data-act="mq" data-d="${ds}" data-k="${k}">${k}</button>`).join(" ")}</span></div>
   ${openDay&&its.length?`<div class="mgx">${[["Events",evs],["Tasks",rest.filter(i=>i.kind==="task")],["Notes",rest.filter(i=>i.kind==="note")],["Other",rest.filter(i=>i.kind!=="task"&&i.kind!=="note")]].filter(x=>x[1].length).map(([l,a])=>`<div class="mgs"><div class="mgl">${l} <span class="c">${a.length}</span></div>${a.map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")}</div>`).join("")}</div>`:""}
  </div>`;
}
/* ---------- a day at a glance (src/dayActivity.ts; docs/product/plan-day-calendar.md) ----------
   Month as a grid like Day One's: a day with photos shows its photo, any other day one small grey mark for how full it was,
   and on a desktop its main event. The Year in days and the photo strips on a person's timeline read the same days. */
const mLay=()=>{try{return localStorage.getItem("bj_mlay")==="list"?"list":"grid"}catch(_){return"grid"}};
const skipDayImg=m=>/profile photo|^Tag image/i.test(m.src||"")||S.people.some(p=>p.photoImg===m.id);
const imgParentDay=id=>{const it=itemById(id);return it?String(it.date||""):""};
function dayInfo(from,to){
  const its=dedupeShow(V().filter(i=>i.date&&!isFuzzy(i)&&String(i.date).slice(0,10)>=from&&String(i.date).slice(0,10)<=to));
  return DAYS.buildDays(its,S.imgs||[],{from,to,dayOf:i=>String(i.date||"").slice(0,10),parentDay:imgParentDay,skipImg:skipDayImg,coverOf:i=>i.sensitive?null:keyImg(i)})}
const thingsN=n=>n+" thing"+(n===1?"":"s");
const dayLab=(e,ds)=>ds+" · "+(e.n?thingsN(e.n):"nothing logged")+(e.photos.length?" · "+e.photos.length+" photo"+(e.photos.length>1?"s":""):"")+(e.main?" · "+shortOf(e.main):"");
function monthGrid(ym,y,m,nd){
  const D=dayInfo(ym+"-01",ym+"-"+String(nd).padStart(2,"0")),lead=new Date(y,m-1,1).getDay(),td=today();
  const sel=(S.mSel||{})[ym]||(ym===monthOf(td)?td:"");
  let h=`<div class="mcal" aria-label="${MON[m-1]} ${y}">${WDN.map(w=>`<div class="mcw" aria-hidden="true">${w}</div>`).join("")}${`<div aria-hidden="true"></div>`.repeat(lead)}`;
  for(const e of D.values()){
    const c=e.cover,t=e.main?shortOf(e.main):"",lab=dayLab(e,longDate(e.day));
    h+=`<div class="mcd${c?" ph":""}${e.day===td?" t":""}${e.day===sel?" sel":""}${e.n?"":" emp"}" role="button" tabindex="0" data-act="mcsel" data-d="${e.day}" aria-label="${esc(lab)}" aria-pressed="${e.day===sel}" title="${esc(lab)}">${c?`<img src="${esc(imgSrc(c))}" alt="" loading="lazy" draggable="false">`:""}<span class="mcn">${+e.day.slice(8)}</span>${t?`<span class="mct">${esc(t)}</span>`:""}${!c&&e.level?`<span class="mcl l${e.level}"></span>`:""}</div>`}
  h+=`</div>`;
  return h+(sel&&D.has(sel)?monthDayPanel(D.get(sel)):"")}
function monthDayPanel(e){
  const evs=evSortList(e.items.filter(i=>i.kind==="event")),rest=e.items.filter(i=>i.kind!=="event");
  const gs=[["Events",evs],["Tasks",rest.filter(i=>i.kind==="task")],["Notes",rest.filter(i=>i.kind==="note")],["Other",rest.filter(i=>i.kind!=="task"&&i.kind!=="note")]].filter(x=>x[1].length);
  return`<div class="panel mcday"><h2><a href="#day:${e.day}" title="Open this day's log">${esc(longDate(e.day))}</a><span class="sp"></span><span class="mq">＋ ${["task","event","note"].map(k=>`<button class="lnk" data-act="mq" data-d="${e.day}" data-k="${k}">${k}</button>`).join(" ")}</span></h2>${e.photos.length?photoStrip(e.photos):""}${gs.length?gs.map(([l,a])=>`<div class="mgs"><div class="mgl">${l} <span class="c">${a.length}</span></div>${a.map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")}</div>`).join(""):`<p class="mute">Nothing logged on this day.</p>`}</div>`}
function photoStrip(ms,cls){const N=10;return`<div class="phs${cls?" "+cls:""}">${ms.slice(0,N).map(p=>`<img src="${esc(imgSrc(p))}" alt="${esc(p.desc||"")}" title="${esc(p.desc||"")}" loading="lazy" draggable="false" data-act="imgview" data-iid="${esc(p.id)}">`).join("")}${ms.length>N?`<button class="lnk" data-act="imgview" data-iid="${esc(ms[N].id)}">${ms.length-N} more</button>`:""}</div>`}
function yearDays(y){
  const D=dayInfo(y+"-01-01",y+"-12-31"),td=today();
  let h=`<div class="ydays"><span></span>${Array.from({length:31},(_,i)=>`<span class="ydn">${i===0||(i+1)%5===0?i+1:""}</span>`).join("")}`;
  for(let m=1;m<=12;m++){const ym=y+"-"+String(m).padStart(2,"0"),nd=new Date(+y,m,0).getDate();
    h+=`<a class="ydm" href="#month:${ym}">${MON[m-1]}</a>`;
    for(let d=1;d<=31;d++){if(d>nd){h+=`<span></span>`;continue}
      const k=ym+"-"+String(d).padStart(2,"0"),e=D.get(k),lab=dayLab(e,shortDate(k));
      h+=`<span class="ydd l${e.level}${k===td?" t":""}" role="button" tabindex="0" data-act="ydgo" data-d="${k}" title="${esc(lab)}" aria-label="${esc(lab)}"></span>`}}
  h+=`</div><div class="ydk mute dsm"><span>Quiet</span><i class="ydd l1"></i><i class="ydd l2"></i><i class="ydd l3"></i><span>Full</span></div>`;
  return`<div class="panel"><h2>Year in days<span class="sp"></span><span class="mute dsm ydh">Click a day to open it</span></h2>${h}</div>`}
/* a person's photos with their days, for the strips under the week and month headings on their timeline: photos they are
   tagged in, and photos attached to items linked to them */
function personDayPhotos(pid){
  return(S.imgs||[]).filter(m=>!skipDayImg(m)&&((m.people||[]).includes(pid)||(m.parent&&((itemById(m.parent)||{}).people||[]).includes(pid))))
    .map(m=>({m,d:DAYS.photoDay(m,m.taken?"":imgParentDay(m.parent||""))})).filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d))}
function tlPhotos(ph,e){if(!ph||!ph.length||!e.from||!e.to)return"";const a=ph.filter(x=>x.d>=e.from&&x.d<=e.to).map(x=>x.m);return a.length?photoStrip(a,"tlph"):""}
function pageMonth(){
  const ym=S.arg||monthOf(today()),[y,m]=ym.split("-").map(Number),days=new Date(y,m,0).getDate(),last=ym+"-"+String(days).padStart(2,"0");
  const prev=ymd(new Date(y,m-2,1)).slice(0,7),next=ymd(new Date(y,m,1)).slice(0,7);
  const mi=dedupeShow(V().filter(i=>monthOf(i.date)===ym&&!isFuzzy(i))),byD=new Map();const apxM=dedupeShow(V().filter(i=>monthOf(i.date)===ym&&(i.datePrec==="month"||i.datePrec==="week")));
  mi.forEach(i=>{if(!byD.has(i.date))byD.set(i.date,[]);byD.get(i.date).push(i)});
  /* an open task with a start date also shows on each day from its start to its due, as on Today and in the week views */
  dedupeShow(V().filter(i=>i.kind==="task"&&i.start&&isOpen(i)&&!isFuzzy(i))).forEach(i=>DT.spanDaysIn(i,ym+"-01",last).forEach(d=>{const a=byD.get(d)||[];if(!a.includes(i))a.push(i);byD.set(d,a)}));
  const evM=mi.filter(i=>i.kind==="event"),mC=evM.filter(i=>i.main),mG=evM.filter(i=>!i.main&&i.mainGuess&&!i.mainNo);
  const nOpen=mi.filter(i=>i.kind==="task"&&isOpen(i)).length,nDone=mi.filter(i=>i.kind==="task"&&i.status==="done"&&!heldDone(i)).length,nNote=mi.filter(i=>i.kind==="note").length;
  const box=(n,l)=>`<div class="msb"><b>${n}</b><span>${l}</span></div>`;
  let h=`<div class="row"><a href="#month:${prev}"><button>‹</button></a><b class="t-head" >${MON[m-1]} ${y}</b><a href="#month:${next}"><button>›</button></a>${ym===monthOf(today())?`<span class="chip chip-acc" >This month</span>`:`<a href="#month:${monthOf(today())}"><button>This month</button></a>`}<a href="#year:${y}">${y} Yearly log</a><span class="sp"></span><div class="seg" role="radiogroup" aria-label="Month layout">${[["grid","Grid"],["list","List"]].map(([v,l])=>`<button data-act="mlay" data-v="${v}" role="radio" aria-checked="${mLay()===v}" class="${mLay()===v?"on":""}">${l}</button>`).join("")}</div>${mLay()==="grid"?"":`<button class="tbi" data-act="mevall" aria-pressed="${!!S.mevAll}" title="${S.mevAll?"Collapse all events":"Expand all events"}" aria-label="${S.mevAll?"Collapse all events":"Expand all events"}">${ic("expand")}</button><button class="tbi" data-act="mall" aria-pressed="${!!S.mallOpen}" title="${S.mallOpen?"Hide day details":"Show day details"}" aria-label="${S.mallOpen?"Hide day details":"Show day details"}">${ic("viewopts")}</button>`}</div>`;
  h+=`<div class="msum${mLay()==="grid"?" mgridon":""}">${box(evM.length,"events")}${box(mC.length,"main events"+(mG.length?" · "+mG.length+" ✨ guessed":""))}${box(nOpen,"open tasks")}${box(nDone,"tasks done")}${box(nNote,"notes")}${box(mi.length,"items in all")}<span class="sp"></span><div class="act"><button class="lnk" data-act="mguess" data-ym="${ym}" title="Suggest one or two main events per day, only where something stands out">✨ Guess main events</button>${mG.length?`<button data-act="mconfall" data-ym="${ym}">✓ Confirm ${mG.length} guessed</button><button data-act="mclr" data-ym="${ym}">Clear guesses</button>`:""}</div></div>`;
  if(mLay()==="grid")h+=monthGrid(ym,y,m,days);
  else{
  h+=`<p class="mute" style="margin:2px 0 8px">Main events are the one or two things that define a day. Click ☆ on an event, right-click it, or drag it between the Main and All columns. A ✨ is a guess until you confirm it.</p>`;
  h+=`<div class="mg mgh"><div></div><div>★ Main event(s)</div><div>All events</div><div style="text-align:right">Day summary</div></div>`;
  for(let d=1;d<=days;d++){
    const ds=ym+"-"+String(d).padStart(2,"0"),dow=new Date(y,m-1,d).getDay();
    if(dow===0||d===1)h+=`<div class="mwk">Week ${weekNo(ds)}</div>`;
    h+=monthRow(ds,d,dow,byD.get(ds)||[],!!(S.mallOpen||S.mopen[ds]));
  }
  }
  const mt=V().filter(i=>i.kind==="task"&&i.monthly&&monthOf(i.due)===ym);
  h+=`<div class="panel" style="margin-top:16px"><h2>✅ Tasks <span class="c">${mt.length}</span></h2>${mt.length?doneArr(sortItems(mt,"mt")).map(i=>itemRow(i)).join(""):`<p class="mute">No tasks parked on this month.</p>`}</div>`;
  const fut=V().filter(i=>(i.kind==="task"||i.kind==="event")&&((i.date>last&&i.date<addDays(last,400))||(i.kind==="task"&&isOpen(i)&&i.due>last&&i.date<=last))).sort((a,b)=>(a.date).localeCompare(b.date));
  h+=`<div class="panel"><h2>🗓️ Future log <span class="c">${fut.length}</span></h2>${fut.length?dedupeShow(fut).map(i=>itemRow(i,{showDate:1})).join(""):`<p class="mute">Nothing logged beyond this month.</p>`}</div>`;
  const sh=V().filter(i=>(i.colls||[]).includes("c-shows")&&monthOf(i.date)===ym);
  h+=`<div class="panel"><h2>📺 Shows &amp; Movies <span class="c">${sh.length}</span></h2>${sh.length?sh.map(i=>itemRow(i)).join(""):`<p class="mute">None logged.</p>`}</div>`;
  return h;
}
/* drag an event between the Main and All columns (same day only) */
(function(){
  let dragId=null;
  const clear=()=>document.querySelectorAll(".mev.dragging,.mzone.can,.mzone.over").forEach(x=>x.classList.remove("dragging","can","over"));
  document.addEventListener("dragstart",e=>{const c=e.target.closest&&e.target.closest(".mev");if(!c)return;dragId=c.dataset.id;const it=itemById(dragId);e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",dragId)}catch(x){}c.classList.add("dragging");if(it)document.querySelectorAll('.mzone[data-d="'+it.date+'"]').forEach(z=>z.classList.add("can"))});
  document.addEventListener("dragend",()=>{dragId=null;clear()});
  document.addEventListener("dragover",e=>{const z=e.target.closest&&e.target.closest(".mzone.can");if(!z||!dragId)return;e.preventDefault();document.querySelectorAll(".mzone.over").forEach(x=>x.classList.remove("over"));z.classList.add("over")});
  document.addEventListener("drop",e=>{const z=e.target.closest&&e.target.closest(".mzone.can");if(!z||!dragId)return;e.preventDefault();const it=itemById(dragId);dragId=null;clear();if(!it)return;
    if(z.dataset.zone==="main"){if(!it.main)mainAct(it,it.mainGuess?"ok":"on")}
    else{if(it.main)mainAct(it,"off");else if(it.mainGuess)mainAct(it,"no")}});
})();
/* right-click an event to set or clear main */
function closeCtx(){const m=document.getElementById("ctxm");if(m)m.remove()}
function ctxMenu(id,x,y){
  closeCtx();const it=itemById(id);if(!it)return;
  const rows=[];
  if(it.main)rows.push(["off","☆ Remove from main events"]);
  else if(it.mainGuess){rows.push(["ok","✓ Confirm as main event"]);rows.push(["no","✕ Not a main event"])}
  else rows.push(["on","★ Set as main event"]);
  rows.push(["open","Open event"],["day","Open "+shortDate(it.date)+" daily log"]);
  const m=document.createElement("div");m.id="ctxm";m.className="selmenu";
  m.innerHTML=`<div class="opts">${rows.map(([k,l])=>`<div class="opt" data-m="${k}">${l}</div>`).join("")}</div>`;
  m.style.left=x+"px";m.style.top=y+"px";document.body.appendChild(m);
  const r=m.getBoundingClientRect();
  if(r.right>innerWidth)m.style.left=Math.max(4,innerWidth-r.width-6)+"px";
  if(r.bottom>innerHeight)m.style.top=Math.max(4,innerHeight-r.height-6)+"px";
  m.addEventListener("click",ev=>{const o=ev.target.closest("[data-m]");if(!o)return;closeCtx();const k=o.dataset.m;
    if(k==="open")location.hash="#event:"+id;else if(k==="day")location.hash="#day:"+it.date;else mainAct(it,k)});
}
document.addEventListener("contextmenu",e=>{const c=e.target.closest&&e.target.closest(".mev");if(!c){closeCtx();return}e.preventDefault();ctxMenu(c.dataset.id,e.clientX,e.clientY)});
document.addEventListener("mousedown",e=>{if(!(e.target.closest&&e.target.closest("#ctxm")))closeCtx()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCtx()});
window.addEventListener("scroll",closeCtx,true);window.addEventListener("resize",closeCtx);
/* Right-click on a task, note or event row (or Shift+F10 / the Menu key, on a focused or hovered row): the row's actions at the
   pointer. Nothing new underneath: the selection bar's actions (tselBulk, run through bulkOn), convertItems and the tag picker.
   When Select is on and the row is ticked, the menu acts on everything ticked. Touch keeps its long press. */
function closeRowCtx(){const m=document.getElementById("rowctx");if(m)m.remove()}
function openRowMenu(id,x,y){
  closeRowCtx();closeCtx();const it=itemById(id);if(!it||it.sensitive)return;
  const L=tselOn()&&S.tsel.ids[id]?tselItems():[it],tasks=L.every(i=>i.kind==="task"),open=L.every(isOpen);
  const b=(a,l,cls,v)=>`<button data-rm="${a}"${v!=null?` data-v="${esc(v)}"`:""}${cls?` class="${cls}"`:""} role="menuitem">${l}</button>`;
  let h="";
  if(tasks&&open)h+=b("move","Move to Today",0,today())+b("move","Move to Tomorrow",0,addDays(today(),1))+b("move","Move to Next Week",0,addDays(weekStart(today()),7))+b("day","Pick a Day…")+`<hr>`
    +b(it.star?"unstar":"star",it.star?"Remove Priority":"Make Priority")+`<hr>`+b("list","Next Action",0,"next")+b("list","Waiting For",0,"waiting")+b("list","Someday",0,"someday")+`<hr>`;
  h+=b("tag","Add Tag…")+b("pin",L.every(i=>pinOf("item",i.id))?"Unpin from Sidebar":"Pin to Sidebar");
  const ks=JOINABLE.filter(k=>!L.every(i=>i.kind===k));
  if(ks.length)h+=`<hr>`+ks.map(k=>b("conv","Convert to "+kindWord(k),0,k)).join("");
  if(tasks)h+=`<hr>`+(open?b("done","Done"):b("reopen","Mark Open"));
  h+=`<hr>`+(tasks&&open?b("drop","Drop","red"):"")+b("archive","Archive","red");
  const m=document.createElement("div");m.id="rowctx";m.className="menu open";m.setAttribute("role","menu");m.innerHTML=h;document.body.appendChild(m);
  const r=m.getBoundingClientRect();m.style.left=Math.max(4,Math.min(x,innerWidth-r.width-6))+"px";m.style.top=Math.max(4,Math.min(y,innerHeight-r.height-6))+"px";
  const btns=()=>[...m.querySelectorAll("button")],first=btns()[0];if(first)first.focus({preventScroll:true});
  m.addEventListener("keydown",e=>{const B=btns(),i=B.indexOf(document.activeElement);
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopPropagation();B[(i+(e.key==="ArrowDown"?1:-1)+B.length)%B.length].focus()}
    else if(e.key==="Escape"||e.key==="Tab"){e.preventDefault();e.stopPropagation();closeRowCtx()}});
  m.addEventListener("click",async e=>{const o=e.target.closest("[data-rm]");if(!o)return;closeRowCtx();await rowAct(L,o.dataset.rm,o.dataset.v,x,y)})}
/* one row action on the given items: the row menu's and the row swipes' (src/rowSwipe.ts) shared code, through the selection bar's */
async function rowAct(L,k,v,x,y){const it=L[0];
  if(k==="move"||k==="star"||k==="unstar"||k==="list"||k==="done"||k==="drop"||k==="archive")await bulkOn(L,k,v);
  else if(k==="conv")await bulkOn(L,"convert",v);
  else if(k==="pin")await pinMany(L.map(i=>["item",i.id]));
  else if(k==="day")openBulkDay(L);
  else if(k==="reopen"){for(const i of L)await reopenTask(i);paintContent()}
  else if(k==="tag"){if(L.length===1)openTagPick(it,x,y);else await bulkOn(L,"addcoll")}}
document.addEventListener("contextmenu",e=>{const t=e.target;if(!t||!t.closest)return;
  if(t.closest(".mev"))return;
  const r=t.closest(".it[data-id]");if(!r){closeRowCtx();return}
  if(e.pointerType==="touch"||(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents))return;
  if(t.closest("input:not([type=checkbox]),textarea,select,a[href],[contenteditable=true],.menu"))return;
  const it=itemById(r.dataset.id);if(!it||it.sensitive)return;
  e.preventDefault();
  if(e.button===0&&!e.clientX&&!e.clientY){const q=r.getBoundingClientRect();openRowMenu(it.id,q.left+24,q.bottom);return}
  openRowMenu(it.id,e.clientX,e.clientY)});
document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse")return;const r=e.target.closest&&e.target.closest("#content .it[data-id]");if(r)S.lastRow=r.dataset.id});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&document.getElementById("rowctx")){e.preventDefault();e.stopPropagation();closeRowCtx();return}
  if(!(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10")))return;
  const t=e.target;if(t&&(t.tagName==="TEXTAREA"||(t.tagName==="INPUT"&&t.type!=="checkbox")||t.isContentEditable))return;
  if(document.getElementById("modal").classList.contains("on"))return;
  const q=id=>id?document.querySelector('#content .it[data-id="'+CSS.escape(id)+'"]'):null;
  const r=(t&&t.closest&&t.closest(".it[data-id]"))||q(S.lastRow)||document.querySelector("#content .it.sel[data-id]");
  if(!r||r.dataset.id.startsWith("p:")||!itemById(r.dataset.id))return;
  e.preventDefault();const b=r.getBoundingClientRect();openRowMenu(r.dataset.id,b.left+24,b.bottom)},true);
document.addEventListener("mousedown",e=>{if(!(e.target.closest&&e.target.closest("#rowctx")))closeRowCtx()});
window.addEventListener("scroll",closeRowCtx,true);window.addEventListener("resize",closeRowCtx);
/* header: back/forward enabled only when there is somewhere to go */
function updHist(){try{const n=window.navigation;if(!n)return;const b=document.querySelector('#top [data-act="back"]'),f=document.querySelector('#top [data-act="fwd"]');if(b)b.disabled=!n.canGoBack;if(f)f.disabled=!n.canGoForward}catch(e){}}
function paintTop(){paintTop0();updHist()}
try{if(window.navigation)navigation.addEventListener("currententrychange",updHist)}catch(e){}
/* ---------- images field: drop, downsize, key image, thumbnails ---------- */
const MAXIMG=12;
async function shrink(file,max){
  const lim=S.assets?1900000:640000;max=max||(S.assets?1600:1100);
  try{const bmp=await createImageBitmap(file);let sc=Math.min(1,max/Math.max(bmp.width,bmp.height)),q=.84,w=0,h=0,blob=null;
    for(let n=0;n<7;n++){w=Math.max(1,Math.round(bmp.width*sc));h=Math.max(1,Math.round(bmp.height*sc));
      const cv=document.createElement("canvas");cv.width=w;cv.height=h;const g=cv.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(bmp,0,0,w,h);
      blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",q));if(blob&&blob.size<=lim)break;sc*=.8;q=Math.max(.6,q-.06)}
    return{blob:blob||file,w,h}}catch(e){return{blob:file,w:0,h:0}}}
function keyImg(it){if(!it||!S.imgs.length)return null;const ms=imgsOf(it.id);if(!ms.length)return null;return ms.find(m=>m.id===it.thumb)||ms.slice().sort((a,b)=>(a.created||0)-(b.created||0))[0]}
function keyHero(it){if(!it||it.sensitive)return"";const m=keyImg(it);return m?`<div class="khero"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" data-act="imgview" data-iid="${esc(m.id)}" title="${esc(m.desc||"Key image")} (click to enlarge)"></div>`:""}
function keyThumb(it,cls){if(!it||it.sensitive)return"";const m=keyImg(it);return m?`<img class="ktm ${cls||""}" src="${esc(imgSrc(m))}" alt="" draggable="false" loading="lazy" data-act="imgview" data-iid="${esc(m.id)}" title="${esc((m.desc||"Key image")+" (click to open)")}">`:""}
function imagesRow(it){
  const ms=imgsOf(it.id).slice().sort((a,b)=>(a.created||0)-(b.created||0)),k=keyImg(it),id=esc(it.id);
  const th=ms.map(m=>{const isK=k&&k.id===m.id;return`<div class="kth ${isK?"key":""}"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" draggable="false" data-act="imgview" data-iid="${esc(m.id)}" title="${esc(m.desc||"Open details, tags and description")}">${isK?`<span class="kb">★ Key</span>`:""}<button class="kx" data-act="kimgdet" data-id="${id}" data-iid="${esc(m.id)}" title="Detach from this item (the image stays in Images)">×</button>${isK?"":`<button class="kk lnk" data-act="kimgkey" data-id="${id}" data-iid="${esc(m.id)}">☆ Make key</button>`}</div>`}).join("");
  return`<label>Images</label><div><div class="kdz" data-kdz="${id}" tabindex="0" title="Drag images here, or paste with ⌘V">${ms.length?`<div class="kst">${th}</div>`:""}<div class="row" style="margin-top:${ms.length?8:0}px"><button data-act="imgpick" data-id="${id}">Add Images</button><button type="button" data-act="kimgpaste" data-id="${id}" title="Paste an image from the clipboard">Paste Image</button><input type="file" accept="image/*" multiple hidden data-act="imgfile" data-id="${id}">${SRCDL}<span class="mute dsm">${ms.length?ms.length+" of "+MAXIMG+" · ":""}Drag images here (or onto this item), or paste with Ctrl/⌘+V. Each is shrunk to under 2 MB. The first is the key image; it shows in lists and the monthly log.</span></div></div></div>`}
async function pasteImgs(id,zone){
  try{
    if(!navigator.clipboard||!navigator.clipboard.read)throw 0;
    const items=await navigator.clipboard.read(),files=[];
    for(const c of items){const t=c.types.find(x=>x.startsWith("image/"));if(t){const b=await c.getType(t);files.push(new File([b],"pasted-"+Date.now()+"."+t.split("/")[1],{type:t}))}}
    if(!files.length){toast("No image on the clipboard");return}
    await addMany(files,id,"Pasted");return;
  }catch(e){}
  if(zone){zone.focus();zone.classList.add("dropping");zone.addEventListener("blur",()=>zone.classList.remove("dropping"),{once:true})}
  toast("Press Ctrl/⌘+V now to paste the image",6000);
}
document.addEventListener("paste",e=>{const z=e.target.closest&&e.target.closest("[data-kdz]");if(!z)return;const fs=[...(e.clipboardData&&e.clipboardData.files||[])].filter(f=>/^image\//.test(f.type));if(!fs.length)return;e.preventDefault();e.stopPropagation();z.classList.remove("dropping");addMany(fs,z.dataset.kdz,"Pasted")},true);
async function attachFiles(files,id){if(attachMode()==="link"){toast("Files aren't kept (Settings › Appearance › Attachments is Links only). Add a link instead.",6000);return}
  const out=[];for(const f of files){const r=await fileFromUpload(f);if(r)out.push(r)}if(!out.length)return;
  const it=itemById(id);if(!it)return;it.files=[...(it.files||[]),...out];await saveItem(it);
  toastUndo("Attached "+(out.length===1?out[0].name:out.length+" files")+" to "+shortOf(it).slice(0,40),async()=>{const ids=new Set(out.map(x=>x.id));it.files=(it.files||[]).filter(x=>!ids.has(x.id));await saveItem(it);render()},()=>openItem(it.id));render()}
async function addMany(files,id,src){
  const list=[...files].filter(f=>/^image\//.test(f.type||"")||/\.(jpe?g|png|gif|webp|heic|heif|bmp|avif)$/i.test(f.name||""));
  if(!list.length){toast("Those aren't image files");return}
  const room=MAXIMG-imgsOf(id).length;
  if(room<=0){toast("This item already has "+MAXIMG+" images");return}
  const take=list.slice(0,room);toast("Adding "+take.length+" image"+(take.length>1?"s":"")+"…",30000);
  let n=0;for(const f of take){const m=await addImage(f,id,{src:src||"Dropped"});if(m)n++}
  toast(n?"Added "+n+" image"+(n>1?"s":"")+(list.length>take.length?" (limit "+MAXIMG+" per item)":""):"Couldn't add the image");
  render();
}
(function(){
  const hasF=e=>{const t=e.dataTransfer&&e.dataTransfer.types;return !!t&&[...t].includes("Files")};
  const zone=t=>t&&t.closest?(t.closest("[data-kdz]")||t.closest(".it[data-id]")):null;
  const idOf=z=>z.dataset.kdz||z.dataset.id;
  let cur=null;const clr=()=>{if(cur){cur.classList.remove("dropping");cur=null}};
  document.addEventListener("dragover",e=>{if(!hasF(e))return;e.preventDefault();const z=zone(e.target);
    if(z&&itemById(idOf(z))){e.stopPropagation();try{e.dataTransfer.dropEffect="copy"}catch(_){}if(cur!==z){clr();cur=z;z.classList.add("dropping")}}else clr()},true);
  document.addEventListener("dragleave",e=>{if(cur&&(!e.relatedTarget||!cur.contains(e.relatedTarget)))clr()},true);
  /* pictures join the item's images; any other file is attached to it (kept as Settings › Appearance says), too-large ones refused */
  document.addEventListener("drop",e=>{if(!hasF(e))return;e.preventDefault();const z=zone(e.target);clr();if(!z)return;const id=idOf(z);if(!itemById(id))return;e.stopPropagation();
    const DP=window.tabulaDrop,s=DP.sortDrop([...e.dataTransfer.files],attachMode()),gone=DP.refusedText(s.refused);if(gone)toast(gone,8000);
    if(s.images.length)addMany(s.images,id);if(s.files.length)attachFiles(s.files,id)},true);
})();
document.addEventListener("click",async e=>{
  const b=e.target.closest&&e.target.closest("[data-act^='kimg']");if(!b)return;
  const a=b.dataset.act;
  if(a==="kimgtog"){S.kimgOff=!S.kimgOff;try{localStorage.setItem("bj_kimgoff",S.kimgOff?"1":"0")}catch(_){}document.body.classList.toggle("nokimg",!!S.kimgOff);paintTop();return}
  if(a==="kimgpaste"){pasteImgs(b.dataset.id,b.closest("[data-kdz]"));return}
  const id=b.dataset.id,it=itemById(id),m=S.imgs.find(x=>x.id===b.dataset.iid);if(!it||!m)return;
  if(a==="kimgkey"){it.thumb=m.id;await saveItem(it);toast("Key image set")}
  else if(a==="kimgdet"){
    const snap={parent:m.parent,links:[...(m.links||[])],thumb:it.thumb};
    const rest=[m.parent,...(m.links||[])].filter(x=>x&&x!==id);m.parent=rest[0]||"";m.links=rest.slice(1);
    if(it.thumb===m.id)delete it.thumb;
    upsertLocal("imgs",m);await save("imgs",m);await saveItem(it);
    toastUndo("Detached (the image stays in Images)",async()=>{m.parent=snap.parent;m.links=snap.links;upsertLocal("imgs",m);await save("imgs",m);if(snap.thumb===m.id)it.thumb=m.id;await saveItem(it)})}
});
try{S.kimgOff=localStorage.getItem("bj_kimgoff")==="1"}catch(_){}
document.body.classList.toggle("nokimg",!!S.kimgOff);
/* ---------- spheres: quick add and edit from any sphere picker ---------- */
const SPH_BASE=5,SPH_MAX=12;
const spParts=s=>{const m=String(s).match(/^(\S+)\s+([\s\S]*)$/);return m?[m[1],m[2]]:["🔹",String(s)]};
function isSphSel(sel){if(!sel||sel.tagName!=="SELECT")return false;if(sel.dataset.f==="sphere"||sel.dataset.k==="sphere"||sel.dataset.sphere)return true;const v=[...sel.options].map(o=>o.value).filter(Boolean);return v.length>=2&&v.every(x=>SPHERES.includes(x))}
async function saveSpheres(){try{await S.db.doc("meta/spheres").set({list:SPHERES.slice(),at:Date.now()})}catch(e){toast("Couldn't save spheres: "+(e.code||e.message))}}
async function loadSpheres(){
  try{if(typeof SPH_PAL!=="undefined"&&SPH_PAL.length<SPH_MAX)SPH_PAL.push("#e11d48","#0891b2","#65a30d","#9333ea","#d97706","#475569","#be185d")}catch(e){}
  try{const d=await S.db.doc("meta/spheres").get();if(d.exists){const l=(d.data()||{}).list;if(Array.isArray(l)&&l.length>=SPH_BASE&&l.every(x=>typeof x==="string")){SPHERES.splice(0,SPHERES.length,...l);if(S.ready)render()}}}catch(e){}}
(function w(n){if(S.db){loadSpheres();return}if(n<80)setTimeout(()=>w(n+1),500)})(0);
async function saveItemsBatch(arr){for(let i=0;i<arr.length;i+=15)await Promise.all(arr.slice(i,i+15).map(x=>save("items",x)))}
function sphereModal(mode,sel){
  const old=document.getElementById("sphm");if(old)old.remove();
  const filterish=!sel||["filt","evfsel","evsel","pfsel","cf"].includes(sel.dataset.act);
  const o=document.createElement("div");o.id="sphm";o.className="cropm";
  const rowsHtml=()=>SPHERES.map((s,i)=>{const[e,n]=spParts(s),cnt=S.items.filter(x=>(x.sphere||DEFAULT_SPHERE)===s).length;
    return`<div class="sphr" data-i="${i}"><input class="sphe" value="${esc(e)}" maxlength="4" aria-label="Emoji"><input class="sphn" value="${esc(n)}" aria-label="Name">${i>=SPH_BASE?`<button type="button" class="lnk warn sphd" title="Delete (its items move to ${esc(spShort(DEFAULT_SPHERE))})">✕</button>`:`<span class="mute dsm" style="width:22px;text-align:center" title="Built-in">·</span>`}<span class="mute dsm" style="width:34px;text-align:right" title="Items in this sphere">${cnt}</span></div>`}).join("");
  o.innerHTML=`<div class="cropbox sphbox" style="width:min(94vw,460px);max-height:90vh;overflow:auto;align-items:stretch"><b>${mode==="edit"?"Edit spheres":"New sphere"}</b>
   <div class="sphr sphnew"><input class="sphe" id="sphne" value="🔹" maxlength="4" aria-label="Emoji"><input class="sphn" id="sphnn" placeholder="New sphere name" autocomplete="off" aria-label="Name"><button type="button" class="pri" id="sphadd">Add</button></div>
   <div class="mute dsm" id="sphmsg">Pick an emoji and a name. Renaming updates every item in that sphere.</div>
   ${mode==="edit"?`<div class="sub" style="margin-top:8px">Your spheres <span class="mute dsm">· items</span></div><div id="sphrows">${rowsHtml()}</div><div class="row" style="margin-top:8px"><button type="button" class="pri" id="sphsave">Save changes</button><button type="button" id="sphx">Close</button></div>`:`<div class="row" style="margin-top:var(--s2)"><button type="button" id="sphx">Close</button><span class="sp"></span><button type="button" class="lnk" id="sphedit">Edit all spheres…</button></div>`}</div>`;
  document.body.appendChild(o);
  const q=s=>o.querySelector(s),msg=t=>{const m=q("#sphmsg");if(m)m.textContent=t};
  o.onclick=e=>{if(e.target===o)o.remove()};
  o.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();o.remove()}else if(e.key==="Enter"&&e.target.id==="sphnn"){e.preventDefault();add()}},true);
  q("#sphx").onclick=()=>o.remove();
  const ed=q("#sphedit");if(ed)ed.onclick=()=>{o.remove();sphereModal("edit",sel)};
  const dupe=(nm,except)=>SPHERES.some((s,i)=>i!==except&&spParts(s)[1].trim().toLowerCase()===nm.trim().toLowerCase());
  async function add(){
    const e=(q("#sphne").value.trim()||"🔹").split(/\s+/)[0],n=q("#sphnn").value.trim();
    if(!n){msg("Type a name first.");q("#sphnn").focus();return}
    if(dupe(n,-1)){msg("There's already a sphere called “"+n+"”.");return}
    if(SPHERES.length>=SPH_MAX){msg("That's the limit ("+SPH_MAX+" spheres).");return}
    const full=e+" "+n;SPHERES.push(full);await saveSpheres();
    if(sel&&!filterish){const op=document.createElement("option");op.value=full;op.textContent=full;sel.appendChild(op);sel.value=full;sel.dispatchEvent(new Event("change",{bubbles:true}))}
    toast("Added sphere: "+full);
    if(mode==="edit"){q("#sphrows").innerHTML=rowsHtml();q("#sphnn").value="";q("#sphnn").focus()}else o.remove();
    render();
  }
  q("#sphadd").onclick=add;
  const sv=q("#sphsave");
  if(sv){
    o.addEventListener("click",e=>{const d=e.target.closest&&e.target.closest(".sphd");if(d){const r=d.closest(".sphr");r.classList.toggle("del");r.style.opacity=r.classList.contains("del")?.4:1;r.style.textDecoration=r.classList.contains("del")?"line-through":""}});
    sv.onclick=async()=>{
      const rows=[...o.querySelectorAll("#sphrows .sphr")];const next=[],map=new Map(),gone=new Set();
      for(const r of rows){const i=+r.dataset.i,cur=SPHERES[i];
        if(r.classList.contains("del")&&i>=SPH_BASE){gone.add(cur);continue}
        const e=(r.querySelector(".sphe").value.trim()||"🔹").split(/\s+/)[0],n=r.querySelector(".sphn").value.trim();
        if(!n){msg("Every sphere needs a name.");return}
        const nv=e+" "+n;if(next.some(x=>spParts(x)[1].toLowerCase()===n.toLowerCase())){msg("Two spheres are both called “"+n+"”.");return}
        next.push(nv);if(nv!==cur)map.set(cur,nv)}
      sv.disabled=true;msg("Saving…");
      const items=[];
      S.items.forEach(it=>{const s=it.sphere;if(!s)return;if(gone.has(s)){it.sphere=DEFAULT_SPHERE;items.push(it)}else if(map.has(s)){it.sphere=map.get(s);items.push(it)}});
      items.forEach(it=>{it.updated=Date.now()});
      SPHERES.splice(0,SPHERES.length,...next);
      await saveSpheres();
      await saveItemsBatch(items);
      for(const p of S.props){if(p.item&&p.item.sphere&&(gone.has(p.item.sphere)||map.has(p.item.sphere))){p.item.sphere=gone.has(p.item.sphere)?DEFAULT_SPHERE:map.get(p.item.sphere);save("props",p)}}
      for(const v of S.views){const f=v.filt&&v.filt.sphere;if(f&&(gone.has(f)||map.has(f))){v.filt.sphere=gone.has(f)?"":map.get(f);save("views",v)}}
      S._m=null;o.remove();toast("Spheres saved"+(items.length?" · "+items.length+" item"+(items.length>1?"s":"")+" updated":""));render();
    };
  }
  setTimeout(()=>{const f=q("#sphnn");if(f)f.focus()},30);
}
/* ---------- dashboard: Needs your attention vs Needs review (maintenance sweeps) ---------- */
const MAINT_DEF=()=>({snz:{},ign:{},skip:{},cfg:{},custom:[],declined:{},pace:5,capFmt:true,capEnter:false,calSphere:{},domSphere:{},fitSugs:{},lastFit:"",sphereFixV:0,rv:{last:false,rel:false,ctx:false,type:false},daily:{d:"",n:{},b:{}},enrich:"suggest",lastEnrich:"",gmailGuess:{},gmailTried:{},mine:"suggest",lastMine:"",mined:[],minedSeen:[]});
S.maint=S.maint||MAINT_DEF();
S.dpan={att:true,rev:false};try{const x=JSON.parse(localStorage.getItem("bj_dpan")||"null");if(x)S.dpan={...S.dpan,...x}}catch(e){}
S.dpan.rev=false;/* the review list always starts closed */
try{S.attOff=localStorage.getItem("bj_attoff")==="1"}catch(e){S.attOff=false}
const MN_SNZ=14*864e5;
const mIgn=k=>!!S.maint.ign[k]||(S.maint.skip&&S.maint.skip[k]>Date.now());
const mSnoozed=c=>!!S.maint.snz[c]&&Date.now()-S.maint.snz[c]<MN_SNZ;
async function saveMaint(){S._mm=null;try{await S.db.doc("meta/maint").set({...S.maint,at:Date.now()})}catch(e){}}
async function loadMaint(){try{const d=await S.db.doc("meta/maint").get();if(d.exists){const x=d.data()||{};{const D=MAINT_DEF();S.maint={...D,orgTypeGuess:{},...x,rv:{...D.rv,...(x.rv||{})},daily:x.daily||D.daily};delete S.maint.at}registerCustomSweeps();S._mm=null;if(S.ready)render()}}catch(e){}}
(function w(n){if(S.db){loadMaint();return}if(n<80)setTimeout(()=>w(n+1),500)})(0);
const sphType=s=>/veracross|gordon/i.test(s||"")?"Work":"Personal";
const personTypes=p=>{const t=ptList(p);return t.length?t:guessPtype(p)};
const mLinked=(a,b)=>(a.events||[]).includes(b.id)||(b.events||[]).includes(a.id)||(a.related||[]).includes(b.id)||(b.related||[]).includes(a.id);
const MSTOP=new Set("this that with from have they them then than were been will would could should about after before into over under your their there here what when where which while also just like some more most only very much many such each other another again still back down even well need needs make made going went come came take took want wants call called talk talked meeting meet email text send sent follow check update review plan prepare finish write work week today tomorrow yesterday morning afternoon evening night".split(" "));
const mtok=s=>(String(s||"").toLowerCase().match(/[a-z][a-z'’-]{3,}/g)||[]).filter(w=>!MSTOP.has(w));
/* 1. wrong person (person x sphere matrix) */
function mmFind(){
  const td=today(),pool=V().filter(i=>(i.people||[]).length&&!i.sensitive&&i.date>=addDays(td,-500)),stat={};
  pool.forEach(i=>{const s=i.sphere||DEFAULT_SPHERE,t=sphType(s);(i.people||[]).forEach(id=>{const o=stat[id]=stat[id]||{Work:0,Personal:0,n:0,sph:{}};o[t]++;o.n++;o.sph[s]=(o.sph[s]||0)+1})});
  const rows=[];
  pool.forEach(i=>{const s=i.sphere||DEFAULT_SPHERE,t=sphType(s),o=t==="Work"?"Personal":"Work";
    (i.people||[]).forEach(id=>{const p=S.people.find(x=>x.id===id);if(!p||p.isSelf)return;const key="pm|"+i.id+"|"+id;if(mIgn(key))return;
      const st=stat[id],pt=personTypes(p),sole=pt.length===1?pt[0]:"";
      if(!((sole&&sole!==t)||(st.n>=5&&st[t]/st.n<=.1&&st[o]/st.n>=.85)))return;
      const home=sole||o,fn=p.name.split(/\s+/)[0];
      const alt=S.people.find(x=>x.id!==id&&!x.isSelf&&firstName(x)===firstName(p)&&((personTypes(x).length===1&&personTypes(x)[0]===t)||(stat[x.id]&&stat[x.id][t]>stat[x.id][o])));
      const acts=[];
      if(alt)acts.push({id:"swap",label:"Swap to "+alt.name+(alt.rel?" ("+alt.rel+")":""),cls:"pri",run:async()=>{i.people=[...new Set(i.people.map(x=>x===id?alt.id:x))];await saveItem(i)}});
      acts.push({id:"rm",label:"Remove "+fn,run:async()=>{i.people=i.people.filter(x=>x!==id);await saveItem(i)}});
      rows.push({key,alt:alt?1:0,go:(i.kind==="event"?"event:":"item:")+i.id,title:p.name+" on “"+shortOf(i)+"”",sub:spShort(s)+" "+i.kind+" · "+shortDate(i.date)+" · "+p.name+" usually appears in "+home.toLowerCase()+" items"+(alt?" · did you mean "+alt.name+"?":""),acts})})});
  rows.sort((a,b)=>b.alt-a.alt);
  const mx=Object.entries(stat).filter(([id,o])=>o.n>=3&&Object.keys(o.sph).length>=2&&S.people.some(p=>p.id===id&&!p.isSelf)).sort((a,b)=>Math.min(b[1].Work,b[1].Personal)-Math.min(a[1].Work,a[1].Personal)||b[1].n-a[1].n).slice(0,14);
  const extra=mx.length?`<details style="margin-top:10px"><summary class="mute">Person × sphere matrix (${mx.length} people who span spheres)</summary><table class="mxt"><tr><th>Person</th>${SPHERES.map(s=>`<th title="${esc(s)}">${esc(s.split(" ")[0])}</th>`).join("")}</tr>${mx.map(([id,o])=>`<tr><td>${esc(pname(id))}</td>${SPHERES.map(s=>{const n=o.sph[s]||0,top=Math.max(...Object.values(o.sph));return`<td class="${n&&n<=top*.15?"lo":""}">${n||"·"}</td>`}).join("")}</tr>`).join("")}</table><div class="mute dsm">Red = rare for that person. Counts are tagged items over the last ~16 months.</div></details>`:"";
  return{rows:rows.slice(0,500),extra};
}
/* 2. event times and days */
const WDIX={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
function tmFind(){
  const td=today(),recent=addDays(td,-14),rows=[];
  const TIMED=/\b(lunch|dinner|breakfast|brunch|coffee|meeting|mtg|appointment|appt|call|zoom|interview|dentist|doctor|checkup|class|practice|rehearsal|game|recital|concert|service|flight|haircut|lesson|session|office hours|standup|1:1|sync|check-?in)\b/i;
  const ALLDAY=/\b(birthday|holiday|trip|vacation|visit|conference|retreat|camp|day off|ooo|out of office|anniversary|wedding|funeral|reunion|deadline|due)\b/i;
  dedupeShow(V().filter(i=>i.kind==="event"&&!i.sensitive)).forEach(e=>{
    const c=cleanTitle(e);
    if(!e.time&&!c.time){
      const m=String(e.detail||"").slice(0,400).match(TFIND)||String(e.text||"").match(TFIND),t=m&&normTime(m[1]);
      if(t&&t!=="all day"){const key="tm|"+e.id+"|text";if(!mIgn(key))rows.push({key,go:"event:"+e.id,title:"“"+shortOf(e)+"” · "+shortDate(e.date),sub:"The text mentions "+t+" but the event has no time.",acts:[{id:"set",label:"Set time to "+t,cls:"pri",run:async()=>{e.time=t;await saveItem(e)}}]});return}
      if(e.date>=recent&&TIMED.test(c.t||"")&&!ALLDAY.test(c.t||"")&&!e.end&&!["trip","visitor","milestone"].includes(e.etype)){const key="tm|"+e.id+"|none";
        if(!mIgn(key))rows.push({key,go:"event:"+e.id,input:"e.g. 10:00 AM",dl:"No time needed",title:"“"+shortOf(e)+"” · "+shortDate(e.date),sub:"Looks like it has a time, but none is set.",acts:[{id:"set",label:"Set time",cls:"pri",run:async v=>{const t=normRange(v);if(!t||!/\d/.test(t)){toast("Enter a time like 10:00 AM");return false}e.time=t;await saveItem(e)}}]})}
    }
    if(e.date>=addDays(td,-30)){
      const m=String(c.t||"").match(/(?:^|\bon\s+)(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/i);
      if(m){const ix=WDIX[m[1].toLowerCase()],d0=pd(e.date);if(d0.getDay()!==ix){let off=0;for(let k=-3;k<=3;k++){const d=new Date(d0);d.setDate(d.getDate()+k);if(d.getDay()===ix){off=k;break}}
        const nd=addDays(e.date,off),key="tm|"+e.id+"|day";
        if(!mIgn(key))rows.push({key,go:"event:"+e.id,dl:"Date is right",title:"“"+shortOf(e)+"” · "+longDate(e.date),sub:"The title says "+m[1]+", but the day is a "+WDL[d0.getDay()]+".",acts:[{id:"mv",label:"Move to "+longDate(nd),cls:"pri",run:async()=>{e.date=nd;await saveItem(e)}}]})}}
    }
  });
  return{rows:rows.sort((a,b)=>a.key.localeCompare(b.key)).slice(0,500)};
}
/* 3. related items */
async function linkItems(a,b){
  const ev=a.kind==="event"&&b.kind!=="event"?a:b.kind==="event"&&a.kind!=="event"?b:null;
  if(ev){const o=ev===a?b:a;o.events=[...new Set([...(o.events||[]),ev.id])];await saveItem(o)}
  else{a.related=[...new Set([...(a.related||[]),b.id])];b.related=[...new Set([...(b.related||[]),a.id])];await saveItem(a);await saveItem(b)}
}
function lkFind(){
  const td=today(),lo=addDays(td,-120),pool=V().filter(i=>!i.sensitive&&i.date>=lo),info=new Map(),df={};
  pool.forEach(i=>{const tt=new Set(mtok(cleanTitle(i).t||i.text)),dt=new Set(mtok((i.detail||"").slice(0,600)));info.set(i.id,{tt,dt,pp:new Set(i.people||[])});new Set([...tt,...dt]).forEach(w=>df[w]=(df[w]||0)+1)});
  const idx=new Map();pool.forEach(i=>{const f=info.get(i.id);new Set([...f.tt,...f.dt]).forEach(w=>{if(df[w]<=12){if(!idx.has(w))idx.set(w,[]);idx.get(w).push(i)}})});
  const sc=new Map();
  idx.forEach((arr,w)=>{for(let a=0;a<arr.length;a++)for(let b=a+1;b<arr.length;b++){const x=arr[a],y=arr[b];if(x.kind==="event"&&y.kind==="event")continue;const k=x.id<y.id?x.id+"|"+y.id:y.id+"|"+x.id;sc.set(k,(sc.get(k)||0)+(info.get(x.id).tt.has(w)&&info.get(y.id).tt.has(w)?2:1))}});
  const out=[];
  sc.forEach((s,k)=>{if(s<4)return;const[ia,ib]=k.split("|"),a=itemById(ia),b=itemById(ib);if(!a||!b||mLinked(a,b)||sameEv(a.text,b.text))return;
    const key="lk|"+k;if(mIgn(key))return;const fa=info.get(ia),fb=info.get(ib);
    const sp=[...fa.pp].filter(p=>fb.pp.has(p)).length,gap=Math.abs((pd(a.date)-pd(b.date))/864e5);
    let t=s+sp*2+(gap<=3?2:gap<=14?1:0);const ev=a.kind==="event"||b.kind==="event";
    if(t<(ev&&gap<=3?6:8))return;
    const sh=[...new Set([...fa.tt,...fa.dt])].filter(w=>fb.tt.has(w)||fb.dt.has(w)).slice(0,4);
    out.push({t,key,a,b,sh,sp})});
  out.sort((x,y)=>y.t-x.t);
  const lab=i=>({event:"Event",task:"Task",note:"Note"})[i.kind]+" “"+shortOf(i).slice(0,48)+"” ("+shortDate(i.date)+")";
  return{rows:out.slice(0,500).map(o=>{
    const ev=o.a.kind==="event"?o.a:o.b.kind==="event"?o.b:null,nt=ev?(ev===o.a?o.b:o.a):null,note2=(o.a.kind==="note"&&o.b.kind==="note");
    const noteIsAbout=ev&&nt&&nt.kind==="note"&&Math.abs((pd(nt.date)-pd(ev.date))/864e5)<=3;
    const acts=[];let plan;
    if(noteIsAbout){plan="Proposal: move the text of the note into the event's description, then delete the note. It looks like a record of, or notes about, that event.";
      acts.push({id:"fold",label:"Move Note into Event, Delete Note",cls:"pri",run:()=>foldNoteIntoEvent(nt,ev)});acts.push({id:"link",label:"Just Link Them",run:()=>linkItems(o.a,o.b)})}
    else if(note2){plan="Proposal: merge the later note into the earlier one and delete the later one, or just link them. They look like parts of the same topic.";
      const [first,later]=(o.a.date||"")<=(o.b.date||"")?[o.a,o.b]:[o.b,o.a];
      acts.push({id:"link",label:"Link Them",cls:"pri",run:()=>linkItems(o.a,o.b)});acts.push({id:"merge",label:"Merge into the Earlier Note",run:()=>foldNoteIntoNote(later,first)})}
    else{plan="Proposal: link them so each shows on the other's page.";acts.push({id:"link",label:"Link Them",cls:"pri",run:()=>linkItems(o.a,o.b)})}
    return{key:o.key,compare:[o.a.id,o.b.id],title:lab(o.a)+"  ↔  "+lab(o.b),sub:plan+" Shared: "+o.sh.join(", ")+(o.sp?" · same "+(o.sp>1?"people":"person"):""),acts,dl:"Not related"}})};
}
/* ---------- merge or link two tasks ----------
   Drag a task onto another (desktop), or use Merge or Link With… in a task's … menu (phone and keyboard). Either way a sheet
   offers Link or Merge; Merge shows the merged task to edit before anything changes. The task dropped ON is kept; the
   other is archived, and Undo restores both (docs/DESIGN.md › Merging and linking). */
const DRAGOK=window.matchMedia&&matchMedia("(pointer:fine)").matches;
/* What makes something draggable. A mouse gets the browser's own drag (draggable); a touch screen gets data-tdrag, which the
   hold-then-move code below turns into the same drag events, so every drop target works by touch too. Touch screens never get
   draggable itself, because iOS would start its own drag and cancel the touch. */
const DRAGA=DRAGOK?' draggable="true"':' data-tdrag="1"';
function unlinkPair(a,b){for(const[x,y]of[[a,b],[b,a]]){x.events=(x.events||[]).filter(i=>i!==y.id);x.related=(x.related||[]).filter(i=>i!==y.id)}}
async function linkTasks(a,b){const was=mLinked(a,b);await linkItems(a,b);
  toastUndo("Linked.",async()=>{if(!was){unlinkPair(a,b);await saveItem(a);await saveItem(b)}})}
function mergeProposal(keep,others){
  others=[].concat(others);const all=[keep,...others],t=x=>String(x.text||"").trim(),ka=t(keep).toLowerCase();
  const ds=[...new Set(all.map(x=>(x.detail||"").trim()).filter(Boolean))],open=all.filter(isOpen),pool=open.length?open:all;
  let title=t(keep);others.forEach(o=>{const ko=t(o).toLowerCase();if(ko!==ka&&ko.includes(ka)&&t(o).length>title.length)title=t(o)});
  return{title,detail:ds.join("\n\n"),day:pool.map(tday).filter(Boolean).sort()[0]||tday(keep),
    sphere:keep.sphere||others.map(o=>o.sphere).find(Boolean)||DEFAULT_SPHERE,star:all.some(x=>x.star)}}
async function mergeTasksInto(keep,others,v,o){
  others=[].concat(others);const gone=new Set(others.map(x=>x.id));
  const pointers=S.items.filter(i=>i.id!==keep.id&&!gone.has(i.id)&&(i.related||[]).some(x=>gone.has(x))),touched=[keep,...others,...pointers];
  const snap=touched.map(x=>JSON.parse(JSON.stringify(x)));
  mergeTasks(keep,others);
  if(v.title)keep.text=v.title;keep.detail=v.detail||"";if(v.sphere)keep.sphere=v.sphere;keep.star=!!v.star;if(v.day)reschedule(keep,v.day);
  keep.related=(keep.related||[]).filter(x=>x!==keep.id&&!gone.has(x));
  pointers.forEach(i=>{i.related=[...new Set((i.related||[]).map(x=>gone.has(x)?keep.id:x))].filter(x=>x!==i.id)});
  others.forEach(x=>{x.archivedAt=Date.now();delete S.expanded[x.id];if(S.sel===x.id)S.sel=null});
  for(const i of touched.slice(1)){upsertLocal("items",i);await save("items",i)}
  await saveItem(keep);
  if(!(o&&o.quiet))toastUndo("Merged "+(others.length>1?others.length+" tasks ":"")+"into “"+shortOf(keep).slice(0,40)+"”.",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()});
  return keep}
const JOINABLE=["task","note","event","document"],kindWord=k=>({task:"Task",note:"Note",event:"Event",document:"Document"})[k]||"Item",idate=x=>x.kind==="task"?tday(x):x.date;
const mlRow=x=>`<div class="mlr"><div class="ttl">${esc(x.kind==="event"?cleanTitle(x).t:x.text)}</div><div class="mute dsm">${kindWord(x.kind)} · ${esc(shortDate(idate(x)))} · ${esc(sphName(x.sphere||DEFAULT_SPHERE))}${x.kind==="task"&&!isOpen(x)?" · "+esc(x.status||""):""}</div></div>`;
/* Any two tasks, notes or events can be linked. Two of a kind can be merged; a note dropped on an event can be moved into it. */
function openMergeLink(drag,onto){
  if(!drag||!onto||drag.id===onto.id||!JOINABLE.includes(drag.kind)||!JOINABLE.includes(onto.kind))return;
  const lk=mLinked(drag,onto),same=drag.kind===onto.kind,fold=!same&&[drag.kind,onto.kind].sort().join()==="event,note",kw=kindWord(drag.kind).toLowerCase();
  const second=same?`<button ${lk?'class="pri" ':""}id="ml_merge">Merge…</button>`:fold?`<button ${lk?'class="pri" ':""}id="ml_fold">Move Note into Event</button>`:"";
  const what=same?`Merge combines them into one ${kw}; you see the result before anything changes.`:fold?"Move Note into Event adds the note's text to the event's details and archives the note.":"";
  openModal(`<h3 style="margin-top:0">${second?"Merge or link these?":"Link these?"}</h3>${mlRow(drag)}${mlRow(onto)}
  <p class="mute">${lk?"They are already linked. ":"Link keeps both and shows each on the other's page. "}${what}</p>
  <div class="row">${lk?"":`<button class="pri" id="ml_link">Link Them</button>`}${second}<button id="ml_c">Cancel</button></div>`);
  g("ml_c").onclick=closeModal;
  if(g("ml_link"))g("ml_link").onclick=async()=>{closeModal();await linkTasks(drag,onto)};
  if(g("ml_merge"))g("ml_merge").onclick=()=>drag.kind==="task"?openMergeProposal(drag,onto):openMergeProposalItems(drag,onto);
  if(g("ml_fold"))g("ml_fold").onclick=async()=>{closeModal();const n=drag.kind==="note"?drag:onto,ev=n===drag?onto:drag,snap=[n,ev].map(x=>JSON.parse(JSON.stringify(x)));
    await foldNoteIntoEvent(n,ev);toastUndo("Moved the note into “"+shortOf(ev).slice(0,40)+"”.",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()})}}
/* merging two notes or two events (tasks have their own, above): the one dropped on is kept */
function mergeProposalItems(keep,other){
  const t=x=>String(x.text||"").trim(),ka=t(keep).toLowerCase(),ko=t(other).toLowerCase(),kd=(keep.detail||"").trim(),od=(other.detail||"").trim();
  const detail=keep.kind==="note"?[kd,(od||ko!==ka)?"**"+t(other)+"**"+(od?"\n"+od:""):""].filter(Boolean).join("\n\n"):[...new Set([kd,od].filter(Boolean))].join("\n\n");
  return{title:ko!==ka&&ko.includes(ka)?t(other):t(keep),detail,day:keep.date||other.date||"",time:keep.time||other.time||"",sphere:keep.sphere||other.sphere||DEFAULT_SPHERE}}
async function mergeItemsInto(keep,other,v,o){
  const hit=i=>(i.related||[]).includes(other.id)||(i.events||[]).includes(other.id);
  const pointers=S.items.filter(i=>i.id!==keep.id&&i.id!==other.id&&hit(i)),touched=[keep,other,...pointers],snap=touched.map(x=>JSON.parse(JSON.stringify(x)));
  ["people","events","colls","related"].forEach(f=>keep[f]=[...new Set([...(keep[f]||[]),...(other[f]||[])])].filter(x=>(f!=="related"&&f!=="events")||(x!==keep.id&&x!==other.id)));
  if(v.title)keep.text=v.title;keep.detail=v.detail||"";if(v.sphere)keep.sphere=v.sphere;if(v.day)keep.date=v.day;
  if(keep.kind==="event"&&v.time!==undefined){if(v.time)keep.time=v.time;else delete keep.time}
  pointers.forEach(i=>{const mv=a=>[...new Set((a||[]).map(x=>x===other.id?keep.id:x))];i.related=mv(i.related).filter(x=>x!==i.id);i.events=mv(i.events)});
  other.archivedAt=Date.now();delete S.expanded[other.id];if(S.sel===other.id)S.sel=null;
  for(const i of touched.slice(1)){upsertLocal("items",i);await save("items",i)}
  await saveItem(keep);
  if(!(o&&o.quiet))toastUndo("Merged into “"+shortOf(keep).slice(0,40)+"”.",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()});
  return keep}
/* Merged notes get a title that sums them up, not the first note's title: the sheet opens at once with the plain proposal, the AI
   writes one from all the notes, and it replaces the title only if the owner hasn't typed in it meanwhile. Quiet when the AI is off. */
function aiMergeTitle(L,inputId,statusId){
  const inp=g(inputId),st=g(statusId);if(!inp||!S.sample){if(st)st.remove();return}
  const start=inp.value,body=L.map(x=>"- "+String(x.text||"").trim().slice(0,160)+(x.detail?": "+String(x.detail).replace(/\s+/g," ").slice(0,300):"")).join("\n");
  S.sample.json(`These notes are being merged into one note. Write one short title (3 to 8 words, plain words, sentence case, no quotes or trailing period) that summarizes what they are all about together. Do not just copy the first note's title.\nNotes:\n${body}\nReturn JSON {"title":"the title"}`,{modelTier:"quick"})
    .then(out=>{const t=String(out&&out.title||"").trim().replace(/^["“]+|["”.]+$/g,"").slice(0,80),cur=g(inputId);if(t&&cur&&cur.value===start)cur.value=t})
    .catch(()=>{}).then(()=>{const s=g(statusId);if(s)s.remove()})}
const aiTitleLbl=(L,sid)=>S.sample&&L[0]&&L[0].kind==="note"?` <span id="${sid}" class="mute dsm">writing…</span>`:"";
function openMergeProposalItems(drag,onto){
  const keep=onto,other=drag,p=mergeProposalItems(keep,other),kw=kindWord(keep.kind),ev=keep.kind==="event";
  openModal(`<h3 style="margin-top:0">Merged ${kw.toLowerCase()}</h3>
  <p class="mute">Proposal: “${esc(shortOf(other).slice(0,60))}” is folded into “${esc(shortOf(keep).slice(0,60))}”. Change anything before you confirm.</p>
  <div class="f"><label for="mi_t">Title${aiTitleLbl([keep,other],"mi_ai")}</label><input id="mi_t" value="${esc(p.title)}">
  ${ev?`<label for="mi_tm">Time</label><input id="mi_tm" value="${esc(p.time)}" placeholder="e.g. 7:00 PM">`:""}
  <label for="mi_d">Details</label><textarea id="mi_d" style="min-height:90px">${esc(p.detail)}</textarea>
  <label for="mi_day">Day</label><input type="date" id="mi_day" value="${esc(p.day)}">
  <label for="mi_s">Sphere</label><select id="mi_s">${sphereOpts(p.sphere)}</select></div>
  <p class="mute dsm">People, collections, links and linked events from both are kept. The other ${kw.toLowerCase()} goes to Archived; Undo brings it back.</p>
  <div class="row"><button class="pri" id="mi_ok">Merge ${kw}s</button><button id="mi_back">Back</button><button id="mi_c">Cancel</button></div>`);
  g("mi_c").onclick=closeModal;g("mi_back").onclick=()=>openMergeLink(drag,onto);if(keep.kind==="note")aiMergeTitle([keep,other],"mi_t","mi_ai");
  g("mi_ok").onclick=async()=>{const v={title:g("mi_t").value.trim(),detail:g("mi_d").value.trim(),day:g("mi_day").value,sphere:g("mi_s").value};if(ev)v.time=g("mi_tm").value.trim();
    if(!v.title){toast("A "+kw.toLowerCase()+" needs a title.");return}closeModal();await mergeItemsInto(keep,other,v)}}
function openMergeProposal(drag,onto){
  let keep=onto,other=drag;if(isOpen(drag)&&!isOpen(onto)){keep=drag;other=onto}
  openMergeSheet(keep,[other],()=>openMergeLink(drag,onto))}
function openMergeSheet(keep,others,back){
  const p=mergeProposal(keep,others),names=others.map(o=>"“"+esc(shortOf(o).slice(0,50))+"”").join(", ");
  openModal(`<h3 style="margin-top:0">Merged task</h3>
  <p class="mute">Proposal: ${names} ${others.length>1?"are":"is"} folded into “${esc(shortOf(keep).slice(0,60))}”. Change anything before you confirm.</p>
  <div class="f"><label for="mp_t">Title</label><input id="mp_t" value="${esc(p.title)}">
  <label for="mp_d">Details</label><textarea id="mp_d" style="min-height:70px">${esc(p.detail)}</textarea>
  <label for="mp_day">Day</label><input type="date" id="mp_day" value="${esc(p.day)}">
  <label for="mp_s">Sphere</label><select id="mp_s">${sphereOpts(p.sphere)}</select>
  <label>Priority</label><label><input type="checkbox" id="mp_p" ${p.star?"checked":""}> High priority</label></div>
  <p class="mute dsm">People, events, collections, links and history from ${others.length>1?"all of them":"both"} are kept. The ${others.length>1?"other tasks go":"other task goes"} to Archived; Undo brings ${others.length>1?"them":"it"} back.</p>
  <div class="row"><button class="pri" id="mp_ok">Merge Tasks</button>${back?`<button id="mp_back">Back</button>`:""}<button id="mp_c">Cancel</button></div>`);
  g("mp_c").onclick=closeModal;if(back)g("mp_back").onclick=back;
  g("mp_ok").onclick=async()=>{const v={title:g("mp_t").value.trim(),detail:g("mp_d").value.trim(),day:g("mp_day").value,sphere:g("mp_s").value,star:g("mp_p").checked};
    if(!v.title){toast("A task needs a title.");return}closeModal();S.tsel=null;await mergeTasksInto(keep,others,v)}}
function openMergePick(it){
  openModal(`<h3 style="margin-top:0">Merge or link with…</h3><p class="mute">Pick the task, note or event to merge or link “${esc(shortOf(it).slice(0,60))}” with.</p><input id="mpk_q" placeholder="Search tasks, notes and events" autocomplete="off" style="width:100%"><div id="mpk_l" class="mpk"></div><div class="row"><button id="mpk_c">Cancel</button></div>`);
  const mine=wtok(it.text),sc=x=>[...wtok(x.text)].filter(w=>mine.has(w)).length+(x.kind===it.kind?50:0);
  const paint=()=>{const q=g("mpk_q").value.trim().toLowerCase();
    const l=V().filter(i=>JOINABLE.includes(i.kind)&&i.id!==it.id&&!i.sensitive&&(i.kind!=="task"||isOpen(i))&&(!q||String(i.text).toLowerCase().includes(q))).sort((a,b)=>sc(b)-sc(a)||String(idate(b)).localeCompare(String(idate(a)))).slice(0,12);
    g("mpk_l").innerHTML=l.length?l.map(i=>`<button data-id="${esc(i.id)}"><span>${esc(i.kind==="event"?cleanTitle(i).t:i.text)}</span> <span class="mute dsm">${kindWord(i.kind)} · ${esc(shortDate(idate(i)))}</span></button>`).join(""):`<p class="mute">Nothing matches.</p>`};
  g("mpk_q").oninput=paint;paint();g("mpk_c").onclick=closeModal;
  g("mpk_l").onclick=e=>{const b=e.target.closest("button[data-id]"),o=b&&itemById(b.dataset.id);if(o)openMergeLink(it,o)};g("mpk_q").focus()}
/* ---------- select items, then act on all of them ----------
   More (…) › Select Tasks (task lists, Today) or Select Items (Notes, collection and person pages) turns each row's lead into a
   selection box; a sticky bar (like the Inbox's) acts on the selection. S.tsel = {on, ids, key}. Every action offers Undo.
   Task-only actions (Done, Move, priority, list, Drop) show only when every selected item is a task. */
const tselOk=()=>["list","daily","coll","person","tag"].includes(S.view);
const tselOn=()=>!!(S.tsel&&S.tsel.on&&tselOk());
const tselTasksOnly=()=>S.view==="daily"||(S.view==="list"&&S.arg!=="notes"&&S.arg!=="documents");
const tselWord=()=>tselTasksOnly()?"Tasks":S.view==="list"&&S.arg==="notes"?"Notes":S.view==="list"&&S.arg==="documents"?"Documents":"Items";
const tselRowOk=it=>!it.sensitive&&(it.kind==="task"||!tselTasksOnly());
const tselItems=()=>Object.keys((S.tsel&&S.tsel.ids)||{}).map(itemById).filter(i=>i&&JOINABLE.includes(i.kind)&&!i.archivedAt);
function tselShown(){if(S.view==="daily")return((S.tsel&&S.tsel.shown)||[]).map(itemById).filter(i=>i&&i.kind==="task"&&!i.sensitive);const k=S.tsel&&S.tsel.key;return k?applyFilters(S.base[k]||[],k).filter(tselRowOk):[]}
function tselToggle(id){const s=S.tsel.ids;if(s[id])delete s[id];else s[id]=true;paintContent()}
function tselBar(key){S.tsel.key=key;const L=tselItems(),n=L.length,sh=tselShown(),all=sh.length&&sh.every(i=>S.tsel.ids[i.id]),tasks=n&&L.every(i=>i.kind==="task");
  const mi2=(v,l,a,x)=>`<button data-act="tbulk" data-v="${v}"${a!=null?` data-a="${esc(a)}"`:""}${x||""} role="menuitem">${l}</button>`;
  const menu=(label,body)=>`<span class="mwrap"><button class="lnk" data-act="imenu" aria-haspopup="menu">${label} ▾</button><div class="menu imenu" role="menu">${body}</div></span>`;
  const inColl=(S.view==="coll"||S.view==="tag")&&tagCat().byId.has(S.arg)&&!(tagCat().byId.get(S.arg).legacy||{}).sphere?S.arg:null,word=tasks?"Tasks":"Items";
  return`<div class="panel bulkbar tselbar" style="padding:var(--s2) var(--s3)"><div class="row"><label><input type="checkbox" data-act="tsall" ${all?"checked":""}> Select all</label><span class="mute">${n?n+" selected":sh.length+" shown"}</span><span class="sp"></span>${n?menu("More",(tasks?mi2("done","Done")+`<hr>`+mi2("move","Move to Today",today())+mi2("move","Move to Tomorrow",addDays(today(),1))+mi2("move","Move to Next Week",addDays(weekStart(today()),7))+`<button data-act="tbulkday" role="menuitem">Move to a Day…</button><hr>`:"")
      +(tasks?mi2("star","Make Priority")+mi2("unstar","Remove Priority")+`<hr>`+mi2("list","Next Action","next")+mi2("list","Waiting For","waiting")+mi2("list","Someday","someday")+`<hr>`:"")
      +mi2("pin",L.every(i=>pinOf("item",i.id))?"Unpin from Sidebar":"Pin to Sidebar")+mi2("addcoll","Add to Collection…")+(inColl?mi2("rmcoll","Remove from “"+esc((tagCat().byId.get(inColl)||{}).name||cname(inColl))+"”",inColl):"")+`<hr>`
      +SPHERES.map(s=>mi2("sphere","Sphere: "+esc(sphName(s)),s)).join("")+`<hr>`+mi2("link","Link Selected")+mi2("merge","Merge Selected…")+`<hr>`
      +JOINABLE.filter(k=>!L.every(i=>i.kind===k)).map(k=>mi2("convert","Convert to "+kindWord(k),k)).join("")+`<hr>`
      +(tasks?mi2("drop","Drop",null,' class="red"'):"")+mi2("archive","Archive",null,' class="red"')+mi2("delete","Delete",null,' class="red"')):""}<button class="lnk" data-act="tselect">Cancel</button></div></div>`}
/* Add to Collection: pick one (or name a new one); every selected item is filed in it */
function openCollPick(onPick){
  openModal(`<h3 style="margin-top:0">Add to collection</h3><input id="cpa_q" placeholder="Search or name a new collection" autocomplete="off" style="width:100%"><div id="cpa_l" class="mpk"></div><div class="row"><button id="cpa_c">Cancel</button></div>`);
  const st=collStats(),paint=()=>{const q=g("cpa_q").value.trim(),ql=q.toLowerCase(),l=S.colls.filter(c=>!ql||c.name.toLowerCase().includes(ql)).sort((a,b)=>(st.get(b.id)||{n:0}).n-(st.get(a.id)||{n:0}).n).slice(0,12);
    g("cpa_l").innerHTML=l.map(c=>`<button data-id="${esc(c.id)}"><span>${esc(c.name)}</span> <span class="mute dsm">${esc(collMix(st.get(c.id))||"Empty")}</span></button>`).join("")
      +(q&&!S.colls.some(c=>c.name.toLowerCase()===ql)?`<button data-new="1"><span>New collection “${esc(q)}”</span></button>`:"")||`<p class="mute">No collections yet. Type a name to start one.</p>`};
  g("cpa_q").oninput=paint;paint();g("cpa_c").onclick=closeModal;
  g("cpa_l").onclick=async e=>{const b=e.target.closest("button");if(!b)return;let id=b.dataset.id,made=null;
    if(b.dataset.new){const nm=g("cpa_q").value.trim();if(!nm)return;const c={id:uid("c"),name:nm,created:Date.now()};upsertLocal("colls",c);await save("colls",c);id=c.id;made=c.id}
    closeModal();await onPick(id,made)};g("cpa_q").focus()}
/* merging several notes, or several events: the first (oldest) is kept, the rest fold into it, one Undo for all */
function openMergeItemsMany(L){
  const keep=L.slice().sort((a,b)=>(a.created||0)-(b.created||0))[0],others=L.filter(x=>x!==keep),kw=kindWord(keep.kind),ev=keep.kind==="event";
  let acc={...keep},p=null;for(const o of others){p=mergeProposalItems(acc,o);acc={...acc,text:p.title,detail:p.detail,date:p.day,time:p.time,sphere:p.sphere}}
  openModal(`<h3 style="margin-top:0">Merged ${kw.toLowerCase()}</h3>
  <p class="mute">Proposal: ${others.map(o=>"“"+esc(shortOf(o).slice(0,50))+"”").join(", ")} ${others.length>1?"are":"is"} folded into “${esc(shortOf(keep).slice(0,60))}”. Change anything before you confirm.</p>
  <div class="f"><label for="mm_t">Title${aiTitleLbl(L,"mm_ai")}</label><input id="mm_t" value="${esc(p.title)}">${ev?`<label for="mm_tm">Time</label><input id="mm_tm" value="${esc(p.time)}" placeholder="e.g. 7:00 PM">`:""}
  <label for="mm_d">Details</label><textarea id="mm_d" style="min-height:90px">${esc(p.detail)}</textarea>
  <label for="mm_day">Day</label><input type="date" id="mm_day" value="${esc(p.day)}"><label for="mm_s">Sphere</label><select id="mm_s">${sphereOpts(p.sphere)}</select></div>
  <p class="mute dsm">People, collections, links and linked events from all of them are kept. The others go to Archived; Undo brings them back.</p>
  <div class="row"><button class="pri" id="mm_ok">Merge ${kw}s</button><button id="mm_c">Cancel</button></div>`);
  g("mm_c").onclick=closeModal;if(keep.kind==="note")aiMergeTitle(L,"mm_t","mm_ai");
  g("mm_ok").onclick=async()=>{const v={title:g("mm_t").value.trim(),detail:g("mm_d").value.trim(),day:g("mm_day").value,sphere:g("mm_s").value};if(ev)v.time=g("mm_tm").value.trim();
    if(!v.title){toast("A "+kw.toLowerCase()+" needs a title.");return}closeModal();
    const gone=new Set(others.map(o=>o.id)),snap=[keep,...others,...S.items.filter(i=>!gone.has(i.id)&&i.id!==keep.id&&((i.related||[]).some(x=>gone.has(x))||(i.events||[]).some(x=>gone.has(x))))].map(x=>JSON.parse(JSON.stringify(x)));
    for(const o of others)await mergeItemsInto(keep,o,v,{quiet:true});if(S.tsel)S.tsel.ids={};
    toastUndo("Merged "+others.length+" into “"+shortOf(keep).slice(0,40)+"”.",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()})}}
async function tselPersist(L){const t=Date.now();L.forEach(i=>{i.updated=t;upsertLocal("items",i)});await saveItemsBatch(L);render()}
function openBulkDay(L0){const n=(L0||tselItems()).length;if(!n)return;
  openModal(`<h3 style="margin-top:0">Move ${n} task${n>1?"s":""}</h3><div class="f"><label for="bm_d">To day</label><input type="date" id="bm_d" value="${addDays(today(),1)}"></div><div class="row"><button class="pri" id="bm_go">Move</button><button id="bm_c">Cancel</button></div>`);
  g("bm_c").onclick=closeModal;g("bm_go").onclick=()=>{const d=g("bm_d").value;if(!d)return;closeModal();if(L0)bulkOn(L0,"move",d);else tselBulk("move",d)}}
/* run a selection action on given items (the row menu), without touching the selection the person made */
async function bulkOn(L,v,arg){const prev=S.tsel;S.tsel={on:false,ids:Object.fromEntries(L.map(i=>[i.id,true])),key:prev&&prev.key};
  try{await tselBulk(v,arg)}finally{if(prev&&prev.on){S.tsel=prev;paintContent()}}}
/* convert items to another kind (src/convert.ts): fields only the old kind uses are put aside, and come back if the item is
   converted back; a task becomes a note or event on its due day, and a past note or event becomes a task on today. One Undo. */
async function convertItems(L,to){L=L.filter(i=>i&&JOINABLE.includes(i.kind)&&i.kind!==to);if(!L.length)return;
  const snap=L.map(x=>JSON.parse(JSON.stringify(x))),w=kindWord(to).toLowerCase();
  L.forEach(i=>{window.tabulaConvert.convertItem(i,to,today());if(to==="event")fixTime(i)});await tselPersist(L);
  toastUndo((L.length===1?"“"+shortOf(L[0]).slice(0,40)+"” is now a"+(to==="event"?"n ":" ")+w:L.length+" items are now "+w+"s")+".",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()})}
async function tselBulk(v,arg){
  const L=tselItems(),n=L.length;if(!n)return;const tasks=L.every(i=>i.kind==="task"),w=tasks?"task":"item";
  if((v==="link"||v==="merge")&&n<2){toast("Select at least two "+w+"s.");return}
  if(v==="merge"){const kinds=new Set(L.map(i=>i.kind));if(kinds.size>1){toast("Merge works on one kind at a time: tasks, notes or events. Link Selected joins different kinds.",6000);return}
    if(tasks){const keep=L.filter(isOpen).sort((a,b)=>(a.created||0)-(b.created||0))[0]||L[0];openMergeSheet(keep,L.filter(x=>x!==keep))}else openMergeItemsMany(L);return}
  if(v==="link"&&n>12){toast("Link up to 12 "+w+"s at a time.");return}
  if(v==="convert"){await convertItems(L,arg);S.tsel.ids={};paintContent();return}
  if(v==="pin"){await pinMany(L.map(i=>["item",i.id]));return}
  if(v==="addcoll"){openCollPick(async(cid,made)=>{const snap=L.map(x=>JSON.parse(JSON.stringify(x)));S._tc=null;L.forEach(i=>tagApply(i,TG.fileTag(i,cid,tagCat())));await tselPersist(L);S.tsel.ids={};
    toastUndo(n+" "+w+(n>1?"s":"")+" added to “"+cname(cid)+"”.",async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}if(made){S.colls=S.colls.filter(c=>c.id!==made);await del("colls",made)}render()});paintContent()});return}
  if(v==="delete"&&!await ask("Delete "+n+" "+w+(n>1?"s":"")+"? Archived › Deleted can restore "+(n>1?"them":"it")+" for 30 days.","Delete"))return;
  const pl=n+" "+w+(n===1?"":"s"),snap=L.map(x=>JSON.parse(JSON.stringify(x)));
  let msg,undo=async()=>{for(const s of snap){upsertLocal("items",s);await save("items",s)}render()};
  if(!tasks&&["done","move","star","unstar","list","drop"].includes(v))return;
  if(v==="done"){S.spawned=S.spawned||{};L.forEach(i=>{i.status="done";i.doneAt=localIso()});await tselPersist(L);
    for(const i of L)if(i.recur&&!S.spawned[i.id]){try{S.spawned[i.id]=await spawnRecurring(i)}catch(e){}}
    msg=pl+" done";undo=async()=>{for(const i of L)await reopenTask(i)}}
  else if(v==="move"){L.forEach(i=>{reschedule(i,arg);i.status="open"});await tselPersist(L);msg=pl+" moved to "+shortDate(arg)}
  else if(v==="star"||v==="unstar"){L.forEach(i=>{i.star=v==="star"});await tselPersist(L);msg=pl+(v==="star"?" marked as priority":" no longer priority")}
  else if(v==="sphere"){L.forEach(i=>{i.sphere=arg});await tselPersist(L);msg=pl+" in "+sphName(arg)}
  else if(v==="list"){L.forEach(i=>setList(i,arg));await tselPersist(L);msg=pl+" on "+({next:"Next actions",waiting:"Waiting for",someday:"Someday"})[arg]}
  else if(v==="drop"){L.forEach(i=>{i.status="dropped";i.droppedOn=today()});await tselPersist(L);msg=pl+" dropped"}
  else if(v==="archive"){L.forEach(i=>{i.archivedAt=Date.now();delete S.expanded[i.id];if(S.sel===i.id)S.sel=null});await tselPersist(L);msg=pl+" archived (kept 30 days)"}
  else if(v==="link"){L.forEach(a=>L.forEach(b=>{if(a!==b)a.related=[...new Set([...(a.related||[]),b.id])]}));await tselPersist(L);msg=pl+" linked to each other"}
  else if(v==="rmcoll"){const c=tagCat();L.forEach(i=>tagApply(i,TG.unfileTag(i,arg,c)));await tselPersist(L);msg=pl+" removed from “"+((c.byId.get(arg)||{}).name||cname(arg))+"”"}
  else if(v==="delete"){const ids=new Set(L.map(i=>i.id));S.items=S.items.filter(i=>!ids.has(i.id));S._m=null;if(ids.has(S.sel))S.sel=null;for(const i of L)await del("items",i.id);render();msg=pl+" deleted"}
  else return;
  S.tsel.ids={};toastUndo(msg+".",undo);paintContent()}
document.addEventListener("click",e=>{if(!tselOn())return;const r=e.target.closest&&e.target.closest("#content .it.selrow");if(!r||e.target.closest("a,.menu"))return;
  e.preventDefault();e.stopPropagation();tselToggle(r.dataset.id)},true);
async function foldNoteIntoEvent(n,ev){const add=((n.detail||"").trim()||String(n.text||"").trim());if(add&&!(ev.detail||"").includes(add))ev.detail=((ev.detail||"")+((ev.detail||"").trim()?"\n\n":"")+add).trim();
  ev.people=[...new Set([...(ev.people||[]),...(n.people||[])])];await saveItem(ev);await archiveEnt("items",n)}
async function foldNoteIntoNote(later,first){const add=((later.detail||"").trim()||String(later.text||"").trim());first.detail=((first.detail||"")+((first.detail||"").trim()?"\n\n":"")+"**"+cleanTitle(later).t+"**\n"+add).trim();
  first.people=[...new Set([...(first.people||[]),...(later.people||[])])];await saveItem(first);await archiveEnt("items",later)}
/* 4. names that look like people but aren't in People */
function npFind(){
  const lo=addDays(today(),-240),cnt={},known=new Set();
  S.people.forEach(p=>{[p.name,...(p.akas||[]),...nicksOf(p)].forEach(n=>n&&known.add(String(n).toLowerCase()));String(p.name).split(/\s+/).forEach(w=>known.add(w.toLowerCase()))});
  V().filter(i=>!i.sensitive&&i.date>=lo&&(i.kind==="task"||i.kind==="event")).forEach(i=>{const t=String(cleanTitle(i).t||i.text);for(const m of t.matchAll(/\b(?:w\/|with)\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})?)/g)){const nm=m[1].trim(),f=nm.split(" ")[0];if(NAMESKIP.test(f)||known.has(nm.toLowerCase())||known.has(f.toLowerCase()))continue;(cnt[nm]=cnt[nm]||[]).push(i)}});
  const rows=Object.entries(cnt).filter(([,a])=>a.length>=2).sort((a,b)=>b[1].length-a[1].length).slice(0,30).map(([nm,a])=>({key:"np|"+nm.toLowerCase(),title:nm,sub:"“with "+nm+"” appears on "+a.length+" items, e.g. “"+shortOf(a[0]).slice(0,50)+"”",dl:"Not a person",
    acts:[{id:"add",label:"Add as a person",cls:"pri",run:async()=>{const p={id:slug(nm)+"-"+Math.random().toString(36).slice(2,5),name:nm,area:"Unsorted",areaGuess:true,created:Date.now()};upsertLocal("people",p);await save("people",p);for(const i of a){i.people=[...new Set([...(i.people||[]),p.id])];upsertLocal("items",i);await save("items",i)}toast(nm+" added to People and tagged on "+a.length+" items. Add their full name and relationship.")}}]})).filter(r=>!mIgn(r.key));
  return{rows};
}
/* 5. people with key info present but other details missing */
function pdFind(){
  const n={};V().forEach(i=>(i.people||[]).forEach(p=>n[p]=(n[p]||0)+1));
  const rows=[];
  S.people.forEach(p=>{if(p.isSelf||(n[p.id]||0)<3)return;if(String(p.name).trim().split(/\s+/).length<2||!(p.rel||relList(p).length))return;
    const work=personTypes(p).includes("Work"),miss=[];if(!p.email)miss.push("email");if(!p.phone)miss.push("phone");if(work&&!p.company)miss.push("company");if(work&&!p.role)miss.push("role");
    const key="pd|"+p.id;if(!miss.length||mIgn(key))return;rows.push({key,n:n[p.id],go:"person:"+p.id,dl:"Skip",title:p.name,sub:"Missing "+miss.join(", ")+" · on "+n[p.id]+" items",acts:[]})});
  return{rows:rows.sort((a,b)=>b.n-a.n).slice(0,500)};
}
const MAINT={
 pm:{em:"🧑‍🤝‍🧑",title:"Possible wrong person",sub:"A tagged person doesn't usually fit this sphere (work vs personal).",intro:"Each person has a work or personal “home” from their area, relationship and history. These items tag someone outside it, often two people who share a first name.",run:mmFind},
 tm:{em:"🕐",title:"Event times and days",sub:"Missing times, or a title that disagrees with the day.",intro:"Only recent and upcoming events are checked for a missing time. Older events are flagged only when their own text mentions a time. Nothing changes until you press a button.",run:tmFind},
 lk:{em:"🔗",title:"Items that look related",sub:"Notes, tasks and events sharing people and rare words.",intro:"Linking attaches a note or task to an event, or two items to each other. Skip pairs that only look alike.",run:lkFind},
 np:{em:"🆕",title:"Names not in People yet",sub:"Names after “with” that appear on several items.",intro:"Adding creates a person and tags them on those items. You'll then need their full name and relationship.",run:npFind},
 mn:{em:"",title:"Found in your data: people, organizations and links",sub:"Names, organizations over time, new people, links and collections the AI noticed.",intro:"The AI reads a few of your tasks, notes, events, people, organizations and collections each day. Nothing is added until you press Add this; it never guesses.",run:mnFind,bulk:false,scan:true},
 ty:{em:"",title:"Organizations without a type",sub:"School, business, nonprofit, church…",intro:"The type helps group organizations and read their history. The AI can guess; you confirm each one.",run:tyFind,bulk:true,guessTypes:true},
 rs:{em:"",title:"Items made from a note, without its details",sub:"Events and tasks created from a note that have no description.",intro:"The AI copies what the note says about each item onto it. The same information then appears in both places, on purpose.",run:rsFind,bulk:true},
 sf:{em:"",title:"Tasks that fit now, or have slipped",sub:"Parked tasks that match this week or a month, and tasks that keep getting moved.",intro:"The AI looks at your Someday and later tasks against what is coming up in the next two weeks. It also offers to move tasks you have pushed three or more times to next month or Someday. You confirm each move; this week means the calendar week.",run:fitFind,fitReview:true},
 pg:{em:"",title:"People: details found in Google Contacts",sub:"Email, phone, organization or role is in your contacts but not on the person.",intro:"Only names that match exactly one contact are offered. Adding fills empty fields only and never overwrites. If the email address suggests work or personal, that is set as a guess you can confirm in people review.",run:gFind,bulk:true},
 pd:{em:"🪪",title:"People missing contact details",sub:"Full name and relationship are set; email, phone, company or role aren't.",intro:"Lower priority. These people already have a full name and relationship.",run:pdFind}
};
/* ---------- more sweeps ---------- */
const PEOPLE_KEY=p=>!String(p.name).trim().includes(" ")||!relList(p).length;
function pcFind(){
  const rows=cuQueue().filter(p=>!PEOPLE_KEY(p)).map(p=>({key:"pc|"+p.id,n:0,go:"person:"+p.id,dl:"Skip",title:p.name,sub:"Still to confirm: "+cuNeeds(p).filter(x=>!/full name|relationship/.test(x)).join(", "),acts:[]})).filter(r=>!mIgn(r.key));
  return{rows:rows.slice(0,500)};
}
function xrFind(){
  const td=today(),lo=addDays(td,-180),hi=addDays(td,120),evs=dedupeShow(V().filter(e=>e.kind==="event"&&!e.sensitive&&e.date>=lo&&e.date<=hi)).map(e=>({e,t:shortOf(e).toLowerCase().trim()})).filter(x=>x.t.length>=10&&x.t.includes(" "));
  const its=V().filter(i=>i.kind!=="event"&&!i.sensitive&&i.date>=lo&&i.date<=hi&&(i.detail||"").length>10),out=[];
  its.forEach(i=>{const tx=((i.text||"")+" "+(i.detail||"")).toLowerCase();evs.forEach(({e,t})=>{if(out.length>200||!tx.includes(t)||mLinked(i,e))return;const key="xr|"+i.id+"|"+e.id;if(mIgn(key))return;
    out.push({key,go:"item:"+i.id,title:"“"+shortOf(i).slice(0,50)+"” mentions “"+shortOf(e)+"”",sub:({note:"Note",task:"Task"})[i.kind]+" · "+shortDate(i.date)+" · event on "+shortDate(e.date),acts:[{id:"link",label:"Link to event",cls:"pri",run:()=>linkItems(i,e)}],dl:"Not related"})})});
  return{rows:out.slice(0,500)};
}
function sdFind(){
  const lo=addDays(today(),-90);
  const rows=V().filter(i=>i.kind==="task"&&i.list==="someday"&&(i.status||"open")==="open"&&i.date<lo&&!mIgn("sd|"+i.id)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,500).map(i=>({key:"sd|"+i.id,go:"item:"+i.id,dl:"Keep",title:"“"+shortOf(i).slice(0,70)+"”",sub:"Parked as Someday since "+shortDate(i.date),acts:[{id:"next",label:"Move to Next",cls:"pri",run:async()=>{setList(i,"next");await saveItem(i)}},{id:"drop",label:"Drop",run:async()=>{i.status="dropped";await saveItem(i)}}]}));
  return{rows};
}
function onFind(){
  const lo=addDays(today(),-365);
  const rows=V().filter(i=>i.kind==="note"&&!i.sensitive&&i.date>=lo&&String(i.detail||"").trim().length>0&&!(i.people||[]).length&&!(i.events||[]).length&&!(i.colls||[]).length&&!mIgn("on|"+i.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,500).map(i=>({key:"on|"+i.id,go:"item:"+i.id,dl:"Fine as is",title:"“"+shortOf(i).slice(0,70)+"”",sub:"Note · "+shortDate(i.date)+" · not linked to a person, event or collection",acts:[]}));
  return{rows};
}
/* a title that is the whole text: the text moves into the body (ahead of anything already there) and the AI writes a short
   descriptive title; with no AI, the first short sentence or first words (src/titles.ts). Tasks and events too (owner, 2026-12-05). */
async function retitleNote(i){const full=String(i.text||"");let t="";
  const what=i.kind==="task"?"task (start with its verb)":i.kind==="event"?"event (name the occasion)":"note (name its topic; for several topics, \"Note about A, B and C\")";
  if(S.sample){try{const r=await S.sample("Write a short descriptive title, 2 to 8 words and at most 60 characters, for this "+what+". Reply with the title only, no quotes.\n\n"+full+(String(i.detail||"").trim()?"\n\n"+String(i.detail).slice(0,1500):""),{modelTier:"quick"});t=(r.text||"").trim().replace(/^["“]|["”]$/g,"").slice(0,80)}catch(e){}}
  const st=TT.splitTitle(full,i.detail,t);if(!st.changed)return;i.text=st.text;i.detail=st.detail;await saveItem(i)}
function otFind(){
  const KW={note:"Note",task:"Task",event:"Event"};
  const rows=V().filter(i=>KW[i.kind]&&!i.sensitive&&TT.needsTitle(i.text)&&!mIgn("ot|"+i.id)).sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,500).map(i=>({key:"ot|"+i.id,go:"item:"+i.id,dl:"Leave it",title:"“"+String(i.text).slice(0,90)+(String(i.text).length>90?"…":"")+"”",sub:KW[i.kind]+" · "+shortDate(i.date)+" · the whole text is in the title. Proposal: move it into the "+(i.kind==="note"?"note":"description")+" and give it a short title.",acts:[{id:"retitle",label:"Move into Body, Add Short Title",cls:"pri",run:()=>retitleNote(i)}]}));
  return{rows};
}
function imFind(){
  const rows=S.imgs.filter(m=>!m.desc&&!/profile photo/i.test(m.src||"")&&!mIgn("im|"+m.id)).sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,500).map(m=>({key:"im|"+m.id,img:imgSrc(m),input:"Describe it",dl:"No description needed",title:m.name||m.src||"Image",sub:"Added "+(m.at?String(m.at).slice(0,10):"")+" · no description"+((m.people||[]).length?"":" or people tagged"),acts:[{id:"desc",label:"Save description",cls:"pri",run:async v=>{if(!String(v).trim()){toast("Type a short description first");return false}m.desc=String(v).trim();upsertLocal("imgs",m);await save("imgs",m)}}]}));
  return{rows};
}
function ptFind(){
  const td=today(),lo=addDays(td,-180),last={},n={};
  V().forEach(i=>(i.people||[]).forEach(p=>{n[p]=(n[p]||0)+1;if(i.date<=td&&(!last[p]||i.date>last[p]))last[p]=i.date}));
  const rows=S.people.filter(p=>!p.isSelf&&p.kind!=="group"&&(n[p.id]||0)>=5&&last[p.id]&&last[p.id]<lo&&!mIgn("pt|"+p.id)).sort((a,b)=>last[a.id].localeCompare(last[b.id])).slice(0,500).map(p=>({key:"pt|"+p.id,go:"person:"+p.id,dl:"Fine",title:p.name,sub:"Last in your log "+shortDate(last[p.id])+" · "+n[p.id]+" items in all",acts:[]}));
  return{rows};
}
function sxFind(){
  /* each row says why (the words and the sentence around them), takes yes or no and an optional reason, and teaches TS.learnFrom.
     Items an older version hid by itself ("flagged automatically") come back here to confirm. */
  const auto=i=>i.sensitive===true&&!i.sensSet&&/flagged automatically/.test(i.sensWhy||"");
  const learn=(f,yes,why)=>{if(f){S.maint.sensLearn=TS.learnFrom(S.maint.sensLearn,f,yes,why,Date.now())}};
  const rows=V().filter(i=>!i.sensSet&&!mIgn("sx|"+i.id)&&(auto(i)||(i.sensitive===undefined&&sensFind(i)))).slice(0,500).map(i=>{const f=sensFind(i),was=auto(i);
    const why=f?TS.rationale(f):String(i.sensWhy||"").replace(/^the text /,"").replace(/ \(flagged automatically\)/,"");
    const no=async r=>{learn(f,false,r);if(was){i.sensitive=false;i.sensSet=true;delete i.sensWhy;await saveItem(i)}};
    return{key:"sx|"+i.id,go:"item:"+i.id,dl:"No, Not Sensitive",no,input:"Why?",title:"“"+String(cleanTitle(i).t||i.text||"").slice(0,70)+"”",
      sub:({event:"Event",task:"Task",note:"Note",document:"Document"})[i.kind]+" · "+shortDate(i.date)+(was?" · hidden automatically, never asked":"")+" · "+why+(f?": "+f.snippet:""),
      acts:[{id:"mark",label:was?"Yes, Keep Sensitive":"Yes, Mark Sensitive",cls:"pri",run:async r=>{learn(f,true,r);await saveMaint();i.sensitive=true;i.sensSet=true;i.sensWhy=String(r||"").trim()||"it "+why;await saveItem(i)}}]}});
  return{rows};
}
function mgFind(){
  const rows=V().filter(e=>e.kind==="event"&&e.mainGuess&&!e.main&&!mIgn("mg|"+e.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,500).map(e=>({key:"mg|"+e.id,go:"event:"+e.id,dl:"Decide later",title:"“"+shortOf(e)+"” · "+shortDate(e.date),sub:"Guessed as a main event for the day.",acts:[{id:"ok",label:"Make main",cls:"pri",run:async()=>{e.main=true;e.mainGuess=false;delete e.mainNo;await saveItem(e)}},{id:"no",label:"Not main",run:async()=>{e.main=false;e.mainGuess=false;e.mainNo=true;await saveItem(e)}}]}));
  return{rows};
}
Object.assign(MAINT,{
 pc:{em:"👥",title:"People: other details to confirm",sub:"Full name and relationship are set; how you know them or Work/Personal isn't confirmed.",intro:"Opens the people cleanup page. Full name and relationship are handled under Needs your attention.",run:pcFind},
 xr:{em:"🔎",title:"Notes that mention an event",sub:"A note or task names an event but isn't linked to it.",intro:"Linking attaches the note or task to that event so it shows with it. Or update the event's own notes by hand from Open.",run:xrFind},
 sd:{em:"💭",title:"Someday items gone stale",sub:"Parked 90+ days ago.",intro:"Move it back to Next, drop it, or keep it.",run:sdFind},
 on:{em:"🏝️",title:"Notes not linked to anything",sub:"Has text but no person, event or collection.",intro:"Link a person, an event or a collection from Open so these can be found later.",run:onFind},
 ot:{em:"",title:"Titles that hold the whole text",sub:"A task, event or note whose title is a long passage.",intro:"Moving the text into the body and giving it a short descriptive title keeps it readable in lists. Nothing is lost.",run:otFind,bulk:true},
 im:{em:"🖼️",title:"Images with no description",sub:"Add a line so they can be found.",intro:"Type a short description and save. Nothing else changes.",run:imFind},
 pt:{em:"💤",title:"People not seen in a while",sub:"Regulars with nothing logged in 6+ months.",intro:"Maybe time to reach out, or they simply drifted. Open a person to see their history.",run:ptFind},
 sx:{em:"🔒",title:"Possibly sensitive",sub:"The text mentions health, money, faith or a conflict.",intro:"Each row says which words suggested it. Yes hides the item's text and images from lists until you open it. Add a reason if you like: a No stops those words being suggested again.",run:sxFind},
 mg:{em:"✨",title:"Main-event guesses to confirm",sub:"Guessed from the month; not yet decided.",intro:"Make main, or say it isn't. A \"not main\" is never guessed again.",run:mgFind}
});
MAINT.tm.tier="time";
/* ---------- sweeps as data: custom sweeps, cadence, retiring, suggestions ---------- */
const CADENCE=[[0,"Every visit"],[7,"Weekly"],[14,"Every 2 weeks"],[30,"Monthly"]];
const sweepCfg=id=>(S.maint.cfg[id]=S.maint.cfg[id]||{state:"active",cadence:0,opened:0,dismissed:0,acted:0,ignored:0});
function dailyRec(){if(S.maint.daily.d!==today())S.maint.daily={d:today(),n:{},b:{}};return S.maint.daily}
function sweepPace(id){if(MAINT[id]&&MAINT[id].tier==="time")return 0;const c=S.maint.cfg[id];return c&&c.pace!==undefined&&c.pace!==null?c.pace:(S.maint.pace===undefined?5:S.maint.pace)}
function sweepQuota(id){const p=sweepPace(id);if(p===0)return Infinity;if(p<0)return 0;const d=dailyRec();return Math.max(0,p+(d.b[id]||0)-(d.n[id]||0))}
function sweepStat(id,k){const c=sweepCfg(id);c[k]=(c[k]||0)+1;if(k==="acted"||k==="dismissed"){const d=dailyRec();d.n[id]=(d.n[id]||0)+1}saveMaint()}
const sweepActive=id=>{const c=S.maint.cfg[id];if(!c)return true;if(c.state==="retired")return false;if(c.cadence&&c.lastReviewed&&Date.now()-c.lastReviewed<c.cadence*864e5)return false;return true};
function customFind(c){const f=c.filter||{},lo=f.olderDays?addDays(today(),-f.olderDays):null;
  const rows=V().filter(i=>i.kind===f.kind&&!i.archivedAt&&(i.kind!=="task"||(i.status||"open")==="open")&&(!f.list||(i.list||"next")===f.list)&&(!lo||(i.date||"")<lo)&&(!f.noPeople||!(i.people||[]).length)&&(!f.noColl||!(i.colls||[]).length)&&!mIgn("cx|"+c.id+"|"+i.id)).sort((a,b)=>(a.date||"").localeCompare(b.date||"")).slice(0,500).map(i=>{
    const acts=[];
    if(i.kind==="task"){acts.push({id:"done",label:"Done",cls:"pri",run:async()=>{i.status="done";i.doneAt=localIso();await saveItem(i)}},{id:"tom",label:"Tomorrow",run:async()=>{i.due=addDays(today(),1);if(i.list==="someday")setList(i,"next");await saveItem(i)}},{id:"drop",label:"Drop",run:async()=>{i.status="dropped";i.droppedOn=today();await saveItem(i)}})}
    if(i.kind==="note"&&(i.people||[]).length){const pp=S.people.find(x=>x.id===i.people[0]);if(pp)acts.push({id:"fold",label:"Add to "+pp.name.split(" ")[0]+"'s notes, remove note",cls:"pri",run:async()=>{const t=cleanTitle(i).t+(i.detail?": "+String(i.detail).replace(/\s+/g," ").slice(0,300):"");pp.context=((pp.context||"")+(pp.context?"\n":"")+t).slice(0,1500);await save("people",pp);await archiveEnt("items",i)}})}
    acts.push({id:"coll",label:"File in collection…",run:async()=>{const n=await askText("Collection name (new or existing):","");if(!n||!n.trim())return false;const nm=n.trim();const id=await ensureEntity("colls",nm);i.colls=[...new Set([...(i.colls||[]),id])];await saveItem(i)}});
    return{key:"cx|"+c.id+"|"+i.id,itemId:i.id,go:"item:"+i.id,dl:"Keep",title:"“"+shortOf(i).slice(0,70)+"”",sub:({task:"Task",note:"Note",event:"Event"})[i.kind]+" · "+shortDate(i.date),acts}});
  return{rows}}
const orgCollExists=n=>S.colls.some(x=>x.name.toLowerCase()===n.toLowerCase());
function registerCustomSweeps(){Object.keys(MAINT).filter(k=>k.startsWith("x:")).forEach(k=>delete MAINT[k]);
  (S.maint.custom||[]).forEach(c=>{MAINT["x:"+c.id]={em:"",title:c.title,sub:c.why||"Your own sweep.",intro:c.why||"A sweep you set up.",run:()=>customFind(c),custom:true}})}
const SWEEP_IDEAS=[
 {id:"idea-waiting",title:"Waiting-for older than 3 weeks",why:"These have been waiting a while. Chase, close or drop them.",filter:{kind:"task",list:"waiting",olderDays:21},min:3},
 {id:"idea-undated",title:"Open tasks older than 2 months",why:"Open for 60+ days. Still wanted?",filter:{kind:"task",olderDays:60},min:8},
 {id:"idea-loose-notes",title:"Notes with no person or collection",why:"File these, fold them into a person's notes, or leave them.",filter:{kind:"note",olderDays:30,noPeople:true,noColl:true},min:15}];
function sweepSuggestions(){if(!S.ready)return[];const out=[];
  SWEEP_IDEAS.forEach(d=>{if(S.maint.declined[d.id]||(S.maint.custom||[]).some(c=>c.id===d.id))return;const n=customFind({id:d.id,filter:d.filter}).rows.length;if(n>=d.min)out.push({type:"new",id:d.id,title:d.title,why:d.why,n,filter:d.filter})});
  Object.keys(S.maint.cfg).forEach(id=>{const c=S.maint.cfg[id];if(c.state==="retired"||S.maint.declined["retire|"+id]||!MAINT[id])return;
    if((c.ignored>=3&&!c.opened)||(c.dismissed>=12&&!c.acted&&c.opened>=2))out.push({type:"retire",id,title:MAINT[id].title,why:c.ignored>=3&&!c.opened?"You've hidden this "+c.ignored+" times without opening it.":"You've kept "+c.dismissed+" items without acting on any."})});
  return out}
function pageSweeps(){
  const R=maintRun(),sg=sweepSuggestions(),ids=Object.keys(MAINT).filter(k=>k!=="pc");
  const PACES=[["5","5 a day"],["10","10 a day"],["20","20 a day"],["0","All at once"],["-1","Only when I open Sweeps"]],rv=rvOpt();
  const autoList=S.people.filter(p=>p.gAuto&&Date.now()-p.gAuto.at<30*864e5).sort((a,b)=>b.gAuto.at-a.gAuto.at).slice(0,15);
  let pre=`<div class="panel"><h2>How reviews reach you</h2>
   <div class="setrow"><div class="setl"><label for="sw_pace">Maintenance reviews, by default</label><p class="mute dsm">Time-sensitive items (overdue, due dates, today's calendar and mail) always show. Data upkeep (people details, links, notes) is spread over days at this pace. Each sweep below can have its own pace.</p></div><select id="sw_pace" data-act="swpace" data-id="">${PACES.map(([v,l])=>`<option value="${v}" ${String(S.maint.pace===undefined?5:S.maint.pace)===v?"selected":""}>${l}</option>`).join("")}</select></div>
   <div class="setrow"><div class="setl"><label for="sw_mine">Scan my data for people, organizations and links</label><p class="mute dsm">The AI reads a few records a day (tasks, notes, events, people, organizations, collections) for names, organizations over time, new people, links and collections. It only suggests.</p></div><select id="sw_mine" data-act="swmine">${[["off","Off"],["suggest","Suggest in review"]].map(([v,l])=>`<option value="${v}" ${(S.maint.mine||"suggest")===v?"selected":""}>${l}</option>`).join("")}</select></div>
   <div class="setrow"><div class="setl"><label for="sw_enr">Fill in people's details from Google</label><p class="mute dsm">Runs quietly once a day. Automatic fills only empty fields, and only for names that match one contact exactly. You can undo any of it below.</p></div><select id="sw_enr" data-act="swenrich">${[["off","Off"],["suggest","Suggest in review"],["auto","Fill in automatically"]].map(([v,l])=>`<option value="${v}" ${(S.maint.enrich||"suggest")===v?"selected":""}>${l}</option>`).join("")}</select></div>
   <div class="setrow setcol"><div class="setl"><b>People review checks</b><p class="mute dsm">A first name is always needed. Tick anything else you want asked about.</p></div><div class="ckrow">${[["last","Last name"],["rel","Relationship"],["ctx","How I know them"],["type","Work or personal"]].map(([k,l])=>`<label><input type="checkbox" data-act="swrv" data-k="${k}" ${rv[k]?"checked":""}> ${l}</label>`).join("")}</div></div>
   ${autoList.length?`<div class="setrow setcol"><b>Filled in automatically</b>${autoList.map(p=>`<div class="row" style="margin:4px 0"><span>${esc(dispName(p))}</span><span class="mute dsm">${esc(p.gAuto.fields.join(", "))}</span><span class="sp"></span><button data-act="gundo" data-id="${esc(p.id)}">Undo</button></div>`).join("")}</div>`:""}</div>`;
  let h=pre+`<p class="mute" style="margin:0 0 8px">Sweeps are regular looks at one kind of data. Retire the ones you don't care about, set how often each comes back, or add your own. The app suggests new ones when something goes stale, and asks before retiring one you ignore.</p>`;
  if(sg.length)h+=`<div class="panel"><h2>Suggestions <span class="c">${sg.length}</span></h2>`+sg.map(x=>x.type==="new"?`<div class="row" style="margin:var(--s2) 0"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b><div class="mute">${x.n} item${x.n===1?"":"s"} match now. ${esc(x.why)}</div></div><button data-act="swon" data-id="${esc(x.id)}">Add This Sweep</button><button data-act="swno" data-id="${esc(x.id)}">No Thanks</button></div>`:`<div class="row" style="margin:var(--s2) 0"><div style="flex:1;min-width:0"><b>Still care about “${esc(x.title)}”?</b><div class="mute">${esc(x.why)}</div></div><button data-act="swretire" data-id="${esc(x.id)}">Retire It</button><button data-act="swkeep" data-id="${esc(x.id)}">Keep It</button></div>`).join("")+`</div>`;
  h+=`<div class="panel"><h2>Your sweeps <span class="c">${ids.length}</span></h2>`+ids.map(id=>{const M=MAINT[id],c=S.maint.cfg[id]||{},ret=c.state==="retired",n=(R[id]&&R[id].rows&&R[id].rows.length)||0;
    return`<div class="row swr${ret?" off":""}"><div class="swt"><b>${esc(M.title)}</b>${ret?` <span class="chip mu">retired</span>`:""}<div class="mute dsm">${esc(M.sub)} · ${n} waiting${c.lastReviewed?" · last reviewed "+esc(shortDate(ymd(new Date(c.lastReviewed)))):""}</div></div>
      <select data-act="swpace" data-id="${esc(id)}" aria-label="Pace" ${M.tier==="time"?"disabled":""}>${M.tier==="time"?`<option>Always shown</option>`:`<option value="" ${c.pace===undefined||c.pace===null?"selected":""}>Default pace</option>${PACES.map(([v,l])=>`<option value="${v}" ${String(c.pace)===v?"selected":""}>${l}</option>`).join("")}`}</select>
      <select data-act="swcad" data-id="${esc(id)}" aria-label="How often">${CADENCE.map(([v,l])=>`<option value="${v}" ${(c.cadence||0)===v?"selected":""}>${l}</option>`).join("")}</select>
      ${ret?`<button class="lnk" data-act="swrestore" data-id="${esc(id)}">Restore</button>`:`<button data-act="mrev" data-all="1" data-c="${esc(id)}">Review</button><button class="lnk" data-act="swretire" data-id="${esc(id)}">Retire</button>`}${M.custom?`<button class="lnk" data-act="swdel" data-id="${esc(id.slice(2))}">Delete</button>`:""}</div>`}).join("")+`</div>`;
  h+=`<div class="panel"><h2>New sweep</h2><div class="row" style="flex-wrap:wrap;gap:var(--s2)"><input id="sw_t" placeholder="Name, e.g. Old reading notes" style="flex:1;min-width:180px"><select id="sw_k"><option value="task">Tasks</option><option value="note">Notes</option><option value="event">Events</option></select><select id="sw_a"><option value="0">Any age</option><option value="30">Older than a month</option><option value="90">Older than 3 months</option><option value="365">Older than a year</option></select><label><input type="checkbox" id="sw_p"> With no person</label><label><input type="checkbox" id="sw_c"> With no collection</label><button class="pri" data-act="swnew">Create</button></div></div>`;
  return h}
function maintRun(){const now=Date.now();if(S._mm&&now-S._mm.t<30000)return S._mm.r;const r={};Object.keys(MAINT).forEach(k=>{try{r[k]=MAINT[k].run()}catch(e){r[k]={rows:[],err:k+": "+(e&&e.message||e)}}});S._mm={t:now,r};return r}
function maintCats(){
  if(!S.ready)return[];
  const R=maintRun(),L=[],dc=dupCount(),stale=V().filter(i=>isOpen(i)&&(carriedN(i)-(i.carryAck||0))>=3).length,dyn=S.colls.filter(c=>c.dynamic&&(!c.lastRun||Date.now()-c.lastRun>30*864e5)).length;
  const add=k=>{const tot=(R[k]&&R[k].rows.length)||0;if(!tot||!sweepActive(k))return;const q=sweepQuota(k);if(q<=0)return;const n=Math.min(tot,q);L.push({id:k,em:MAINT[k].em,title:MAINT[k].title,sub:MAINT[k].sub+(n<tot?" · "+n+" today, "+tot+" waiting":""),n,...(k==="pc"?{go:"cleanup"}:{mrev:k})})};
  add("pm");add("tm");
  if(dc)L.push({id:"dupes",em:"🧹",title:"Duplicates to merge",sub:"Same item logged more than once.",n:dc,act:"dupes"});
  add("lk");add("mg");add("np");add("mn");add("ty");add("rs");add("sf");add("pg");add("sx");add("im");add("ot");add("on");add("sd");add("pt");add("pd");Object.keys(MAINT).filter(k=>k.startsWith("x:")).forEach(add);const bad=Object.values(R).filter(x=>x.err);if(bad.length)L.push({id:"err",err:1,em:"⚠️",title:bad.length+" check"+(bad.length>1?"s":"")+" failed to run",sub:bad.map(x=>x.err).join(" | ").slice(0,200),n:bad.length});
  if(stale)L.push({id:"stale",em:"🔁",title:"Migrated 3+ times",sub:"Do it, park it as Someday, or drop it.",n:stale,act:"triage",k:"stale"});
  if(dyn)L.push({id:"colls",em:"✨",title:"Collections to refresh",sub:"Dynamic collections not swept in 30+ days.",n:dyn,go:"colls"});
  L.sort((a,b)=>((MAINT[b.id]&&MAINT[b.id].tier==="time")?1:0)-((MAINT[a.id]&&MAINT[a.id].tier==="time")?1:0));
  return L;
}
function revRow(c){if(c.err)return`<div class="nrow"><div class="nmid"><b>${esc(c.title)}</b><div class="mute" style="white-space:normal">${esc(c.sub)}</div></div></div>`;const tgt=c.go?`data-go="${esc(c.go)}"`:c.mrev?`data-act="mrev" data-c="${c.mrev}"`:`data-act="${c.act}"${c.k?` data-k="${c.k}"`:""}`;
  return`<div class="nrow"><div class="nmid"><b>${esc(c.title)}</b><div class="mute">${esc(c.sub)}</div></div><span class="nnum">${c.n}</span><button ${tgt}>Review</button><button class="lnk" data-act="mign" data-c="${c.id}" title="Hide this for 14 days">Ignore</button></div>`}
function attStrip(d,nProps,countOnly){
  /* one quiet banner instead of two panels (docs/DESIGN.md: summary before detail); closed until the Review button opens it */
  d=d||today();if(!countOnly&&!S.attOpen)return"";
  const att=attentionItems().filter(x=>!(x.act==="setup"&&!x.daily)&&x.act!=="dupes"&&!(x.act==="triage"&&x.k==="stale")&&x.go!=="colls");
  const all=maintCats(),rev=all.filter(c=>!mSnoozed(c.id)),snz=all.length-rev.length,o=S.dpan;
  const chip=x=>`<button class="att-i${x.hot?" hot":""}" ${x.go?`data-go="${esc(x.go)}"`:`data-act="${x.act}"${x.d?` data-d="${x.d}"`:""}${x.k?` data-k="${x.k}"`:""}`} title="${esc(x.sub||"")}">${x.n!=null?`<b>${x.n}</b>`:""}${esc(x.title)}</button>`;
  const bits=att.map(chip);
  if(nProps)bits.push(`<button class="att-i" data-go="review"><b>${nProps}</b>Proposed</button>`);
  if(rev.length)bits.push(`<button class="att-i${o.rev?" on":""}" data-act="dpan" data-k="rev" aria-expanded="${!!o.rev}"><b>${rev.length}</b>To review</button>`);
  if(countOnly)return att.reduce((n,x)=>n+(x.n!=null?x.n:1),0)+(nProps||0)+rev.length;
  const label=V().some(i=>i.date===d)?"Review "+(d===today()?"Today":shortDate(d)):"Set Up "+(d===today()?"Today":shortDate(d));
  return`<div class="att${bits.length?"":" calm"}"><div class="att-l">${bits.length?bits.join(""):`<span class="mute">Nothing needs you right now.</span>`}</div><button data-act="setup" data-d="${d}">${label}</button></div>`
   +(o.rev&&rev.length?`<div class="panel att-rev">${rev.map(revRow).join("")}${snz?`<div class="mute dsm" style="margin-top:var(--s2)">${snz} hidden for now · <button class="lnk" data-act="mrestore">Show</button></div>`:""}</div>`:"");
}
async function aiSuggestColls(id,res,box){const rows=res.rows.filter(r=>r.itemId).slice(0,25);const btn=box.querySelector("#mai");if(btn){btn.disabled=true;btn.textContent="Thinking…"}
  try{const list=rows.map(r=>{const it=S.items.find(x=>x.id===r.itemId);return r.key+"|"+(it?(it.text+" "+String(it.detail||"").slice(0,120)).replace(/\s+/g," "):r.title)}).join("\n");
    const out=await S.sample.json(`Suggest a collection for each planner item below. Existing collections: ${JSON.stringify(S.colls.map(c=>c.name))}. Prefer an existing collection; propose a new short name only when several items clearly share a theme; leave empty when unsure. Items (key|text):\n${list}\nReturn JSON {"picks":[{"key":"the key","collection":"name or empty"}]}`,{modelTier:"quick"});
    let n=0;(out&&out.picks||[]).forEach(pk=>{const r=S._mf[pk.key];const nm=String(pk.collection||"").trim();if(!r||!nm)return;r.aipick=nm;const tr=[...box.querySelectorAll(".trr")].find(t=>t.querySelector('[data-mk="'+pk.key+'"]'));if(tr){const ta=tr.querySelector(".tra");if(ta&&!ta.querySelector('[data-ma="aifile"]')){ta.insertAdjacentHTML("afterbegin",`<button data-mk="${esc(pk.key)}" data-ma="aifile" class="pri">File in ${esc(nm)}</button>`);n++}}});
    toast(n?"Suggested "+n+". Confirm the ones you agree with.":"No confident suggestions.",3500)}catch(e){toast("The AI couldn't suggest right now.")}
  if(btn){btn.disabled=false;btn.textContent="Suggest collections"}}
function openMaint(id,full){
  const M=MAINT[id];if(!M)return;S._mm=null;const res=maintRun()[id]||{rows:[]};const quota=full?Infinity:sweepQuota(id),shownRows=res.rows.slice(0,Math.min(40,quota));sweepStat(id,"opened");S._mf={};res.rows.forEach(r=>S._mf[r.key]=r);
  const row=r=>`<div class="trr">${r.img?`<img src="${esc(r.img)}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;margin-right:10px;flex:none">`:""}<div class="trt"><b>${esc(r.title)}</b><div class="mute dsm">${esc(r.sub)}</div></div><div class="tra">${r.input?`<input data-mi placeholder="${esc(r.input)}" style="width:110px">`:""}${r.acts.map(a=>`<button data-mk="${esc(r.key)}" data-ma="${a.id}" class="${a.cls||""}">${esc(a.label)}</button>`).join("")}${r.compare?`<button class="lnk" data-mk="${esc(r.key)}" data-ma="compare">Compare</button>`:""}${r.go&&!r.compare?`<button class="lnk" data-mk="${esc(r.key)}" data-ma="open">Open</button>`:""}<button class="lnk" data-mk="${esc(r.key)}" data-ma="dismiss">${esc(r.dl||"Not an issue")}</button></div></div>`;
  openModal(`<h3 style="margin-top:0">${esc(M.title)} <span class="mute" id="mcnt">${res.rows.length}</span></h3><p class="mute" style="margin:0 0 8px">${esc(M.intro)}</p><div id="mrl" style="max-height:58vh;overflow:auto">${shownRows.map(row).join("")||"<p>All clear. 🎉</p>"}${res.rows.length>shownRows.length?`<p class="mute dsm">Showing ${quota<40&&!full?"today's ":"the first "}${shownRows.length} of ${res.rows.length}. The rest come later. ${full?"":`<button class="lnk" id="mmore">Show 5 More Today</button>`}</p>`:""}</div>${res.extra||""}<div class="row" style="margin-top:10px">${M.scan&&S.sample?`<button id="mscan" title="Read more of your records now">Scan More Records</button>`:""}${shownRows.length>1?`<button id="mskip" title="Hide these for 30 days; they come back later">Skip These for 30 Days</button>`:""}${M.guessTypes&&S.sample?`<button id="mgt">Guess Types with AI</button>`:""}${M.fitReview&&S.sample?`<button id="mfit">Review with AI</button>`:""}${M.bulk&&res.rows.filter(r=>r.acts[0]).length>1?`<button id="mbulk" title="Do the first action for every row">${esc(res.rows.find(r=>r.acts[0]).acts[0].label.replace(/: .*/,""))} for all ${res.rows.filter(r=>r.acts[0]).length}</button>`:""}${S.sample&&res.rows.some(r=>r.itemId)?`<button id="mai" title="Ask the AI to guess a collection for each item; you confirm each one">Suggest Collections</button>`:""}<span class="sp"></span><button class="pri" id="mclose">Close</button></div>`);
  const box=document.getElementById("mbox");
  box.onclick=async e=>{
    if(e.target.id==="mclose"){sweepCfg(id).lastReviewed=Date.now();saveMaint();closeModal();render();return}
    if(e.target.id==="mscan"){e.target.disabled=true;e.target.textContent="Reading…";const n=await mineNotes(15);toast(n?"Found "+n+" suggestion"+(n===1?"":"s")+".":"Nothing new found.");openMaint(id,full);return}
    if(e.target.id==="mmore"){const d=dailyRec();d.b[id]=(d.b[id]||0)+5;saveMaint();openMaint(id,false);return}
    if(e.target.id==="mskip"){for(const r of shownRows)S.maint.skip[r.key]=Date.now()+30*864e5;sweepStat(id,"dismissed");S._mm=null;closeModal();render();toast("Skipped "+shownRows.length+". They come back in 30 days.");return}
    if(e.target.id==="mai"){aiSuggestColls(id,res,box);return}
    if(e.target.id==="mfit"){e.target.disabled=true;e.target.textContent="Thinking…";let n=0;try{n=await reviewFit(25)}catch(x){}toast(n?"Found "+n+" suggestion"+(n===1?"":"s")+".":"Nothing needs to move.");openMaint(id,full);return}
    if(e.target.id==="mgt"){e.target.disabled=true;e.target.textContent="Thinking…";let n=0;try{n=await guessOrgTypes()}catch(x){}toast(n?"Guessed "+n+". Confirm the ones you agree with.":"No confident guesses.");openMaint(id,full);return}
    if(e.target.id==="mbulk"){const rows=res.rows.filter(r=>r.acts[0]);if(!await ask("Apply the suggestion to all "+rows.length+"? This can take a minute.","Do it all"))return;e.target.disabled=true;let n=0;for(const r of rows){try{await r.acts[0].run("");n++;e.target.textContent="Done "+n+" of "+rows.length+"…"}catch(x){}}sweepStat(id,"acted");S._mm=null;closeModal();render();toast(n+" done.");return}
    const b=e.target.closest&&e.target.closest("button[data-ma]");if(!b)return;if(b.dataset.ma==="open2"){closeModal();location.hash="#item:"+b.dataset.go;return}const r=S._mf[b.dataset.mk];if(!r)return;const ma=b.dataset.ma;
    if(ma==="compare"){const tr=b.closest(".trr"),ex=tr.nextElementSibling;if(ex&&ex.classList.contains("cmpx")){ex.remove();return}
      const card=i=>i?`<div style="flex:1;min-width:0"><div class="mute dsm">${esc(({event:"Event",task:"Task",note:"Note"})[i.kind])} · ${esc(shortDate(i.date))}${(i.people||[]).length?" · "+esc(i.people.map(pname).join(", ")):""}</div><b>${esc(cleanTitle(i).t)}</b><div style="white-space:pre-wrap;max-height:200px;overflow:auto;margin-top:var(--s1)">${esc(String(i.detail||"(no description)").slice(0,1200))}</div><button class="lnk" data-ma="open2" data-go="${esc(i.id)}">Open this one</button></div>`:"";
      tr.insertAdjacentHTML("afterend",`<div class="cmpx panel" style="display:flex;gap:16px;margin:4px 0">${r.compare.map(id=>card(itemById(id))).join('<div style="width:1px;background:var(--line)"></div>')}</div>`);return}
    if(ma==="open2"){closeModal();location.hash="#item:"+b.dataset.go;return}
    if(ma==="open"){closeModal();location.hash="#"+r.go;return}
    if(ma==="aifile"){const nm=r.aipick;const cid=await ensureEntity("colls",nm);const it2=S.items.find(x=>x.id===r.itemId);if(it2){it2.colls=[...new Set([...(it2.colls||[]),cid])];await saveItem(it2)}S._mm=null}
    else if(ma==="dismiss"){if(r.no){const inp=b.closest(".trr").querySelector("input[data-mi]");await r.no(inp?inp.value:"")}S.maint.ign[r.key]=Date.now();sweepStat(id,"dismissed");await saveMaint()}
    else{const a=r.acts.find(x=>x.id===ma);if(!a)return;const inp=b.closest(".trr").querySelector("input[data-mi]");b.disabled=true;const ok=await a.run(inp?inp.value:"");if(ok===false){b.disabled=false;return}sweepStat(id,"acted");S._mm=null}
    const tr=b.closest(".trr");if(tr)tr.remove();const left=box.querySelectorAll(".trr").length,c=box.querySelector("#mcnt");if(c)c.textContent=left;if(!left)box.querySelector("#mrl").innerHTML="<p>All clear. 🎉</p>";
    render();
  };
}
document.addEventListener("click",async e=>{
  const b=e.target.closest&&e.target.closest("[data-act='dpan'],[data-act='mign'],[data-act='mrestore'],[data-act='mrev']");if(!b)return;
  const a=b.dataset.act;
  if(a==="dpan"){const k=b.dataset.k;S.dpan[k]=!S.dpan[k];try{localStorage.setItem("bj_dpan",JSON.stringify(S.dpan))}catch(_){}paintContent();return}
  if(a==="mign"){S.maint.snz[b.dataset.c]=Date.now();sweepCfg(b.dataset.c).ignored++;await saveMaint();paintContent();toast("Hidden for 14 days");return}
  if(a==="mrestore"){S.maint.snz={};await saveMaint();paintContent();return}
  if(a==="mrev")openMaint(b.dataset.c,b.dataset.all==="1");
});
function mevCell(ds,evs){
  if(!evs.length)return`<span class="mph">—</span>`;
  const o=S.mevOne&&ds in S.mevOne?S.mevOne[ds]:!!S.mevAll,nm=evs.filter(e=>e.main).length,s=evs.length>1?"s":"";
  if(o)return`<button class="mcol on" data-act="mevtog" data-d="${ds}" title="Collapse this day's events">▾ ${evs.length} event${s}</button>`+evs.map(e=>mevChip(e,"all")).join("");
  return`<button class="mcol" data-act="mevtog" data-d="${ds}" title="Show all events for this day">▸ ${evs.length} event${s}${nm?` <span class="mute">· ${nm} main</span>`:""}</button>`;
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-act='mevtog'],[data-act='mevall'],[data-act='yall']");if(!b)return;
  if(b.dataset.act==="yall"){S.yAll=!S.yAll;paintContent();return}
  S.mevOne=S.mevOne||{};
  if(b.dataset.act==="mevall"){S.mevAll=!S.mevAll;S.mevOne={}}
  else{const d=b.dataset.d,cur=d in S.mevOne?S.mevOne[d]:!!S.mevAll;S.mevOne[d]=!cur}
  paintContent();
});
function pageYear(){
  const y=S.arg||String(new Date().getFullYear()),yn=+y,curM=monthOf(today());
  const all=dedupeShow(V().filter(i=>(i.date||"").startsWith(y)));
  const evs=all.filter(i=>i.kind==="event"),tks=all.filter(i=>i.kind==="task"),nts=all.filter(i=>i.kind==="note");
  const mains=evs.filter(e=>e.main).sort((a,b)=>a.date.localeCompare(b.date)),done=tks.filter(i=>i.status==="done");
  const spanY=i=>i.kind==="task"&&i.start&&isOpen(i)?DT.spanDaysIn(i,y+"-01-01",y+"-12-31"):[];
  const openY=V().filter(i=>isOpen(i)&&(String(tday(i)).startsWith(y)||spanY(i).length)).sort((a,b)=>tday(a).localeCompare(tday(b)));
  const byM={};all.forEach(i=>{const k=monthOf(i.date);(byM[k]=byM[k]||[]).push(i)});
  /* an open task with a start date counts in every month from its start to its due, as it shows on each of those days */
  dedupeShow(V().filter(i=>i.kind==="task"&&i.start&&isOpen(i))).forEach(i=>new Set(spanY(i).map(d=>d.slice(0,7))).forEach(k=>{const a=byM[k]=byM[k]||[];if(!a.includes(i))a.push(i)}));
  const maxN=Math.max(1,...Object.values(byM).map(a=>a.length));
  const box=(n,l)=>`<div class="msb"><b>${n}</b><span>${l}</span></div>`,pl=(n,w)=>n+" "+w+(n===1?"":"s");
  let h=`<div class="row"><a href="#year:${yn-1}"><button>‹</button></a><b class="t-head" >${y} Yearly log</b>${String(yn)===today().slice(0,4)?`<span class="chip chip-acc" >This year</span>`:""}<a href="#year:${yn+1}"><button>›</button></a></div>`;
  h+=`<div class="msum">${box(evs.length,"events")}${box(mains.length,"main events")}${box(done.length,"tasks done")}${box(openY.length,"open tasks")}${box(nts.length,"notes")}${box(all.length,"items in all")}</div>`;
  {const apxY=all.filter(i=>i.datePrec==="year"||i.datePrec==="season"||i.datePrec==="month");if(apxY.length)h+=`<div class="panel"><h2>Approximate dates <span class="c">${apxY.length}</span></h2><p class="mute dsm">Logged for the year or a season, not a particular day.</p>${apxY.map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")}</div>`}
  if(!all.length)return h+`<p class="mute">Nothing logged in ${esc(y)} yet.</p>`;
  const card=m=>{const ym=y+"-"+String(m).padStart(2,"0"),a=byM[ym]||[],e=a.filter(i=>i.kind==="event"),t=a.filter(i=>i.kind==="task"),n=a.filter(i=>i.kind==="note"),
      mn=e.filter(x=>x.main).sort((p,q)=>p.date.localeCompare(q.date)),dn=t.filter(i=>i.status==="done").length;
    return`<div class="ymc ${ym===curM?"now":""} ${a.length?"":"emp"}" data-go="month:${ym}"><h3>${MON[m-1]}<span class="mute">${a.length||""}</span></h3><div class="yb"><i style="width:${Math.round(a.length/maxN*100)}%"></i></div>${a.length?`<div class="ym">${pl(e.length,"event")} · ${pl(t.length,"task")}${dn?` (${dn} done)`:""} · ${pl(n.length,"note")}</div>`:`<div class="ym">Nothing logged</div>`}${mn.slice(0,3).map(x=>`<div class="yl" data-go="event:${esc(x.id)}" title="${esc(shortOf(x))}"><span class="mute">${+x.date.slice(8)}</span> ★ ${esc(shortOf(x))}</div>`).join("")}${mn.length>3?`<div class="ym">+${mn.length-3} more main</div>`:""}</div>`};
  h+=yearDays(y);
  h+=`<div class="panel"><h2>🗓️ Year at a glance <span class="sp"></span><span class="mute dsm">Click a month to open its log</span></h2><div class="ygrid">${[1,2,3,4,5,6,7,8,9,10,11,12].map(card).join("")}</div></div>`;
  const hm=[...new Set(mains.map(e=>monthOf(e.date)))].sort();
  h+=`<div class="panel"><h2>★ Highlights <span class="c">${mains.length}</span></h2>${hm.length?hm.map(ym=>`<div class="yh"><a class="yhm" href="#month:${ym}">${MON[+ym.slice(5)-1]}</a><div>${mains.filter(e=>monthOf(e.date)===ym).map(e=>`<div class="yl2" data-go="event:${esc(e.id)}">${keyThumb(e,"mkt")}<span class="mute">${shortDate(e.date)}</span> ${esc(shortOf(e))}</div>`).join("")}</div></div>`).join(""):`<p class="mute">No main events yet. Use “✨ Guess main events” on a monthly log, or star events there.</p>`}</div>`;
  const mt=evs.filter(e=>["milestone","trip","visitor"].includes(e.etype));
  if(mt.length)h+=`<div class="panel"><h2>🏆 Milestones, trips &amp; visitors <span class="c">${mt.length}</span></h2>${["milestone","trip","visitor"].map(t=>{const a=mt.filter(e=>e.etype===t).sort((p,q)=>p.date.localeCompare(q.date));return a.length?`<div class="yh"><span class="yhm">${etE(t)} ${esc(etL(t))}</span><div>${a.map(e=>`<div class="yl2" data-go="event:${esc(e.id)}"><span class="mute">${shortDate(e.date)}</span> ${esc(shortOf(e))}</div>`).join("")}</div></div>`:""}).join("")}</div>`;
  const sph=[...new Set([...SPHERES,...all.map(i=>i.sphere||DEFAULT_SPHERE)])].map(s=>[s,all.filter(i=>(i.sphere||DEFAULT_SPHERE)===s)]).filter(([,a])=>a.length),mx=Math.max(1,...sph.map(([,a])=>a.length));
  h+=`<div class="panel"><h2>🧭 By sphere</h2>${sph.map(([s,a])=>`<div class="ysp"><span>${esc(s)}</span><span class="yb"><i style="width:${Math.round(a.length/mx*100)}%"></i></span><span class="mute dsm">${pl(a.filter(i=>i.kind==="event").length,"event")} · ${pl(a.filter(i=>i.kind==="task").length,"task")} · ${pl(a.filter(i=>i.kind==="note").length,"note")}</span></div>`).join("")}</div>`;
  const pc={};all.forEach(i=>(i.people||[]).forEach(p=>{const o=S.people.find(x=>x.id===p);if(o&&!o.isSelf)pc[p]=(pc[p]||0)+1}));
  const tp=Object.entries(pc).sort((a,b)=>b[1]-a[1]).slice(0,14);
  if(tp.length)h+=`<div class="panel"><h2>👥 Most-seen people</h2><div class="row" style="flex-wrap:wrap">${tp.map(([id,n])=>`<span class="chip" data-go="person:${esc(id)}">${avatarP(id)}${esc(pname(id))} <span class="mute">${n}</span></span>`).join("")}</div></div>`;
  if(openY.length)h+=`<div class="panel"><h2>☑️ Open tasks <span class="c">${openY.length}</span><span class="sp"></span><button class="lnk" data-go="list:tasks">All tasks</button></h2>${openY.slice(0,10).map(i=>itemRow(i,{showDate:1})).join("")}${openY.length>10?`<p class="mute dsm">+${openY.length-10} more, soonest first shown.</p>`:""}</div>`;
  h+=`<div class="panel"><h2>📚 Browse everything <span class="c">${all.length}</span><span class="sp"></span><button data-act="yall">${S.yAll?"Hide full list":"Show full list"}</button></h2>${S.yAll?itemsView(V().filter(i=>(i.date||"").startsWith(y)||(i.due||"").startsWith(y)),"year-"+y,"month"):`<p class="mute dsm">The complete list, with filters, table and board views.</p>`}</div>`;
  return h;
}
function pageYearOld(){
  const y=S.arg||String(new Date().getFullYear());
  let h=`<div class="row"><b class="t-head" >${y} Yearly log</b></div><div class="panel"><h2>🗓️ Months</h2><div class="row">`;
  for(let m=1;m<=12;m++){const ym=y+"-"+String(m).padStart(2,"0");const c=V().filter(i=>monthOf(i.date)===ym).length;h+=`<a href="#month:${ym}"><button class="${ym===monthOf(today())?"pillsel on":""}">${MON[m-1]} <span class="mute">${c}</span></button></a>`}
  h+=`</div><div class="row" style="margin-top:8px"><a href="#year:${y-1}">‹ ${y-1}</a><a href="#year:${+y+1}">${+y+1} ›</a></div></div>`;
  h+=itemsView(V().filter(i=>(i.date||"").startsWith(y)||(i.due||"").startsWith(y)),"year-"+y,"month");return h;
}
function cntFor(kind,id){const f=kind==="person"?"people":kind==="event"?"events":"colls";return V().filter(i=>(i[f]||[]).includes(id)).length}
function entityList(kind){
  if(kind==='event')return eventsPage();
  if(kind==='person')return personList();
  return collList();
}
/* ---------- Collections page (docs/DESIGN.md): the standard header bar (search, Filter, View), standard rows, More › Select
   Collections, and drag one collection onto another to merge. A collection is a tag: any task, note or event can be in several. */
function collStats(){const m=new Map();S.colls.forEach(c=>m.set(c.id,{n:0,task:0,note:0,event:0,last:"",sph:new Set()}));
  V().forEach(i=>(i.colls||[]).forEach(id=>{const s=m.get(id);if(!s)return;s.n++;s[i.kind]=(s[i.kind]||0)+1;if((i.date||"")>s.last)s.last=i.date;if(i.sphere)s.sph.add(i.sphere)}));return m}
const collMix=s=>["task","note","event"].filter(k=>s&&s[k]).map(k=>s[k]+" "+k+(s[k]>1?"s":"")).join(", ");
const collMostly=s=>{if(!s.n)return"Empty";const k=["task","note","event"].filter(x=>s[x]).sort((a,b)=>s[b]-s[a]);return k.length>1&&s[k[0]]===s[k[1]]?"Mixed":({task:"Mostly tasks",note:"Mostly notes",event:"Mostly events"})[k[0]]};
const CHAS={Tasks:"task",Notes:"note",Events:"event"};
const CSORTS=[["count","Most items"],["name","Name"],["recent","Latest item"],["new","Newest"]];
const CGROUPS=[["","None"],["mostly","What it holds"],["latest","Month of latest item"],["dyn","Dynamic or fixed"]];
const cselOn=()=>!!(S.csel&&S.csel.on&&S.view==="colls");
function collList(){
  const F=S.cf=S.cf||{};F.sort=F.sort||"count";F.mode=F.mode||"list";
  const st=collStats(),sOf=c=>st.get(c.id)||{n:0,last:"",sph:new Set()},q=(F.q||"").toLowerCase();
  const arr=S.colls.filter(c=>(!q||[c.name,c.definition,c.note].join(" ").toLowerCase().includes(q))&&(!F.has||sOf(c)[CHAS[F.has]]>0)&&(!F.sphere||sOf(c).sph.has(F.sphere))&&(!F.dyn||(F.dyn==="Dynamic")===!!c.dynamic));
  const by={count:(a,b)=>sOf(b).n-sOf(a).n,name:()=>0,recent:(a,b)=>sOf(b).last.localeCompare(sOf(a).last),new:(a,b)=>(b.created||0)-(a.created||0)};
  arr.sort((a,b)=>(by[F.sort]||by.count)(a,b)||a.name.localeCompare(b.name));if(F.rev)arr.reverse();
  S.cshown=arr.map(c=>c.id);
  const sel=cselOn()?S.csel.ids:null,used=new Set();st.forEach(s=>s.sph.forEach(x=>used.add(x)));
  const pick=(k,label,opts,f)=>`<select class="pillsel ${F[k]?"on":""}" data-act="cf" data-k="${k}" data-f="${f||k}"><option value="">${label}</option>${opts.map(([v,l])=>`<option value="${esc(v)}" ${F[k]===v?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const tail=quietLine([["Archived",(S.arch_colls||[]).length,`data-go="archived"`]]);
  let h=(sel?cselBar():"")+`<div class="row"><span class="mute lsub">${arr.length} of ${S.colls.length} collections</span></div>
  <div class="ctlp" data-vk="colls"><div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="cq" data-q placeholder="Search collections" value="${esc(F.q||"")}" style="width:190px">${pick("has","Holds",Object.keys(CHAS).map(x=>[x,x]))}${pick("sphere","Sphere",SPHERES.filter(s=>used.has(s)).map(s=>[s,sphName(s)]),"sphere")}${pick("dyn","Dynamic or fixed",[["Dynamic","Dynamic"],["Fixed","Fixed"]])}</div></div>
  <div class="ctlr"><div class="ctll">View</div><div class="ctlc"><div class="seg" role="radiogroup" aria-label="Layout">${[["list","List"],["cards","Cards"],["table","Table"]].map(([v,l])=>`<button data-act="cmode" data-v="${v}" role="radio" aria-checked="${F.mode===v}" class="${F.mode===v?"on":""}">${l}</button>`).join("")}</div>
   <span class="mute">Group</span><select data-act="cf" data-k="group">${CGROUPS.map(([v,l])=>`<option value="${v}" ${(F.group||"")===v?"selected":""}>${l}</option>`).join("")}</select><span class="mute">Sort</span><select data-act="cf" data-k="sort">${CSORTS.map(([v,l])=>`<option value="${v}" ${F.sort===v?"selected":""}>${l}</option>`).join("")}</select><button data-act="cfdir" title="Reverse the order" aria-label="Reverse the order">${F.rev?"↓":"↑"}</button><span class="sp"></span><span class="mute">${arr.length} of ${S.colls.length}</span></div></div></div>`;
  if(!S.colls.length)return h+`<p class="mute">No collections yet. New Collection starts one; any task, note or event can then be filed in it.</p>`+tail;
  if(!arr.length)return h+`<p class="mute">No collections match.</p>`+tail;
  const meta=c=>{const s=sOf(c);return[s.n?collMix(s):"Empty",s.last?"latest "+shortDate(s.last):"",c.dynamic?"Dynamic":""].filter(Boolean).join(" · ")};
  const menu=c=>`<span class="mwrap"><button class="lnk" data-act="imenu" title="More" aria-label="More actions for ${esc(c.name)}" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu"><button data-act="tgemoji" data-id="${esc(c.id)}" role="menuitem">Set Emoji…</button><button data-act="pin" data-k="coll" data-id="${esc(c.id)}" role="menuitem">${pinOf("coll",c.id)?"Unpin from Sidebar":"Pin to Sidebar"}</button><button data-act="cmergewith" data-id="${esc(c.id)}" role="menuitem">Merge With…</button><hr><button data-act="carch" data-id="${esc(c.id)}" role="menuitem" class="red">Archive</button></div></span>`;
  const attrs=c=>`data-cid="${esc(c.id)}"${sel?"":` data-go="coll:${esc(c.id)}"`}${!sel?DRAGA:""}`;
  const lead=c=>sel?`<input type="checkbox" class="tsb" data-act="csel" ${sel[c.id]?"checked":""} aria-label="Select ${esc(c.name)}">`:`<span class="gl">${collMark(c.id,"colls")}</span>`;
  const row=c=>`<div class="it crow${sel?" selrow"+(sel[c.id]?" picked":""):""}" ${attrs(c)}>${lead(c)}<div class="mid"><div class="ttl">${esc(c.name)} <span class="mute">${sOf(c).n}</span></div><div class="mute dsm">${esc(meta(c))}</div></div>${sel?"":`<span class="ac">${menu(c)}</span>`}</div>`;
  const card=c=>{const l=V().filter(i=>(i.colls||[]).includes(c.id)).sort((a,b)=>(b.date||"").localeCompare(a.date||""))[0];
    return`<div class="panel card crow${sel?" selrow"+(sel[c.id]?" picked":""):""}" ${attrs(c)}><div class="row">${lead(c)}<b>${esc(c.name)}</b><span class="mute">${sOf(c).n}</span></div><div class="mute dsm">${esc(meta(c))}</div>${l?`<div class="dsm">${esc(shortOf(l).slice(0,70))}</div>`:""}</div>`};
  const trow=c=>{const s=sOf(c);return`<tr class="crow${sel?" selrow"+(sel[c.id]?" picked":""):""}" data-cid="${esc(c.id)}"${sel?"":` data-go="coll:${esc(c.id)}"`} style="cursor:pointer">${sel?`<td>${lead(c)}</td>`:""}<td>${collEmoji(c.id)?esc(collEmoji(c.id))+" ":""}${esc(c.name)}</td><td>${s.n||""}</td><td>${s.task||""}</td><td>${s.note||""}</td><td>${s.event||""}</td><td>${s.last?esc(shortDate(s.last)):""}</td><td>${c.dynamic?"Dynamic":""}</td></tr>`};
  const table=a=>`<div class="tw"><table><thead><tr>${sel?"<th></th>":""}<th>Name</th><th>Items</th><th>Tasks</th><th>Notes</th><th>Events</th><th>Latest</th><th>Kind</th></tr></thead><tbody>${a.map(trow).join("")}</tbody></table></div>`;
  const draw=a=>F.mode==="cards"?`<div class="cardgrid">${a.map(card).join("")}</div>`:F.mode==="table"?table(a):a.map(row).join("");
  const GK={mostly:c=>collMostly(sOf(c)),latest:c=>sOf(c).last?groupLabel(sOf(c).last.slice(0,7)):"No items",dyn:c=>c.dynamic?"Dynamic":"Fixed"};
  if(F.group&&GK[F.group]){const m=new Map();arr.forEach(c=>{const k=GK[F.group](c);if(!m.has(k))m.set(k,[]);m.get(k).push(c)});
    let ks=[...m.keys()];if(F.group==="latest"){const kk=new Map(arr.map(c=>[GK.latest(c),sOf(c).last]));ks.sort((a,b)=>(kk.get(b)||"").localeCompare(kk.get(a)||""))}else ks.sort();
    return h+ks.map(k=>`<div class="gt">${esc(k)} <span class="c">${m.get(k).length}</span></div>`+draw(m.get(k))).join("")+tail}
  return h+draw(arr)+tail;
}
function cselBar(){const ids=Object.keys(S.csel.ids).filter(id=>S.colls.some(c=>c.id===id)),n=ids.length,sh=S.cshown||[],all=sh.length&&sh.every(id=>S.csel.ids[id]);
  return`<div class="panel bulkbar tselbar" style="padding:var(--s2) var(--s3)"><div class="row"><label><input type="checkbox" data-act="csall" ${all?"checked":""}> Select all</label><span class="mute">${n?n+" selected":sh.length+" shown"}</span><span class="sp"></span>${n?`<span class="mwrap"><button class="lnk" data-act="imenu" aria-haspopup="menu">More ▾</button><div class="menu imenu" role="menu">${n>1?`<button data-act="cbulk" data-v="merge" role="menuitem">Merge…</button><hr>`:""}<button data-act="cbulk" data-v="archive" role="menuitem" class="red">Archive</button><button data-act="cbulk" data-v="delete" role="menuitem" class="red">Delete</button></div></span>`:""}<button class="lnk" data-act="cselect">Cancel</button></div></div>`}
document.addEventListener("click",e=>{if(!cselOn())return;const r=e.target.closest&&e.target.closest("#content .crow.selrow");if(!r||e.target.closest("a,.menu"))return;
  e.preventDefault();e.stopPropagation();const id=r.dataset.cid;if(S.csel.ids[id])delete S.csel.ids[id];else S.csel.ids[id]=true;paintContent()},true);
const collSnap=L=>L.map(x=>JSON.parse(JSON.stringify(x)));
async function collRestore(cs,is,made){for(const s of cs){upsertLocal("colls",s);await save("colls",s)}for(const s of is||[]){upsertLocal("items",s);await save("items",s)}
  for(const id of made||[]){S.colls=S.colls.filter(c=>c.id!==id);await del("colls",id)}render()}
async function archiveColls(L){const snap=collSnap(L),t=Date.now();for(const c of L){c.archivedAt=t;upsertLocal("colls",c);await save("colls",c)}
  if(S.csel)S.csel.ids={};toastUndo((L.length>1?L.length+" collections":"“"+L[0].name+"”")+" archived. Items stay where they are.",()=>collRestore(snap));render()}
async function cselBulk(v){const L=Object.keys((S.csel&&S.csel.ids)||{}).map(id=>S.colls.find(c=>c.id===id)).filter(Boolean);if(!L.length)return;
  const pl=L.length>1?L.length+" collections":"“"+L[0].name+"”";
  if(v==="merge"){if(L.length<2){toast("Select at least two collections.");return}openCollMerge(L);return}
  if(v==="archive"){if(await ask("Archive "+pl+"? The items in "+(L.length>1?"them":"it")+" stay. "+ARCH_MSG,"Archive"))await archiveColls(L);return}
  if(v==="delete"){if(!await ask("Delete "+pl+"? The items in "+(L.length>1?"them":"it")+" stay. Archived › Deleted can restore "+(L.length>1?"them":"it")+" for 30 days.","Delete"))return;
    const snap=collSnap(L);for(const c of L){S.colls=S.colls.filter(x=>x.id!==c.id);await del("colls",c.id)}S.csel.ids={};toastUndo(pl+" deleted.",()=>collRestore(snap));render()}}
/* Merge: one collection (the others archived) or every item also filed in one named collection, the others kept. */
async function mergeColls(L,name,how,o){
  name=String(name||"").trim();if(!name||L.length<2)return null;const lc=name.toLowerCase(),ids=new Set(L.map(c=>c.id));
  const its=S.items.filter(i=>(i.colls||[]).some(x=>ids.has(x))),snapI=collSnap(its);let target=L.find(c=>c.name.toLowerCase()===lc),made=[];
  if(!target&&how==="one")target=L[0];
  if(!target)target=S.colls.find(c=>c.name.toLowerCase()===lc);
  const snapC=collSnap([...L,...(target&&!ids.has(target.id)?[target]:[])]);
  if(!target){target={id:uid("c"),name,created:Date.now()};made.push(target.id)}
  if(how==="one"){const others=L.filter(c=>c!==target),t=Date.now();target.name=name;
    target.note=[...new Set([target.note,...others.map(x=>x.note)].map(x=>String(x||"").trim()).filter(Boolean))].join("\n\n");
    if(!target.definition){const d=others.find(x=>x.definition);if(d){target.definition=d.definition;target.dynamic=!!d.dynamic}}
    its.forEach(i=>{i.colls=[...new Set(i.colls.map(x=>ids.has(x)?target.id:x))]});
    for(const x of others){x.archivedAt=t;upsertLocal("colls",x);await save("colls",x)}}
  else its.forEach(i=>{i.colls=[...new Set([...i.colls,target.id])]});
  upsertLocal("colls",target);await save("colls",target);
  const t=Date.now();its.forEach(i=>{i.updated=t;upsertLocal("items",i)});await saveItemsBatch(its);
  if(S.csel)S.csel.ids={};
  if(!(o&&o.quiet))toastUndo(how==="one"?"Merged into “"+target.name+"”.":its.length+" items also filed in “"+target.name+"”.",()=>collRestore(snapC,snapI,made));
  render();return target}
function openCollMerge(L,back){
  const st=collStats(),s=c=>st.get(c.id)||{n:0},n=new Set(S.items.filter(i=>!i.archivedAt&&(i.colls||[]).some(x=>L.some(c=>c.id===x))).map(i=>i.id)).size;
  openModal(`<h3 style="margin-top:0">Merge collections</h3>${L.map(c=>`<div class="mlr"><div class="ttl">${esc(c.name)}</div><div class="mute dsm">${esc(collMix(s(c))||"Empty")}${c.dynamic?" · Dynamic":""}</div></div>`).join("")}
  <div class="f"><label for="cm_n">Name</label><input id="cm_n" list="cm_nl" value="${esc(L[0].name)}" autocomplete="off"><datalist id="cm_nl">${L.map(c=>`<option value="${esc(c.name)}"></option>`).join("")}</datalist>
  <label>How</label><div><div><label><input type="radio" name="cm_how" value="one" checked> One collection. The others go to Archived.</label></div><div><label><input type="radio" name="cm_how" value="copy"> Keep them all, and also file every item in the one named above (a new collection if the name is new).</label></div></div></div>
  <p class="mute dsm">${n} item${n===1?"":"s"}. Items keep their other collections; notes are combined. Undo puts everything back.</p>
  <div class="row"><button class="pri" id="cm_ok">Merge Collections</button>${back?`<button id="cm_back">Back</button>`:""}<button id="cm_c">Cancel</button></div>`);
  g("cm_c").onclick=closeModal;if(back)g("cm_back").onclick=back;
  g("cm_ok").onclick=async()=>{const nm=g("cm_n").value.trim(),how=(document.querySelector('input[name="cm_how"]:checked')||{}).value||"one";
    if(!nm){toast("A collection needs a name.");return}closeModal();await mergeColls(L,nm,how)}}
function openCollMergePick(id){const me=S.colls.find(c=>c.id===id);if(!me)return;const st=collStats();
  openModal(`<h3 style="margin-top:0">Merge with…</h3><p class="mute">Pick the collection to merge “${esc(me.name)}” with.</p><input id="cpk_q" placeholder="Search collections" autocomplete="off" style="width:100%"><div id="cpk_l" class="mpk"></div><div class="row"><button id="cpk_c">Cancel</button></div>`);
  const paint=()=>{const q=g("cpk_q").value.trim().toLowerCase(),l=S.colls.filter(c=>c.id!==id&&(!q||c.name.toLowerCase().includes(q))).sort((a,b)=>(st.get(b.id)||{n:0}).n-(st.get(a.id)||{n:0}).n).slice(0,12);
    g("cpk_l").innerHTML=l.length?l.map(c=>`<button data-id="${esc(c.id)}"><span>${esc(c.name)}</span> <span class="mute dsm">${esc(collMix(st.get(c.id))||"Empty")}</span></button>`).join(""):`<p class="mute">Nothing matches.</p>`};
  g("cpk_q").oninput=paint;paint();g("cpk_c").onclick=closeModal;
  g("cpk_l").onclick=e=>{const b=e.target.closest("button[data-id]"),o=b&&S.colls.find(c=>c.id===b.dataset.id);if(o)openCollMerge([o,me],()=>openCollMergePick(id))};g("cpk_q").focus()}
/* drag a collection row onto another: the one dropped on keeps its name by default */
(function(){let src=null;const rowOf=n=>n&&n.closest?n.closest("#content .crow[data-cid]"):null,cOf=r=>r?S.colls.find(c=>c.id===r.dataset.cid):null;
  const clear=()=>document.querySelectorAll(".crow.mdrop").forEach(x=>x.classList.remove("mdrop")),end=()=>{src=null;clear();document.querySelectorAll(".crow.dragging").forEach(x=>x.classList.remove("dragging"))};
  document.addEventListener("dragstart",e=>{const r=rowOf(e.target);if(!r||!r.draggable)return;src=cOf(r);if(!src)return;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",src.id)}catch(x){}r.classList.add("dragging")},true);
  document.addEventListener("dragover",e=>{if(!src)return;const r=rowOf(e.target),t=cOf(r);if(!t||t.id===src.id){clear();return}e.preventDefault();if(!r.classList.contains("mdrop")){clear();r.classList.add("mdrop")}},true);
  document.addEventListener("drop",e=>{if(!src)return;const t=cOf(rowOf(e.target)),a=src;if(!t||t.id===a.id)return;e.preventDefault();e.stopPropagation();end();openCollMerge([t,a])},true);
  document.addEventListener("dragend",end,true)})();
/* ---------- Library › Tags: the tag manager (docs/product/plan-tags.md, step 2) ----------
   One tree for spheres, collections and group tags (Work, Personal…). Drag a tag onto the middle of another to move it inside,
   onto its top or bottom edge to reorder; Select for Move To… and Merge…. Where a tag sits is stored in `tags` records; items
   are not touched until the migration (step 4), so a group only organizes for now. */
/* a tag's settings (details panel, and the tag's own page): one per item for the tags inside it, the sidebar, the AI.
   Spheres have none of these: every item has exactly one sphere, like a field (owner, 2026-12-02). */
function tgSettings(t,c){const id=esc(t.id),R=t.rules||{},sh=R.show||{},kids=(c.children.get(t.id)||[]).length;
  const box=(k,on,label,hint)=>`<div style="margin-bottom:var(--s2)"><label class="row" style="gap:var(--s2);align-items:flex-start;flex-wrap:nowrap;cursor:pointer"><input type="checkbox" data-act="tgf" data-k="${k}" data-id="${id}" ${on?"checked":""}><span style="flex:1;min-width:0">${label}${hint?`<span class="mute dsm" style="display:block">${hint}</span>`:""}</span></label></div>`;
  return`<div class="edf"><label>Settings</label>
   ${box("rsidebar",!!sh.sidebar,"Show in the sidebar","Under Tags, with the tags inside it.")}
   ${box("rai",R.ai!=="off","The AI may suggest it","When it reads a capture, it may add this tag (and the tags inside it) to what it files.")}
   ${kids||R.perItem?`<div class="row" style="gap:var(--s2);flex-wrap:nowrap"><span style="white-space:nowrap">Tags inside it</span><select data-act="tgf" data-k="rule" data-id="${id}" aria-label="Tags inside it"><option value="" ${!R.perItem?"selected":""}>As above (${TG.rulesFor(t.parent,c).perItem==="one"?"one per item":"any number"})</option><option value="one" ${R.perItem==="one"?"selected":""}>One per item</option><option value="many" ${R.perItem==="many"?"selected":""}>Any number per item</option></select></div><div class="edhint">One per item: filing an item under one of them takes it out of the others (e.g. To Read, Reading, Read).</div>`:""}
  </div>`}
const tgKind=t=>t.legacy&&t.legacy.sphere?"Sphere":!t.parent?"Branch":TG.rootOf(t.id,tagCat())===TG.ROOT_SPHERES?"Group":"Tag";
const tgselOn=()=>!!(S.tgsel&&S.tgsel.on&&S.view==="tags");
/* a tag's mark: its emoji if it has one, else its color as a dot, else the tag icon; a sphere shows its color */
function tgIcon(t,big){if(t.img){const m=S.imgs.find(x=>x.id===t.img);if(m)return`<img class="tgimg${big?" big":""}" src="${esc(imgSrc(m))}" alt="">`}
  if(t.legacy&&t.legacy.sphere)return`<i class="dot" style="background:${tintFor("sphere:"+t.legacy.sphere)}"></i>`;
  if(t.icon)return`<span class="tgemo" aria-hidden="true">${esc(t.icon)}</span>`;if(t.color)return`<i class="dot" style="background:${esc(t.color)}"></i>`;return ic("tag")}
function tgLead(t){return`<span class="gl">${tgIcon(t)}</span>`}
/* a collection is a tag, so its emoji is the tag's: shown wherever the collection is (list, chips, page links, Today's block).
   `plain` is what shows for a collection with no emoji or picture. */
const collEmoji=id=>{try{const t=tagCat().byId.get(id);return t&&!t.img&&t.icon?String(t.icon):""}catch(_){return""}};
const collMark=(id,plain)=>{try{const t=tagCat().byId.get(id);if(t&&(t.img||t.icon))return tgIcon(t)}catch(_){}return ic(plain||"tag")};
/* pick an emoji for a tag or collection: a small grid in the same popover as the row chips, "None" to clear; typing your own is in Details */
const EMOJI_SET=["📚","📖","📝","✅","⭐","🎯","💡","🔥","🏠","🏫","🎓","💼","📅","✉️","📞","💬","👪","❤️","🎵","🎨","📷","🎬","🍳","🌱","🌳","✈️","🚗","🏃","💪","🧘","💰","🧾","🔧","💻","📱","🔒","🎁","🎉","🏆","🧠","🔬","🧪","⚖️","🕊️","🙏","🗂️","📌","🔖","🧭","☕","🍎","🐾"];
function emojiPop(el,id){const x=tagCat().byId.get(id);if(!x)return;
  chipPop(el,`<div class="emogrid">${EMOJI_SET.map(e=>`<div class="opt emo${x.icon===e?" cur":""}" role="menuitem" data-cv="${e}">${e}</div>`).join("")}</div>${x.icon?copt("","No Emoji",false):""}`,async v=>{
    const was=x.icon||"";await tgSave([{id,icon:v}]);toastUndo(v?"“"+x.name+"” is now "+v+".":"Emoji removed from “"+x.name+"”.",async()=>{await tgSave([{id,icon:was}])})})}
/* a picture for a tag: cropped square to 256px, stored like any image (S.imgs), linked from the tag's record */
function tgPickImage(id){const inp=document.createElement("input");inp.type="file";inp.accept="image/*";
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;try{
    const url=URL.createObjectURL(f),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url});
    const OUT=256,cv=document.createElement("canvas");cv.width=cv.height=OUT;const s=Math.min(im.naturalWidth,im.naturalHeight);
    cv.getContext("2d").drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,OUT,OUT);URL.revokeObjectURL(url);
    const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",.88));const up=blob&&await storeBlob(blob);if(!up)throw 0;
    const t=tagCat().byId.get(id),m={id:"im-"+Math.random().toString(36).slice(2,9),aid:up.aid,data:up.data,src:"Tag image: "+(t?t.name:""),name:"",desc:"",people:[],w:OUT,h:OUT,at:localIso(),created:Date.now()};
    upsertLocal("imgs",m);await save("imgs",m);await tgSave([{id,img:m.id}],"Image set for “"+(t?t.name:"")+"”.")}catch(e){toast("Couldn't use that image.")}};inp.click()}
/* a tag's own page (owner, 2026-12-02): everything in it, organized like any list (View, Sort, Group, Filter, Select), the
   people and organizations that carry it, the tags inside it, and its settings. Spheres have one too. */
function pageTag(){const c=tagCat(),id=S.arg,t=c.byId.get(id);
  if(!t||!t.parent)return`<p>Tag not found. <a href="#tags">Back to tags</a></p>`;
  const sph=t.legacy&&t.legacy.sphere,co=t.legacy&&t.legacy.coll?S.colls.find(x=>x.id===id):null;
  const items=V().filter(i=>TG.hasTag(i,id,c)),set=new Set([id,...TG.descendants(id,c)]),has=x=>(x.tags||[]).some(k=>set.has(k));
  const nImg=(S.imgs||[]).filter(m=>!m.place&&imgHasTag(m,id)).length;
  const ppl=S.people.filter(p=>!p.ignored&&has(p)),orgs=S.orgs.filter(has),kids=(c.children.get(id)||[]).map(k=>c.byId.get(k)).filter(k=>k&&!k.archived);
  const n=TG.counts(V(),c),par=t.parent&&!TG.isBuiltInRoot(t.parent)?c.byId.get(t.parent):null,desc=sph?t.definition:(co&&(co.definition||co.note))||t.definition;
  let h=`<div class="row tghead" style="gap:var(--s3);align-items:center;margin-bottom:var(--s2)"><span class="tgbig">${tgIcon(t,1)}</span><div style="min-width:0;flex:1">
    <div class="mute dsm">${sph?"Sphere":"Tag"}${par?` · in <a class="tl" data-go="tag:${esc(par.id)}">${esc(par.name)}</a>`:""} · ${items.length} item${items.length===1?"":"s"}${nImg?` · ${nImg} image${nImg===1?"":"s"}`:""}${ppl.length?` · ${ppl.length} ${ppl.length===1?"person":"people"}`:""}${orgs.length?` · ${orgs.length} organization${orgs.length===1?"":"s"}`:""}</div>
    ${desc?`<div class="mute" style="margin-top:var(--s1)">${esc(String(desc).slice(0,300))}</div>`:""}</div>
    <button class="lnk" data-act="tgsettings" aria-expanded="${!!S.tgSet}">${S.tgSet?"Hide Settings":"Settings"}</button>${co?`<button class="lnk" data-act="editent">Edit Notes</button>${co.dynamic?`<button class="lnk" data-act="sweep">Refresh with AI</button>`:""}`:""}</div>`;
  if(S.tgSet)h+=`<div class="panel tgsetp" style="padding:var(--s3);margin-bottom:var(--s3)">${tgDetails(t,c,{bare:true})}</div>`;
  if(kids.length)h+=`<div class="row" style="gap:var(--s1);flex-wrap:wrap;margin-bottom:var(--s2)"><span class="mute dsm">Inside:</span>${kids.map(k=>`<a class="chip" data-go="tag:${esc(k.id)}">${tgIcon(k)} ${esc(k.name)} <span class="mute">${n.get(k.id)||0}</span></a>`).join("")}</div>`;
  if(ppl.length||orgs.length)h+=`<div class="row" style="gap:var(--s1);flex-wrap:wrap;margin-bottom:var(--s2)"><span class="mute dsm">People and organizations:</span>${ppl.slice(0,40).map(p=>`<a class="chip" data-go="person:${esc(p.id)}">${avatarP(p.id)}${esc(dispName(p))}</a>`).join("")}${orgs.slice(0,20).map(o=>`<a class="chip" data-go="org:${esc(o.id)}">${esc(o.name)}</a>`).join("")}</div>`;
  if(co&&co.note&&!S.tgSet)h+=`<div class="panel mkd">${inlineImgs(mdRender(null,co.note),1)}</div>`;
  if(S.busy)h+=`<p class="mute">⏳ ${esc(S.busy)}</p>`;
  const key=S.view+id; // "coll…" keeps a collection's saved view settings; the header bar's Select matches on it
  S.exView={key};
  (S.lensPg=S.lensPg||{})[key]={kind:co?"coll":"tag",id,name:t.name,attrs:{sphere:[sph?"yes":"no"]}};
  (S.photoBase=S.photoBase||{})[key]=(S.imgs||[]).filter(m=>!m.place&&imgHasTag(m,id)).map(imgRow);
  return h+(tselOn()?tselBar(key):"")+itemsView(items,key,"kinds")}
function tgMenu(t){const b=(a,l,x)=>`<button data-act="${a}" data-id="${esc(t.id)}" role="menuitem"${x||""}>${l}</button>`;
  return`<span class="mwrap"><button class="lnk" data-act="imenu" title="More" aria-label="More actions for ${esc(t.name)}" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu">${b("tgdetails","Details")}${b("tgmove","Move To…")}${b("tgnew","New Tag Inside…")}${b("tgrename","Rename…")}${t.legacy&&t.legacy.sphere?"":b("tgemoji","Set Emoji…")}${t.legacy&&t.legacy.coll?b("cmergewith","Merge With…"):""}${t.group||(t.legacy&&t.legacy.coll)?`<hr>`+b(t.group?"tgdel":"carch",t.group?"Delete Group…":"Archive",' class="red"'):""}</div></span>`}
/* Needs a look (Library › Tags): tags worth tidying. Collections with nothing in them (a week old or more), collections whose
   names differ only in case, spacing or a plural, and groups with nothing inside. Each has its fix and Leave (remembered). */
const tgLookOk=()=>{try{return new Set(JSON.parse(localStorage.getItem("bj_tglook_ok")||"[]"))}catch(e){return new Set()}};
function tgLook(c,n){const ok=tgLookOk(),out=[],week=Date.now()-7*864e5;
  const colls=c.tags.filter(t=>t.legacy&&t.legacy.coll&&!t.archived),co=id=>S.colls.find(x=>x.id===id)||{};
  colls.forEach(t=>{if(!(n.get(t.id)||0)&&!co(t.id).dynamic&&(co(t.id).created||0)<week&&!(c.children.get(t.id)||[]).length)out.push({key:"empty|"+t.id,title:t.name,why:"Empty collection",acts:`<button class="lnk" data-act="carch" data-id="${esc(t.id)}">Archive</button>`})});
  const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"").replace(/(es|s)$/,""),by=new Map();
  colls.forEach(t=>{const k=norm(t.name);if(!k)return;if(!by.has(k))by.set(k,[]);by.get(k).push(t)});
  by.forEach(L=>{if(L.length<2)return;const ids=L.map(t=>t.id).sort();out.push({key:"alike|"+ids.join(","),title:L.map(t=>t.name).join(" · "),why:"Names look alike",acts:`<button class="lnk" data-act="tglookmerge" data-ids="${esc(ids.join(","))}">Merge…</button>`})});
  c.tags.filter(t=>t.group&&!t.archived&&!(c.children.get(t.id)||[]).length&&!(n.get(t.id)||0)).forEach(t=>out.push({key:"grp|"+t.id,title:t.name,why:"Group with nothing inside",acts:`<button class="lnk red" data-act="tgdel" data-id="${esc(t.id)}">Delete Group…</button>`}));
  return out.filter(x=>!ok.has(x.key))}
/* Library › Tags shows the tags (no fixed branches: what used to be Collections and the owner's branches are ordinary tags at the
   top level). Spheres are a field, not tags (owner, 2026-12-02): they have their own page, #tags:spheres, with the same tools. */
function pageTags(){
  const sph=S.arg==="spheres",base=sph?TG.ROOT_SPHERES:TG.ROOT_COLLS;
  const c=tagCat(),n=TG.counts(V(),c),F=S.tgf=S.tgf||{mode:"tree"},q=(F.q||"").toLowerCase().trim(),sel=tgselOn()?S.tgsel.ids:null;
  if(S.tgCur&&c.byId.has(S.tgCur)&&TG.rootOf(S.tgCur,c)!==base){S.tgCur=null;setTimeout(()=>paintInsp(true),0)}
  S.tgOpen=S.tgOpen||{};
  const match=id=>{const t=c.byId.get(id);return!!t&&!t.archived&&(!q||TG.pathOf(id,c).toLowerCase().includes(q))};
  const shown=id=>match(id)||[...TG.descendants(id,c)].some(match),isOpen_=id=>!!q||S.tgOpen[id]!==false;
  const rows=[];
  const walk=(id,d)=>{const t=c.byId.get(id);if(!t||t.archived||!shown(id))return;rows.push([t,d]);if(F.mode==="table"||isOpen_(id)){(c.children.get(id)||[]).forEach(k=>walk(k,d+1));
    if(F.mode!=="table")(c.shortcutsIn.get(id)||[]).forEach(k=>{const x=c.byId.get(k);if(x&&!x.archived&&match(k))rows.push([x,d+1,id])})}};
  (c.children.get(base)||[]).forEach(r=>walk(r,0));
  S.tgshown=[...new Set(rows.filter(r=>!r[2]).map(([t])=>t.id).filter(id=>c.byId.get(id).parent))];
  const total=[...TG.descendants(base,c)].filter(id=>!c.byId.get(id).archived).length;
  let h=(sel?tgselBar():"")+`<div class="row"><span class="seg" role="radiogroup" aria-label="Tags or spheres">${[["#tags","Tags",!sph],["#tags:spheres","Spheres",sph]].map(([hr,l,on])=>`<a href="${hr}" role="radio" aria-checked="${on}" class="${on?"on":""}">${l}</a>`).join("")}</span><span class="mute lsub">${sph?`${SPHERES.length} spheres: every item has exactly one.`:`${total} tags`}${!sph&&localStorage.getItem("bj_tghelp_no")?` · <button class="lnk" data-act="tghelp">How tags work</button>`:""}</span></div>
  <div class="ctlp" data-vk="tags"><div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="tgq" data-q placeholder="Search tags" value="${esc(F.q||"")}" style="width:190px"></div></div>
  <div class="ctlr"><div class="ctll">View</div><div class="ctlc"><div class="seg" role="radiogroup" aria-label="Layout">${[["tree","Tree"],["cols","Columns"],["map","Map"],["table","Table"]].map(([v,l])=>`<button data-act="tgmode" data-v="${v}" role="radio" aria-checked="${F.mode===v}" class="${F.mode===v?"on":""}">${l}</button>`).join("")}</div><span class="sp"></span><span class="mute">${S.tgshown.length} of ${total}</span></div></div></div>`;
  if(!sph&&!localStorage.getItem("bj_tghelp_no"))h+=`<div class="panel" style="padding:var(--s3);margin:var(--s2) 0 var(--s3)"><div class="row" style="align-items:flex-start;gap:var(--s3)"><div style="flex:1;min-width:0">
    <b>How tags work</b>
    <p style="margin:var(--s1) 0">An item can have any number of tags, and a tag can hold tags inside it (drag to arrange). Choose a tag to see its settings on the right: its icon, whether it shows in the sidebar, whether the AI may suggest it, and whether an item can have only one of the tags inside it (e.g. To Read, Reading, Read).</p>
    <p class="mute dsm" style="margin:0"><b>Spheres</b> are different: every item has exactly one, like a field. They have their own tab on this page (<a class="tl" href="#tags:spheres">Spheres</a>); filter any list by sphere from its Filter row.</p>
   </div><button class="lnk" data-act="tghelpno">Got It</button></div></div>`;
  if(!sph){const look=tgLook(c,n);if(look.length)h+=`<div class="row" style="margin:var(--s2) 0"><button class="lnk" data-act="tglook" aria-expanded="${!!S.tgLook}">Needs a look <span class="c">${look.length}</span> ${S.tgLook?"▴":"▾"}</button></div>`
    +(S.tgLook?`<div class="panel" style="padding:var(--s2) var(--s3);margin-bottom:var(--s3)">${look.map(x=>`<div class="row" style="align-items:center;gap:var(--s3);padding:var(--s1) 0"><div style="min-width:0;flex:1"><b>${esc(x.title)}</b> <span class="mute dsm">${esc(x.why)}</span></div>${x.acts}<button class="lnk" data-act="tglookok" data-k="${esc(x.key)}">Leave</button></div>`).join("")}</div>`:"")}
  const meta=t=>[tgKind(t),t.rules&&t.rules.perItem==="one"?"One per item inside":"",t.rules&&t.rules.show&&t.rules.show.sidebar?"In the sidebar":"",t.rules&&t.rules.ai==="off"?"AI leaves it alone":"",t.definition?"AI definition":""].filter(Boolean).join(" · ");
  const chk=t=>`<input type="checkbox" class="tsb" data-act="tgsel" ${sel[t.id]?"checked":""} aria-label="Select ${esc(t.name)}">`;
  const tail=quietLine([["Archived collections",(S.arch_colls||[]).length,`data-go="archived"`]]);
  if(!rows.length)return h+`<p class="mute">No tags match.</p>`+tail;
  const plan=tgTreePlan();
  const pp=peopleTagPlan();
  if(pp&&!q&&!sel&&!sph)h+=`<div class="panel"><b>Tag people from their area?</b><p class="mute dsm" style="margin:var(--s1) 0 var(--s2)">${pp.people.length} people: ${esc(Object.entries(pp.by).map(([a,n])=>a+" "+n).join(", "))}. Family, Friends and Church become tags; the others get their sphere. A person's tags then help decide which sphere their captures go to. A backup of all your data downloads first; their old area stays as it is.</p><div class="row"><button data-act="pmigrate">Back Up and Tag People</button><button class="lnk" data-act="pmigrateno">Not Now</button></div></div>`;
  if(plan&&!q&&!sel&&sph)h+=`<div class="panel"><b>Arrange your spheres?</b><p class="mute dsm" style="margin:var(--s1) 0 var(--s2)">The tree you chose: ${esc(plan.text)}. Nothing about your items changes.</p><div class="row"><button data-act="tgplan">Arrange Them</button><button class="lnk" data-act="tgplanno">Not Now</button></div></div>`;
  if(F.mode==="table"){
    const tr=([t])=>`<tr class="tgrow${sel&&t.parent?" selrow"+(sel[t.id]?" picked":""):""}" data-tid="${esc(t.id)}" style="cursor:pointer">${sel?`<td>${t.parent?chk(t):""}</td>`:""}<td data-act="tgopen" data-id="${esc(t.id)}">${t.parent?esc(t.name):`<b>${esc(t.name)}</b>`}</td><td class="mute">${esc(t.parent?TG.pathOf(t.parent,c):"")}</td><td>${esc(tgKind(t))}</td><td>${n.get(t.id)||0}</td><td class="mute">${esc(t.rules?(t.rules.perItem==="one"?"One per item":"Many per item"):"")}</td></tr>`;
    return h+`<div class="tw"><table><thead><tr>${sel?"<th></th>":""}<th>Name</th><th>Inside</th><th>Type</th><th>Items</th><th>Rule</th></tr></thead><tbody>${rows.map(tr).join("")}</tbody></table></div>`+tail}
  /* Columns: Finder-style, one column per level of the chosen path */
  if(F.mode==="cols"){const path=(F.cpath||[]).filter(id=>c.byId.has(id)&&id!==base),cols=[base,...path].filter(p=>p===base||(c.children.get(p)||[]).length);
    const cell=(id,lvl)=>{const t=c.byId.get(id);if(!t||t.archived||!shown(id))return"";const kids=(c.children.get(id)||[]).length,on=path[lvl]===id;
      return`<div class="tgcell${on?" on":""}${S.tgCur===id?" cur":""}" data-act="tgcol" data-id="${esc(id)}" data-l="${lvl}" tabindex="0">${tgLead(t)}<span class="nm">${t.parent?esc(t.name):`<b>${esc(t.name)}</b>`}</span><span class="mute">${n.get(id)||0}</span>${kids?ic("chev"):""}</div>`};
    return h+`<div class="tgcols">${cols.map((p,lvl)=>`<div class="tgcol">${(c.children.get(p)||[]).map(id=>cell(id,lvl)).join("")}</div>`).join("")}</div>`+tail}
  /* Map: nested tiles sized by how many items each tag holds */
  if(F.mode==="map"){const tile=(id,d)=>{const t=c.byId.get(id);if(!t||t.archived||!shown(id))return"";const k=(c.children.get(id)||[]).filter(x=>!c.byId.get(x).archived),cnt=n.get(id)||0;
      return`<div class="tgtile${S.tgCur===id?" cur":""}" data-act="tgpick" data-id="${esc(id)}" style="flex-grow:${Math.max(1,cnt)}" tabindex="0"><div class="tgth">${t.legacy&&t.legacy.sphere?`<i class="dot" style="background:${tintFor("sphere:"+t.legacy.sphere)}"></i>`:""}<span class="nm">${esc(t.name)}</span><span class="mute">${cnt}</span></div>${k.length&&d<3?`<div class="tgtiles">${k.map(x=>tile(x,d+1)).join("")}</div>`:""}</div>`};
    return h+`<div class="tgmap"><div class="tgtiles">${(c.children.get(base)||[]).map(x=>tile(x,1)).join("")}</div></div>`+tail}
  const row=([t,d,via])=>{const root=!t.parent,kids=via?0:(c.children.get(t.id)||[]).filter(k=>!c.byId.get(k).archived).length,op=isOpen_(t.id);
    if(via)return`<div class="it tgrow tgshort${S.tgCur===t.id?" cur":""}" data-tid="${esc(t.id)}" data-via="${esc(via)}" tabindex="0" style="padding-left:calc(var(--s5) * ${d})"><span class="tgchev"></span><span class="gl" title="Shortcut">${ic("next")}</span><div class="mid" data-act="tgpick" data-id="${esc(t.id)}" style="cursor:pointer"><div class="ttl">${esc(t.name)} <span class="mute">${n.get(t.id)||0}</span></div><div class="mute dsm">Shortcut · lives in ${esc(TG.pathOf(t.parent,c))}</div></div>${sel?"":`<span class="ac"><span class="mwrap"><button class="lnk" data-act="imenu" title="More" aria-label="More actions for this shortcut" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu"><button data-act="tgpick" data-id="${esc(t.id)}" role="menuitem">Show the Tag</button><button data-act="tgunshort" data-id="${esc(t.id)}" data-via="${esc(via)}" role="menuitem" class="red">Remove Shortcut</button></div></span></span>`}</div>`;
    return`<div class="it tgrow${sel&&!root?" selrow"+(sel[t.id]?" picked":""):""}${S.tgCur===t.id?" cur":""}" data-tid="${esc(t.id)}" tabindex="0"${!sel&&!root?DRAGA:""} style="padding-left:calc(var(--s5) * ${d})">${kids?`<button class="lnk tgchev${op?" open":""}" data-act="tgtog" data-id="${esc(t.id)}" aria-label="${op?"Collapse":"Expand"} ${esc(t.name)}" aria-expanded="${op}">${ic("chev")}</button>`:`<span class="tgchev"></span>`}${sel&&!root?chk(t):tgLead(t)}<div class="mid" data-act="tgopen" data-id="${esc(t.id)}" style="cursor:pointer"><div class="ttl">${root?`<b>${esc(t.name)}</b>`:esc(t.name)} <span class="mute">${n.get(t.id)||0}</span></div><div class="mute dsm">${esc(meta(t))}</div></div>${sel||root?"":`<span class="ac">${tgMenu(t)}</span>`}</div>`};
  return h+`<div class="tgtree">${rows.map(row).join("")}</div>`+tail;
}
/* the details panel beside the tag manager: name, place, shortcuts, color, AI definition, what it holds */
function tgDetails(t,c,o){const its=V().filter(i=>TG.hasTag(i,t.id,c)),k={task:0,note:0,event:0};its.forEach(i=>{k[i.kind]=(k[i.kind]||0)+1});
  const sph=t.legacy&&t.legacy.sphere,co=t.legacy&&t.legacy.coll&&S.colls.find(x=>x.id===t.id),id=esc(t.id),own=TG.ruleOwner(t.id,c),R=TG.rulesFor(t.id,c);
  const rule=(R.perItem==="one"?"One per item: an item has one tag from ":"Many per item: an item can have any number of tags from ")+esc(own?c.byId.get(own).name:"this branch")+".";
  const what=["task","note","event"].filter(x=>k[x]).map(x=>k[x]+" "+x+(k[x]>1?"s":"")).join(", ")||"Nothing yet";
  /* read first, like an item's details (docs/DESIGN.md › Reading and editing): Edit in the header turns the values into fields */
  const ed=!!(S.tgEdit&&S.tgEdit[t.id]),canEd=!!(t.parent||sph||co);
  const edB=canEd?`<button type="button" class="xedb${ed?" xdone":""}" data-act="tgedit" data-id="${id}" title="${ed?"Done editing":"Edit this tag"}">${ed?"Done":ic("edit")+"Edit"}</button>`:"";
  const head=`${o&&o.bare?(edB?`<div class="tgedrow">${edB}</div>`:""):`<div class="insp-h"><span class="insp-k">${ic("tag")}${esc(tgKind(t))}</span><span class="sp"></span>${edB}${t.parent?`<button class="tbi" data-act="tgdo" data-id="${id}" title="Open its page" aria-label="Open its page">${ic("expand")}</button>`:""}<button class="tbi" data-act="tgclose" title="Close (Esc)" aria-label="Close">${ic("close")}</button></div>`}`;
  if(!ed){
    const f=(l,v)=>v?`<div class="edf"><label>${l}</label><div class="xv">${v}</div></div>`:"";
    const none=s=>`<span class="mute">${s}</span>`;
    const txt=(v,key)=>{const s=String(v||"").trim();if(!s)return"";const long=s.length>220,op=!!S.moreOpen["tg:"+key];return`<div class="xnote${long&&!op?" xclamp":""}">${esc(s).replace(/\n/g,"<br>")}</div>${long?`<button type="button" class="lnk xmorel" data-act="moretxt" data-id="tg:${esc(key)}">${op?"Less":"More"}</button>`:""}`};
    const sg=t.signals||{},sgR=[["Words",sg.keywords],["Calendars",sph?sg.calendars:null],["Email domains",sph?sg.domains:null]].filter(x=>x[1]&&x[1].length).map(x=>`<div><span class="mute">${x[0]}:</span> ${esc(x[1].join(", "))}</div>`).join("");
    const kidsN=(c.children.get(t.id)||[]).length,sh=(R.show||{});
    const setR=t.parent&&TG.rootOf(t.id,c)!==TG.ROOT_SPHERES?[sh.sidebar?"Shows in the sidebar":"Not in the sidebar",R.ai!=="off"?"The AI may suggest it":"The AI doesn't suggest it",kidsN||R.perItem?"Tags inside it: "+(R.perItem==="one"?"one per item":R.perItem==="many"?"any number per item":"as above"):""].filter(Boolean).map(x=>`<div>${esc(x)}</div>`).join(""):"";
    return`${head}
  <div class="insp-b tgdet tgread">
   ${f("Name",`<b>${esc(t.name)}</b>`)}
   ${t.parent?f("Inside",esc(TG.isBuiltInRoot(t.parent)?"Top level":TG.pathOf(t.parent,c,false))):""}
   ${t.parent&&(t.shortcuts||[]).length?f("Also shown in",(t.shortcuts||[]).map(p=>`<span class="ch" data-go="tag:${esc(p)}" role="link" tabindex="0">${esc(TG.pathOf(p,c,false))}</span>`).join("")):""}
   ${sph?f("Color",tgIcon(t)):t.parent?f("Icon and color",t.img||t.icon||t.color?tgIcon(t,1):none("None")):""}
   ${setR?f("Settings",setR):f("Rule",`<span>${TG.rootOf(t.id,c)===TG.ROOT_SPHERES?"Every item has exactly one sphere, like a field.":esc(rule)}</span>`)}
   ${co?f("AI definition",txt(co.definition,t.id+":def")||none("None yet")):""}
   ${sph?f("What it means",txt(t.definition,t.id+":sdef")||none("Not described yet")):""}
   ${sph||co?f("Signals",sgR||none("None yet")):""}
   ${(()=>{const set=new Set([t.id,...TG.descendants(t.id,c)]),has=x=>(x.tags||[]).some(id=>set.has(id));
      const L=[...S.people.filter(p=>!p.ignored&&has(p)).map(p=>`<a class="tl" data-go="person:${esc(p.id)}">${esc(dispName(p))}</a>`),...S.orgs.filter(has).map(o=>`<a class="tl" data-go="org:${esc(o.id)}">${esc(o.name)}</a>`)];
      return t.parent&&L.length?f("People and organizations",`<div>${L.slice(0,30).join(", ")}${L.length>30?" and "+(L.length-30)+" more":""}</div>`):""})()}
   ${f("Holds",`<div class="row"><span>${esc(what)}${t.parent&&(c.children.get(t.id)||[]).length?" (with the tags inside)":""}</span><span class="sp"></span>${t.parent||t.id===TG.ROOT_COLLS?`<button class="lnk" data-act="tgdo" data-id="${id}">Open</button>`:""}</div>`)}
  </div>`}
  const f=(l,v,hint)=>`<div class="edf"><label>${l}</label>${v}${hint?`<div class="edhint">${hint}</div>`:""}</div>`;
  return`${head}
  <div class="insp-b tgdet">
   ${f("Name",sph?`<div class="row"><b>${esc(t.name)}</b><span class="sp"></span><button class="lnk" data-act="tgrename" data-id="${id}">Rename…</button></div>`:t.parent?`<input data-act="tgf" data-k="name" data-id="${id}" value="${esc(t.name)}" aria-label="Name">`:`<b>${esc(t.name)}</b>`)}
   ${t.parent?f("Inside",`<div class="row"><span>${esc(TG.isBuiltInRoot(t.parent)?"Top level":TG.pathOf(t.parent,c,false))}</span><span class="sp"></span><button class="lnk" data-act="tgmove" data-id="${id}">Move To…</button></div>`):""}
   ${t.parent?f("Also shown in",`<div class="row">${(t.shortcuts||[]).map(p=>`<span class="chip">${esc(TG.pathOf(p,c,false))}<button class="lnk" data-act="tgunshort" data-id="${id}" data-via="${esc(p)}" title="Remove this shortcut" aria-label="Remove this shortcut">×</button></span>`).join("")}<button class="lnk" data-act="tgaddshort" data-id="${id}">+ Shortcut</button></div>`,"A shortcut shows this tag in another place. It brings no rules and isn't counted twice."):""}
   ${sph?f("Color",`<input type="color" data-act="tint" data-k="sphere:${esc(sph)}" value="${esc(tintFor("sphere:"+sph))}" aria-label="Color">`):t.parent?f("Icon and color",`<div class="row" style="gap:var(--s2)"><input data-act="tgf" data-k="icon" data-id="${id}" value="${esc(t.icon||"")}" placeholder="Emoji, e.g. 📚" aria-label="Icon" style="width:9em"><button class="lnk" data-act="tgemoji" data-id="${id}">Choose…</button><input type="color" data-act="tgf" data-k="color" data-id="${id}" value="${esc(t.color||"#8e8e93")}" aria-label="Color">${t.img?`<span class="gl">${tgIcon(t)}</span><button class="lnk" data-act="tgimgrm" data-id="${id}">Remove Image</button>`:`<button class="lnk" data-act="tgimg" data-id="${id}">Image…</button>`}</div>`,"An image takes the place of the emoji. Shown beside the tag in the sidebar, the tree, pickers and its page."):""}
   ${t.parent&&TG.rootOf(t.id,c)!==TG.ROOT_SPHERES?tgSettings(t,c):f("Rule",`<span>${TG.rootOf(t.id,c)===TG.ROOT_SPHERES?"Every item has exactly one sphere, like a field.":esc(rule)}</span>`)}
   ${co?f("AI definition",`<textarea data-act="tgf" data-k="definition" data-id="${id}" style="min-height:70px" placeholder="e.g. things to watch, and what I thought of them">${esc(co.definition||"")}</textarea>`,"In plain words. With a definition, Refresh with AI on the collection's page suggests items for it."):""}
   ${sph?f("What it means",`<textarea data-act="tgf" data-k="sdef" data-id="${id}" style="min-height:60px" placeholder="e.g. Where I teach Latin">${esc(t.definition||"")}</textarea>`,"In your own words. The AI reads this when it decides which sphere a capture belongs to."):""}
   ${sph||co?f("Signals",`<div class="edf"><label class="mute dsm">Words</label><input data-act="tgf" data-k="sig:keywords" data-id="${id}" value="${esc(((t.signals||{}).keywords||[]).join(", "))}" placeholder="e.g. latin, syllabus, task force"></div>${sph?`<div class="edf"><label class="mute dsm">Calendars</label><input data-act="tgf" data-k="sig:calendars" data-id="${id}" value="${esc(((t.signals||{}).calendars||[]).join(", "))}" placeholder="calendar names"></div><div class="edf"><label class="mute dsm">Email domains</label><input data-act="tgf" data-k="sig:domains" data-id="${id}" value="${esc(((t.signals||{}).domains||[]).join(", "))}" placeholder="e.g. gordon.edu"></div>`:""}`,sph?"A capture with one of these words, from one of these calendars, or with people at these domains is filed here. Learned from what you confirm; separate with commas.":"A capture with one of these words is added here. Separate with commas."):""}
   ${(()=>{const set=new Set([t.id,...TG.descendants(t.id,c)]),has=x=>(x.tags||[]).some(id=>set.has(id));
      const L=[...S.people.filter(p=>!p.ignored&&has(p)).map(p=>`<a class="tl" data-go="person:${esc(p.id)}">${esc(dispName(p))}</a>`),...S.orgs.filter(has).map(o=>`<a class="tl" data-go="org:${esc(o.id)}">${esc(o.name)}</a>`)];
      return t.parent&&L.length?f("People and organizations",`<div>${L.slice(0,30).join(", ")}${L.length>30?" and "+(L.length-30)+" more":""}</div>`):""})()}
   ${f("Holds",`<div class="row"><span>${esc(what)}${t.parent&&(c.children.get(t.id)||[]).length?" (with the tags inside)":""}</span><span class="sp"></span>${t.parent||t.id===TG.ROOT_COLLS?`<button class="lnk" data-act="tgdo" data-id="${id}">Open</button>`:""}</div>`)}
  </div>`}
const tgPick=id=>{S.tgCur=id;paintContent();setTimeout(()=>{const r=document.querySelector(`#content [data-tid="${CSS.escape(id)}"]:not(.tgshort),#content .tgcell[data-id="${CSS.escape(id)}"]`);if(r&&document.activeElement&&!document.activeElement.closest("#insp"))r.focus({preventScroll:true})},0)};
async function tgSetShortcut(id,via,on){const r=(S.tags||[]).find(x=>x.id===id)||{id},cur=new Set(r.shortcuts||[]);if(on)cur.add(via);else cur.delete(via);
  const c=tagCat();await tgSave([{id,shortcuts:[...cur]}],on?"Shortcut added in “"+((c.byId.get(via)||{}).name||"")+"”.":"Shortcut removed.")}
function openTagShortcut(id){const c=tagCat(),t=c.byId.get(id);if(!t)return;const bad=new Set([id,t.parent,...TG.descendants(id,c),...(t.shortcuts||[])]);
  const opts=c.tags.filter(x=>!x.archived&&!bad.has(x.id)&&TG.rootOf(x.id,c)===TG.rootOf(id,c));
  openModal(`<h3 style="margin-top:0">Also show “${esc(t.name)}” in…</h3><input id="tgs_q" placeholder="Search tags" autocomplete="off" style="width:100%"><div id="tgs_l" class="mpk"></div><div class="row"><button id="tgs_c">Cancel</button></div>`);
  const paint=()=>{const q=g("tgs_q").value.trim().toLowerCase(),l=opts.filter(x=>!q||TG.pathOf(x.id,c).toLowerCase().includes(q)).slice(0,20);
    g("tgs_l").innerHTML=l.length?l.map(x=>`<button data-id="${esc(x.id)}"><span>${esc(x.name)}</span> <span class="mute dsm">${esc(TG.pathOf(x.id,c))}</span></button>`).join(""):`<p class="mute">No other place in this branch.</p>`};
  g("tgs_q").oninput=paint;paint();g("tgs_c").onclick=closeModal;g("tgs_l").onclick=async e=>{const b=e.target.closest("button[data-id]");if(!b)return;closeModal();await tgSetShortcut(id,b.dataset.id,true)};g("tgs_q").focus()}
/* keyboard in the tree: arrows move, Right and Left open and fold, Enter shows details, Tab and Shift-Tab indent and outdent,
   ⌘↑ and ⌘↓ (Ctrl on Windows) reorder */
document.addEventListener("keydown",async e=>{const r=e.target.closest&&e.target.closest("#content .tgrow[data-tid]");if(!r||tgselOn()||e.target.tagName==="INPUT")return;
  const all=[...document.querySelectorAll("#content .tgrow[data-tid]")],i=all.indexOf(r),id=r.dataset.tid,c=tagCat(),t=c.byId.get(id),mod=e.metaKey||e.ctrlKey;if(!t)return;
  const focus=x=>setTimeout(()=>{const n=document.querySelector(`#content .tgrow[data-tid="${CSS.escape(x)}"]:not(.tgshort)`);if(n)n.focus()},30);
  if(!mod&&(e.key==="ArrowDown"||e.key==="ArrowUp")){e.preventDefault();const n=all[i+(e.key==="ArrowDown"?1:-1)];if(n)n.focus();return}
  if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();S.tgOpen=S.tgOpen||{};if((c.children.get(id)||[]).length){S.tgOpen[id]=e.key==="ArrowRight";paintContent();focus(id)}else if(e.key==="ArrowLeft"&&t.parent){focus(t.parent)}return}
  if(e.key==="Enter"){e.preventDefault();tgPick(id);return}
  if(!t.parent||r.classList.contains("tgshort"))return;
  const sibs=(c.children.get(t.parent)||[]).filter(x=>!c.byId.get(x).archived),k=sibs.indexOf(id);
  if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();if(k>0){S.tgOpen=S.tgOpen||{};S.tgOpen[sibs[k-1]]=true;if(await tagMove([id],sibs[k-1]))focus(id)}return}
  if(e.key==="Tab"&&e.shiftKey){e.preventDefault();const p=c.byId.get(t.parent);if(p&&p.parent&&await tagMove([id],null,"after",p.id))focus(id);return}
  if(mod&&(e.key==="ArrowUp"||e.key==="ArrowDown")){e.preventDefault();const o=sibs[k+(e.key==="ArrowUp"?-1:1)];if(o&&await tagMove([id],null,e.key==="ArrowUp"?"before":"after",o))focus(id);return}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&S.view==="tags"&&S.tgCur&&!document.getElementById("modal").classList.contains("on")){S.tgCur=null;paintContent()}});
/* ---------- people carry tags (tags step 4) ----------
   A person's tags replace the old area and Work/Personal type for working out a sphere. Any tag may go on a person, groups too
   (Family, Friends, Church sit under Personal). The old fields stay, so nothing is lost. */
const personTagText=p=>{const c=tagCat();return(p.tags||[]).map(id=>c.byId.get(id)).filter(Boolean).map(t=>t.name).join(", ")};
function personTagRows(q){const c=tagCat(),ql=String(q||"").toLowerCase().trim();
  return c.tags.filter(t=>t.parent&&!t.archived&&(!ql||t.name.toLowerCase().includes(ql))).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,14)
    .map(t=>({k:"tag",id:t.id,title:t.name,meta:TG.pathOf(t.parent,c,false)||(TG.rootOf(t.id,c)===TG.ROOT_SPHERES?"Sphere":"Tag"),sphere:!!(t.legacy&&t.legacy.sphere)}))}
/* people and organizations both carry tags; `cl` is "people" or "orgs" */
async function personSetTags(p,tags,label,cl="people"){const was=(p.tags||[]).slice();p.tags=tags;upsertLocal(cl,p);await save(cl,p);render();
  if(label)toastUndo(label,async()=>{p.tags=was;upsertLocal(cl,p);await save(cl,p);render()})}
function personTagsRow(p,cl="people"){const c=tagCat();
  return`<span class="ptags">${(p.tags||[]).map(id=>c.byId.get(id)).filter(Boolean).map(t=>`<span class="chip">${t.legacy&&t.legacy.sphere?`<i class="dot" style="background:${tintFor("sphere:"+t.legacy.sphere)}"></i>`:""}${esc(t.name)}<button class="lnk" data-act="ptgrm" data-c="${cl}" data-id="${esc(p.id)}" data-t="${esc(t.id)}" title="Remove this tag" aria-label="Remove ${esc(t.name)}">×</button></span>`).join("")}<button class="lnk" data-act="ptgadd" data-c="${cl}" data-id="${esc(p.id)}">+ Tag…</button></span>`}
/* an organization's tags decide the sphere of the people at it, when they have no tags of their own */
const sphereOfOrg=o=>o&&Array.isArray(o.tags)&&o.tags.length?TG.sphereOfTags(o.tags,tagCat()):null;
/* the one-time move from area to tags: a backup downloads first, and nothing changes if it doesn't */
const AREA_SPH={"Veracross":0,"Gordon College":1,"Asbury Grove":2,"Core Homeschool":3},AREA_GROUP=["Family","Friends","Church"];
function peopleTagPlan(){if(localStorage.getItem("bj_ptags_no"))return null;const L=S.people.filter(p=>!p.ignored&&!(p.tags&&p.tags.length)&&(p.area in AREA_SPH||AREA_GROUP.includes(p.area)));
  if(!L.length)return null;const by={};L.forEach(p=>{by[p.area]=(by[p.area]||0)+1});return{people:L,by}}
async function backupFirst(why){const name=BR().slug+"-backup-before-"+why+"-"+today()+".json",data=JSON.stringify(backupBundle(),null,1);
  if(S.dl){try{await S.dl.save({filename:name,data});return true}catch(e){return false}}
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return true}catch(e){return false}}
async function tagPeopleFromArea(){const plan=peopleTagPlan();if(!plan)return;
  if(!await backupFirst("tags")){toast("The backup didn't download, so nothing changed. Try again, or use Data › Export first.",7000);return}
  let c=tagCat();const pers=c.bySphere.get(SPHERES[4]),gid={},recs=[];
  for(const g of AREA_GROUP){if(!plan.people.some(p=>p.area===g))continue;const have=c.tags.find(t=>t.group&&!t.archived&&t.name.toLowerCase()===g.toLowerCase()&&TG.rootOf(t.id,c)===TG.ROOT_SPHERES);
    if(have)gid[g]=have.id;else{gid[g]=uid("t");recs.push({id:gid[g],group:true,name:g,branch:TG.ROOT_SPHERES,parent:pers&&c.byId.has(pers)?pers:TG.ROOT_SPHERES,order:Date.now()+recs.length})}}
  if(recs.length){S.tags=S.tags||[];for(const r of recs){upsertLocal("tags",r);await save("tags",r)}S._tc=null;c=tagCat()}
  const snap=plan.people.map(p=>({p,was:p.tags}));
  for(const p of plan.people){const id=p.area in AREA_SPH?c.bySphere.get(SPHERES[AREA_SPH[p.area]]):gid[p.area];if(!id||!c.byId.has(id))continue;p.tags=[id];upsertLocal("people",p)}
  for(let i=0;i<plan.people.length;i+=15)await Promise.all(plan.people.slice(i,i+15).map(p=>save("people",p)));
  render();toastUndo("Tagged "+plan.people.length+" people from their area"+(recs.length?" and added the groups "+recs.map(r=>r.name).join(", ")+" under Personal":"")+".",async()=>{
    for(const{p,was}of snap){if(was===undefined)delete p.tags;else p.tags=was;upsertLocal("people",p);await save("people",p)}
    for(const r of recs){S.tags=(S.tags||[]).filter(x=>x.id!==r.id);await del("tags",r.id)}S._tc=null;render()})}
/* the owner's chosen tree (docs/decisions.md, 2026-12-02), offered once while nothing has been arranged yet */
function tgTreePlan(){if((S.tags||[]).length||localStorage.getItem("bj_tgplan_no"))return null;const c=tagCat(),f=n=>c.tags.find(t=>t.legacy&&t.legacy.sphere&&t.name.toLowerCase()===n);
  const work=["veracross","gordon college"].map(f).filter(Boolean),pers=f("personal"),under=["asbury grove","core homeschool learning"].map(f).filter(Boolean);
  if(!work.length&&!(pers&&under.length))return null;
  const text=[work.length?"Work › "+work.map(t=>t.name).join(", "):"",pers&&under.length?"Personal › "+under.map(t=>t.name).join(", "):""].filter(Boolean).join("; ");
  return{text,run:async()=>{const id=uid("t"),recs=[];if(work.length){recs.push({id,group:true,name:"Work",branch:TG.ROOT_SPHERES,parent:TG.ROOT_SPHERES,order:0});work.forEach((t,i)=>recs.push({id:t.id,parent:id,order:i}))}
    if(pers&&under.length){recs.push({id:pers.id,parent:TG.ROOT_SPHERES,order:1});under.forEach((t,i)=>recs.push({id:t.id,parent:pers.id,order:i}))}
    await tgSave(recs,"Arranged: "+text+".")}}}
function tgselBar(){const ids=Object.keys(S.tgsel.ids),n=ids.length,sh=S.tgshown||[],all=sh.length&&sh.every(id=>S.tgsel.ids[id]),c=tagCat(),colls=n>1&&ids.every(id=>{const t=c.byId.get(id);return t&&t.legacy&&t.legacy.coll});
  return`<div class="panel bulkbar tselbar" style="padding:var(--s2) var(--s3)"><div class="row"><label><input type="checkbox" data-act="tgsall" ${all?"checked":""}> Select all</label><span class="mute">${n?n+" selected":sh.length+" shown"}</span><span class="sp"></span>${n?`<span class="mwrap"><button class="lnk" data-act="imenu" aria-haspopup="menu">More ▾</button><div class="menu imenu" role="menu"><button data-act="tgbulk" data-v="move" role="menuitem">Move To…</button>${colls?`<button data-act="tgbulk" data-v="merge" role="menuitem">Merge…</button>`:""}</div></span>`:""}<button class="lnk" data-act="tgselect">Cancel</button></div></div>`}
document.addEventListener("click",e=>{if(!tgselOn())return;const r=e.target.closest&&e.target.closest("#content .tgrow.selrow");if(!r||e.target.closest("a,.menu,[data-act=tgtog]"))return;
  e.preventDefault();e.stopPropagation();const id=r.dataset.tid;if(S.tgsel.ids[id])delete S.tgsel.ids[id];else S.tgsel.ids[id]=true;paintContent()},true);
/* save tag records, with one Undo for all of them */
async function tgSave(recs,label){S.tags=S.tags||[];const was=recs.map(r=>{const o=(S.tags||[]).find(x=>x.id===r.id);return o?JSON.parse(JSON.stringify(o)):{id:r.id,_new:1}});
  for(const r of recs){const o={...((S.tags||[]).find(x=>x.id===r.id)||{}),...r};upsertLocal("tags",o);await save("tags",o)}
  S._tc=null;render();
  if(label)toastUndo(label,async()=>{for(const w of was){if(w._new){S.tags=(S.tags||[]).filter(x=>x.id!==w.id);await del("tags",w.id)}else{upsertLocal("tags",w);await save("tags",w)}}S._tc=null;render()})}
/* move tags inside another (at the end). Returns false and says why if a move isn't allowed. */
async function tagMove(ids,dest,how,target){S.tags=S.tags||[];const edge=how&&how!=="inside",before=JSON.parse(JSON.stringify(S.tags));let recs=[];
  // work out each move on a local copy (later moves see earlier ones), then put the copy back and save for real, so Undo knows what was there
  for(const id of ids){S._tc=null;const r=TG.placeRecords(id,edge?target:dest,edge?how:"inside",tagCat());
    if(typeof r==="string"){S.tags=before;S._tc=null;toast(r,6000);return false}
    r.forEach(x=>upsertLocal("tags",{...(S.tags.find(y=>y.id===x.id)||{}),...x}));recs=recs.filter(x=>!r.some(y=>y.id===x.id)).concat(r)}
  S.tags=before;S._tc=null;const c=tagCat(),d=c.byId.get(edge?(c.byId.get(target)||{}).parent:dest);
  await tgSave(recs,(ids.length>1?ids.length+" tags":"“"+((c.byId.get(ids[0])||{}).name||"Tag")+"”")+(edge?" moved.":" moved into “"+(d?d.name:"")+"”."));return true}
function openTagMove(ids){const c=tagCat(),bad=new Set(ids.flatMap(id=>[id,...TG.descendants(id,c)]));
  const opts=c.tags.filter(t=>!t.archived&&!bad.has(t.id)&&ids.every(id=>!TG.moveProblem(id,t.id,c)));
  openModal(`<h3 style="margin-top:0">Move ${ids.length>1?ids.length+" tags":"“"+esc((c.byId.get(ids[0])||{}).name||"")+"”"} into…</h3><input id="tgm_q" placeholder="Search tags" autocomplete="off" style="width:100%"><div id="tgm_l" class="mpk"></div><div class="row"><button id="tgm_c">Cancel</button></div>`);
  const paint=()=>{const q=g("tgm_q").value.trim().toLowerCase(),l=opts.filter(t=>!q||TG.pathOf(t.id,c).toLowerCase().includes(q)).slice(0,20);
    g("tgm_l").innerHTML=l.length?l.map(t=>`<button data-id="${esc(t.id)}"><span>${esc(TG.isBuiltInRoot(t.id)?"Top level":t.name)}</span> <span class="mute dsm">${esc(t.parent?TG.pathOf(t.parent,c,false)||"Top level":"")}</span></button>`).join(""):`<p class="mute">Nowhere else in this branch to put ${ids.length>1?"them":"it"}.</p>`};
  g("tgm_q").oninput=paint;paint();g("tgm_c").onclick=closeModal;
  g("tgm_l").onclick=async e=>{const b=e.target.closest("button[data-id]");if(!b)return;closeModal();if(await tagMove(ids,b.dataset.id)&&S.tgsel)S.tgsel.ids={}};g("tgm_q").focus()}
/* New tag: on the Tags page, a tag (stored as a collection, so it has its own page), at the top level or inside another tag;
   on the Spheres page, a sphere, or a group that gathers spheres (Work) */
async function tagCreate(name,parent,type){name=String(name||"").trim();
  if(!name){toast("A tag needs a name.");return null}
  const c=tagCat(),p=c.byId.get(parent)||c.byId.get(TG.ROOT_COLLS),branch=TG.rootOf(p.id,c);
  if(c.tags.some(t=>!t.archived&&t.parent&&t.name.toLowerCase()===name.toLowerCase()&&TG.rootOf(t.id,c)===branch)){toast("There is already "+(branch===TG.ROOT_SPHERES?"a sphere or group":"a tag")+" called “"+name+"”.");return null}
  let id;
  if(branch===TG.ROOT_SPHERES&&type==="group"){id=uid("t");await tgSave([{id,group:true,name,branch,parent:p.id,order:Date.now()}],"Added the group “"+name+"”.");return id}
  if(branch===TG.ROOT_SPHERES){if(SPHERES.length>=SPH_MAX){toast("You can have up to "+SPH_MAX+" spheres. Use a group to organize them, or a collection.");return null}
    const sp="🔹 "+name;SPHERES.push(sp);await saveSpheres();id=TG.sphereTagId(sp)}
  else id=await ensureEntity("colls",name);
  S._tc=null;if(p.parent)await tgSave([{id,parent:p.id,order:Date.now()}]);else render();
  toast("Added “"+name+"”.");return id}
function openNewTag(parent){const c=tagCat(),sph=S.view==="tags"&&S.arg==="spheres",base=sph?TG.ROOT_SPHERES:TG.ROOT_COLLS;
  const opts=[...TG.descendants(base,c)].map(id=>c.byId.get(id)).filter(t=>t&&!t.archived).sort((a,b)=>TG.pathOf(a.id,c,false).localeCompare(TG.pathOf(b.id,c,false)));
  const where=parent&&c.byId.has(parent)&&TG.rootOf(parent,c)===base?parent:base;
  openModal(`<h3 style="margin-top:0">${sph?"New sphere":"New tag"}</h3><div class="f"><label for="nt_n">Name</label><input id="nt_n" autocomplete="off">
  <label for="nt_p">Inside</label><select id="nt_p"><option value="${esc(base)}" ${where===base?"selected":""}>Top level</option>${opts.map(t=>`<option value="${esc(t.id)}" ${t.id===where?"selected":""}>${esc(TG.pathOf(t.id,c,false))}</option>`).join("")}</select>
  ${sph?`<label>Type</label><div id="nt_t"><div><label><input type="radio" name="nt_ty" value="leaf" checked> Sphere (items have exactly one)</label></div><div><label><input type="radio" name="nt_ty" value="group"> Group (gathers spheres, such as Work)</label></div></div>`:""}</div>
  <p class="mute dsm">${sph?"Every item has one sphere. A group gathers spheres so you can see them together.":"A tag holds items, and can hold other tags. Its page shows everything in it; its settings are there too."}</p>
  <div class="row"><button class="pri" id="nt_ok">${sph?"Add":"Add Tag"}</button><button id="nt_c">Cancel</button></div>`);
  g("nt_c").onclick=closeModal;g("nt_n").focus();
  const go=async()=>{const ty=(document.querySelector('input[name="nt_ty"]:checked')||{}).value;const id=await tagCreate(g("nt_n").value,g("nt_p").value,ty==="group"?"group":"leaf");if(id){closeModal();S.tgOpen=S.tgOpen||{};S.tgOpen[g("nt_p")?g("nt_p").value:""]=true}};
  g("nt_ok").onclick=go;g("nt_n").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();go()}}}
async function tagRename(id){const c=tagCat(),t=c.byId.get(id);if(!t)return;
  if(t.legacy&&t.legacy.sphere){sphereModal("edit");return}
  const nn=await askText("Rename “"+t.name+"”",t.name);if(!nn||!nn.trim()||nn.trim()===t.name)return;
  if(t.group){await tgSave([{id,name:nn.trim()}],"Renamed to “"+nn.trim()+"”.");return}
  const co=S.colls.find(x=>x.id===id);if(co){const was=co.name;co.name=nn.trim();upsertLocal("colls",co);await save("colls",co);render();toastUndo("Renamed to “"+co.name+"”.",async()=>{co.name=was;upsertLocal("colls",co);await save("colls",co);render()})}}
/* deleting a group keeps what was inside it: those tags move up one level */
async function tagDeleteGroup(id){const c=tagCat(),t=c.byId.get(id);if(!t||!t.group)return;
  const kids=c.children.get(id)||[];
  if(!t.parent){if(TG.isBuiltInRoot(id))return;if(kids.length){toast("Move or delete the tags inside “"+t.name+"” first.");return}
    if(await ask("Delete the branch “"+t.name+"”? It's empty; no items change.","Delete"))await tgSave([{id,deletedAt:Date.now()}],"Deleted the branch “"+t.name+"”.");return}if(!await ask("Delete the group “"+t.name+"”? "+(kids.length?"The "+kids.length+" tag"+(kids.length>1?"s":"")+" inside move up one level. ":"")+"No items change.","Delete"))return;
  await tgSave([...kids.map((k,i)=>({id:k,parent:t.parent,order:Date.now()+i})),{id,deletedAt:Date.now()}],"Deleted the group “"+t.name+"”.")}
function tgFilterTasks(id){const c=tagCat(),k="list-tasks",cur=(S.filt[k]||{}).tag,v=TG.pathOf(id,c,false);
  S.filt[k]={...(S.filt[k]||{}),tag:cur===v&&S.view==="list"&&S.arg==="tasks"?"":v};S.tabs[k]=S.tabs[k]||"Open";if(location.hash==="#list:tasks")route();else location.hash="#list:tasks"}
function tgOpenTag(id){const c=tagCat(),t=c.byId.get(id);if(!t)return;
  if(t.legacy&&t.legacy.coll){location.hash="#coll:"+id;return}
  if(t.id===TG.ROOT_COLLS){location.hash="#tags";return}
  // every tag and sphere has its own page; a group that only gathers spheres (Work) folds and unfolds
  if(t.parent&&(t.legacy||TG.rootOf(id,c)!==TG.ROOT_SPHERES)){location.hash="#tag:"+id;return}
  S.tgOpen=S.tgOpen||{};S.tgOpen[id]=S.tgOpen[id]===false;paintContent()}
/* drag a tag: the middle of another moves it inside (two collections can also merge); the top or bottom edge reorders */
(function(){let src=null;const rowOf=n=>n&&n.closest?n.closest("#content .tgrow[data-tid]"):null;
  const zone=(r,e)=>{const b=r.getBoundingClientRect(),y=(e.clientY-b.top)/b.height;return y<.25?"before":y>.75?"after":"inside"};
  const clear=()=>document.querySelectorAll(".tgrow.mdrop,.tgrow.tgbefore,.tgrow.tgafter").forEach(x=>x.classList.remove("mdrop","tgbefore","tgafter")),end=()=>{src=null;clear();document.querySelectorAll(".tgrow.dragging").forEach(x=>x.classList.remove("dragging"))};
  document.addEventListener("dragstart",e=>{const r=rowOf(e.target);if(!r||!r.draggable)return;src=r.dataset.tid;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",src)}catch(x){}r.classList.add("dragging")},true);
  document.addEventListener("dragover",e=>{if(!src)return;const r=rowOf(e.target);if(!r||r.dataset.tid===src){clear();return}const c=tagCat(),t=c.byId.get(r.dataset.tid);let z=zone(r,e);if(!t.parent)z="inside";
    e.preventDefault();const cls=z==="inside"?"mdrop":z==="before"?"tgbefore":"tgafter";if(!r.classList.contains(cls)){clear();r.classList.add(cls)}},true);
  document.addEventListener("drop",async e=>{if(!src)return;const r=rowOf(e.target);if(!r||r.dataset.tid===src)return;e.preventDefault();e.stopPropagation();const a=src,c=tagCat(),t=c.byId.get(r.dataset.tid);let z=zone(r,e);if(!t.parent)z="inside";end();
    const ta=c.byId.get(a),both=ta&&ta.legacy&&ta.legacy.coll&&t.legacy&&t.legacy.coll;
    if(z==="inside"&&both){openModal(`<h3 style="margin-top:0">Move inside or merge?</h3><p class="mute">“${esc(ta.name)}” onto “${esc(t.name)}”. Moving keeps both collections and puts one inside the other. Merging makes them one.</p><div class="row"><button class="pri" id="tgd_in">Move Inside</button><button id="tgd_mg">Merge…</button><button id="tgd_c">Cancel</button></div>`);
      g("tgd_c").onclick=closeModal;g("tgd_in").onclick=async()=>{closeModal();await tagMove([a],t.id)};g("tgd_mg").onclick=()=>openCollMerge([S.colls.find(x=>x.id===t.id),S.colls.find(x=>x.id===a)].filter(Boolean));return}
    if(z==="inside")await tagMove([a],t.id);else await tagMove([a],null,z,t.id)},true);
  document.addEventListener("dragend",end,true)})();
const PTYPES=["Work","Personal"];
const ptList=p=>Array.isArray(p&&p.ptype)?p.ptype:[];
function guessPtype(p){const w=new Set(),pe=new Set(),a=p.area||"";
  if(["Veracross","Gordon College"].includes(a))w.add("Work");if(["Family","Friends","Church","Asbury Grove","Core Homeschool"].includes(a))pe.add("Personal");
  const t=[p.company,relList(p).join(" "),p.context,p.role].join(" ").toLowerCase();
  if(/veracross|gordon|colleague|coworker|co-worker|client|manager|boss|my team|works? (with|at)|student|professor/.test(t))w.add("Work");
  if(/family|spouse|wife|husband|\bson\b|daughter|parent|sibling|friend|neighbor|church|cousin|aunt|uncle|grand/.test(t))pe.add("Personal");
  if(!w.size&&!pe.size){let wc=0,pc=0;V().filter(i=>(i.people||[]).includes(p.id)).forEach(i=>{if(/veracross|gordon/i.test(i.sphere||""))wc++;else pc++});if(wc>pc)w.add("Work");else if(pc)pe.add("Personal")}
  return[...(w.size?["Work"]:[]),...(pe.size?["Personal"]:[])]}
const ptVals=id=>[...document.querySelectorAll("#"+id+" button.on")].map(b=>b.dataset.v);
const ptypeMulti=(id,vals)=>`<span class="qb ptsel" id="${id}">${PTYPES.map(v=>`<button type="button" data-act="ptog" data-v="${v}" class="${vals.includes(v)?"on":""}">${v}</button>`).join("")}</span>`;
const PAREAS=["Family","Veracross","Gordon College","Asbury Grove","Core Homeschool","Friends","Church","Other","Unsorted"];
function pav(p,big){const sz=big?64:32;return photoUrl(p)?`<span class="avatar" style="width:${sz}px;height:${sz}px"><img src="${esc(photoUrl(p))}" alt="" referrerpolicy="no-referrer"></span>`:`<span class="avatar" style="width:${sz}px;height:${sz}px;font-size:${big?22:13}px;background:hsl(${hue(p.name)} 50% 42%)">${esc(initials(p.name))}</span>`}
/* ---------- task model: logged / due / completed, one record ---------- */
function localIso(){const d=new Date(Date.now()-new Date().getTimezoneOffset()*60000);return d.toISOString().slice(0,19)}
function loggedOf(i){return(i.loggedAt&&i.loggedAt.slice(0,10))||i.logged||(i.history&&i.history[0])||i.date||""}
function nmig(i){return Math.max((i.migs||[]).length,(i.history||[]).length)}
/* set a task's due: a day, or a week or month (stored as its Monday or 1st with dueKind; a month also keeps the older
   `monthly` flag so an older copy of the app reads it right). Never touches anything else. */
function setDue(it,kind,d){
  if(!d){it.due=null;delete it.dueKind;delete it.monthly;return}
  kind=kind==="week"||kind==="month"?kind:"day";it.due=DT.normDue(kind,d);
  if(kind==="day")delete it.dueKind;else it.dueKind=kind;
  if(kind==="month")it.monthly=true;else delete it.monthly}
function reschedule(it,d){
  if(!d){setDue(it,"day",null);return false}
  if(d===tday(it)&&!DT.isPeriod(it))return false;
  if(it.kind==="task"&&isOpen(it)){
    if(!it.loggedAt&&!it.logged)it.logged=loggedOf(it);
    it.migs=[...(it.migs||[]),{from:tday(it),to:d,at:localIso()}];
    it.history=[...new Set([...(it.history||[]),it.date])];
    delete it.ord;
  }
  it.date=d;setDue(it,"day",d);return true;
}
function fmtDT(s){if(!s)return"";const d=new Date(s);return d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",...(d.getFullYear()!==new Date().getFullYear()?{year:"numeric"}:{})})+(s.length>10?", "+d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}):"")}
function mergeTasks(keep,others){
  const all=[keep,...others];
  keep.logged=all.map(loggedOf).filter(Boolean).sort()[0];
  const la=all.map(x=>x.loggedAt).filter(Boolean).sort()[0];if(la)keep.loggedAt=la;
  keep.history=[...new Set(all.flatMap(x=>[...(x.history||[]),...(x===keep?[]:[x.date])]))].filter(d=>d&&d!==keep.date).sort();
  keep.migs=all.flatMap(x=>x.migs||[]).sort((a,b)=>(a.at||"").localeCompare(b.at||""));
  keep.star=all.some(x=>x.star);
  ["people","events","related","colls"].forEach(f=>keep[f]=[...new Set(all.flatMap(x=>x[f]||[]))]);
  const ds=[...new Set(all.map(x=>(x.detail||"").trim()).filter(Boolean))];keep.detail=ds.join("\n");
}
async function autoDedupeTasks(){
  const groups=new Map();
  V().filter(i=>i.kind==="task"&&isOpen(i)).forEach(i=>{const k=evKey(i.text);if(k.length>=6){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}});
  let n=0;
  for(const g of groups.values()){if(g.length<2)continue;
    g.sort((a,b)=>tday(b).localeCompare(tday(a))||((b.detail||"").length-(a.detail||"").length));
    const keep=g[0],others=g.slice(1);mergeTasks(keep,others);
    for(const o of others){S.items=S.items.filter(i=>i.id!==o.id);await del("items",o.id);n++}
    S._m=null;await saveItem(keep)}
  if(n){toast("Merged "+n+" duplicate task"+(n>1?"s":"")+" into single records (history kept)",5000);render()}
}
const _wc=new Map();
function whoGuess(it){if(it.kind!=="event"||!S.people||!S.people.length)return{whose:"mine"};const k=it.id+"|"+it.text+"|"+S.people.length;let g=_wc.get(k);if(!g){g=ownerGuess(it);_wc.set(k,g)}return g}
function setWhose(it,v){it.whose=v;it.whoseAuto=false}
const whoseOf=it=>it.whose||whoGuess(it).whose;
const whoPersonOf=it=>it.whose?it.whoPerson:whoGuess(it).who;
function ownerGuess(it){
  const ps=(S.people||[]).filter(p=>!p.isSelf&&p.kind!=="group");
  const t=String(cleanTitle(it).t||"").trim();
  const find=nm=>{nm=String(nm).toLowerCase();return ps.find(p=>{const names=[p.name,...(p.akas||[]),...nicksOf(p)].map(x=>String(x).toLowerCase());const f=String(p.name).split(/\s+/)[0].toLowerCase();return names.includes(nm)||(f===nm&&ps.filter(q=>String(q.name).split(/\s+/)[0].toLowerCase()===f).length===1)})};
  let m=t.match(/^([A-Z][\w'.-]*(?:\s[A-Z][\w'.-]*)?)\s*:\s*\S/);
  if(m){const p=find(m[1]);if(p)return{whose:"other",who:p.id}}
  m=t.match(/^([A-Z][\w.-]*)['’]s\s/);
  if(m){const p=find(m[1]);if(p)return{whose:"other",who:p.id}}
  /* family member named anywhere in the title, and Ian not named and not a shared event */
  const shared=/\b(we|our|us|family|everyone|all of us|date night|ian|ian’s|ian's)\b/i.test(t);
  if(!shared){const fam=ps.filter(p=>p.area==="Family"||/family|spouse|wife|son|daughter|child|kid/i.test([p.rel,...(p.rels||[])].join(" ")));
    const hit=fam.find(p=>[p.name.split(/\s+/)[0],...(p.akas||[]),...nicksOf(p)].some(n=>n&&n.length>=3&&new RegExp("(^|[^A-Za-z])"+reEsc(n)+"($|[^A-Za-z])","i").test(t)));
    if(hit)return{whose:"other",who:hit.id}}
  return{whose:"mine"};
}
const EVF_KEY="bj-evf";
function evf(){if(!S.evf){let o={};try{o=JSON.parse(localStorage.getItem(EVF_KEY)||"{}")}catch(e){}S.evf={whose:o.whose||"",sphere:o.sphere||""}}return S.evf}
function setEvf(k,v){const f=evf();if(k==="clear"){f.whose="";f.sphere=""}else f[k]=v;try{localStorage.setItem(EVF_KEY,JSON.stringify(f))}catch(e){}paintContent()}
function evfPass(i){const f=evf();if(f.whose&&whoseOf(i)!==f.whose)return false;if(f.sphere&&(i.sphere||DEFAULT_SPHERE)!==f.sphere)return false;return true}
function evfBar(all){
  if(!all.length)return"";const f=evf();
  const sph=SPHERES.filter(x=>all.some(i=>(i.sphere||DEFAULT_SPHERE)===x)||x===f.sphere);
  const sg=(k,opts)=>`<span class="seg">${opts.map(([v,l])=>`<button data-act="evfset" data-k="${k}" data-v="${v}" class="${f[k]===v?"on":""}">${l}</button>`).join("")}</span>`;
  const on=f.whose||f.sphere;
  return`<div class="evf">${sg("whose",[["","All"],["mine",SVGI.userM+"Mine"],["other",SVGI.userO+"Others'"]])}<select class="pillsel ${f.sphere?"on":""}" data-act="evfsel" data-k="sphere"><option value="">All spheres</option>${sph.map(x=>`<option value="${esc(x)}" ${f.sphere===x?"selected":""}>${esc(x)}</option>`).join("")}</select>${on?`<button class="lnk" data-act="evfset" data-k="clear" data-v="">Clear</button>`:""}</div>`}
function fixTime(it){
  if(it.kind!=="event")return false;let ch=false;
  if(it.whose===undefined&&S.people&&S.people.length){const g=ownerGuess(it);it.whose=g.whose;it.whoseAuto=true;if(g.who){it.whoPerson=g.who;it.people=it.people||[];if(!it.people.includes(g.who))it.people.push(g.who)}ch=true}
  if(it.sub===undefined){it.sub=MEETRE.test(it.text||"")?"meeting":"event";ch=true}
  if(it.etype===undefined){it.etype=guessEtype(it);it.etypeAuto=true;ch=true}
  if(it.time){const n=normRange(it.time);if(n&&n!==it.time){it.time=n;ch=true}}
  else if(it.detail){const d=it.detail.trim();if(d.length<=24&&(/^all[ -]?day$/i.test(d)||new RegExp("^"+TPAT+"(?:\\s*[-–]\\s*"+TPAT+")?$","i").test(d))){it.time=normRange(d);it.detail="";ch=true}}
  if(!it.time){const m=String(it.text||"").match(TIMERE);if(m){it.time=normRange(m[1]);it.text=it.text.replace(TIMERE,"");ch=true}}
  return ch}
async function sweepTimes(){let n=0;for(const i of S.items.slice()){if(fixTime(i)){upsertLocal("items",i);await save("items",i);n++}}if(n){S._m=null;render()}}
/* ---------- notes on events, editor, auto-tagging ---------- */
const evNotes=ev=>V().filter(i=>i.kind==="note"&&(i.events||[]).includes(ev.id)).sort((a,b)=>(a.loggedAt||"").localeCompare(b.loggedAt||"")||(a.created||0)-(b.created||0));
function noteEditor(it){const big=it.kind!=="task",pv=mdStart(it.id,it.detail,S.mdPrev);return`<div class="nedit mdwrap ${big?"":"sm"}"><div class="tb"><button data-act="ed" data-v="bullet" title="Bulleted list for the selected lines">• List</button><button data-act="ed" data-v="num" title="Numbered list for the selected lines">1. List</button><button data-act="ed" data-v="indent" title="Indent (makes a sub-list)">⇥</button><button data-act="ed" data-v="outdent" title="Outdent">⇤</button><button data-act="ed" data-v="head" title="Make the line a heading">H</button><button data-act="ed" data-v="bold" title="Bold the selection"><b>B</b></button><button data-act="ed" data-v="time" title="Insert the current time">Time</button><button data-act="edimg" title="Insert an image here">Image</button><input type="file" accept="image/*" hidden data-act="edimgfile"><span class="mute t-foot" >Markdown. People, events and collections are tagged when you click out.</span><button type="button" class="mdtog" data-act="mdtog" title="Switch between the Markdown text and the formatted view">${pv?"Markdown":"Formatted"}</button></div><textarea data-f="detail" ${pv?"hidden":""} placeholder="${it.kind==="note"?"Write your note…":"Notes"}">${esc(it.detail||"")}</textarea><div class="mdp mkd" ${pv?"":"hidden"}>${pv?(inlineImgs(mdRender(it,it.detail||""),1)||'<span class="mute">Nothing yet.</span>'):""}</div></div>`}
function growTa(t){const h0=t.offsetHeight,min=t.closest(".nedit.sm")?140:320;t.style.height="auto";t.style.height=Math.max(t.scrollHeight+2,min,h0)+"px"}
function edCmd(ta,c){
  const v=ta.value;let a=ta.selectionStart,b=ta.selectionEnd;const ls=v.lastIndexOf("\n",a-1)+1;let le=v.indexOf("\n",b);if(le<0)le=v.length;
  if(c==="time"){const t=new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});ta.setRangeText(t+" ",a,b,"end")}
  else if(c==="bold"){const sel=v.slice(a,b);if(/^\*\*[\s\S]*\*\*$/.test(sel)&&sel.length>4)ta.setRangeText(sel.slice(2,-2),a,b,"select");else if(sel)ta.setRangeText("**"+sel+"**",a,b,"select");else{ta.setRangeText("****",a,b,"end");ta.setSelectionRange(a+2,a+2)}}
  else{const lines=v.slice(ls,le).split("\n");let k=0;
    const num=lines.every(l=>!l.trim()||/^\s*\d+[.)] /.test(l));
    const hd=lines.every(l=>!l.trim()||/^#{1,4} /.test(l));
    const block=lines.map(l=>{
      if(c==="bullet")return/^\s*[•\-*] /.test(l)?l.replace(/^(\s*)[•\-*] /,"$1"):l.replace(/^(\s*)(\d+[.)] )?/,"$1- ");
      if(c==="num")return num?l.replace(/^(\s*)\d+[.)] /,"$1"):(l.trim()?l.replace(/^(\s*)([•\-*] |\d+[.)] )?/,(m0,sp)=>sp+(++k)+". "):l);
      if(c==="head")return hd?l.replace(/^#{1,4} /,""):(l.trim()?"## "+l.replace(/^#{1,4} /,""):l);
      return c==="indent"?"  "+l:l.replace(/^ {1,2}/,"")}).join("\n");
    ta.setRangeText(block,ls,le,"select")}
  ta.focus();growTa(ta);ta.dispatchEvent(new Event("change",{bubbles:true}));
}
function evNotesSec(ev){const ns=evNotes(ev);return`<label>Notes on this event</label><div><div class="evn">${ns.length?ns.map(n=>itemRow(n,{})).join(""):`<span class="mute">None yet.</span>`}</div><button data-act="newnote" data-id="${esc(ev.id)}">+ Add note to this event</button></div>`}
async function newNoteFor(ev){
  const c=cleanTitle(ev),now=localIso();
  const n={id:uid("i"),kind:"note",text:"Notes: "+c.t,detail:"",date:ev.date,sphere:ev.sphere||DEFAULT_SPHERE,people:[...(ev.people||[])],events:[ev.id],related:[],colls:[...(ev.colls||[])],created:Date.now(),loggedAt:now,history:[],src:{name:"Added on event"}};
  await saveItem(n);return n}
const EVSTOP=new Set("with from that this have will your about into over under after before event meeting lunch dinner call".split(" "));
async function autoTag(it){
  if(!it||it.kind==="event"&&false)return;
  const txt=(it.text||"")+"\n"+(it.detail||"");const added=[];
  const NOT=new Set([...WDL,...MON,"Today","Tomorrow","And","The","But","Said","Told","Asked","Wants","Called","Mentioned"].map(x=>x.toLowerCase()));
  const pctx={sphere:it.sphere,people:it.people,unresolved:[]};findPeople(txt,pctx).filter(id=>{const p=S.people.find(x=>x.id===id);if(!p||p.name.trim().includes(" "))return true;const m=txt.match(new RegExp("\\b"+reEsc(p.name)+"\\s+([A-Z][a-z]{2,})\\b"));return !(m&&!NOT.has(m[1].toLowerCase()))}).forEach(id=>{if(!(it.people||[]).includes(id)){it.people=[...(it.people||[]),id];added.push(pname(id))}});
  S.colls.forEach(c=>{if(new RegExp("\\b"+reEsc(c.name)+"\\b","i").test(txt)&&!(it.colls||[]).includes(c.id)){it.colls=[...(it.colls||[]),c.id];added.push("#"+c.name)}});
  if(it.kind!=="event"){
    const lc=txt.toLowerCase(),tms=[...txt.matchAll(new RegExp("\\b("+TPAT+")","gi"))].map(m=>normTime(m[1])).filter(Boolean);
    V().filter(e=>e.kind==="event"&&e.id!==it.id&&Math.abs((pd(e.date)-pd(it.date||today()))/864e5)<=1&&!(it.events||[]).includes(e.id)).forEach(e=>{
      const c=cleanTitle(e),words=evKey(c.t).split(" ").filter(w=>w.length>=4&&!EVSTOP.has(w));
      const hit=words.filter(w=>lc.includes(w)).length;
      const byWords=words.length&&hit>=Math.max(1,Math.ceil(words.length/2))&&(hit>=2||words.length===1||e.date===it.date);
      const byTime=c.time&&tms.includes(normTime(c.time))&&e.date===it.date;
      const byPeople=e.date===it.date&&(e.people||[]).length&&(e.people||[]).some(p=>(it.people||[]).includes(p))&&hit>=1;
      if(byWords||byTime||byPeople){it.events=[...(it.events||[]),e.id];added.push(evLabel(e))}});
  }
  if(pctx.unresolved.length)setTimeout(()=>resolveAmbig(it,pctx.unresolved),400);
  if(added.length){await saveItem(it);toast("Tagged: "+added.slice(0,4).join(", ")+(added.length>4?" +"+(added.length-4):""),4000);render()} /* render waits while you type */
}
/* ---------- archive, confirm, tabs, tint, sensitivity, picker, people review ---------- */
const MONTHS_L=["January","February","March","April","May","June","July","August","September","October","November","December"];
function monthLog(d){const[y,m]=String(d).split("-").map(Number);return MONTHS_L[m-1]+(y!==pd(today()).getFullYear()?" "+y:"")+" log"}
function ask(msg,ok){return new Promise(res=>{let b=document.getElementById("ask");if(b)b.remove();b=document.createElement("div");b.id="ask";b.className="askbar";b.innerHTML=`<div style="margin-bottom:8px">${esc(msg)}</div><div class="row"><button class="pri" id="ask_ok">${ok||"OK"}</button><button id="ask_no">Cancel</button></div>`;document.body.appendChild(b);const done=v=>{b.remove();res(v)};b.querySelector("#ask_ok").onclick=()=>done(true);b.querySelector("#ask_no").onclick=()=>done(false)})}
function askText(msg,val){return new Promise(res=>{let b=document.getElementById("ask");if(b)b.remove();b=document.createElement("div");b.id="ask";b.className="askbar";b.innerHTML=`<div style="margin-bottom:6px">${esc(msg)}</div><input id="ask_in" value="${esc(val||"")}" style="width:100%;margin-bottom:8px"><div class="row"><button class="pri" id="ask_ok">Save</button><button id="ask_no">Cancel</button></div>`;document.body.appendChild(b);const i=b.querySelector("#ask_in");i.focus();i.select();const done=v=>{b.remove();res(v)};b.querySelector("#ask_ok").onclick=()=>done(i.value);b.querySelector("#ask_no").onclick=()=>done(null);i.onkeydown=e=>{if(e.key==="Enter")done(i.value)}})}
const ARCH_MSG="Archived items are kept for 30 days, then deleted for good. You can restore them from Archived in the sidebar.";
async function archiveItem(it){it.archivedAt=Date.now();delete S.expanded[it.id];if(S.sel===it.id)S.sel=null;await saveItem(it);toastUndo("Archived (kept 30 days).",async()=>{delete it.archivedAt;await saveItem(it)});render()}
async function archiveEnt(c,x){x.archivedAt=Date.now();upsertLocal(c,x);await save(c,x);toast("Archived. Restore it from Archived in the sidebar.",4000);render()}
function archCount(){return S.items.filter(i=>i.archivedAt).length+(S.arch_people||[]).length+(S.arch_colls||[]).length}
async function purgeArchive(){const lim=Date.now()-30*864e5;let n=0;
  for(const i of S.items.filter(i=>i.archivedAt&&i.archivedAt<lim)){S.items=S.items.filter(x=>x.id!==i.id);await del("items",i.id);n++}
  for(const c of["people","colls"]){const a=S["arch_"+c]||[];for(const x of a.filter(x=>x.archivedAt<lim)){S["arch_"+c]=S["arch_"+c].filter(y=>y.id!==x.id);await del(c,x.id);n++}}
  if(n){S._m=null;render()}}
function pageArchived(){
  const its=S.items.filter(i=>i.archivedAt).sort((a,b)=>b.archivedAt-a.archivedAt),pp=S.arch_people||[],cc=S.arch_colls||[];
  const left=t=>Math.max(0,30-Math.floor((Date.now()-t)/864e5))+" days left";
  const row=(c,id,label,t)=>`<div class="it"><span class="gl">🗄</span><div class="mid"><div class="ttl">${label}</div><div class="mute dsm">Archived ${esc(shortDate(ymd(new Date(t))))} · ${left(t)}</div></div><span class="ac acs"><button data-act="restore" data-c="${c}" data-id="${esc(id)}">↩ Restore</button><button class="warn" data-act="purgeone" data-c="${c}" data-id="${esc(id)}">Delete now</button></span></div>`;
  setTimeout(fillTrash,0);
  return`<p class="mute">${ARCH_MSG}</p>`+(!its.length&&!pp.length&&!cc.length?`<p class="mute">Nothing archived.</p>`:"")+`<div id="trashbox"></div>`+
   (its.length?`<h2 class="t-body" >Items <span class="c">${its.length}</span></h2>`+its.map(i=>row("items",i.id,(i.sensitive?ic("lock","lk")+" Sensitive "+esc(i.kind):esc(cleanTitle(i).t))+` <span class="mute">${esc(i.kind)} · ${esc(shortDate(i.date))}</span>`,i.archivedAt)).join(""):"")+
   (pp.length?`<h2 class="t-body" >People <span class="c">${pp.length}</span></h2>`+pp.map(p=>row("people",p.id,esc(p.name),p.archivedAt)).join(""):"")+
   (cc.length?`<h2 class="t-body" >Collections <span class="c">${cc.length}</span></h2>`+cc.map(p=>row("colls",p.id,esc(p.name),p.archivedAt)).join(""):"");
}
/* Deleted: soft-deleted records from the last 30 days (src/platform.ts, trash), with Restore */
async function fillTrash(){const box=g("trashbox");if(!box||!S.trash)return;let L=[];try{L=await S.trash.list(30)}catch(e){box.innerHTML=`<p class="mute">Couldn't load deleted items.</p>`;return}
  L=L.filter(r=>r.coll!=="drafts"&&r.coll!=="meta");if(!g("trashbox"))return;
  const nm=r=>{const d=r.data||{};return d.text||d.name||(d.item&&d.item.text)||r.id};
  box.innerHTML=L.length?`<h2 class="t-body">Deleted <span class="c">${L.length}</span></h2><p class="mute dsm">Kept for 30 days after you delete them.</p>`+L.map(r=>`<div class="it"><div class="mid"><div class="ttl">${esc(String(nm(r)).slice(0,120))} <span class="mute">${esc(r.coll==="items"?(r.data.kind||"item"):r.coll==="props"?"Inbox proposal":r.coll)}</span></div><div class="mute dsm">Deleted ${esc(shortDate(ymd(new Date(r.deleted_at))))}</div></div><span class="ac acs"><button data-act="trashrestore" data-c="${esc(r.coll)}" data-id="${esc(r.id)}">Restore</button></span></div>`).join(""):""}
async function restoreOne(c,id){
  if(c==="items"){const i=S.items.find(x=>x.id===id);if(i){delete i.archivedAt;await saveItem(i)}}
  else{const x=(S["arch_"+c]||[]).find(y=>y.id===id);if(x){delete x.archivedAt;S["arch_"+c]=S["arch_"+c].filter(y=>y.id!==id);upsertLocal(c,x);await save(c,x)}}
  toast("Restored");render()}
async function purgeOne(c,id){if(!await ask("Delete this for good? This can't be undone.","Delete now"))return;
  if(c==="items")S.items=S.items.filter(x=>x.id!==id);else S["arch_"+c]=(S["arch_"+c]||[]).filter(x=>x.id!==id);
  S._m=null;await del(c,id);render()}
/* ---------- tabs ---------- */
function hashTitle(h){const x=h.slice(1),i=x.indexOf(":"),v=i<0?x:x.slice(0,i),a=i<0?"":x.slice(i+1);
  if(v==="obj"||v==="event"||v==="item"){const it=itemById(a);return it?(it.sensitive?"Sensitive":cleanTitle(it).t.slice(0,28)):"Item"}
  if(v==="img")return"Image";if(v==="images")return"Images";
  if(v==="person"){const p=S.people.find(p=>p.id===a);return p?p.name:"Person"}
  if(v==="day")return a===today()?"Today":shortDate(a);if(v==="month")return a?monthLog(a+"-01"):"Month";
  return TITLES[v]||"Daily log"}
function tabBar(){return""} /* pop-out tabs retired (docs/DESIGN.md: where things open) */
function popOut(id){openFull(id)}
function saveTabs(){try{localStorage.setItem("bj-tabs",JSON.stringify(S.ptabs))}catch(e){}}
function loadPw(){try{if(localStorage.getItem("bj-sbc"))document.body.classList.add("sbc")}catch(e){}try{S.pw=localStorage.getItem("bj-pw")||"m"}catch(e){S.pw="m"}}
function loadTabs(){try{S.ptabs=(JSON.parse(localStorage.getItem("bj-tabs")||"[]")||[]).filter(t=>t&&t.h)}catch(e){S.ptabs=[]}}
function pageObj(){
  const x=itemById(S.arg);if(!x)return`<p>Item not found.</p>`;
  if(x.sensitive&&!S.reveal[x.id])return`<div class="panel"><p><b>Sensitive ${esc(x.kind)}</b> · ${esc(shortDate(x.date))}</p><p class="mute">${sensTip(x)}</p><button class="pri" data-act="reveal" data-id="${esc(x.id)}">Reveal</button></div>`;
  return docPage(x);
}
/* ---------- tint colours ---------- */
const TINT0={events:"#3b82f6",tasks:"#22c55e",notes:"#f59e0b"},SPH_PAL=["#6366f1","#0ea5e9","#84cc16","#f97316","#ec4899","#14b8a6","#a855f7"];
function tintFor(k){if(S.colors&&S.colors[k])return S.colors[k];if(TINT0[k])return TINT0[k];const n=k.replace(/^sphere:/,"");const i=SPHERES.indexOf(n);return SPH_PAL[(i<0?hue(n)%SPH_PAL.length:i)%SPH_PAL.length]}
const tintSw=k=>`<input type="color" class="swatch" data-act="tint" data-k="${esc(k)}" value="${tintFor(k)}" title="Change this box's background colour">`;
async function loadColors(){try{const wk=await S.db.doc("meta/weekly").get();S.lastWeekly=wk.exists?wk.data():null}catch(e){}try{const sw=await S.db.doc("meta/sweep").get();S.lastSweep=sw.exists?sw.data():null}catch(e){}try{const m=await S.db.doc("meta/colors").get();S.colors=m.exists?(m.data().c||{}):{}}catch(e){S.colors={}}}
async function setTint(k,v){S.colors=S.colors||{};S.colors[k]=v;try{await S.db.doc("meta/colors").set({c:S.colors})}catch(e){}paintContent()}
/* ---------- sensitive ---------- */
/* Possibly sensitive: src/sensitive.ts finds it, Review asks (sxFind); the app never hides an item by itself. */
const sensFind=it=>TS.findSensitive((it.text||"")+"\n"+(it.detail||""),S.maint&&S.maint.sensLearn);
function sensWhy(it){const f=sensFind(it);return f?TS.rationale(f):""}
const sensTip=it=>esc((it.sensWhy?"Marked sensitive: "+it.sensWhy.replace(/\.$/,"")+". ":"You marked this sensitive. ")+"Hidden in lists until you open it. To unmark, open it and click Sensitive.");
function maskRow(it,lead,ac){const k=it.kind==="event"?"event":it.kind==="task"?"task":"note";return`<div class="it" data-id="${esc(it.id)}">${lead}<div class="mid"><div class="ttl"><span class="sensx" data-act="reveal" title="${sensTip(it)}">${ic("lock")} Sensitive ${k}</span> <span class="mute dsm">${esc(shortDate(it.date))}</span></div></div>${ac}</div>`}
/* mark or unmark one item, with Undo; `why` is the owner's reason or the Review rationale */
async function setSensitive(it,on,why){const was={s:it.sensitive,set:it.sensSet,w:it.sensWhy};
  it.sensitive=!!on;it.sensSet=true;if(on){it.sensWhy=why||it.sensWhy||"";if(!it.sensWhy)delete it.sensWhy;if(isDocView()&&S.arg===it.id)S.reveal[it.id]=true}else delete it.sensWhy;
  await saveItem(it);paintContent();
  toastUndo(on?"Marked sensitive. Hidden in lists until opened.":"No longer sensitive.",async()=>{it.sensitive=was.s;it.sensSet=was.set;if(was.w)it.sensWhy=was.w;else delete it.sensWhy;await saveItem(it);paintContent()})}
/* ---------- picker ---------- */
function closePick(){document.querySelectorAll(".pickmenu").forEach(m=>m.remove())}
/* ---------- meeting section ---------- */
const MEETRE=/\b(mtg|meeting|1:1|1-1|sync|stand-?up|huddle|zoom|teams call|webinar|call w|call with|interview|office hours|check-?in|kickoff|retro|demo)\b/i;
function meetingSec(it){
  const tr=it.transcript||"",open=S.showTr&&S.showTr[it.id],id=esc(it.id),work=S.trWork&&S.trWork[it.id];
  const evb=S.mcp&&S.mcp.evernote?`<button data-act="trevernote" data-id="${id}" title="Search Evernote for this meeting's notes">🐘 ${tr?"Replace from":"Find in"} Evernote</button>`:"";
  const ai=tr?`<div class="mute" style="margin-top:var(--s1)">${work?"Pulling action items…":it.trSig?`Action items: ${it.trCount||0} sent to your Inbox.`:"No action items pulled yet."} ${S.sample&&!work?`<button data-act="trextract" data-id="${id}">${it.trSig?"Pull again":"Pull action items"}</button>`:""}</div>`:"";
  const sw=S.sumWork&&S.sumWork[it.id],sf=it.sumFmt||"para";
  const sumHd=S.sample?`<div class="sumhd"><span class="mute dsm">${sw?"Writing summary…":it.summary&&it.summaryAuto?"AI summary: "+esc((SUMFMT.find(x=>x[0]===sf)||SUMFMT[0])[1]).toLowerCase():""}</span><span class="sp"></span><button data-act="summenu" data-id="${id}" title="${tr?"Generate or regenerate the summary in a different format":"Add a transcript first"}" ${sw?"disabled":""}>✨ Summary ▾</button>${S.sumMenu===it.id?`<div class="summenu">${SUMFMT.map(([k,l])=>`<button data-act="sumgen" data-id="${id}" data-fmt="${k}" class="${sf===k&&it.summary&&it.summaryAuto?"on":""}">${l}${sf===k&&it.summary&&it.summaryAuto?" ✓":""}</button>`).join("")}</div>`:""}</div>`:"";
  return`<label>Summary</label><div class="sumw">${sumHd}${(()=>{const fv=S.sumEdit&&S.sumEdit[it.id]!==undefined?!S.sumEdit[it.id]&&!!it.summary:mdStart(null,it.summary);return`<div class="nedit sm mdwrap"><div class="mdbar"><span class="mute dsm">Markdown</span><button type="button" class="mdtog" data-act="mdtog" title="Switch between the Markdown text and the formatted view">${fv?"Markdown":"Formatted"}</button></div><textarea data-f="summary" ${fv?"hidden":""} placeholder="Summary: decisions, takeaways, next steps. Generated from the transcript, or type your own. Markdown works.">${esc(it.summary||"")}</textarea><div class="mdp mkd" ${fv?"":"hidden"}>${fv?mdRender(it,it.summary):""}</div></div>`})()}</div>
   <label>Transcript</label><div>${tr?`<button data-act="trtoggle" data-id="${id}">${open?"Hide transcript":"Show transcript"} <span class="mute">· ${tr.split(/\s+/).length.toLocaleString()} words</span></button> <button data-act="trclear" data-id="${id}" class="warn">Remove</button> ${S.sample?`<button data-act="trsum" data-id="${id}" ${sw?"disabled":""}>✨ ${it.summary?"Regenerate":"Generate"} summary</button> `:""}${evb}${open?`<pre class="trbox">${esc(tr)}</pre>`:`<span class="mute"> Hidden until you open it.</span>`}${ai}`:`<input type="file" accept=".txt,.vtt,.srt,.md" data-act="trfile" data-id="${id}"> <span class="mute">or</span> <button data-act="trpaste" data-id="${id}">Paste transcript</button> ${evb}${S.trPaste===it.id?`<textarea id="trta" style="min-height:240px;margin-top:var(--s1)" placeholder="Paste the transcript"></textarea><button class="pri" data-act="trsave" data-id="${id}">Save transcript and pull action items</button>`:""}`}</div>
   <label>Source link</label><div><input data-f="tlink" placeholder="Link to the recording, Zoom page, or Evernote note" value="${esc(it.tlink||"")}" style="width:min(100%,440px)"> ${it.tlink?`<a class="chip src" href="${esc(it.tlink)}" target="_blank" rel="noopener">⎘ Open</a>`:""}${it.tname?` <span class="mute dsm">${esc(it.tname)}</span>`:""}</div>`}
/* ---------- people: intelligence ---------- */
const RELS=["Spouse","Child","Parent","Sibling","Extended family","Friend","Neighbor","Church","Colleague","Manager","Direct report","Student","Client / partner","Acquaintance","Other"];
const AREA_OF_SPH={0:["Veracross"],1:["Gordon College"],2:["Asbury Grove","Church","Friends","Family"],3:["Core Homeschool"]};
const WORKW=/\b(meeting|mtg|deck|release|customer|kb|support|project|standup|review|roadmap|jira|ticket|agenda|sync|client|webinar|article|onboarding)\b/i,SOCW=/\b(get-?together|party|dinner|dessert|barbecue|bbq|church|game night|hang(ing)? out|visit|weekend|vacation|camp|kids|cookout|brunch|birthday|neighbors?|fire|campfire|porch)\b/i;
function pickPerson(tok,ids,t,ctx){
  ctx=ctx||{};const lt=tok.toLowerCase();const sc=[];
  const cands=ids.map(id=>S.people.find(p=>p.id===id)).filter(Boolean);
  const hasNick=p=>nicksOf(p).some(n=>n.toLowerCase()===lt);const nickHolders=cands.filter(hasNick).length;
  cands.forEach(p=>{let s=0;const a=p.area||"Unsorted";
    if(hasNick(p)&&nickHolders===1)s+=3;
    if(p.name.toLowerCase()===lt)s+=2;
    const sph=ctx.sphere?SPHERES.indexOf(ctx.sphere):-1;
    if(sph>=0&&sph<4){if(AREA_OF_SPH[sph].includes(a))s+=3;else s-=2}
    if(sph===SPHERES.length-1||sph===4){if(["Family","Friends","Church","Asbury Grove"].includes(a))s+=2;if(a==="Veracross")s-=2}
    if(WORKW.test(t)&&["Veracross","Gordon College"].includes(a))s+=2;
    if(SOCW.test(t)&&["Friends","Family","Church","Asbury Grove"].includes(a))s+=2;
    const co=(ctx.people||[]).map(id=>(S.people.find(x=>x.id===id)||{}).area).filter(x=>x&&x===a).length;s+=Math.min(2,co);
    const cw=(p.context||"").toLowerCase().split(/[^a-z0-9’']+/).filter(w=>w.length>=5&&!["works","with","from","們"].includes(w));if(cw.some(w=>t.toLowerCase().includes(w)))s+=2;
    if(p.company&&t.toLowerCase().includes(p.company.toLowerCase()))s+=2;
    s+=Math.min(2,cntFor("person",p.id)/10);sc.push([s,p])});
  sc.sort((a,b)=>b[0]-a[0]);
  if(sc.length&&sc[0][0]>=2&&(sc.length<2||sc[0][0]-sc[1][0]>=2))return sc[0][1].id;return null}
function ambigTokens(){const m={};S.people.filter(p=>!p.isSelf).forEach(p=>{const f=p.name.split(/\s+/)[0].toLowerCase();(m[f]=m[f]||[]).push(p.id);nicksOf(p).forEach(nk=>{if(nk.toLowerCase()!==f)(m[nk.toLowerCase()]=m[nk.toLowerCase()]||[]).push(p.id)})});Object.keys(m).forEach(k=>{m[k]=[...new Set(m[k])];if(m[k].length<2||k.length<3)delete m[k]});return m}
/* ---------- people review ---------- */
const rvOpt=()=>(S.maint&&S.maint.rv)||{last:false,rel:false,ctx:false,type:false};
function cuNeeds(p){const o=rvOpt(),n=[];if(!pFirst(p))n.push("a first name");if(o.last&&!pLast(p))n.push("a last name");if(o.rel&&!relList(p).length)n.push("relationship");if(o.ctx&&!p.context)n.push("how you know them");if(o.type){if(!ptList(p).length)n.push("Work / Personal type");else if(p.ptypeAuto)n.push("confirm Work / Personal (I guessed)")}return n}
function cuNeedsOld(p){const n=[];if(!p.name.trim().includes(" "))n.push("a full name");if(!relList(p).length)n.push("relationship");if(!p.context)n.push("how you know them");if(!ptList(p).length)n.push("Work / Personal type");else if(p.ptypeAuto)n.push("confirm Work / Personal (I guessed)");return n}
function cuQueue(){return S.people.filter(p=>p.kind!=="group"&&!p.isSelf&&!p.ignored&&!p.reviewed&&cuNeeds(p).length&&!(S.cuSkip||[]).includes(p.id))}
function whyRow(i,a,b){const ppl=(i.people||[]).filter(x=>x===a||x===b||!b);return`<div class="panel" style="margin:var(--s2) 0"><div class="mute">${esc(shortDate(i.date))} · ${esc(i.kind)}</div><div>${i.sensitive?ic("lock","lk")+" Sensitive entry":esc(cleanTitle(i).t.slice(0,160))}</div><div style="margin-top:var(--s1)">Tagged: ${(i.people||[]).map(x=>`<span class="chip">${esc(fname(x))} <button data-act="whyun" data-id="${esc(i.id)}" data-p="${esc(x)}" data-a="${esc(a)}" ${b?`data-b="${esc(b)}"`:""} title="Remove ${esc(fname(x))} from this entry" style="padding:0 4px">✕</button></span>`).join(" ")||"nobody"}</div></div>`}
function whyCo(a,b){const its=V().filter(i=>(i.people||[]).includes(a)&&(i.people||[]).includes(b)).sort((x,y)=>y.date.localeCompare(x.date));
  openModal(`<h3 style="margin-top:0">Why “${esc(fname(a))}” is often with “${esc(fname(b))}”</h3><p class="mute">Only because ${its.length} ${its.length===1?"entry has":"entries have"} both of them tagged. Nothing else is inferred. If a tag is wrong, press ✕ on it; the list and the count update. The date and text are unchanged.</p>${its.map(i=>whyRow(i,a,b)).join("")||`<p>No shared entries any more. That link is gone.</p>`}<div class="row" style="margin-top:8px"><span class="sp"></span><button data-act="mclose">Done</button></div>`)}
function whyIt(id,a){const i=S.items.find(x=>x.id===id);if(!i)return;openModal(`<h3 style="margin-top:0">Who is tagged on this entry</h3><p class="mute">Press ✕ to remove a wrong tag. To change the text, date or add people, open the entry from its day.</p>${whyRow(i,a,"")}<div class="row" style="margin-top:8px"><button data-act="whygo" data-k="day" data-id="${esc(i.date)}">Open day</button><span class="sp"></span><button data-act="mclose">Done</button></div>`)}
function pageCleanup(){
  const q=cuQueue();S.cuTotal=S.cuTotal||q.length;
  if(!q.length&&!S.cuCur)return`<h2 class="t-head" >All caught up</h2><p class="mute">Everyone has what you asked this review to check, or you skipped them. You can change what it checks on the Sweeps page. <button data-act="curesetskip">Review skipped again</button> <a href="#people">Back to people</a></p>`;
  const p=(S.cuCur&&S.people.find(x=>x.id===S.cuCur&&!x.isSelf))||q[0];S.cuCur=p.id;const inQ=q.includes(p),nd0=cuNeeds(p),nd={name:!pFirst(p)||(rvOpt().last&&!pLast(p)),rel:rvOpt().rel&&!relList(p).length,ctx:rvOpt().ctx&&!p.context,type:rvOpt().type&&(!ptList(p).length||!!p.ptypeAuto)},rv=k=>nd[k]?"rv":"";
  const mine=V().filter(i=>(i.people||[]).includes(p.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const co={};V().filter(i=>(i.people||[]).includes(p.id)).forEach(i=>(i.people||[]).forEach(x=>{if(x!==p.id)co[x]=(co[x]||0)+1}));
  const seen=Object.entries(co).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const rels=[...new Set([...(p.rel&&!RELS.includes(p.rel)?[p.rel]:[]),...RELS])];
  const same=S.people.filter(x=>x.id!==p.id&&x.name.split(/\s+/)[0].toLowerCase()===p.name.split(/\s+/)[0].toLowerCase());
  const need=nd0;
  return`<div class="panel"><p class="mute" style="margin:0">Check each person so I can tell people apart and guess who you mean by a first name. <span class="rvl">Highlighted</span> fields need a look; the rest look complete. Skip anyone you can’t place.</p></div>
  <p class="mute">${S.cuTotal-q.length+1} of ${S.cuTotal} to review${inQ?"":" · reviewed earlier ✓"}${need.length?" · this one still needs: <b>"+esc(need.join(", "))+"</b>":""}</p>
  <div class="panel" data-cu="${esc(p.id)}"><div class="row" style="align-items:center">${pav(p,1)}<div style="flex:1"><b class="t-head" >${esc(dispName(p))}</b><div class="mute">${esc([p.rel,p.role,p.company].filter(Boolean).join(" · ")||"Nothing recorded yet")}</div></div></div>
   <div class="edpg" style="margin-top:var(--s3)"><div class="ed2"><div class="edf"><label class="${rv("name")}" for="cu_first">First name</label><input class="${rv("name")}" id="cu_first" value="${esc(pFirst(p))}"></div><div class="edf"><label class="${rv("name")}" for="cu_last">Last name</label><input class="${rv("name")}" id="cu_last" value="${esc(pLast(p))}"></div></div>
   <details class="edmore" ${p.preferred||p.nick?"open":""}><summary>+ Preferred Name and Other Names</summary><div class="edf"><label for="cu_pref">Preferred name</label><input id="cu_pref" value="${esc(p.preferred||"")}" placeholder="Shown instead of the first name"></div><div class="edf"><label for="cu_nick">Other names</label><input id="cu_nick" value="${esc(p.nick||"")}" placeholder="Nicknames, separated by commas"><div class="edhint">Only helps the AI recognise this person in your writing.</div></div></details>
   <div class="edf"><label class="${rv("type")}">Type</label><div class="${rv("type")}">${ptypeMulti("cu_type",ptList(p).length?ptList(p):guessPtype(p))}</div></div>
   <div class="edf"><label class="${rv("rel")}">Relationship</label><div class="${rv("rel")}">${relMulti("cu_rel",relList(p))}</div></div>
   <div class="edf"><label class="${rv("ctx")}" for="cu_ctx">How I know them</label><textarea class="${rv("ctx")}" id="cu_ctx" placeholder="e.g. I work with them at Veracross">${esc(p.context||"")}</textarea>${!p.context&&ctxSuggest(p)?`<div class="edhint">Suggested: ${esc(ctxSuggest(p))} <button class="lnk" data-act="cuuse" data-v="${esc(ctxSuggest(p))}">Use</button></div>`:""}</div>
   <div class="edf"><label for="cu_co">Organization</label><div class="ed2"><select id="cu_co" data-addnew="organization"><option value="">—</option>${[...new Set([...(p.company?[p.company]:[]),...S.orgs.map(o=>o.name)])].sort().map(n=>`<option ${p.company===n?"selected":""}>${esc(n)}</option>`).join("")}</select><input id="cu_role" placeholder="Title there" aria-label="Title there" value="${esc(p.role||"")}"></div></div>
   <div class="edf"><label for="cu_email">Email</label><input id="cu_email" value="${esc(p.email||"")}"></div></div>
   <div class="mute" style="margin:var(--s2) 0 2px">Context${seen.length?" · often with "+seen.map(([id,n])=>`<a href="javascript:void 0" data-act="whyco" data-a="${esc(p.id)}" data-b="${esc(id)}" title="Why? See the ${n} shared entries">${esc(pname(id))} (${n})</a>`).join(", "):""}${p.email?" · "+esc(p.email):""}</div>${mine.length?mine.map(i=>`<div class="mute t-small" style="cursor:pointer" data-act="whyit" data-id="${esc(i.id)}" data-a="${esc(p.id)}" title="Open this entry to see or fix who is tagged">${esc(shortDate(i.date))} · ${i.sensitive?ic("lock","lk")+" Sensitive":esc(cleanTitle(i).t.slice(0,90))}</div>`).join(""):`<div class="mute t-small" >Not in any entries yet.</div>`}
   ${same.length?`<div class="mute" style="margin-top:var(--s2)">Others with this first name: ${same.map(x=>esc(x.name)).join(", ")}. If this is one of them, use Merge into.</div>`:""}
   <div class="row" style="margin-top:10px"><button data-act="cuback" ${(S.cuStack||[]).length?"":"disabled"}>← Back</button><button class="pri" data-act="cusave" data-id="${esc(p.id)}">Confirm and Next</button><button data-act="cuskip" data-id="${esc(p.id)}">Skip</button><span class="sp"></span><span class="mwrap"><button class="tbi" data-act="imenu" title="More" aria-label="More actions" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu"><button data-act="mergeinto2" data-id="${esc(p.id)}" role="menuitem">Merge into…</button>${S.mcp?`<button data-act="glook" data-id="${esc(p.id)}" role="menuitem">Look Up in Google</button>`:""}<button data-act="cuign" data-id="${esc(p.id)}" role="menuitem">Don't Track</button><hr><button data-act="cuarch" data-id="${esc(p.id)}" role="menuitem" class="red">Archive</button></div></span></div></div>`}
const orgByName=n=>S.orgs.find(o=>o.name.toLowerCase()===String(n||"").trim().toLowerCase());
async function ensureOrg(name){name=String(name||"").trim();if(!name)return null;if(S.ign&&S.ign.orgs[ignKey(name)]&&!orgByName(name))return null;let o=orgByName(name);if(!o){o={id:"o-"+slug(name)+"-"+Math.random().toString(36).slice(2,5),name,created:Date.now()};upsertLocal("orgs",o);await save("orgs",o)}return o.id}
const orgLink=p=>p.company?(p.org&&S.orgs.some(o=>o.id===p.org)?`<a class="tl" data-go="org:${esc(p.org)}">${esc(p.company)}</a>`:esc(p.company)):"";
function pageOrg(){
  const o=S.orgs.find(x=>x.id===S.arg);if(!o)return`<p>Organization not found. <a href="#people">Back to people</a></p>`;
  const ppl=S.people.filter(p=>p.org===o.id||(p.orgs||[]).some(e=>e.org===o.id)).sort((a,b)=>lastName(a).localeCompare(lastName(b)));const ent=p=>(p.orgs||[]).find(e=>e.org===o.id)||{};
  const head=edOn()?edForm(o)+`<div class="edrel"></div>`:`<div class="row" style="align-items:center"><b class="t-head" >${esc(o.name)}</b>${o.type?`<span class="chip">${esc(o.type)}</span>`:""}<span class="sp"></span><button data-act="editent">Edit</button></div>${o.note?`<div class="panel mkd">${inlineImgs(mdRender(null,o.note),1)}</div>`:""}`;
  return head+`<p class="mute">${ppl.length} ${ppl.length===1?"person":"people"}</p><div class="row" style="align-items:center;gap:var(--s2);margin-bottom:var(--s3)"><span class="mute">Tags</span>${personTagsRow(o,"orgs")}</div>`+ppl.map(p=>`<div class="pcard" data-go="person:${esc(p.id)}">${pav(p)}<div style="min-width:0"><b>${esc(dispName(p))}</b><div class="mute">${esc([ent(p).rel,ent(p).role||p.role,orgRange(ent(p))||(p.org===o.id?"current":"")].filter(Boolean).join(" · "))}</div></div></div>`).join("")+(()=>{const ids=new Set(ppl.map(x=>x.id)),its=V().filter(i=>(i.people||[]).some(id=>ids.has(id)));return its.length?`<h2 class="t-body" style="margin-top:16px">Related items <span class="c">${its.length}</span></h2><p class="mute dsm">Items that tag anyone who has been here.</p>`+((S.lensPg=S.lensPg||{})["org"+o.id]={kind:"org",id:o.id,name:o.name,attrs:{type:[o.type].filter(Boolean)}},itemsView(its,"org"+o.id,"")):""})()}
function ctxSuggest(p){const b=[];if(p.company&&(p.area==="Veracross"||/veracross/i.test(p.company)))b.push("Works with me at "+p.company+(p.role?" ("+p.role+")":""));else if(p.company)b.push("Connected through "+p.company+(p.role?" ("+p.role+")":""));
  else if(p.area==="Gordon College")b.push("Gordon College");else if(p.area==="Asbury Grove")b.push("Asbury Grove neighbor or community");else if(p.area==="Church")b.push("From church");return b[0]||""}
async function sweepPeople(){
  for(const p of S.people){if(!p.photoImg)continue;const m=S.imgs.find(x=>x.id===p.photoImg);if(m&&!(m.people||[]).includes(p.id)){m.people=[...(m.people||[]),p.id];upsertLocal("imgs",m);save("imgs",m)}}
  for(const p of S.people){let ch=false;
    if(p.isSelf===undefined&&/^(ian drummond|self|me|myself|ian)$/i.test(String(p.name).trim())){p.isSelf=true;ch=true}
    if(!Array.isArray(p.ptype)||(p.ptypeAuto&&!p.ptype.length)){p.ptype=guessPtype(p);p.ptypeAuto=true;ch=true}
    if(!Array.isArray(p.rels)){const r=String(p.rel||"").trim();if(r&&RELS.includes(r))p.rels=[r];else{p.rels=[];if(r&&!p.context)p.context=r;p.rel=""}ch=true}
    if(!p.org&&p.email){const dm=(p.email.split("@")[1]||"").split(".")[0].toLowerCase();const o=dm.length>=4&&S.orgs.find(o=>o.name.toLowerCase().replace(/[^a-z0-9]/g,"").includes(dm));if(o){p.org=o.id;p.company=o.name;ch=true}}
    if(p.company&&!p.org){const id=await ensureOrg(p.company);if(id){p.org=id;p.company=S.orgs.find(o=>o.id===id).name;ch=true}}
    if(ch){upsertLocal("people",p);await save("people",p)}}
  const c=S.people.find(p=>p.id==="p-chris"&&p.name==="Chris");
  if(c){c.name="Chris Westrate";c.akas=[...new Set([...(c.akas||[]),"Chris"])];c.nick="Chris";upsertLocal("people",c);await save("people",c)}
}

/* ---------- type-to-filter for dropdowns with 5+ options ---------- */
(function(){
  let menu=null;const close=()=>{if(menu){menu.remove();menu=null}};
  function open(sel){
    close();const r=sel.getBoundingClientRect();menu=document.createElement("div");menu.className="selmenu";
    menu.style.left=Math.max(4,Math.min(r.left,innerWidth-250))+"px";menu.style.top=Math.min(r.bottom+2,innerHeight-200)+"px";if(r.width>220)menu.style.minWidth=r.width+"px";
    menu.innerHTML='<input placeholder="Type to filter…" autocomplete="off"><div class="opts"></div>'+(isSphSel(sel)?'<div class="sphft"><button type="button" data-sph="new">New</button><button type="button" data-sph="edit">Edit</button></div>':"");
    const inp=menu.querySelector("input"),box=menu.querySelector(".opts");let hl=0,shown=[];
    const paint=()=>{const raw=inp.value.trim(),q=raw.toLowerCase();shown=[...sel.options].filter(o=>!o.disabled&&(!q||o.textContent.toLowerCase().includes(q)));
      if(sel.dataset.addnew&&raw&&![...sel.options].some(o=>o.textContent.trim().toLowerCase()===q))shown.push({add:raw});
      if(hl>=shown.length)hl=0;
      box.innerHTML=shown.map((o,i)=>o.add?`<div class="opt${i===hl?" hl":""}" data-i="${i}"><span class="ink2" >＋ Add new ${esc(sel.dataset.addnew)}</span> “${esc(o.add)}”</div>`:`<div class="opt${o.value===sel.value?" cur":""}${i===hl?" hl":""}" data-i="${i}">${esc(o.textContent)||"—"}</div>`).join("")||'<div class="opt ink2" >No match</div>'};
    const pick=o=>{close();if(o&&o.add){const op=document.createElement("option");op.textContent=o.add;op.value=o.add;sel.appendChild(op);sel.value=o.add;sel.dispatchEvent(new Event("change",{bubbles:true}));sel.focus();return}if(o&&sel.value!==o.value){sel.value=o.value;sel.dispatchEvent(new Event("change",{bubbles:true}))}sel.focus()};
    inp.oninput=()=>{hl=0;paint()};
    inp.onkeydown=e=>{if(e.key==="Escape"){close();sel.focus()}else if(e.key==="Enter"){e.preventDefault();pick(shown[hl])}else if(e.key==="ArrowDown"){e.preventDefault();hl=Math.min(shown.length-1,hl+1);paint()}else if(e.key==="ArrowUp"){e.preventDefault();hl=Math.max(0,hl-1);paint()}};
    box.onmousedown=e=>{const d=e.target.closest(".opt[data-i]");if(d){e.preventDefault();pick(shown[+d.dataset.i])}};
    const ft=menu.querySelector(".sphft");if(ft)ft.onmousedown=e=>{const b=e.target.closest("button[data-sph]");if(!b)return;e.preventDefault();close();sphereModal(b.dataset.sph,sel)};
    document.body.appendChild(menu);paint();inp.focus();
    const cur=box.querySelector(".cur");if(cur&&cur.scrollIntoView)cur.scrollIntoView({block:"nearest"});
  }
  document.addEventListener("mousedown",e=>{
    if(menu&&!e.target.closest(".selmenu"))close();
    const sel=e.target.closest&&e.target.closest("select");
    if(!sel||(sel.options.length<5&&!sel.dataset.addnew&&!isSphSel(sel))||sel.disabled||sel.multiple)return;
    e.preventDefault();open(sel);
  });
  window.addEventListener("scroll",e=>{if(menu&&!(e.target.closest&&e.target.closest(".selmenu")))close()},true);
})();
/* ---------- nicknames, hover info, org relations, images, ask-which ---------- */
const nicksOf=p=>String(p&&p.nick||"").split(/[;,]/).map(x=>x.trim()).filter(Boolean);
/* names: first and last are stored; "preferred" is what the app shows in place of the first name; "other names" (nick) only help the AI recognise someone */
const NM_PART=/^(van|von|de|del|della|di|da|du|la|le|st|mac|bin|al)$/i,NM_SUF=/^(jr|sr|ii|iii|iv)\.?$/i;
function splitName(n){const t=String(n||"").trim().split(/\s+/).filter(Boolean);if(t.length<2)return{first:t[0]||"",last:""};let i=t.length-1;if(NM_SUF.test(t[i])&&t.length>2)i--;while(i>1&&NM_PART.test(t[i-1]))i--;return{first:t.slice(0,i).join(" "),last:t.slice(i).join(" ")}}
const pFirst=p=>p.first!==undefined?p.first:splitName(p.name).first;
const pLast=p=>p.last!==undefined?p.last:splitName(p.name).last;
const dispFirst=p=>(p.preferred||"").trim()||pFirst(p);
const dispName=p=>[dispFirst(p),pLast(p)].filter(Boolean).join(" ")||p.name||"";
/* organizations over time: p.orgs = [{id, org, name, role, start, end, notes}]; start/end are "YYYY" or "YYYY-MM-DD"; no end = current.
   p.company, p.role and p.org always mirror the current entry so older code keeps working. */
const ORG_RELS=["Student","Teacher","Employee","Member","Volunteer","Board member","Alumnus","Parent","Client","Attendee"],ORG_TYPES=["School","College","Business","Nonprofit","Church","Government","Club or group","Restaurant","Medical","Other"];
const orgsOf=p=>p.orgs||(p.company?[{id:"legacy",org:p.org||null,name:p.company,role:p.role||"",start:"",end:"",notes:""}]:[]);
function syncCurrentOrg(p){const cur=(p.orgs||[]).filter(e=>!e.end).sort((a,b)=>String(b.start||"").localeCompare(String(a.start||"")))[0];
  if(cur){p.company=cur.name;p.role=cur.role||"";p.org=cur.org||null}else{p.company="";p.role="";p.org=null}}
function reconcileCurrent(p){const L=p.orgs=p.orgs||[];let cur=L.find(o=>!o.end);
  if(p.company){if(!cur){cur={id:uid("po"),start:"",end:"",notes:""};L.push(cur)}cur.org=p.org||null;cur.name=p.company;cur.role=p.role||""}
  else if(cur&&!cur.start&&!cur.notes)L.splice(L.indexOf(cur),1)}
const fmtOD=v=>/^\d{4}$/.test(v||"")?v:/^\d{4}-\d\d$/.test(v||"")?new Date(v+"-15T12:00:00").toLocaleDateString("en-US",{month:"short",year:"numeric"}):/^\d{4}-\d\d-\d\d$/.test(v||"")?new Date(v+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"";
const orgRange=e=>{const a=fmtOD(e.start),b=fmtOD(e.end);return a||b?(a||"?")+" – "+(b||"present"):""};
const validOD=v=>/^\d{4}(-\d\d(-\d\d)?)?$/.test(v||"")?v:"";
function orgHist(x){return orgsOf(x).slice().sort((a,b)=>String(b.start||"9999").localeCompare(String(a.start||"9999"))).map(e=>{const nm=e.org&&S.orgs.some(o=>o.id===e.org)?`<a class="tl" data-go="org:${esc(e.org)}">${esc(e.name)}</a>`:esc(e.name);const r=orgRange(e);
  return`<div>${nm}${e.rel?" · "+esc(e.rel):""}${e.role?" · "+esc(e.role):""}${r?` <span class="mute dsm">${esc(r)}</span>`:""}${e.notes?`<div class="mute dsm">${esc(e.notes)}</div>`:""}</div>`}).join("")}
async function migratePeopleNames(){const todo=S.people.filter(p=>p.kind!=="group"&&(p.first===undefined||(p.company&&p.orgs===undefined)));if(!todo.length)return;
  for(const p of todo){if(p.first===undefined){const x=splitName(p.name);p.first=x.first;p.last=x.last}if(p.company&&p.orgs===undefined)p.orgs=[{id:uid("po"),org:p.org||null,name:p.company,role:p.role||"",start:"",end:"",notes:""}];upsertLocal("people",p);try{await save("people",p)}catch(e){}}}
const ORGRELS=["Works at","Attends church at","Attended school at","Teaches at","Studies at","Volunteers at","Board member of","Client or partner of","Member of","Neighbor of"];
const safeTitle=i=>i.sensitive?"Sensitive "+(i.kind||"item"):cleanTitle(i).t;
const orgOfP=p=>p&&p.org?S.orgs.find(o=>o.id===p.org):null;
function personLine(p){return[(p.role&&p.company?p.role+", "+p.company:p.company||p.role),p.rel].filter(Boolean).join(" · ")}
function tipGo(go){
  const i=go.indexOf(":"),t=go.slice(0,i),id=go.slice(i+1);
  if(t==="person"){const p=S.people.find(x=>x.id===id);if(!p)return"";return[p.name+(nicksOf(p).length?" (“"+nicksOf(p).join("”, “")+"”)":""),personLine(p),p.context,p.area&&p.area!=="Unsorted"?p.area:""].filter(Boolean).join("\n")}
  if(t==="event"||t==="item"||t==="obj"){const x=itemById(id);if(!x)return"";if(x.sensitive)return"Sensitive "+x.kind+" · hidden until opened";const c=cleanTitle(x);return[c.t,longDate(x.date)+(c.time?" · "+c.time:""),(x.sub==="meeting"?"Meeting · ":x.kind[0].toUpperCase()+x.kind.slice(1)+" · ")+(x.sphere||""),(x.people||[]).length?"With "+x.people.map(pname).join(", "):""].filter(Boolean).join("\n")}
  if(t==="coll"){const c=S.colls.find(x=>x.id===id);return c?c.name+(c.definition?"\n"+c.definition:""):""}
  if(t==="org"){const o=S.orgs.find(x=>x.id===id);return o?o.name+"\n"+S.people.filter(p=>p.org===id).length+" people":""}
  return""}
document.addEventListener("mouseover",e=>{const g=e.target.closest&&e.target.closest("[data-go]");if(g&&!g.title){const t=tipGo(g.dataset.go);if(t)g.title=t}});
function photoUrl(p){if(p&&p.photoImg){const m=S.imgs.find(x=>x.id===p.photoImg);if(m)return imgSrc(m)}return p&&p.photo||""}
function avatarP(id,cls){const p=S.people.find(x=>x.id===id)||(S.arch_people||[]).find(x=>x.id===id);if(!p)return avatar(id,cls);const u=photoUrl(p);return u?`<i class="av ${cls||""}"><img src="${esc(u)}" alt=""></i>`:avatar(p.name,cls)}
/* ---------- images ---------- */
const imgsOf=id=>S.imgs.filter(m=>m.parent===id||(m.links||[]).includes(id));
const imgLinks=m=>[...new Set([m.parent,...(m.links||[])])].filter(id=>id&&itemById(id));
/* an image's sphere and tags (src/imageTags.ts, through TG): one sphere, its own once picked, else that of the item it's attached to;
   any number of tags, filed with the same picker and rules as an item's. Never read m.sphere or m.tags directly. */
const imgInh=m=>{const it=itemById(imgLinks(m)[0]||"");return it?sphereOfIt(it):DEFAULT_SPHERE};
const imgSph=m=>TG.imgSphere(m,imgInh(m),tagCat());
const imgTagIds=m=>TG.imgTagIds(m,imgInh(m),tagCat());
const imgHasTag=(m,id)=>TG.imgHasTag(m,id,imgInh(m),tagCat());
const imgPlainTags=m=>{const c=tagCat();return imgTagIds(m).map(x=>c.byId.get(x)).filter(t=>t&&t.parent&&!(t.legacy&&t.legacy.sphere)&&!t.archived)};
/* the image as a row the list code filters (search, pills, rules, lenses); never drawn as a row (photoStrip draws it) */
const imgRow=m=>TG.imgAsRow(m,{inherited:imgInh(m),day:DAYS.photoDay(m,m.taken?"":imgParentDay(m.parent||"")),text:m.desc||m.name||"Image",cat:tagCat()});
async function imgTagSet(m,patch,msg){if(!m||!patch)return false;const was={s:m.sphere,t:m.tags};
  const show=()=>{paintContent();const v=document.getElementById("imgv");if(v&&v.querySelector(`.imc[data-iid="${CSS.escape(m.id)}"]`))imgViewer(m.id)};
  TG.applyPatch(m,patch);upsertLocal("imgs",m);await save("imgs",m);show();
  const back=async()=>{if(was.s)m.sphere=was.s;else delete m.sphere;if(was.t)m.tags=was.t;else delete m.tags;upsertLocal("imgs",m);await save("imgs",m);show()};
  if(msg)toastUndo(msg,back);return back}
const imgTagFile=(m,id,msg)=>imgTagSet(m,TG.fileImage(m,id,imgInh(m),tagCat()),msg);
/* Add on an image's suggestion: its sphere and tags filed in one change, one Undo */
async function acceptImgSug(m){const c=tagCat(),sg=m.sug;if(!sg)return;let x={...m};
  const ids=[sg.sphere&&c.bySphere.get(sg.sphere),...(sg.tags||[]).map(n=>{const t=TG.findTag(n,c);return t&&TG.fileable(t.id,c)?t.id:null})].filter(Boolean);
  for(const id of ids){const p=TG.fileImage(x,id,imgInh(m),c);if(p){x={...x};TG.applyPatch(x,p)}}
  delete m.sug;await imgTagSet(m,{sphere:x.sphere,tags:x.tags||[]},"Added "+[sg.sphere?sphName(sg.sphere):"",...(sg.tags||[])].filter(Boolean).join(", ")+".")}
const imgTagUnfile=(m,id)=>imgTagSet(m,TG.unfileImage(m,id,imgInh(m),tagCat()),"Removed the tag.");
/* the "+ Tag…" picker for an image (the sphere chip opens it on spheres only), filed through imgTagFile */
function openImgTagPick(m,x,y,only){amOpen({x,y,q:"",input:true,tag:true,rows:q=>{const L=tagRows(q);return only?L.filter(r=>r.sphere):L},
  pick:async r=>{let tid=r.id;if(r.isNew){tid=await ensureEntity("colls",r.title);S._tc=null}await imgTagFile(m,tid)}})}
/* the image's Tags row: its sphere chip, its tags with ×, + Tag…, and a way back to the attached item's sphere */
function imgTagsHtml(m){const id=esc(m.id),sp=imgSph(m),lk=imgLinks(m);
  return`<span class="chip tgchip" data-act="imgtgsph" data-iid="${id}" role="button" tabindex="0" title="Change the sphere (one per image)"><i class="dot" style="background:${tintFor("sphere:"+sp)}"></i>${esc(sphName(sp))}</span>${imgPlainTags(m).map(t=>`<span class="ch" data-go="tag:${esc(t.id)}" style="cursor:pointer">${esc(TG.pathOf(t.id,tagCat(),false))}<b data-act="imgtgrm" data-iid="${id}" data-t="${esc(t.id)}" title="Remove this tag" aria-label="Remove ${esc(t.name)}">×</b></span>`).join("")}<button class="lnk" data-act="imgtgadd" data-iid="${id}">+ Tag…</button>${!m.sug&&S.sample&&m.desc&&!m.sphere&&!imgPlainTags(m).length?` <button class="lnk" data-act="imgsugask" data-iid="${id}">Suggest with AI</button>`:""}${m.sug?`<div class="imsug"><span class="mute dsm">Suggested</span>${[m.sug.sphere?sphName(m.sug.sphere):"",...(m.sug.tags||[])].filter(Boolean).map(x=>`<span class="chip">${esc(x)}</span>`).join("")}<button class="lnk" data-act="imgsugok" data-iid="${id}">Add</button><button class="lnk" data-act="imgsugno" data-iid="${id}">Not These</button></div>`:""}${lk.length?`<div class="mute dsm">${m.sphere&&m.sphere!==imgInh(m)?`Its own sphere. <button class="lnk" data-act="imgtgfollow" data-iid="${id}">Match the Attached Item</button>`:"The sphere follows the item it’s attached to until you pick one."}</div>`:""}`}
/* images on a tag or collection page: those carrying the tag that pass the page's lens, search, filters and rules (applyFilters), as a
   quiet strip above the rows. The Show row's lens decides: Everything shows them, Notes doesn't. */
function photoStrip(key){const L=(S.photoBase||{})[key];if(!L||!L.length)return"";const ms=applyFilters(L,key).map(r=>S.imgs.find(m=>m.id===r.img)).filter(Boolean);
  if(!ms.length)return"";const P=phPref();
  return`<details class="panel phpanel" data-ph="1"${P.open?" open":""}><summary><span class="phh">Images <span class="c">${ms.length}</span></span><span class="sp"></span><button class="tbi" data-act="phsize" title="${P.size==="l"?"Smaller photos":"Larger photos"}" aria-label="${P.size==="l"?"Smaller photos":"Larger photos"}">${ic("expand")}</button></summary><div class="imgrid ph-${P.size==="l"?"l":"s"}">${ms.slice(0,120).map(m=>`<div class="imt"><a data-act="imgview" data-iid="${esc(m.id)}" style="cursor:zoom-in"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" title="${esc(m.desc||"")}"></a></div>`).join("")}</div></details>`}
const imgSrc=m=>m.data||(window.tabulaAssetUrl?window.tabulaAssetUrl(m.aid):"");
const b2d=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>r("");f.readAsDataURL(b)});
async function storeBlob(blob){if(S.assets){try{const up=await S.assets.upload(blob);return{aid:up.id}}catch(e){}}const d=await b2d(blob);return d&&d.length<700000?{data:d}:null}
async function shrinkOld(file,max){max=max||900;try{const bmp=await createImageBitmap(file),sc=Math.min(1,max/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*sc),h=Math.round(bmp.height*sc),cv=document.createElement("canvas");cv.width=w;cv.height=h;cv.getContext("2d").drawImage(bmp,0,0,w,h);const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",.82));return{blob:blob||file,w,h}}catch(e){return{blob:file,w:0,h:0}}}
async function addImage(file,parentId,o){
  o=o||{};
  {const host=parentId&&itemById(parentId);if(host&&imgsOf(parentId).length>=MAXIMG){toast("Limit is "+MAXIMG+" images per item");return null}}
  /* when and where it was taken, read before shrinking drops the EXIF (src/exif.ts): the calendar places photos by `taken` */
  let fx={};try{if(window.tabulaInbound&&/jpe?g/i.test(file.type||file.name||""))fx=window.tabulaInbound.readExif(await file.slice(0,262144).arrayBuffer())}catch(e){}
  const{blob,w,h}=await shrink(file,o.max);if(blob.size>2000000){toast("Couldn't shrink "+(file.name||"that image")+" under 2 MB");return null}const up=await storeBlob(blob);if(!up){toast("Image too large to store");return null}
  const m={id:"im-"+Math.random().toString(36).slice(2,9),aid:up.aid,data:up.data,parent:parentId,src:o.src||(file.name?"Computer upload":"Pasted"),name:file.name||"",desc:"",people:[...(o.people||[])],w,h,at:localIso(),created:Date.now(),...fx,...(o.place?{place:o.place}:{})};
  upsertLocal("imgs",m);await save("imgs",m);
  if(o.original!==false)keepOriginal(m,file);
  {const host=parentId&&itemById(parentId);if(host&&!host.thumb&&imgsOf(parentId).filter(x=>x.id!==m.id).length===0){host.thumb=m.id;host.updated=Date.now();upsertLocal("items",host);await save("items",host)}}
  describeImage(m,blob);return m}
/* with My Google Drive on (Settings › Appearance › Attachments), a picture added from the computer also keeps its full-size original in
   the owner's Drive, in the background; the app keeps only the small copy it shows. `m.orig` holds the Drive link. */
let ORIG_Q=Promise.resolve();
function keepOriginal(m,file){if(attachMode()!=="drive"||!window.tabulaDriveUpload||!file||!file.size||file.size>DRIVE_MAX)return;
  ORIG_Q=ORIG_Q.then(()=>keepOriginal1(m,file)).catch(()=>{})}
async function keepOriginal1(m,file){
  let r;try{r=await window.tabulaDriveUpload(file.name?file:new File([file],"image-"+m.id+".jpg",{type:file.type||"image/jpeg"}))}catch(e){r={ok:false,reason:"network"}}
  if(!(r&&r.ok&&r.link)){toast("The picture is saved, but its original couldn't go to Drive. "+window.tabulaDocuments.whyUpload(r&&r.reason),7000);return}
  const cur=S.imgs.find(x=>x.id===m.id)||m;cur.orig={fileId:r.fileId,link:r.link,bytes:file.size};upsertLocal("imgs",cur);await save("imgs",cur)}
/* ---------- photos shared from the Photos app (capture-in, docs/product/guide-iphone-shortcut.md) arrive with place:"ask".
   When the app opens, a sheet shows them one day at a time and suggests what is on the day they were taken (events first);
   Find covers any event, task, note or person. Placing a photo attaches it (a person is tagged instead), with Undo. Keep in
   Images leaves it unattached; Decide Later asks again next time the app opens. ---------- */
let PH_LATER=0;
const photosToPlace=()=>S.imgs.filter(m=>m.place==="ask"&&!m.imp);
const photosToSort=()=>S.imgs.filter(m=>m.place==="ask"&&m.imp);
async function photoDates(L){const IB=window.tabulaInbound;if(!IB||!S.assets||!S.assets.read)return;
  for(const m of L){if(m.taken||m.exifTried||!m.aid||!/\.jpg$/i.test(m.aid))continue;m.exifTried=true;
    try{const b=await S.assets.read(m.aid);Object.assign(m,IB.readExif(await b.slice(0,262144).arrayBuffer()));upsertLocal("imgs",m);await save("imgs",m)}catch(e){}}}
function photoTargets(day,q){const IB=window.tabulaInbound;q=String(q||"").trim().toLowerCase();
  const rank=i=>i.kind==="event"?0:i.kind==="task"?1:2;
  /* "9:30 AM", "13:00" → minutes, for the day's order; no time sorts last */
  const mins=t=>{const m=String(t||"").match(/(\d{1,2}):(\d{2})\s*([AP]M)?/i);if(!m)return 1e4;let h=+m[1]%(m[3]?12:24);if(m[3]&&/p/i.test(m[3]))h+=12;return h*60+ +m[2]};
  if(!q)return V().filter(i=>!i.archivedAt&&(i.date===day||(i.kind==="task"&&tday(i)===day))).sort((a,b)=>rank(a)-rank(b)||mins(a.time)-mins(b.time)).slice(0,8);
  const far=i=>Math.abs((pd(i.date||tday(i)||day)-pd(day))/864e5);
  const its=V().filter(i=>!i.archivedAt&&safeTitle(i).toLowerCase().includes(q)).sort((a,b)=>far(a)-far(b)||rank(a)-rank(b)).slice(0,8);
  const ppl=S.people.filter(p=>!p.ignored&&!p.isSelf&&p.name.toLowerCase().includes(q)).slice(0,4).map(p=>({person:p}));
  return[...its,...ppl]}
async function placePhotos(force){
  const IB=window.tabulaInbound;if(!S.ready||!IB||document.hidden)return;
  const all=photosToPlace();if(!all.length)return;
  if(!force&&(PH_LATER>=all.length||document.getElementById("modal").classList.contains("on")))return;
  await photoDates(all);
  const day=IB.photoDay(all[0],"").slice(0,10)||today(),L=all.filter(m=>(IB.photoDay(m,"").slice(0,10)||today())===day),rest=all.length-L.length;
  const n=L.length,them=n===1?"it":"them";
  const row=x=>{if(x.person)return`<div class="drow"><button type="button" class="drop-open" data-phto="p:${esc(x.person.id)}"><span class="dt">${esc(x.person.name)}</span><span class="dm">Person · tag ${them}</span></button></div>`;
    const i=x;return`<div class="drow"><button type="button" class="drop-open" data-phto="i:${esc(i.id)}"><span class="dt">${esc(safeTitle(i))}</span><span class="dm">${esc(i.kind==="event"?"Event":i.kind==="task"?"Task":i.kind==="document"?"Document":"Note")} · ${esc(shortDate(i.date||tday(i)))}${i.time?" · "+esc(i.time):""}</span></button></div>`};
  const sugg=photoTargets(day);
  openModal(`<div class="row" style="margin-bottom:6px;gap:var(--s3)"><h3 style="margin:0">${L.every(m=>m.src==="Dropped")?"Dropped photos":"Shared photos"}</h3><span class="sp"></span><button type="button" id="ph_x" class="lnk" aria-label="Decide later">${ic("close")}</button></div>
  <p class="mute">${n} photo${n===1?"":"s"} from ${esc(shortDate(day))}${rest?` (${rest} more from other days next)`:""}. Where ${n===1?"does it":"do they"} go?</p>
  <div class="kst">${L.slice(0,12).map(m=>`<div class="kth"><img src="${esc(imgSrc(m))}" data-aid="${esc(m.aid||"")}" alt="${esc(m.desc||"Shared photo")}"></div>`).join("")}</div>
  <input type="search" id="ph_q" placeholder="Find an event, task, note or person…" aria-label="Find where the photos go" autocomplete="off" style="margin-top:var(--s3);width:100%">
  <div class="drows" id="ph_r"></div>
  ${sugg.length?`<p class="mute dsm" style="margin-top:var(--s3)">On that day</p><div class="drows">${sugg.map(row).join("")}</div>`:`<p class="mute dsm" style="margin-top:var(--s3)">Nothing on that day.</p>`}
  <div class="row" style="margin-top:var(--s3)"><span class="sp"></span><button type="button" id="ph_keep" class="lnk">Keep in Images</button></div>`);
  const done=async(fn,msg)=>{const snap=L.map(m=>({m,parent:m.parent,people:(m.people||[]).slice()}));
    for(const m of L){delete m.place;fn(m);if(!m.desc&&m.note)m.desc=m.note;upsertLocal("imgs",m);await save("imgs",m)}
    closeModal();render();
    toastUndo(msg,async()=>{for(const s of snap){s.m.place="ask";s.m.parent=s.parent;s.m.people=s.people;upsertLocal("imgs",s.m);await save("imgs",s.m)}render()});
    setTimeout(()=>placePhotos(),400)};
  const box=g("mbox");
  box.onclick=async e=>{const b=e.target.closest("[data-phto]");
    if(b){const v=b.dataset.phto,id=v.slice(2);
      if(v[0]==="p"){const p=S.people.find(x=>x.id===id);if(p)await done(m=>{m.people=[...new Set([...(m.people||[]),id])]},"Tagged "+p.name+" in "+n+" photo"+(n===1?"":"s")+".");return}
      const it=itemById(id);if(!it)return;
      if(imgsOf(id).length+n>MAXIMG){toast("Limit is "+MAXIMG+" images per item");return}
      await done(m=>{m.parent=id},"Added "+n+" photo"+(n===1?"":"s")+" to “"+safeTitle(it).slice(0,40)+"”.");
      if(!it.thumb&&L[0]){it.thumb=L[0].id;it.updated=Date.now();upsertLocal("items",it);await save("items",it)}
      return}
    if(e.target.closest("#ph_keep")){await done(()=>{},n===1?"Kept in Images.":"Kept "+n+" photos in Images.");return}
    if(e.target.closest("#ph_x")){PH_LATER=photosToPlace().length;closeModal()}};
  const q=g("ph_q");q.oninput=()=>{const r=photoTargets(day,q.value);g("ph_r").innerHTML=q.value.trim()?(r.length?r.map(row).join(""):`<p class="mute dsm">Nothing matches.</p>`):""}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>placePhotos(),800)});
/* ---------- Photos to sort: a pile of photos (a month from Apple Photos) reviewed at once (src/photoPick.ts). Two sources: photos an
   import Shortcut sent to capture-in (stored, `imp`), or photos picked here with Import from Photos… (still on the device; only
   the kept ones are uploaded). The rule keeps the best one or two of each day or event; a tap on a photo keeps or drops it; each
   group goes to the event it was taken during (or the day only), changeable with Find, which can also tag people. Add keeps the
   picks and removes the rest from the app (they stay in Photos). ---------- */
function photoSortPanel(){const n=photosToSort().length;if(!n)return"";const PP=window.tabulaPhotoPick,r=PP&&PP.dayRange(photosToSort().map(phEntry));
  return`<div class="panel"><div class="row"><b>Photos to sort</b><span class="mute">${n} photo${n===1?"":"s"}${r?" · "+esc(shortDate(r[0]))+(r[1]!==r[0]?" to "+esc(shortDate(r[1])):""):""}</span><span class="sp"></span><button data-act="phsort">Review</button></div></div>`}
const phEntry=m=>({id:m.id,taken:m.taken,at:m.at,bytes:m.bytes||0,w:m.w,h:m.h,png:!!m.png||/\.png$/i.test(m.aid||""),url:imgSrc(m),aid:m.aid,m});
async function importFromPhotos(){const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.multiple=true;
  inp.onchange=async()=>{const fs=[...(inp.files||[])];if(!fs.length)return;const IB=window.tabulaInbound;toast("Reading "+fs.length+" photo"+(fs.length===1?"":"s")+"…");
    const E=[];for(const[k,f]of fs.entries()){let fx={};try{if(IB&&/jpe?g/i.test(f.type||f.name))fx=IB.readExif(await f.slice(0,262144).arrayBuffer())}catch(e){}
      E.push({id:"lf"+k,taken:fx.taken,at:localIso(),bytes:f.size,png:/png/i.test(f.type),url:URL.createObjectURL(f),file:f,fx})}
    photoReview(E,true)};inp.click()}
function photoReview(entries,local){
  const PP=window.tabulaPhotoPick;if(!PP||!entries.length)return;
  const R=S.phr={entries,local,rule:"day",skipScreens:true,eventDaysOnly:false,open:{},find:"",tgt:{},ppl:{},pick:{}};
  const evs=()=>V().filter(i=>i.kind==="event"&&i.date&&!i.archivedAt).map(i=>({id:i.id,date:i.date,time:i.time,minutes:i.minutes,text:i.text}));
  const regroup=()=>{R.groups=PP.groupPhotos(R.entries,evs(),R.rule,{skipScreens:R.skipScreens,eventDaysOnly:R.eventDaysOnly});R.pick={};R.groups.forEach(g=>R.pick[g.key]=new Set(g.picks))};
  regroup();
  const byId=new Map(entries.map(e=>[e.id,e]));
  const kept=()=>R.groups.reduce((n,g)=>n+R.pick[g.key].size,0);
  const tgtOf=g=>g.key in R.tgt?R.tgt[g.key]:(g.eventId||"");
  const thumb=(g,id)=>{const e=byId.get(id),on=R.pick[g.key].has(id);return`<div class="kth${on?" key":""}"><img src="${esc(e.url)}"${e.aid?` data-aid="${esc(e.aid)}"`:""} alt="${on?"Kept":"Not kept"}" data-prp="${esc(g.key)}|${esc(id)}" role="button" aria-pressed="${on}" title="${on?"Kept. Tap to leave it out.":"Tap to keep it too."}">${on?`<span class="kb">Keep</span>`:""}</div>`};
  const findRows=g=>{const q=R.find;const L=PP&&photoTargets(g.day,q);const it=x=>x.person?`<div class="drow"><button type="button" class="drop-open" data-prto="${esc(g.key)}|p:${esc(x.person.id)}"><span class="dt">${esc(x.person.name)}</span><span class="dm">Person · tag</span></button></div>`:`<div class="drow"><button type="button" class="drop-open" data-prto="${esc(g.key)}|i:${esc(x.id)}"><span class="dt">${esc(safeTitle(x))}</span><span class="dm">${esc(x.kind==="event"?"Event":x.kind==="task"?"Task":"Note")} · ${esc(shortDate(x.date||tday(x)))}${x.time?" · "+esc(x.time):""}</span></button></div>`;
    return(q?"":`<div class="drow"><button type="button" class="drop-open" data-prto="${esc(g.key)}|d:"><span class="dt">Just the day</span><span class="dm">Kept in Images, on ${esc(shortDate(g.day))}</span></button></div>`)+(L.length?L.map(it).join(""):`<p class="mute dsm">Nothing matches.</p>`)};
  const group=g=>{const t=tgtOf(g),ti=t&&itemById(t),pp=(R.ppl[g.key]||[]).map(id=>S.people.find(p=>p.id===id)).filter(Boolean),all=R.open[g.key],ids=[...g.ids].sort((a,b)=>Number(R.pick[g.key].has(b))-Number(R.pick[g.key].has(a))),show=all?ids:ids.slice(0,8);
    return`<section class="panel" data-gk="${esc(g.key)}"><div class="row" style="gap:var(--s2)"><b>${esc(shortDate(g.day))}</b><span class="mute dsm">${R.pick[g.key].size} of ${g.ids.length}</span><span class="sp"></span><button type="button" class="chip" data-prt="${esc(g.key)}" aria-expanded="${R.findFor===g.key}">${ti?esc(safeTitle(ti).slice(0,32)):"Just the day"} ${ic("chevd")}</button></div>
     ${pp.length?`<div class="row" style="gap:var(--s1)">${pp.map(p=>`<button type="button" class="chip" data-prpx="${esc(g.key)}|${esc(p.id)}" title="Remove">${esc(p.name)} ${ic("close")}</button>`).join("")}</div>`:""}
     ${R.findFor===g.key?`<input type="search" id="pr_q" value="${esc(R.find)}" placeholder="Find an event, task, note or person…" aria-label="Where these photos go" autocomplete="off" style="width:100%;margin:var(--s2) 0"><div class="drows" id="pr_r">${findRows(g)}</div>`:""}
     <div class="kst" style="margin-top:var(--s2)">${show.map(id=>thumb(g,id)).join("")}${ids.length>show.length?`<button type="button" class="lnk" data-pra="${esc(g.key)}">${ids.length-show.length} more</button>`:""}</div></section>`};
  const rng=PP.dayRange(entries),n=entries.length;
  const html=()=>`<div class="row" style="margin-bottom:6px;gap:var(--s3)"><h3 style="margin:0">Photos to sort</h3><span class="sp"></span><button type="button" id="pr_x" class="lnk" aria-label="Sort later">${ic("close")}</button></div>
   <p class="mute">${n} photo${n===1?"":"s"}${rng?" from "+esc(shortDate(rng[0]))+(rng[1]!==rng[0]?" to "+esc(shortDate(rng[1])):""):""}. Keep:</p>
   <div class="seg" role="radiogroup" aria-label="Which photos to keep">${[["day","One a Day"],["event","One per Event"],["two","Two a Day"],["all","All"]].map(([v,l])=>`<button type="button" data-prr="${v}" role="radio" aria-checked="${R.rule===v}" class="${R.rule===v?"on":""}">${l}</button>`).join("")}</div>
   <div class="row" style="gap:var(--s4);margin:var(--s2) 0"><label><input type="checkbox" data-pro="skipScreens" ${R.skipScreens?"checked":""}> Skip screenshots</label><label><input type="checkbox" data-pro="eventDaysOnly" ${R.eventDaysOnly?"checked":""}> Only days with events</label></div>
   ${R.groups.length?R.groups.map(group).join(""):`<p class="mute">Nothing left with these choices.</p>`}
   <div class="row" style="margin-top:var(--s3);gap:var(--s3)"><span class="mute dsm">Keeps ${kept()} of ${n}. ${R.local?"Only these are uploaded.":"The rest are removed here and stay in Photos."}</span><span class="sp"></span><button type="button" id="pr_later" class="lnk">Later</button><button type="button" class="pri" id="pr_ok"${kept()?"":" disabled"}>Add ${kept()} Photo${kept()===1?"":"s"}</button></div>`;
  openModal(html(),1);const box=g("mbox");
  const paint=()=>{const y=box.scrollTop,f=document.activeElement&&document.activeElement.id==="pr_q";box.innerHTML=html();box.scrollTop=y;if(f){const q=g("pr_q");if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}};
  const close=()=>{if(R.local)R.entries.forEach(e=>{try{URL.revokeObjectURL(e.url)}catch(x){}});S.phr=null;closeModal()};
  box.onchange=e=>{const c=e.target.closest("[data-pro]");if(c){R[c.dataset.pro]=c.checked;regroup();paint()}};
  box.oninput=e=>{if(e.target.id!=="pr_q")return;R.find=e.target.value;const gr=R.groups.find(x=>x.key===R.findFor),r=g("pr_r");if(gr&&r)r.innerHTML=findRows(gr)};
  box.onclick=async e=>{const t=e.target.closest("[data-prr],[data-prp],[data-prt],[data-prto],[data-prpx],[data-pra],#pr_x,#pr_later,#pr_ok");if(!t)return;
    if(t.id==="pr_x"||t.id==="pr_later"){close();return}
    if(t.dataset.prr){R.rule=t.dataset.prr;regroup();paint();return}
    if(t.dataset.prp){const[k,id]=t.dataset.prp.split("|"),s=R.pick[k];if(s.has(id))s.delete(id);else s.add(id);paint();return}
    if(t.dataset.prt){const k=t.dataset.prt;R.findFor=R.findFor===k?"":k;R.find="";paint();const q=g("pr_q");if(q)q.focus();return}
    if(t.dataset.pra){R.open[t.dataset.pra]=true;paint();return}
    if(t.dataset.prpx){const[k,id]=t.dataset.prpx.split("|");R.ppl[k]=(R.ppl[k]||[]).filter(x=>x!==id);paint();return}
    if(t.dataset.prto){const[k,v]=t.dataset.prto.split("|"),id=v.slice(2);
      if(v[0]==="p"){R.ppl[k]=[...new Set([...(R.ppl[k]||[]),id])];R.findFor="";R.find="";paint();return}
      R.tgt[k]=v[0]==="i"?id:"";R.findFor="";R.find="";paint();return}
    if(t.id==="pr_ok")await applyPhotoReview(R,close)}}
async function applyPhotoReview(R,close){
  const keep=[],drop=[];
  for(const e of R.entries){const gr=R.groups.find(x=>x.ids.includes(e.id));if(gr&&R.pick[gr.key].has(e.id))keep.push([e,gr]);else drop.push(e)}
  if(!keep.length)return;
  if(!R.local&&drop.length&&!await ask("Add "+keep.length+" photo"+(keep.length===1?"":"s")+" and remove the other "+drop.length+" from Second Thoughts? They stay in Apple Photos.","Add and Remove"))return;
  const btn=g("pr_ok");if(btn){btn.disabled=true;btn.textContent="Adding…"}
  const full=new Set();let n=0;
  for(const[e,gr]of keep){const tgt=gr.key in R.tgt?R.tgt[gr.key]:(gr.eventId||""),ppl=R.ppl[gr.key]||[];
    const host=tgt&&itemById(tgt),room=!host||imgsOf(tgt).length<MAXIMG,parent=room?tgt:"";if(host&&!room)full.add(safeTitle(host));
    if(R.local){const m=await addImage(e.file,parent,{src:"Imported from Photos",people:ppl,max:1280});if(m)n++;continue}
    const m=e.m;delete m.place;delete m.imp;m.parent=parent;m.people=[...new Set([...(m.people||[]),...ppl])];upsertLocal("imgs",m);await save("imgs",m);n++;
    if(host&&room&&!host.thumb){host.thumb=m.id;host.updated=Date.now();upsertLocal("items",host);await save("items",host)}}
  if(!R.local)for(const e of drop){S.imgs=S.imgs.filter(x=>x.id!==e.id);await del("imgs",e.id);try{if(S.assets&&S.assets.delete&&e.aid)await S.assets.delete(e.aid)}catch(x){}}
  close();render();
  toast("Added "+n+" photo"+(n===1?"":"s")+(drop.length&&!R.local?". Removed the other "+drop.length+".":".")+(full.size?" "+[...full].join(", ")+" already had "+MAXIMG+" images, so some stayed in Images.":""),6000)}
async function describeImage(m,blob){if(!S.sample)return;try{const lim=await S.sample.limits();if(!lim||!lim.images)return;const r=await S.sample("Describe this image in one or two plain sentences for a personal journal archive: the setting, the activity, notable objects and any visible text. Do not identify real people from their faces or guess names; just say how many people there are and what they are doing. Reply with the description only.",{images:[blob],modelTier:"quick"});m.desc=(r.text||"").trim();upsertLocal("imgs",m);await save("imgs",m);paintContent()}catch(e){}if(m.desc)await suggestImgTags(m)}
/* after the AI describes an image, it picks a sphere and existing tags from the description (imagePrompt in src/imageTags.ts); what is
   worth asking (docSuggestions: tags the owner has, not on the image, not turned down; a sphere only while the image has none of its
   own and isn't attached) waits on the image as m.sug, shown in its Tags row with Add and Not These. Nothing is filed by itself. */
async function suggestImgTags(m){if(!S.sample||!S.sample.json||!m||!m.desc)return false;const c=tagCat(),DD=window.tabulaDocuments;
  const pi=itemById(imgLinks(m)[0]||"");let out=null;
  try{out=await S.sample.json(TG.imagePrompt(m.desc,{spheres:aiSphereText(),tags:aiCollText(),attached:pi?safeTitle(pi):""}),{modelTier:"quick"})}catch(e){out=null}
  const ai=DD.parseAi(out),no=m.sugNo||{};
  const s=DD.docSuggestions(ai,{sphere:aiSphere,defaultSphere:DEFAULT_SPHERE,person:()=>null,
    tag:n=>{const t=TG.findTag(n,c);return t&&!(t.legacy&&t.legacy.sphere)&&TG.fileable(t.id,c)?t.name:null},
    current:{sphere:m.sphere||pi?"(set)":DEFAULT_SPHERE,people:[],tags:imgTagIds(m).map(id=>(c.byId.get(id)||{}).name||"")},refused:{sphere:no.sphere||[],tags:no.tags||[]}});
  if(!s.sphere&&!s.tags.length){if(m.sug){delete m.sug;upsertLocal("imgs",m);await save("imgs",m)}return false}
  m.sug={sphere:s.sphere||undefined,tags:s.tags,at:Date.now()};if(!m.sug.sphere)delete m.sug.sphere;upsertLocal("imgs",m);await save("imgs",m);paintContent();return true}

function cropModal(pid){
  const p=S.people.find(x=>x.id===pid),u=p&&photoUrl(p);if(!u){toast("Add a photo first");return}
  const old=document.getElementById("cropm");if(old)old.remove();
  const V=240,o=document.createElement("div");o.id="cropm";o.className="cropm";
  o.innerHTML=`<div class="cropbox"><b>Crop profile photo</b><div class="cropv" style="width:${V}px;height:${V}px"><img src="${esc(u)}" alt="" draggable="false"></div>
   <label class="mute dsm">Zoom <input type="range" min="1" max="4" step="0.01" value="1" id="cropz"></label>
   <div class="mute dsm">Drag to move, slide to zoom.</div><div class="row"><button class="pri" id="cropok">Save</button><button id="cropno">Cancel</button></div></div>`;
  document.body.appendChild(o);
  const im=o.querySelector("img"),z=o.querySelector("#cropz");let z0=1,x=0,y=0,nw=1,nh=1,base=1;
  const clamp=()=>{const w=nw*base*z0,h=nh*base*z0;x=Math.min(0,Math.max(V-w,x));y=Math.min(0,Math.max(V-h,y))};
  const paint=()=>{clamp();im.style.cssText=`position:absolute;left:0;top:0;width:${nw*base*z0}px;height:${nh*base*z0}px;transform:translate(${x}px,${y}px);max-width:none`};
  const init=()=>{nw=im.naturalWidth||V;nh=im.naturalHeight||V;base=Math.max(V/nw,V/nh);x=(V-nw*base)/2;y=(V-nh*base)/2;paint()};
  if(im.complete&&im.naturalWidth)init();else im.onload=init;
  z.oninput=()=>{const cx=(V/2-x)/(nw*base*z0),cy=(V/2-y)/(nh*base*z0);z0=+z.value;x=V/2-cx*nw*base*z0;y=V/2-cy*nh*base*z0;paint()};
  let dr=null;const vp=o.querySelector(".cropv");
  vp.onpointerdown=e=>{dr={px:e.clientX,py:e.clientY,x,y};try{vp.setPointerCapture(e.pointerId)}catch(_){}};
  vp.onpointermove=e=>{if(!dr)return;x=dr.x+e.clientX-dr.px;y=dr.y+e.clientY-dr.py;paint()};
  vp.onpointerup=()=>{dr=null};
  o.querySelector("#cropno").onclick=()=>o.remove();
  o.querySelector("#cropok").onclick=async()=>{
    try{const OUT=400,c=document.createElement("canvas");c.width=c.height=OUT;const k=OUT/V,g=c.getContext("2d");g.drawImage(im,x*k,y*k,nw*base*z0*k,nh*base*z0*k);
      const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.88));if(!blob)throw 0;const up=await storeBlob(blob);if(!up)throw 0;
      const m={id:"im-"+Math.random().toString(36).slice(2,9),aid:up.aid,data:up.data,parent:pid,src:"Cropped profile photo",name:"",desc:(S.imgs.find(i=>i.id===p.photoImg)||{}).desc||"",people:[pid],w:OUT,h:OUT,at:localIso(),created:Date.now()};
      upsertLocal("imgs",m);await save("imgs",m);p.photoImg=m.id;upsertLocal("people",p);await save("people",p);o.remove();paintContent();paintSide()}
    catch(e){toast("Couldn't crop this image")}}
}

function imgViewer(iid){const m=S.imgs.find(x=>x.id===iid);if(!m)return;const old=document.getElementById("imgv");if(old)old.remove();
  const o=document.createElement("div");o.id="imgv";o.className="cropm";
  o.innerHTML=`<div class="cropbox" style="max-width:min(94vw,820px);max-height:92vh;overflow:auto;align-items:stretch"><img src="${esc(imgSrc(m))}" alt="" style="max-width:100%;max-height:58vh;object-fit:contain;align-self:center"><div class="imc" data-iid="${esc(m.id)}" style="border:0;padding:0">${imgCard(m).replace(/^<div class="imc"[^>]*>/,"").replace(/<img [^>]*>/,"").replace(/<\/div>$/,"")}</div><div class="imvtags">${imgTagsHtml(m)}</div><div class="row"><button data-act="imgdl" data-iid="${esc(m.id)}">Download</button>${m.orig&&m.orig.link?`<a class="lnk" href="${esc(m.orig.link)}" target="_blank" rel="noopener">Original in Drive</a>`:""}<button id="imgvx" class="pri">Close</button></div></div>`;
  document.body.appendChild(o);o.onclick=e=>{if(e.target===o)o.remove()};o.querySelector("#imgvx").onclick=()=>o.remove()}
async function imgDownload(m){const nm=(m.name||("image-"+m.id))+(/\.\w{3,4}$/.test(m.name||"")?"":".jpg");try{const b=await (await fetch(imgSrc(m))).blob();if(S.dl){try{await S.dl.save({filename:nm,data:b});toast("Saved");return}catch(e){if(e&&e.code==="declined")return}}const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=nm;a.click()}catch(e){toast("Download failed")}}
const SRCOPTS=["Computer upload","Photos","Email","Screenshot","Camera","Web","Pasted"];
function imgCard(m){
  return`<div class="imc imcs" data-iid="${esc(m.id)}"><img data-act="imgview" data-iid="${esc(m.id)}" src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" title="Open image details"><div class="imb"><div class="dsm">${m.desc?esc(m.desc.slice(0,140)):"<span class='mute'>No description yet</span>"}</div>
   <div>${(m.people||[]).map(id=>`<span class="ch" data-go="person:${esc(id)}">${avatarP(id)}${esc(fname(id))}${(S.people.find(p=>p.id===id)||{}).photoImg===m.id?" ★":""}</span>`).join("")}</div>
   <button class="lnk" data-act="imgview" data-iid="${esc(m.id)}">Open · tag · describe</button></div></div>`}
function pageImg(){const m=S.imgs.find(x=>x.id===S.arg);if(!m)return`<p>Image not found. <a href="#images">All images</a></p>`;
  const row=(l,h)=>`<div class="imr"><div class="iml">${l}</div><div>${h}</div></div>`;
  const chip=(h,lab,rm)=>`<span class="ch" data-go="${esc(h)}">${lab}<b data-act="${rm[0]}" data-iid="${esc(m.id)}" data-eid="${esc(rm[1])}" title="Remove">×</b></span>`;
  const ppl=(m.people||[]).map(id=>{const p=S.people.find(x=>x.id===id);if(!p)return"";const isP=p.photoImg===m.id;
    return`<div class="imp">${chip("person:"+id,avatarP(id)+esc(dispName(p)),["imgunperson",id])} ${isP?`<span class="chip">★ Profile photo</span>`:`<button class="lnk" data-act="imgprofile" data-iid="${esc(m.id)}" data-eid="${esc(id)}">Use as ${esc(p.name.split(" ")[0])}’s profile photo</button>`}</div>`}).join("");
  const lnk=imgLinks(m).map(id=>{const i=itemById(id);return chip((i.kind==="event"?"event:":"obj:")+id,`<span class="mute">${esc(i.kind)}</span> ${esc(safeTitle(i).slice(0,40))} <span class="mute">${esc(shortDate(i.date||tday(i)))}</span>`,["imglinkrm",id])}).join("");
  /* read first (docs/DESIGN.md › Reading and editing): Edit turns description, people, attachments and source into fields */
  const ed=!!(S.imgEdit&&S.imgEdit[m.id]),edB=`<div class="tgedrow"><button type="button" class="xedb${ed?" xdone":""}" data-act="imgedit" data-iid="${esc(m.id)}" title="${ed?"Done editing":"Edit the details"}">${ed?"Done":ic("edit")+"Edit"}</button></div>`;
  if(!ed){const rch=(h,lab)=>`<span class="ch" data-go="${esc(h)}" role="link" tabindex="0">${lab}</span>`,d=String(m.desc||"").trim(),long=d.length>360||d.split("\n").length>7,op=!!S.moreOpen["img:"+m.id];
    const pplR=(m.people||[]).map(id=>{const p=S.people.find(x=>x.id===id);return p?rch("person:"+id,avatarP(id)+esc(dispName(p))+(p.photoImg===m.id?` <span class="mute dsm">· profile photo</span>`:"")):""}).join("");
    const lnkR=imgLinks(m).map(id=>{const i=itemById(id);return i?rch((i.kind==="event"?"event:":"obj:")+id,`${esc(safeTitle(i).slice(0,40))} <span class="mute">${esc(shortDate(i.date||tday(i)))}</span>`):""}).join("");
    return`<p class="mute" style="margin:0 0 8px"><a href="#images">← All images</a></p><div class="imc imgpage imread" data-iid="${esc(m.id)}">
   <div class="imgbig"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}"></div>
   <div class="imeta">${edB}
    ${row("Description",d?`<div class="xnote mkd${long&&!op?" xclamp":""}">${mdRender(null,d)}</div>${long?`<button type="button" class="lnk xmorel" data-act="moretxt" data-id="img:${esc(m.id)}">${op?"Less":"More"}</button>`:""}`:`<div class="mute">No description yet.</div><div><button class="lnk" data-act="imgredesc" data-iid="${esc(m.id)}">↻ Generate description with AI</button></div>`)}
    ${row("People in photo",`<div class="xv">${pplR||`<span class="mute">Nobody tagged yet.</span>`}</div>`)}
    ${row("Attached to",`<div class="xv">${lnkR||`<span class="mute">Not attached to anything.</span>`}</div>`)}
    ${row("Tags",imgTagsHtml(m))}
    ${m.src?row("Source",`<div class="xv">${esc(m.src)}</div>`):""}
    ${row("Added",`${esc(fmtDT(m.at))}${m.w?` · ${m.w}×${m.h}px`:""}`)}
    ${row("File",`<button data-act="imgdl" data-iid="${esc(m.id)}">Download</button> ${m.orig&&m.orig.link?`<a class="lnk" href="${esc(m.orig.link)}" target="_blank" rel="noopener">Original in Drive</a> `:""}<button class="lnk warn" data-act="imgrm" data-iid="${esc(m.id)}">Remove image</button>`)}
   </div></div>`}
  return`<p class="mute" style="margin:0 0 8px"><a href="#images">← All images</a></p><div class="imc imgpage" data-iid="${esc(m.id)}">
   <div class="imgbig"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}"></div>
   <div class="imeta">${edB}
    ${row("Description",`${(()=>{const on=mdStart("img:"+m.id,m.desc,S.mdPrev);return`<div class="mdwrap" data-mdkey="img:${esc(m.id)}">${mdBar(on)}<textarea data-imgf="desc" ${on?"hidden":""} placeholder="What is in this image? (AI-written, editable; used for search; Markdown works)" style="min-height:70px;width:100%">${esc(m.desc||"")}</textarea><div class="mdp mkd" ${on?"":"hidden"}>${on?mdRender(null,m.desc):""}</div></div>`})()}<div><button class="lnk" data-act="imgredesc" data-iid="${esc(m.id)}">↻ Generate description with AI</button></div>`)}
    ${row("People in photo",(ppl||`<div class="mute dsm">Nobody tagged yet.</div>`)+`<span class="pw"><input class="add" data-pick="1" data-ent="imgperson" autocomplete="off" placeholder="+ Tag a person…"></span><div class="mute dsm">Tagging is manual; I don’t identify people from faces. A person’s profile photo is tagged with them automatically.</div>`)}
    ${row("Attached to",(lnk||`<div class="mute dsm">Not attached to any event, task or note.</div>`)+`<span class="pw"><input class="add" data-pick="1" data-ent="imglink" autocomplete="off" placeholder="+ Attach to event, task or note…"></span>`)}
    ${row("Tags",imgTagsHtml(m))}
    ${row("Source",`<input data-imgf="src" list="srcl" value="${esc(m.src||"")}" style="width:220px">${SRCDL}`)}
    ${row("Added",`${esc(fmtDT(m.at))}${m.w?` · ${m.w}×${m.h}px`:""}`)}
    ${row("File",`<button data-act="imgdl" data-iid="${esc(m.id)}">Download</button> ${m.orig&&m.orig.link?`<a class="lnk" href="${esc(m.orig.link)}" target="_blank" rel="noopener">Original in Drive</a> `:""}<button class="lnk warn" data-act="imgrm" data-iid="${esc(m.id)}">Remove image</button>`)}
   </div></div>`}
function pageImages(){const F=S.imf=S.imf||{q:"",sort:"new",group:"",person:"",src:"",flt:"",size:"m",sph:"",tag:""};
  const q=(F.q||"").toLowerCase();
  const txt=m=>[m.desc,m.src,m.name,sphName(imgSph(m)),...imgPlainTags(m).map(t=>t.name),...(m.people||[]).map(fname),...imgLinks(m).map(id=>safeTitle(itemById(id)))].join(" ").toLowerCase();
  const isProf=m=>S.people.some(p=>p.photoImg===m.id);
  let ms=S.imgs.filter(m=>(!q||txt(m).includes(q))&&(!F.person||(m.people||[]).includes(F.person))&&(!F.src||m.src===F.src)&&(!F.sph||imgSph(m)===F.sph)&&(!F.tag||imgHasTag(m,F.tag))&&(F.flt===""||(F.flt==="untagged"&&!(m.people||[]).length)||(F.flt==="nodesc"&&!m.desc)||(F.flt==="unattached"&&!imgLinks(m).length)||(F.flt==="profile"&&isProf(m))));
  const so={new:(a,b)=>(b.created||0)-(a.created||0),old:(a,b)=>(a.created||0)-(b.created||0),desc:(a,b)=>(a.desc||"~").localeCompare(b.desc||"~"),src:(a,b)=>(a.src||"~").localeCompare(b.src||"~")};
  ms.sort(so[F.sort]||so.new);if(F.rev)ms.reverse();
  const gk=m=>F.group==="person"?((m.people||[]).length?(m.people||[]).map(fname):["Untagged"]):F.group==="sph"?[sphName(imgSph(m))]:F.group==="tag"?(imgPlainTags(m).length?imgPlainTags(m).map(t=>t.name):["No tags"]):F.group==="src"?[m.src||"Unknown source"]:F.group==="month"?[(m.at||"").slice(0,7)||"Unknown"]:F.group==="attached"?[imgLinks(m).length?"Attached":"Not attached"]:[""];
  const groups={};ms.forEach(m=>gk(m).forEach(g=>(groups[g]=groups[g]||[]).push(m)));
  const sel=(k,opts)=>`<select data-act="imf" data-k="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(F[k])===String(v)?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const ppl=[...new Set(S.imgs.flatMap(m=>m.people||[]))].sort((a,b)=>fname(a).localeCompare(fname(b)));
  const srcs=[...new Set(S.imgs.map(m=>m.src).filter(Boolean))].sort();
  const tgs=(()=>{const c=tagCat(),seen=new Map();S.imgs.forEach(m=>imgPlainTags(m).forEach(t=>seen.set(t.id,TG.pathOf(t.id,c,false))));return[...seen.entries()].sort((a,b)=>a[1].localeCompare(b[1]))})();
  const card=m=>`<div class="imt" data-act="imgview" data-iid="${esc(m.id)}"><img src="${esc(imgSrc(m))}" alt=""><div class="imd">${esc((m.desc||"No description yet").slice(0,90))}</div><div class="mute dsm">${esc((m.people||[]).map(fname).join(", ")||"Nobody tagged")}</div>${isProf(m)?`<div class="dsm">★ Profile photo</div>`:""}</div>`;
  const body=ms.length?Object.keys(groups).sort((a,b)=>F.group?a.localeCompare(b):0).map(g=>(g?`<h2 class="imgh">${esc(g)} <span class="c">${groups[g].length}</span></h2>`:"")+`<div class="imgrid big ${esc(F.size)}">${groups[g].map(card).join("")}</div>`).join(""):`<p class="mute">No images${q||F.person||F.src||F.flt||F.sph||F.tag?" match these filters":" yet"}.</p>`;
  return`<div class="ctlp"><div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="imf" data-k="q" placeholder="Search description, people, source, attached items…" value="${esc(F.q)}" style="width:300px">${sel("flt",[["","Show: all"],["untagged","No people tagged"],["nodesc","No description"],["unattached","Not attached"],["profile","Profile photos"]])}${sel("sph",[["","Any sphere"],...SPHERES.map(s=>[s,sphName(s)])])}${tgs.length?sel("tag",[["","Any tag"],...tgs]):""}${sel("person",[["","Anyone"],...ppl.map(id=>[id,fname(id)])])}${sel("src",[["","Any source"],...srcs.map(x=>[x,x])])}</div></div><div class="ctlr"><div class="ctll">View</div><div class="ctlc"><span class="mute">Group</span>${sel("group",[["","None"],["sph","Sphere"],["tag","Tag"],["person","Person"],["src","Source"],["month","Month added"],["attached","Attached or not"]])}<span class="mute">Sort</span>${sel("sort",[["new","Newest"],["old","Oldest"],["desc","Description"],["src","Source"]])}<button data-act="imdir">${F.rev?"↓":"↑"}</button><span class="mute">Size</span>${sel("size",[["s","Small"],["m","Medium"],["l","Large"]])}<span class="sp"></span><span class="mute">${ms.length} of ${S.imgs.length}</span><button class="pri" data-act="imgpick" data-id="">+ Add images</button><input type="file" accept="image/*" multiple hidden data-act="imgfile" data-id="">${SRCDL}</div></div></div>${body}`}
const SRCDL=`<datalist id="srcl">${SRCOPTS.map(x=>`<option value="${x}"></option>`).join("")}</datalist>`;
function imagesRowOld(it){const ms=imgsOf(it.id);return`<label>Images</label><div>${ms.map(m=>imgCard(m)+(it.kind==="event"&&ms.length>1?`<div style="margin:-2px 0 8px 120px"><button class="lnk" data-act="setthumb" data-id="${esc(it.id)}" data-iid="${esc(m.id)}">${(it.thumb||ms[0].id)===m.id?"★ Event thumbnail":"Use as event thumbnail"}</button></div>`:"")).join("")}<button data-act="imgpick" data-id="${esc(it.id)}">+ Add image</button><input type="file" accept="image/*" multiple hidden data-act="imgfile" data-id="${esc(it.id)}">${SRCDL}<span class="mute dsm"> Shrunk to a small size automatically.</span></div>`}
/* Photos on a person's page: one quiet line when there are none; otherwise a panel that folds away and has small and large
   sizes (remembered on this device, localStorage bj_photos). */
function phPref(){try{return{open:true,size:"s",...JSON.parse(localStorage.getItem("bj_photos")||"{}")}}catch(_){return{open:true,size:"s"}}}
function phSet(p){try{localStorage.setItem("bj_photos",JSON.stringify(p))}catch(_){}}
function personPhotos(x){const ms=S.imgs.filter(m=>(m.people||[]).includes(x.id));
  const add=`<button class="lnk" data-act="imgpick" data-id="${esc(x.id)}" data-person="1">Add Photo</button><input type="file" accept="image/*" multiple hidden data-act="imgfile" data-id="${esc(x.id)}" data-person="1">${SRCDL}`;
  if(!ms.length)return`<div class="phline"><span class="mute dsm">No photos</span><span aria-hidden="true" class="mute dsm">·</span>${add}</div>`;
  const P=phPref();
  return`<details class="panel phpanel" data-ph="1"${P.open?" open":""}><summary><span class="phh">Photos <span class="c">${ms.length}</span></span><span class="sp"></span><button class="tbi" data-act="phsize" title="${P.size==="l"?"Smaller photos":"Larger photos"}" aria-label="${P.size==="l"?"Smaller photos":"Larger photos"}">${ic("expand")}</button>${add}</summary>${ms.length?`<div class="imgrid ph-${P.size==="l"?"l":"s"}">${ms.map(m=>`<div class="imt"><a data-act="imgview" data-iid="${esc(m.id)}" style="cursor:zoom-in"><img src="${esc(imgSrc(m))}" alt="${esc(m.desc||"")}" title="${esc(m.desc||"")}"></a><div class="mute dsm">${esc(m.src||"")}</div>${x.photoImg===m.id?`<span class="mute dsm">★ Profile photo</span>`:`<button class="lnk" data-act="imgprofile" data-iid="${esc(m.id)}" data-eid="${esc(x.id)}">Use as profile photo</button>`}</div>`).join("")}</div>`:""}</details>`}
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.ph){const P=phPref();P.open=d.open;phSet(P)}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("details.phpanel>summary button");if(b)e.preventDefault();
  if(b&&b.dataset.act==="phsize"){const P=phPref();P.size=P.size==="l"?"s":"l";phSet(P);paintContent()}},true);
function inlineImgs(html,full){return html.replace(/\[img:([\w-]+)\]/g,(m,id)=>{const g=S.imgs.find(x=>x.id===id);if(!g)return"";return full?`<a data-act="imgview" data-iid="${esc(g.id)}" style="cursor:zoom-in"><img class="inl" src="${esc(imgSrc(g))}" alt="${esc(g.desc||"")}" title="${esc(g.desc||"")}"></a>`:"🖼"})}
/* ---------- ask which person ---------- */
function askWhich(tok,ids){return new Promise(res=>{let b=document.getElementById("ask");if(b)b.remove();b=document.createElement("div");b.id="ask";b.className="askbar";
  b.innerHTML=`<div style="margin-bottom:8px">Which “${esc(tok)}” do you mean?</div><div class="row" style="flex-wrap:wrap">${ids.map(id=>{const p=S.people.find(x=>x.id===id);return p?`<button data-i="${esc(id)}">${esc(p.name)} <span class="mute">${esc(personLine(p)||p.context||"")}</span></button>`:""}).join("")}<button data-i="">Neither</button></div>`;
  document.body.appendChild(b);b.querySelectorAll("button").forEach(x=>x.onclick=()=>{b.remove();res(x.dataset.i||null)})})}
async function resolveAmbig(it,unres){for(const u of unres){if((it.ambigSeen||[]).includes(u.tok))continue;const id=await askWhich(u.tok,u.ids);it.ambigSeen=[...(it.ambigSeen||[]),u.tok];if(id)it.people=[...new Set([...(it.people||[]),id])];await saveItem(it)}paintContent()}
/* ---------- picker (tabs, quick filter, add new) ---------- */
const KLAB={event:"event",person:"person",task:"task",note:"note",coll:"collection"};
function ppHas(inp){const k=inp.dataset.kind==="colls"?"colls":"people";const box=inp.closest("#pe_ppl,#pe_cl");if(box)return(k==="colls"?S.peColls:S.peNames)||[];const c=inp.closest("[data-pid]");const pr=c&&S.props.find(x=>x.id===c.dataset.pid);return(pr&&(k==="colls"?pr.tagColls:pr.tagPeople))||[]}
function ppMenu(inp){
  const q=inp.value.trim().toLowerCase(),have=new Set(ppHas(inp).map(x=>String(x).toLowerCase()));
  if(inp.dataset.kind==="colls"){
    let rows=S.colls.filter(x=>!have.has(x.name.toLowerCase())&&(!q||x.name.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,50).map(x=>`<div data-act="ppadd" data-k="colls" data-n="${esc(x.name)}">${esc(x.name)}</div>`).join("");
    if(q&&!S.colls.some(x=>x.name.toLowerCase()===q))rows+=`<div data-act="ppadd" data-k="colls" data-n="${esc(inp.value.trim())}"><span class="mute">＋ Add new collection</span> “${esc(inp.value.trim())}”</div>`;
    if(!rows)rows=`<div class="hd">No other collections. Type a name to add one.</div>`;
    let m=inp.parentNode.querySelector(".pickmenu");if(!m){m=document.createElement("div");m.className="pickmenu";inp.parentNode.appendChild(m)}m.innerHTML=rows;return}
  const pool=S.people.filter(x=>!have.has(x.name.toLowerCase())&&(!q||[x.name,nicksOf(x).join(" "),x.rel,x.company,x.context].join(" ").toLowerCase().includes(q))).sort((a,b)=>lastName(a).localeCompare(lastName(b))).slice(0,50);
  let rows=pool.map(x=>`<div data-act="ppadd" data-k="people" data-n="${esc(x.name)}"><span style="min-width:150px">${esc(dispName(x))}</span><span class="mute">${esc(personLine(x)||x.context||"")}</span></div>`).join("");
  const exact=S.people.some(x=>x.name.toLowerCase()===q);
  if(q&&!exact)rows+=`<div data-act="ppadd" data-k="people" data-n="${esc(inp.value.trim())}" data-new="1"><span class="mute">＋ Add new person</span> “${esc(inp.value.trim())}”</div>`;
  if(!rows)rows=`<div class="hd">No other people. Type a name to add one.</div>`;
  let m=inp.parentNode.querySelector(".pickmenu");if(!m){m=document.createElement("div");m.className="pickmenu";inp.parentNode.appendChild(m)}m.innerHTML=rows}
function ppChips(names,editable,kind){const k=kind==="colls"?"colls":"people";return(names||[]).map((n,i)=>{const known=(k==="colls"?S.colls:S.people).some(x=>x.name===n);return`<span class="chip ${known?"":"newp"}">${k==="colls"?"📁 ":""}${esc(n)}${known?"":' <span class="mute">new</span>'}${editable?` <a data-act="ppdel" data-k="${k}" data-i="${i}" title="Remove" style="cursor:pointer;margin-left:2px">×</a>`:""}</span>`}).join("")}
function ppAddBox(kind){return`<span class="pw"><input class="add" data-pick="1" autocomplete="off" data-ent="pprop" data-kind="${kind==="colls"?"colls":"people"}" placeholder="${kind==="colls"?"＋ collection":"＋ person"}" style="width:130px"></span>`}
function pickMenu(inp){
  if(inp.dataset.ent==="pprop")return ppMenu(inp);
  if(inp.dataset.ent==="relopt")return relMenu(inp);
  const ent=inp.dataset.ent,ce=inp.closest(".imc")||inp.closest(".exp");if(!ce)return;
  const img=inp.closest(".imc")?S.imgs.find(m=>m.id===ce.dataset.iid):null,it=img?null:S.items.find(i=>i.id===ce.dataset.xid);if(!img&&!it)return;
  const ref=it||{id:img.id,date:(img.at||"").slice(0,10)||today(),kind:"note"};
  const kind=ent==="imglink"?(["event","task","note"].includes(S.relTab)?S.relTab:"event"):ent==="rel"?(S.relTab||"event"):ent==="person"||ent==="imgperson"?"person":ent==="coll"?"coll":"event";
  const q=inp.value.trim().toLowerCase(),base=pd((it&&tday(it))||ref.date),dist=i=>Math.abs((pd(i.date||today())-base)/864e5);
  const have=new Set(img?(kind==="person"?img.people:imgLinks(img)):kind==="person"?it.people||[]:kind==="event"?it.events||[]:kind==="coll"?it.colls||[]:it.related||[]);
  let rows="",hd="";
  if(kind==="person"){
    const near=new Set(V().filter(i=>it&&i.date===it.date).flatMap(i=>i.people||[]));
    let pool=S.people.filter(p=>!have.has(p.id)&&(!q||[p.name,nicksOf(p).join(" "),p.rel,p.company,p.context].join(" ").toLowerCase().includes(q)));
    pool.sort((a,b)=>(near.has(b.id)-near.has(a.id))||lastName(a).localeCompare(lastName(b)));
    rows=pool.slice(0,60).map(p=>`<div data-act="pick" data-t="person" data-eid="${esc(p.id)}"><span style="min-width:150px">${esc(dispName(p))}</span><span class="mute">${esc(personLine(p)||p.context||"")}</span></div>`).join("")}
  else if(kind==="coll"){rows=S.colls.filter(c=>!have.has(c.id)&&(!q||c.name.toLowerCase().includes(q))).map(c=>`<div data-act="pick" data-t="coll" data-eid="${esc(c.id)}">${esc(c.name)}</div>`).join("")}
  else{
    let pool=V().filter(i=>i.id!==ref.id&&!have.has(i.id)&&(kind==="event"?i.kind==="event":i.kind===kind));if(kind==="event")pool=dedupeShow(pool);
    if(q)pool=pool.filter(i=>(safeTitle(i)+" "+i.date).toLowerCase().includes(q));
    pool.sort((a,b)=>dist(a)-dist(b)||(timeMin(cleanTitle(a).time)??9999)-(timeMin(cleanTitle(b).time)??9999));
    const near=pool.filter(i=>dist(i)<=3),far=pool.filter(i=>dist(i)>3).slice(0,25);
    const r=i=>`<div data-act="pick" data-t="${kind}" data-eid="${esc(i.id)}"><span class="mute" style="min-width:118px">${esc(longDate(i.date))}</span><span class="mute" style="min-width:64px">${esc(cleanTitle(i).time||"")}</span><span>${esc(safeTitle(i))}</span></div>`;
    rows=(near.length?`<div class="hd">Around ${esc(shortDate(it?tday(it):ref.date))}</div>`+near.slice(0,30).map(r).join(""):"")+(far.length?`<div class="hd">${near.length?"Other dates":"Matches"}</div>`+far.map(r).join(""):"")}
  if(q&&!img)rows+=`<div data-act="picknew" data-t="${kind}"><span class="mute">＋ Add new ${KLAB[kind]}</span> “${esc(inp.value.trim())}”</div>`;
  else if(q&&img&&kind==="person")rows+=`<div data-act="picknew" data-t="person"><span class="mute">＋ Add new person</span> “${esc(inp.value.trim())}”</div>`;
  const tabs=(ent==="rel"||ent==="imglink")?`<div class="hd tabs2">${(ent==="imglink"?["event","task","note"]:["event","person","task","note"]).map(t=>`<button data-act="reltab" data-v="${t}" class="${kind===t?"on":""}">${t==="event"?"Events":t==="person"?"People":t==="task"?"Tasks":"Notes"}</button>`).join("")}</div>`:"";
  let m=inp.parentNode.querySelector(".pickmenu");if(!m){m=document.createElement("div");m.className="pickmenu";inp.parentNode.appendChild(m)}
  m.innerHTML=tabs+(rows||`<div class="hd">Nothing matches. Type to add it.</div>`)}
async function createFromPick(inp,t){
  const v=inp.value.trim();if(!v)return;const img=inp.closest(".imc")?S.imgs.find(m=>m.id===inp.closest(".imc").dataset.iid):null,it=img?null:S.items.find(i=>i.id===inp.closest(".exp").dataset.xid);inp.value="";closePick();
  const mk=async(c,o)=>{upsertLocal(c,o);await save(c,o);return o};
  if(t==="person"){const p=await mk("people",{id:slug(v)+"-"+Math.random().toString(36).slice(2,5),name:v,area:"Unsorted",created:Date.now()});if(img){img.people=[...new Set([...img.people,p.id])];upsertLocal("imgs",img);await save("imgs",img)}else{it.people=[...new Set([...(it.people||[]),p.id])];await saveItem(it)}paintContent();return}
  if(!it)return;
  if(t==="coll"){const c=await mk("colls",{id:slug(v)+"-"+Math.random().toString(36).slice(2,5),name:v,created:Date.now()});it.colls=[...new Set([...(it.colls||[]),c.id])];await saveItem(it);return}
  const day=it.kind==="event"?it.date:tday(it)||today();
  const sp=smartParse(v,t),wd=sp.when.date||day;
  const n={id:uid("i"),kind:t,status:t==="task"?"open":undefined,text:sp.text,date:wd,due:t==="task"?wd:undefined,sphere:it.sphere||DEFAULT_SPHERE,people:[...sp.people],events:[],related:t==="event"?[]:[it.id],colls:[],created:Date.now(),loggedAt:localIso(),history:[],src:{name:"Added from a linked item"}};if(t==="event"&&sp.when.time)n.time=sp.when.time;
  await saveItem(n);const f=t==="event"?"events":"related";it[f]=[...new Set([...(it[f]||[]),n.id])];await saveItem(it)}
/* ---------- multi-select relationship ---------- */
const relList=p=>(Array.isArray(p&&p.rels)?p.rels:String(p&&p.rel||"").split(/[;,]/).map(x=>x.trim()).filter(Boolean));
const allRels=()=>[...new Set([...RELS,...S.people.flatMap(relList)])];
function relMulti(id,vals){return`<div class="mchips" id="${id}" data-vals="${esc(vals.join("|"))}">${relChips(vals)}<span class="pw"><input class="add" data-pick="1" data-ent="relopt" autocomplete="off" placeholder="Add relationship…"></span></div>`}
const relChips=vals=>vals.map(v=>`<span class="ch">${esc(v)}<b data-act="relrm" data-v="${esc(v)}">×</b></span>`).join("");
function relVals(id){const e=document.getElementById(id);return e?e.dataset.vals.split("|").filter(Boolean):[]}
function relSet(box,vals){box.dataset.vals=vals.join("|");const pw=box.querySelector(".pw");box.querySelectorAll(".ch").forEach(c=>c.remove());pw.insertAdjacentHTML("beforebegin",relChips(vals))}
function relMenu(inp){const box=inp.closest(".mchips"),have=new Set(relVals(box.id)),q=inp.value.trim().toLowerCase();
  let rows=allRels().filter(r=>!have.has(r)&&(!q||r.toLowerCase().includes(q))).map(r=>`<div data-act="relopt" data-v="${esc(r)}">${esc(r)}</div>`).join("");
  if(q&&!allRels().some(r=>r.toLowerCase()===q)&&!have.has(inp.value.trim()))rows+=`<div data-act="relopt" data-v="${esc(inp.value.trim())}"><span class="mute">＋ Add new relationship</span> “${esc(inp.value.trim())}”</div>`;
  let m=inp.parentNode.querySelector(".pickmenu");if(!m){m=document.createElement("div");m.className="pickmenu";inp.parentNode.appendChild(m)}m.innerHTML=rows||`<div class="hd">Nothing left to add</div>`}

/* ---------- natural dates ---------- */
function natDay(d){const r=rel(d);const w=longDate(d);return(r==="Today"||r==="Tomorrow"||r==="Yesterday")?r+" · "+w:w}
function weekLabel(d){const ws=weekStart(d),we=addDays(ws,6),t=weekStart(today());return(ws===t?"This week · ":ws===addDays(t,7)?"Next week · ":ws===addDays(t,-7)?"Last week · ":"Week of ")+shortDate(ws)+" – "+shortDate(we)}
/* ---------- events page ---------- */
function eventsPage(){
  const E=S.ev=S.ev||{};Object.assign(E,{q:E.q||"",range:E.range||"upcoming",group:E.group===undefined?"day":E.group,person:E.person||"",coll:E.coll||"",sphere:E.sphere||"",dir:E.dir||1,mode:E.mode||"list",imgs:!!E.imgs,detail:E.detail||"normal",type:E.type||"",main:!!E.main});
  const all=dedupeShow(V().filter(i=>i.kind==="event"));
  const t=today();
  const cnt={upcoming:all.filter(i=>i.date>=t).length,past:all.filter(i=>i.date<t).length,all:all.length};
  const pid=E.person?(S.people.find(p=>p.name.toLowerCase()===E.person.toLowerCase())||{}).id:null;
  let list=all.filter(i=>(E.range==="all"||(E.range==="upcoming"?i.date>=t:i.date<t))&&(!E.q||(i.text+" "+(i.detail||"")).toLowerCase().includes(E.q.toLowerCase()))&&(!E.person||(pid&&(i.people||[]).includes(pid)))&&(!E.coll||(i.colls||[]).some(c=>cname(c).toLowerCase()===E.coll.toLowerCase()))&&(!E.sphere||i.sphere===E.sphere)&&(!E.type||(E.type==="_guess"?i.etypeAuto:(i.etype||"")===E.type))&&(!E.main||i.main)&&(!E.whose||whoseOf(i)===E.whose));
  const dir=E.range==="past"?-E.dir:E.dir;
  S.exView={items:list};
  list.sort((a,b)=>dir*(a.date.localeCompare(b.date)||((timeMin(cleanTitle(a).time)??9999)-(timeMin(cleanTitle(b).time)??9999))));
  const gk={day:i=>i.date,week:i=>weekStart(i.date),month:i=>monthOf(i.date),sphere:i=>i.sphere||DEFAULT_SPHERE,type:i=>i.etype||"",person:null};
  const lab={day:k=>natDay(k),week:k=>weekLabel(k),month:k=>{const[y,m]=k.split("-");return MON[+m-1]+" "+y},sphere:k=>k,type:k=>k?etE(k)+" "+etL(k):"Untyped"};
  let G=E.group;if(E.mode==="board"&&["day","week","month",""].includes(G))G="type";
  let groups;
  if(G==="person"){const m=new Map();list.forEach(i=>{const ps=(i.people||[]).length?i.people:["—"];ps.forEach(p=>{if(!m.has(p))m.set(p,[]);m.get(p).push(i)})});groups=[...m].sort((a,b)=>a[0]==="—"?1:b[0]==="—"?-1:fname(a[0]).localeCompare(fname(b[0]))).map(([k,a])=>[k==="—"?"No one tagged":fname(k),a])}
  else if(!G)groups=[["",list]];
  else{const m=new Map();list.forEach(i=>{const k=gk[G](i);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});groups=[...m].map(([k,a])=>[lab[G](k),a,k])}
  const collNames=[...new Set(all.flatMap(i=>(i.colls||[]).map(cname)))].sort(),pplNames=[...new Set(all.flatMap(i=>(i.people||[]).map(fname)))].sort();
  const guessN=all.filter(i=>i.etypeAuto||i.etype===undefined).length;
  const sel=(k,opts)=>`<select data-act="evsel" data-k="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(E[k])===String(v)?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  let h=`<div class="ctlp"><div class="ctlr"><div class="ctll">Show</div><div class="ctlc"><div class="seg">${[["upcoming","Upcoming"],["past","Past"],["all","All"]].map(([k,l])=>`<button data-act="evset" data-k="range" data-v="${k}" class="${E.range===k?"on":""}">${l} <span class="mute">${cnt[k]}</span></button>`).join("")}</div>
   <button class="pillsel ${E.main?"on":""}" data-act="evset" data-k="main" data-v="${E.main?"":"1"}">★ Main events only</button></div></div>
  <div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="evq" placeholder="Search events" value="${esc(E.q)}" style="width:170px">
   <select class="pillsel ${E.type?"on":""}" data-act="evsel" data-k="type"><option value="">Type</option>${ETYPES.map(([v,e,l])=>`<option value="${v}" ${E.type===v?"selected":""}>${e} ${l}</option>`).join("")}<option value="_guess" ${E.type==="_guess"?"selected":""}>Guessed, not confirmed</option></select>
   <input class="pillsel ${E.person?"on":""}" list="ev-pl" data-act="evin" data-k="person" placeholder="Person…" value="${esc(E.person)}" style="width:120px"><datalist id="ev-pl">${pplNames.map(n=>`<option value="${esc(n)}"></option>`).join("")}</datalist>
   ${collNames.length?`<input class="pillsel ${E.coll?"on":""}" list="ev-cl" data-act="evin" data-k="coll" placeholder="Collection…" value="${esc(E.coll)}" style="width:120px"><datalist id="ev-cl">${collNames.map(n=>`<option value="${esc(n)}"></option>`).join("")}</datalist>`:""}
   <select class="pillsel ${E.sphere?"on":""}" data-act="evsel" data-k="sphere"><option value="">Sphere</option>${SPHERES.map(x=>`<option ${E.sphere===x?"selected":""}>${esc(x)}</option>`).join("")}</select>
   <select class="pillsel ${E.whose?"on":""}" data-act="evsel" data-k="whose"><option value="">Whose</option><option value="mine" ${E.whose==="mine"?"selected":""}>Mine</option><option value="other" ${E.whose==="other"?"selected":""}>Others'</option></select></div></div>
  <div class="ctlr"><div class="ctll">View</div><div class="ctlc"><div class="seg">${["list","table","board"].map(m=>`<button class="${E.mode===m?"on":""}" data-act="evset" data-k="mode" data-v="${m}">${({table:"Table",list:"List",board:"Board"})[m]}</button>`).join("")}</div>
   <span class="mute">Group</span>${sel("group",[["day","Day"],["week","Week"],["month","Month"],["type","Type"],["sphere","Sphere"],["person","Person"],["","None"]])}
   <button data-act="evdir">${E.dir>0?"Earliest first":"Latest first"}</button>
   <span class="mute">Detail</span>${sel("detail",[["compact","Less"],["normal","Normal"],["full","More"]])}
   <button class="pillsel ${E.imgs?"on":""}" data-act="evset" data-k="imgs" data-v="${E.imgs?"":"1"}" title="Show an image card on events that have images">🖼 Images</button>
   <span class="sp"></span><span class="mute">${list.length} events</span>${guessN?`<button data-act="evai" title="Let AI categorize events that are untyped or only guessed">✨ Categorize ${guessN} with AI</button>`:""}</div></div></div>`;
  if(!list.length)return h+`<p class="mute">No events match.</p>`;
  const o={showDate:G!=="day",detail:E.detail,imgs:E.imgs,grid:E.mode==="list"};
  const hd=(l,a,k)=>l?`<div class="dh${k&&G==="day"&&k===t?" now":""}">${esc(l)} <span class="c">${a.length}</span></div>`:"";
  if(E.mode==="table"){
    const row=i=>{const c=cleanTitle(i);return`<tr data-id="${esc(i.id)}"><td>${esc(shortDate(i.date))}</td><td>${esc(c.time||"")}</td><td>${i.main?"★ ":""}<span data-act="edit" style="cursor:pointer">${esc(c.t)}</span></td><td>${i.etype?esc(etE(i.etype)+" "+etL(i.etype)):""}${i.etypeAuto?" <span class='mute'>·guess</span>":""}</td><td>${esc((i.people||[]).map(fname).join(", "))}</td><td>${esc(i.sphere||"")}</td>${E.imgs?`<td>${(()=>{const ms=imgsOf(i.id),m=ms.find(x=>x.id===i.thumb)||ms[0];return m?`<img class="evthumb" style="margin:0" data-act="imgview" data-iid="${esc(m.id)}" src="${esc(imgSrc(m))}">`:""})()}</td>`:""}</tr>`};
    h+=`<div class="tw"><table><thead><tr><th>Date</th><th>Time</th><th>Event</th><th>Type</th><th>People</th><th>Sphere</th>${E.imgs?"<th>Image</th>":""}</tr></thead><tbody>${groups.map(([l,a,k])=>(l?`<tr><td colspan="${E.imgs?7:6}" class="dh" style="display:table-cell">${esc(l)} <span class="c">${a.length}</span></td></tr>`:"")+a.map(row).join("")).join("")}</tbody></table></div>`;
    return h}
  if(E.mode==="board"){h+=`<div class="board">${groups.map(([l,a])=>`<div class="col"><h3>${esc(l||"Events")} <span class="mute">${a.length}</span></h3>${a.map(i=>evRow(i,{...o,showDate:true})).join("")}</div>`).join("")}</div>`;return h}
  h+=groups.map(([l,a,k])=>hd(l,a,k)+a.map(i=>evRow(i,o)).join("")).join("");
  return h;
}
function aiTypes(){return(async()=>{
  if(!S.sample){toast("AI isn't available in this view");return}
  const list=V().filter(i=>i.kind==="event"&&(i.etype===undefined||i.etypeAuto)).slice(0,300);
  if(!list.length){toast("Nothing to categorize");return}
  toast("Categorizing "+list.length+" events…",4000);let n=0;
  for(let k=0;k<list.length;k+=30){const ch=list.slice(k,k+30);
    const prompt="Classify each journal event into exactly one type. Types: local (everyday outings, coffee with friends, the office, classes, hikes, walks), milestone (graduations, achievements, belt tests, races finished, ordinations, firsts, retirements), trip (travel away from home by plane, car or train), visitor (people visiting from out of town), gathering (parties, birthdays, holidays, weddings, memorials, reunions), family (home life, kids, pets, school events), call (calls, voicemails, video calls), health (medical, dental, vet, checkups), work (work meetings and projects), other. Reply with ONLY a JSON object mapping each id to its type, for these events:\n"+ch.map(i=>i.id+" | "+i.date+" | "+i.text+" | "+(i.detail||"").slice(0,80).replace(/\n/g," ")).join("\n");
    try{const r=await S.sample(prompt,{modelTier:"quick"});const m=(r.text||"").match(/\{[\s\S]*\}/);const o=m?JSON.parse(m[0]):{};
      for(const i of ch){const v=o[i.id];if(ETYPES.some(e=>e[0]===v)){i.etype=v;i.etypeAuto=true;i.etypeAI=true;await saveItem(i);n++}}}catch(e){}}
  toast("AI categorized "+n+" events. They stay marked as guesses until you confirm.",5000);paintContent()})()}
/* ---------- daily layouts ---------- */
function defOrd(i,day){
  if(i.kind==="event"){const m=timeMin(cleanTitle(i).time);if(m!=null)return m}
  if(i.created){const d=new Date(i.created),ds=ymd(d);if(ds===day)return d.getHours()*60+d.getMinutes()+0.5}
  return 1441+((i.created||0)%1000)/1000;
}
const effOrd=(i,day)=>i.ord!=null?i.ord:defOrd(i,day);
function flowList(items,day){
  const arr=doneArr(items.slice().sort((a,b)=>effOrd(a,day)-effOrd(b,day)||(a.created||0)-(b.created||0)));
  return`<div class="flowlist" data-day="${day}">`+arr.map(i=>`<div class="flowrow"${DRAGA} data-fid="${esc(i.id)}"><span class="grip" title="Drag to reorder">⋮⋮</span><div class="fr">${i.kind==="event"?evRow(i,{noDetail:0,noDrag:1}):itemRow(i,{noDrag:1})}</div></div>`).join("")+`</div>`;
}
function layoutBody(c){
  const{evs,evsAll,tasks,done,notes,days}=c;const addBtn=k=>`<button class="lnk" data-act="addin" data-k="${k}">Add</button>`;
  const addRow=(k,ph)=>S.addIn===k?`<div class="quick"><input class="qa" data-kind="${k}" data-autofocus placeholder="${ph}" autocomplete="off"><button class="pri" data-act="qadd">Add</button><button data-act="addin" data-k="${k}">Cancel</button></div>`:"";
  const nowc=x=>x===today()?" now":"";
  const ctl=`<span class="mute" style="margin-left:6px">Group</span><select data-act="dgroup">${GROUPS.filter(([v])=>S.layout!=="sphere"||v!=="sphere").map(([v,l])=>`<option value="${v}" ${(S.layout==="sphere"?((S.dgroup&&S.dgroup!=="sphere")?S.dgroup:""):(S.dgroup!=null?S.dgroup:(S.range==="day"?"sphere":"due")))===v?"selected":""}>${l}</option>`).join("")}</select><span class="mute">Sort</span><select data-act="dsort">${SORTS.map(([f,l])=>`<option value="${f}" ${((S.sorts.daily||{f:"star"}).f)===f?"selected":""}>${l}</option>`).join("")}</select><button data-act="dsortdir">${(S.sorts.daily||{d:1}).d>0?"↑":"↓"}</button>`;
  S._ctl=ctl;
  const evTimeSort=a=>a.slice().sort((x,y)=>x.date.localeCompare(y.date)||((timeMin(cleanTitle(x).time)??9999)-(timeMin(cleanTitle(y).time)??9999)));
  if(S.layout==="flow"){
    let h=`<div class="panel"><h2>Timeline <span class="c">${evs.length+tasks.length+done.length+notes.length}</span><span class="sp"></span>${addBtn("task")}</h2>${addRow("task","Add anything: task, event or note")}<p class="mute" style="margin:0 0 6px">Everything in one running list, like a rapid-logged page. Events sit at their time, other things in the order you wrote them. Drag the ⋮⋮ handle to reorder, or drop a task on the middle of another to merge or link them.</p>`;
    const dl=S.range==="day"?[days[0]]:days;
    dl.forEach(x=>{const its=[...evs,...tasks,...done,...notes].filter(i=>S.range==="day"||(i.kind==="task"?tday(i)===x:i.date===x));
      const seen=new Set(),uniq=its.filter(i=>!seen.has(i.id)&&seen.add(i.id));
      if(S.range!=="day")h+=`<div class="sub${nowc(x)}">${esc(longDate(x))}</div>`;
      h+=uniq.length?flowList(uniq,x):`<p class="mute">Nothing logged.</p>`});
    return h+`</div>`;
  }
  if(S.layout==="sphere"){
    let h=evfBar(evsAll);
    const grp=(S.dgroup&&S.dgroup!=="sphere")?S.dgroup:"";
    SPHERES.forEach(sp=>{
      const e=evs.filter(i=>(i.sphere||DEFAULT_SPHERE)===sp),t=tasks.filter(i=>(i.sphere||DEFAULT_SPHERE)===sp),d=done.filter(i=>(i.sphere||DEFAULT_SPHERE)===sp),n=notes.filter(i=>(i.sphere||DEFAULT_SPHERE)===sp);
      const tot=e.length+t.length+d.length+n.length;
      const adding=S.addIn&&S.addIn.startsWith("sph|"+sp+"|");
      if(!tot&&!adding)return;
      h+=`<div class="panel tint" style="--tc:${tintFor("sphere:"+sp)}"><h2>${esc(sphName(sp))} <span class="c">${tot}</span><span class="sp"></span>${["task","event","note"].map(k=>`<button class="lnk" data-act="sphadd" data-s="${esc(sp)}" data-k="${k}">+ ${k[0].toUpperCase()+k.slice(1)}</button>`).join("")}${tintSw("sphere:"+sp)}</h2>${adding?`<div class="quick"><input class="qa" data-kind="${S.addIn.split("|")[2]}" data-sphere="${esc(sp)}" data-autofocus placeholder="Add a ${S.addIn.split("|")[2]} to ${esc(sp)}" autocomplete="off"><button class="pri" data-act="qadd">Add</button><button data-act="sphadd" data-s="${esc(sp)}" data-k="${S.addIn.split("|")[2]}">Cancel</button></div>`:""}`;
      if(e.length)h+=`<div class="sub">Events · ${e.length}</div>`+evTimeSort(e).map(i=>evRow(i,{showDate:S.range!=="day",grid:1,notype:1,nonotes:1})).join("");
      if(t.length||d.length){h+=`<div class="sub">Tasks · ${t.length}${d.length?" · "+d.length+" done":""}</div>`;
        const old=S.dgroup;S.dgroup=grp;h+=taskGroups(doneMode()==="hide"?t:[...t,...d],days,S.range).replace('<p class="mute">Nothing open.</p>','');S.dgroup=old}
      if(n.length)h+=`<div class="sub">Notes &amp; ideas · ${n.length}</div>`+n.map(i=>itemRow(i,{showDate:S.range!=="day"})).join("");
      h+=`</div>`});
    return h;
  }
  const evHtml=evs.length?(S.range==="day"?evs.map(i=>evRow(i,{grid:1,sph:1,nonotes:1})).join(""):days.map(x=>{const q=evs.filter(e=>e.date===x);return q.length?`<div class="sub${nowc(x)}">${esc(longDate(x))}</div>`+q.map(i=>evRow(i,{grid:1,sph:1,nonotes:1})).join(""):""}).join("")):`<p class="mute">${evsAll.length?"No events match these filters.":"No events logged. Add one, or set up the day from your calendars."}</p>`;
  const wideEv=evs.some(e=>S.expanded[e.id]),wideTk=[...tasks,...done].some(e=>S.expanded[e.id]);
  return layoutBlocks({evs,evsAll,tasks,done,notes,days,evHtml,wideEv,wideTk,addBtn,addRow,ctl});
}
/* one quiet line above the day's tasks, only when some have a duration: the free time between the day's timed events inside
   working hours (Settings › Planning…), against the minutes of the day's open tasks (src/dates.ts › capacity). Someone
   else's events don't take your time. Orange when more is planned than there is room for. */
function workHours(){const m=S.maint||{};return{start:m.workStart||DT.DEFAULT_WORK.start,end:m.workEnd||DT.DEFAULT_WORK.end}}
function capNote(evs,tasks){if(!tasks.some(i=>+i.minutes>0))return"";
  const c=DT.capacity(evs.filter(e=>whoseOf(e)!=="other").map(e=>cleanTitle(e).time||e.time),tasks.map(i=>+i.minutes||0),workHours());
  return c.line?`<p class="capnote${c.over?" over":""}" title="Working hours ${esc(fmtMin(DT.parseClock(workHours().start)??540))} to ${esc(fmtMin(DT.parseClock(workHours().end)??1020))} (Settings › Planning…)">${ic("clock")}<span>${esc(c.line)}</span></p>`:""}
function openPlanSettings(){const w=workHours();
  openModal(`<h3 style="margin-top:0">Planning</h3><div class="f"><label for="pl_s">Working day starts</label><input type="time" id="pl_s" value="${esc(w.start)}"><label for="pl_e">Working day ends</label><input type="time" id="pl_e" value="${esc(w.end)}"></div>
    <p class="mute dsm">Today compares the free time between your events inside these hours with the time your tasks need, once tasks have durations.</p><div class="row"><span class="sp"></span><button class="pri" id="pl_ok">Done</button></div>`);
  const put=()=>{const s=g("pl_s").value,e=g("pl_e").value;if(!s||!e||e<=s){toast("The working day must end after it starts.");return false}S.maint.workStart=s;S.maint.workEnd=e;saveMaint();return true};
  g("pl_s").onchange=g("pl_e").onchange=put;g("pl_ok").onclick=()=>{if(put()){closeModal();paintContent()}}}
const DASH_BLOCKS={attention:"Needs your attention",events:"Events",tasks:"Tasks",notes:"Notes & ideas",review:"Needs review",summary:"Day summary",collections:"Collections"};
const DASH_DEF=[{id:"attention",on:true,w:2},{id:"events",on:true,w:1},{id:"tasks",on:true,w:1},{id:"notes",on:true,w:2},{id:"review",on:false,w:1},{id:"summary",on:false,w:1},{id:"collections",on:false,w:1}];
function dash(){if(S._dash)return S._dash;let d=null;try{d=JSON.parse(localStorage.getItem("bj_dash")||"null")}catch(e){}
  const ids=Object.keys(DASH_BLOCKS),b=(d&&Array.isArray(d.blocks)?d.blocks:[]).filter(x=>ids.includes(x.id)).map(x=>({id:x.id,on:!!x.on,w:x.w===2?2:1,min:!!x.min}));
  DASH_DEF.forEach(x=>{if(!b.some(y=>y.id===x.id)){if(x.id==="attention")b.unshift({...x,min:false});else b.push({...x,min:false})}});
  S._dash={blocks:b,small:!!(d&&d.small),more:!!(d&&d.more)};if(S._dash.more)S.detailMode="all";return S._dash}
function saveDash(){PREF.set("bj_dash",JSON.stringify(S._dash));paintTop();paintContent()}
function moveSec(a,b){const L=dash().blocks,from=L.findIndex(x=>x.id===a),to=L.findIndex(x=>x.id===b);if(from<0||to<0||from===to)return;const[x]=L.splice(from,1);L.splice(to,0,x);saveDash()}
/* "Needs your attention" tiles for Today (rules in src/attention.ts) */
function attnTiles(){
  const td=today(),now=Date.now(),open=V().filter(isOpen),seen=inboxSeenAt(),inb=inboxNew();
  return ATN.attentionTiles({overdue:open.filter(overdue).length,inbox:inb.length,inboxNew:inb.filter(p=>(p.created||0)>seen).length,
    followUps:open.filter(i=>ATN.needsFollowUp(i,td,now)).length,prioToday:open.filter(i=>i.star&&i.date===td).length,cap:CAP,
    lastSweepAt:S.lastSweep&&S.lastSweep.at,nowMs:now});
}
function layoutBlocks(c){
  const{evs,evsAll,tasks,done,notes,days,evHtml,wideEv,wideTk,addBtn,addRow,ctl}=c,D=dash(),t=today();
  /* one … menu per block head (owner, 2026-12-04: the heads mixed outlined chips, icons and text links); the block's own extras
     (sort, "All Tasks") come first, then resize and minimize, which stay off phones */
  const ctlb=(id,more)=>`<span class="mwrap blkm${more?"":" only"}"><button class="tbi" data-act="imenu" aria-haspopup="menu" title="More" aria-label="More for ${DASH_BLOCKS[id]}">${ic("more")}</button><div class="menu imenu" role="menu">${more||""}<button data-act="blksize" data-id="${id}" role="menuitem">${(D.blocks.find(x=>x.id===id)||{}).w===2?"Make Narrower":"Make Wider"}</button><button data-act="blkmin" data-id="${id}" role="menuitem">Minimize to the Bottom</button></div></span>`;
  const grip=k=>`<span class="grip"${DRAGA} tabindex="0" role="button" data-sec="${k}" title="Drag to rearrange (or use the arrow keys)" aria-label="Rearrange ${DASH_BLOCKS[k]}">${ic("grip")}</span>`;
  const BK={events:"event",tasks:"task",notes:"note"};
  const head=(k,title,n,extra,more)=>`<h2>${grip(k)}${BK[k]?kindTile(BK[k],"sm")+" ":""}${title} <span class="c">${n}</span><span class="sp"></span>${extra||""}${ctlb(k,more)}</h2>`;
  let nh="";if(notes.length){bySphere(notes).forEach((arr,s)=>{if(arr.length)nh+=`<div class="sub">${sphLabel(s)} · ${arr.length}</div>`+arr.map(i=>itemRow(i,{showDate:S.range!=="day"})).join("")})}
  const box=(n,l)=>`<div class="msb"><b>${n}</b><span>${l}</span></div>`;
  const atnT=S.range==="day"?attnTiles():[];
  const panel={
   attention:()=>`<div class="panel">${head("attention","Needs your attention",atnT.length)}<div class="atns">${atnT.map(x=>`<button class="atn${x.tone?" "+x.tone:""}" data-go="${esc(x.go)}"><span class="atn-n">${x.count!=null?x.count:"·"}</span><span class="atn-t"><b>${esc(x.title)}</b><span class="mute">${esc(x.detail)}</span></span></button>`).join("")}</div></div>`,
   events:()=>`<div class="panel">${head("events","Events",evs.length+(evs.length!==evsAll.length?" of "+evsAll.length:""),addBtn("event"))}${evfBar(evsAll)}${addRow("event","e.g. Lunch with Chris tomorrow at noon")}${evHtml}</div>`,
   tasks:()=>`<div class="panel">${head("tasks","Tasks",tasks.length+(done.length?" · "+done.length+" done":""),`${S.range==="day"?prioChip(S.date):""}${addBtn("task")}`,`<button data-act="tsort" role="menuitem">${S.tsortOpen?"Hide Group and Sort":"Group and Sort…"}</button><button data-go="list:tasks" role="menuitem">All Tasks</button>`)}${S.tsortOpen?`<div class="tsortbar">${ctl}</div>`:""}${addRow("task","e.g. Send the Hackett follow-up by Friday")}${S.range==="day"?capNote(evsAll,tasks):""}${taskGroups(doneMode()==="hide"?tasks:[...tasks,...done],days,S.range)}</div>`,
   notes:()=>`<div class="panel">${head("notes","Notes &amp; ideas",notes.length,addBtn("note"))}${addRow("note","A thought, idea or reflection")}${nh||`<p class="mute">No notes or ideas for this ${S.range==="day"?"day":"range"} yet.</p>`}</div>`,
   summary:()=>{const od=V().filter(overdue).length,pr=V().filter(i=>isOpen(i)&&i.star&&i.date===S.date).length,nx=evs.filter(e=>S.date!==t||(timeMin(cleanTitle(e).time||e.time)??-1)>=new Date().getHours()*60+new Date().getMinutes())[0];
     return`<div class="panel">${head("summary","Day summary","")}<div class="msum">${box(evs.length,"events")}${box(tasks.length,"open tasks")}${box(done.length,"done")}${box(pr+" of "+CAP,"priorities")}${box(od,"overdue")}${box(inboxNew().length,"in Inbox")}</div>${nx?`<p class="mute dsm" style="margin:var(--s2) 0 0">Next: ${esc(cleanTitle(nx).time||nx.time||"")} ${esc(cleanTitle(nx).t)}</p>`:""}</div>`},
   review:()=>{const att=attentionItems().filter(x=>!(x.act==="setup"&&!x.daily)&&x.act!=="dupes"&&!(x.act==="triage"&&x.k==="stale")&&x.go!=="colls"),cats=maintCats().filter(x=>!mSnoozed(x.id));
     const arow=x=>`<div class="nrow"><div class="nmid"><b>${esc(x.title)}</b><div class="mute">${esc(x.sub||"")}</div></div>${x.n!=null?`<span class="nnum">${x.n}</span>`:""}<button ${x.go?`data-go="${esc(x.go)}"`:`data-act="${x.act}"${x.d?` data-d="${x.d}"`:""}${x.k?` data-k="${x.k}"`:""}`}>Open</button></div>`;
     return`<div class="panel">${head("review","Needs review",att.length+cats.length,`<button class="lnk" data-act="setup" data-d="${S.date}">Review Today</button>`)}${att.map(arow).join("")}${cats.map(revRow).join("")||(att.length?"":`<p class="mute">Nothing needs you right now.</p>`)}</div>`},
   collections:()=>{const cs=S.colls.slice().sort((a,b)=>cntFor("coll",b.id)-cntFor("coll",a.id)||a.name.localeCompare(b.name)).slice(0,10);
     return`<div class="panel">${head("collections","Collections",S.colls.length,`<button class="lnk" data-go="colls">All Collections</button>`)}${cs.map(co=>{const its=V().filter(i=>(i.colls||[]).includes(co.id)).sort((a,b)=>(b.date||"").localeCompare(a.date||"")),l=its[0];return`<div class="it"><div class="mid"><div class="ttl"><span data-go="coll:${esc(co.id)}" style="cursor:pointer">${collEmoji(co.id)?esc(collEmoji(co.id))+" ":""}${esc(co.name)}</span> <span class="mute dsm">${its.length}</span></div>${l?`<div class="mute dsm">Latest: ${esc(shortOf(l).slice(0,70))} · ${esc(shortDate(l.date))}</div>`:""}</div></div>`}).join("")||`<p class="mute">No collections yet.</p>`}</div>`}};
  const on=D.blocks.filter(b=>b.on&&(b.id!=="attention"||atnT.length)),vis=on.filter(b=>!b.min),tray=on.filter(b=>b.min);
  const cnt={attention:atnT.length,events:evs.length,tasks:tasks.length,notes:notes.length,review:"",summary:"",collections:S.colls.length};
  return`<div class="cols2 daysecs">${vis.map(b=>`<div class="sec${(b.w===2||(b.id==="events"&&wideEv)||(b.id==="tasks"&&wideTk))?" full":""}" data-sec="${b.id}">${panel[b.id]()}</div>`).join("")}</div>${tray.length?`<div class="daytray"><span class="mute dsm">Minimized</span>${tray.map(b=>`<button class="pillb" data-act="blkmin" data-id="${b.id}" title="Show ${esc(DASH_BLOCKS[b.id])}">${esc(DASH_BLOCKS[b.id])}${cnt[b.id]!==""?" "+cnt[b.id]:""}</button>`).join("")}</div>`:""}`}
(function(){let drag=null;
  document.addEventListener("dragstart",e=>{const g=e.target.closest&&e.target.closest(".grip");if(!g)return;drag=g.dataset.sec;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",drag)}catch(x){}});
  document.addEventListener("dragend",()=>{drag=null;document.querySelectorAll(".sec.over").forEach(x=>x.classList.remove("over"))});
  document.addEventListener("dragover",e=>{const t=e.target.closest&&e.target.closest(".sec");if(!t||!drag)return;e.preventDefault();document.querySelectorAll(".sec.over").forEach(x=>x.classList.remove("over"));t.classList.add("over")});
  document.addEventListener("drop",e=>{const t=e.target.closest&&e.target.closest(".sec");if(!t||!drag)return;e.preventDefault();const a=drag;drag=null;moveSec(a,t.dataset.sec)});
  document.addEventListener("keydown",e=>{const g=e.target.closest&&e.target.closest(".grip");if(!g)return;const d=({ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1})[e.key];if(!d)return;e.preventDefault();const v=dash().blocks.filter(b=>b.on&&!b.min),i=v.findIndex(b=>b.id===g.dataset.sec),t=v[i+d];if(t){moveSec(g.dataset.sec,t.id);setTimeout(()=>{const n=document.querySelector('.grip[data-sec="'+g.dataset.sec+'"]');if(n)n.focus()},0)}});
})();
/* drop a task on a task: Merge or Link (its twin is Merge or Link With… in the task's … menu). In the timeline, only the middle
   half of a row is a merge target; the top and bottom quarters still reorder. */
(function(){
  let src=null;
  const rowOf=n=>n&&n.closest?(n.closest(".flowrow")||n.closest(".it[data-id]")):null;
  const idOf=r=>r?(r.dataset.fid||r.dataset.id):null;
  const taskOf=r=>{const x=r&&itemById(idOf(r));return x&&JOINABLE.includes(x.kind)&&!x.sensitive?x:null};
  const clear=()=>document.querySelectorAll(".mdrop").forEach(x=>x.classList.remove("mdrop"));
  const mid=(r,e)=>{if(!r.classList.contains("flowrow"))return true;const b=r.getBoundingClientRect(),y=(e.clientY-b.top)/b.height;return y>.25&&y<.75};
  const target=e=>{const r=src&&rowOf(e.target),t=r&&taskOf(r);return t&&t.id!==src.id&&mid(r,e)?{r,t}:null};
  document.addEventListener("dragstart",e=>{const r=rowOf(e.target);src=r&&(r.classList.contains("flowrow")||r.draggable)?taskOf(r):null;
    if(src&&!r.classList.contains("flowrow")){e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",src.id)}catch(x){}r.classList.add("dragging")}},true);
  document.addEventListener("dragover",e=>{const m=target(e);if(!m){clear();return}
    e.preventDefault();e.stopPropagation();document.querySelectorAll(".flowrow.over").forEach(x=>x.classList.remove("over"));
    if(!m.r.classList.contains("mdrop")){clear();m.r.classList.add("mdrop")}},true);
  document.addEventListener("drop",e=>{const m=target(e);if(!m)return;
    e.preventDefault();e.stopPropagation();const a=src;src=null;clear();document.querySelectorAll(".it.dragging").forEach(x=>x.classList.remove("dragging"));openMergeLink(a,m.t)},true);
  document.addEventListener("dragend",()=>{src=null;clear();document.querySelectorAll(".it.dragging").forEach(x=>x.classList.remove("dragging"))},true);
})();
/* drag to reorder in the timeline */
(function(){
  let dragId=null;
  document.addEventListener("dragstart",e=>{const r=e.target.closest&&e.target.closest(".flowrow");if(!r)return;dragId=r.dataset.fid;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",dragId)}catch(x){}r.classList.add("dragging")});
  document.addEventListener("dragend",()=>{dragId=null;document.querySelectorAll(".flowrow.dragging,.flowrow.over").forEach(x=>x.classList.remove("dragging","over"))});
  document.addEventListener("dragover",e=>{const r=e.target.closest&&e.target.closest(".flowrow");if(!r||!dragId)return;e.preventDefault();document.querySelectorAll(".flowrow.over").forEach(x=>x.classList.remove("over"));r.classList.add("over")});
  document.addEventListener("drop",async e=>{const r=e.target.closest&&e.target.closest(".flowrow");if(!r||!dragId)return;e.preventDefault();
    const list=r.closest(".flowlist"),day=list.dataset.day,tid=r.dataset.fid;if(tid===dragId)return;
    const rows=[...list.querySelectorAll(".flowrow")].map(x=>x.dataset.fid).filter(x=>x!==dragId);
    const rect=r.getBoundingClientRect(),after=e.clientY>rect.top+rect.height/2;let idx=rows.indexOf(tid)+(after?1:0);
    const val=id=>effOrd(itemById(id),day),prev=idx>0?val(rows[idx-1]):null,next=idx<rows.length?val(rows[idx]):null;
    const it=itemById(dragId);if(!it)return;
    it.ord=prev==null?(next==null?0:next-1):next==null?prev+1:(prev+next)/2;
    dragId=null;await saveItem(it);
  });
})();
/* ---------- report ---------- */
function pageReport(){
  const T=V().filter(i=>i.kind==="task"),done=T.filter(i=>i.status==="done"),open=T.filter(isOpen);
  const days=(a,b)=>Math.max(0,Math.round((pd(b.slice(0,10))-pd(a.slice(0,10)))/86400000));
  const dur=done.filter(i=>i.doneAt).map(i=>days(loggedOf(i),i.doneAt));
  const avg=dur.length?(dur.reduce((a,b)=>a+b,0)/dur.length).toFixed(1):"—";
  const same=dur.filter(x=>x===0).length;
  const migd=T.filter(i=>nmig(i)>0);
  const top=open.filter(i=>nmig(i)>0).sort((a,b)=>nmig(b)-nmig(a)||loggedOf(a).localeCompare(loggedOf(b))).slice(0,15);
  const tile=(n,l)=>`<div class="panel" style="flex:1;min-width:140px;margin:0"><div class="t-title" >${n}</div><div class="mute">${l}</div></div>`;
  let h=`<p class="mute">One record per task. Each keeps when it was logged, its due date, when it was completed, and every time it was migrated, so you can see what you do versus what you keep pushing.</p>
  <div class="row" style="gap:10px;align-items:stretch">${tile(T.length,"tasks logged")}${tile(done.length,"completed")}${tile(open.length,"open")}${tile(same,"done the day they were logged")}${tile(avg,"avg days, logged to done")}${tile(migd.length,"migrated at least once")}</div>
  <div class="panel"><h2>Most-migrated open tasks <span class="c">${top.length}</span></h2>${top.length?top.map(i=>`<div class="it" data-id="${esc(i.id)}"><span class="chk" data-act="cycle" data-tip="Mark complete"></span><div class="mid"><div class="ttl"><span data-act="edit">${esc(i.text)}</span></div><div class="dt">Logged ${esc(shortDate(loggedOf(i)))} · due ${esc(shortDate(tday(i)))} · migrated ${nmig(i)}×</div></div></div>`).join(""):`<p class="mute">No open task has been migrated yet.</p>`}</div>
  <div class="panel"><h2>By sphere</h2><table><thead><tr><th>Sphere</th><th>Logged</th><th>Done</th><th>Open</th><th>Migrations</th></tr></thead><tbody>${SPHERES.map(sp=>{const t=T.filter(i=>(i.sphere||DEFAULT_SPHERE)===sp);return`<tr><td>${esc(sp)}</td><td>${t.length}</td><td>${t.filter(i=>i.status==="done").length}</td><td>${t.filter(isOpen).length}</td><td>${t.reduce((a,i)=>a+nmig(i),0)}</td></tr>`}).join("")}</tbody></table></div>`;
  return h;
}

function pageEvent(){
  const x=itemById(S.arg);if(!x||x.kind!=="event")return`<p>Event not found. <a href="#events">Back to events</a></p>`;
  return docPage(x);
}
function personList(){
  const P=S.pf=S.pf||{area:"",q:"",sort:"name",mode:"list",group:""};
  const GK={type:p=>ptList(p).join(" + ")||"Untyped",rel:p=>relList(p)[0]||"—",company:p=>p.company||"—",letter:p=>(lastName(p)[0]||"#").toUpperCase(),open:p=>personStats(p).open.length?"Has open tasks":"No open tasks"};
  const gkeys=(a,gf)=>{const m=new Map();a.forEach(p=>{const k=gf(p);if(!m.has(k))m.set(k,[]);m.get(k).push(p)});return[...m].sort((x,y)=>x[0]==="—"?1:y[0]==="—"?-1:x[0].localeCompare(y[0]))};
  let arr=S.people.filter(p=>!p.ignored&&(!P.ptype||(P.ptype==="_none"?!ptList(p).length:ptList(p).includes(P.ptype)))&&(!P.rel||relList(p).includes(P.rel))&&(!P.org||p.company===P.org)&&(!P.q||[p.name,p.rel,p.company,p.role,p.email].join(" ").toLowerCase().includes(P.q.toLowerCase())));
  const n=p=>cntFor("person",p.id);
  const sorters={name:(a,b)=>lastName(a).localeCompare(lastName(b))||firstName(a).localeCompare(firstName(b)),type:(a,b)=>ptList(a).join().localeCompare(ptList(b).join())||a.name.localeCompare(b.name),items:(a,b)=>n(b)-n(a)||a.name.localeCompare(b.name),company:(a,b)=>(a.company||"~").localeCompare(b.company||"~")||a.name.localeCompare(b.name)};
  arr.sort(sorters[P.sort]||sorters.name);if(P.dir<0)arr.reverse();
  const counts={Work:0,Personal:0,_none:0};S.people.forEach(p=>{const l=ptList(p);if(!l.length)counts._none++;l.forEach(a=>counts[a]++)});
  const hidden=S.people.filter(p=>p.ignored).length;
  const tail=quietLine([["Not tracked",hidden,`data-go="data"`],["Archived",(S.arch_people||[]).length,`data-go="archived"`]]);
  S.pshown=arr.map(p=>p.id);const sel=pselOn()?S.psel.ids:null;
  let h=(sel?pselBar():"")+`<div class="row"><span class="mute lsub">${arr.length} of ${S.people.length-hidden} people</span><span class="sp"></span><button class="lnk" data-go="cleanup">Review People</button></div>
  <div class="ctlp" data-vk="people"><div class="ctlr"><div class="ctll">Show</div><div class="ctlc"><button class="pillsel ${P.ptype?"":"on"}" data-act="ptfilt" data-v="">All <span class="mute">${S.people.length-hidden}</span></button>${[["Work","💼 Work"],["Personal","🏠 Personal"],["_none","Untyped"]].filter(([v])=>counts[v]).map(([v,l])=>`<button class="pillsel ${P.ptype===v?"on":""}" data-act="ptfilt" data-v="${v}">${l} <span class="mute">${counts[v]}</span></button>`).join("")}</div></div><div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="pq" data-q placeholder="Search people" value="${esc(P.q)}" style="width:190px"><select class="pillsel ${P.rel?"on":""}" data-act="pfsel" data-k="rel"><option value="">Relationship</option>${allRels().map(x=>`<option ${P.rel===x?"selected":""}>${esc(x)}</option>`).join("")}</select><select class="pillsel ${P.org?"on":""}" data-act="pfsel" data-k="org"><option value="">Organization</option>${[...new Set(S.people.map(p=>p.company).filter(Boolean))].sort().map(x=>`<option ${P.org===x?"selected":""}>${esc(x)}</option>`).join("")}</select></div></div><div class="ctlr"><div class="ctll">View</div><div class="ctlc"><div class="seg">${["list","table","board"].map(m=>`<button class="${P.mode===m?"on":""}" data-act="pmode" data-v="${m}">${({table:"Table",list:"List",board:"Board"})[m]}</button>`).join("")}</div>
   <span class="mute">Group</span><select data-act="pgroup">${[["","None"],["type","Type"],["rel","Relationship"],["company","Organization"],["letter","Last-name letter"],["open","Open tasks"]].map(([v,l])=>`<option value="${v}" ${(P.group||"")===v?"selected":""}>${l}</option>`).join("")}</select><span class="mute">Sort</span><select data-act="psort">${[["name","Last name"],["type","Type"],["items","Most mentioned"],["company","Organization"]].map(([v,l])=>`<option value="${v}" ${P.sort===v?"selected":""}>${l}</option>`).join("")}</select><button data-act="pdir">${P.dir<0?"↓":"↑"}</button><span class="sp"></span><span class="mute">${arr.length} of ${S.people.length}</span></div></div></div>`;
  const ms=mergeSuggest();
  if(ms.length&&!P.q)h+=`<div class="panel"><h2>Possible duplicates <span class="c">${ms.length}</span></h2>${ms.map(([a,b])=>`<div class="row" style="margin:3px 0"><span>${esc(a.name)} <span class="mute">→</span> <b>${esc(b.name)}</b></span><span class="sp"></span><button data-act="pmerge" data-from="${esc(a.id)}" data-to="${esc(b.id)}">Merge</button></div>`).join("")}</div>`;
  if(!arr.length)return h+`<p class="mute">No one matches.</p>`+tail;
  const sub=p=>p.context?p.context:[p.rel,p.role,p.company].filter(Boolean).join(" · ");
  const info=p=>{const st=personStats(p);const bits=[];if(st.open.length)bits.push(st.open.length+" open");if(st.last)bits.push("last "+shortDate(st.last));if(st.open[0])bits.push("next: "+st.open[0].text.slice(0,40));return bits.join(" · ")};
  const lead=p=>sel?`<input type="checkbox" class="tsb" data-act="psel" ${sel[p.id]?"checked":""} aria-label="Select ${esc(dispName(p))}">`:"";
  const card=p=>`<div class="pcard${sel?" pcrow selrow"+(sel[p.id]?" picked":""):""}" ${sel?`data-pid="${esc(p.id)}"`:`data-go="person:${esc(p.id)}"`}>${lead(p)}${pav(p)}<div style="min-width:0"><b>${esc(dispName(p))}</b> <span class="mute">${n(p)}</span>${p.kind==="group"?` <span class="chip mu">group</span>`:""}<div class="mute" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sub(p))||"&nbsp;"}${p.areaGuess&&p.area!=="Unsorted"?" <span title='Area guessed from where they appear'>~</span>":""}</div><div class="x">${esc(info(p))}</div></div></div>`;
  if(P.mode==="board"){const gf=GK[P.group||"type"];P.group=P.group||"type";return h+`<div class="board">${gkeys(arr,gf).map(([k,a])=>`<div class="col"><h3>${esc(k)} <span class="mute">${a.length}</span></h3>${a.map(card).join("")}</div>`).join("")}</div>`+tail}
  if(P.mode==="table"){const row=p=>`<tr class="${sel?"pcrow selrow"+(sel[p.id]?" picked":""):""}" ${sel?`data-pid="${esc(p.id)}"`:`data-go="person:${esc(p.id)}"`} style="cursor:pointer"><td>${lead(p)}${avatar(p.name)} ${esc(dispName(p))}</td><td>${esc(ptList(p).join(" + "))}</td><td>${esc(p.rel||"")}</td><td>${esc(p.company||"")}${p.role?` <span class='mute'>· ${esc(p.role)}</span>`:""}</td><td>${esc(p.email||"")}</td><td>${personStats(p).open.length||""}</td><td>${personStats(p).n}</td></tr>`;
    const body=P.group&&GK[P.group]?gkeys(arr,GK[P.group]).map(([k,a])=>`<tr><td class="bg2" colspan="8" ><b>${esc(k)}</b> <span class="mute">${a.length}</span></td></tr>`+a.map(row).join("")).join(""):arr.map(row).join("");
    return h+`<div class="tw"><table><thead><tr><th>Name</th><th>Type</th><th>Relationship</th><th>Org · role</th><th>Email</th><th>Open</th><th>Items</th></tr></thead><tbody>${body}</tbody></table></div>`+tail}
  if(P.group&&GK[P.group])return h+gkeys(arr,GK[P.group]).map(([k,a])=>`<div class="gt">${esc(k)} <span class="c">${a.length}</span></div>`+a.map(card).join("")).join("")+tail;
  return h+arr.map(card).join("")+tail;
}
function personHead(x){
  const fl=[["How I know them",x.context],["Type",ptList(x).join(", ")],["Relationship",relList(x).join(", ")],["Organizations",orgHist(x)],["Lives in",x.place],["Email",x.email?`<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>`:""],["Phone",x.phone]];
  return`<div class="row" style="align-items:center"><span data-act="cropphoto" data-id="${esc(x.id)}" title="Click to crop or zoom" style="cursor:pointer">${pav(x,1)}</span><div style="flex:1"><b class="t-head" >${esc(dispName(x))}</b>${x.preferred?` <span class="mute dsm">${esc(x.name)}</span>`:""}<div class="mute">${esc(x.context||[relList(x).join(", "),x.role,x.company].filter(Boolean).join(" · "))}</div></div><button data-act="editent">Edit</button></div>
  <div class="panel"><div class="pf">${fl.filter(f=>f[1]).map(([l,v])=>`<span class="mute">${l}</span><span>${l==="Email"||l==="Organizations"?v:esc(v)}</span>`).join("")}${(x.links||[]).length?`<span class="mute">Links</span><span>${x.links.map(l=>`<a href="${esc(l)}" target="_blank" rel="noopener">${esc(linkLabel(l))}</a>`).join(" · ")}</span>`:""}${(x.akas||[]).length?`<span class="mute">Also appears as</span><span>${esc(x.akas.join(", "))}</span>`:""}<span class="mute">Tags</span><span>${personTagsRow(x)}</span></div></div>`;
}
function pageEntity(kind){
  if(kind==='event')return pageEvent();
  const arr=kind==="person"?S.people:kind==="event"?S.events:S.colls;const x=arr.find(a=>a.id===S.arg);
  if(!x)return`<p>Not found. <a href="#${kind==="person"?"people":kind==="event"?"events":"colls"}">Back</a></p>`;
  const f=kind==="person"?"people":kind==="event"?"events":"colls";const items=V().filter(i=>(i[f]||[]).includes(x.id));
  if(edOn())return edForm(x)+`<div class="row edrel"><span class="mute">${items.length} items</span></div>`+itemsView(items,kind+x.id,"month");
  let h=kind==="person"?personHead(x)+personPhotos(x)+`<div class="row"><span class="mute">${items.length} items</span></div>`:`<div class="row"><button data-act="editent">Edit</button>${kind==="coll"&&x.dynamic?`<button class="pri" data-act="sweep">✨ Refresh with AI</button>`:""}<span class="mute">${items.length} items</span><span class="sp"></span></div>`;
  if(x.definition)h+=`<p class="mute">Definition: ${esc(x.definition)}${x.lastRun?" · last refreshed "+new Date(x.lastRun).toLocaleDateString():""}</p>`;
  if(x.start)h+=`<p class="mute">${esc(x.start)}${x.end?" → "+esc(x.end):""}</p>`;
  if(x.note)h+=`<div class="panel mkd">${inlineImgs(mdRender(null,x.note),1)}</div>`;
  if(S.busy)h+=`<p class="mute">⏳ ${esc(S.busy)}</p>`;
  S.exView={key:kind+x.id};
  if(kind==="person"){
    /* On your list / Waiting on them: open tasks on the Waiting for list that name this person are theirs to deliver */
    const sp=ATN.splitPersonTasks(V().filter(i=>i.kind==="task"),x.id),wid=new Set(sp.waitingOnThem.map(i=>i.id)),rest=items.filter(i=>!wid.has(i.id));
    /* the page opens on the Timeline layout, newest first (owner, 2026-12-05); mentions and organization changes join the rail */
    const key=kind+x.id;if(!S.sorts[key])S.sorts[key]={f:"date",d:-1};
    (S.lensPg=S.lensPg||{})[key]={kind:"person",id:x.id,name:pname(x.id),attrs:{rel:relList(x),type:ptList(x),area:[x.area].filter(Boolean),org:orgsOf(x).map(o=>o.name||(o.org&&((S.orgs||[]).find(g=>g.id===o.org)||{}).name)||"").filter(Boolean)}};
    const terms=nameTerms().filter(a=>a[1]===x.id).map(a=>a[0]).concat([x.name]);
    const men=TLN.mentionsCached(x.id+"|"+S.items.length+"|"+(S._tlv||0)+"|"+terms.join(","),()=>TLN.findMentions(V().filter(i=>!i.sensitive&&!wid.has(i.id)),x.id,terms,i=>cleanTitle(i).t+" "+(i.detail||""))).filter(i=>!(i.people||[]).includes(x.id));
    (S.tlx=S.tlx||{})[key]={pid:x.id,name:dispName(x),mentions:men,milestones:TLN.orgMilestones(orgsOf(x).map(o=>({name:o.name||(o.org&&((S.orgs||[]).find(g=>g.id===o.org)||{}).name)||"",role:o.role,rel:o.rel,start:o.start,end:o.end})))};
    if(wid.size)h+=`<div class="panel"><h2>Waiting on them <span class="c">${sp.waitingOnThem.length}</span><span class="sp"></span><button class="lnk" data-go="list:lwait">Waiting for</button></h2>${sp.waitingOnThem.map(i=>itemRow(i,{showDate:1})).join("")}</div><div class="sub">On your list</div>`;
    h+=(tselOn()?tselBar(key):"")+itemsView(rest,key,"month");return h;
  }
  if(kind==="coll"){(S.lensPg=S.lensPg||{})[kind+x.id]={kind:"coll",id:x.id,name:cname(x.id),attrs:{}};(S.photoBase=S.photoBase||{})[kind+x.id]=(S.imgs||[]).filter(m=>!m.place&&imgHasTag(m,x.id)).map(imgRow)}
  h+=(tselOn()?tselBar(kind+x.id):"")+itemsView(items,kind+x.id,"month");return h;
}
const moveText=p=>{const ev=S.items.find(i=>i.id===p.targetId),t=ev?cleanTitle(ev).t:"an event";return p.cancel?"Cancel “"+t+"”":"Move “"+t+"” to "+[p.newDate&&shortDate(p.newDate),p.newTime].filter(Boolean).join(" · ")};
function propLabel(p){return({merge:"Merge",moveEv:"Change event",add:"Add",migrate:"Migrate to this day",collAdd:"Add to 📁 "+(p.collName||""),docTags:"People and tags for a document",tag:"Tag"})[p.kind]||p.kind}
const isNew=p=>(p.status==="pending"||(p.status==="snoozed"&&(p.snoozeUntil||"")<=today()))&&(p.kind!=="docTags"||S.items.some(i=>i.id===p.targetId));
const inboxNew=()=>S.props.filter(isNew);
function propBody(p){
  const tgt=p.targetId&&S.items.find(i=>i.id===p.targetId);
  let body;
  if(p.kind==="merge"){const keep=S.items.find(i=>i.id===p.keepId);body=`<div><b>Merge duplicates</b> · ${esc(keep?cleanTitle(keep).t:p.item.text)}</div><div class="mute">Keeps the fullest copy and folds people, notes and tags from ${(p.dropIds||[]).length} other${(p.dropIds||[]).length>1?"s":""}: ${(p.dropIds||[]).map(x=>{const o=S.items.find(i=>i.id===x);return o?esc(o.text):""}).join(" · ")}</div>`}
  else if(p.kind==="moveEv"){const ev=S.items.find(i=>i.id===p.targetId);body=`<div><b>${esc(moveText(p))}</b></div>${ev?`<div class="mute">Now ${esc(shortDate(ev.date))}${ev.time?" · "+esc(ev.time):""}. Changes the existing event (no copy); Undo puts it back.</div>`:""}`}
  else body=`<div><b>${esc(propLabel(p))}</b> ${p.item?`<span class="chip mu">${esc(p.item.kind||"note")}</span> ${esc(p.item.text)}`:""}</div>${p.item&&p.item.detail?`<div class="mute" style="white-space:pre-wrap">${esc(p.item.detail.slice(0,400))}${p.item.detail.length>400?"…":""}</div>`:""}${p.kind==="add"&&p.item&&p.status==="pending"?`<div class="row" style="gap:var(--s1);flex-wrap:wrap"><span class="mute">People</span>${ppChips(p.tagPeople,true)}${ppAddBox()}${(p.tagEvents||[]).map(x=>`<span class="chip">🗓️ ${esc(x)}</span>`).join("")}${(p.tagPeople||[]).filter(n=>!engKnown(n)).map(n=>`${(p.ignoreGuess||[]).includes(n)?'<span class="mute dsm">Probably not worth tracking (only named in a meeting).</span>':`<span class="mute dsm">${esc(n)} is new: added as a person with this.</span>`}<button class="lnk" data-act="pign" data-n="${esc(n)}" title="Don't create a record for ${esc(n)}, and stop suggesting them">Don't track ${esc(n)}</button>`).join("")}</div><div class="row" style="gap:var(--s1);flex-wrap:wrap"><span class="mute">Collections</span>${ppChips(p.tagColls,true,"colls")}${ppAddBox("colls")}</div>`:(p.tagPeople||[]).length||(p.tagColls||[]).length||(p.tagEvents||[]).length?`<div>${(p.tagPeople||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join("")}${(p.tagEvents||[]).map(x=>`<span class="chip">🗓️ ${esc(x)}</span>`).join("")}${(p.tagColls||[]).map(x=>`<span class="chip">📁 ${esc(x)}</span>`).join("")}</div>`:""}`;
  const lk=p.src&&/^(https:|evernote:)/.test(p.src.link||"")?` <a class="chip src" href="${esc(p.src.link)}" target="_blank" rel="noopener">⎘ Source</a>`:"";
  body+=(p.item&&p.item.kind==="task"&&p.item.due?`<div class="mute dsm">Due ${esc(shortDate(p.item.due))}${p.dueGuess?` <span class="chip mu" title="The AI guessed this date">guess</span>`:""}${p.item.list==="waiting"?" · waiting for":""}</div>`:"")+(p.quote?`<div class="pquote">“${esc(p.quote)}”${lk}</div>`:lk?`<div>${lk}</div>`:"");
  if(p.item&&isFuzzy(p.item))body+=`<div class="mute dsm">Date: ${esc(dateLabel(p.item))} (approximate)</div>`;
  if(p.kind==="add"&&p.status==="pending"){
    const le=(p.linkEvents||[]).map(id=>S.items.find(i=>i.id===id)).filter(Boolean)[0];
    if(le)body+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">This mentions an event you already have</div><div>${esc(cleanTitle(le).t)} · ${esc(shortDate(le.date))}</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><span class="mute dsm">It will be linked when you confirm.</span><button class="lnk" data-act="pevno">Not This Event</button></div></div>`;
    else if(p.eventOffer)body+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">This seems to mention an event I can't find in your log</div><div>“${esc(p.eventOffer.title)}”</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><button data-act="pevnew">Create the Event Too…</button><button class="lnk" data-act="pevno">No Event</button></div></div>`}
  if(p.similar&&p.similar.length&&p.status==="pending"){const ex=S.items.find(i=>i.id===p.similar[0]);if(ex)body+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">You may already have this</div><div>${esc(ex.kind==="task"?"Task":"Note")}: ${esc(cleanTitle(ex).t.slice(0,160))}</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><button data-act="psim" data-m="merge">Merge into It</button><button data-act="psim" data-m="link">Keep Both and Link Them</button><button class="lnk" data-act="psim" data-m="no">Not the Same</button></div></div>`}
  return body+`<div class="mute">${p.kind==="migrate"&&tgt?"Moves the existing task from "+esc(tgt.date)+" (no copy). ":""}${esc(p.reason||"")}${p.src&&p.src.name?` · source: ${esc(p.src.name)}${p.src.loc?" · "+esc(p.src.loc):""}`:""}</div>`;
}
/* ---------- Inbox rows: the same look as Today, with quick fields and one-click actions ---------- */
const synthItem=p=>({...p.item,id:"p:"+p.id,date:p.item.date||p.date});
function propTitleLine(p){const it=synthItem(p),sx=`<select class="sphsel" data-act="pfield" data-f="sphere" aria-label="Sphere">${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select>`;
  if(it.kind==="event")return evTtl(it,cleanTitle(it),"normal",{grid:1,sph:1,sphX:sx});
  const c=cleanTitle(it);
  return`<div class="ttl eg"><span class="tm"></span><span class="tc"><span data-act="edit">${esc(c.t||it.text)}</span>${it.star?` <span class="star prio" title="Priority">${ic("bang")}</span>`:""}${it.kind==="task"&&it.due?` <span class="mute dsm">Due ${esc(shortDate(it.due))}${p.dueGuess?" (guess)":""}${it.list==="waiting"?" · waiting for":""}</span>`:""}</span><span class="bd"><span class="wcol"></span><span class="tcol">${sx}</span></span></div>`}
function propExtras(p,inCard){let h="";const it=p.item;
  if(it&&isFuzzy(it))h+=`<div class="mute dsm">Date: ${esc(dateLabel(it))} (approximate)</div>`;
  const le=(p.linkEvents||[]).map(id=>S.items.find(i=>i.id===id)).filter(Boolean)[0];
  if(p.status==="pending"){
    if(le)h+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">This mentions an event you already have</div><div>${esc(cleanTitle(le).t)} · ${esc(shortDate(le.date))}</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><span class="mute dsm">It will be linked when you confirm.</span><button class="lnk" data-act="pevno">Not This Event</button></div></div>`;
    else if(p.eventOffer)h+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">This seems to mention an event I can't find in your log</div><div>“${esc(p.eventOffer.title)}”</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><button data-act="pevnew">Create the Event Too…</button><button class="lnk" data-act="pevno">No Event</button></div></div>`;
    if(p.similar&&p.similar.length){const ex=S.items.find(i=>i.id===p.similar[0]);if(ex)h+=`<div class="panel" style="margin:var(--s2) 0"><div class="mute dsm">You may already have this</div><div>${esc(ex.kind==="task"?"Task":"Note")}: ${esc(cleanTitle(ex).t.slice(0,160))}</div><div class="row" style="gap:var(--s1);margin-top:var(--s1)"><button data-act="psim" data-m="merge">Merge into It</button><button data-act="psim" data-m="link">Keep Both and Link Them</button><button class="lnk" data-act="psim" data-m="no">Not the Same</button></div></div>`}}
  // people and tags are in the label line (propMeta); the quote is left out inside an entry's card, which shows the words once
  if(p.quote&&!inCard)h+=`<div class="pquote">“${esc(p.quote)}”</div>`;
  return h}
function propQuick(p){const it=p.item,k=it.kind||"note";
  return`<div class="row pq" style="gap:var(--s2);flex-wrap:wrap;align-items:center">
   <select data-act="pfield" data-f="kind" aria-label="Type">${["task","event","note"].map(x=>`<option value="${x}" ${k===x?"selected":""}>${x[0].toUpperCase()+x.slice(1)}</option>`).join("")}</select>
   ${k==="task"?`<select data-act="pfield" data-f="list" aria-label="List">${[["next","Next Action"],["waiting","Waiting For"],["someday","Someday/Maybe"]].map(([v,l])=>`<option value="${v}" ${(it.list||"next")===v?"selected":""}>${l}</option>`).join("")}</select>`:""}
   <input type="date" data-act="pfield" data-f="date" value="${esc(it.date||p.date||"")}" aria-label="Day">
   ${k==="event"?`<input data-act="pfield" data-f="time" placeholder="Time" value="${esc(it.time||"")}" style="width:110px" aria-label="Time">`:""}</div>`}
/* the proposal's fields as one quiet line of small labels under its title (owner, 2026-12-02: the Inbox was spread out and
   unclear). Each label is the field itself: a click opens its menu or date picker. Kind, list (tasks), due day (tasks) or day,
   time (events), sphere, then attachments it will carry, people it names (new ones with Don't Track) and tags. */
function propMeta(p,inCard){const it=p.item,k=it.kind||"note",pend=p.status==="pending";
  // each label shows its value as text, with the real menu laid over it (invisible), so it is only as wide as its words
  const sel=(f,opts,v,lab)=>`<label class="pm pmd"><span>${esc((opts.find(o=>o[0]===v)||opts[0])[1])}</span><select data-act="pfield" data-f="${f}" aria-label="${lab}" ${pend?"":"disabled"}>${opts.map(([x,l])=>`<option value="${x}" ${v===x?"selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
  const bits=[sel("kind",[["task","Task"],["event","Event"],["note","Note"]],k,"Type")];
  if(k==="task")bits.push(sel("list",[["next","Next action"],["waiting","Waiting for"],["someday","Someday"]],it.list||"next","List"));
  if(k==="task")bits.push(`<label class="pm pmd" title="Due day"><span>${it.due?"Due "+esc(shortDate(it.due))+(p.dueGuess?" (guess)":""):"No due day"}</span><input type="date" data-act="pfield" data-f="due" value="${esc(it.due||"")}" aria-label="Due day" ${pend?"":"disabled"}></label>`);
  else bits.push(`<label class="pm pmd" title="Day"><span>${esc(shortDate(it.date||p.date||today()))}</span><input type="date" data-act="pfield" data-f="date" value="${esc(it.date||p.date||"")}" aria-label="Day" ${pend?"":"disabled"}></label>`);
  if(k==="event")bits.push(`<input class="pm pmt" data-act="pfield" data-f="time" placeholder="Time" value="${esc(it.time||"")}" aria-label="Time" ${pend?"":"disabled"}>`);
  bits.push(`<label class="pm pmd"><span>${esc(it.sphere||DEFAULT_SPHERE)}</span><select data-act="pfield" data-f="sphere" aria-label="Sphere" ${pend?"":"disabled"}>${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select></label>`);
  if(k==="event"&&it.whose==="other")bits.push(`<span class="pm pmx" title="On someone else's calendar">Someone else's</span>`);
  const cp=p.capture&&(S.caps||[]).find(x=>x.id===p.capture),nf=((cp&&cp.files)||[]).length;
  if(nf)bits.push(`<span class="pm pmx" title="${esc((cp.files||[]).map(f=>f.name||f.url||"file").join(", "))} will be attached">📎 ${nf}</span>`);
  (p.tagPeople||[]).forEach(n=>bits.push(`<span class="pm pmx${engKnown(n)?"":" newp"}">${esc(n)}${engKnown(n)?"":` <span class="mute">new</span>`}${pend&&!engKnown(n)?` <button class="lnk" data-act="pign" data-n="${esc(n)}" title="Don't create a record for ${esc(n)}, and stop suggesting them">Don't Track</button>`:""}</span>`));
  (p.tagColls||[]).forEach(n=>bits.push(`<span class="pm pmx">#${esc(n)}</span>`));
  return`<div class="pmeta">${bits.join("")}</div>`}
const ibxShut=()=>{try{return new Set(JSON.parse(localStorage.getItem("bj_ibx_shut")||"[]"))}catch(e){return new Set()}};
/* Merge Into…: pick something you already have; the proposal's title and notes go into its notes, its people are added, and the
   proposal counts as confirmed. One Undo. */
function openPropMerge(p){const it=p.item;
  openModal(`<h3 style="margin-top:0">Merge into…</h3><p class="mute">Pick what “${esc(String(it.text).slice(0,60))}” should be added to.</p><input id="pm_q" placeholder="Search tasks, notes and events" autocomplete="off" style="width:100%"><div id="pm_l" class="mpk"></div><div class="row"><button id="pm_c">Cancel</button></div>`);
  const mine=wtok(it.text),sc=x=>[...wtok(x.text)].filter(w=>mine.has(w)).length+(x.kind===it.kind?1:0);
  const paint=()=>{const q=g("pm_q").value.trim().toLowerCase();const l=V().filter(i=>JOINABLE.includes(i.kind)&&!i.sensitive&&(i.kind!=="task"||isOpen(i))&&(!q||String(i.text).toLowerCase().includes(q))).sort((a,b)=>sc(b)-sc(a)||String(idate(b)).localeCompare(String(idate(a)))).slice(0,12);
    g("pm_l").innerHTML=l.length?l.map(i=>`<button data-id="${esc(i.id)}"><span>${esc(i.kind==="event"?cleanTitle(i).t:i.text)}</span> <span class="mute dsm">${kindWord(i.kind)} · ${esc(shortDate(idate(i)))}</span></button>`).join(""):`<p class="mute">Nothing matches.</p>`};
  g("pm_q").oninput=paint;paint();g("pm_c").onclick=closeModal;g("pm_q").focus();
  g("pm_l").onclick=async e=>{const b=e.target.closest("button[data-id]"),x=b&&itemById(b.dataset.id);if(!x)return;closeModal();
    const snap=JSON.parse(JSON.stringify(x)),add=[it.text,it.detail].filter(Boolean).join("\n");
    x.detail=(x.detail?x.detail+"\n\n":"")+add;for(const n of p.tagPeople||[]){const id=await ensureEntity("people",n);if(id&&!(x.people||[]).includes(id))x.people=[...(x.people||[]),id]}
    await saveItem(x);p.status="accepted";p.mergedInto=x.id;await save("props",p);render();
    toastUndo("Merged into “"+String(x.text).slice(0,40)+"”.",async()=>{upsertLocal("items",snap);await save("items",snap);p.status="pending";delete p.mergedInto;await save("props",p);render()})}}
/* ---------- Inbox cards (owner, 2026-12-02, after their other app's inbox): what it is, why it's here, where it came from, a
   read-only summary with Edit details, and one row of actions along the bottom ---------- */
const PDISMISS=[["notmine","Not mine to do"],["handled","Already handled"],["notaction","Not something to act on"],["wrong","Wrong details"]];
function propSrcOf(p){const cp=p.capture&&(S.caps||[]).find(x=>x.id===p.capture),s=p.src||{},link=/^(https:|evernote:)/.test(s.link||"")?s.link:"";
  const lab=cp?"Your entry"+(cp.src&&cp.src.loc?" ("+cp.src.loc+")":""):p.calName?"Calendar: "+p.calName:/gmail|mail/i.test(s.name||p.srcType||"")?"Email"+((p.reason||"").match(/“([^”]+)”/)?": "+(p.reason.match(/“([^”]+)”/)[1]).slice(0,60):""):(s.name||"Sweep");
  return{lab,link}}
/* the Source chip only when it adds something to the reason line: a link to open, or a name the reason doesn't already say
   ("From your capture" beside a "Capture" or "Your entry" chip says it twice; owner, 2026-12-05) */
function propSrcSays(p){const{lab,link}=propSrcOf(p);if(link)return true;const r=String(p.reason||"").toLowerCase();if(!r)return true;
  const m=lab.match(/^Your entry(?: \((.*)\))?$/);
  if(m)return!(/your (capture|entry)|revised with your correction/.test(r)&&(!m[1]||r.includes(m[1].toLowerCase())));
  return!r.includes(lab.toLowerCase())}
function propSrc(p){const{lab,link}=propSrcOf(p);
  return link?`<a class="chip srcc" href="${esc(link)}" target="_blank" rel="noopener" title="Open the source">${esc(lab)} ${ic("fwd")}</a>`:`<span class="chip srcc">${esc(lab)}</span>`}
function propGroup(p){if(p.kind!=="add"||!p.item)return"Suggested changes";if(p.capture&&(S.caps||[]).some(k=>k.id===p.capture&&k.type==="quick"))return"Your entries";
  if(p.calName||/calendar/i.test((p.src&&p.src.name)||p.srcType||""))return"Calendar";if(/gmail|mail/i.test((p.src&&p.src.name)||p.srcType||""))return"Email";return"Sweeps and other"}
/* a document's suggested people, tags and sphere (proposeDocTags): the same card, with only those fields and the actions that fit an
   item you already have (Confirm adds them to it; no Already Done, Merge Into or full editor) */
function docPropParts(p,open,L){const it=p.item,people=p.tagPeople||[],tags=p.tagColls||[],tgt=S.items.find(i=>i.id===p.targetId);
  const sum=`<button type="button" class="pc-sum" data-act="pdet" aria-expanded="${open}">${it.sphere&&it.sphere!==p.sphereFrom?L("Sphere",esc(sphName(it.sphere))):""}${people.length?L("People",esc(people.join(", "))):""}${tags.length?L("Tags",esc(tags.join(", "))):""}${!people.length&&!tags.length&&!(it.sphere&&it.sphere!==p.sphereFrom)?L("Adds","nothing yet"):""}<span class="sp"></span><span class="pc-tog">${open?"Hide details":"Edit details"} ${ic("chevd")}</span></button>`;
  const det=open?`<div class="pc-grid">
    <label>Sphere</label><div class="pc-line"><select data-act="pfield" data-f="sphere" aria-label="Sphere">${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select></div>
    <label>People</label><div class="pc-line">${ppChips(people,true)}${ppAddBox()}</div>
    <label>Tags</label><div class="pc-line">${ppChips(tags,true,"colls")}${ppAddBox("colls")}</div>
   </div>`:"";
  const acts=`<div class="pc-acts"><button class="pri" data-act="pacc" title="Add these to the document">${ic("check")}<span>Confirm</span></button><span class="mwrap"><button data-act="imenu" aria-haspopup="menu" title="Hide it until later">${ic("clock")}<span>Snooze</span> ${ic("chevd")}</button><div class="menu imenu" role="menu"><button data-act="psnzgo" data-v="tom" role="menuitem">Until Tomorrow</button><button data-act="psnzgo" data-v="mon" role="menuitem">Until Next Monday</button><button data-act="psnzgo" data-v="wk" role="menuitem">For a Week</button></div></span><span class="mwrap"><button data-act="imenu" aria-haspopup="menu" title="Dismiss, with a reason that teaches the next reading">${ic("close")}<span>Dismiss</span> ${ic("chevd")}</button><div class="menu imenu" role="menu"><button data-act="prej" role="menuitem">Dismiss</button><hr><button data-act="prejr" data-v="wrong" role="menuitem">Wrong details</button></div></span><span class="sp"></span>${tgt?`<a class="lnk" href="#item:${esc(tgt.id)}">Open Document</a>`:""}</div>`;
  return{sum,det,acts}}
function propCard(p,sel,inCard){const it=p.item,k=it.kind||"note",open=S.pOpen===p.id,td=today(),isDoc=p.kind==="docTags";
  const c=k==="event"?cleanTitle(it):{t:it.text},conf=p.confidence==null?"":p.confidence>=.8?"High":p.confidence>=.55?"Medium":"Low";
  const cp=p.capture&&(S.caps||[]).find(x=>x.id===p.capture),files=(cp&&cp.files)||[];
  const people=p.tagPeople||[],dayV=k==="task"?it.due:(it.date||p.date),late=k==="task"&&it.due&&DT.isOverdue({...it,kind:"task"},td);
  const rel=d=>d===td?"today":d===addDays(td,1)?"tomorrow":d===addDays(td,-1)?"yesterday":"";
  const dayTxt=k==="task"&&dayV&&DT.dueLabel({...it,kind:"task"},td)?DT.dueLabel({...it,kind:"task"},td)+(it.minutes?" · "+DT.fmtMinutes(it.minutes):""):dayV?shortDate(dayV)+(rel(dayV)?" ("+rel(dayV)+")":"")+(k==="task"&&it.minutes?" · "+DT.fmtMinutes(it.minutes):""):(k==="task"?"Needs a date":"No day");
  const L=(lab,v,cls)=>`<span class="sum-item${cls?" "+cls:""}"><span class="sum-lab">${lab}:</span> ${v}</span>`;
  const sum=`<button type="button" class="pc-sum" data-act="pdet" aria-expanded="${open}">${L(k==="task"?"Due":"Day",esc(dayTxt)+(k==="task"&&p.dueGuess&&it.due?` <span class="mute">(guess)</span>`:""),late?"late":!dayV&&k==="task"?"need":"")}${k==="event"&&it.time?L("Time",esc(it.time)):""}${k==="task"?L("List",esc(({next:"Next action",waiting:"Waiting for",someday:"Someday"})[it.list||"next"])):""}${L("Sphere",esc(sphName(it.sphere||DEFAULT_SPHERE)))}${people.length?L("People",esc(people.slice(0,3).join(", "))+(people.length>3?" +"+(people.length-3):"")):""}${(p.tagColls||[]).length?L("Tags",esc(p.tagColls.join(", "))):""}${files.length?L("Attached",files.length+" file"+(files.length>1?"s":"")):""}<span class="sp"></span><span class="pc-tog">${open?"Hide details":"Edit details"} ${ic("chevd")}</span></button>`;
  const det=open?`<div class="pc-grid">
    <label>Title</label><textarea data-act="pfield" data-f="text" rows="${Math.min(3,Math.max(1,Math.ceil(String(it.text||"").length/80)))}" aria-label="Title">${esc(it.text||"")}</textarea>
    <label>${k==="task"?"Due":"Day"}</label><div class="pc-line"><input type="date" data-act="pfield" data-f="${k==="task"?"due":"date"}" value="${esc(dayV||"")}" aria-label="${k==="task"?"Due":"Day"}">${[["Today",td],["Tomorrow",addDays(td,1)],["Next week",addDays(weekStart(td),7)]].map(([l,d])=>`<button type="button" class="chip${dayV===d?" on":""}" data-act="pset" data-f="${k==="task"?"due":"date"}" data-v="${d}">${l}</button>`).join("")}${k==="task"&&it.due?`<button type="button" class="lnk" data-act="pset" data-f="due" data-v="">No due date</button>`:""}</div>
    ${k==="event"?`<label>Time</label><div class="pc-line"><input data-act="pfield" data-f="time" value="${esc(it.time||"")}" placeholder="e.g. 2:30 PM" aria-label="Time" style="width:9em"></div>`:""}
    <label>Type</label><div class="pc-line"><select data-act="pfield" data-f="kind" aria-label="Type">${[["task","Task"],["event","Event"],["note","Note"]].map(([v,l])=>`<option value="${v}" ${k===v?"selected":""}>${l}</option>`).join("")}</select>${k==="task"?`<span class="mute">List</span><select data-act="pfield" data-f="list" aria-label="List">${[["next","Next action"],["waiting","Waiting for"],["someday","Someday"]].map(([v,l])=>`<option value="${v}" ${(it.list||"next")===v?"selected":""}>${l}</option>`).join("")}</select>`:""}<span class="mute">Sphere</span><select data-act="pfield" data-f="sphere" aria-label="Sphere">${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select></div>
    <label>People</label><div class="pc-line">${ppChips(people,true)}${ppAddBox()}${people.filter(n=>!engKnown(n)).map(n=>`<button class="lnk" data-act="pign" data-n="${esc(n)}" title="Don't create a record for ${esc(n)}, and stop suggesting them">Don't track ${esc(n)}</button>`).join("")}</div>
    <label>Tags</label><div class="pc-line">${ppChips(p.tagColls,true,"colls")}${ppAddBox("colls")}</div>
    <label>Notes</label><textarea data-act="pfield" data-f="detail" rows="${Math.min(6,Math.max(2,Math.ceil(String(it.detail||"").length/90)))}" placeholder="Details to carry into the ${k}" aria-label="Notes">${esc(it.detail||"")}</textarea>
   </div>`:"";
  const acts=`<div class="pc-acts"><button class="pri" data-act="pacc" title="Add it">${ic("check")}<span>Confirm</span></button>${k==="task"?`<button data-act="pdone" title="Log it as a task you already did">${ic("selbox")}<span>Already Done</span></button>`:""}<button data-act="pmerge" title="Add this to something you already have">${ic("swap")}<span>Merge Into…</span></button><span class="mwrap"><button data-act="imenu" aria-haspopup="menu" title="Hide it until later">${ic("clock")}<span>Snooze</span> ${ic("chevd")}</button><div class="menu imenu" role="menu"><button data-act="psnzgo" data-v="tom" role="menuitem">Until Tomorrow</button><button data-act="psnzgo" data-v="mon" role="menuitem">Until Next Monday</button><button data-act="psnzgo" data-v="wk" role="menuitem">For a Week</button></div></span><span class="mwrap"><button data-act="imenu" aria-haspopup="menu" title="Dismiss, with a reason that teaches the next sweep">${ic("close")}<span>Dismiss</span> ${ic("chevd")}</button><div class="menu imenu" role="menu"><button data-act="prej" role="menuitem">Dismiss</button><hr>${PDISMISS.map(([v,l])=>`<button data-act="prejr" data-v="${v}" role="menuitem">${l}</button>`).join("")}<hr><button data-act="prejign" role="menuitem" class="red">Never Suggest This Again</button></div></span><span class="sp"></span><button class="lnk" data-act="pedit" title="Open the full editor">Edit…</button></div>`;
  return`<article class="ibcard${sel[p.id]?" picked":""}${open?" open":""}${S.inboxFocus===p.id?" hl":""}" data-pid="${esc(p.id)}" data-id="p:${esc(p.id)}" data-g="${esc(propGroup(p))}">
   <div class="pc-top"><input type="checkbox" data-act="isel" ${sel[p.id]?"checked":""} aria-label="Select"><span class="kchip pc-kind k-${k}" title="${esc(KIND_WORD[k]||"Note")}">${kindTile(k)}${esc(KIND_WORD[k]||"Note")}</span><span class="pc-title" data-act="pdet" title="Edit details">${esc(k==="event"&&it.time?c.t:it.text)}</span>${conf?`<span class="pc-conf ${conf.toLowerCase()}" title="How sure the AI is">${conf}</span>`:""}</div>
   ${p.reason&&!(inCard&&/^Read by AI|^From your capture/i.test(p.reason))?`<div class="pc-why"><b>Why it's here:</b> ${esc(p.reason)}${/[.!?”"]$/.test(p.reason)?"":"."}${p.sphereWhy&&p.sphereWhy.length?` <span class="mute">Sphere from ${esc(p.sphereWhy.join(", "))}.</span>`:""}</div>`:""}
   ${inCard||!(propSrcSays(p)||p.created)?"":`<div class="pc-src">${propSrcSays(p)?`<span class="sum-lab">Source:</span>${propSrc(p)}`:""}${p.created?`<span class="mute dsm">Found ${esc(agoText(p.created))}</span>`:""}</div>`}
   ${p.quote&&!inCard?`<blockquote class="pc-quote">${esc(p.quote)}</blockquote>`:""}
   ${propExtras(p,true)}${isDoc?(d=>d.sum+d.det+d.acts)(docPropParts(p,open,L)):sum+det+acts}</article>`}
const agoText=t=>{if(!t)return"";const m=Math.round((Date.now()-t)/6e4);return m<1?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+"h ago":shortDate(new Date(t).toISOString().slice(0,10))};
function propRow(p,tab,sel,inCard){
  const srcLink=p.src&&/^(https:|evernote:)/.test(p.src.link||"")?` · <a href="${esc(p.src.link)}" target="_blank" rel="noopener">Open Source</a>`:"";
  const metaBits=inCard?"":[p.reason,(p.src&&p.src.name&&!/^Quick add$/.test(p.src.name)&&!/^From /.test(p.reason||""))?"Source: "+p.src.name:""].filter(Boolean).join(" · ");
  let acts="";
  if(tab==="New")acts=`<button class="pri" data-act="pacc">Confirm</button><span class="psub"><button class="lnk" data-act="prej">Dismiss</button><span class="mwrap"><button class="lnk" data-act="imenu" title="More" aria-label="More actions" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu"><button data-act="pedit" role="menuitem">Edit…</button><button data-act="psnzgo" data-v="tom" role="menuitem">Snooze Until Tomorrow</button><button data-act="psnzgo" data-v="mon" role="menuitem">Snooze Until Next Mon</button><button data-act="psnzgo" data-v="wk" role="menuitem">Snooze for a Week</button><hr><button data-act="prejign" role="menuitem" class="red">Dismiss and Ignore</button></div></span></span>`;
  if(tab==="New")return propCard(p,sel,inCard);
  else if(tab==="Snoozed")acts=`<span class="mute dsm">Back ${esc(shortDate(p.snoozeUntil))}</span><button data-act="prest">Move to New Now</button><button class="lnk red" data-act="prej">Dismiss</button>`;
  else if(tab==="Dismissed")acts=`<button data-act="prest">Restore to New</button>`;
  else if(tab==="Added for you")acts=`<span class="mute dsm">Added directly: ${esc(engKeyLabel(p.ruleKey||"").toLowerCase())}</span>${p.createdId&&S.items.some(i=>i.id===p.createdId)?`<button data-act="pundo">Undo</button>`:`<span class="mute dsm">(removed)</span>`}`;
  else acts=`<span class="mute dsm">Added</span>`;
  return`<div class="it prow${S.pOpen===p.id?" qopen":""}${S.inboxFocus===p.id?" hl":""}" data-pid="${esc(p.id)}" data-id="p:${esc(p.id)}">${tab==="New"?`<input type="checkbox" data-act="isel" ${sel[p.id]?"checked":""} aria-label="Select">`:""}<div class="mid">${propTitleLine(p)}${metaBits||srcLink?`<div class="mute dsm">${esc(metaBits)}${srcLink}</div>`:""}${propExtras(p)}</div>${tab==="New"?propQuick(p):""}<div class="pact">${acts}</div></div>`}
/* when the Inbox was last opened (synced, at most once a minute); the attention tile counts what arrived after it */
const inboxSeenAt=()=>Number(localStorage.getItem("bj_inbox_seen")||0);
function pageReview(){
  setTimeout(()=>{if(Date.now()-inboxSeenAt()>6e4)PREF.set("bj_inbox_seen",String(Date.now()))},0);
  let tab=S.inboxTab||"New";const sel=S.inboxSel=S.inboxSel||{},td=today();
  const sets={New:inboxNew(),Snoozed:S.props.filter(p=>p.status==="snoozed"&&(p.snoozeUntil||"")>td),Dismissed:S.props.filter(p=>p.status==="rejected"),Confirmed:S.props.filter(p=>p.status==="accepted"&&!p.auto),"Added for you":S.props.filter(p=>p.status==="accepted"&&p.auto)};
  if(!sets[tab])tab=S.inboxTab="New";
  const grouped=tab==="New"||tab==="Snoozed";
  const kord=x=>({event:0,task:1,note:2})[(x.item&&x.item.kind)||"note"]??3,tmv=x=>{const m=timeMin(x.item&&x.item.time);return m==null?9999:m};
  const ps=sets[tab].slice().sort(grouped?(a,b)=>(a.date||"").localeCompare(b.date||"")||kord(a)-kord(b)||tmv(a)-tmv(b):(a,b)=>(b.created||0)-(a.created||0)).slice(0,grouped?9999:60);
  const ls=S.lastSweep?"Last sweep "+fmtDT(new Date(S.lastSweep.at).toISOString())+(S.lastSweep.n!=null?" · "+S.lastSweep.n+" new":""):"Not swept yet";
  let h=pbar([
    ...(tab==="New"?[]:[{l:"Show",c:quietBack("Inbox","",`data-act="itab" data-v="New"`)+`<span class="mute">${esc(tab)} · ${sets[tab].length}</span>`}]),
    {l:"Sweeps",c:`${sweepBtn()}<span class="mute dsm">${sweptAgo()}</span>`,x:S.mcp&&S.mcp.evernote?`<button class="lnk" data-go="data">Pull from Evernote…</button>`:""}])+`
`+trustPanel()+(tab==="New"?photoSortPanel():"");
  const qline=tab==="New"?quietLine(["Snoozed","Dismissed","Confirmed","Added for you"].map(t=>[t,sets[t].length,`data-act="itab" data-v="${t}"`])):"",fin=x=>x+qline;
  /* a sticky "Sorting the inbox · N left" bar while there's anything to sort; the line fills as the count falls (since this visit) */
  if(tab==="New"&&ps.length){S.ibxStart=Math.max(S.ibxStart||0,ps.length);const done=S.ibxStart-ps.length;
    /* progress, sweep status and select all live in one header, not three stacked cards (owner, 2026-12-04) */
    const n0=ps.filter(p=>sel[p.id]).length;
    h=`<div class="ibx-prog"><div class="ibx-l1"><b>Sorting the inbox</b><span class="mute">${ps.length} left</span><span class="ibx-bar"><i style="width:${Math.round(100*done/S.ibxStart)}%"></i></span>${done?`<span class="mute dsm">${done} done</span>`:""}<span class="sp"></span><span class="ibx-sw">${sweepBtn()}<span class="mute dsm">${sweptAgo()}</span>${S.mcp&&S.mcp.evernote?`<button class="lnk" data-go="data">Pull from Evernote…</button>`:""}</span></div><div class="ibx-l2"><label><input type="checkbox" data-act="iall" ${n0===ps.length?"checked":""}> Select all</label><span class="mute dsm">${n0?n0+" selected":ps.length+" waiting"}</span><span class="sp"></span>${n0?`<button class="pri" data-act="ibulk" data-v="confirm">Confirm ${n0}</button><button data-act="ibulk" data-v="snooze">Snooze ${n0}</button><button class="warn" data-act="ibulk" data-v="dismiss">Dismiss ${n0}</button>`:""}</div></div>`+trustPanel()+photoSortPanel()}
  else if(tab==="New")S.ibxStart=0;
  if(!ps.length)return fin(h+`<p class="mute">${tab==="New"?"Inbox is clear. Captures the AI is sure about are added directly, with Undo; everything else waits here until you confirm it. It learns from what you confirm, change and dismiss. Dismiss remembers your no; Snooze brings it back later.":"Nothing here."}</p>`);
  const card=p=>{
    if((p.kind==="add"||p.kind==="docTags")&&p.item)return propRow(p,tab,sel);
    let btns="";
    if(tab==="New")btns=`<button class="pri" data-act="pacc">Confirm</button>${p.item&&p.kind==="add"?`<button data-act="pedit">Edit</button>`:""}<button data-act="psnz">Snooze</button><button class="warn" data-act="prej">Dismiss</button>${p.item&&p.kind==="add"?`<button class="lnk" data-act="prejign" title="Dismiss, and never suggest this again">Dismiss and Ignore</button>`:""}`+(S.snzFor===p.id?`<span class="row" style="gap:var(--s1)"><span class="mute">until</span><button data-act="psnzgo" data-v="tom">Tomorrow</button><button data-act="psnzgo" data-v="mon">Next Mon</button><button data-act="psnzgo" data-v="wk">In a week</button></span>`:"");
    else if(tab==="Snoozed")btns=`<span class="mute">Back ${esc(shortDate(p.snoozeUntil))}</span><button data-act="prest">Move to New now</button><button class="warn" data-act="prej">Dismiss</button>`;
    else if(tab==="Dismissed")btns=`<button data-act="prest">Restore to New</button>`;
    else if(tab==="Added for you")btns=`<span class="mute">Added directly: ${esc(engKeyLabel(p.ruleKey||"").toLowerCase())}</span>${p.createdId&&S.items.some(i=>i.id===p.createdId)?`<button data-act="pundo">Undo</button>`:`<span class="mute">(removed)</span>`}`;
    else btns=`<span class="mute">Added</span>`;
    return`<div class="panel prop${S.inboxFocus===p.id?" hl":""}" data-pid="${esc(p.id)}"><div style="display:flex;gap:10px;align-items:flex-start">${tab==="New"?`<input type="checkbox" data-act="isel" ${sel[p.id]?"checked":""} style="margin-top:var(--s1)">`:""}<div style="flex:1;min-width:0">${propBody(p)}</div></div>${clar(p,tab)}<div class="row" style="margin-top:var(--s2)">${btns}</div></div>`};
  /* New: grouped by where things came from (owner's choice, 2026-12-02), each group collapsible; Your entries keep one card per
     thing written, holding what the AI made of it */
  if(tab==="New"){const shut=ibxShut(),gHead=(g,n)=>`<h3 class="ibx-gh"><button type="button" data-act="ibxg" data-g="${esc(g)}" aria-expanded="${!shut.has(g)}">${ic("chevd","ibx-car")}<span>${esc(g)}</span><span class="c">${n}</span></button></h3>`;
    const bund=new Map(),rest=[];ps.forEach(p=>{const cp=p.capture&&(S.caps||[]).find(k=>k.id===p.capture&&k.type==="quick");if(cp){if(!bund.has(cp.id))bund.set(cp.id,{cp,list:[]});bund.get(cp.id).list.push(p)}else rest.push(p)});
    const nIn=[...bund.values()].reduce((a,b)=>a+b.list.length,0);
    if(bund.size){h+=gHead("Your entries",nIn);if(!shut.has("Your entries"))
      /* one card per thing the owner wrote: their words once, attachments beside them, Revise… on demand, and what the AI made
         of it inside the card (owner, 2026-12-02) */
      [...bund.values()].sort((a,b)=>b.cp.at-a.cp.at).forEach(({cp,list})=>{const busy=S.capBusy===cp.id,open=busy||S.capFixOpen===cp.id;
        const when=cp.at?new Date(cp.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):"";
        h+=`<div class="panel capcard" data-cap="${esc(cp.id)}">
         <div class="row capk"><span class="mute dsm">You wrote${cp.src&&cp.src.loc?" · "+esc(cp.src.loc):""}${when?" · "+esc(when):""}</span><span class="sp"></span>${fileChips(cp.files,cp.id)}${S.sample&&!open?`<button class="lnk" data-act="capfixopen">Revise…</button>`:""}</div>
         <div class="capq">${esc(cp.text.slice(0,1200))}${cp.text.length>1200?"…":""}</div>
         ${open&&S.sample?`<div class="row capfixrow"><input class="capfix" placeholder="${busy?"Reading it again…":"Tell me what to change, e.g. make that two tasks, the second due Friday"}" ${busy?"disabled":""}>${S.dict?`<button class="lnk" data-act="capmic" title="Dictate a correction">Dictate</button>`:""}<button data-act="capfix" ${busy?"disabled":""}>${list.length&&!busy?"Revise":"Read"}</button>${busy?"":`<button class="lnk" data-act="capfixclose">Cancel</button>`}</div><div class="row" style="gap:var(--s2);flex-wrap:wrap">${fileAddBtns(cp.id)}</div>`:""}
         <div class="caprows">${list.map(p=>propRow(p,tab,sel,true)).join("")}</div>
         ${list.length>1?`<div class="row"><span class="sp"></span><button class="lnk" data-act="capacc">Confirm All ${list.length}</button></div>`:""}</div>`})}
    const groups=new Map();["Calendar","Email","Sweeps and other","Suggested changes"].forEach(g=>groups.set(g,[]));rest.forEach(p=>groups.get(propGroup(p)).push(p));
    groups.forEach((a,g)=>{if(!a.length)return;h+=gHead(g,a.length);if(!shut.has(g))h+=a.map(card).join("")});
    return fin(h)}
  if(grouped){const byd=new Map();ps.forEach(p=>{const k=p.date||"—";if(!byd.has(k))byd.set(k,[]);byd.get(k).push(p)});const dayCards=a=>{let o="";const used=new Set();[["Events","event"],["Tasks","task"],["Notes","note"]].forEach(([l,k])=>{const arr=a.filter(q=>q.kind==="add"&&q.item&&(q.item.kind||"note")===k);if(!arr.length)return;arr.forEach(q=>used.add(q.id));o+=`<div class="panel"><h2>${kindTile(k,"sm")} ${l} <span class="c">${arr.length}</span></h2>${arr.map(card).join("")}</div>`});return o+a.filter(q=>!used.has(q.id)).map(card).join("")};
    byd.forEach((a,d)=>{h+=`<div class="gt">${esc(d==="—"?d:dlabel(d))} <span class="c">${a.length}</span></div>`+dayCards(a)})}
  else h+=ps.map(card).join("");
  return fin(h);
}
async function reassignWhose(){
  let n=0;
  const _t0=Date.parse(today());const _dd=x=>Math.abs((Date.parse(x.date)||0)-_t0);
  for(const i of S.items.filter(x=>x.kind==="event"&&x.whoseAuto!==false).sort((a,b)=>_dd(a)-_dd(b))){
    const g=ownerGuess(i);const w=g.whose,who=g.who||null;
    if(i.whose===w&&(i.whoPerson||null)===who&&i.whoseAuto===true)continue;
    i.whose=w;i.whoseAuto=true;
    if(w==="other"){i.whoPerson=who;if(who){i.people=i.people||[];if(!i.people.includes(who))i.people.push(who)}}else delete i.whoPerson;
    upsertLocal("items",i);await save("items",i);n++}
  if(n){S._m=null;toast(n+" event"+(n>1?"s":"")+" re-assigned mine / others'")}
  return n}
async function runSweep(){
  if(S.busy)return;
  const before=inboxNew().length;
  await reassignWhose();
  await setupDay(today());await setupDay(addDays(today(),1));
  try{await resweepSpheres()}catch(e){}
  try{await proposeMerges()}catch(e){}
  const n=Math.max(0,inboxNew().length-before);
  S.lastSweep={at:Date.now(),n};try{await S.db.doc("meta/sweep").set(S.lastSweep)}catch(e){}
  toast(n?n+" new in Inbox":"Sweep done. Nothing new.");render();
}
async function inboxBulk(v){
  const ids=Object.keys(S.inboxSel||{}).filter(k=>S.inboxSel[k]&&S.props.some(p=>p.id===k&&isNew(p)));if(!ids.length)return;
  S.busy=(v==="confirm"?"Confirming ":v==="snooze"?"Snoozing ":"Dismissing ")+ids.length+"…";render();
  for(const id of ids){const p=S.props.find(x=>x.id===id);if(!p)continue;
    if(v==="confirm")await acceptProp(id,1);else if(v==="dismiss")await rejectProp(id,1);else{p.status="snoozed";p.snoozeUntil=addDays(today(),1);await save("props",p)}}
  S.busy="";S.inboxSel={};toast(ids.length+(v==="confirm"?" confirmed":v==="snooze"?" snoozed until tomorrow":" dismissed"));render();
}
function pageReviewOld(){
  const ps=S.props.filter(p=>p.status==="pending").sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  let h=`<div class="row"><span class="mute">What the AI isn't sure about, and everything from calendars and imports, waits here until you confirm it.</span><span class="sp"></span>${ps.length?`<button class="pri" data-act="acceptall">Accept all ${ps.length}</button><button data-act="rejectall">Reject all</button><button data-act="dismissall">Dismiss all</button>`:""}</div>
  <p class="mute" style="margin:4px 0">Accept writes it. Reject remembers your no, so it is not proposed again. Dismiss just clears it from the queue.</p>`;
  if(!ps.length)return h+`<p>Queue is empty.</p>`;
  const byd=new Map();ps.forEach(p=>{const k=p.date||"—";if(!byd.has(k))byd.set(k,[]);byd.get(k).push(p)});
  byd.forEach((a,d)=>{h+=`<div class="gt">${esc(d==="—"?d:dlabel(d))} <span class="c">${a.length}</span></div>`+a.map(p=>{
    const tgt=p.targetId&&S.items.find(i=>i.id===p.targetId);
    let body;
    if(p.kind==="merge"){const keep=S.items.find(i=>i.id===p.keepId);body=`<div><b>Merge duplicates</b> · ${esc(keep?cleanTitle(keep).t:p.item.text)}</div><div class="mute">Keeps the fullest copy and folds people, notes and tags from ${(p.dropIds||[]).length} other${(p.dropIds||[]).length>1?"s":""}: ${(p.dropIds||[]).map(x=>{const o=S.items.find(i=>i.id===x);return o?esc(o.text):""}).join(" · ")}</div>`}
    else body=`<div><b>${esc(propLabel(p))}</b> ${p.item?`<span class="chip mu">${esc(p.item.kind||"note")}</span> ${esc(p.item.text)}`:""}</div>${p.item&&p.item.detail?`<div class="mute" style="white-space:pre-wrap">${esc(p.item.detail.slice(0,400))}${p.item.detail.length>400?"…":""}</div>`:""}
      ${(p.tagPeople||[]).length||(p.tagColls||[]).length||(p.tagEvents||[]).length?`<div>${(p.tagPeople||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join("")}${(p.tagEvents||[]).map(x=>`<span class="chip">🗓️ ${esc(x)}</span>`).join("")}${(p.tagColls||[]).map(x=>`<span class="chip">📁 ${esc(x)}</span>`).join("")}</div>`:""}`;
    return`<div class="panel prop${S.inboxFocus===p.id?" hl":""}" data-pid="${esc(p.id)}">${body}
    <div class="mute">${p.kind==="migrate"&&tgt?"Moves the existing task from "+esc(tgt.date)+" (no copy). ":""}${esc(p.reason||"")}${p.src&&p.src.name?` · source: ${esc(p.src.name)}${p.src.loc?" · "+esc(p.src.loc):""}`:""}</div>
    <div class="row" style="margin-top:var(--s2)"><button class="pri" data-act="pacc">Accept</button>${p.item&&p.kind==="add"?`<button data-act="pedit">Edit</button>`:""}<button class="warn" data-act="prej">Reject</button><button data-act="pdismiss">Dismiss</button></div></div>`}).join("")});
  return h;
}
function pageSearch(){return searchBox()+`<div id="sres">${searchResults()}</div>`}
function searchResults(){return`<p class="mute">Results for “${esc(S.q)}”</p>`+itemsView(V().filter(i=>matches(i,{},S.q)),"search","month")}
async function loadGoogle(){const G=window.tabulaGoogle;if(!G){S.gs={off:true};return}try{S.gs=await G.status()}catch(e){S.gs={err:true}}if(S.view==="data")paintContent()}
function googleReturn(){try{const u=new URL(location.href),r=u.searchParams.get("google");if(!r)return;u.searchParams.delete("google");history.replaceState(null,"",u.pathname+u.search+u.hash);
  toast(({connected:"Google is connected.",denied:"Google sign-in was cancelled.",expired:"That sign-in took too long. Try Connect again.",failed:"Google sign-in didn't finish. Try again."})[r]||"",5000);location.hash="#data"}catch(e){}}
function googlePanel(){if(S.gs===undefined){S.gs=null;loadGoogle()}const g=S.gs;
  const st=!g?`<span class="mute">Checking…</span>`:g.off?`<span class="mute">Not available here.</span>`:g.err?`<span class="mute">Couldn't check. The Google functions may not be deployed yet.</span>`:g.connected?`<span>Connected${g.email?" as "+esc(g.email):""}.</span> <button data-act="gdisc">Disconnect</button>`:`<button class="pri" data-act="gconnect">Connect Google</button>`;
  return`<div class="panel"><h2>Google</h2><p class="mute">Calendar, Gmail and Contacts (read only) and files the app creates in your Drive. They feed Review Today and fill in people's details; you confirm everything first.${S.gcErr==="scope_missing"?" <b>Contacts need one more permission: press Disconnect, then Connect again.</b>":""}</p><div class="row">${st}</div></div>`}
/* capture from outside the app: the forwarding address (Google connected) and the iPhone Shortcut guide (src/inbound.ts) */
const SHORTCUT_GUIDE="https://github.com/ian-drummond/tabula/blob/main/docs/product/guide-iphone-shortcut.md";
function outsidePanel(){const g=S.gs,IB=window.tabulaInbound,a=IB&&g&&g.connected?IB.captureAddress(g.email):"";
  return`<div class="panel"><h2>Capture from outside the app</h2>
  <p class="mute">${a?`Send or forward any email to <b>${esc(a)}</b>. It becomes a capture and is processed the next time the app is open. It also stays in your Gmail.`:"Connect Google above to get an address you can forward email to."}</p>
  ${a?`<div class="row"><button data-act="fwdcopy">Copy Address</button></div>`:""}
  <p class="mute">Many photos at once: pick a month of them from your library, and keep the best one or two of each day or event, attached where they belong.</p><div class="row"><button data-act="phimport">Import from Photos…</button></div>
  <p class="mute">On an iPhone, a Shortcut puts Capture in the Share sheet, Control Center, the Lock Screen and the Action button. iPhone doesn't give apps added to the Home Screen a long-press menu or a place in the Share sheet. <a href="${SHORTCUT_GUIDE}" target="_blank" rel="noopener">How to set up the Shortcut</a></p></div>`}
function ignPanel(){const L=Object.entries(S.ign.people).sort((a,b)=>b[1].at-a[1].at),hid=S.people.filter(p=>p.ignored),LI=Object.entries(S.ign.items),LO=Object.entries(S.ign.orgs),LW=Object.entries(S.ign.words||{});
  return`<details class="panel phpanel" data-ign="1"${ignOpen()?" open":""}><summary><span class="phh">Not tracked <span class="c">${L.length+LI.length+LO.length+LW.length}</span></span><span class="sp"></span><span class="mute" aria-hidden="true">${ic("chevd")}</span></summary><p class="mute">People, organizations, tasks and events you chose not to track. The app keeps only their name so it stops suggesting them. Restore one and they can be suggested again.</p>${L.length?L.map(([k,v])=>`<div class="row"><span>${esc(v.name)}</span><span class="mute dsm">${esc(shortDate(ymd(new Date(v.at))))}</span><span class="sp"></span><button data-act="unign" data-k="${esc(k)}">Restore</button></div>`).join(""):`<p class="mute">Nothing yet. Use "Don't track" on a suggested person in the Inbox, or in people review.</p>`}${LO.map(([k,v])=>`<div class="row"><span>${esc(v.name)} <span class="mute dsm">organization</span></span><span class="sp"></span><button data-act="unigno" data-k="${esc(k)}">Restore</button></div>`).join("")}${LW.map(([k,v])=>`<div class="row"><span>${esc(v.name)} <span class="mute dsm">not a name</span></span><span class="sp"></span><button data-act="unignw" data-k="${esc(k)}">Restore</button></div>`).join("")}${LI.map(([k,v])=>`<div class="row"><span>${esc(v.name)} <span class="mute dsm">${esc(v.kind)}</span></span><span class="sp"></span><button data-act="unigni" data-k="${esc(k)}">Restore</button></div>`).join("")}${hid.length?`<p class="mute dsm">${hid.length} saved person record${hid.length>1?"s are":" is"} hidden from lists: ${esc(hid.map(x=>x.name).join(", "))}. Restoring unhides them.</p>`:""}</details>`}
/* Not tracked stays folded until opened (owner, 2026-12-03); the choice is remembered on this device */
function ignOpen(){try{return localStorage.getItem("bj_ign_open")==="1"}catch(_){return false}}
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.ign){try{localStorage.setItem("bj_ign_open",d.open?"1":"0")}catch(_){}}},true);
function pageData(){
  let le=0;try{le=+localStorage.getItem("tabula_lastexport")||0}catch(e){}
  return googlePanel()+outsidePanel()+ignPanel()+`<div class="panel"><h2>Export everything</h2>
  <p class="mute">A folder you can open as an Obsidian vault or read in any editor: one Markdown file per day, task, event, note, person and collection, each with YAML frontmatter and [[links]], plus your images, the original text of every import, and a complete backup file for restoring. ${le?"Last full export: "+esc(fmtDT(new Date(le).toISOString()))+".":"No full export yet."}</p>
  <div class="row"><button class="pri" data-act="exportzip">⬇ Download All (.zip)</button><button class="lnk" data-act="exportzipt">Without Images</button><button class="lnk" data-act="exportmd">One Markdown File</button><button class="lnk" data-act="exportjson">Full Backup (.json)</button></div></div>
  <div class="panel"><h2>Evernote (manual, optional)</h2><p class="mute">Second Thoughts keeps its own data and never writes to Evernote on its own. Use these only when you want to.</p>
  <div class="stk"><input id="evq" placeholder="Search Evernote notes to pull in" style="width:100%;box-sizing:border-box"><button class="lnk" data-act="evsearch">Search Evernote</button></div><div id="evres"></div>
  <div class="stk" style="margin-top:20px"><b>Push a month</b><input id="snapm" placeholder="YYYY-MM" aria-label="Month to push" value="${monthOf(today())}" style="width:110px"><button class="lnk" data-act="snap">Create One Evernote Note for That Month</button></div></div>
  <div class="panel"><h2>Import</h2><p class="mute">Restore a full backup: the “Download all” .zip (includes images) or a .json backup. Records with the same id are overwritten; nothing else is deleted.</p><input type="file" id="jsonf" accept=".json,.zip"></div>
  <div class="panel"><h2>Status</h2><p class="mute">${S.items.length} items · ${S.people.length} people · ${S.events.length} events · ${S.colls.length} collections · AI ${S.sample?"on":"off"} · connectors ${S.mcp?"on":"off"} · dictation ${S.dict?"on":"off"}</p></div>`;
}
/* ---------- shell: sidebar, header, router ---------- */
const TITLES={more:"More",img:"Image",images:"Images",captures:"Captures",daily:"Daily log",month:"Monthly log",year:"Yearly log",people:"People",person:"Person",events:"Events",event:"Event",colls:"Collections",coll:"Collection",tags:"Tags",review:"Inbox",weekly:"Weekly review",data:"Data",search:"Search",report:"Task report",obj:"Item",archived:"Archived",cleanup:"Review people",sweeps:"Sweeps",org:"Organization"};
function pageTitle(){
  if(S.view==="list")return(LISTS[S.arg]||{}).title||"Tasks";
  if(S.view==="person")return pname(S.arg);if(S.view==="event"||S.view==="obj"){const x=itemById(S.arg);return x?kindName(x):"Item"}if(S.view==="coll")return cname(S.arg);
  if(S.view==="tags"&&S.arg==="spheres")return"Spheres";
  if(S.view==="tag"){const t=tagCat().byId.get(S.arg);return t?t.name:"Tag"}
  if(S.view==="daily")return longDate(S.date);if(S.view==="weekly")return"Read it again.";return TITLES[S.view]||"";
}
function gh(key,label,extra){const c=S.collapsed[key];return`<div class="gh${c?" shut":""}" data-act="coll" data-k="${key}" role="button" aria-expanded="${!c}"><span class="ghl">${label}</span>${ic("chev","ghc")}${extra||""}</div>`}
function paintSide(){
  /* Four fixed sections (docs/DESIGN.md): Today, Lists, Library, Views. Utilities sit in the Settings menu. */
  const el=document.getElementById("side");if(document.activeElement&&document.activeElement.id==="sq")return;
  /* never rebuild identical markup: a rebuild between mouse-down and mouse-up (a data sync landing) swallows the click, and
     a drag in progress would lose its row */
  const html=`<div class="brand">${window.tabulaBrand?window.tabulaBrand.mark(24):""}<button class="sbtn" data-act="burger" title="Hide sidebar" aria-label="Hide sidebar">${ic("sidebar")}</button></div><input id="sq" type="search" placeholder="Search or ask" aria-label="Search everything, or press Enter to ask" value="${esc(S.q)}">`+navHtml(false);
  if(el._html===html||sbDrag)return;el._html=html;el.innerHTML=html;
}
/* saved lists in the order the owner arranged them (drag in the sidebar); ones never moved keep their saved order */
function sbViews(){return S.views.filter(v=>!v.lens&&!v.dg).map((v,i)=>[v,i]).sort((a,b)=>((a[0].order??1e15)-(b[0].order??1e15))||a[1]-b[1]).map(x=>x[0])}
/* ---------- Views and pins (docs/DESIGN.md › Sidebar): the Views section holds saved searches and anything pinned. A saved view is a
   `views` record with filters and rules; a pin is a `views` record with pin:{k,id} (k: item, person, org or page). Tags and
   collections pin through their own "Show in the sidebar" setting, so there is one place for each. The row opens the thing; the
   name is read live, so renaming the thing renames the pin. ---------- */
const tagPinned=id=>{const t=tagCat().byId.get(id);return!!(t&&t.rules&&t.rules.show&&t.rules.show.sidebar)};
function pinOf(k,id){if(k==="tag"||k==="coll")return tagPinned(id)?{tag:id}:null;return S.views.find(v=>v.pin&&v.pin.k===k&&v.pin.id===id)||null}
function pinInfo(p){const k=p.k,id=p.id,x={h:"#"+k+":"+id,icon:ic("pin"),name:p.name||"Pinned"};
  if(k==="item"){const it=itemById(id);x.h="#item:"+id;if(it){x.icon=ic(it.kind==="event"?"events":it.kind==="note"?"notes":it.kind==="document"?"docs":"tasks");x.name=it.sensitive?"Sensitive item":cleanTitle(it).t||x.name}}
  else if(k==="person"){x.icon=ic("people");if(S.people.some(q=>q.id===id))x.name=pname(id)}
  else if(k==="org"){x.icon=ic("people");const o=(S.orgs||[]).find(q=>q.id===id);if(o)x.name=o.name}
  else if(k==="page"){x.h="#"+id}
  return x}
function pinName(k,id){return pinInfo({k,id,name:k==="page"?pageTitle():""}).name}
/* the current page, as something pinnable (null when it isn't) */
function pinTarget(){const v=S.view,a=S.arg;
  if(v==="person"||v==="org")return{k:v,id:a};
  if(v==="tag"||v==="coll"){const c=tagCat();return c.byId.has(a)&&TG.rootOf(a,c)!==TG.ROOT_SPHERES?{k:v,id:a}:null}
  if(v==="obj"||v==="event")return itemById(a)&&!itemById(a).sensitive?{k:"item",id:a}:null;
  if(v==="list"&&LISTS[a])return{k:"page",id:"list:"+a};
  if(["people","events","tags","images","colls","review"].includes(v))return{k:"page",id:v+(a?":"+a:"")};
  return null}
/* put views in order: the moved record goes before or after the row `tid` (or last), then every changed order is saved */
async function moveView(id,tid,z){const L=sbViews().filter(v=>v.id!==id),mv=S.views.find(v=>v.id===id);if(!mv)return;
  const at=tid?L.findIndex(v=>v.id===tid):-1;if(at<0)L.push(mv);else L.splice(at+(z==="after"?1:0),0,mv);
  for(let i=0;i<L.length;i++){if(L[i].order!==i){L[i].order=i;upsertLocal("views",L[i]);await save("views",L[i])}}}
/* pin, or unpin when every one is already pinned; tags and collections go through their own setting. at: {tid,z} places a new pin */
async function pinMany(list,at){
  list=list.filter(([k,id])=>k&&id);if(!list.length)return;
  const allIn=list.every(([k,id])=>pinOf(k,id));
  if(allIn){const gone=[];
    for(const[k,id]of list){if(k==="tag"||k==="coll"){await tagPin(id,false);continue}const o=pinOf(k,id);if(o){await del("views",o.id);S.views=S.views.filter(v=>v!==o);gone.push(o)}}
    render();if(gone.length)toastUndo(gone.length===1?"Unpinned.":gone.length+" unpinned.",async()=>{for(const o of gone){upsertLocal("views",o);await save("views",o)}render()});return}
  const made=[];
  for(const[k,id]of list){if(pinOf(k,id))continue;
    if(k==="tag"||k==="coll"){await tagPin(id,true);continue}
    const v={id:uid("pn"),name:pinName(k,id),pin:{k,id},order:1e6+made.length};upsertLocal("views",v);await save("views",v);made.push(v)}
  for(const v of made)await moveView(v.id,at&&at.tid,at&&at.z);
  S.collapsed.views=false;render();
  if(made.length)toastUndo(made.length===1?"Pinned to the sidebar.":made.length+" pinned to the sidebar.",async()=>{for(const v of made){await del("views",v.id);S.views=S.views.filter(x=>x!==v)}render()})}
async function tagPin(id,on){const c=tagCat(),x=c.byId.get(id);if(!x||TG.rootOf(id,c)===TG.ROOT_SPHERES)return false;
  const rec=(S.tags||[]).find(y=>y.id===id)||{},R={...(rec.rules||{})},sh={...(R.show||{})};sh.sidebar=!!on;
  if(Object.keys(sh).length)R.show=sh;else delete R.show;
  await tgSave([{id,rules:Object.keys(R).length?R:null}],on?"“"+x.name+"” is pinned to the sidebar.":"“"+x.name+"” is off the sidebar.");return true}
/* drag anything onto the sidebar to pin it: task, note and event rows, collection and tag rows, and links or chips that open a
   person, organization, tag or collection. Dropped on a row in Views it goes there; anywhere else in the sidebar, at the end. */
(function(){let src=null;
  const el=t=>t&&t.nodeType===1?t:t&&t.parentElement;
  const kindOf=h=>{const m=/^#?(person|org|tag|coll|item|obj|event):(.+)$/.exec(h||"");return m?{k:m[1]==="obj"||m[1]==="event"?"item":m[1],id:m[2]}:null};
  const source=t=>{t=el(t);if(!t||!t.closest||t.closest("#side"))return null;
    const r=t.closest(".it[data-id]");if(r){const it=itemById(r.dataset.id);return it&&!it.sensitive?{k:"item",id:r.dataset.id}:null}
    let e=t.closest("[data-cid]");if(e)return{k:"coll",id:e.dataset.cid};
    e=t.closest("[data-tid]");if(e){const c=tagCat(),id=e.dataset.tid;return c.byId.has(id)&&c.byId.get(id).parent&&TG.rootOf(id,c)!==TG.ROOT_SPHERES?{k:"tag",id}:null}
    e=t.closest("[data-go],a[href^='#']");return e?kindOf(e.dataset.go||e.getAttribute("href")):null};
  const half=(r,e)=>{const b=r.getBoundingClientRect();return e.clientY-b.top<b.height/2?"before":"after"};
  const clear=()=>{const s=document.getElementById("side");if(s)s.classList.remove("pinover");document.querySelectorAll("#side .tgbefore,#side .tgafter").forEach(x=>x.classList.remove("tgbefore","tgafter"))};
  const end=()=>{src=null;clear()};
  /* a chip or link that opens a person, tag or collection can be dragged too (rows keep their own drag for merging) */
  document.addEventListener("mouseover",e=>{if(!DRAGOK)return;const t=el(e.target),c=t&&t.closest&&t.closest("[data-go]");
    if(c&&!c.draggable&&!c.closest(".it,#side")&&/^(person|org|tag|coll):/.test(c.dataset.go||""))c.draggable=true},true);
  document.addEventListener("dragstart",e=>{src=source(e.target)},true);
  document.addEventListener("dragover",e=>{if(!src)return;const t=el(e.target),s=t&&t.closest&&t.closest("#side");if(!s){clear();return}
    e.preventDefault();s.classList.add("pinover");
    const r=t.closest("#side [data-sbd^='view:']");document.querySelectorAll("#side .tgbefore,#side .tgafter").forEach(x=>x.classList.remove("tgbefore","tgafter"));
    if(r)r.classList.add(half(r,e)==="before"?"tgbefore":"tgafter")},true);
  document.addEventListener("drop",async e=>{if(!src)return;const t=el(e.target);if(!t||!t.closest||!t.closest("#side")){end();return}
    e.preventDefault();e.stopPropagation();const a=src,r=t.closest("#side [data-sbd^='view:']"),at=r?{tid:r.dataset.sbd.slice(5),z:half(r,e)}:null;end();
    if(pinOf(a.k,a.id)){toast("Already in the sidebar.");return}
    await pinMany([[a.k,a.id]],at)},true);
  document.addEventListener("dragend",end,true)})();
/* drag a sidebar row: spheres, tags and saved lists. The top half drops it before the row, the bottom half after. Tags and
   spheres reorder through the same code as Library › Tags (tagMove), so the two always agree; moving one inside another
   group stays in the tag manager. */
let sbDrag=null;
(function(){const rowOf=n=>n&&n.closest?n.closest("#side [data-sbd],.morepage [data-sbd]"):null;
  const half=(r,e)=>{const b=r.getBoundingClientRect();return e.clientY-b.top<b.height/2?"before":"after"};
  const clear=()=>document.querySelectorAll("#side .tgbefore,#side .tgafter,.morepage .tgbefore,.morepage .tgafter").forEach(x=>x.classList.remove("tgbefore","tgafter"));
  const end=()=>{sbDrag=null;clear();document.querySelectorAll("#side .dragging,.morepage .dragging").forEach(x=>x.classList.remove("dragging"));paintSide()};
  document.addEventListener("dragstart",e=>{const r=rowOf(e.target);if(!r)return;sbDrag=r.dataset.sbd;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",sbDrag)}catch(x){}r.classList.add("dragging")},true);
  document.addEventListener("dragover",e=>{if(!sbDrag)return;const r=rowOf(e.target);if(!r||r.dataset.sbd===sbDrag||r.dataset.sbd.split(":")[0]!==sbDrag.split(":")[0]){clear();return}
    e.preventDefault();const cls=half(r,e)==="before"?"tgbefore":"tgafter";if(!r.classList.contains(cls)){clear();r.classList.add(cls)}},true);
  document.addEventListener("drop",async e=>{if(!sbDrag)return;const r=rowOf(e.target);if(!r||r.dataset.sbd===sbDrag)return;e.preventDefault();e.stopPropagation();
    const[kind,id]=sbDrag.split(/:(.*)/s),[,tid]=r.dataset.sbd.split(/:(.*)/s),z=half(r,e);end();
    if(kind==="tag"){await tagMove([id],null,z,tid);return}
    if(kind==="view"){await moveView(id,tid,z);render()}},true);
  document.addEventListener("dragend",end,true)})();
/* The sidebar's sections. page=true draws them for the phone's More page: plain rows, Settings items as rows. */
function navHtml(page){
  const T=V(),open=T.filter(isOpen),td=today(),pend=inboxNew().length;
  const on=(v,a)=>S.view===v&&(a==null||S.arg===a)?"on":"";
  const sbd=(kind,id)=>` data-sbd="${kind}:${esc(id)}"${DRAGA}`;
  const lk=(h,icon,l,n,cls,attrs)=>`<a href="${h}" class="${cls}"${attrs||""}>${icon}<span class="lbl">${l}</span>${n!=null&&n!==0?`<span class="n">${n}</span>`:""}</a>`;
  let h=`<div class="nav">`;
  h+=(page?"":lk("#day:"+td,ic("today"),"Today",open.filter(i=>dueOn(i,td)).length,["daily","month","year"].includes(S.view)?"on":"")
    +lk("#review",ic("inbox"),"Inbox",pend,on("review")))
    +lk("#weekly",ic("review"),"Review",wkDue()?"due":null,on("weekly"));
  h+=gh("lists","Lists");
  if(!S.collapsed.lists){
    h+=lk("#list:today",ic("tasks"),"Tasks",open.length,S.view==="list"&&!["notes","documents","all","lnext","lwait","lsome"].includes(S.arg)?"on":"")
      +lk("#list:lnext",ic("next"),"Next actions",open.filter(i=>listOf(i)==="next").length,on("list","lnext"))
      +lk("#list:lwait",ic("waiting"),"Waiting for",open.filter(i=>listOf(i)==="waiting").length,on("list","lwait"))
      +lk("#list:lsome",ic("someday"),"Someday",T.filter(i=>i.kind==="task"&&(i.status||"open")==="open"&&i.list==="someday").length,on("list","lsome"));
  }
  h+=gh("library","Library");
  if(!S.collapsed.library){
    h+=lk("#list:all",ic("search"),"All items",null,on("list","all"))
      +lk("#list:notes",ic("notes"),"Notes",T.filter(i=>i.kind==="note").length,on("list","notes"))
      +lk("#list:documents",ic("docs"),"Documents",T.filter(i=>i.kind==="document").length,on("list","documents"))
      +lk("#people",ic("people"),"People",S.people.length,S.view==="people"||S.view==="person"?"on":"")
      +lk("#events",ic("events"),"Events",T.filter(i=>i.kind==="event").length,S.view==="events"||S.view==="event"?"on":"")
      +lk("#tags",ic("tag"),"Tags",tagCat().tags.filter(t=>t.parent&&!t.archived).length,["tags","colls","coll","tag"].includes(S.view)?"on":"")
      +lk("#images",ic("images"),"Images",S.imgs.length||null,on("images"))
      +lk("#captures",ic("edit"),"Captures",null,on("captures"));
  }
  const sbc=tagCat(),sbOn=id=>{const r=sbc.byId.get(id);return!!(r&&r.rules&&r.rules.show&&r.rules.show.sidebar)};
  /* Views: saved searches and pins in the order you dragged them, then the tags and collections set to Show in the sidebar (tree
     order, the tags inside one step in). Spheres are no longer here: they are a tab on Library › Tags. */
  {const ind=d=>d?` style="padding-left:calc(9px + ${d} * var(--s4))"`:"";
    const cnt=id=>open.filter(i=>i.kind==="task"&&TG.hasTag(i,id,sbc)).length;
    const row=(t,d)=>t.legacy&&t.legacy.coll?lk("#coll:"+t.id,tgIcon(t),esc(t.name),cnt(t.id),S.view==="coll"&&S.arg===t.id?"on":"",sbd("tag",t.id)+ind(d))
      :lk("#tag:"+t.id,tgIcon(t),esc(t.name),cnt(t.id),S.view==="tag"&&S.arg===t.id?"on":"",sbd("tag",t.id)+ind(d));
    const picked=TG.treeOrder(sbc,TG.ROOT_COLLS).filter(id=>{const t=sbc.byId.get(id);return t&&!t.archived&&sbOn(id)});
    const vrow=v=>{const rm=(what)=>`<span class="n x" data-act="delview" data-id="${esc(v.id)}" title="${what}" aria-label="${what}">×</span>`;
      if(v.pin){const p=pinInfo({...v.pin,name:v.name});return`<a href="${esc(p.h)}" class="${S.arg===v.pin.id&&S.view!=="list"?"on":""}"${sbd("view",v.id)}>${p.icon}<span class="lbl">${esc(p.name)}</span>${rm("Unpin")}</a>`}
      return`<a href="#view:${esc(v.id)}" class="${on("view",v.id)}"${sbd("view",v.id)}>${ic("search")}<span class="lbl">${esc(v.name)}</span>${rm("Remove this view")}</a>`};
    h+=gh("views","Views",`<span class="pl" data-act="newview" title="New view: search with rules, then save it" aria-label="New view">${ic("plus")}</span>`);
    if(!S.collapsed.views){
      h+=sbViews().map(vrow).join("")+picked.map(id=>row(sbc.byId.get(id),0)+(sbc.children.get(id)||[]).map(k=>{const t=sbc.byId.get(k);return t&&!t.archived&&!picked.includes(k)?row(t,1):""}).join("")).join("");
      if(!S.views.length&&!picked.length)h+=`<p class="sbhint">${DRAGOK?"Drag anything here to pin it, or use ":"Use "}Pin to Sidebar in a … menu. + saves a search.</p>`}}
  if(page){const nb=(act,l)=>`<button class="navb" data-act="${act}">${l}</button>`;
    return h+gh("settings","Settings")+nb("theme","Appearance…")+nb("capset","Capture…")+nb("planset","Planning…")+nb("swipeset","Swipe Actions…")+nb("asstset","Assistant…")+(window.tabulaAccount?nb("account","Account…"):"")
      +lk("#data","","Data &amp; export")+lk("#archived","","Archived",archCount())+lk("#report","","Task report")+`</div>`}
  h+=`</div><div class="sfoot"><button class="sfb" data-act="smenu" aria-label="Settings" aria-expanded="${!!S.smenuOpen}">${ic("gear")}<span>Settings</span></button><div id="smenu" class="menu${S.smenuOpen?" open":""}" role="menu">
    <button data-act="theme" role="menuitem">Appearance…</button>
    <button data-act="capset" role="menuitem">Capture…</button>
    <button data-act="planset" role="menuitem">Planning…</button>
    <button data-act="swipeset" role="menuitem">Swipe Actions…</button>
    <button data-act="asstset" role="menuitem">Assistant…</button>
    ${window.tabulaAccount?`<button data-act="account" role="menuitem">Account…</button>`:""}
    <a href="#data" role="menuitem">Data &amp; export</a>
    <a href="#archived" role="menuitem">Archived${archCount()?` <span class="n">${archCount()}</span>`:""}</a>
    <a href="#report" role="menuitem">Task report</a></div></div>`;
  return h;
}
function pageMore(){return`<div class="morepage">${searchBox()}${navHtml(true)}</div>`}
/* the phone's search box (the sidebar has its own); typing opens Search and keeps the box */
function searchBox(){return`<input id="msq" class="mobq" type="search" placeholder="Search or ask" aria-label="Search everything, or press Enter to ask" value="${esc(S.q)}">`}
/* row density is remembered per list (src/appearance.ts) */
function densKey(){return S.view==="list"||S.view==="view"?"list:"+S.arg:S.view}
function dens(){const A=window.tabulaAppearance;return A?A.density(densKey()):"comfy"}
function calSeg(){
  if(!["daily","month","year"].includes(S.view))return"";
  const cur=S.view==="month"?"month":S.view==="year"?"year":(S.range==="day"?"day":"week");
  return`<span class="seg calseg" role="radiogroup" aria-label="Calendar">${[["day","Day"],["week","Week"],["month","Month"],["year","Year"]].map(([v,l])=>`<button data-act="cal" data-v="${v}" role="radio" aria-checked="${cur===v}" class="${cur===v?"on":""}">${l}</button>`).join("")}</span>`;
}
function mi(act,label,checked,extra){return`<button data-act="${act}"${extra||""} role="${checked==null?"menuitem":"menuitemcheckbox"}"${checked==null?"":` aria-checked="${!!checked}"`}>${ic("check","mic")}<span>${label}</span></button>`}

/* ---------- where items open (docs/DESIGN.md): tasks in the side panel, notes/events/meetings full page ---------- */
const isDocView=()=>S.view==="obj"||S.view==="event";
function openFull(id){const it=itemById(id);if(!it)return;S.sel=null;location.hash=(it.kind==="event"?"#event:":"#obj:")+id}
function openItem(id){const it=itemById(id);if(!it)return;
  if(it.kind==="task"){S.sel=id;S.panel=null;paintInsp(true);document.querySelectorAll("#content .it.sel").forEach(r=>r.classList.remove("sel"));document.querySelectorAll(`#content .it[data-id="${CSS.escape(id)}"]`).forEach(r=>r.classList.add("sel"));return}
  openFull(id)}
function closeInsp(){S.sel=null;document.querySelectorAll("#content .it.sel").forEach(r=>r.classList.remove("sel"));paintInsp(true)}
function togglePP(){if(!isDocView())return;S.pp=!S.pp;try{localStorage.setItem("tabula-pp",S.pp?"1":"0")}catch(e){}paintContent()}
function openPanel(html){S.panel="entity";S.sel=null;const p=document.getElementById("insp");if(!p)return openModal(html);
  p.dataset.mode="entity";p.innerHTML=`<div class="insp-h"><span class="insp-k">Edit</span><span class="sp"></span><button class="tbi" data-act="panelclose" title="Close (Esc)" aria-label="Close">${ic("close")}</button></div><div class="insp-b pform">${html}</div>`;
  p.hidden=false;document.body.classList.add("insp-on")}
function closePanel(){S.panel=null;paintInsp(true)}
function itemMenu(x){const id=esc(x.id),open=isOpen(x);
  return`<span class="mwrap"><button class="tbi" data-act="imenu" title="More" aria-label="More actions" aria-haspopup="menu">${ic("more")}</button><div class="menu imenu" role="menu">
   ${x.kind==="task"&&!isDocView()?`<button data-act="openfull" data-id="${id}" role="menuitem">Open Full Page<kbd>⌘↩</kbd></button>`:""}
   ${x.kind==="note"&&S.sample&&String(x.detail||"").trim()?`<button data-act="procnote" data-id="${id}" role="menuitem">${derivedFrom(x).length||(noteCap(x)&&capProc(noteCap(x)).status==="ok")?"Process Again":"Process This Note"}</button>`:""}${x.kind==="note"&&derivedFrom(x).length?`<button data-act="resync" data-id="${id}" role="menuitem">Update Linked Items from This Note…</button>`:""}${open?`<button data-act="mig" data-id="${id}" role="menuitem">Migrate To…</button><button data-act="drop" data-id="${id}" role="menuitem">Drop</button>`:""}${JOINABLE.includes(x.kind)?`<button data-act="mlink" data-id="${id}" role="menuitem">Merge or Link With…</button>`:""}
   ${JOINABLE.includes(x.kind)?JOINABLE.filter(k=>k!==x.kind).map(k=>`<button data-act="conv" data-id="${id}" data-v="${k}" role="menuitem">Convert to ${kindWord(k)}</button>`).join(""):""}
   ${x.sensitive?"":`<button data-act="pin" data-k="item" data-id="${id}" role="menuitem">${pinOf("item",x.id)?"Unpin from Sidebar":"Pin to Sidebar"}</button>`}
   <button data-act="sens" data-id="${id}" role="menuitem">${x.sensitive?"Not Sensitive":"Mark as Sensitive"}</button>
   <hr><button data-act="delitem" data-id="${id}" role="menuitem" class="red">Archive</button></div></span>`}
const kindName=x=>x.kind==="event"?(x.sub==="meeting"||x.transcript||x.summary?"Meeting":"Event"):x.kind==="note"?"Note":x.kind==="document"?"Document":"Task";
function paintInsp(force){
  const p=document.getElementById("insp");if(!p)return;
  if(S.panel==="entity"&&p.dataset.mode==="entity"&&!force)return;
  if(S.panel==="entity"&&force){S.panel=null}
  const a=document.activeElement;if(!force&&a&&p.contains(a)&&(a.tagName==="TEXTAREA"||(a.tagName==="INPUT"&&!["checkbox","date","file"].includes(a.type)))){S.dirty=true;return}
  let html="",mode="";
  if(isDocView()&&S.pp){const x=itemById(S.arg);if(x&&!(x.sensitive&&!S.reveal[x.id])){mode="props";html=`<div class="insp-h"><span class="insp-k">Details</span><span class="sp"></span><button class="tbi" data-act="pp" title="Hide details (⌘I)" aria-label="Hide details">${ic("close")}</button></div><div class="insp-b">${expHtml(x,{panel:1})}</div>`}}
  else if(S.view==="tags"&&S.tgCur&&tagCat().byId.has(S.tgCur)){mode="tag";html=tgDetails(tagCat().byId.get(S.tgCur),tagCat())}
  else if(S.sel){const x=itemById(S.sel);if(x&&!x.archivedAt){mode="task";html=`<div class="insp-h"><span class="insp-k"><span class="kchip k-${kindKey(x)}">${kindTile(kindKey(x))}${kindName(x)}</span></span><span class="sp"></span><button class="tbi" data-act="openfull" data-id="${esc(x.id)}" title="Open full page (⌘↩)" aria-label="Open full page">${ic("expand")}</button>${itemMenu(x)}<button class="tbi" data-act="inspclose" title="Close (Esc)" aria-label="Close">${ic("close")}</button></div><div class="insp-b">${expHtml(x,{insp:1})}</div>`}else S.sel=null}
  p.dataset.mode=mode;
  if(!html){p.innerHTML="";p.hidden=true;document.body.classList.remove("insp-on");return}
  const st=p.scrollTop;p.innerHTML=html;p.hidden=false;document.body.classList.add("insp-on");p.scrollTop=st;growTitles(p);
}
function growTitles(root){(root||document).querySelectorAll("textarea.xtitle").forEach(t=>{t.style.height="auto";t.style.height=t.scrollHeight+"px"})}
function docTokens(x){
  const k=x.kind||"task",t=[],ct=k==="event"?cleanTitle(x):null;
  const when=k==="event"?longDate(x.date)+(x.end?" – "+longDate(x.end):"")+(ct&&ct.time?" · "+ct.time:""):k==="task"?(x.due?"Due "+dueText(x,true)+(x.minutes?" · "+DT.fmtMinutes(x.minutes):""):"No due date"):k==="document"?"Added "+longDate(x.date):longDate(x.date);
  if(k==="document"){const u=window.tabulaDocuments.docUrl(x),l=(x.doc&&x.doc.label)||"Link",f=!u&&x.doc&&x.doc.provider==="upload"?(x.files||[])[0]:null;
    t.push(u?`<a class="tok" href="${esc(u)}" target="_blank" rel="noopener" title="Open the ${esc(l)}">${ic("docs")}${esc(l)}</a>`:f?`<a class="tok" href="${esc(fileHref(f))}" target="_blank" rel="noopener" data-aid="${esc(f.aid||"")}" title="Open the file kept in the app">${ic("docs")}${esc(f.name||"File")}</a>`:`<button class="tok" data-act="doclink" data-id="${esc(x.id)}">Add Link…</button>`)}
  t.push(`<button class="tok" data-act="pp">${esc(when)}</button>`);
  t.push(`<a class="tok" href="#list:tasks" data-act="sphere" data-sp="${esc(x.sphere||DEFAULT_SPHERE)}"><i class="dot" style="background:${tintFor("sphere:"+(x.sphere||DEFAULT_SPHERE))}"></i>${esc(sphName(x.sphere||DEFAULT_SPHERE))}</a>`);
  (x.people||[]).forEach(pid=>t.push(`<a class="tok" href="#person:${esc(pid)}">${avatarP(pid)}${esc(pname(pid))}</a>`));
  (x.events||[]).forEach(eid=>t.push(`<a class="tok" href="#event:${esc(eid)}">${esc(ename(eid))}</a>`));
  (x.colls||[]).forEach(cid=>t.push(`<a class="tok" href="#coll:${esc(cid)}">${collEmoji(cid)?esc(collEmoji(cid))+" ":""}${esc(cname(cid))}</a>`));
  plainTagsOfIt(x).forEach(g=>t.push(`<a class="tok" href="#tag:${esc(g.id)}">${esc(g.name)}</a>`));
  if(x.star)t.push(`<span class="tok star prio" title="Priority">${ic("bang")}</span>`);
  if(x.sensitive)t.push(`<button class="tok sens-tok" data-act="sens" data-id="${esc(x.id)}" title="${sensTip(x)}">${ic("lock")}Sensitive</button>`);
  return t.join('<span class="tsep">·</span>');
}
function docPage(x){
  const k=x.kind||"task",id=esc(x.id),open=isOpen(x);
  const linked=V().filter(i=>i.id!==x.id&&((i.events||[]).includes(x.id)||(x.events||[]).includes(i.id)||(x.related||[]).includes(i.id)||(i.related||[]).includes(x.id)));
  const icon=k==="event"?"events":k==="note"?"notes":k==="document"?"docs":"tasks";
  const chk=k==="task"?`<button class="doc-chk ${x.status||"open"}" data-act="cycle" data-id="${id}" title="${open?"Mark done":"Mark not done"}" aria-label="${open?"Mark done":"Mark not done"}">${x.status==="done"?ic("check"):""}</button>`:"";
  return`<article class="doc">
   <div class="doc-top"><span class="doc-kind">${ic(icon)}${kindName(x)} · <a href="#day:${esc(tday(x))}">${esc(longDate(tday(x)))}</a></span><span class="sp"></span>
    <button class="tbtn ${S.pp?"on":""}" data-act="pp" aria-pressed="${!!S.pp}" title="Show every property (⌘I)">Details</button>${itemMenu(x)}</div>
   <div class="exp doc-exp" data-xid="${id}">
    <div class="doc-h">${chk}<textarea class="xtitle doc-t" data-f="text" rows="1" aria-label="Title">${esc(x.text)}</textarea></div>
    <div class="toks">${docTokens(x)}</div>${docNote(x)}
    <div class="doc-body">${keyHero(x)}${noteEditor(x)}<div class="doc-imgs">${imagesRow(x)}</div></div>
    ${k==="event"?expHtml(x,{meetOnly:1}):""}
   </div>
   <section class="doc-linked"><h2>${k==="event"?"Notes and items for this event":"Linked here"} <span class="c">${linked.length}</span>${k==="event"?`<button class="lnk" data-act="newnote" data-id="${id}">New Note</button>`:""}</h2>
    ${(()=>{S._unlinkFor=x.id;try{return linked.length?(k==="event"?itemsView(linked,"evl-"+x.id,""):linked.map(i=>i.kind==="event"?evRow(i):itemRow(i)).join("")):`<p class="mute">Nothing linked yet. Add people, events or related items in Details.</p>`}finally{S._unlinkFor=null}})()}</section>
  </article>`;
}
document.addEventListener("keydown",e=>{
  if(document.querySelector("dialog[open]")||document.getElementById("modal").classList.contains("on"))return;
  const t=e.target,inField=t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable);
  if((e.metaKey||e.ctrlKey)&&e.key==="Enter"&&S.sel&&!isDocView()){e.preventDefault();openFull(S.sel);return}
  if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&(e.key==="i"||e.key==="I")&&isDocView()){e.preventDefault();togglePP();return}
  if(t&&t.classList&&t.classList.contains("xtitle")&&e.key==="Enter"&&!e.shiftKey){e.preventDefault();t.blur();return}
  if(e.key!=="Escape"||inField)return;
  if(S.panel){closePanel();return}
  if(S.sel){closeInsp();return}
  if(isDocView()&&S.pp){togglePP();return}
  if(isDocView())history.back();
});
document.addEventListener("input",e=>{if(e.target.classList&&e.target.classList.contains("xtitle"))growTitles(e.target.parentNode)});
document.addEventListener("click",e=>{if(window.innerWidth<=860&&document.body.classList.contains("insp-on")&&(e.target===document.body||e.target===document.documentElement)){if(S.panel)closePanel();else if(S.sel)closeInsp();else if(S.pp)togglePP()}});
new MutationObserver(()=>growTitles(document.getElementById("content"))).observe(document.getElementById("content"),{childList:true});
try{S.pp=localStorage.getItem("tabula-pp")==="1"}catch(e){S.pp=false}
function paintTop0(){
  /* Toolbar order (docs/DESIGN.md): back/forward, title, calendar range, More, New. Density lives in More. */
  {const c=document.getElementById("content");if(c){c.dataset.w=S.pw||"m";c.dataset.density=dens();c.dataset.dash=dash().small?"small":""}}
  const pw=S.pw||"m",dc=dens()==="compact";
  document.getElementById("top").innerHTML=`<button id="sbx" data-act="burger" title="Show sidebar" aria-label="Show sidebar">${ic("sidebar")}</button><span class="hnav dsk"><button data-act="back" title="Back" aria-label="Back">${ic("back")}</button><button data-act="fwd" title="Forward" aria-label="Forward">${ic("fwd")}</button></span>${["daily","list","review","more","month","year"].includes(S.view)?"":`<button class="tbi mob" data-act="back" title="Back" aria-label="Back">${ic("chevl")}</button>`}<h1>${(S.view==="event"||S.view==="obj")&&itemById(S.arg)?kindTile(kindKey(itemById(S.arg)),"lg")+" ":""}${esc(pageTitle())}</h1>${["daily","month","year"].includes(S.view)?`<button class="tbi mob" data-act="daysheet" title="Choose a day or view" aria-label="Choose a day or view">${ic("chevd")}</button>`:""}${calSeg()}<button class="tbi${edOn()?" dsk":""}" data-act="ask" title="Ask (⌘K)" aria-label="Ask the assistant">${ic("ask")}</button><button class="tbi" data-act="mmore" title="More" aria-label="More" aria-haspopup="menu">${ic("more")}</button>${edOn()?`<button data-act="edcancel">Cancel</button><button class="pri" data-act="eddone">Done</button>`:`<button class="pri${/^\+ New( task| note| event)?$/.test(newSpec().label)?" gen":""}" data-act="newitem">${newSpec().label}</button>`}<div id="mmenu" class="menu" role="menu">`
    +mi("kimgtog","Show key images",!S.kimgOff)
    +mi("detmode","Show details in every row",S.detailMode!=="none")
    +mi("swipes","Swipe Actions on Rows",swipesOn(),' class="mob"')
    +(DONE_VIEWS.has(S.view)&&window.tabulaDone?`<hr>`+window.tabulaDone.DONE_MODES.map(([v,l])=>mi("donemode",l,doneMode()===v,` data-v="${v}"`)).join("")+`<hr>`:"")
    +(tselOk()?mi("tselect","Select "+tselWord(),tselOn()):"")+(S.view==="colls"?mi("cselect","Select Collections",cselOn()):"")+(S.view==="people"?mi("pselect","Select People",pselOn()):"")+(S.view==="tags"?mi("tgselect","Select Tags",tgselOn()):"")
    +mi("mdmode","Show raw Markdown",S.mdMode==="markdown")
    +`<hr class="dsk">`+[["n","Narrow page"],["m","Medium page"],["w","Wide page"]].map(([v,l])=>mi("pw",l,pw===v,` data-v="${v}" class="dsk"`)).join("")
    +`<hr>`+mi("density","Compact rows",dc,` data-v="toggle"`)
    +(S.view==="daily"?`<hr>`+mi("setup","Review Today",null,` data-d="${S.date}"`):"")
    +`<hr>`+(S.view==="org"?mi("orggroup","Add a Group of People…")+mi("orgign","Don't Track"):"")+(S.view==="person"?mi("mergeinto","Merge Into…")+mi("selfme","This Is Me",!!(S.people.find(p=>p.id===S.arg)||{}).isSelf):"")+(S.view==="coll"?mi("cmergewith","Merge With…"):"")+(["person","org","event","coll"].includes(S.view)?mi("findmore","Find More About This…"):"")+(S.view==="daily"?mi("backfill","Add or Import Info…"):"")+(S.view==="list"&&S.arg==="documents"?mi("docfile","Add Document From File…"):"")+(["list","tag","coll","person","events"].includes(S.view)&&!edOn()?mi("exportview","Export This View…"):"")+(()=>{const pt=pinTarget();return pt?mi("pin",pinOf(pt.k,pt.id)?"Unpin from Sidebar":"Pin to Sidebar",null,` data-k="${esc(pt.k)}" data-id="${esc(pt.id)}"`):""})()+mi("exportmd","Export…")+(["person","coll"].includes(S.view)?`<hr>`+mi("entarch","Archive…",null,' class="red"'):"")+`</div>`;
  paintBnav();
}
/* a redraw caused by a background update (live sync, saves from sweeps) must never replace the page under a finger or an open
   dropdown: on a phone that closes the native picker or loses the tap ("I can only tap once"). It waits until the touch is over
   and no dropdown has focus. Redraws the person asked for (a tap's own result) still call render() directly. */
document.addEventListener("pointerdown",()=>{S.touchAt=Date.now()},true);
function bgRender(){
  const a=document.activeElement;
  if(Date.now()-(S.touchAt||0)<600||(a&&a.tagName==="SELECT")){clearTimeout(S.bgT);S.bgT=setTimeout(bgRender,700);return}
  render();
}
function route(){
  S.reveal={};S.sel=null;S.panel=null;S.tsel=null;S.psel=null;S.xedit={};S.imgEdit={};S.items.forEach(i=>{if(i.sensitive)delete S.expanded[i.id]});
  {const hh=location.hash||"";if(!S.ptabs.some(t=>t.h===hh))S.mainHash=hh||"#day:"+today()}
  const h=location.hash.slice(1);const i=h.indexOf(":");const v=i<0?h:h.slice(0,i),a=i<0?"":h.slice(i+1);
  S.arg=a;
  if(v==="day"){S.view="daily";S.date=a||today()}
  else if(v==="item"){const it=itemById(a);if(it){if(it.kind==="event"){S.view="event"}else if(it.kind==="task"){S.sel=a;S.view="daily";S.date=tday(it);S.range="day"}else{S.view="obj"}}else S.view="daily"}
  else if(v==="view"){const sv=S.views.find(x=>x.id===a);if(sv){const key="list-"+(sv.list||"tasks");S.filt[key]={...(sv.filt||{})};S.fq[key]=sv.fq||"";S.adv[key]=sv.adv?JSON.parse(JSON.stringify(sv.adv)):{m:"all",c:[]};if(sv.adv&&sv.adv.c&&sv.adv.c.length)(S.copen[key]=S.copen[key]||{}).f=true;S.groups[key]=sv.group||"";S.modes[key]=sv.mode||"list";S.sorts[key]=sv.sort||{f:"date",d:1};S.view="list";S.arg=sv.list||"tasks"}else S.view="daily";S.date=today()}
  else if(!v||v==="dash"){S.view="daily";S.date=S.date||today()}else S.view=v;
  document.getElementById("side").classList.remove("open");
  paintTop();paintSide();paintContent(true);window.scrollTo(0,0);
}
function typing(){const a=document.activeElement;if(a&&a.classList&&a.classList.contains("qa")&&!a.value)return false;return a&&a.closest&&a.closest("#content,#insp")&&(a.tagName==="TEXTAREA"||(a.tagName==="INPUT"&&!["checkbox","date","file"].includes(a.type)))}
function render(){
  S._tc=null;
  if(typing()){S.dirty=true;return}
  paintSide();paintContent();
}
function paintContent(){
  S._tc=null;
  const c=document.getElementById("content");document.body.dataset.view=S.view;S.exView=null;
  if(S.ed&&!edOn())edLeave();
  if(!S.ed)edResume();
  let body="";
  if(!S.ready&&!S.loadErr)body=`<p class="mute">Loading…</p>`;
  else{
    switch(S.view){case"daily":body=pageDaily();break;case"month":body=pageMonth();break;case"year":body=pageYear();break;
      case"list":body=pageList(S.arg);break;case"people":body=entityList("person");break;case"events":body=entityList("event");break;case"colls":body=entityList("coll");break;case"tags":body=pageTags();break;
      case"person":case"event":body=pageEntity(S.view);break;case"coll":body=edOn()?pageEntity(S.view):pageTag();break;case"tag":body=pageTag();break;case"review":body=pageReview();break;case"weekly":body=pageWeekly();break;case"sweeps":body=pageSweeps();break;case"search":body=pageSearch();break;case"data":body=pageData();break;case"report":body=pageReport();break;case"obj":body=pageObj();break;case"img":body=pageImg();break;case"images":body=pageImages();break;case"captures":body=pageCaptures();break;case"archived":body=pageArchived();break;case"cleanup":body=pageCleanup();break;case"org":body=pageOrg();break;case"more":body=pageMore();break;default:body=pageDaily()}
  }
  const st=window.scrollY;
  {const tb=document.getElementById("tabbar");if(tb)tb.innerHTML=tabBar()}
  c.innerHTML=(S.loadErr?`<p class="mute">${esc(S.loadErr)}</p>`:"")+(S.busy&&S.view!=="daily"&&S.view!=="coll"?`<p class="mute">⏳ ${esc(S.busy)}</p>`:"")+body;
  iosTitle(c);
  if(arguments.length===0)window.scrollTo(0,st);
  const af=c.querySelector("[data-autofocus]");if(af&&!af.value)af.focus();
  paintTop();paintInsp();iosScroll();
}
/* Phone, the iOS way (docs/DESIGN.md › Phone): a list or hub page opens with a large title at the top of the content; as it
   scrolls under the bar, the bar's own small title fades in (body.lts) and the bar gets its hairline (body.scrl). The CSS shows
   .ltitle only on a phone. Detail pages (an item, a person, a tag) keep the small title, as iOS does. */
const LT_VIEWS=new Set(["daily","month","year","list","review","weekly","captures","more","people","events","colls","tags","images","search","archived","data","report","sweeps","cleanup"]);
function iosTitle(c){
  const on=LT_VIEWS.has(S.view)&&!edOn()&&!S.loadErr&&S.ready;document.body.classList.toggle("lt",on);if(!on)return;
  const cal=["daily","month","year"].includes(S.view);
  c.insertAdjacentHTML("afterbegin",`<h1 class="ltitle"${cal?' data-act="daysheet" role="button" tabindex="0" aria-label="Choose a day or view"':""}>${esc(pageTitle())}${cal?ic("chevd"):""}</h1>`)}
function iosScroll(){const b=document.body,t=document.querySelector("#content>.ltitle"),top=document.getElementById("top");
  b.classList.toggle("scrl",Math.max(window.scrollY,b.scrollTop)>2);
  b.classList.toggle("lts",!!(t&&top&&t.getBoundingClientRect().bottom<=top.getBoundingClientRect().bottom+4))}
/* on a phone the body is what scrolls (html and body clip sideways), so listen in the capture phase for any scroll */
let iosRaf=0;document.addEventListener("scroll",()=>{if(!iosRaf)iosRaf=requestAnimationFrame(()=>{iosRaf=0;iosScroll()})},{passive:true,capture:true});
loadTabs();loadPw();
window.addEventListener("hashchange",route);
document.addEventListener("focusout",()=>{if(S.dirty){setTimeout(()=>{if(!typing()&&S.dirty){S.dirty=false;render()}},80)}});
/* ---------- events ---------- */
document.addEventListener("paste",e=>{const ta=e.target;if(!ta||ta.tagName!=="TEXTAREA"||!ta.closest||!ta.closest(".nedit"))return;const xp=ta.closest(".exp");const f=[...(e.clipboardData&&e.clipboardData.items||[])].find(i=>i.type&&i.type.startsWith("image/"));if(!f||!xp)return;e.preventDefault();const file=f.getAsFile();(async()=>{const m=await addImage(file,xp.dataset.xid,{src:"Pasted"});if(m){ta.setRangeText("[img:"+m.id+"]\n",ta.selectionStart,ta.selectionEnd,"end");ta.dispatchEvent(new Event("change",{bubbles:true}))}})()});
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.classList&&d.classList.contains("xmeet")&&d.dataset.mid){S.mtgOpen=S.mtgOpen||{};S.mtgOpen[d.dataset.mid]=d.open}
  if(d&&d.classList&&d.classList.contains("xadv")&&d.dataset.mid){S.xmore=S.xmore||{};S.xmore[d.dataset.mid]=d.open}},true);
const PICKSEL="[data-act=pick],[data-act=relopt],[data-act=ppadd],[data-act=picknew]";
function pickRows(m){return m?[...m.querySelectorAll(PICKSEL)]:[]}
function hlRow(m,i){const rows=pickRows(m);rows.forEach(r=>r.classList.remove("hl"));if(!rows.length)return;i=Math.max(0,Math.min(rows.length-1,i));rows[i].classList.add("hl");try{rows[i].scrollIntoView({block:"nearest"})}catch(e){}}
function fitPick(m){m.style.left="0px";const r=m.getBoundingClientRect(),pad=12;if(r.right>innerWidth-pad)m.style.left=Math.min(0,innerWidth-pad-r.right)+"px";const r2=m.getBoundingClientRect();if(r2.left<pad)m.style.left=(parseFloat(m.style.left)||0)+(pad-r2.left)+"px"}
new MutationObserver(ms=>{for(const mu of ms){for(const n of mu.addedNodes){const m=n.nodeType===1&&(n.matches&&n.matches(".pickmenu")?n:n.querySelector&&n.querySelector(".pickmenu"));if(m){hlRow(m,0);fitPick(m)}}const t=mu.target;if(t&&t.classList&&t.classList.contains("pickmenu")&&!t.querySelector(".hl"))hlRow(t,0)}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.pick)return;
  const m=t.parentNode.querySelector(".pickmenu"),rows=pickRows(m);
  if(e.key==="Escape"){closePick();return}
  if((e.key==="ArrowDown"||e.key==="ArrowUp")&&rows.length){e.preventDefault();e.stopImmediatePropagation();const cur=rows.findIndex(r=>r.classList.contains("hl"));hlRow(m,e.key==="ArrowDown"?(cur+1)%rows.length:(cur<=0?rows.length-1:cur-1));return}
  const want=e.key==="Enter"||(e.key==="Tab"&&!e.shiftKey&&t.value.trim());
  if(want&&rows.length){e.preventDefault();e.stopImmediatePropagation();
    const row=rows.find(r=>r.classList.contains("hl"))||rows[0];
    const cont=t.closest("[data-pid],.exp,.imc,#pe_ppl,#pe_cl");let sel=null;
    if(cont){sel=cont.dataset.pid?`[data-pid="${cont.dataset.pid}"]`:cont.classList.contains("exp")&&cont.dataset.xid?`.exp[data-xid="${cont.dataset.xid}"]`:cont.classList.contains("imc")&&cont.dataset.iid?`.imc[data-iid="${cont.dataset.iid}"]`:"#"+cont.id}
    const ent=t.dataset.ent,kind=t.dataset.kind;
    row.click();
    if(sel&&e.key==="Tab"||sel&&e.key==="Enter"){let n=0;const tryFocus=()=>{const q=document.querySelector(`${sel} input[data-pick][data-ent="${ent}"]${kind?`[data-kind="${kind}"]`:""}`);if(q&&q!==t||(q&&!document.contains(t))){q.focus();return}if(++n<8)setTimeout(tryFocus,80)};setTimeout(tryFocus,60)}
  }},true);
document.addEventListener("focusin",e=>{if(e.target.dataset&&e.target.dataset.pick)pickMenu(e.target)});
document.addEventListener("mousedown",e=>{if(!e.target.closest(".pw"))closePick()});
document.addEventListener("input",e=>{if(e.target.dataset&&e.target.dataset.pick)pickMenu(e.target);
  const t=e.target;
  if(t.id==="sq"||t.id==="msq"){const P=window.tabulaSearch.parseSearch(t.value);
    if(P.mode!=="all"){clearTimeout(S.qt);prefixSearch(t,P);return}
    if(amS&&amS.o.prefix)amClose()}
  if(t.id==="sq"){clearTimeout(S.qt);S.qt=setTimeout(()=>{S.q=t.value.trim();if(S.q){if(S.view!=="search")S.prev=location.hash;if(location.hash!=="#search")location.hash="#search";else paintContent()}else{if(S.view==="search")location.hash=S.prev||"#dash"}},300)}
  if(t.id==="msq"){clearTimeout(S.qt);S.qt=setTimeout(()=>{S.q=t.value.trim();
    if(S.view==="search"){const r=g("sres");if(r)r.innerHTML=searchResults();return}
    if(!S.q)return;S.prev=location.hash;location.hash="#search";
    setTimeout(()=>{const n=g("msq");if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},60)},300)}
  if(t.dataset.act==="pq"){S.pf=S.pf||{};S.pf.q=t.value;clearTimeout(S.pqt);S.pqt=setTimeout(()=>{const pos=t.selectionStart;paintContent();const n=document.querySelector("[data-act=pq]");if(n){n.focus();n.setSelectionRange(pos,pos)}},200);return}
  if(t.dataset.act==="tgq"){S.tgf=S.tgf||{};S.tgf.q=t.value;clearTimeout(S.tgqt);S.tgqt=setTimeout(()=>{const pos=t.selectionStart;paintContent();const n=document.querySelector("[data-act=tgq]");if(n){n.focus();n.setSelectionRange(pos,pos)}},200);return}
  if(t.dataset.act==="cq"){S.cf=S.cf||{};S.cf.q=t.value;clearTimeout(S.cqt);S.cqt=setTimeout(()=>{const pos=t.selectionStart;paintContent();const n=document.querySelector("[data-act=cq]");if(n){n.focus();n.setSelectionRange(pos,pos)}},200);return}
  if(t.dataset.act==="cpq"){S.capf=S.capf||{};S.capf.q=t.value;clearTimeout(S.cpqt);S.cpqt=setTimeout(()=>{const pos=t.selectionStart;paintContent();const n=document.querySelector("[data-act=cpq]");if(n){n.focus();n.setSelectionRange(pos,pos)}},200);return}
  if(t.dataset.act==="evq"){S.ev=S.ev||{};S.ev.q=t.value;paintContent();const n=document.querySelector('[data-act="evq"]');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}return}
  if(t.dataset.act==="fq"){const key=t.closest("[data-vk]").dataset.vk;S.fq[key]=t.value;refreshBody(key)}
});
function refreshBody(key){
  const el=document.getElementById("res-"+key);if(!el)return paintContent();
  const mode=S.modes[key]||"list",group=S.groups[key]!=null?S.groups[key]:"";
  el.innerHTML=photoStrip(key)+itemsBody(applyFilters(S.base[key]||[],key),mode,group,key);
}
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("qa")){const v=e.target.value,k=e.target.dataset.kind,hint=qaTakeHint(e.target);e.target.value="";if(k){S.addIn=null;e.target.blur()}addQuick(v,undefined,e.target.dataset.sphere||undefined,k||undefined,hint)}
  const ti=e.target;
  if(e.key==="Enter"&&ti.classList&&ti.classList.contains("add")){e.preventDefault();addToItem(ti)}
  if(e.key==="Enter"&&ti.tagName==="TEXTAREA"&&ti.closest&&ti.closest(".nedit")&&!e.shiftKey&&!e.isComposing){const v=ti.value,p=ti.selectionStart,ls=v.lastIndexOf("\n",p-1)+1,line=v.slice(ls,p),m=line.match(/^(\s*)([•\-*]) /),nm=line.match(/^(\s*)(\d+)([.)]) /);if(m){e.preventDefault();if(line.trim()===m[2]){ti.setRangeText("",ls,p,"end")}else{ti.setRangeText("\n"+m[1]+m[2]+" ",p,p,"end")}growTa(ti)}else if(nm){e.preventDefault();if(line.trim()===nm[2]+nm[3]){ti.setRangeText("",ls,p,"end")}else{ti.setRangeText("\n"+nm[1]+(+nm[2]+1)+nm[3]+" ",p,p,"end")}growTa(ti)}}
  if(e.key==="Escape")closeModal();
});
document.addEventListener("input",e=>{if(e.target.tagName==="TEXTAREA"&&e.target.closest&&e.target.closest(".nedit"))growTa(e.target)});
document.addEventListener("change",e=>{
  const t=e.target,a=t.dataset.act;
  if(t.id==="jsonf"&&t.files[0]&&/\.zip$/i.test(t.files[0].name)&&window.tabulaImportZip){const f=t.files[0];t.value="";window.tabulaImportZip(f);return}
  if(t.id==="jsonf"&&t.files[0]){t.files[0].text().then(tx=>{try{importBundle(JSON.parse(tx),"Imported")}catch(x){toast("Not valid JSON")}});return}
  const xp=t.closest&&t.closest(".exp");
  if(t.classList&&t.classList.contains("add")&&t.dataset.ent!=="link"&&t.value.trim().length>2){addToItem(t);return}
  if(xp&&t.dataset.f){const it=S.items.find(i=>i.id===xp.dataset.xid);if(it){const f=t.dataset.f,v=t.value;
    /* a week or month due takes any day in it (or a month) and keeps its kind; a day due moves the task as before */
    if(f==="due"&&it.kind==="task"&&v&&DT.isPeriod(it)){setDue(it,DT.dueKindOf(it),v);saveItem(it);return}
    if(f==="due"&&it.kind==="task"&&v&&isOpen(it)&&v!==tday(it)){reschedule(it,v);saveItem(it);return}
    if(f==="minutes"){const m=DT.parseDurationInput(v);if(m)it.minutes=m;else if(!v.trim())delete it.minutes;else{toast("Write a duration like 45, 30m or 1h30.");return}saveItem(it);return}
    if(f==="date"&&!v)return;if(f==="end"&&!v){delete it.end;saveItem(it);return}
    if(f==="start"){if(v)it.start=v;else{delete it.start;if(S.openF)delete S.openF[it.id+":start"]}saveItem(it);return}
    if(f==="time"){it.time=normRange(v)||null;saveItem(it);return}
    if(f==="datePrec"){it.datePrec=v==="day"?undefined:v;if(!it.datePrec)delete it.datePrec;else if(it.date)it.date=fuzzyNorm(v,it.date);delete it.dateText;saveItem(it);return}
    if(f==="dateApprox"){it.dateApprox=t.checked;if(!t.checked)delete it.dateApprox;delete it.dateText;saveItem(it);return}
    if(f==="date"&&isFuzzy(it)&&v){it.date=fuzzyNorm(it.datePrec,v);delete it.dateText;saveItem(it);return}
    if(f==="loggedAt"){it.loggedAt=v?v+":00":null;if(v)it.logged=v.slice(0,10);saveItem(it);return}
    if(f==="summary")it.summaryAuto=false;
    it[f]=(f==="due"||f==="recur"||f==="end")?(v||null):f==="text"?(v.trim()||it.text):v;Promise.resolve(saveItem(it)).then(()=>{if(f==="detail"||f==="text")return autoTag(it)})}return}
  if(t.dataset.act==="filtq"){const key=t.closest("[data-vk]").dataset.vk,v=t.value.trim();const opts=[...new Set(S.base[key].flatMap(i=>fieldVals(i,t.dataset.f)))];const hit=!v?"":(opts.find(o=>o.toLowerCase()===v.toLowerCase())||opts.find(o=>o.toLowerCase().includes(v.toLowerCase()))||"");(S.filt[key]=S.filt[key]||{})[t.dataset.f]=hit;paintContent();return}
  if(t.dataset.act==="imf"){S.imf=S.imf||{};S.imf[t.dataset.k]=t.value;paintContent();return}
  if(t.dataset.act==="orgtype"){const o=S.orgs.find(x=>x.id===t.dataset.id);if(!o)return;let v=t.value;(async()=>{if(v==="__new"){const n=await askText("Type of organization (for example Camp or Library):","");v=(n||"").trim();if(!v){paintContent();return}}if(v)o.type=v;else delete o.type;upsertLocal("orgs",o);await save("orgs",o);paintContent()})();return}
  if(t.dataset.act==="dashon"){const b=dash().blocks.find(x=>x.id===t.dataset.id);if(b){b.on=t.checked;if(t.checked)b.min=false;saveDash()}return}
  if(t.dataset.act==="dashsmall"){dash().small=t.checked;saveDash();return}
  if(t.dataset.act==="dashmore"){dash().more=t.checked;S.detailMode=t.checked?"all":"auto";saveDash();return}
  if(t.dataset.act==="swpace"){const v=t.value;if(t.dataset.id){const c=sweepCfg(t.dataset.id);if(v==="")delete c.pace;else c.pace=+v}else S.maint.pace=+v;saveMaint();render();return}
  if(t.dataset.act==="swmine"){S.maint.mine=t.value;saveMaint();render();return}
  if(t.dataset.act==="swenrich"){S.maint.enrich=t.value;S.maint.lastEnrich="";saveMaint();render();return}
  if(t.dataset.act==="swrv"){S.maint.rv={...rvOpt(),[t.dataset.k]:t.checked};S.cuTotal=0;saveMaint();render();return}
  if(t.dataset.act==="swcad"){sweepCfg(t.dataset.id).cadence=+t.value;saveMaint();return}
  if(t.dataset.act==="filepick"){const files=[...t.files],cap=t.dataset.cap,iid=t.closest("[data-id]")&&t.closest("[data-id]").dataset.id;t.value="";(async()=>{const out=[];for(const f of files){const r=await fileFromUpload(f);if(r)out.push(r)}if(!out.length)return;
      if(cap){const cp=(S.caps||[]).find(k=>k.id===cap);if(cp){cp.files=[...(cp.files||[]),...out];await save("caps",cp);render()}}
      else{const it2=S.items.find(i=>i.id===iid);if(it2){it2.files=[...(it2.files||[]),...out];await saveItem(it2)}}})();return}
  if(t.dataset.act==="imgfile"){const files=[...t.files],pid=t.dataset.id,isP=!!t.dataset.person;t.value="";(async()=>{for(const f of files){const m=await addImage(f,pid,isP?{people:[pid]}:{people:[]});if(m&&isP){const p=S.people.find(x=>x.id===pid);if(p&&(!p.photoImg||t.dataset.set)){p.photoImg=m.id;upsertLocal("people",p);await save("people",p)}}}paintContent()})();return}
  if(t.dataset.act==="edimgfile"){const f=t.files[0],box=t.closest(".nedit"),ta=box.querySelector("textarea"),xp=t.closest(".exp");t.value="";if(f&&xp){(async()=>{const m=await addImage(f,xp.dataset.xid,{});if(m){ta.setRangeText("[img:"+m.id+"]\n",ta.selectionStart,ta.selectionEnd,"end");ta.dispatchEvent(new Event("change",{bubbles:true}))}})()}return}
  if(t.dataset.imgf){const c=t.closest(".imc"),m=c&&S.imgs.find(x=>x.id===c.dataset.iid);if(m){m[t.dataset.imgf]=t.value;upsertLocal("imgs",m);save("imgs",m)}return}
  if(t.dataset.act==="tint"){setTint(t.dataset.k,t.value);return}
  if(t.dataset.act==="trfile"){const f=t.files[0],m=S.items.find(i=>i.id===t.dataset.id);if(f&&m){f.text().then(async x=>{m.transcript=cleanTr(x);if(!m.tname)m.tname=f.name;m.trSig=null;S.showTr[m.id]=false;await saveItem(m);toast("Transcript saved.");extractActions(m,{force:1})})}return}
  if(t.dataset.act==="evfsel"){setEvf(t.dataset.k,t.value);return}
  if(t.dataset.act==="evsel"||t.dataset.act==="evin"){S.ev=S.ev||{};S.ev[t.dataset.k]=t.value.trim();paintContent();return}
  if(t.dataset.act==="dgroup"){S.dgroup=t.value;paintContent();return}
  if(t.dataset.act==="prioCap"){CAP=ATN.priorityCap(t.value);PREF.set("bj_prio_cap",String(CAP));paintTop();paintContent();return}
  if(t.dataset.act==="dsort"){S.sorts.daily={f:t.value,d:(S.sorts.daily||{d:1}).d};paintContent();return}
  if(t.dataset.act==="pgroup"){S.pf=S.pf||{};S.pf.group=t.value;paintContent();return}
  if(t.dataset.act==="pfsel"){S.pf=S.pf||{};S.pf[t.dataset.k]=t.value;paintContent();return}
  if(t.dataset.act==="cf"){S.cf=S.cf||{};S.cf[t.dataset.k]=t.value;paintContent();return}
  if(t.dataset.act==="cpf"){S.capf=S.capf||{};S.capf[t.dataset.k]=t.value;paintContent();return}
  if(t.dataset.act==="tgf"){const id=t.dataset.id,k=t.dataset.k,v=t.type==="checkbox"?t.checked:t.value;(async()=>{const c=tagCat(),x=c.byId.get(id);if(!x)return;
      /* a tag's settings: stored as `rules` on its record, merged with what's there, read back through src/tags.ts (cleanRules) */
      if(/^(rsidebar|rai|rule)$/.test(k)&&TG.rootOf(id,c)!==TG.ROOT_SPHERES){const rec=(S.tags||[]).find(y=>y.id===id)||{},R={...(rec.rules||{})},sh={...(R.show||{})};
        if(k==="rsidebar")sh.sidebar=!!v;else if(k==="rai"){if(v)delete R.ai;else R.ai="off"}else if(k==="rule"){if(v)R.perItem=v;else delete R.perItem}
        if(Object.keys(sh).length)R.show=sh;else delete R.show;
        await tgSave([{id,rules:Object.keys(R).length?R:null}],({rsidebar:v?"“"+x.name+"” shows in the sidebar.":"“"+x.name+"” is off the sidebar.",rai:v?"The AI may suggest “"+x.name+"”.":"The AI won't suggest “"+x.name+"”.",rule:v==="one"?"One per item inside “"+x.name+"”.":v==="many"?"Any number per item inside “"+x.name+"”.":"“"+x.name+"” follows the rule above it."})[k]);return}
      if(k==="icon"){await tgSave([{id,icon:String(v).trim().slice(0,8)}]);return}
      if(k==="name"){const nm=v.trim();if(!nm||nm===x.name){paintInsp(true);return}if(x.group)await tgSave([{id,name:nm}],"Renamed to “"+nm+"”.");else{const co=S.colls.find(y=>y.id===id);if(co){const was=co.name;co.name=nm;upsertLocal("colls",co);await save("colls",co);render();toastUndo("Renamed to “"+nm+"”.",async()=>{co.name=was;upsertLocal("colls",co);await save("colls",co);render()})}}}
      else if(k==="color"&&!(x.legacy&&x.legacy.sphere))await tgSave([{id,color:v}]);
      else if(k==="sdef")await tgSave([{id,definition:v.trim()}],"Saved what “"+x.name+"” means.");
      else if(k.startsWith("sig:")){const kind=k.slice(4),list=[...new Set(v.split(",").map(s=>s.trim()).filter(Boolean))];await tgSave([{id,signals:{...(x.signals||{}),[kind]:list}}],"Signals saved for “"+x.name+"”.")}
      else if(k==="definition"){const co=S.colls.find(y=>y.id===id);if(co){co.definition=v.trim();co.dynamic=!!co.definition;upsertLocal("colls",co);await save("colls",co);render();toast("Definition saved.")}}})();return}
  if(t.dataset.act==="tgsall"&&S.tgsel){(S.tgshown||[]).forEach(id=>{if(t.checked)S.tgsel.ids[id]=true;else delete S.tgsel.ids[id]});paintContent();return}
  if(t.dataset.act==="psall"&&S.psel){(S.pshown||[]).forEach(id=>{if(t.checked)S.psel.ids[id]=true;else delete S.psel.ids[id]});paintContent();return}
  if(t.dataset.act==="csall"&&S.csel){(S.cshown||[]).forEach(id=>{if(t.checked)S.csel.ids[id]=true;else delete S.csel.ids[id]});paintContent();return}
  if(t.dataset.act==="psort"){S.pf=S.pf||{};S.pf.sort=t.value;paintContent();return}
  if(!a)return;
  const vk=t.closest("[data-vk]"),key=vk&&vk.dataset.vk;
  if(a==="lensspan"||a==="lensdetail"||a==="lensment"){const c=lensCur(key);if(c){c.spec[({lensspan:"span",lensdetail:"detail",lensment:"mentions"})[a]]=t.value;if(S.tlLim)delete S.tlLim[key];paintContent()}return}
  if(a==='pfield'){const pid=t.closest('[data-pid]').dataset.pid,p=S.props.find(x=>x.id===pid);if(p&&p.item){const f=t.dataset.f;p.item[f]=t.value;p.edited=true;if(f==='due'){delete p.item.dueKind;delete p.item.monthly}if(f==='date')p.date=t.value||p.date;if(f==='kind'&&t.value==='task'&&!p.item.status)p.item.status='open';if(f==='kind')noteCorrection(p,t.value);if(f==='sphere')p.item.sphereSet=true;save('props',p);paintContent()}return}
  if(a==="isel"){const pid=t.closest("[data-pid]").dataset.pid;(S.inboxSel=S.inboxSel||{})[pid]=t.checked;paintContent();return}
  if(a==="tsall"){const sh=tselShown();sh.forEach(i=>{if(t.checked)S.tsel.ids[i.id]=true;else delete S.tsel.ids[i.id]});paintContent();return}
  if(a==="iall"){S.inboxSel={};if(t.checked)inboxNew().forEach(p=>S.inboxSel[p.id]=true);paintContent();return}
  if(a==="pickday")location.hash="#day:"+t.value;
  if(a==="group"){S.groups[key]=t.value;paintContent()}
  if(a==="filt"){(S.filt[key]=S.filt[key]||{})[t.dataset.f]=t.value;paintContent()}
  if(a==="advf"||a==="advo"||a==="advv"||a==="advm"){const A=S.adv[key]=S.adv[key]||{m:"all",c:[]};
    if(a==="advm")A.m=t.value;else{const c=A.c[+t.dataset.i];if(!c)return;
      if(a==="advf"){c.f=t.value;c.o=advOps(c.f)[0][0];c.v=""}else if(a==="advo"){c.o=t.value;if(advNoVal(c.o))c.v=""}else c.v=t.value}
    paintContent()}
  if(a==="sortf"){S.sorts[key]={f:t.value,d:(S.sorts[key]||{d:1}).d};paintContent()}
  if(a==="trail"){S.trail=t.checked;paintContent()}
});
document.addEventListener("focusin",e=>{if(e.target.classList&&e.target.classList.contains("qa"))qaTarget=e.target});
/* Edit and Done keep focus where it is on press, so the field being typed in isn't blurred (and the panel redrawn) before the click
   lands; the click then lets go of the field itself, which saves it, and switches modes */
document.addEventListener("mousedown",e=>{if(e.target.closest&&e.target.closest(".xedb,.xtitle-r"))e.preventDefault()});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".xtitle-r,.xv .ch[role=link],.tgread .ch[role=link]")){e.preventDefault();e.target.click()}});
document.addEventListener("click",async e=>{
  const go=e.target.closest("[data-go]");
  const acn=e.target.closest("[data-act]");
  if(go&&(!acn||acn.contains(go))&&!e.target.closest("a[href]")){e.preventDefault();e.stopPropagation();const v=go.dataset.go;location.hash="#"+v;return}
  const pvEl=e.target.closest(".mdp");if(pvEl&&!e.target.closest("a,[data-act],[data-go]")){const w0=pvEl.closest(".mdwrap"),b0=w0&&w0.querySelector("[data-act=mdtog]");if(b0){b0.click();return}}
  const el=e.target.closest("[data-act]");if(!el||el.tagName==="INPUT"||el.tagName==="SELECT")return;
  const act=el.dataset.act,row=el.closest("[data-id]"),id=(row&&row.dataset.id)||el.dataset.id;
  const vk=el.closest("[data-vk]"),key=vk&&vk.dataset.vk;
  const it=id&&S.items.find(i=>i.id===id);
  if(id&&String(id).startsWith("p:")&&act==="edit"){editProp(String(id).slice(2));return}
  switch(act){
    case"chipdue":case"chiplist":e.stopPropagation();if(it&&it.kind==="task"){if(document.getElementById("durm"))closeDurMenu();else(act==="chipdue"?dueMenu:listMenu)(it,el)}break;
    case"durpick":e.stopPropagation();if(it){if(document.getElementById("durm"))closeDurMenu();else durMenu(it,el)}break;
    case"setdur":if(it){const v=el.dataset.v;if(+v>0)it.minutes=+v;else delete it.minutes;await saveItem(it)}break;
    case"duekind":if(it){const k=el.dataset.v,pr=DT.duePeriod(it),t=today();
      /* switching keeps the date: a day moves into its week or month; a period becomes a day inside it (today if it covers today) */
      if(k==="day"){setDue(it,"day",pr?(pr.kind==="day"?pr.start:(pr.start<=t&&t<=pr.end?t:pr.start)):null)}
      else setDue(it,k,pr?(pr.start<=t&&t<=pr.end?t:pr.start):t);
      await saveItem(it)}break;
    case"swipeset":if(window.tabulaSwipe)window.tabulaSwipe.openSettings();break;case"planset":openPlanSettings();break;
    case"mdtog":mdToggle(el);break;
    case"capture":e.preventDefault();openNew(undefined,S.view==="daily"?S.date:today());break;
    case"day":{const n=+el.dataset.n;location.hash="#day:"+(n===0?today():addDays(S.date,n));break}
    case"range":S.range=el.dataset.v;paintContent();break;
    case"showrange":{const v=el.dataset.v;S.range=v;if(v==="day"&&S.date!==today())location.hash="#day:"+today();else paintContent();break}
    case"tab":S.tabs[key]=el.dataset.v;paintContent();break;
    case"mode":S.modes[key]=el.dataset.v;paintContent();break;
    case"lensmenu":lensMenu(key,el);break;
    case"lens":{const l=lensList(key).find(x=>x.id===el.dataset.v);if(l){lensUse(key,l);paintContent()}break}
    case"facet":{const A=S.adv[key]=S.adv[key]||{m:"all",c:[]};if(!advLive(A).length)A.m="all";A.c.push({f:el.dataset.f,o:"is",v:el.dataset.v});paintContent();break}
    case"dgfold":{const O=(S.dgOpen=S.dgOpen||{})[key]=((S.dgOpen||{})[key]||new Set()),id=el.dataset.id;if(O.has(id))O.delete(id);else O.add(id);paintContent();break}
    case"tlmore":(S.tlLim=S.tlLim||{})[key]=(((S.tlLim||{})[key])||60)+200;paintContent();break;
    case"tllink":{const t=S.items.find(i=>i.id===el.dataset.id),pid=((S.tlx||{})[key]||{}).pid;if(t&&pid&&!(t.people||[]).includes(pid)){t.people=[...(t.people||[]),pid];await saveItem(t);toastUndo("Linked to "+pname(pid)+".",async()=>{t.people=(t.people||[]).filter(p=>p!==pid);await saveItem(t)})}break}
    case"sortdir":{const s=S.sorts[key]||{f:"date",d:1};S.sorts[key]={f:s.f,d:-s.d};paintContent();break}
    case"cycle":if(it&&it.kind==="task"){if(it.status==="done")await reopenTask(it);else await completeTask(it)}break;
    case"undone":if(it)await reopenTask(it);break;
    case"star":if(it){it.star=!it.star;await saveItem(it);prioNudge(it)}break;
    /* Chased: check back in a week; a week or month due period becomes a plain day so the follow-up has a date */
    case"chased":if(it){it.due=addDays(today(),7);delete it.dueKind;delete it.monthly;it.chased=(it.chased||0)+1;await saveItem(it);toast("Check back "+shortDate(it.due))}break;
    case"edit":if(it)openItem(it.id);break;
    case"qmig":if(it){const prev={date:it.date,history:[...(it.history||[])],due:it.due,status:it.status,migs:[...(it.migs||[])],ord:it.ord,logged:it.logged,dueKind:it.dueKind,monthly:it.monthly};
      /* a task due within a week or month moves on to this one if it ended, else the next one */
      const pk=DT.dueKindOf(it);if(it.kind==="task"&&pk!=="day"){const pr=DT.duePeriod(it),nd=pr.end<today()?DT.periodFrom(pk,today(),0):DT.periodFrom(pk,pr.start,1);
        it.migs=[...(it.migs||[]),{from:tday(it),to:nd,at:localIso()}];setDue(it,pk,nd);await saveItem(it);
        toastUndo("Moved to "+DT.periodLabel(pk,nd,today()).replace(/^(This|Next|Last|Week) /,m=>m.toLowerCase()),async()=>{Object.assign(it,prev);if(!prev.dueKind)delete it.dueKind;if(!prev.monthly)delete it.monthly;await saveItem(it)});break}
      const to=tday(it)<today()?today():addDays(tday(it),1);await migrate(it,to,true);toastUndo("Migrated to "+shortDate(to),async()=>{Object.assign(it,prev);if(!prev.dueKind)delete it.dueKind;if(!prev.monthly)delete it.monthly;await saveItem(it)})}break;
    case"layout":S.layout=el.dataset.v;paintContent();break;
    case"evset":S.ev=S.ev||{};S.ev[el.dataset.k]=el.dataset.v;paintContent();break;
    case"evdir":S.ev=S.ev||{};S.ev.dir=-(S.ev.dir||1);paintContent();break;
    case"prio":S.prioOpen=!S.prioOpen;paintContent();break;
    case"pw":S.pw=el.dataset.v;try{localStorage.setItem("bj-pw",S.pw)}catch(x){}paintTop();break;
    case"signout":if(window.tabulaSignOut)window.tabulaSignOut();break;
    case"account":if(window.tabulaAccount)window.tabulaAccount.open();break;
    case"mdmode":S.mdMode=S.mdMode==="markdown"?"formatted":"markdown";try{localStorage.setItem("tabula_mdmode",S.mdMode)}catch(e){}S.mdPrev={};S.sumEdit={};paintContent();paintTop();toast(S.mdMode==="markdown"?"Raw Markdown everywhere: fields open as Markdown and titles show their symbols.":"Formatted view: filled fields and titles show formatted. Click any text to edit it.",5000);break;
    case"detmode":S.detailMode=S.detailMode==="none"?"auto":"none";paintContent();paintTop();break;
    case"donemode":PREF.set("bj_done",el.dataset.v||"keep");paintContent();paintTop();break;
    case"mday":S.mopen[el.dataset.d]=!S.mopen[el.dataset.d];paintContent();break;
    case"mlay":try{localStorage.setItem("bj_mlay",el.dataset.v)}catch(_){}paintContent();break;
    case"mcsel":{const d=el.dataset.d;S.mSel=S.mSel||{};S.mSel[d.slice(0,7)]=d;paintContent();break}
    case"ydgo":{const d=el.dataset.d;S.mSel=S.mSel||{};S.mSel[d.slice(0,7)]=d;try{localStorage.setItem("bj_mlay","grid")}catch(_){}location.hash="#month:"+d.slice(0,7);break}
    case"mall":S.mallOpen=!S.mallOpen;S.mopen={};paintContent();break;
    case"mainTog":if(it)mainAct(it,it.main?"off":"on");break;
    case"mainOk":if(it)mainAct(it,"ok");break;
    case"mainNo":if(it)mainAct(it,"no");break;
    case"mguess":guessMains(el.dataset.ym);break;
    case"mconfall":confirmGuesses(el.dataset.ym);break;
    case"mclr":clearGuesses(el.dataset.ym);break;
    case"mshort":if(it){const v=await askText("Short title for the monthly log",shortOf(it));if(v!==null){it.shortTitle=v.trim();await saveItem(it)}}break;
    case"shortregen":if(it){it.shortTitle=autoShort(it);await saveItem(it)}break;
    case"triage":openTriage(el.dataset.k);break;
    case"dupes":{S.busy="Finding duplicates…";render();const n=await proposeMerges();S.busy="";toast(n?n+" merge proposals ready":"No new duplicates");render();if(n)location.hash="#review";break}
    case"dsortdir":{const s0=S.sorts.daily||{f:"star",d:1};S.sorts.daily={f:s0.f,d:-s0.d};paintContent();break}
    case"pdismiss":{const pid=el.closest("[data-pid]").dataset.pid;S.props=S.props.filter(x=>x.id!==pid);await del("props",pid);render();break}
    case"dismissall":{const ps=S.props.filter(p=>p.status==="pending");for(const p of ps)await del("props",p.id);S.props=S.props.filter(p=>p.status!=="pending");toast("Dismissed "+ps.length);render();break}
    case"pmerge":mergePeopleSet([el.dataset.from,el.dataset.to],el.dataset.to);break;
    case"mergeinto":openMergeInto(S.arg);break;
    case"newnote":if(it){const n=await newNoteFor(it);openFull(n.id);setTimeout(()=>{const ta=document.querySelector('.doc .nedit textarea');if(ta)ta.focus()},300)}break;
    case"ed":{const box=el.closest(".nedit"),ta=box.querySelector("textarea");edCmd(ta,el.dataset.v);break}
    case"popout":if(id)popOut(id);break;
    case"poph":{const h=location.hash||"#day:"+today();if(!S.ptabs.some(t=>t.h===h))S.ptabs.push({h});saveTabs();toast("Opened in its own tab",2000);render();break}
    case"gotab":location.hash=el.dataset.h;break;
    case"closetab":{e.stopPropagation();const n=+el.dataset.n,t=S.ptabs[n];S.ptabs.splice(n,1);saveTabs();if(t&&t.h===location.hash)location.hash=S.mainHash||"#day:"+today();else paintContent();break}
    case"restore":restoreOne(el.dataset.c,el.dataset.id);break;
    case"purgeone":purgeOne(el.dataset.c,el.dataset.id);break;
    case"pick":{const pw=el.closest(".pw"),inp=pw.querySelector("input"),imc=inp.closest(".imc");closePick();
      if(imc){const m=S.imgs.find(x=>x.id===imc.dataset.iid);if(m){if(el.dataset.t==="person")m.people=[...new Set([...m.people,el.dataset.eid])];else m.links=[...new Set([...(m.links||[]),el.dataset.eid])];upsertLocal("imgs",m);await save("imgs",m);paintContent()}break}
      const itm=S.items.find(i=>i.id===inp.closest(".exp").dataset.xid);if(itm){const t=el.dataset.t,f=t==="person"?"people":t==="event"?"events":t==="coll"?"colls":"related";itm[f]=[...new Set([...(itm[f]||[]),el.dataset.eid])];inp.value="";await saveItem(itm);paintContent()}break}
    case"picknew":{const inp=el.closest(".pw").querySelector("input");createFromPick(inp,el.dataset.t);break}
    case"reltab":{S.relTab=el.dataset.v;const inp=el.closest(".pw").querySelector("input");pickMenu(inp);inp.focus();break}
    case"relopt":{const inp=el.closest(".pw").querySelector("input"),box=inp.closest(".mchips");relSet(box,[...new Set([...relVals(box.id),el.dataset.v])]);inp.value="";closePick();break}
    case"relrm":{const box=el.closest(".mchips");relSet(box,relVals(box.id).filter(v=>v!==el.dataset.v));break}
    case"imgpick":{const inp=el.parentNode.querySelector('input[type=file][data-act="imgfile"]');if(inp)inp.click();break}
    case"edimg":{const inp=el.closest(".nedit").querySelector('input[data-act="edimgfile"]');if(inp)inp.click();break}
    case"imgtag":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){m.people=[...new Set([...m.people,el.dataset.eid])];upsertLocal("imgs",m);await save("imgs",m);paintContent()}break}
    case"imgunperson":{e.stopPropagation();const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){m.people=m.people.filter(p=>p!==el.dataset.eid);upsertLocal("imgs",m);await save("imgs",m);paintContent()}break}
    case"imgview":location.hash="#img:"+el.dataset.iid;break;
    case"imglinkrm":{e.stopPropagation();const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){m.links=(m.links||[]).filter(x=>x!==el.dataset.eid);if(m.parent===el.dataset.eid)m.parent="";upsertLocal("imgs",m);await save("imgs",m);paintContent()}break}
    case"imgredesc":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){toast("Describing…");try{const b=await (await fetch(imgSrc(m))).blob();m.desc="";await describeImage(m,b)}catch(x){}paintContent()}break}
    case"imgdl":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m)imgDownload(m);break}
    case"tselect":S.tsel=tselOn()?null:{on:true,ids:{},key:S.view==="daily"?"daily":S.view==="list"?"list-"+S.arg:S.view+S.arg};paintContent();break;
    case"tbulk":await tselBulk(el.dataset.v,el.dataset.a);break;
    case"xedit":{const x0=itemById(el.dataset.id||id);if(!x0)break;const on=!xEditing(x0),f=el.dataset.focus;
      /* let a field being typed in save first (Safari leaves focus in it when a button is clicked) */
      const a0=document.activeElement;if(a0&&a0.blur&&a0!==document.body)a0.blur();
      S.xedit=S.xedit||{};S.xedit[x0.id]=on;paintContent();paintInsp(true);
      if(on&&f)setTimeout(()=>{const n=document.querySelector('.exp[data-xid="'+x0.id+'"] [data-f="'+f+'"]');if(n){n.focus();if(f&&n.setSelectionRange){const L=n.value.length;n.setSelectionRange(L,L)}}},60);break}
    case"imgedit":{const iid=el.dataset.iid;const a0=document.activeElement;if(a0&&a0.blur&&a0!==document.body)a0.blur();
      S.imgEdit=S.imgEdit||{};S.imgEdit[iid]=!S.imgEdit[iid];paintContent();break}
    case"tgedit":{const tid=el.dataset.id;const a0=document.activeElement;if(a0&&a0.blur&&a0!==document.body)a0.blur();
      S.tgEdit=S.tgEdit||{};S.tgEdit[tid]=!S.tgEdit[tid];paintContent();paintInsp(true);break}
    case"showf":{const f=el.dataset.f;S.openF=S.openF||{};S.openF[el.dataset.id+":"+f]=true;paintContent();if(S.sel)render();setTimeout(()=>{const n=document.querySelector('.exp[data-xid="'+el.dataset.id+'"] '+({start:'input[data-f="start"]',dur:'input[data-f="minutes"]',rep:'select[data-f="recur"]'})[f]);if(n)n.focus()},50);break}
    case"startbtn":if(it){const v=el.dataset.v,t=today();if(v==="clear"){delete it.start;if(S.openF)delete S.openF[it.id+":start"]}else it.start=v==="today"?t:v==="tomorrow"?addDays(t,1):nextMon();await saveItem(it)}break;
    case"imgtgadd":case"imgtgsph":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(!m)break;const r=el.getBoundingClientRect();openImgTagPick(m,r.left,r.bottom+4,act==="imgtgsph");break}
    case"imgsugask":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){toast("Looking for a sphere and tags…");if(!(await suggestImgTags(m)))toast("Nothing to suggest for this image.")}break}
    case"imgsugok":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m&&m.sug)await acceptImgSug(m);break}
    case"imgsugno":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m&&m.sug){const sg=m.sug,no=m.sugNo||{};m.sugNo={sphere:[...(no.sphere||[]),...(sg.sphere?[sg.sphere]:[])],tags:[...(no.tags||[]),...(sg.tags||[])]};delete m.sug;upsertLocal("imgs",m);await save("imgs",m);
      paintContent();const v=document.getElementById("imgv");if(v)imgViewer(m.id);toastUndo("Won't suggest those for this image again.",async()=>{m.sug=sg;m.sugNo=no;upsertLocal("imgs",m);await save("imgs",m);paintContent()})}break}
    case"imgtgrm":{e.stopPropagation();const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m)await imgTagUnfile(m,el.dataset.t);break}
    case"imgtgfollow":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m){const pi=itemById(imgLinks(m)[0]||"");await imgTagSet(m,TG.followParent(m,imgInh(m),tagCat()),"The image's sphere now follows "+(pi?"“"+safeTitle(pi).slice(0,40)+"”":"its item")+".")}break}
    case"tgadd":case"tgsph":{const it2=S.items.find(i=>i.id===el.dataset.id);if(!it2)break;const r=el.getBoundingClientRect();openTagPick(it2,r.left,r.bottom+4,act==="tgsph");break}
    case"pmigrate":await tagPeopleFromArea();break;
    case"pmigrateno":localStorage.setItem("bj_ptags_no","1");paintContent();break;
    case"ptgadd":{const cl=el.dataset.c==="orgs"?"orgs":"people",p=S[cl].find(x=>x.id===el.dataset.id);if(!p)break;const r=el.getBoundingClientRect();
      amOpen({x:r.left,y:r.bottom+4,q:"",input:true,tag:true,rows:q=>personTagRows(q).filter(x=>!(p.tags||[]).includes(x.id)),pick:async x=>{await personSetTags(p,[...(p.tags||[]),x.id],"Tagged "+(cl==="orgs"?p.name:dispName(p))+" “"+x.title+"”.",cl)}});break}
    case"ptgrm":{const cl=el.dataset.c==="orgs"?"orgs":"people",p=S[cl].find(x=>x.id===el.dataset.id);if(p)await personSetTags(p,(p.tags||[]).filter(t=>t!==el.dataset.t),"Removed the tag.",cl);break}
    case"tgplan":{const p=tgTreePlan();if(p)await p.run();break}
    case"tgplanno":localStorage.setItem("bj_tgplan_no","1");paintContent();break;
    case"tgselect":S.tgsel=tgselOn()?null:{on:true,ids:{}};paintContent();break;
    case"tgtog":{S.tgOpen=S.tgOpen||{};const k=el.dataset.id;S.tgOpen[k]=S.tgOpen[k]===false;paintContent();break}
    /* a click on a tag opens its page (items, people, tags inside, settings); only the top-level branches have no page, so they
       show their details. Details… in the row's menu, and Enter, still show the drawer beside the tree. */
    case"tgopen":case"tgpick":if(!tgselOn()){const t=tagCat().byId.get(el.dataset.id);if(t&&t.parent)tgOpenTag(el.dataset.id);else tgPick(el.dataset.id)}break;
    case"tgdetails":tgPick(el.dataset.id);break;
    case"tgdo":tgOpenTag(el.dataset.id);break;
    case"tgclose":S.tgCur=null;paintContent();break;
    case"tgcol":{S.tgf=S.tgf||{};const l=+el.dataset.l;S.tgf.cpath=[...(S.tgf.cpath||[]).slice(0,l),el.dataset.id];tgPick(el.dataset.id);break}
    case"tgaddshort":openTagShortcut(el.dataset.id);break;
    case"tgunshort":await tgSetShortcut(el.dataset.id,el.dataset.via,false);break;
    case"tgmode":S.tgf=S.tgf||{};S.tgf.mode=el.dataset.v;paintContent();break;
    case"tgmove":openTagMove([el.dataset.id]);break;
    case"tgnew":openNewTag(el.dataset.id);break;
    case"tgrename":await tagRename(el.dataset.id);break;
    case"tgemoji":emojiPop(el,el.dataset.id);break;
    case"tgdel":await tagDeleteGroup(el.dataset.id);break;
    case"tglook":S.tgLook=!S.tgLook;paintContent();break;
    case"tgsettings":S.tgSet=!S.tgSet;paintContent();break;
    case"tgimg":tgPickImage(el.dataset.id);break;
    case"tgimgrm":await tgSave([{id:el.dataset.id,img:""}],"Image removed.");break;
    case"tghelpno":localStorage.setItem("bj_tghelp_no","1");paintContent();break;
    case"tghelp":localStorage.removeItem("bj_tghelp_no");paintContent();break;
    case"tglookok":{const s=tgLookOk();s.add(el.dataset.k);PREF.set("bj_tglook_ok",JSON.stringify([...s]));paintContent();break}
    case"tglookmerge":{const L=String(el.dataset.ids||"").split(",").map(id=>S.colls.find(x=>x.id===id)).filter(Boolean);if(L.length>1)openCollMerge(L);break}
    case"tgbulk":{const ids=Object.keys((S.tgsel&&S.tgsel.ids)||{});if(!ids.length)break;if(el.dataset.v==="move")openTagMove(ids);else if(el.dataset.v==="merge")openCollMerge(ids.map(id=>S.colls.find(c=>c.id===id)).filter(Boolean));break}
    case"cselect":S.csel=cselOn()?null:{on:true,ids:{}};paintContent();break;
    case"pselect":S.psel=pselOn()?null:{on:true,ids:{}};paintContent();break;
    case"pbulk":{const L=Object.keys((S.psel&&S.psel.ids)||{}).map(id=>S.people.find(p=>p.id===id)).filter(Boolean);if(el.dataset.v==="merge"){if(L.length<2){toast("Select at least two people.");break}openPeopleMerge(L)}break}
    case"cbulk":await cselBulk(el.dataset.v);break;
    case"cmode":S.cf=S.cf||{};S.cf.mode=el.dataset.v;paintContent();break;
    case"cmergewith":openCollMergePick(el.dataset.id||S.arg);break;
    case"carch":{const c=S.colls.find(x=>x.id===el.dataset.id);if(c&&await ask("Archive “"+c.name+"”? The items in it stay. "+ARCH_MSG,"Archive"))await archiveColls([c]);break}
    case"tbulkday":openBulkDay();break;
    case"mlink":{const x=itemById(el.dataset.id);if(x)openMergePick(x);break}
    case"tgunfile":{const x=itemById(el.dataset.id);if(x){const snap=JSON.parse(JSON.stringify(x));await tagUnfile(x,el.dataset.t);toastUndo("Removed the tag.",async()=>{upsertLocal("items",snap);await save("items",snap);render()});render()}break}
    case"conv":{const x=itemById(el.dataset.id);if(x)await convertItems([x],el.dataset.v);break}
    case"cropphoto":cropModal(el.dataset.id);break;
    case"imgprofile":{const m=S.imgs.find(x=>x.id===el.dataset.iid),p=S.people.find(x=>x.id===el.dataset.eid);if(m&&p){p.photoImg=m.id;if(!m.people.includes(p.id)){m.people.push(p.id);upsertLocal("imgs",m);await save("imgs",m)}upsertLocal("people",p);await save("people",p);toast(p.name+": profile photo set");paintContent()}break}
    case"imgrm":{const m=S.imgs.find(x=>x.id===el.dataset.iid);if(m&&await ask("Remove this image? It will be deleted for good.","Remove")){S.imgs=S.imgs.filter(x=>x.id!==m.id);S.people.filter(p=>p.photoImg===m.id).forEach(p=>{delete p.photoImg;save("people",p)});await del("imgs",m.id);try{S.assets&&S.assets.delete&&S.assets.delete(m.aid)}catch(x){}paintContent()}break}
    case"reveal":{const rid=el.dataset.id||id;if(rid){S.reveal[rid]=true;S.expanded[rid]=true;paintContent()}break}
    case"unreveal":{const m=S.items.find(i=>i.id===el.dataset.id);if(m){delete S.reveal[m.id];delete S.expanded[m.id];paintContent()}break}
    case"trtoggle":if(it){S.showTr[id]=!S.showTr[id];paintContent()}break;
    case"trclear":if(it&&await ask("Remove the transcript from this meeting?","Remove")){delete it.transcript;delete it.trSig;delete it.trCount;await saveItem(it)}break;
    case"trpaste":S.trPaste=el.dataset.id;paintContent();break;
    case"trsave":{const ta=document.getElementById("trta"),m=S.items.find(i=>i.id===el.dataset.id);if(m&&ta&&ta.value.trim()){m.transcript=cleanTr(ta.value);m.trSig=null;S.trPaste=null;await saveItem(m);extractActions(m,{force:1})}break}
    case"trextract":if(it)extractActions(it,{force:1,reuse:1});break;
    case"trsum":if(it)summarizeMeeting(it,it.sumFmt||"para");break;
    case"summenu":S.sumMenu=S.sumMenu===id?null:id;paintContent();break;
    case"sumgen":S.sumMenu=null;if(it)summarizeMeeting(it,el.dataset.fmt);break;
    case"trevernote":if(it)openEvFind(it.id);break;
    case"evmuse":{const ev=S.items.find(i=>i.id===S.evmFor);if(!ev)break;const nid=el.dataset.nid,tt=el.dataset.t;closeModal();toast("Reading note…",8000);
      try{const x=await evNoteText(nid);if(!x||x.length<20){toast("That note looks empty");break}
        ev.transcript=cleanTr(x);ev.tlink="evernote://view-note/"+nid;ev.tname="Evernote: "+tt;ev.trSig=null;await saveItem(ev);await extractActions(ev,{force:1})}catch(e){toast("Evernote read failed: "+(e.code||e.message))}break}
    case"sens":{const m=S.items.find(i=>i.id===el.dataset.id);if(m)await setSensitive(m,!m.sensitive,"");break}
    case"lognow":{const m=S.items.find(i=>i.id===el.dataset.id);if(m){m.loggedAt=localIso();m.logged=m.loggedAt.slice(0,10);await saveItem(m)}break}
    case"sphadd":S.addIn=(S.addIn==="sph|"+el.dataset.s+"|"+el.dataset.k)?null:"sph|"+el.dataset.s+"|"+el.dataset.k;paintContent();break;
    case"cusave":{const p=S.people.find(x=>x.id===el.dataset.id);if(p){const v=i=>document.getElementById(i).value.trim();{const f=v("cu_first"),l=v("cu_last");p.first=f;p.last=l;if(f||l)p.name=[f,l].filter(Boolean).join(" ");p.preferred=v("cu_pref")}p.nick=v("cu_nick");p.rels=relVals("cu_rel");p.rel=p.rels.join(", ");p.ptype=ptVals("cu_type");p.ptypeAuto=false;p.reviewed=true;p.context=v("cu_ctx");p.company=v("cu_co");{const oid=await ensureOrg(p.company);p.org=oid||null;if(oid)p.company=S.orgs.find(z=>z.id===oid).name}p.role=v("cu_role");reconcileCurrent(p);p.email=v("cu_email");nicksOf(p).forEach(nk=>{if(nk!==pFirst(p))p.akas=[...new Set([...(p.akas||[]),nk])]});upsertLocal("people",p);await save("people",p);sweepStat("pc","acted");toast("Confirmed "+p.name);(S.cuStack=S.cuStack||[]).push(p.id);S.cuCur=null;paintContent()}break}
    case"whyco":whyCo(el.dataset.a,el.dataset.b);break;
    case"whyit":whyIt(el.dataset.id,el.dataset.a);break;
    case"whyun":{const i=S.items.find(x=>x.id===el.dataset.id);if(i){i.people=(i.people||[]).filter(x=>x!==el.dataset.p);await saveItem(i);toast("Removed "+fname(el.dataset.p)+" from that entry");const a=el.dataset.a,b=el.dataset.b;if(b)whyCo(a,b);else whyIt(i.id,a);paintContent()}break}
    case"whygo":{closeModal();location.hash="#day:"+el.dataset.id;break}
    case"mclose":closeModal();break;
    case"cuuse":{const t=document.getElementById("cu_ctx");if(t)t.value=el.dataset.v;break}
    case"orggroup":openOrgGroup(el.dataset.id||S.arg);break;
    case"cuskip":S.cuSkip=[...(S.cuSkip||[]),el.dataset.id];(S.cuStack=S.cuStack||[]).push(el.dataset.id);S.cuCur=null;paintContent();break;
    case"cuback":{const b=(S.cuStack||[]).pop();if(b){S.cuSkip=(S.cuSkip||[]).filter(x=>x!==b);S.cuCur=b}paintContent();break}
    case"curesetskip":S.cuSkip=[];S.cuTotal=0;paintContent();break;
    case"mergeinto2":openMergeInto(el.dataset.id);break;
    case"cuarch":{const p=S.people.find(x=>x.id===el.dataset.id);if(p&&await ask("Archive "+p.name+"? "+ARCH_MSG,"Archive"))await archiveEnt("people",p);break}
    case"collapse":if(S.sel===id)closeInsp();else{S.expanded[id]=false;paintContent()}break;
    case"moretxt":S.moreOpen[id]=!S.moreOpen[id];paintContent();break;
    case"delitem":if(it)await archiveItem(it);break;
    case"setf":if(it){const f=el.dataset.f,v=el.dataset.v;if(f==="star"){it.star=v==="1";prioNudge(it)}else if(f==="kind"){await convertItems([it],v);break}else if(f==="list"){setList(it,v)}else if(f==="status"){it.status=v;it.doneAt=v==="done"?localIso():null}else if(f==="sub")it.sub=v||"event";else if(f==="etype"){it.etype=v;it.etypeAuto=false;delete it.etypeAI}else if(f==="main"){it.main=v==="1";it.mainGuess=false;if(it.main)delete it.mainNo}else if(f==="whose"){setWhose(it,v)}await saveItem(it)}break;
    case"togwhose":if(it){setWhose(it,whoseOf(it)==="other"?"mine":"other");await saveItem(it)}else if(id&&id.startsWith("p:")){const pr=S.props.find(x=>x.id===id.slice(2));if(pr&&pr.item){setWhose(pr.item,whoseOf({...pr.item,id})==="other"?"mine":"other");await save("props",pr);render()}}break;
    case"evfset":setEvf(el.dataset.k,el.dataset.v);break;
    case"duebtn":if(it){const v=el.dataset.v,t=today();
      /* a day, or within a week or month (src/dates.ts) */
      if(v==="week"||v==="next")setDue(it,"week",DT.periodFrom("week",t,v==="next"?1:0));
      else if(v==="month"||v==="nextm")setDue(it,"month",DT.periodFrom("month",t,v==="nextm"?1:0));
      else setDue(it,"day",v==="today"?t:v==="tomorrow"?addDays(t,1):v==="nextmon"?nextMon():null);
      await saveItem(it)}break;
    case"capset":{openModal(`<h3 style="margin-top:0">Capture</h3><label class="row" style="gap:var(--s2)"><input type="checkbox" id="cs_f" ${capFmtOn()?"checked":""}> Format and light edit everything I capture</label><label class="row" style="gap:var(--s2)"><input type="checkbox" id="cs_e" ${capEnterOn()?"checked":""}> Enter saves a capture</label><p class="mute dsm">Every capture gets short paragraphs, bullets and lists, plus light fixes to grammar and spelling. Your exact words are always kept (the capture record and a copy on the note). With Enter off, Enter adds a new line and ⌘↩ or Ctrl+↩ saves.</p>
      <label style="display:flex;flex-direction:column;gap:var(--s1);margin-top:var(--s3)"><b>After the AI reads a capture</b><select id="cs_r2">${CAP_MODES.map(([v,l])=>`<option value="${v}" ${capMode()===v?"selected":""}>${l}</option>`).join("")}</select></label>
      <p class="mute dsm">Everything it found (events, tasks, notes, new people and organizations) is shown in one card. “Add single items” adds a capture that gave exactly one thing; “Add what’s certain” adds things the AI is ${Math.round(CAP_SURE*100)}% or more sure of and leaves the rest on the card. A new person or organization always waits for you. You can also change this on the card itself.</p>
      <label style="display:flex;flex-direction:column;gap:var(--s1);margin-top:var(--s3)"><b>When I choose the type myself (Task, Event, Note)</b><select id="cs_d"><option value="confident" ${directOn()?"selected":""}>Add it straight away, with Undo</option><option value="never" ${directOn()?"":"selected"}>Send it to the Inbox</option></select></label>
      <p class="mute dsm">Email, meeting transcripts and imports always go to the Inbox until you have confirmed a few unchanged. Changing, dismissing or undoing makes the app ask more for that kind of thing.</p>
      ${(()=>{const L=Object.entries((S.trust&&S.trust.learn)||{}).filter(([,v])=>v.ok||v.edit||v.no||v.undo).sort((a,b)=>(b[1].ok+b[1].edit+b[1].no)-(a[1].ok+a[1].edit+a[1].no)).slice(0,6);
        return L.length?`<p class="mute dsm" style="margin-bottom:var(--s1)">What it has learned:</p><ul class="mute dsm" style="margin-top:0">${L.map(([k,v])=>`<li>${esc(engKeyLabel(k))}: ${v.th>=1?"always asks":"added when at least "+Math.round(v.th*100)+"% sure"} (${v.ok} confirmed as is, ${v.edit+v.no+v.undo} changed, dismissed or undone)</li>`).join("")}</ul><p><button class="lnk" id="cs_r">Start Learning Again</button></p>`:""})()}
      ${(()=>{const n=journalLoose().length;return n?`<p class="row" style="gap:var(--s2)"><span class="mute dsm" style="flex:1">${n} older long ${n===1?"capture is":"captures are"} not in the Journal collection yet.</span><button id="cs_j">Add ${n===1?"It":"Them"}</button></p>`:""})()}<div class="row"><span class="sp"></span><button class="pri" id="cs_ok">Done</button></div>`);g("cs_f").onchange=()=>{S.maint.capFmt=g("cs_f").checked;saveMaint()};g("cs_e").onchange=()=>{S.maint.capEnter=g("cs_e").checked;saveMaint()};
      g("cs_d").onchange=()=>{S.maint.directAdd=g("cs_d").value;saveMaint()};g("cs_r2").onchange=()=>{S.maint.capReview=g("cs_r2").value;saveMaint()};if(g("cs_r"))g("cs_r").onclick=async()=>{S.trust.learn={};await saveTrust();closeModal();toast("It will start learning again from what you do.")};if(g("cs_j"))g("cs_j").onclick=async()=>{const L=journalLoose(),jc=await ensureEntity("colls","Journal");for(const it of L){it.colls=[...(it.colls||[]),jc];await saveItem(it)}closeModal();toastUndo("Added "+L.length+" to Journal.",async()=>{for(const it of L){it.colls=(it.colls||[]).filter(x=>x!==jc);await saveItem(it)}})};g("cs_ok").onclick=closeModal;break}
    case"resync":resyncFromNote(el.dataset.id||id);break;
    case"procnote":processNote(el.dataset.id||id);break;
    case"unlink2":{const cur=S.items.find(i=>i.id===S.arg);if(cur&&it&&it.id!==cur.id&&await ask("Unlink “"+shortOf(it).slice(0,50)+"” from “"+shortOf(cur).slice(0,50)+"”? Both stay; only the link is removed.","Unlink")){for(const[a,b]of[[cur,it],[it,cur]]){a.events=(a.events||[]).filter(y=>y!==b.id);a.related=(a.related||[]).filter(y=>y!==b.id);await saveItem(a)}toast("Unlinked.")}break}
    case"rment":if(it){const e=el.dataset.ent,x=el.dataset.eid;if(e==="link")it.links=(it.links||[]).filter((_,n)=>n!==+x);else{const f=e==="person"?"people":e==="event"?"events":e==="rel"?"related":"colls";it[f]=(it[f]||[]).filter(y=>y!==x)}await saveItem(it)}break;
    case"ptfilt":S.pf=S.pf||{};S.pf.ptype=el.dataset.v;paintContent();break;
    case"ptog":el.classList.toggle("on");break;
    case"pdir":S.pf=S.pf||{};S.pf.dir=S.pf.dir<0?1:-1;paintContent();break;
    case"imdir":S.imf=S.imf||{};S.imf.rev=!S.imf.rev;paintContent();break;
    case"cfdir":S.cf=S.cf||{};S.cf.rev=!S.cf.rev;paintContent();break;
    case"cpdir":S.capf=S.capf||{};S.capf.rev=!S.capf.rev;paintContent();break;
    case"cpv":S.capf=S.capf||{};S.capf.view=el.dataset.v;paintContent();break;
    case"setthumb":{const it2=S.items.find(i=>i.id===el.dataset.id);if(it2){it2.thumb=el.dataset.iid;await saveItem(it2);paintContent()}break}
    case"mq":{e.stopPropagation();const d=el.dataset.d,k=el.dataset.k;const t=await askText("New "+k+" on "+shortDate(d)+":","");if(t){if(S.db)await captureToInbox(t,d,undefined,false,k);else await addQuick(t,d,undefined,k)}break}
    case"evai":aiTypes();break;
    case"pmode":S.pf=S.pf||{};S.pf.mode=el.dataset.v;paintContent();break;
    case"mig":if(it)openMigrate(it);break;
    case"drop":if(it){it.status="dropped";it.droppedOn=today();await saveItem(it)}break;
    case"stale":S.filt["list-tasks"]={carried:"3+ times"};S.tabs["list-tasks"]="Open";location.hash="#list:tasks";break;
    case"blksize":{const b=dash().blocks.find(x=>x.id===el.dataset.id);if(b){b.w=b.w===2?1:2;saveDash()}break}
    case"blkmin":{const b=dash().blocks.find(x=>x.id===el.dataset.id);if(b){b.min=!b.min;saveDash()}break}
    case"dashreset":{S._dash=null;PREF.set("bj_dash",null);dash();saveDash();break}
    case"tsort":S.tsortOpen=!S.tsortOpen;paintContent();break;
    case"attopen":S.attOpen=!S.attOpen;paintContent();break;
    case"dayview":{S.copen=S.copen||{};const st=S.copen.daily=S.copen.daily||{};st.v=!st.v;const pp=document.querySelector('.ctlp[data-vk="daily"]');if(pp)pp.classList.toggle("vopen",st.v);el.classList.toggle("on",st.v);el.setAttribute("aria-expanded",String(st.v));break}
    case"attoff":S.attOff=!S.attOff;try{localStorage.setItem("bj_attoff",S.attOff?"1":"0")}catch(e){}paintTop();paintContent();break;
    case"setup":setupDay(el.dataset.d||S.date);break;
    case"findmore":findMore(S.view,S.arg);break;
    case"backfill":openBackfill(S.date);break;
    case"docfile":pickDocumentFiles();break;
    case"docsum":{const d=itemById(el.dataset.id);if(!d||d.kind!=="document")break;const was=JSON.stringify({t:d.text,doc:d.doc});toast("Reading it…",20000);
      const r=await aiDocument(d);
      if(!r.summarized&&!r.titled){toast(r.why||"Nothing to add.",5000);break}
      toastUndo((r.titled?"Summarized and renamed.":"Summarized.")+(r.proposed?" People and tags to check are in the Inbox.":""),async()=>{const w=JSON.parse(was);d.text=w.t;d.doc=w.doc;await saveItem(d)});break}
    case"docread":{const d=itemById(el.dataset.id);if(!d||d.kind!=="document")break;const was=JSON.stringify({t:d.text,dt:d.detail,doc:d.doc});toast("Reading its text…",20000);
      const r=await readDocument(d);
      toastUndo(r.edited?"Left your edited text as it is. "+docSay(r):"Read again · "+docSay(r),async()=>{const w=JSON.parse(was);d.text=w.t;if(w.dt===undefined)delete d.detail;else d.detail=w.dt;if(w.doc===undefined)delete d.doc;else d.doc=w.doc;await saveItem(d)});break}
    case"newent":e.stopPropagation();if(el.dataset.k==="event")openNew("event");else openNewEntity(el.dataset.k);break;
    case"editent":startEdit(S.view,S.arg);break;
    case"edcancel":edCancel();break;
    case"eddone":await edDone();break;
    case"edshow":edSync();S.ed.open[el.dataset.k]=1;paintContent();{const k=el.dataset.k,f=g("ed_"+k)||document.querySelector('#edform [data-of="notes"]');if(f)f.focus()}break;
    case"edorgadd":edSync();S.ed.d.orgs.push({id:uid("po"),name:"",rel:"",role:"",start:"",end:"",notes:"",sp:"year",ep:"year"});paintContent();{const r=[...document.querySelectorAll("#edform .edorg")].pop();if(r)r.querySelector("input").focus()}break;
    case"edorgrm":edSync();S.ed.d.orgs.splice(+el.dataset.i,1);paintContent();break;
    case"entarch":await edArchive();break;
    case"selfme":{const p=S.people.find(x=>x.id===S.arg);if(p){p.isSelf=!p.isSelf;upsertLocal("people",p);await save("people",p);toast(p.isSelf?"Marked as you: skipped in review and never tagged automatically.":"No longer marked as you.");render()}break}
    case"sweep":sweepCollection(S.arg);break;
    case"itab":S.inboxTab=el.dataset.v;S.inboxSel={};S.snzFor=null;paintContent();break;
    case"psnz":{const pid=el.closest("[data-pid]").dataset.pid;S.snzFor=S.snzFor===pid?null:pid;paintContent();break}
    case"ppadd":{const inp=el.closest(".pw").querySelector("input"),box=el.closest("#pe_ppl,#pe_cl"),k=el.dataset.k==="colls"?"colls":"people";closePick();const n=el.dataset.n;
      if(box){const key=k==="colls"?"peColls":"peNames";S[key]=[...new Set([...(S[key]||[]),n])];box.querySelector(".ppc").innerHTML=ppChips(S[key],true,k);inp.value="";inp.focus();break}
      const c=el.closest("[data-pid]")||inp.closest("[data-pid]"),pr=c&&S.props.find(x=>x.id===c.dataset.pid),f=k==="colls"?"tagColls":"tagPeople";if(pr){pr[f]=[...new Set([...(pr[f]||[]),n])];await save("props",pr);paintContent()}break}
    case"ppdel":{const box=el.closest("#pe_ppl,#pe_cl"),i=+el.dataset.i,k=el.dataset.k==="colls"?"colls":"people";
      if(box){const key=k==="colls"?"peColls":"peNames";S[key]=(S[key]||[]).filter((_,j)=>j!==i);box.querySelector(".ppc").innerHTML=ppChips(S[key],true,k);break}
      const pr=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid),f=k==="colls"?"tagColls":"tagPeople";if(pr){pr[f]=(pr[f]||[]).filter((_,j)=>j!==i);await save("props",pr);paintContent()}break}
    case"psnzgo":{const pid=el.closest("[data-pid]").dataset.pid,p=S.props.find(x=>x.id===pid);if(p){const v=el.dataset.v,to=v==="tom"?addDays(today(),1):v==="mon"?nextMon():addDays(today(),7);p.status="snoozed";p.snoozeUntil=to;await save("props",p);S.snzFor=null;toast("Snoozed until "+shortDate(to));render()}break}
    case"prest":{const pid=el.closest("[data-pid]").dataset.pid,p=S.props.find(x=>x.id===pid);if(p){p.status="pending";delete p.snoozeUntil;await save("props",p);render()}break}
    case"isweep":runSweep();break;
    case'wr':if(it)await wrApply(it,el.dataset.v);break;
    case"chipfu":e.stopPropagation();if(it){if(document.getElementById("durm"))closeDurMenu();else wrMore(it,el,"fu")}break;
    case'wrmore':e.stopPropagation();if(it){if(document.getElementById("durm"))closeDurMenu();else wrMore(it,el,el.dataset.step)}break;
    case'attt':S.attOpen=!S.attOpen;paintContent();break;
    case'wrdone':{S.lastWeekly={at:Date.now()};try{await S.db.doc('meta/weekly').set(S.lastWeekly)}catch(x){}toast('Weekly review done');render();break}
    case'wrahead':S.range='next';location.hash='#day:'+today();break;
    case"ibulk":inboxBulk(el.dataset.v);break;
    case"pacc":acceptProp(el.closest("[data-pid]").dataset.pid);break;
    case"pdet":{const pid=el.closest("[data-pid]").dataset.pid;S.pOpen=S.pOpen===pid?null:pid;paintContent();break}
    case"pset":{const p=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid);if(p&&p.item){const f=el.dataset.f,v=el.dataset.v;if(v)p.item[f]=v;else delete p.item[f];if(f==="date"&&v)p.date=v;if(f==="due"){delete p.dueGuess;delete p.item.dueKind;delete p.item.monthly}p.edited=true;await save("props",p);paintContent()}break}
    case"pdone":{const pid=el.closest("[data-pid]").dataset.pid;await acceptProp(pid,true);const p=S.props.find(x=>x.id===pid),x=p&&itemById(p.createdId);
      if(x&&x.kind==="task"){x.status="done";x.doneAt=localIso();await saveItem(x);toastUndo("Logged as done: “"+String(x.text).slice(0,40)+"”.",async()=>{x.status="open";delete x.doneAt;await saveItem(x);render()})}render();break}
    case"pmerge":{const p=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid);if(p&&p.item)openPropMerge(p);break}
    case"prejr":{const pid=el.closest("[data-pid]").dataset.pid,p=S.props.find(x=>x.id===pid);if(p){p.dismissReason=el.dataset.v;await rejectProp(pid);toast("Dismissed: "+((PDISMISS.find(r=>r[0]===el.dataset.v)||[])[1]||"").toLowerCase()+". The AI learns from it.")}break}
    case"ibxg":{const s=ibxShut(),gname=el.dataset.g;if(s.has(gname))s.delete(gname);else s.add(gname);localStorage.setItem("bj_ibx_shut",JSON.stringify([...s]));paintContent();break}
    case"prej":rejectProp(el.closest("[data-pid]").dataset.pid);break;
    case"pedit":editProp(el.closest("[data-pid]").dataset.pid);break;
    case"acceptall":acceptAll();break;
    case"rejectall":for(const p of S.props.filter(p=>p.status==="pending"))await rejectProp(p.id,1);toast("Rejected");render();break;
    case"exportview":openExportView();break;case"exvmd":case"exvdl":case"exvcsv":await exportViewDo(act);break;
    case"exportmd":exportMd();break;case"exportzip":exportZip(true);break;case"exportzipt":exportZip(false);break;case"exportjson":exportJson();break;case"snap":snapshot();break;
    case"evsearch":evSearch();break;case"evpull":evPull(el.dataset.nid,el.dataset.t);break;
    case"qadd":{const i=el.closest(".quick").querySelector(".qa");const v=i.value,k=i.dataset.kind,hint=qaTakeHint(i);i.value="";if(k)S.addIn=null;if(v.trim()&&S.db)captureToInbox(v.trim(),S.view==="daily"?S.date:today(),i.dataset.sphere||undefined,false,k||undefined,undefined,hint);else addQuick(v,undefined,undefined,k||undefined,hint);break}
    case"capfix":{const b=el.closest("[data-cap]"),i=b.querySelector(".capfix");const v=i.value;i.value="";S.capFixOpen=null;reviseCapture(b.dataset.cap,v||"");break}
    case"capfixopen":{const id=el.closest("[data-cap]").dataset.cap;S.capFixOpen=id;paintContent();setTimeout(()=>{const i=document.querySelector(`[data-cap="${CSS.escape(id)}"] .capfix`);if(i)i.focus()},0);break}
    case"capfixclose":S.capFixOpen=null;paintContent();break;
    case"psim":{const pid=el.closest("[data-pid]").dataset.pid,pr=S.props.find(x=>x.id===pid);if(!pr)break;const ex=S.items.find(i=>i.id===(pr.similar||[])[0]),m=el.dataset.m;
      if(m==="no"||!ex){pr.similar=[];await save("props",pr);render();break}
      if(m==="merge"){const add=(pr.item.detail||"").trim()||(ex.kind==="note"?pr.item.text:"");if(add&&!(ex.detail||"").includes(add))ex.detail=(ex.detail?ex.detail+"\n\n":"")+add;
        for(const n of pr.tagPeople||[]){const id=await ensureEntity("people",n);ex.people=[...new Set([...(ex.people||[]),id])]}
        await saveItem(ex);pr.status="accepted";pr.accepted=Date.now();pr.mergedInto=ex.id;await save("props",pr);toast("Merged into the existing "+ex.kind+".");render();break}
      await acceptProp(pid,1);const ni=S.items.find(i=>i.id===pr.createdId);if(ni){ni.related=[...new Set([...(ni.related||[]),ex.id])];ex.related=[...new Set([...(ex.related||[]),ni.id])];await saveItem(ni);await saveItem(ex)}toast("Added and linked.");render();break}
    case"capmic":{const b=el.closest("[data-cap]"),inp=b.querySelector(".capfix");if(!S.dict||!inp)break;if(S.capUi&&S.capUi.rec&&S.capUi.ta===inp){S.dict.stop();break}S.capUi={rec:false,dictated:false,ta:inp};inp.focus();S.dict.start().catch(()=>toast("Couldn't start dictation."));break}
    case"fileadd":{const i=el.parentNode.querySelector('input[data-act="filepick"]');if(i)i.click();break}
    case"linkadd":{const url=await askText("Link to the file (Google Drive, Evernote, or any web address):","https://");if(!url)break;const f=fileFromLink(url);if(!f){toast("That doesn't look like a web address.");break}
      if(el.dataset.cap){const cp=(S.caps||[]).find(k=>k.id===el.dataset.cap);if(cp){cp.files=[...(cp.files||[]),f];await save("caps",cp);render()}}
      else if(it){it.files=[...(it.files||[]),f];await saveItem(it)}break}
    case"doclink":{const d=itemById(el.dataset.id);if(!d)break;const DD=window.tabulaDocuments,url=await askText("Link to the document (Google Doc, Drive file or any web page):",DD.docUrl(d)||"https://");if(!url)break;
      const p=DD.parseLink(url);if(!p){toast("That doesn't look like a web address.");break}
      const was=d.doc?JSON.parse(JSON.stringify(d.doc)):undefined;d.doc={...(d.doc||{}),provider:p.provider,url:p.url,label:p.label,textStatus:(d.doc&&d.doc.textStatus)||"none"};if(p.fileId)d.doc.fileId=p.fileId;else delete d.doc.fileId;
      await saveItem(d);toastUndo("Link changed.",async()=>{if(was)d.doc=was;else delete d.doc;await saveItem(d)});break}
    case"filerm":{const fid=el.dataset.fid;if(el.dataset.cap){const cp=(S.caps||[]).find(k=>k.id===el.dataset.cap);if(cp){cp.files=(cp.files||[]).filter(x=>x.id!==fid);await save("caps",cp);render()}}
      else if(it){it.files=(it.files||[]).filter(x=>x.id!==fid);await saveItem(it)}break}
    case"pign":{await ignorePerson(el.dataset.n);toast(el.dataset.n+" won't be suggested again. Undo in Data, Not tracked.",5000);render();break}
    case"prejign":{const pr=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid);if(pr&&pr.item){await ignoreItem(pr.item);pr.dismissReason="never";await rejectProp(pr.id,1)}toast("Dismissed. It won't be suggested again. Undo in Data, Not tracked.",5000);render();break}
    case"unigni":{delete S.ign.items[el.dataset.k];await saveIgn();render();break}
    case"unigno":{delete S.ign.orgs[el.dataset.k];await saveIgn();render();break}
    case"unignw":{delete(S.ign.words||{})[el.dataset.k];await saveIgn();render();break}
    case"orgign":{const o=S.orgs.find(x=>x.id===(el.dataset.id||S.arg));if(o&&await ask("Stop tracking "+o.name+"? The organization record is removed and people keep its name as plain text.","Don't track")){for(const pp of S.people.filter(x=>x.org===o.id)){pp.org=null;await save("people",pp)}await ignoreOrg(o.name);S.orgs=S.orgs.filter(x=>x.id!==o.id);await del("orgs",o.id);location.hash="#people"}break}
    case"swon":{const d=SWEEP_IDEAS.find(x=>x.id===el.dataset.id);if(d){S.maint.custom.push({id:d.id,title:d.title,why:d.why,filter:d.filter});registerCustomSweeps();await saveMaint()}render();break}
    case"swno":{S.maint.declined[el.dataset.id]=Date.now();await saveMaint();render();break}
    case"swretire":{sweepCfg(el.dataset.id).state="retired";await saveMaint();toast("Retired. You can restore it here any time.");render();break}
    case"swrestore":{const c=sweepCfg(el.dataset.id);c.state="active";c.ignored=0;c.dismissed=0;await saveMaint();render();break}
    case"swkeep":{const c=sweepCfg(el.dataset.id);c.ignored=0;c.dismissed=0;S.maint.declined["retire|"+el.dataset.id]=Date.now();await saveMaint();render();break}
    case"swdel":{if(await ask("Delete this sweep?","Delete")){S.maint.custom=S.maint.custom.filter(x=>x.id!==el.dataset.id);registerCustomSweeps();await saveMaint();render()}break}
    case"swnew":{const t=(g("sw_t").value||"").trim();if(!t){toast("Give the sweep a name.");break}const f={kind:g("sw_k").value};const a=+g("sw_a").value;if(a)f.olderDays=a;if(g("sw_p").checked)f.noPeople=true;if(g("sw_c").checked)f.noColl=true;S.maint.custom.push({id:"u"+Date.now().toString(36),title:t,why:"A sweep you set up.",filter:f});registerCustomSweeps();await saveMaint();render();break}
    case"gundo":undoGAuto(el.dataset.id);break;
    case"glook":openGLook(el.dataset.id);break;
    case"phsort":{photoReview(photosToSort().map(phEntry),false);break}
    case"phimport":{importFromPhotos();break}
    case"fwdcopy":{const a=window.tabulaInbound&&S.gs?window.tabulaInbound.captureAddress(S.gs.email):"";try{await navigator.clipboard.writeText(a);toast("Copied "+a+".")}catch(e){toast("Couldn't copy. The address is "+a+".",8000)}break}
    case"gconnect":{try{await window.tabulaGoogle.connect()}catch(e){toast("Couldn't start Google sign-in.")}break}
    case"gdisc":{if(await ask("Disconnect Google? Nothing in Second Thoughts changes.","Disconnect")){try{await window.tabulaGoogle.disconnect();S.gs={connected:false};render()}catch(e){toast("Couldn't disconnect.")}}break}
    case"unign":{await unignorePerson(el.dataset.k);render();break}
    case"cuign":{const pp=S.people.find(x=>x.id===el.dataset.id);if(pp&&await ask("Stop tracking "+pp.name+"? They are hidden from review and from people lists. Their tags on items stay.","Don't track")){pp.ignored=true;pp.reviewed=true;await save("people",pp);await ignorePerson(pp.name);S.cuCur=null;render()}break}
    case"pevno":{const pr=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid);if(pr){delete pr.linkEvents;delete pr.eventOffer;await save("props",pr);render()}break}
    case"pevnew":{const pr=S.props.find(x=>x.id===el.closest("[data-pid]").dataset.pid);if(!pr||!pr.eventOffer)break;const t0=pr.eventOffer.title;
      openModal(`<h3 style="margin-top:0">Create the event too</h3><div class="f"><label>Event</label><input id="ne_t" value="${esc(t0)}"><label>Day</label><input type="date" id="ne_d" value="${esc(pr.item.date||today())}"><label>Time</label><input id="ne_tm" placeholder="e.g. 7:00 PM (optional)"><label>Where</label><input id="ne_w" placeholder="optional"><label>Notes</label><textarea id="ne_n" style="min-height:50px" placeholder="Who was there, what it was (optional)"></textarea></div><div class="row"><button class="pri" id="ne_ok">Create and Link</button><button id="ne_c">Cancel</button></div>`);
      g("ne_c").onclick=closeModal;g("ne_ok").onclick=async()=>{const t=g("ne_t").value.trim();if(!t)return;const ev={id:uid("i"),kind:"event",text:t,date:g("ne_d").value||today(),sphere:pr.item.sphere||DEFAULT_SPHERE,people:[],events:[],related:[],colls:[],created:Date.now(),history:[],src:{name:"Quick add"}};
        if(g("ne_tm").value.trim())ev.time=g("ne_tm").value.trim();const w=g("ne_w").value.trim(),n=g("ne_n").value.trim();if(w||n)ev.detail=[w?"Where: "+w:"",n].filter(Boolean).join("\n\n");ev.etype=guessEtype(ev);ev.etypeAuto=true;
        await saveItem(ev);pr.linkEvents=[ev.id];delete pr.eventOffer;await save("props",pr);closeModal();toast("Event created. It will be linked to the task when you confirm.");render()};break}
    case"capacc":acceptCapture(el.closest("[data-cap]").dataset.cap);break;
    case"addin":S.addIn=S.addIn===el.dataset.k?null:el.dataset.k;paintContent();break;
    case"newitem":newSpec().go();break;
    case"ask":openAsk();break;
    case"askundo":{const A=window.tabulaAssistant;if(!A)break;const l=await A.undo(window.tabulaBridge);toast(l?"Undone: "+l:"Nothing to undo.");el.remove();break}
    case"asstset":openAsstSettings();break;
    case"trashrestore":{if(!S.trash)break;try{const d=await S.trash.restore(el.dataset.c,el.dataset.id);if(d&&Array.isArray(S[el.dataset.c])){upsertLocal(el.dataset.c,{id:el.dataset.id,...d});if(el.dataset.c==="items")S._m=null}toast("Restored.");paintContent()}catch(e){toast("Couldn't restore it.")}break}
    case"daysheet":openDaySheet();break;
    case"swipes":{try{localStorage.setItem("bj_swipe",swipesOn()?"off":"on")}catch(_){}toast(swipesOn()?"Swipe actions are on.":"Swipe actions are off on this device.");paintTop();break}
    case"drafts":{if(S.capDraft&&S.capLeave)S.capLeave();openDrafts();break}
    case"recentcaps":{if(S.capDraft&&S.capLeave)S.capLeave();closeModal();location.hash="#captures";break}
    case"opencap":S.capCard=null;openCapCard(el.dataset.id);break;
    case"theme":{const A=window.tabulaAppearance;if(A)A.open();break}
    case"cal":{const v=el.dataset.v,td=today(),base=S.view==="daily"?S.date:S.view==="month"?(S.arg||monthOf(td))+"-01":S.view==="year"?(S.arg||td.slice(0,4))+"-01-01":td;
      if(v==="day"||v==="week"){S.range=v;if(S.view==="daily"){paintContent();paintTop()}else location.hash="#day:"+(base.slice(0,S.view==="month"?7:4)===td.slice(0,S.view==="month"?7:4)?td:base)}
      else if(v==="month")location.hash="#month:"+monthOf(base);else location.hash="#year:"+base.slice(0,4);break}
    case"sbtag":{e.preventDefault();tgFilterTasks(el.dataset.id);break}
    case"sphere":{e.preventDefault();const k="list-tasks",cur=(S.filt[k]||{}).sphere,sp=el.dataset.sp;S.filt[k]={...(S.filt[k]||{}),sphere:cur===sp&&S.view==="list"&&S.arg==="tasks"?"":sp};S.tabs[k]=S.tabs[k]||"Open";if(location.hash==="#list:tasks")route();else location.hash="#list:tasks";break}
    case"imenu":{const m=el.parentNode.querySelector(".imenu");if(m){const was=m.classList.contains("open");document.querySelectorAll(".imenu.open").forEach(x=>x.classList.remove("open"));if(!was){m.classList.add("open");
      /* a long menu (the selection bar's More) scrolls inside the window instead of running off it */
      m.style.maxHeight="";m.style.overflowY="";const r=m.getBoundingClientRect();if(r.bottom>innerHeight-8){m.style.maxHeight=Math.max(160,innerHeight-r.top-12)+"px";m.style.overflowY="auto"}}}break}
    case"inspclose":closeInsp();break;
    case"panelclose":closePanel();break;
    case"pp":togglePP();break;
    case"openfull":if(el.dataset.id)openFull(el.dataset.id);break;
    case"smenu":{const m=document.getElementById("smenu");if(m){m.classList.toggle("open");S.smenuOpen=m.classList.contains("open");el.setAttribute("aria-expanded",String(S.smenuOpen))}break}
    case"density":{const A=window.tabulaAppearance;if(A){const k=densKey(),v=el.dataset.v==="toggle"?(dens()==="compact"?"comfy":"compact"):el.dataset.v;A.setDensity(k,v)}paintTop();break}
    case"back":history.back();break;case"fwd":history.forward();break;
    case"burger":if(window.innerWidth<=860)document.getElementById("side").classList.toggle("open");else{document.body.classList.toggle("sbc");try{localStorage.setItem("bj-sbc",document.body.classList.contains("sbc")?"1":"")}catch(x){}}break;
    case"coll":S.collapsed[el.dataset.k]=!S.collapsed[el.dataset.k];paintSide();break;
    case"fields":openFields();break;case"more":openMore(key);break;
    case"saveview":openSaveView();break;
    case"delview":{e.preventDefault();e.stopPropagation();const gone=S.views.find(v=>v.id===id);await del("views",id);S.views=S.views.filter(v=>v.id!==id);render();
      if(gone)toastUndo(gone.pin?"Unpinned.":"“"+gone.name+"” removed from Views.",async()=>{upsertLocal("views",gone);await save("views",gone);render()});break}
    case"pin":{e.preventDefault();e.stopPropagation();document.querySelectorAll(".imenu.open,#mmenu.open").forEach(x=>x.classList.remove("open"));await pinMany([[el.dataset.k,el.dataset.id]]);break}
    case"newview":{e.preventDefault();e.stopPropagation();const k="list-all";(S.copen[k]=S.copen[k]||{}).f=true;if(!S.adv[k]||!S.adv[k].c.length)S.adv[k]={m:"all",c:[{f:"text",o:"has",v:""}]};
      closeDrawer();if(location.hash==="#list:all")paintContent();else location.hash="#list:all";break}
    case"advadd":{const A=S.adv[key]=S.adv[key]||{m:"all",c:[]};A.c.push({f:"text",o:"has",v:""});paintContent();break}
    case"advdel":{const A=S.adv[key];if(A){A.c.splice(+el.dataset.i,1);paintContent()}break}
  }
});
/* ---------- modal ---------- */
function closeDrawer(){const sd=document.getElementById("side");if(sd)sd.classList.remove("open");const sm=document.getElementById("smenu");if(sm)sm.classList.remove("open");S.smenuOpen=false}
function openModal(html,wide){closeDrawer();const b=document.getElementById("mbox");b.onclick=null;b.onchange=null;b.onkeydown=null;b.classList.remove("capbox","askbox","ccbox");b.innerHTML=html;b.classList.toggle("wide",!!wide);document.getElementById("modal").classList.add("on")}
function closeModal(){if(!document.getElementById("modal").classList.contains("on")&&S.panel){closePanel();return}if(S.capUi&&S.capUi.rec&&S.dict){try{S.dict.stop()}catch(_){}}if(S.capDraft){const d=S.capDraft;S.capDraft=null;const t=g("cap_t");if(t)d.text=t.value;if(String(d.text||"").trim())draftSave(d)}document.getElementById("modal").classList.remove("on");if(S.pvCancel){const f=S.pvCancel;S.pvCancel=null;f()}}
document.getElementById("modal").addEventListener("mousedown",e=>{if(e.target.id==="modal")closeModal()});
function sphereOpts(sel){return SPHERES.map(s=>`<option ${s===sel?"selected":""}>${esc(s)}</option>`).join("")}
function multiSel(arr,sel,id){return`<select multiple id="${id}" size="4" style="min-width:200px">${arr.map(x=>`<option value="${esc(x.id)}" ${(sel||[]).includes(x.id)?"selected":""}>${esc(x.name)}</option>`).join("")}</select>`}
const g=id=>document.getElementById(id);
function newSpec(){const v=S.view,a=S.arg;
  if(v==="list"&&a==="notes")return{label:"+ New note",go:()=>openNew("note")};
  if(v==="list"&&a==="documents")return{label:"+ New document",go:()=>openNewDocument()};
  if(v==="list")return{label:"+ New task",go:()=>openNew("task")};
  if(v==="events")return{label:"+ New event",go:()=>openNew("event")};
  if(v==="people")return{label:"+ New person",go:()=>openNewEntity("person")};
  if(v==="colls")return{label:"+ New collection",go:()=>openNewEntity("coll")};
  if(v==="tags")return{label:"+ New tag",go:()=>openNewTag()};
  if(v==="images")return{label:"+ Add images",go:()=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.multiple=true;i.onchange=async()=>{for(const f of i.files)await addImage(f,"",{});paintContent()};i.click()}};
  if(v==="month"){const ym=a||monthOf(today());return{label:"+ New",go:()=>openNew(undefined,ym===monthOf(today())?today():ym+"-01")}}
  return{label:"+ New",go:()=>openNew()}}
/* the phone's day sheet: what the Show row and the Day/Week/Month/Year control do on a desktop */
function openDaySheet(){
  const d=S.view==="daily"?S.date:today();
  openModal(`<h3 style="margin:0 0 var(--s3)">Go to</h3>
  <div class="dsheet">${calSeg()}
  ${S.view==="daily"?`<div class="seg"><button data-act="showrange" data-v="day" class="${S.range==="day"?"on":""}">Today</button><button data-act="showrange" data-v="week" class="${S.range==="week"?"on":""}">This Week</button><button data-act="showrange" data-v="next" class="${S.range==="next"?"on":""}">Next Week</button></div>
  <div class="row"><span class="seg"><button data-act="day" data-n="-1" aria-label="Previous day">${ic("back")}</button><button data-act="day" data-n="1" aria-label="Next day">${ic("fwd")}</button></span><input type="date" value="${esc(d)}" data-act="pickday" aria-label="Go to a date"></div>
  <p class="mute dsm">Week ${weekNo(d)} · <a href="#month:${esc(d.slice(0,7))}">${esc(MONTHS_L[pd(d).getMonth()])} log</a></p>`:""}</div>
  <div class="row" style="margin-top:var(--s3)"><span class="sp"></span><button class="pri" id="ds_ok">Done</button></div>`);
  g("ds_ok").onclick=closeModal;
  const box=g("mbox");box.onclick=e=>{if(e.target.closest("[data-act=cal],[data-act=showrange],a"))setTimeout(closeModal,0)};
  box.onchange=e=>{if(e.target.closest("[data-act=pickday]"))setTimeout(closeModal,0)};
}
function openFields(){
  openModal(`<h3 style="margin-top:0">Fields</h3><div class="f"><label>Links &amp; tags</label><label><input type="checkbox" id="fl_c" ${S.fields.chips?"checked":""}> show</label><label>Detail</label><label><input type="checkbox" id="fl_d" ${S.fields.detail?"checked":""}> show</label><label>Due pill</label><label><input type="checkbox" id="fl_u" ${S.fields.due?"checked":""}> show</label></div><button class="pri" id="fl_ok">Done</button>`);
  g("fl_ok").onclick=()=>{S.fields={chips:g("fl_c").checked,detail:g("fl_d").checked,due:g("fl_u").checked};closeModal();paintContent()};
}
function openMore(key){
  openModal(`<h3 style="margin-top:0">View options</h3><div class="row"><button id="mo_s">🔖 Save this view…</button><button id="mo_c">Clear filters and grouping</button></div>`);
  g("mo_c").onclick=()=>{S.filt[key]={};S.fq[key]="";S.adv[key]={m:"all",c:[]};S.groups[key]="";closeModal();paintContent()};
  g("mo_s").onclick=()=>openSaveView();
}
function openSaveView(){
  if(S.view!=="list"){closeModal();toast("Open a list first (Library › All items searches everything), set filters or rules, then save it");return}
  openModal(`<h3 style="margin-top:0">Save as a View</h3><input id="sv_n" placeholder="Name, e.g. Gordon priorities" style="width:100%"><p class="mute">Saves the search, filters, rules, grouping, layout and sort of “${esc(pageTitle())}”. It appears under Views in the sidebar.</p><div class="row"><button class="pri" id="sv_ok">Save</button><button id="sv_c">Cancel</button></div>`);
  g("sv_c").onclick=closeModal;g("sv_n").focus();
  g("sv_n").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();g("sv_ok").click()}};
  g("sv_ok").onclick=async()=>{const name=g("sv_n").value.trim();if(!name)return;const key="list-"+S.arg;
    const v={id:uid("v"),name,list:S.arg,filt:{...(S.filt[key]||{})},fq:S.fq[key]||"",adv:JSON.parse(JSON.stringify(S.adv[key]||{m:"all",c:[]})),group:S.groups[key]||"",mode:S.modes[key]||"list",sort:S.sorts[key]||{f:"date",d:1},order:sbViews().length};
    closeModal();upsertLocal("views",v);await save("views",v);S.collapsed.views=false;render();toast("Saved to Views")};
}
function openEditor(it){
  openModal(`<h3 style="margin-top:0">Edit</h3><div class="f"><label>Title</label><textarea id="e_text" style="min-height:56px">${esc(it.text)}</textarea>
  <label>Detail</label>${mdField("e_detail",it.detail,90)}
  <label>Type</label><select id="e_kind">${["task","event","note"].map(k=>`<option ${it.kind===k?"selected":""}>${k}</option>`).join("")}</select>
  <label>Status</label><select id="e_status">${["open","done","dropped"].map(k=>`<option ${(it.status||"open")===k?"selected":""}>${k}</option>`).join("")}</select>
  <label>Sphere</label><select id="e_sphere">${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select>
  <label>Day</label><input type="date" id="e_date" value="${esc(it.date||"")}">
  <label>Starts</label><input type="date" id="e_start" value="${esc(it.start||"")}">
  <label>Due</label><input type="date" id="e_due" value="${esc(it.due||"")}">
  <label>Reminder</label><input id="e_remind" placeholder="e.g. 2026-12-01 09:00" value="${esc(it.remind||"")}">
  <label>Repeats</label><select id="e_recur">${["","daily","weekly","monthly","yearly"].map(k=>`<option ${(it.recur||"")===k?"selected":""}>${k}</option>`).join("")}</select>
  <label>Priority</label><label><input type="checkbox" id="e_star" ${it.star?"checked":""}> ★ High</label>
  <label>People</label>${multiSel(S.people,it.people,"e_people")}
  <label>Events</label>${multiSel(S.events,it.events,"e_events")}
  <label>Collections</label>${multiSel(S.colls,it.colls,"e_colls")}
  <label>Source</label><input id="e_srcn" placeholder="source name" value="${esc((it.src||{}).name||"")}">
  <label>Location</label><input id="e_srcl" placeholder="page, place, timestamp" value="${esc((it.src||{}).loc||"")}">
  <label>Link</label><input id="e_srcu" placeholder="https:// or evernote://" value="${esc((it.src||{}).link||"")}"></div>
  ${carriedN(it)?`<p class="mute">Migrated from: ${esc(it.history.join(" → "))}</p>`:""}
  <div class="row"><button class="pri" id="e_save">Save</button><button id="e_cancel">Cancel</button><span class="sp"></span><button class="warn" id="e_del">Archive</button></div>`);
  const msel=id=>[...g(id).selectedOptions].map(o=>o.value);
  g("e_cancel").onclick=closeModal;
  g("e_save").onclick=async()=>{
    const nd=g("e_date").value||it.date;
    if(it.kind==="task"&&nd>it.date){it.history=[...new Set([...(it.history||[]),it.date])]}
    Object.assign(it,{text:g("e_text").value.trim()||it.text,detail:g("e_detail").value.trim(),kind:g("e_kind").value,status:g("e_status").value,sphere:g("e_sphere").value,date:nd,due:g("e_due").value||null,start:g("e_start").value||undefined,remind:g("e_remind").value||null,recur:g("e_recur").value||null,star:g("e_star").checked,people:msel("e_people"),events:msel("e_events"),colls:msel("e_colls"),src:{name:g("e_srcn").value,loc:g("e_srcl").value,link:g("e_srcu").value}});
    S.lastSphere=it.sphere;closeModal();await saveItem(it);
    if(it.status==="done"&&it.recur)await spawnRecurring(it);
  };
  g("e_del").onclick=async()=>{closeModal();await archiveItem(it)};
}
async function addToItem(inp){
  const xp=inp.closest(".exp"),it=S.items.find(i=>i.id===xp.dataset.xid),v=inp.value.trim();if(!it||!v)return;
  const ent=inp.dataset.ent;
  if(ent==="link"){inp.value="";const u=/^[a-z]+:\/\//i.test(v)?v:"https://"+v;it.links=[...(it.links||[]),{url:u,label:linkLabel(u)}];await saveItem(it);return}
  if(ent==="event"||ent==="rel"){
    const pool=ent==="event"?V().filter(i=>i.kind==="event"&&i.id!==it.id):V().filter(i=>i.id!==it.id),lab=ent==="event"?evLabel:itemLabel,q=v.toLowerCase();
    let hit=pool.find(i=>lab(i).toLowerCase()===q)||pool.find(i=>lab(i).toLowerCase().includes(q));
    inp.value="";
    if(!hit&&ent==="event"){const sp=smartParse(v,"event");hit={id:uid("i"),kind:"event",text:sp.text,date:sp.when.date||(it.kind==="event"?it.date:tday(it)||today()),sphere:it.sphere||DEFAULT_SPHERE,people:[...sp.people],events:[],related:[],colls:[],created:Date.now(),history:[],src:{name:"Added from a linked item"}};if(sp.when.time)hit.time=sp.when.time;await saveItem(hit)}
    if(!hit){toast("Pick an item from the list");return}
    const f=ent==="event"?"events":"related";it[f]=[...new Set([...(it[f]||[]),hit.id])];await saveItem(it);return}
  inp.value="";
  const c=ent==="person"?"people":"colls";
  let e=S[c].find(x=>x.name.toLowerCase()===v.toLowerCase())||S[c].find(x=>x.name.toLowerCase().includes(v.toLowerCase()));
  if(!e){e={id:slug(v)+"-"+Math.random().toString(36).slice(2,5),name:v,created:Date.now()};if(ent==="person"){e.area="Unsorted"}upsertLocal(c,e);await save(c,e)}
  it[c]=[...new Set([...(it[c]||[]),e.id])];await saveItem(it);
}
async function spawnRecurring(it){
  const step={daily:1,weekly:7}[it.recur];let nd;const base=it.due||it.date;
  if(step)nd=addDays(base,step);else{const d=pd(base);if(it.recur==="monthly")d.setMonth(d.getMonth()+1);else d.setFullYear(d.getFullYear()+1);nd=ymd(d)}
  const nx={...it,id:uid("i"),status:"open",date:nd,due:nd,created:Date.now(),doneAt:null,history:[]};await saveItem(nx);toast("Next occurrence on "+nd);return nx.id;
}
function openMigrate(it){
  openModal(`<h3 style="margin-top:0">Migrate task</h3><p>${esc(it.text)}</p><p class="mute">The task is rescheduled to the new day. It is not copied, so it only ever appears on its latest day.</p><div class="f"><label>To day</label><input type="date" id="m_d" value="${addDays(today(),1)}"></div>
  <div class="row"><button class="pri" id="m_go">Migrate</button><button id="m_c">Cancel</button></div>`);
  g("m_c").onclick=closeModal;g("m_go").onclick=async()=>{const d=g("m_d").value;closeModal();await migrate(it,d)};
}
/* RULE: carrying a task MOVES the one record to the new day; history keeps the days it passed through. Never copies. */
async function migrate(it,d,quiet){
  if(!d||(d===tday(it)&&!DT.isPeriod(it)))return;
  reschedule(it,d);it.status="open";
  await saveItem(it);if(!quiet)toast("Carried forward.");
}
function openMergeInto(id){
  const me=S.people.find(p=>p.id===id);if(!me)return;
  openModal(`<h3 style="margin-top:0">Merge ${esc(me.name)} into…</h3><p class="mute">Every item tagged ${esc(me.name)} moves to the person you pick, and ${esc(me.name)} becomes an alias.</p><div class="f"><label>Person</label><input id="mg_to" list="mg_dl" placeholder="Type to search…"><datalist id="mg_dl">${S.people.filter(p=>p.id!==id).sort((a,b)=>lastName(a).localeCompare(lastName(b))).map(p=>`<option value="${esc(p.name)}"></option>`).join("")}</datalist></div><div class="row"><button class="pri" id="mg_go">Merge</button><button id="mg_c">Cancel</button></div>`);
  g("mg_c").onclick=closeModal;g("mg_go").onclick=async()=>{const v=g("mg_to").value.trim().toLowerCase();const t=S.people.find(p=>p.id!==id&&p.name.toLowerCase()===v)||S.people.find(p=>p.id!==id&&p.name.toLowerCase().includes(v));if(!t){toast("Pick a person from the list");return}closeModal();await mergePeople(id,t.id);location.hash="#person:"+t.id};
}
/* New person or New collection: a short sheet. Everything else (organizations, photo, links, notes) is added afterwards with Edit
   on the page it opens (docs/DESIGN.md › Editing objects). */
function openNewEntity(kind){
  const c=kind==="person"?"people":"colls";
  openModal(`<h3 style="margin-top:0">New ${kind==="coll"?"collection":"person"}</h3><div class="f st">${kind==="person"?`<label for="n_first">First name</label><input id="n_first"><label for="n_last">Last name</label><input id="n_last">
  <label>Type</label><div>${ptypeMulti("n_type",[])}</div><label>Relationship</label>${relMulti("n_rel",[])}
  <label for="n_ctx">How I know them</label><textarea id="n_ctx" style="min-height:50px" placeholder="Where you met, or what you share"></textarea>
  <label for="n_email">Email</label><input id="n_email" type="email"><label for="n_phone">Phone</label><input id="n_phone" type="tel">`
  :`<label for="n_name">Name</label><input id="n_name"><label for="n_dyn">Definition</label><label><input type="checkbox" id="n_dyn"> Fill from a plain-language definition</label><textarea id="n_def" style="min-height:60px" placeholder="e.g. moments with family at Asbury Grove"></textarea><label>Notes</label>${mdField("n_note","",70)}`}</div>
  <div class="row"><button class="pri" id="n_s">Save</button><button id="n_c">Cancel</button></div>`);
  g("n_c").onclick=closeModal;const first=g(kind==="person"?"n_first":"n_name");if(first)first.focus();
  g("n_s").onclick=async()=>{const v=i=>g(i).value.trim();
    const name=kind==="person"?[v("n_first"),v("n_last")].filter(Boolean).join(" "):v("n_name");if(!name){toast(kind==="person"?"A person needs a first name.":"A collection needs a name.");return}
    const o={id:slug(name)+"-"+Math.random().toString(36).slice(2,5),name,created:Date.now()};
    if(kind==="person"){Object.assign(o,{first:v("n_first"),last:v("n_last"),rels:relVals("n_rel"),ptype:ptVals("n_type"),ptypeAuto:false,email:v("n_email"),phone:v("n_phone"),context:v("n_ctx"),note:"",edited:true});o.rel=o.rels.join(", ")}
    else Object.assign(o,{dynamic:g("n_dyn").checked,definition:g("n_def").value,note:g("n_note").value});
    closeModal();upsertLocal(c,o);await save(c,o);render();location.hash="#"+kind+":"+o.id}}
/* ---------- edit mode: a person or collection is edited on its own page (docs/DESIGN.md › Editing objects) ----------
   S.ed = {kind, id, d: draft values, open: optional fields the owner revealed}. The draft is read back from the form before
   every repaint (edSync), so background redraws never lose what was typed. Done saves; Cancel or Esc discards. */
const edOn=()=>!!(S.ed&&S.view===S.ed.kind&&S.arg===S.ed.id);
const odPrec=v=>/^\d{4}-\d\d-\d\d$/.test(v||"")?"day":/^\d{4}-\d\d$/.test(v||"")?"month":"year";
const odVal=(v,p)=>{v=String(v||"").trim();return(p==="day"?/^\d{4}-\d\d-\d\d$/:p==="month"?/^\d{4}-\d\d$/:/^\d{4}$/).test(v)?v:""};
function startEdit(kind,id){const c=kind==="person"?"people":kind==="org"?"orgs":"colls",x=S[c].find(a=>a.id===id);if(!x)return;S.panel=null;
  const sp=splitName(x.name);
  const d=kind==="org"?{name:x.name||"",otype:x.type||"",note:x.note||""}:kind==="person"?{first:x.first!==undefined?x.first:sp.first,last:x.last!==undefined?x.last:sp.last,preferred:x.preferred||"",nick:x.nick||"",ptype:ptList(x).length?ptList(x):guessPtype(x),rels:relList(x),context:x.context||"",place:x.place||"",email:x.email||"",phone:x.phone||"",links:(x.links||[]).join(", "),orgs:orgsOf(x).map(e=>({...e,sp:odPrec(e.start),ep:odPrec(e.end)})),note:x.note||""}
    :{name:x.name||"",dynamic:!!x.dynamic,definition:x.definition||"",note:x.note||""};
  S.ed={kind,id,d,open:{}};paintContent();edSync();if(S.ed)S.ed.base=JSON.stringify(S.ed.d);const f=document.querySelector("#edform input");if(f)f.focus()}
/* Leaving the page while editing keeps the draft (S.edKept, by kind:id) instead of dropping it; opening that page again
   reopens edit mode with it. A draft with no changes is simply closed. Closing or reloading the tab warns while any changed
   draft is unsaved, since drafts live only in memory. */
const edKey=(k,id)=>k+":"+id;
const edDirty=e=>!!e&&JSON.stringify(e.d)!==e.base;
function edLeave(){edSync();const f=g("edform");if(f)f.removeAttribute("id");/* the old form is still on screen until the repaint; don't let a resumed draft read it */
  const e=S.ed;S.ed=null;if(!edDirty(e))return;
  (S.edKept=S.edKept||{})[edKey(e.kind,e.id)]=e;
  const c=e.kind==="person"?"people":e.kind==="org"?"orgs":"colls",x=S[c].find(a=>a.id===e.id),nm=x?(e.kind==="person"?dispName(x):x.name):"this page";
  toastGo("Your unsaved edits to "+nm+" are kept.","Go Back",()=>{location.hash="#"+e.kind+":"+e.id},6000)}
function edResume(){const k=edKey(S.view,S.arg),e=S.edKept&&S.edKept[k];if(!e)return;delete S.edKept[k];S.ed=e}
window.addEventListener("beforeunload",e=>{edSync();if(edDirty(S.ed)||Object.values(S.edKept||{}).some(edDirty)){e.preventDefault();e.returnValue=""}});
function edSync(){const f=g("edform");if(!f||!S.ed)return;const d=S.ed.d;
  f.querySelectorAll("[data-ef]").forEach(e=>{d[e.dataset.ef]=e.type==="checkbox"?e.checked:e.value});
  const nt=g("ed_note");if(nt)d.note=nt.value;if(g("ed_type"))d.ptype=ptVals("ed_type");if(g("ed_rel"))d.rels=relVals("ed_rel");
  f.querySelectorAll(".edorg").forEach(r=>{const e=(d.orgs||[])[+r.dataset.i];if(!e)return;r.querySelectorAll("[data-of]").forEach(z=>{e[z.dataset.of]=z.value})})}
function odInput(w,v,p){v=String(v||"");const lab=w==="start"?"Start":"End";
  if(p==="day")return`<input type="date" data-of="${w}" aria-label="${lab}" value="${/^\d{4}-\d\d-\d\d$/.test(v)?v:""}">`;
  if(p==="month")return`<input type="month" data-of="${w}" aria-label="${lab}" value="${/^\d{4}-\d\d/.test(v)?v.slice(0,7):""}">`;
  return`<input type="number" class="edyr" data-of="${w}" aria-label="${lab}" min="1900" max="2100" placeholder="${w==="end"?"Now":"Year"}" value="${/^\d{4}/.test(v)?v.slice(0,4):""}">`}
const odSel=(w,p)=>`<select data-of="${w}" data-edrep="1" title="How exact" aria-label="How exact">${[["day","Day"],["month","Month"],["year","Year"]].map(([k,l])=>`<option value="${k}" ${p===k?"selected":""}>${l}</option>`).join("")}</select>`;
function edOrgRow(e,i){const nk="on"+(e.id||i),nOpen=e.notes||S.ed.open[nk];
  return`<div class="edorg" data-i="${i}"><div class="edo1"><input data-of="name" list="orglist" placeholder="Organization" aria-label="Organization" value="${esc(e.name||"")}"><input data-of="rel" list="orgrels" placeholder="Relationship" aria-label="Relationship to the organization" value="${esc(e.rel||"")}"><input data-of="role" placeholder="Title" aria-label="Title" value="${esc(e.role||"")}"></div>
  <div class="edo2"><span class="edod">${odInput("start",e.start,e.sp)}${odSel("sp",e.sp)}</span><span class="edod"><span class="mute">to</span>${odInput("end",e.end,e.ep)}${odSel("ep",e.ep)}</span>${nOpen?"":`<button type="button" class="lnk" data-act="edshow" data-k="${esc(nk)}">+ Note</button>`}</div>
  ${nOpen?`<textarea data-of="notes" placeholder="Notes about this role" aria-label="Notes about this role">${esc(e.notes||"")}</textarea>`:""}
  <button type="button" class="tbi edx" data-act="edorgrm" data-i="${i}" title="Remove" aria-label="Remove this organization">${ic("close")}</button></div>`}
function edForm(x){edSync();const{kind,d,open}=S.ed;
  const inp=(k,v,ph,type)=>`<input id="ed_${k}" data-ef="${k}"${type?` type="${type}"`:""} value="${esc(v||"")}" placeholder="${esc(ph||"")}">`;
  const fld=(k,label,v,ph,type,hint)=>`<div class="edf"><label for="ed_${k}">${label}</label>${inp(k,v,ph,type)}${hint?`<div class="edhint">${hint}</div>`:""}</div>`;
  const shown=k=>!!(d[k]||open[k]);
  const adds=(...a)=>{const h=a.filter(([k])=>!shown(k)).map(([k,l])=>`<button type="button" class="lnk" data-act="edshow" data-k="${k}">+ ${l}</button>`).join("");return h?`<div class="edadd">${h}</div>`:""};
  const sec=(t,b)=>`<section class="eds"><h4>${t}</h4>${b}</section>`;
  let h="";
  if(kind==="org"){
    h+=`<div class="edhead"><b class="t-title">${esc(x.name)}</b></div>`;
    h+=sec("Name",fld("name","Name",d.name,"","","Renaming updates everyone who is listed here."));
    h+=sec("About",`<div class="edf"><label for="ed_otype">Type</label><input id="ed_otype" data-ef="otype" list="orgtypes" value="${esc(d.otype)}" placeholder="School, Business, Church…"></div><datalist id="orgtypes">${ORG_TYPES.map(t=>`<option value="${esc(t)}"></option>`).join("")}</datalist>`);
  }else if(kind==="person"){
    h+=`<div class="edhead"><span class="edav">${pav(x,1)}<button type="button" class="lnk" data-act="imgpick">${x.photoImg?"Change Photo":"Add Photo"}</button><input type="file" accept="image/*" hidden data-act="imgfile" data-id="${esc(x.id)}" data-person="1" data-set="1"></span><b class="t-title">${esc(dispName(x))}</b></div>`;
    h+=sec("Name",`<div class="ed2">${fld("first","First name",d.first)}${fld("last","Last name",d.last)}</div>`
      +(shown("preferred")?fld("preferred","Preferred name",d.preferred,"Shown instead of the first name"):"")
      +(shown("nick")?fld("nick","Other names",d.nick,"Nicknames, separated by commas","","Only helps the AI recognise this person in your writing."):"")
      +adds(["preferred","Preferred Name"],["nick","Other Names"]));
    h+=sec("About",`<div class="edf"><label>Type</label><div>${ptypeMulti("ed_type",d.ptype)}</div></div><div class="edf"><label>Relationship</label>${relMulti("ed_rel",d.rels)}</div>`
      +`<div class="edf"><label for="ed_context">How I know them</label><textarea id="ed_context" data-ef="context" placeholder="Where you met, or what you share">${esc(d.context)}</textarea></div>`
      +(shown("place")?fld("place","Lives in",d.place,"City or area"):"")+adds(["place","Lives In"]));
    h+=sec("Organizations",`<div class="edhint">Leave the end empty while it's current.</div>${(d.orgs||[]).map(edOrgRow).join("")}<div class="edadd"><button type="button" class="lnk" data-act="edorgadd">+ Add Organization</button></div><datalist id="orglist">${S.orgs.map(o=>`<option value="${esc(o.name)}"></option>`).join("")}</datalist><datalist id="orgrels">${ORG_RELS.map(r=>`<option value="${r}"></option>`).join("")}</datalist>`);
    h+=sec("Contact",`<div class="ed2">${fld("email","Email",d.email,"","email")}${fld("phone","Phone",d.phone,"","tel")}</div>`
      +(shown("links")?fld("links","Links",d.links,"LinkedIn, a website… separated by commas"):"")+adds(["links","Links"]));
  }else{
    h+=sec("Name",`<div class="edf">${inp("name",d.name,"Collection name")}</div>`);
    h+=sec("Definition",`<label class="edchk"><input type="checkbox" data-ef="dynamic" ${d.dynamic?"checked":""}> Fill this collection from a plain-language definition</label><div class="edf"><textarea id="ed_definition" data-ef="definition" aria-label="Definition" placeholder="e.g. moments with family at Asbury Grove">${esc(d.definition)}</textarea></div>`);
  }
  h+=sec("Notes",mdField("ed_note",d.note,90));
  return`<div id="edform" class="edpg">${h}</div>`}
function edCancel(){S.ed=null;paintContent()}
async function edDone(){if(!S.ed)return;edSync();const{kind,id,d}=S.ed,c=kind==="person"?"people":kind==="org"?"orgs":"colls",x=S[c].find(a=>a.id===id);if(!x){S.ed=null;render();return}
  const o={...x,note:d.note};
  if(kind==="org"){const name=String(d.name||"").trim(),ty=String(d.otype||"").trim();
    if(!name){toast("An organization needs a name.");const f=g("ed_name");if(f)f.focus();return}
    o.name=name;if(ty)o.type=ty;else delete o.type;
    if(name!==x.name)for(const p of S.people.filter(p=>p.org===x.id||(p.orgs||[]).some(e=>e.org===x.id))){if(p.org===x.id)p.company=name;(p.orgs||[]).forEach(e=>{if(e.org===x.id)e.name=name});upsertLocal("people",p);await save("people",p)}}
  else if(kind==="person"){const first=String(d.first||"").trim(),last=String(d.last||"").trim(),name=[first,last].filter(Boolean).join(" ");
    if(!first){toast("A person needs a first name.");const f=g("ed_first");if(f)f.focus();return}
    Object.assign(o,{name,first,last,preferred:d.preferred.trim(),nick:d.nick.trim(),rels:d.rels,rel:d.rels.join(", "),ptype:d.ptype,ptypeAuto:false,email:d.email.trim(),phone:d.phone.trim(),context:d.context.trim(),place:d.place.trim(),links:d.links.split(",").map(z=>z.trim()).filter(Boolean),edited:true});
    const ents=[];for(const e of d.orgs||[]){const{sp,ep,...r}=e;const en={...r,name:String(r.name||"").trim(),rel:String(r.rel||"").trim(),role:String(r.role||"").trim(),notes:String(r.notes||"").trim(),start:odVal(r.start,sp),end:odVal(r.end,ep)};if(!en.name)continue;if(!en.id)en.id=uid("po");
      const oid=await ensureOrg(en.name);en.org=oid||null;if(oid)en.name=S.orgs.find(z=>z.id===oid).name;ents.push(en)}
    o.orgs=ents;syncCurrentOrg(o)}
  else{const name=String(d.name||"").trim();if(!name){toast("A collection needs a name.");return}Object.assign(o,{name,dynamic:!!d.dynamic,definition:d.definition})}
  S.ed=null;upsertLocal(c,o);await save(c,o);render();toast("Saved.")}
async function edArchive(){const kind=S.view,c=kind==="person"?"people":"colls",x=S[c].find(a=>a.id===S.arg);if(!x)return;
  if(await ask("Archive "+x.name+"? "+ARCH_MSG,"Archive")){S.ed=null;await archiveEnt(c,x);location.hash=kind==="person"?"#people":"#colls"}}
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.edrep&&t.closest("#edform"))paintContent()});
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!edOn()||document.getElementById("modal").classList.contains("on")||document.querySelector(".pickmenu,.menu.on,.menu.open"))return;e.preventDefault();e.stopPropagation();edCancel()},true);
/* ---------- proposals ---------- */
const wtok=x=>new Set(String(x||"").toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
function similarTo(item){if(!item||item.kind==="event")return[];const a=wtok(item.text);if(a.size<2)return[];
  return V().filter(i=>i.kind===item.kind&&i.id!==item.id&&(i.kind!=="task"||isOpen(i))).map(i=>{const b=wtok(i.text),n=[...a].filter(w=>b.has(w)).length;return{id:i.id,sc:n/Math.min(a.size,b.size),n}}).filter(x=>x.n>=2&&x.sc>=0.7).sort((x,y)=>y.sc-x.sc).slice(0,2).map(x=>x.id)}
async function addProp(p){const o={id:uid("p"),status:"pending",created:Date.now(),...p};if(o.kind==="add"&&o.item&&o.capture){const sm=similarTo(o.item);if(sm.length)o.similar=sm}upsertLocal("props",o);await save("props",o);return o}
async function acceptProp(id,quiet,opts){
  opts=opts||{};const p=S.props.find(x=>x.id===id);if(!p)return;
  if(p.kind==="add"){const it={id:uid("i"),status:p.item.kind==="task"?"open":undefined,sphere:DEFAULT_SPHERE,people:[],events:[],colls:[],created:Date.now(),history:[],...p.item,date:p.item.date||p.date,src:p.item.src||p.src};
    if(!it.status)delete it.status;
    for(const n of p.tagPeople||[])it.people.push(await ensureEntity("people",n));
    for(const n of p.tagColls||[]){/* a name from one of the owner's own branches files the item there; anything else is a collection */
      const c=tagCat(),t=TG.findTag(String(n).replace(/\s*\([^)]*\)\s*$/,""),c);
      if(t&&!t.legacy&&TG.fileable(t.id,c)){tagApply(it,TG.fileTag(it,t.id,c));continue}
      it.colls.push(await ensureEntity("colls",n))}
    if(it.kind==="task"){if(it.list==="someday")it.due=null;else if(it.list==="waiting"&&!it.due)it.due=addDays(it.date>today()?it.date:today(),7);if(it.list==="next")delete it.list}
    it.people=[...new Set(it.people)];it.events=[...new Set(it.events)];it.colls=[...new Set(it.colls)];
    if(p.linkEvents&&p.linkEvents.length)it.events=[...new Set([...(it.events||[]),...p.linkEvents])];if(opts.auto)it.autoFiled=true;if(p.quote&&!it.quote)it.quote=p.quote;if(p.ai)it.ai={...p.ai,src:p.srcType||"",at:Date.now()};if(p.capture){it.capture=p.capture;const cp=(S.caps||[]).find(k=>k.id===p.capture);if(cp&&cp.files&&cp.files.length&&!it.files)it.files=cp.files.map(f=>({...f}))}
    await saveItem(it);p.createdId=it.id;
    if(it.sphere&&SPHERES.includes(it.sphere)){let ch=false;if(p.calName&&S.maint.calSphere[p.calName]!==it.sphere){S.maint.calSphere[p.calName]=it.sphere;ch=true}
      (p.attendees||[]).forEach(a=>{const em=typeof a==="string"?(a.includes("@")?a:""):(a.email||""),dom=(em.split("@")[1]||"").toLowerCase();if(dom&&!CONSUMER_DOM.test(dom)&&S.maint.domSphere[dom]!==it.sphere){S.maint.domSphere[dom]=it.sphere;ch=true}});if(ch)saveMaint();
      /* the same lesson goes on the sphere's tag, where it can be seen and edited (Library › Tags › Signals) */
      if(p.calName)tgLearnSignal("calendars",p.calName,it.sphere);(p.attendees||[]).forEach(a=>{const em=typeof a==="string"?(a.includes("@")?a:""):(a.email||""),dom=(em.split("@")[1]||"").toLowerCase();if(dom&&!CONSUMER_DOM.test(dom))tgLearnSignal("domains",dom,it.sphere)})}
    if(p.parent){const par=S.items.find(i=>i.id===p.parent);if(par&&par.id!==it.id){it.related=[...new Set([...(it.related||[]),par.id])];par.related=[...new Set([...(par.related||[]),it.id])];await saveItem(it);await saveItem(par)}}}
  else if(p.kind==="merge")await applyMerge(p);
  else if(p.kind==="moveEv"){const ev=S.items.find(i=>i.id===p.targetId);
    if(ev){p.prev={date:ev.date,time:ev.time===undefined?null:ev.time,archivedAt:ev.archivedAt==null?null:ev.archivedAt,history:[...(ev.history||[])]};
      if(p.cancel)ev.archivedAt=Date.now();
      else{if(p.newDate&&p.newDate!==ev.date){ev.history=[...new Set([...(ev.history||[]),ev.date])];ev.date=p.newDate}
        if(p.newTime){const tm=normRange(p.newTime);if(tm)ev.time=tm}}
      await saveItem(ev)}}
  else if(p.kind==="migrate"){const it=S.items.find(i=>i.id===p.targetId);if(it&&isOpen(it))await migrate(it,p.date)}
  else if(p.kind==="collAdd"){const it=S.items.find(i=>i.id===p.targetId);if(it){it.colls=[...new Set([...(it.colls||[]),p.collId])];await saveItem(it)}}
  else if(p.kind==="docTags"){/* a document's people, tags and sphere (proposeDocTags), added to the document itself; one Undo */
    const it=S.items.find(i=>i.id===p.targetId);
    if(it){const snap=JSON.parse(JSON.stringify(it));
      if(p.item&&p.item.sphere&&p.item.sphere!==p.sphereFrom&&SPHERES.includes(p.item.sphere))it.sphere=p.item.sphere;
      it.people=[...(it.people||[])];for(const n of p.tagPeople||[]){const id=await ensureEntity("people",n);if(id&&!it.people.includes(id))it.people.push(id)}
      it.colls=[...(it.colls||[])];
      for(const n of p.tagColls||[]){const c=tagCat(),t=TG.findTag(String(n),c);
        if(t&&!t.legacy&&TG.fileable(t.id,c)){tagApply(it,TG.fileTag(it,t.id,c));continue}
        const id=await ensureEntity("colls",n);if(id&&!it.colls.includes(id))it.colls.push(id)}
      await saveItem(it);
      if(!quiet&&!opts.auto)toastUndo("Added to “"+shortOf(it).slice(0,40)+"”.",async()=>{upsertLocal("items",snap);await save("items",snap);p.status="pending";delete p.accepted;await save("props",p);render()},()=>openItem(it.id))}}
  p.status="accepted";p.accepted=Date.now();if(opts.auto)p.auto=true;await save("props",p);if(!opts.auto)await trustNote(p,"accept");if(!quiet)render();
}
async function rejectProp(id,quiet){const p=S.props.find(x=>x.id===id);if(!p)return;p.status="rejected";p.rejected=Date.now();await save("props",p);await trustNote(p,"reject");if(!quiet)render()}
async function acceptAll(){const ps=S.props.filter(p=>p.status==="pending");S.busy="Accepting "+ps.length+"…";render();for(const p of ps)await acceptProp(p.id,1);S.busy="";toast("Accepted "+ps.length);render()}
function editProp(id){const p=S.props.find(x=>x.id===id);if(!p||!p.item)return;const it=p.item;S.peNames=[...(p.tagPeople||[])];S.peColls=[...(p.tagColls||[])];
  openModal(`<h3 style="margin-top:0">Edit proposal</h3><div class="f"><label>Title</label><textarea id="pe_t" style="min-height:56px">${esc(it.text)}</textarea><label>Details</label>${mdField("pe_d",it.detail,80)}
   <label>Type</label><select id="pe_k">${["task","event","note"].map(k=>`<option ${(it.kind||"note")===k?"selected":""}>${k}</option>`).join("")}</select>
   <label>Day</label><input type="date" id="pe_dt" value="${esc(it.date||p.date||"")}">
   <label>Sphere</label><select id="pe_s">${sphereOpts(it.sphere||DEFAULT_SPHERE)}</select>
   <label>People</label><div id="pe_ppl" class="row" style="gap:var(--s1);flex-wrap:wrap"><span class="ppc">${ppChips(S.peNames,true)}</span>${ppAddBox()}</div>
   <label>Collections</label><div id="pe_cl" class="row" style="gap:var(--s1);flex-wrap:wrap"><span class="ppc">${ppChips(S.peColls,true,"colls")}</span>${ppAddBox("colls")}</div></div>
   <div class="row"><button class="pri" id="pe_ok">Save</button><button id="pe_c">Cancel</button></div>`);
  const sp=v=>v.split(",").map(x=>x.trim()).filter(Boolean);
  g("pe_c").onclick=closeModal;g("pe_ok").onclick=async()=>{
    try{
      const typed=(document.querySelector("#pe_ppl input")||{}).value||"";if(typed.trim()&&!S.peNames.some(n=>n.toLowerCase()===typed.trim().toLowerCase()))S.peNames.push(typed.trim());
      const ni={...it,text:g("pe_t").value.trim()||it.text,detail:g("pe_d").value,kind:g("pe_k").value,sphere:g("pe_s").value,date:g("pe_dt").value||p.date};
      if(ni.kind==="task"&&!ni.status)ni.status="open";
      noteCorrection(p,ni.kind);p.item=ni;p.edited=true;p.date=ni.date;p.tagPeople=[...S.peNames];const tc=(document.querySelector("#pe_cl input")||{}).value||"";if(tc.trim()&&!S.peColls.some(n=>n.toLowerCase()===tc.trim().toLowerCase()))S.peColls.push(tc.trim());p.tagColls=[...S.peColls];
      closeModal();await save("props",p);render();toast("Saved")
    }catch(e){toast("Couldn't save: "+(e&&e.message||e),6000)}}}
/* ---------- people details from Google Contacts and email ---------- */
const CONSUMER_DOM=/^(gmail|googlemail|yahoo|ymail|icloud|me|mac|outlook|hotmail|live|msn|aol|comcast|verizon|proton|protonmail|att|sbcglobal|earthlink|optonline)\./i;
const normNm=n=>String(n||"").toLowerCase().replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim();
function ensureGContacts(){
  if(S._gcP)return S._gcP;if(!S.ready||!S.mcp)return Promise.resolve();
  S._gcP=S.mcp.callTool("Google Contacts","list",{}).then(r=>{S.gcon=(r.payload&&r.payload.contacts)||[]}).catch(e=>{S.gcon=[];S.gcErr=(e&&e.code)||"error"}).then(()=>{S._mm=null;if(S.ready)render()});
  return S._gcP}
function contactFor(p){const idx=S._gcIdx&&S._gcIdx.n===(S.gcon||[]).length?S._gcIdx.m:(()=>{const m=new Map();(S.gcon||[]).forEach(c=>{const k=normNm(c.name);if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(c)}});S._gcIdx={n:(S.gcon||[]).length,m};return m})();
  for(const n of[p.name,...(p.akas||[])]){const a=idx.get(normNm(n));if(a&&a.length===1)return a[0]}return null}
/* what a contact or email could fill in; only empty fields, nothing is overwritten */
function gDetails(p,c,email){const d={};
  if(!p.email&&(email||(c.emails||[])[0]))d.email=email||c.emails[0];
  if(!p.phone&&(c.phones||[])[0])d.phone=c.phones[0];
  if(!p.company&&c.org)d.company=c.org;
  if(!p.role&&c.title)d.role=c.title;
  const em=d.email||p.email||"";
  if(!ptList(p).length&&em){const dom=(em.split("@")[1]||"").toLowerCase();if(dom){d.ptype=CONSUMER_DOM.test(dom)?"Personal":"Work";d.ptypeWhy=CONSUMER_DOM.test(dom)?"a personal email address ("+dom+")":"a company email address ("+dom+")"}}
  return d}
async function applyGDetails(p,d){
  if(d.email)p.email=d.email;if(d.phone)p.phone=d.phone;if(d.role)p.role=d.role;
  if(d.company){const oid=await ensureOrg(d.company);p.company=oid?S.orgs.find(o=>o.id===oid).name:d.company;if(oid)p.org=oid;if(d.role)p.role=d.role;reconcileCurrent(p)}
  if(d.ptype&&!ptList(p).length){p.ptype=[d.ptype];p.ptypeAuto=true}
  upsertLocal("people",p);await save("people",p)}
const gLabel=d=>[d.email&&"email "+d.email,d.phone&&"phone "+d.phone,d.company&&"company "+d.company,d.role&&"role "+d.role,d.ptype&&"looks "+d.ptype.toLowerCase()+" ("+d.ptypeWhy+")"].filter(Boolean).join(" · ");
function gFind(){ensureGContacts();if(!(S.gcon||[]).length)return{rows:[]};
  const rows=S.people.filter(p=>!p.isSelf&&!p.ignored&&p.kind!=="group"&&!p.gAuto&&!mIgn("pg|"+p.id)).map(p=>{let c=contactFor(p),from="In your Google Contacts: ";if(!c){const gg=S.maint.gmailGuess[p.id];if(!gg||p.email)return null;c={emails:[gg.email],phones:[],org:"",title:""};from="From "+gg.n+" emails: "}const d=gDetails(p,c);if(!Object.keys(d).filter(k=>k!=="ptypeWhy").length)return null;
    return{key:"pg|"+p.id,go:"person:"+p.id,dl:"Not them",title:p.name,sub:from+gLabel(d),acts:[{id:"apply",label:"Add These Details",cls:"pri",run:()=>applyGDetails(p,d)}]}}).filter(Boolean);
  return{rows}}
/* ---------- mining everything: the AI reads a few records a day (tasks, notes, events, people, organizations, collections)
   and suggests facts, new people and organizations, links, and collections. It only suggests; you confirm. ---------- */
const hashStr=t=>{let h=0;t=String(t);for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h.toString(36)};
function mineSources(max){const m=S.maint,seen=new Set(m.minedSeen),out=[];
  const push=(type,id,text,ctx,rank)=>{const key=type+":"+id+":"+hashStr(text);if(seen.has(key)||String(text).trim().length<25)return;out.push({type,id,key,text:String(text).slice(0,1500),ctx,rank})};
  V().filter(i=>!i.sensitive&&!i.archivedAt).forEach(i=>push("item",i.id,cleanTitle(i).t+"\n"+(i.detail||""),i.kind+" dated "+i.date+"; people tagged: "+((i.people||[]).map(pfull).join("; ")||"none")+"; collections: "+((i.colls||[]).map(cname).join("; ")||"none"),(i.date||"")));
  S.people.filter(p=>!p.ignored).forEach(p=>push("person",p.id,[p.context,p.note].filter(Boolean).join("\n"),"record for "+p.name,"9"));
  S.orgs.forEach(o=>push("org",o.id,o.note||"","record for organization "+o.name,"8"));
  S.colls.forEach(c=>push("coll",c.id,[c.definition,c.note].filter(Boolean).join("\n"),"collection "+c.name,"8"));
  const by={item:[],person:[],org:[],coll:[]};out.forEach(x=>by[x.type].push(x));by.item.sort((a,b)=>b.rank.localeCompare(a.rank));
  const pick=[...by.item.slice(0,Math.max(4,max-5)),...by.person.slice(0,3),...by.org.slice(0,1),...by.coll.slice(0,1)];
  return pick.slice(0,max)}
async function mineNotes(max,opt){
  const m=S.maint;if(!S.sample)return 0;const src=(opt&&opt.src)||mineSources(max||12);if(!src.length)return 0;
  const people=S.people.filter(p=>!p.isSelf&&p.kind!=="group").map(p=>p.id+"|"+p.name+(p.preferred?" (prefers "+p.preferred+")":"")+(p.nick?" (also "+p.nick+")":"")+(p.company?" @ "+p.company:"")).join("\n");
  const texts=src.map(x=>"SOURCE "+x.type+":"+x.id+" ["+x.ctx+"]\n"+x.text).join("\n\n---\n\n");
  let out=null;
  try{out=await S.sample.json(`You read records from a personal planner (tasks, notes, events, people, organizations, collections) and find facts that keep the data complete. Return JSON {"suggestions":[{"source":"the SOURCE id exactly as given","kind":"other_name|preferred_name|place|person_organization|new_person|new_organization|tag_person|collection","person":"id from the known people (not for new_person, new_organization, collection)","value":"the name, place, organization or collection name","org":"organization name (person_organization only)","org_type":"school, college, business, nonprofit, church, restaurant, government, club… (person_organization and new_organization only)","org_type":"school, college, business, nonprofit, church, restaurant… (organization kinds only)","relation":"student, teacher, employee, member, volunteer… (person_organization only)","role":"title only, e.g. Director","start":"YYYY or YYYY-MM-DD or empty","end":"YYYY or YYYY-MM-DD or empty","notes":"short note (role details, who the new person or organization is) or empty","quote":"short verbatim snippet (20 words or fewer)"}]}.
Kinds: other_name = another name the text uses for a known person; preferred_name = only if it says they go by it; place = where a known person lives; person_organization = a known person works, studied or belongs at an organization (role and dates if stated, also past ones); new_person = a named person who is not in the known list; new_organization = a named organization, school, company or church not already known; tag_person = the text is about a known person who is not tagged on that record (person = their id); collection = a collection this record clearly belongs to, existing or new. Rules: only when the text clearly says it; never guess; skip anything already known; at most 3 suggestions per source.
Known people (id|name):\n${people}\nKnown organizations: ${JSON.stringify(S.orgs.map(o=>o.name))}\nKnown collections: ${JSON.stringify(S.colls.map(c=>c.name))}\n\n${texts}`,{modelTier:"default"})}catch(e){return 0}
  let n=0;const seen=new Set((m.mined||[]).map(x=>x.sig)),bySrc=new Map(src.map(x=>[x.type+":"+x.id,x]));
  for(const x of(out&&out.suggestions)||[]){const sc=bySrc.get(x.source);if(!sc)continue;const kind=x.kind,v=String(x.value||x.org||"").trim(),low=v.toLowerCase();
    if(!["other_name","preferred_name","place","person_organization","new_person","new_organization","tag_person","collection"].includes(kind))continue;
    const p=x.person?S.people.find(q=>q.id===x.person):null;const itemObj=sc.type==="item"?S.items.find(i=>i.id===sc.id):null;
    if(["other_name","preferred_name","place","person_organization","tag_person"].includes(kind)&&!p)continue;
    if(!v&&kind!=="tag_person")continue;
    if(kind==="other_name"&&([pFirst(p),pLast(p),p.name,p.preferred,...nicksOf(p),...(p.akas||[])].some(a=>String(a||"").toLowerCase()===low)))continue;
    if(kind==="preferred_name"&&(String(p.preferred||"").toLowerCase()===low||pFirst(p).toLowerCase()===low))continue;
    if(kind==="place"&&String(p.place||"").toLowerCase()===low)continue;
    if(kind==="person_organization"&&orgsOf(p).some(e=>String(e.name).toLowerCase()===low&&(!x.start||e.start===x.start)))continue;
    if(kind==="new_person"&&(engKnown(v)||isIgnored(v)))continue;
    if(kind==="new_organization"&&(orgByName(v)||(S.ign.orgs&&S.ign.orgs[ignKey(v)])))continue;
    if(kind==="tag_person"&&(!itemObj||(itemObj.people||[]).includes(p.id)))continue;
    if(kind==="collection"&&(!itemObj||(itemObj.colls||[]).some(c=>cname(c).toLowerCase()===low)))continue;
    if(opt&&opt.keep&&!opt.keep(x,p))continue;
    const sig=sc.type+":"+sc.id+"|"+kind+"|"+(p?p.id:"")+"|"+low;if(seen.has(sig)){if(opt){const ex=m.mined.find(z=>z.sig===sig);if(ex)S._focus.push(ex)}continue}seen.add(sig);
    const ns={id:uid("ms"),sig,srcType:sc.type,srcId:sc.id,person:p?p.id:"",kind,value:v,role:String(x.role||"").trim(),rel:String(x.relation||"").trim(),orgType:String(x.org_type||"").trim(),start:validOD(x.start),end:validOD(x.end),notes:String(x.notes||"").trim(),quote:String(x.quote||"").slice(0,200),at:Date.now()};m.mined.push(ns);if(opt)S._focus.push(ns);n++}
  if(!opt)src.forEach(x=>m.minedSeen.push(x.key));m.minedSeen=m.minedSeen.slice(-4000);m.mined=m.mined.slice(-400);await saveMaint();S._mm=null;return n}
async function applyMined(sg){
  const p=sg.person?S.people.find(x=>x.id===sg.person):null,it=sg.srcType==="item"?S.items.find(i=>i.id===sg.srcId):null;
  if(sg.kind==="other_name"&&p){p.nick=[...nicksOf(p),sg.value].join(", ");p.akas=[...new Set([...(p.akas||[]),sg.value])]}
  else if(sg.kind==="preferred_name"&&p)p.preferred=sg.value;
  else if(sg.kind==="place"&&p)p.place=sg.value;
  else if(sg.kind==="person_organization"&&p){const oid=await ensureOrg(sg.value);const nm=oid?S.orgs.find(o=>o.id===oid).name:sg.value;p.orgs=p.orgs||orgsOf(p).map(e=>({...e}));p.orgs.push({id:uid("po"),org:oid||null,name:nm,rel:sg.rel||"",role:sg.role||"",start:sg.start||"",end:sg.end||"",notes:sg.notes||""});syncCurrentOrg(p);if(oid&&sg.orgType){const oo=S.orgs.find(z=>z.id===oid);if(oo&&!oo.type){oo.type=sg.orgType;upsertLocal("orgs",oo);await save("orgs",oo)}}}
  else if(sg.kind==="new_person"){const x=splitName(sg.value),np={id:slug(sg.value)+"-"+Math.random().toString(36).slice(2,5),name:sg.value,first:x.first,last:x.last,area:"Unsorted",areaGuess:true,created:Date.now()};if(sg.notes)np.context=sg.notes;upsertLocal("people",np);await save("people",np);if(it){it.people=[...new Set([...(it.people||[]),np.id])];await saveItem(it)}}
  else if(sg.kind==="new_organization"){const oid=await ensureOrg(sg.value);const o=S.orgs.find(z=>z.id===oid);if(o){if(sg.notes&&!o.note)o.note=sg.notes;if(sg.orgType&&!o.type)o.type=sg.orgType;upsertLocal("orgs",o);await save("orgs",o)}}
  else if(sg.kind==="tag_person"&&it&&p){it.people=[...new Set([...(it.people||[]),p.id])];await saveItem(it)}
  else if(sg.kind==="link_item"){const a=S.items.find(i=>i.id===sg.srcId),b=S.items.find(i=>i.id===sg.value);if(a&&b)await linkItems(a,b)}
  else if(sg.kind==="collection"&&it){const cid=await ensureEntity("colls",sg.value);it.colls=[...new Set([...(it.colls||[]),cid])];await saveItem(it)}
  if(p&&["other_name","preferred_name","place","person_organization"].includes(sg.kind)){upsertLocal("people",p);await save("people",p)}
  S.maint.mined=S.maint.mined.filter(x=>x.id!==sg.id);await saveMaint()}
function mnWhat(sg){const k=sg.kind;return k==="other_name"?"Other name “"+sg.value+"”":k==="preferred_name"?"Preferred name “"+sg.value+"”":k==="place"?"Lives in "+sg.value:k==="person_organization"?"Organization: "+sg.value+(sg.rel?" · "+sg.rel:"")+(sg.role?" · "+sg.role:"")+((sg.start||sg.end)?" · "+(fmtOD(sg.start)||"?")+" – "+(fmtOD(sg.end)||"present"):""):k==="new_person"?"New person: "+sg.value+(sg.notes?" ("+sg.notes+")":""):k==="new_organization"?"New organization: "+sg.value+(sg.notes?" ("+sg.notes+")":""):k==="link_item"?"Link to “"+(S.items.find(x=>x.id===sg.value)?shortOf(S.items.find(x=>x.id===sg.value)).slice(0,50):"another item")+"”":k==="tag_person"?"Tag "+(S.people.find(x=>x.id===sg.person)?dispName(S.people.find(x=>x.id===sg.person)):"a person")+" on this":"Add to collection “"+sg.value+"”"}
function mnFind(){const rows=(S.maint.mined||[]).filter(sg=>(!sg.person||S.people.some(p=>p.id===sg.person))&&!mIgn("mn|"+sg.id)).map(sg=>{const p=sg.person?S.people.find(x=>x.id===sg.person):null;
  const srcItem=sg.srcType==="item"?S.items.find(i=>i.id===sg.srcId):null;
  const from=srcItem?({task:"a task",note:"a note",event:"an event"})[srcItem.kind]+" “"+shortOf(srcItem).slice(0,40)+"”":sg.srcType==="person"?"a person record":sg.srcType==="org"?"an organization record":"a collection record";
  return{key:"mn|"+sg.id,go:srcItem?"item:"+srcItem.id:sg.srcType+":"+sg.srcId,dl:"Not Right",title:mnWhat(sg),sub:"Found in "+from+(sg.quote?" · “"+sg.quote+"”":""),acts:[{id:"apply",label:"Add This",cls:"pri",run:()=>applyMined(sg)}]}});
  return{rows}}
async function bgMine(){const m=S.maint;if(!S.ready||!S.sample||(m.mine||"suggest")==="off"||m.lastMine===today())return;m.lastMine=today();await saveMaint();const n=await mineNotes(12);if(n)render()}
/* ---------- organizations: bulk "a group of people belongs here" and AI-guessed types ---------- */
function matchPerson(name){const k=normNm(name);if(!k)return null;const hit=S.people.filter(p=>[p.name,dispName(p),...(p.akas||[]),...nicksOf(p)].some(n=>normNm(n)===k));return hit.length===1?hit[0]:null}
async function openOrgGroup(orgId){
  const o=S.orgs.find(x=>x.id===orgId);if(!o)return;const imgs=[];
  openModal(`<h3 style="margin-top:0">Add a group of people to ${esc(o.name)}</h3><p class="mute">Describe the group and paste names, one per line or in a sentence. Example: “They went to high school with me, class of 1996.” You can also add a photo of a yearbook or roster page. Nothing is saved until you confirm the list.</p>
   <textarea id="og_t" style="min-height:90px;width:100%" placeholder="Describe the group, then the names"></textarea>
   <div class="row" style="gap:var(--s2);margin:var(--s2) 0"><button id="og_img" type="button">Add a Photo</button><input type="file" id="og_fi" accept="image/*" multiple hidden><span id="og_ic" class="mute dsm"></span><span class="sp"></span><button class="pri" id="og_read">Read It</button><button id="og_x" type="button">Cancel</button></div><div id="og_out"></div>`,1);
  g("og_x").onclick=closeModal;g("og_img").onclick=()=>g("og_fi").click();
  g("og_fi").onchange=()=>{[...g("og_fi").files].forEach(f=>imgs.push(f));g("og_fi").value="";g("og_ic").textContent=imgs.length+" photo"+(imgs.length===1?"":"s")+" added"};
  g("og_read").onclick=async()=>{
    const txt=g("og_t").value.trim();if(!txt&&!imgs.length){toast("Add some text or a photo first.");return}
    g("og_read").disabled=true;g("og_read").textContent="Reading…";
    let r=null;
    if(S.sample){try{const blobs=[];for(const f of imgs.slice(0,4))blobs.push((await shrink(f,1600)).blob);
      const prompt=`The owner is adding people to the organization "${o.name}"${o.type?" ("+o.type+")":""}. Read their description and any images and extract: "relation" (how these people relate to it: student, teacher, employee, member, volunteer, alumnus… or empty), "title" (a job title only if one is stated, else empty), "start" and "end" (YYYY, or YYYY-MM-DD if exact; for "class of 1996" at a high school use 4 years: start 1992, end 1996; for a college 4 years too; empty if unknown), "notes" (short, or empty), and "people" (every person's full name as written, no titles like Mr., one entry per person). Never invent names. Description:\n${txt||"(none, use the images)"}\nReturn JSON {"relation":"","title":"","start":"","end":"","notes":"","people":["Full Name"]}`;
      if(blobs.length){const t=(await S.sample(prompt+"\n\nReply with the JSON only.",{images:blobs,json:true,modelTier:"default"})).text;const m=String(t).match(/\{[\s\S]*\}/);r=m?JSON.parse(m[0]):null}else r=await S.sample.json(prompt,{modelTier:"default"})}catch(e){r=null}}
    if(!r){r={relation:"",title:"",start:"",end:"",notes:"",people:txt.split(/[\n;,]+/).map(x=>x.trim()).filter(x=>/^[A-Za-z][\w.'’ -]+$/.test(x)&&x.split(/\s+/).length<=4)}}
    const names=[...new Set((r.people||[]).map(x=>String(x).trim()).filter(Boolean))];
    g("og_read").remove();
    g("og_out").innerHTML=`<div class="f"><label>Relationship</label><input id="og_rel" list="orgrels" value="${esc(r.relation||"")}" placeholder="student, employee…"><label>Title</label><input id="og_role" value="${esc(r.title||"")}" placeholder="optional"><label>Start</label><div class="row"><input type="date" id="og_sd" value="${/^\d{4}-\d\d-\d\d$/.test(r.start||"")?esc(r.start):""}"><span class="mute dsm">or year</span><input type="number" id="og_sy" style="width:90px" value="${/^\d{4}$/.test(r.start||"")?esc(r.start):""}"></div><label>End</label><div class="row"><input type="date" id="og_ed" value="${/^\d{4}-\d\d-\d\d$/.test(r.end||"")?esc(r.end):""}"><span class="mute dsm">or year</span><input type="number" id="og_ey" style="width:90px" value="${/^\d{4}$/.test(r.end||"")?esc(r.end):""}"></div><label>Notes</label><input id="og_n" value="${esc(r.notes||"")}"></div><datalist id="orgrels">${ORG_RELS.map(x=>`<option value="${x}"></option>`).join("")}</datalist>
      <b>${names.length} ${names.length===1?"person":"people"} found</b><p class="mute dsm">Existing people are matched by name. Untick anyone who isn't right. People marked New get a record.</p>
      <div style="max-height:34vh;overflow:auto">${names.map((n,i)=>{const m=matchPerson(n);return`<label class="row" style="gap:8px;margin:3px 0"><input type="checkbox" data-i="${i}" checked> <span>${esc(n)}</span> <span class="chip ${m?"mu":""}">${m?"Existing: "+esc(dispName(m)):"New"}</span></label>`}).join("")||"<p class=\"mute\">No names found.</p>"}</div>
      <div class="row" style="margin-top:8px"><button class="pri" id="og_go" ${names.length?"":"disabled"}>Add them to ${esc(o.name)}</button></div>`;
    const go=g("og_go");if(go)go.onclick=async()=>{
      const q=i=>g(i).value.trim(),start=validOD(q("og_sd")||q("og_sy")),end=validOD(q("og_ed")||q("og_ey")),rel=q("og_rel"),role=q("og_role"),notes=q("og_n");
      go.disabled=true;let made=0,added=0;
      for(const cb of g("og_out").querySelectorAll("input[data-i]:checked")){const n=names[+cb.dataset.i];let p=matchPerson(n);
        if(!p){if(isIgnored(n))continue;const x=splitName(n);p={id:slug(n)+"-"+Math.random().toString(36).slice(2,5),name:n,first:x.first,last:x.last,area:"Unsorted",areaGuess:true,created:Date.now()};made++}
        p.orgs=p.orgs||orgsOf(p).map(e=>({...e}));
        if(p.orgs.some(e=>e.org===o.id&&(e.start||"")===start))continue;
        p.orgs.push({id:uid("po"),org:o.id,name:o.name,rel,role,start,end,notes});syncCurrentOrg(p);upsertLocal("people",p);await save("people",p);added++}
      closeModal();render();toast("Added "+added+" "+(added===1?"person":"people")+(made?" ("+made+" new)":"")+" to "+o.name+".",5000)}
  }}
function tyFind(){const rows=S.orgs.filter(o=>!o.type&&!mIgn("ty|"+o.id)).map(o=>{const gs=(S.maint.orgTypeGuess||{})[o.id],n=S.people.filter(p=>orgsOf(p).some(e=>e.org===o.id)).length;
  return{key:"ty|"+o.id,go:"org:"+o.id,dl:"Leave",title:o.name,sub:(n?n+" "+(n===1?"person":"people")+" · ":"")+(gs?"The AI guesses: "+gs:"No type yet"),acts:gs?[{id:"set",label:"Set type: "+gs,cls:"pri",run:async()=>{o.type=gs;upsertLocal("orgs",o);await save("orgs",o)}}]:[]}});
  return{rows}}
async function guessOrgTypes(){if(!S.sample)return 0;const m=S.maint;m.orgTypeGuess=m.orgTypeGuess||{};
  const todo=S.orgs.filter(o=>!o.type&&!m.orgTypeGuess[o.id]).slice(0,40);if(!todo.length)return 0;
  const info=todo.map(o=>({name:o.name,note:String(o.note||"").slice(0,120),people:S.people.filter(p=>orgsOf(p).some(e=>e.org===o.id)).slice(0,4).map(p=>{const e=orgsOf(p).find(z=>z.org===o.id);return[e.rel,e.role].filter(Boolean).join(" ")}).filter(Boolean)}));
  const out=await S.sample.json(`Classify each organization as one of: ${ORG_TYPES.join(", ")}. Use its name, note and what its people do. Only answer when reasonably sure; skip otherwise. Return JSON {"types":[{"name":"exact name","type":"one of the types"}]}.\n${JSON.stringify(info)}`,{modelTier:"quick"});
  let n=0;for(const x of(out&&out.types)||[]){const o=todo.find(z=>z.name===x.name);if(o&&ORG_TYPES.includes(x.type)){m.orgTypeGuess[o.id]=x.type;n++}}
  await saveMaint();S._mm=null;return n}
/* ---------- "Find more about this": a sweep for one person, organization, event or collection ---------- */
const reWord=t=>new RegExp("(^|[^A-Za-z0-9])"+reEsc(t)+"(?![A-Za-z0-9])","i");
function focusSource(i,why){return{type:"item",id:i.id,key:"focus:"+i.id+":"+Date.now(),text:(cleanTitle(i).t+"\n"+(i.detail||"")).slice(0,1500),ctx:i.kind+" dated "+i.date+"; people tagged: "+((i.people||[]).map(pfull).join("; ")||"none")+"; collections: "+((i.colls||[]).map(cname).join("; ")||"none")+(why?"; "+why:""),rank:i.date||""}}
function addFocusSug(sg){const m=S.maint;sg.sig=sg.sig||(sg.srcType+":"+sg.srcId+"|"+sg.kind+"|"+(sg.person||"")+"|"+String(sg.value||"").toLowerCase());let ex=m.mined.find(x=>x.sig===sg.sig);if(!ex){sg.id=uid("ms");sg.at=Date.now();m.mined.push(sg);ex=sg}S._focus.push(ex)}
async function findMore(view,id){
  S._focus=[];const kindName=({person:"person",org:"organization",event:"event",coll:"collection"})[view]||"record";
  const obj=view==="person"?S.people.find(x=>x.id===id):view==="org"?S.orgs.find(x=>x.id===id):view==="coll"?S.colls.find(x=>x.id===id):S.items.find(x=>x.id===id);if(!obj)return;
  const title=view==="person"?dispName(obj):view==="event"?cleanTitle(obj).t:obj.name;
  openModal(`<h3 style="margin-top:0">Find more about ${esc(title)}</h3><p class="mute" id="fm_s">Searching your records…</p><div id="fm_b" style="max-height:56vh;overflow:auto"></div><div class="row" style="margin-top:8px">${view==="person"&&S.mcp?`<button id="fm_g">Look Up in Google</button>`:""}<span class="sp"></span><button class="pri" id="fm_x">Close</button></div>`,1);
  g("fm_x").onclick=()=>{closeModal();render()};if(g("fm_g"))g("fm_g").onclick=()=>openGLook(id);
  const items=V().filter(i=>!i.sensitive&&!i.archivedAt);let src=[],keep=null;
  try{
    if(view==="person"){const terms=nameTerms().filter(a=>a[1]===id).map(a=>a[0]).filter(t=>t.length>=3),res=terms.map(reWord);
      const hits=items.filter(i=>!(i.people||[]).includes(id)&&res.some(r=>r.test(cleanTitle(i).t+" "+(i.detail||""))));
      hits.slice(0,40).forEach(i=>{const tx=cleanTitle(i).t+" "+(i.detail||""),r=res.find(x=>x.test(tx)),m=r&&tx.match(r),q=m?tx.slice(Math.max(0,m.index-30),m.index+60).replace(/\s+/g," "):"";addFocusSug({srcType:"item",srcId:i.id,person:id,kind:"tag_person",value:"",quote:q})});
      src=[...hits.slice(0,8),...items.filter(i=>(i.people||[]).includes(id)).sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,5)].map(i=>focusSource(i));
      if(obj.context||obj.note)src.push({type:"person",id:obj.id,key:"focus:p:"+Date.now(),text:[obj.context,obj.note].filter(Boolean).join("\n"),ctx:"record for "+obj.name,rank:"9"});
      keep=(x,p)=>(p&&p.id===id)||x.kind==="new_organization"}
    else if(view==="org"){const low=obj.name.toLowerCase(),re=reWord(obj.name);
      const hits=items.filter(i=>re.test(cleanTitle(i).t+" "+(i.detail||""))),pr=S.people.filter(p=>re.test([p.context,p.note].filter(Boolean).join(" ")));
      src=[...hits.slice(0,10).map(i=>focusSource(i,"mentions "+obj.name)),...pr.slice(0,4).map(p=>({type:"person",id:p.id,key:"focus:p:"+p.id+Date.now(),text:[p.context,p.note].filter(Boolean).join("\n"),ctx:"record for "+p.name,rank:"9"}))];
      keep=(x)=>(x.kind==="person_organization"&&String(x.value||x.org||"").toLowerCase()===low)||x.kind==="new_person"}
    else if(view==="event"){const e=obj,td=pd(e.date),tk=new Set((cleanTitle(e).t.toLowerCase().match(/[a-z0-9]{4,}/g)||[]).filter(w=>!EV_STOP.has(w)));
      items.filter(i=>i.id!==e.id&&!mLinked(i,e)&&i.kind!=="event"&&Math.abs((pd(i.date)-td)/864e5)<=7).forEach(i=>{const it2=new Set((cleanTitle(i).t+" "+(i.detail||"")).toLowerCase().match(/[a-z0-9]{4,}/g)||[]),n=[...tk].filter(w=>it2.has(w)).length,sp=(i.people||[]).filter(x=>(e.people||[]).includes(x)).length;
        if(n>=1&&(n+sp>=2)||sp>=2)addFocusSug({srcType:"item",srcId:i.id,person:"",kind:"link_item",value:e.id,quote:n?"shares "+[...tk].filter(w=>it2.has(w)).slice(0,3).join(", "):"same people"})})}
    else if(view==="coll"){const re=reWord(obj.name);items.filter(i=>!(i.colls||[]).includes(id)&&re.test(cleanTitle(i).t+" "+(i.detail||""))).slice(0,30).forEach(i=>addFocusSug({srcType:"item",srcId:i.id,person:"",kind:"collection",value:obj.name,quote:""}))}
    if(src.length&&S.sample){g("fm_s").textContent="Reading what I found…";await mineNotes(src.length,{src,keep})}
  }catch(e){}
  const list=[...new Map(S._focus.map(x=>[x.id,x])).values()].filter(sg=>S.maint.mined.some(m=>m.id===sg.id));
  await saveMaint();
  const paint=()=>{const L=list.filter(sg=>S.maint.mined.some(m=>m.id===sg.id));g("fm_s").textContent=L.length?L.length+" suggestion"+(L.length===1?"":"s")+" for "+title+". Nothing changes until you press Add this.":"Nothing new found for "+title+".";
    g("fm_b").innerHTML=L.map(sg=>{const si=sg.srcType==="item"?S.items.find(i=>i.id===sg.srcId):null;return`<div class="trr"><div class="trt"><b>${esc(mnWhat(sg))}</b><div class="mute dsm">${si?"In “"+esc(shortOf(si).slice(0,50))+"”":"In a "+esc(sg.srcType)+" record"}${sg.quote?" · “"+esc(sg.quote)+"”":""}</div></div><div class="tra"><button data-fa="add" data-id="${esc(sg.id)}">Add This</button><button class="lnk" data-fa="no" data-id="${esc(sg.id)}">Not Right</button></div></div>`}).join("")};
  paint();
  g("fm_b").onclick=async e=>{const b=e.target.closest("button[data-fa]");if(!b)return;const sg=S.maint.mined.find(x=>x.id===b.dataset.id);if(!sg)return;b.disabled=true;
    if(b.dataset.fa==="add")await applyMined(sg);else{S.maint.mined=S.maint.mined.filter(x=>x.id!==sg.id);await saveMaint()}paint()}}
/* ---------- tasks that fit now, or have slipped: suggested moves between Someday, a month, this week and today ---------- */
const FIT_DEST_LABEL=d=>d==="today"?"Today":d==="week"?"This Week":d==="someday"?"Someday":/^\d{4}-\d\d$/.test(d)?"Month of "+MON[+d.slice(5)-1]+(d.slice(0,4)!==String(new Date().getFullYear())?" "+d.slice(0,4):""):d;
async function applyFit(it,dest){
  if(it.list==="someday"||it.list==="waiting")setList(it,"next");
  if(dest==="today"){it.due=today();delete it.monthly}
  else if(dest==="week"){it.due=addDays(weekStart(today()),6);delete it.monthly}
  else if(dest==="someday"){setList(it,"someday");it.due=null;delete it.monthly}
  else if(/^\d{4}-\d\d$/.test(dest)){it.monthly=true;it.due=dest+"-01"}
  await saveItem(it)}
function fitCandidates(max){const t=today(),end=addDays(weekStart(t),6),sugs=S.maint.fitSugs||{};
  return V().filter(i=>i.kind==="task"&&isOpen(i)&&!i.sensitive&&!mIgn("sf|"+i.id)&&(!sugs[i.id]||Date.now()-sugs[i.id].at>14*864e5)&&(i.list==="someday"||i.monthly||(tday(i)&&tday(i)>end)||!tday(i))).sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,max||25)}
async function reviewFit(max){
  const m=S.maint;if(!S.sample)return 0;const cand=fitCandidates(max);if(!cand.length)return 0;
  const t=today(),ws=weekStart(t),we=addDays(ws,6),evs=V().filter(e=>e.kind==="event"&&!e.archivedAt&&e.date>=t&&e.date<=addDays(t,14)).slice(0,60).map(e=>e.date+" "+(cleanTitle(e).time||e.time||"")+" "+cleanTitle(e).t.slice(0,70)+((e.people||[]).length?" ("+(e.people||[]).slice(0,3).map(pname).join(", ")+")":"")).join("\n");
  const tasks=cand.map(i=>({id:i.id,text:cleanTitle(i).t.slice(0,120),detail:String(i.detail||"").slice(0,100),where:i.list==="someday"?"Someday":i.monthly?"Month of "+monthOf(i.due):i.due?"due "+i.due:"no date",people:(i.people||[]).slice(0,3).map(pname),added:i.created?ymd(new Date(i.created)):""}));
  let out=null;try{out=await S.sample.json(`You help a planner decide when parked tasks belong. Today is ${t}. The calendar week runs ${ws} to ${we}. The current month is ${monthOf(t)}.
Upcoming events (next 14 days):\n${evs||"(none)"}
For each task decide: "today" (clearly needed today), "week" (relates to something happening this calendar week or is naturally timed for it), a month as "YYYY-MM" (belongs to that month for a concrete reason such as the season, a deadline in its text, or an event then), or "keep" (no change). Suggest a move only with a concrete reason; most tasks should stay. Return JSON {"suggestions":[{"id":"task id","dest":"today|week|YYYY-MM|keep","reason":"one short sentence naming the reason"}]} with at most 12 non-keep.\nTasks:\n${JSON.stringify(tasks)}`,{modelTier:"default"})}catch(e){return 0}
  let n=0;m.fitSugs=m.fitSugs||{};
  for(const x of(out&&out.suggestions)||[]){const it=cand.find(c=>c.id===x.id);if(!it)continue;const d=String(x.dest||"");m.fitSugs[it.id]={at:Date.now(),dest:/^(today|week|keep)$/.test(d)||/^\d{4}-\d\d$/.test(d)?d:"keep",reason:String(x.reason||"").slice(0,160)};if(m.fitSugs[it.id].dest!=="keep")n++}
  cand.forEach(i=>{if(!m.fitSugs[i.id])m.fitSugs[i.id]={at:Date.now(),dest:"keep",reason:""}});
  await saveMaint();S._mm=null;return n}
function fitFind(){const t=today(),rows=[],sugs=S.maint.fitSugs||{},nm=addDays(t.slice(0,8)+"01",32).slice(0,7);
  const row=(it,dest,why,kind)=>{const key="sf|"+it.id+"|"+dest;if(mIgn("sf|"+it.id)||mIgn(key))return;
    const here=it.list==="someday"?"Someday":it.monthly?"Month of "+monthOf(it.due):it.due?"Due "+shortDate(it.due):"No date";
    rows.push({key,itemId:it.id,go:"item:"+it.id,dl:"Keep as is",title:"“"+shortOf(it).slice(0,80)+"”",sub:here+" · "+kind+": "+FIT_DEST_LABEL(dest)+(why?" · "+why:""),acts:[{id:"move",label:"Move to "+FIT_DEST_LABEL(dest),cls:"pri",run:()=>applyFit(it,dest)}]})};
  Object.entries(sugs).forEach(([id,sg])=>{const it=S.items.find(i=>i.id===id);if(!it||!isOpen(it)||it.kind!=="task"||sg.dest==="keep")return;
    if(sg.dest==="today"&&tday(it)===t)return;if(sg.dest==="week"&&tday(it)&&tday(it)<=addDays(weekStart(t),6)&&tday(it)>=t&&!it.monthly&&it.list!=="someday")return;if(/^\d{4}-\d\d$/.test(sg.dest)&&it.monthly&&monthOf(it.due)===sg.dest)return;
    row(it,sg.dest,sg.reason,"Fits")});
  const end=addDays(weekStart(t),6);
  V().filter(i=>i.kind==="task"&&isOpen(i)&&(carriedN(i)-(i.carryAck||0))>=3&&i.list!=="someday"&&!(i.monthly&&monthOf(i.due)>monthOf(t))).forEach(it=>{
    const n=carriedN(it)-(it.carryAck||0),dest=n>=6?"someday":nm;row(it,dest,"moved "+n+" times without getting done","Slipped")});
  return{rows}}
async function bgFit(){const m=S.maint;if(!S.ready||!S.sample||(m.mine||"suggest")==="off"||m.lastFit===today())return;m.lastFit=today();await saveMaint();const n=await reviewFit(25);if(n)render()}
/* ---------- keep the items made from a note carrying the note's information ---------- */
function derivedFrom(note){return V().filter(i=>i.id!==note.id&&(i.kind==="event"||i.kind==="task")&&(i.parent===note.id||mLinked(i,note)))}
function sourceNoteOf(i){if(i.parent){const n=S.items.find(x=>x.id===i.parent&&x.kind==="note");if(n)return n}return S.items.find(n=>n.kind==="note"&&n.journal&&mLinked(n,i))||null}
async function noteToItemsAI(note,items){
  const out=await S.sample.json(`A planner note and the events and tasks made from it. For each item, write what to ADD to its description from the note: every relevant fact the note gives about that item (what happened, who was there, where, what was said or decided, names and numbers), copied or tightly condensed, as short paragraphs or bullets. Leave out what the description already says. Also list the full names of people the note ties to the item. Return JSON {"items":[{"id":"item id","add":"Markdown to add, or empty","people":["Full Name"]}]}.
NOTE (${note.date}):
${(cleanTitle(note).t+"\n"+(note.detail||"")).slice(0,12000)}
ITEMS:
${JSON.stringify(items.map(i=>({id:i.id,kind:i.kind,title:cleanTitle(i).t,date:i.date,time:i.time||"",description:String(i.detail||"").slice(0,800),people:(i.people||[]).map(pfull)})))}`,{modelTier:"default"});
  return(out&&out.items)||[]}
async function applyNoteAdd(i,add,people){
  const a=String(add||"").trim();if(a&&!String(i.detail||"").includes(a))i.detail=((i.detail||"").trim()?i.detail.trim()+"\n\n":"")+a;
  for(const n of people||[]){const m=matchPerson(n);if(m)i.people=[...new Set([...(i.people||[]),m.id])]}
  await saveItem(i)}
async function resyncFromNote(noteId){
  const note=S.items.find(i=>i.id===noteId);if(!note||!S.sample){toast("AI is not available here.");return}
  const items=derivedFrom(note);if(!items.length){toast("Nothing is linked to this note yet.");return}
  openModal(`<h3 style="margin-top:0">Update linked items from this note</h3><p class="mute" id="rs_s">Reading the note and ${items.length} linked item${items.length===1?"":"s"}…</p><div id="rs_b" style="max-height:56vh;overflow:auto"></div><div class="row" style="margin-top:var(--s2)"><span class="sp"></span><button id="rs_c">Close</button><button class="pri" id="rs_ok" disabled>Apply Selected</button></div>`,1);
  g("rs_c").onclick=closeModal;let res=[];
  try{res=await noteToItemsAI(note,items)}catch(e){g("rs_s").textContent="The AI couldn't read this right now. Try again in a moment.";return}
  const rows=items.map(i=>({i,r:res.find(x=>x.id===i.id)||{}})).filter(x=>String(x.r.add||"").trim());
  g("rs_s").textContent=rows.length?"Review what will be added to each item. Edit it if you like; untick anything you don't want.":"Every linked item already has what the note says about it.";
  g("rs_b").innerHTML=rows.map(({i,r},n)=>`<div class="panel" style="margin:var(--s2) 0"><label class="row" style="gap:var(--s2)"><input type="checkbox" data-n="${n}" checked><b>${esc(cleanTitle(i).t)}</b><span class="mute dsm">${esc(({event:"Event",task:"Task"})[i.kind])} · ${esc(i.date?shortDate(i.date):"")}</span></label><textarea data-ta="${n}" style="width:100%;min-height:90px;margin-top:var(--s1)">${esc(String(r.add||"").trim())}</textarea>${(r.people||[]).length?`<div class="mute dsm">People: ${esc(r.people.join(", "))}</div>`:""}</div>`).join("");
  g("rs_ok").disabled=!rows.length;
  g("rs_ok").onclick=async()=>{g("rs_ok").disabled=true;let n=0;for(const cb of g("rs_b").querySelectorAll("input[data-n]:checked")){const k=+cb.dataset.n,row=rows[k];await applyNoteAdd(row.i,g("rs_b").querySelector('[data-ta="'+k+'"]').value,row.r.people);n++}closeModal();render();toast("Updated "+n+" item"+(n===1?"":"s")+" from the note.")}}
function rsFind(){const rows=V().filter(i=>(i.kind==="event"||i.kind==="task")&&!String(i.detail||"").trim()&&!mIgn("rs|"+i.id)).map(i=>({i,n:sourceNoteOf(i)})).filter(x=>x.n).slice(0,500).map(({i,n})=>({key:"rs|"+i.id,go:"item:"+i.id,dl:"Leave it",title:"“"+shortOf(i).slice(0,70)+"”",sub:({event:"Event",task:"Task"})[i.kind]+" · "+shortDate(i.date)+" · made from “"+shortOf(n).slice(0,50)+"”, but has no description",acts:[{id:"fill",label:"Pull Details from the Note",cls:"pri",run:async()=>{const r=(await noteToItemsAI(n,[i])).find(x=>x.id===i.id);if(!r||!String(r.add||"").trim())throw new Error("none");await applyNoteAdd(i,r.add,r.people)}}]}));
  return{rows}}
/* background enrichment: once a day, a few people at a time (setting: off / suggest / automatic) */
async function bgEnrich(){
  const m=S.maint;if(!S.ready||!S.mcp)return;const mode=m.enrich||"suggest";if(mode==="off"||m.lastEnrich===today())return;
  try{const st=await window.tabulaGoogle.status();if(!st.connected)return}catch(e){return}
  m.lastEnrich=today();await saveMaint();await ensureGContacts();
  if(mode==="auto"){let n=0;for(const p of S.people){if(n>=25)break;if(p.isSelf||p.ignored||p.kind==="group"||p.gAuto)continue;const c=contactFor(p);if(!c)continue;
      const d=gDetails(p,c),ks=Object.keys(d).filter(k=>k!=="ptypeWhy");if(!ks.length)continue;
      const prev={};ks.forEach(k=>{prev[k]=k==="ptype"?(p.ptype||[]):(p[k]||"")});prev.org=p.org||null;
      await applyGDetails(p,d);p.gAuto={at:Date.now(),fields:ks,prev};upsertLocal("people",p);await save("people",p);n++}
    if(n)toast("Filled in details for "+n+" "+(n===1?"person":"people")+" from Google Contacts. Undo from the Sweeps page.",7000)}
  const need=S.people.filter(p=>!p.isSelf&&!p.ignored&&p.kind!=="group"&&!p.email&&pLast(p)&&!contactFor(p)&&!m.gmailGuess[p.id]&&!m.gmailTried[p.id]).slice(0,5);
  for(const p of need){m.gmailTried[p.id]=Date.now();try{const r=(await S.mcp.callTool("Gmail","person_lookup",{name:p.name,email:""})).payload;if(r&&r.addresses&&r.addresses.length===1&&r.total>=2)m.gmailGuess[p.id]={email:r.addresses[0],n:r.total}}catch(e){break}}
  await saveMaint();S._mm=null;render()}
async function undoGAuto(id){const p=S.people.find(x=>x.id===id);if(!p||!p.gAuto)return;const g0=p.gAuto;
  for(const k of g0.fields){if(k==="ptype"){p.ptype=g0.prev.ptype||[];p.ptypeAuto=false}else if(k==="company"){p.company=g0.prev.company||"";p.org=g0.prev.org||null}else p[k]=g0.prev[k]||""}
  delete p.gAuto;p.gAutoUndone=true;upsertLocal("people",p);await save("people",p);toast("Undone for "+p.name);render()}
async function openGLook(id){
  const p=S.people.find(x=>x.id===id);if(!p||!S.mcp)return;
  openModal(`<h3 style="margin-top:0">Look up ${esc(p.name)} in Google</h3><p class="mute" id="gl_s">Checking your contacts and email…</p><div id="gl_b"></div><div class="row"><span class="sp"></span><button id="gl_x">Close</button></div>`);
  g("gl_x").onclick=closeModal;const st=g("gl_s"),bx=g("gl_b");
  let c=null,mail=null,err="";
  try{await ensureGContacts();c=contactFor(p)}catch(e){}
  if(S.gcErr==="scope_missing")err="Contacts aren't allowed yet. Reconnect Google on the Data page to allow them.";
  try{mail=(await S.mcp.callTool("Gmail","person_lookup",{name:p.name,email:p.email||""})).payload}catch(e){err=err||(e&&e.code==="scope_missing"?"Reconnect Google to allow this.":"Couldn't search email ("+((e&&e.code)||"error")+").")}
  let sig=null;
  if(mail&&mail.signature&&S.sample){try{sig=await S.sample.json("Extract contact details for "+p.name+" from this email signature or message tail. Only use what is written. Return JSON {\"title\":\"job title or empty\",\"company\":\"organization or empty\",\"phone\":\"phone or empty\"}.\n\n"+mail.signature,{modelTier:"quick"})}catch(e){}}
  const cc=c||{emails:[],phones:[],org:"",title:""};
  const em=(mail&&mail.addresses&&mail.addresses[0])||"";
  const merged={emails:cc.emails&&cc.emails.length?cc.emails:(em?[em]:[]),phones:cc.phones&&cc.phones.length?cc.phones:(sig&&sig.phone?[sig.phone]:[]),org:cc.org||(sig&&sig.company)||"",title:cc.title||(sig&&sig.title)||""};
  const d=gDetails(p,merged);const keys=Object.keys(d).filter(k=>k!=="ptypeWhy");
  const src=k=>c&&((k==="email"&&cc.emails.length)||(k==="phone"&&cc.phones.length)||(k==="company"&&cc.org)||(k==="role"&&cc.title))?"Google Contacts":"email";
  const lab={email:"Email",phone:"Phone",company:"Organization",role:"Role",ptype:"Work or personal"};
  st.textContent=err||(keys.length?"Found something. Tick what is right; nothing changes until you press Add.":"Nothing new to add"+(c||mail&&mail.total?".":", and no match found in contacts or email."));
  bx.innerHTML=keys.map(k=>`<label class="row" style="gap:8px;margin:4px 0"><input type="checkbox" data-gk="${k}" checked> <b>${lab[k]}</b> ${esc(k==="ptype"?d.ptype+" (a guess: "+d.ptypeWhy+")":d[k])} <span class="mute dsm">${k==="ptype"?"":"from "+src(k)}</span></label>`).join("")
    +(mail&&mail.total?`<p class="mute dsm">${mail.total} message${mail.total===1?"":"s"} in your email${mail.lastDate?", latest "+esc(shortDate(ymd(new Date(mail.lastDate)))):""}. Recent subjects: ${esc((mail.subjects||[]).filter(Boolean).slice(0,3).join(" · "))}</p>`:"")
    +(keys.length?`<div class="row"><button class="pri" id="gl_ok">Add Selected</button></div>`:"");
  const ok=g("gl_ok");if(ok)ok.onclick=async()=>{const pick={};bx.querySelectorAll("input[data-gk]:checked").forEach(i=>{pick[i.dataset.gk]=d[i.dataset.gk]});if(pick.ptype)pick.ptypeWhy=d.ptypeWhy;await applyGDetails(p,pick);closeModal();render();toast("Details added. Confirm them in people review.")}
}
/* ---------- mail: recent Gmail becomes Inbox proposals, one email at a time ---------- */
async function loadMailSeen(){if(S.mailSeen)return;S.mailSeen=[];try{const d=await S.db.doc("meta/mailseen").get();if(d.exists)S.mailSeen=(d.data()||{}).ids||[]}catch(e){}}
async function pullMail(){
  if(!S.sample)return 0;await loadMailSeen();
  const IB=window.tabulaInbound,fa=IB&&S.gs&&S.gs.connected?IB.captureAddress(S.gs.email):"";
  const r=(await S.mcp.callTool("Gmail","search_messages",{q:"newer_than:2d in:inbox -category:promotions -category:social -category:forums"+(IB?IB.notForwarded(fa):""),max:10})).payload;
  const msgs=((r&&r.messages)||[]).filter(m=>!S.mailSeen.includes(m.id)).slice(0,8);let n=0;
  for(const m of msgs){
    const from=String(m.from||"").replace(/<.*>/,"").replace(/"/g,"").trim()||"someone";
    try{const res=await engineRun({type:"email",text:"From: "+m.from+"\nSubject: "+m.subject+"\nDate: "+m.date+"\n\n"+(m.body||m.snippet),day:today(),what:"an email"});
      const f=await engineFile((res&&res.outputs)||[],{type:"email",day:today(),src:{name:"Gmail: "+String(m.subject||"(no subject)").slice(0,60),loc:from,link:"https://mail.google.com/mail/u/0/#inbox/"+m.threadId},reason:"From an email from "+from+": “"+String(m.subject||"").slice(0,70)+"”"});
      n+=f.n+f.auto}catch(e){continue}
    S.mailSeen.push(m.id)}
  S.mailSeen=S.mailSeen.slice(-300);try{await S.db.doc("meta/mailseen").set({ids:S.mailSeen})}catch(e){}
  return n}
/* ---------- forwarded email: mail sent or forwarded to the owner's name+capture@ address becomes a capture (src/inbound.ts).
   Checked when the app opens or comes back, at most every 10 minutes. Each email becomes an "incoming" draft, which
   sendWaiting processes like a Shortcut capture. The seen list is read fresh first and saved before the drafts, so a second
   open device doesn't make the same capture twice. ---------- */
let FWD_AT=0;
async function pullForwarded(force){
  const IB=window.tabulaInbound,G=window.tabulaGoogle;
  if(!IB||!G||!S.mcp||!S.ready||!S.db||document.hidden||navigator.onLine===false)return 0;
  if(!force&&Date.now()-FWD_AT<10*60e3)return 0;FWD_AT=Date.now();
  if(!S.gs||S.gs.connected===undefined){try{S.gs=await G.status()}catch(e){return 0}}
  const addr=S.gs&&S.gs.connected?IB.captureAddress(S.gs.email):"";if(!addr)return 0;
  let r;try{r=(await S.mcp.callTool("Gmail","search_messages",{q:IB.forwardedQuery(addr),max:10,bodyMax:20000})).payload}catch(e){return 0}
  S.mailSeen=S.mailSeen||[];try{const d=await S.db.doc("meta/mailseen").get();if(d.exists)S.mailSeen=[...new Set([...S.mailSeen,...((d.data()||{}).ids||[])])]}catch(e){return 0}
  const fresh=((r&&r.messages)||[]).filter(m=>m&&m.id&&!S.mailSeen.includes(m.id)).reverse();if(!fresh.length)return 0;
  S.mailSeen=[...S.mailSeen,...fresh.map(m=>m.id)].slice(-300);try{await S.db.doc("meta/mailseen").set({ids:S.mailSeen})}catch(e){return 0}
  let n=0;for(const m of fresh){const text=IB.forwardedText(m);if(!text)continue;const now=Date.now();
    await draftSave({id:"dm"+String(m.id).replace(/[^A-Za-z0-9]/g,"").slice(0,40),text,pill:"auto",created:now,updated:now,src:"Email",status:"incoming"});n++}
  if(n)sendWaiting();
  return n}
window.addEventListener("online",()=>pullForwarded());
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pullForwarded()});
/* /?capture, a long-press Quick Capture or something shared to the app (manifest share target): open a capture with that text */
function launchCapture(){const IB=window.tabulaInbound;if(!IB)return;const L=IB.launchIntent(location.href);if(!L)return;
  history.replaceState(null,"",L.clean);
  if(!L.text){openNew();return}
  const now=Date.now(),D={id:uid("d"),text:L.text,pill:"auto",created:now,updated:now,day:today()};draftPutLocal(D);openNew(undefined,undefined,D.id)}
/* ---------- which sphere: the calendar, the people, past items and the wording all vote ---------- */
const SPH_STOP=new Set("this that with from have they them then than were been will would could should about after before into over under your their there here what when where which while also just like some more most only very much many such each other another again still back down even well need needs make made going went come came take took want wants call called talk talked meeting meet email text send sent follow check update review plan prepare finish write work week today tomorrow yesterday morning afternoon evening night".split(" "));
function sphIndex(){const n=S.items.length;if(S._sphIdx&&S._sphIdx.n===n)return S._sphIdx.m;const m=new Map();
  S.items.forEach(i=>{if(i.archivedAt||!i.sphere||!SPHERES.includes(i.sphere)||i.sensitive)return;
    new Set(((cleanTitle(i).t||"")+" "+String(i.detail||"").slice(0,100)).toLowerCase().match(/[a-z0-9]{4,}/g)||[]).forEach(w=>{if(SPH_STOP.has(w))return;let e=m.get(w);if(!e){e={};m.set(w,e)}e[i.sphere]=(e[i.sphere]||0)+1})});
  S._sphIdx={n,m};return m}
/* keywords now live on the sphere tags (Library › Tags › a sphere › Signals); the first sphere in tree order whose words appear wins */
const kwSphere=t=>sphereOfTag(TG.keywordTags(t,tagCat(),TG.ROOT_SPHERES)[0]);
/* a person's tags decide their sphere (a group such as Family counts as the sphere it sits under); the old area is the fallback
   until the person has tags */
function sphereOfPerson(p){if(!p)return null;if(Array.isArray(p.tags)&&p.tags.length){const s=TG.sphereOfTags(p.tags,tagCat());if(s)return s}
  {const s=sphereOfOrg(orgOfP(p));if(s)return s}
  const a=p.area;if(a==="Veracross")return SPHERES[0];if(a==="Gordon College")return SPHERES[1];if(a==="Asbury Grove")return SPHERES[2];if(a==="Core Homeschool")return SPHERES[3];
  if(/veracross/i.test(p.company||""))return SPHERES[0];if(/gordon/i.test(p.company||""))return SPHERES[1];return null}
function guessSphere(ctx){
  const sc={},why={},m=S.maint,add=(sp,v,w)=>{if(!SPHERES.includes(sp))return;sc[sp]=(sc[sp]||0)+v;(why[sp]=why[sp]||[]).push(w)};
  if(ctx.cal){const l=sphereOfTag(TG.signalTag("calendars",ctx.cal,tagCat()))||(m.calSphere||{})[ctx.cal];if(l)add(l,3,"calendar “"+ctx.cal+"”");const k=normNm(ctx.cal);
    if(k){const hit=SPHERES.find(sp=>{const sn=normNm(sphName(sp));return sn&&(sn===k||(k.length>=4&&(sn.includes(k)||k.includes(sn))))});if(hit)add(hit,3,"calendar name")}
    else if(/^Calendar$/.test(ctx.cal))add(SPHERES[0],0.5,"calendar")}
  let pc=0;(ctx.attendees||[]).forEach(a=>{const name=typeof a==="string"?a:(a.name||""),email=typeof a==="string"?(a.includes("@")?a:""):(a.email||"");
    const dom=(email.split("@")[1]||"").toLowerCase();if(dom&&!CONSUMER_DOM.test(dom)){const ds=sphereOfTag(TG.signalTag("domains",dom,tagCat()))||(m.domSphere||{})[dom];if(ds)add(ds,2,"attendee at "+dom)}
    const per=S.people.find(q=>!q.isSelf&&normNm(name)&&[q.name,dispName(q)].some(n=>normNm(n)===normNm(name)));const sp=sphereOfPerson(per);if(sp&&pc<2){add(sp,1.5,per.name.split(" ")[0]+" works there");pc++}});
  const idx=sphIndex(),ts={};
  new Set(((ctx.title||"")+" "+(ctx.detail||"")).toLowerCase().match(/[a-z0-9]{4,}/g)||[]).forEach(w=>{const e=idx.get(w);if(!e)return;const tot=Object.values(e).reduce((a,b)=>a+b,0),wg=Math.min(1,tot/3);Object.entries(e).forEach(([sp,c])=>{ts[sp]=(ts[sp]||0)+wg*c/tot})});
  Object.entries(ts).forEach(([sp,v])=>{if(v>=0.5)add(sp,Math.min(v,3),"wording like your other items")});
  const kw=kwSphere(ctx.title||"");if(kw)add(kw,2,"keywords in the title");
  const r=Object.entries(sc).sort((a,b)=>b[1]-a[1]);if(!r.length||r[0][1]<2||(r[1]&&r[0][1]-r[1][1]<1))return null;
  return{sphere:r[0][0],why:[...new Set(why[r[0][0]])]}}
async function resweepSpheres(){let n=0;
  for(const p of S.props.filter(x=>x.status==="pending"&&x.kind==="add"&&x.item&&!x.item.sphereSet)){const it=p.item,g=guessSphere({title:cleanTitle(it).t||it.text,detail:it.detail,cal:p.calName,attendees:p.attendees});
    if(!g||g.sphere===it.sphere)continue;it.sphere=g.sphere;p.sphereWhy=g.why;await save("props",p);n++}
  return n}
async function fixSpheresOnce(){if(!S.ready||S.maint.sphereFixV>=2)return;const n=await resweepSpheres();S.maint.sphereFixV=2;await saveMaint();if(n){toast("Re-checked spheres in your Inbox: "+n+" changed.",6000);render()}}
/* a calendar named for another person ("Jen") holds their events, not mine */
function calOwner(name){const k=normNm(name);if(!k)return null;const hit=S.people.filter(p=>!p.isSelf&&p.kind!=="group"&&[p.name,dispName(p),pFirst(p)].some(n=>normNm(n)===k));return hit.length===1?hit[0].id:null}
/* ---------- set up a day ---------- */
async function setupDay(d){
  if(S.busy)return;S.busy=(V().some(i=>i.date===d)?"Reviewing ":"Setting up ")+d+"…";render();
  let added=0;const existingTitles=V().filter(i=>i.date===d).map(i=>i.text);
  const rejected=S.props.filter(p=>p.status==='rejected'&&p.date===d&&p.item).map(p=>p.item.text);
  const pend=S.props.filter(p=>(p.status==="pending"||p.status==="snoozed")&&p.date===d&&p.item).map(p=>p.item.text);
  const note=[];
  try{
    if(!S.mcp)throw new Error("connectors off");
    const lt=await S.mcp.listTools();const srv=lt.servers.find(s=>/calendar/i.test(s.server));
    if(!srv)throw new Error("Google Calendar not connected");
    const cals=(await S.mcp.callTool(srv.server,"list_calendars",{})).payload;
    const list=(cals&&cals.calendars)||[];
    for(const c of list){
      if(/holiday/i.test(c.summary)||/^iansdrummond@gmail\.com$/i.test(c.summary))continue;
      let ev;try{ev=(await S.mcp.callTool(srv.server,"list_events",{calendarId:c.id,startTime:d+"T00:00:00",endTime:d+"T23:59:59",pageSize:50,timeZone:"America/New_York"})).payload}catch(e){continue}
      for(const e of(ev&&ev.events)||[]){
        const title=(e.summary||"").trim();if(!title||e.status==="cancelled")continue;
        if([...existingTitles,...pend,...rejected].some(x=>sameEv(x,title)))continue;pend.push(title);
        const t=e.start&&e.start.dateTime?new Date(e.start.dateTime).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/New_York"}):"all day";
        const gs=guessSphere({title,cal:c.summary,attendees:e.attendees});
        await addProp({kind:"add",date:d,calName:c.summary,attendees:e.attendees||[],sphereWhy:gs?gs.why:[],reason:"From calendar “"+c.summary+"”",src:{name:"Google Calendar: "+c.summary,loc:t,link:e.htmlLink||""},
          item:{kind:"event",text:title,time:t,sphere:gs?gs.sphere:DEFAULT_SPHERE,...(calOwner(c.summary)?{whose:"other",whoPerson:calOwner(c.summary),whoseAuto:false}:{})}});added++;
      }
    }
  }catch(e){note.push("Calendars skipped ("+(e.code||e.message)+")")}
  if(d===today()&&S.mcp){try{added+=await pullMail()}catch(e){if(e&&e.code&&e.code!=="server_not_connected")note.push("Mail skipped ("+(e.code||e.message)+")")}}
  {const od=V().filter(i=>isOpen(i)&&tday(i)<d).length;if(od&&d===today())note.push(od+" overdue task"+(od>1?"s are":" is")+" already on today's list; use ↪ to move them");}
  added+=await proposeMerges(d);
  const md=d.slice(5);V().filter(i=>i.date&&i.date.slice(5)===md&&i.date<d&&i.kind!=="task").slice(0,3).forEach(i=>note.push("On this day "+i.date+": "+i.text.slice(0,50)));
  S.busy="";render();
  toast((added?added+" new in Inbox. ":"Nothing new. ")+note.join(" · "),5000);
  if(added)location.hash="#review";
}
/* ---------- meeting transcripts and action items ---------- */
const selfName=()=>{const p=(S.people||[]).find(x=>x.isSelf);return p?p.name:"Ian"};
const nzT=s=>String(s||"").toLowerCase().replace(/[^a-z0-9 ]/g,"").replace(/\s+/g," ").trim();
function looksLikeTranscript(t,name){
  t=String(t||"");if(/\.(vtt|srt)$/i.test(name||""))return true;
  if(/^\s*WEBVTT/.test(t)||/\d\d:\d\d:\d\d[.,]\d{3}\s*-->/.test(t))return true;
  const lines=t.split(/\n/).filter(l=>l.trim());if(lines.length<8)return false;
  const spk=lines.filter(l=>/^\s*(\[?\d{1,2}:\d{2}(:\d{2})?\]?\s*)?[A-Z][\w.'’ -]{1,28}(\s+\d{1,2}:\d{2}(:\d{2})?)?\s*:\s+\S/.test(l)||/^\s*\[?\d{1,2}:\d{2}(:\d{2})?\]?\s+[A-Z]/.test(l)||/^[A-Z][\w.'’ -]{1,28}\s+\(?\d{1,2}:\d{2}(:\d{2})?\)?\s*$/.test(l)).length;
  if(spk>=6&&spk/lines.length>.3)return true;
  return /transcript|recording|zoom|teams|gong|otter|fireflies/i.test(t.slice(0,400))&&spk>=3;
}
function cleanTr(t){t=String(t||"").replace(/\r/g,"");
  if(/-->/.test(t))t=t.replace(/^\s*WEBVTT.*$/m,"").split("\n").filter(l=>!/-->/.test(l)&&!/^\s*\d+\s*$/.test(l)).join("\n").replace(/<v\s+([^>]+)>/g,"$1: ").replace(/<[^>]+>/g,"");
  return t.replace(/\n{3,}/g,"\n\n").trim()}
function matchEvents(text,fileName){
  const td=today(),lo=addDays(td,-45),hi=addDays(td,2);
  const evs=dedupeShow(V().filter(i=>i.kind==="event"&&i.date>=lo&&i.date<=hi));
  const head=(String(fileName||"")+" "+String(text).slice(0,4000)).toLowerCase();
  const stop=new Set(["the","and","with","for","meeting","weekly","call","sync","check","mtg","new","review"]);
  const iso=[...head.matchAll(/\d{4}-\d\d-\d\d/g)].map(m=>m[0]);
  return evs.map(e=>{let s=0;const t=cleanTitle(e).t.toLowerCase();
    const w=t.split(/[^a-z0-9]+/).filter(x=>x.length>=3&&!stop.has(x));
    const hit=w.filter(x=>head.includes(x)).length;s+=hit*2;if(w.length&&hit===w.length)s+=2;
    if(iso.includes(e.date))s+=5;
    const d=pd(e.date);if(new RegExp("\\b"+MNL3[d.getMonth()]+"[a-z]*\\.?\\s+0?"+d.getDate()+"\\b").test(head))s+=3;
    (e.people||[]).forEach(id=>{const p=S.people.find(x=>x.id===id);if(p&&head.includes(String(p.name).toLowerCase().split(/\s+/)[0]))s+=1.5});
    if(e.sub==="meeting")s+=1.5;if(e.transcript)s-=3;
    s+=Math.max(0,2-Math.abs((d-pd(td))/864e5)*.3);
    return{e,s}}).filter(x=>x.s>=3).sort((a,b)=>b.s-a.s)}
/* ---------- confirm before creating: sphere + people check ---------- */
const sphAreas=sph=>{const i=SPHERES.indexOf(sph);return i>=0&&i<4?AREA_OF_SPH[i]:["Family","Friends","Church","Asbury Grove"]};
const defArea=sph=>{const i=SPHERES.indexOf(sph);return i===0?"Veracross":i===1?"Gordon College":i===2?"Asbury Grove":i===3?"Core Homeschool":"Friends"};
const isSelfName=n=>{const t=String(n||"").trim().toLowerCase();if(!t)return false;const me=(S.people||[]).find(p=>p.isSelf);const nm=me?me.name.toLowerCase():"ian drummond";return t===nm||t===nm.split(/\s+/)[0]};
const cntMentions=(text,m)=>{try{return(String(text).match(new RegExp("(^|[^A-Za-z])"+reEsc(m)+"(?![A-Za-z])","gi"))||[]).length}catch(e){return 0}};
async function analyzeContext(text,o){
  const me=selfName();
  const head=text.length>16000?text.slice(0,9000)+"\n…\n"+text.slice(-5000):text;
  const roster=S.people.filter(p=>!p.isSelf&&p.kind!=="group").map(p=>p.name+" ["+(personTagText(p)||p.area||"?")+"]").slice(0,250).join("; ");
  const out=await S.sample.json(`You analyze ${o.kind} for ${me}, the user. Work out (1) which part of ${me}'s life it belongs to and (2) who is in it.
Spheres (each in ${me}'s own words; "I" is ${me}): ${aiSphereText()}.
${o.title?`Title: "${o.title}".`:""} ${o.attendees&&o.attendees.length?`Already tagged: ${o.attendees.join(", ")}.`:""}
Return JSON {"sphere":{"value":"one of the sphere strings above exactly, or null","confidence":0 to 1,"why":"short reason citing clues in the text"},"people":[{"mention":"the name as spoken or written, e.g. Joanna","fullName":"full name only if the title or text states it, else null","role":"speaker|attendee|mentioned","clue":"what the text says about who they are (job, organization, relationship), max 12 words, or empty"}],"labelsReliable":true or false}.
List every distinct person named or speaking except ${me}. Generic labels such as "Speaker 4" are not people. Merge spelling variants only when clearly the same person, and fold a name that looks like a mis-transcription of another participant (for example "Carolyn" for "Kerilyn") into that participant. Leave out hypothetical or generic people (for example someone who "might request funding"). Speaker labels in transcripts are often wrong, so judge by content. Existing people (name [area]), for reference only: ${roster}\n\nTEXT:\n${head}`);
  return out||{}}
function pvRows(ana,text,sphere,ev,drafts,prevMap){
  const all=S.people.filter(p=>!p.isSelf&&p.kind!=="group");
  const nm=p=>[p.name,...(p.akas||[]),...nicksOf(p)].map(x=>String(x).toLowerCase());
  const fst=s=>String(s).trim().split(/\s+/)[0].toLowerCase();
  const areas=sphAreas(sphere),attend=new Set((ev&&ev.people)||[]),seen=new Set(),rows=[];
  const owners=new Set((drafts||[]).map(x=>nzT(x.who)).filter(Boolean));
  for(const m of(ana.people||[])){
    const mention=String(m.mention||"").trim();if(!mention||isSelfName(mention)||/^speaker\s*\d*$/i.test(mention))continue;
    const key=nzT(mention);if(!key||seen.has(key))continue;seen.add(key);
    const full=String(m.fullName||"").trim(),spoken=mention.toLowerCase(),multi=/\s/.test(mention);
    let cands=[],near=[],how="";
    if(full&&!isSelfName(full)){cands=all.filter(p=>nm(p).includes(full.toLowerCase()));if(cands.length)how="full"}
    if(!cands.length){const by=all.filter(p=>nm(p).includes(spoken)||(!multi&&fst(p.name)===spoken));
      if(full&&!isSelfName(full))near=by;else{cands=by;how=multi?"full":"first"}}
    if(cands.length>1){const att=cands.filter(p=>attend.has(p.id));if(att.length===1)cands=att;else{const ar=cands.filter(p=>areas.includes(p.area));if(ar.length>=1)cands=ar}}
    let st,sel="",flag="";
    if(!cands.length){st="new";sel="new";if(near.length)flag="Not the same as "+near.map(p=>p.name).join(" or ")+"? Those share the first name."}
    else if(cands.length>1){st="pick"}
    else{const p=cands[0],aok=areas.includes(p.area)||!p.area||p.area==="Unsorted";sel=p.id;
      if(how==="full"&&aok||attend.has(p.id)&&aok)st="ok";
      else{st="confirm";flag=aok?"Matched on first name only.":"Filed under "+p.area+", but this looks like "+sphere+"."}}
    let touched=false;
    if(prevMap&&prevMap[key]!==undefined){sel=prevMap[key];touched=true;st="ok";flag=""}
    const n=cntMentions(text,mention),core=m.role==="speaker"||m.role==="attendee"||n>=3||owners.has(key)||(sel&&attend.has(sel));
    rows.push({key,mention,full:full||"",role:m.role||"mentioned",clue:m.clue||"",n,st,sel,flag,touched,core:!!core,
      cands:(cands.length?cands:near).map(p=>p.id),newName:full||mention,area:defArea(sphere),ctx:m.clue||"",edit:false})}
  rows.sort((a,b)=>(b.core-a.core)||b.n-a.n);return rows}
function mapLookup(ctx,who){
  const k=nzT(who);if(!k)return undefined;if(isSelfName(who))return"self";
  if(ctx.map[k]!==undefined)return ctx.map[k];
  const r=(ctx.rows||[]).find(r=>nzT(r.full)===k||r.key===k.split(" ")[0]||k===r.key);
  return r?ctx.map[r.key]:undefined}
function contextCheck(o){
  return new Promise(async resolve=>{
    const ana=o.ana||{},ev=o.ev;let sv=ana.sphere?aiSphere(ana.sphere.value):null,conf=Number(ana.sphere&&ana.sphere.confidence)||0,why=(ana.sphere&&ana.sphere.why)||"";
    if(ev&&ev.sphere&&ev.pvSphere){sv=ev.sphere;conf=1;why="You confirmed this earlier."}
    else if(!sv&&ev&&ev.sphere){sv=ev.sphere;conf=0}
    const st={sphere:sv,need:!sv||conf<.8,rows:[],showOthers:false,inc:(o.drafts||[]).map(()=>true)};
    const mk=sph=>pvRows(ana,o.text,sph||DEFAULT_SPHERE,ev,o.drafts,o.reuse&&ev?ev.pvMap:null);
    st.rows=mk(st.sphere);
    const unres=r=>(r.core||st.showOthers)&&!(r.sel==="skip"||(r.sel==="new"?(r.touched&&String(r.newName||"").trim()):r.sel&&(r.touched||r.st==="ok")));
    const blocked=()=>st.need||st.rows.some(unres);
    const finish=async()=>{
      const map={};
      for(const r of st.rows){const k=r.key;
        if(!(r.core||st.showOthers)||r.sel==="skip"||!r.sel){map[k]="skip";continue}
        if(r.sel==="new"){const name=String(r.newName||"").trim();if(!name){map[k]="skip";continue}
          let e=S.people.find(p=>p.name.toLowerCase()===name.toLowerCase());
          if(!e){const i=SPHERES.indexOf(st.sphere);e={id:slug(name)+"-"+Math.random().toString(36).slice(2,5),name,area:r.area||"Unsorted",context:r.ctx||"",created:Date.now(),ptype:i===0||i===1?["Work"]:["Personal"],ptypeAuto:true,akas:(!/\s/.test(r.mention)&&/\s/.test(name))?[r.mention]:[]};upsertLocal("people",e);await save("people",e)}
          map[k]=e.id;continue}
        const p=S.people.find(x=>x.id===r.sel);if(!p){map[k]="skip";continue}
        if(r.edit){const nn=String(r.newName||"").trim();if(nn&&nn!==p.name){if(!/\s/.test(p.name))p.akas=[...new Set([...(p.akas||[]),p.name])];p.name=nn}
          if(r.area)p.area=r.area;p.areaGuess=false;if(r.ctx)p.context=r.ctx;p.edited=true;upsertLocal("people",p);await save("people",p)}
        map[k]=p.id}
      S.pvCancel=null;const mb=document.getElementById("mbox");mb.onclick=mb.onchange=mb.oninput=null;closeModal();
      resolve({sphere:st.sphere,map,rows:st.rows,inc:st.inc})};
    if(o.reuse&&ev&&ev.pvSphere&&!blocked()){await finish();return}
    const optHtml=(r,i)=>{const sel=r.sel,seen=new Set();
      const op=p=>{seen.add(p.id);return`<option value="${esc(p.id)}" ${sel===p.id?"selected":""}>${esc(p.name)} · ${esc(p.area||"?")}${p.role?" · "+esc(p.role):p.context?" · "+esc(String(p.context).slice(0,32)):""}</option>`};
      const c=r.cands.map(id=>S.people.find(p=>p.id===id)).filter(Boolean);
      const rest=S.people.filter(p=>!p.isSelf&&p.kind!=="group"&&!c.includes(p)).sort((a,b)=>a.name.localeCompare(b.name));
      return`<option value="" ${sel===""?"selected":""}>Choose…</option>${c.length?`<optgroup label="Possible matches">${c.map(op).join("")}</optgroup>`:""}<option value="new" ${sel==="new"?"selected":""}>➕ A new person (not in my list)</option><option value="skip" ${sel==="skip"?"selected":""}>Don't tag this person</option><optgroup label="Someone else in my People">${rest.map(op).join("")}</optgroup>`};
    const rowHtml=(r,i)=>{
      const un=unres(r),cls=un?(r.st==="confirm"?"amber":"red"):"green";
      const lab={ok:"matched",confirm:"please confirm",pick:"which one?",new:"not in your list"}[r.st]||"choose";
      const p=r.sel&&r.sel!=="new"&&r.sel!=="skip"?S.people.find(x=>x.id===r.sel):null;
      const fields=(r.sel==="new"||r.edit)?`<div class="pvn"><label>Full name</label><input data-pv="nm" data-i="${i}" value="${esc(r.newName)}" placeholder="First Last"><label>Area</label><select data-pv="ar" data-i="${i}">${PAREAS.map(a=>`<option ${r.area===a?"selected":""}>${esc(a)}</option>`).join("")}</select><label>Who they are</label><input data-pv="cx" data-i="${i}" value="${esc(r.ctx)}" placeholder="e.g. Provost at Gordon College"></div>`:"";
      return`<div class="pvr ${cls}"><div class="pvh"><b>${esc(r.mention)}</b>${r.full&&r.full.toLowerCase()!==r.mention.toLowerCase()?` <span class="mute">(${esc(r.full)})</span>`:""} <span class="mute dsm">×${r.n} · ${esc(r.role)}${r.clue?" · “"+esc(r.clue)+"”":""}</span> <span class="pvs ${cls}">${un?lab:"✓"}</span></div>${r.flag?`<div class="mute dsm">${esc(r.flag)}</div>`:""}
       <div class="pvc"><select data-pv="sel" data-i="${i}">${optHtml(r,i)}</select>${p&&!r.edit?`<button data-pv="edit" data-i="${i}">✎ Edit person</button>`:""}${un&&p?`<button class="pri" data-pv="ok" data-i="${i}">✓ That's them</button>`:""}${un&&r.sel==="new"?`<button class="pri" data-pv="ok" data-i="${i}">➕ Add this person</button>`:""}</div>${fields}</div>`};
    const paint=()=>{
      const keep=document.getElementById("modal").scrollTop;
      const core=st.rows.filter(r=>r.core||st.showOthers),oth=st.rows.filter(r=>!r.core&&!st.showOthers);
      const newOth=oth.filter(r=>r.st==="new").length;
      openModal(`<h3 style="margin-top:0">Check this before I create anything</h3><p class="mute" style="margin:0 0 6px">I read the ${o.kind==="import"?"text":"transcript"}. Confirm where it belongs and who's in it so the names and tags come out right. Nothing is created until you press Continue.</p>
       <div class="pvbox"><b>${o.kind==="import"?"Default sphere":"Sphere"}</b><select data-pv="sph">${st.sphere?"":`<option value="" selected>Choose…</option>`}${SPHERES.map(s=>`<option ${st.sphere===s?"selected":""}>${esc(s)}</option>`).join("")}</select>${st.need?`<span class="pvs red">${st.sphere?"not sure, please confirm":"pick one"}</span>`:`<span class="pvs green">✓</span>`}<span class="mute dsm" style="flex-basis:100%">${esc(why)}</span></div>
       ${ana.labelsReliable===false?`<div class="pvwarn">The speaker labels in this transcript look unreliable (names swapped or generic). I judged owners from what was said and will leave the owner untagged when unsure.</div>`:""}
       <h4 style="margin:10px 0 2px">People${core.length?" ("+core.length+")":""}</h4>${core.map(r=>rowHtml(r,st.rows.indexOf(r))).join("")||`<p class="mute">No people to confirm.</p>`}
       ${oth.length?`<div class="pvwarn">${oth.length} more ${oth.length===1?"person is":"people are"} mentioned in passing${newOth?" ("+newOth+" not in your People list)":""}: ${esc(oth.slice(0,8).map(r=>r.mention).join(", "))}${oth.length>8?"…":""}. They won't be tagged unless you review them. <button data-pv="showall">Review all ${oth.length}</button></div>`:""}
       ${o.drafts&&o.drafts.length?`<h4 style="margin:10px 0 2px">Action items I found (${o.drafts.length})</h4>${o.drafts.map((x,i)=>`<label class="pvd"><input type="checkbox" data-pv="inc" data-i="${i}" ${st.inc[i]?"checked":""}><span><span class="cb">${x.type==="waiting"?"waiting on":"mine"}</span> ${esc(x.text)}${x.who?` <span class="mute dsm">· ${esc(x.who)}${x.uncertain?" (owner unclear)":""}</span>`:""}</span></label>`).join("")}<p class="mute dsm">Uncheck any that are wrong. The rest go to your Inbox for a final look.</p>`:""}
       <div class="row pvgo"><button class="pri" data-pv="go" ${blocked()?"disabled":""}>Continue</button>${st.rows.some(unres)?`<button data-pv="skipall">Skip the unresolved people</button>`:""}<span class="sp"></span><button data-pv="cancel">Cancel (create nothing)</button></div>`,1);
      document.getElementById("modal").scrollTop=keep};
    const mb=()=>document.getElementById("mbox");
    S.pvCancel=()=>{const m=mb();m.onclick=m.onchange=m.oninput=null;resolve(null)};
    const rowOf=t=>st.rows[Number(t.dataset.i)];
    paint();
    mb().onchange=e=>{const t=e.target,k=t.dataset.pv;if(!k)return;
      if(k==="sph"){st.sphere=t.value;st.need=!t.value;why="You chose this.";const old=st.rows;st.rows=mk(st.sphere);st.rows.forEach(r=>{const p=old.find(x=>x.key===r.key);if(p&&(p.touched||p.edit)){Object.assign(r,{sel:p.sel,touched:p.touched,edit:p.edit,newName:p.newName,ctx:p.ctx,area:p.area})}});paint();return}
      if(k==="sel"){const r=rowOf(t);r.sel=t.value;r.touched=true;r.edit=false;if(r.sel==="new"){r.newName=r.newName||r.mention}paint();return}
      if(k==="ar"){rowOf(t).area=t.value;return}
      if(k==="inc"){st.inc[Number(t.dataset.i)]=t.checked}};
    mb().oninput=e=>{const t=e.target,k=t.dataset.pv;if(k==="nm")rowOf(t).newName=t.value;else if(k==="cx")rowOf(t).ctx=t.value};
    mb().onclick=e=>{const b=e.target.closest("button[data-pv]");if(!b)return;const k=b.dataset.pv;
      if(k==="cancel"){S.pvCancel=null;const m=mb();m.onclick=m.onchange=m.oninput=null;closeModal();resolve(null);return}
      if(k==="go"){if(!blocked())finish();return}
      if(k==="showall"){st.showOthers=true;st.rows.forEach(r=>{if(!r.core&&!r.touched){r.sel="skip"}});paint();return}
      if(k==="skipall"){st.rows.forEach(r=>{if(unres(r)){r.sel="skip";r.touched=true}});paint();return}
      const r=rowOf(b);if(!r)return;
      if(k==="ok"){r.touched=true;paint()}
      else if(k==="edit"){const p=S.people.find(x=>x.id===r.sel);if(p){r.edit=true;r.newName=p.name;r.area=PAREAS.includes(p.area)?p.area:"Unsorted";r.ctx=p.context||"";paint()}}}
  })}
const ENG_TMP=new Map();
async function draftActions(ev,title){
  const lo=addDays(ev.date,-3),hi=addDays(ev.date,60);
  const evs=V().filter(i=>i.kind==="event"&&i.id!==ev.id&&i.date>=lo&&i.date<=hi).slice(0,80);
  const res=await engineRun({type:"meeting",text:String(ev.transcript||"").trim(),day:ev.date,title,events:evs,attendees:(ev.people||[]).map(pname),what:"a meeting transcript"});
  ENG_TMP.set("ev:"+ev.id,new Set(evs.map(e=>e.id)));
  return((res&&res.outputs)||[]).filter(x=>x.kind==="task"||x.kind==="event").slice(0,30).map(x=>({...x,type:x.kind==="task"&&x.list==="waiting"?"waiting":"mine"}))}
async function commitActions(ev,drafts,ctx,title){
  const outs=[];
  for(let i=0;i<drafts.length;i++){
    if(ctx.inc&&ctx.inc[i]===false)continue;const x={...drafts[i]};
    let text=String(x.text||"").trim().slice(0,200);if(!text)continue;
    let pid=null;
    if(x.kind==="task"&&x.who){const r=mapLookup(ctx,x.who);if(r==="self"){x.list="next";x.type="mine"}else if(r&&r!=="skip")pid=r}
    if(x.uncertain)pid=null;
    const p=pid?S.people.find(q=>q.id===pid):null;
    if(p&&!text.toLowerCase().includes(p.name.toLowerCase())){const w=String(x.who).trim();const re=new RegExp("(^|[^A-Za-z])("+reEsc(w)+")(?![A-Za-z])","i");if(re.test(text))text=text.replace(re,(m,a)=>a+p.name)}
    x.text=text;
    x.people=p?[p.name]:(x.kind==="event"?(x.people||[]).map(n=>{const id=mapLookup(ctx,n);return id&&id!=="skip"&&id!=="self"?pfull(id):null}).filter(Boolean):[]);
    if(x.kind==="task")x.list=x.type==="waiting"?"waiting":"next";
    outs.push(x)}
  const r=await engineFile(outs,{type:"meeting",day:ev.date,itemDay:today(),src:{name:"Meeting: "+title,loc:ev.tname||"",link:ev.tlink||""},sphere:ctx.sphere||ev.sphere||DEFAULT_SPHERE,linkEv:ev.id,evIds:ENG_TMP.get("ev:"+ev.id)||new Set(),mapName:n=>n,reason:"From the "+title+" transcript"});
  ENG_TMP.set("r:"+ev.id,r);
  return r.n+r.auto}
async function extractActions(ev,opts){
  opts=opts||{};const tr=String(ev.transcript||"").trim();if(!tr)return 0;
  if(!S.sample){toast("Transcript saved. AI isn't available here to pull action items.");return 0}
  const sig=tr.length+":"+tr.slice(0,40);if(!opts.force&&ev.trSig===sig)return 0;
  S.trWork=S.trWork||{};S.trWork[ev.id]=true;toast("Reading the transcript…",9000);paintContent();
  let n=0;
  try{
    const title=cleanTitle(ev).t;
    const [drafts,ana]=await Promise.all([draftActions(ev,title),analyzeContext(tr,{kind:"a meeting transcript",title,attendees:(ev.people||[]).map(pname)}).catch(()=>null)]);
    const ctx=ana?await contextCheck({kind:"meeting",ana,text:tr,title,ev,drafts,reuse:!!opts.reuse}):{sphere:ev.sphere||null,map:{},rows:[],inc:drafts.map(()=>true)};
    if(!ctx){toast("Cancelled. Nothing was created.");S.trWork[ev.id]=false;paintContent();return 0}
    if(ctx.sphere){ev.sphere=ctx.sphere;ev.pvSphere=true}
    ev.pvMap=Object.assign({},ev.pvMap||{},ctx.map);
    for(const r of ctx.rows){const id=ctx.map[r.key];if(id&&id!=="skip"&&(r.role==="speaker"||r.role==="attendee")&&!(ev.people||[]).includes(id))ev.people=[...(ev.people||[]),id]}
    const sumP=(!ev.summary||ev.summaryAuto)?summarizeMeeting(ev,ev.sumFmt||"para",{auto:1}).catch(()=>{}):null;
    n=await commitActions(ev,drafts,ctx,title);
    const same=ev.trSig===sig;ev.trCount=(same?(ev.trCount||0):0)+n;ev.trSig=sig;
    S.trWork[ev.id]=false;if(sumP)await sumP;await saveItem(ev);
    if(ENG_TMP.has("r:"+ev.id)){engToast(ENG_TMP.get("r:"+ev.id),cleanTitle(ev).t);ENG_TMP.delete("r:"+ev.id)}else toast("No new action items found",5000);return n
  }catch(e){toast("Couldn't pull action items: "+(e.message||e.code||e));S.trWork[ev.id]=false;paintContent();return 0}}
const SUMFMT=[["para","One paragraph"],["bullets","Key points (bullets)"],["decisions","Decisions & next steps"],["brief","Brief (2–3 sentences)"],["detailed","Detailed notes by topic"],["recap","Recap to send attendees"]];
const SUMPROMPT={para:"Write ONE paragraph (4 to 6 sentences) covering the purpose, the main points discussed, decisions made and next steps.",bullets:"Write 5 to 8 bullet points of the key points discussed, each line starting with \"- \". Most important first.",decisions:"Write three sections headed \"### Decisions\", \"### Next steps\" and \"### Open questions\". Under each, lines starting with \"- \". Write \"- None\" when a section is empty. Name owners for next steps when stated.",brief:"Write 2 to 3 sentences: the shortest accurate summary of what mattered.",detailed:"Write detailed notes grouped by topic. Put each topic as a \"### Topic\" heading, then lines starting with \"- \" under it. Include names, numbers and dates that were stated.",recap:"Write a short recap email body to the attendees: a one-line opening, a brief summary of what was covered, the decisions, and who owns which next steps. Plain text, no subject line."};
async function summarizeMeeting(ev,fmt,o){
  o=o||{};const tr=String(ev.transcript||"").trim();
  if(!tr){toast("Add a transcript first");return}
  if(!S.sample){toast("AI isn't available here");return}
  fmt=SUMPROMPT[fmt]?fmt:"para";S.sumWork=S.sumWork||{};if(S.sumWork[ev.id])return;S.sumWork[ev.id]=true;
  if(!o.auto)toast("Writing summary…",20000);paintContent();
  const prev=ev.summary||"",prevAuto=!!ev.summaryAuto;
  try{
    const me=selfName(),title=cleanTitle(ev).t,att=(ev.people||[]).map(pname),long=tr.length>24000;
    let src=tr;
    if(long){const parts=[];for(let i=0;i<tr.length;i+=14000)parts.push(tr.slice(i,i+14000));const notes=[];
      for(const ch of parts){const r=await S.sample(`Condense this part of a meeting transcript into dense factual notes: topics, decisions, commitments with owners, numbers, dates. Notes only.\n\n${ch}`,{modelTier:"quick"});notes.push((r.text||"").trim())}
      src=notes.join("\n\n")}
    const r=await S.sample(`Summarize this meeting for ${me}. Meeting: "${title}" on ${ev.date}. Known attendees (use these full names when a spoken first name matches): ${att.join(", ")||"unknown"}.\n${SUMPROMPT[fmt]}\nUse only what is in the ${long?"notes":"transcript"}; do not invent anything. Format as Markdown: section labels as "### Label", bullets as "- ", bold only for names of decisions. No preamble. Reply with the summary only.\n\n${long?"NOTES":"TRANSCRIPT"}:\n${src}`,{cache:false});
    const out=(r.text||"").trim();if(!out){toast("No summary returned");return}
    ev.summary=out;ev.summaryAuto=true;ev.sumFmt=fmt;S.sumWork[ev.id]=false;await saveItem(ev);
    if(!o.auto&&prev.trim())toastUndo("Summary updated",async()=>{ev.summary=prev;ev.summaryAuto=prevAuto;await saveItem(ev)});else toast("Summary added",3000)
  }catch(e){toast(e&&e.code==="rate_limited"?"AI is busy. Try again in a moment.":"Couldn't write the summary")}
  finally{S.sumWork[ev.id]=false;paintContent()}}
document.addEventListener("click",e=>{if(S.sumMenu&&!e.target.closest(".sumhd")){S.sumMenu=null;paintContent()}});
async function attachTranscript(raw,o){
  const text=cleanTr(raw);let ev=null,title="",date="",created=false;
  if(o.evId&&o.evId!=="auto"&&o.evId!=="new")ev=S.items.find(i=>i.id===o.evId)||null;
  if(!ev&&o.evId!=="new"){
    const c=matchEvents(text,o.fileName).slice(0,6);
    if(S.sample){toast("Finding the meeting…",8000);
      try{const lines=c.map((x,n)=>n+"|"+x.e.date+"|"+(x.e.time||"")+"|"+cleanTitle(x.e).t+"|"+(x.e.people||[]).map(pname).join(", "));
        const out=await S.sample.json(`Decide which calendar event this meeting transcript belongs to. Candidate events (index|date|time|title|attendees):\n${lines.join("\n")||"(none)"}\nToday is ${today()}. Return JSON {"index": number or null, "title":"a short meeting title inferred from the transcript","date":"YYYY-MM-DD or null"}. Use null for index unless one candidate clearly fits.\n\nTRANSCRIPT START:\n${text.slice(0,3500)}`);
        if(out){title=String(out.title||"").slice(0,120);date=/^\d{4}-\d\d-\d\d$/.test(out.date||"")?out.date:"";const n=Number.isInteger(out.index)?out.index:null;if(n!==null&&c[n])ev=c[n].e}}catch(e){}}
    if(!ev&&c[0]&&c[0].s>=(S.sample?9:6))ev=c[0].e}
  if(!ev){
    const fnm=String(o.fileName||"").replace(/\.[a-z0-9]+$/i,"").replace(/[_-]+/g," ").trim();
    ev={id:uid("i"),kind:"event",sub:"meeting",text:title||fnm||"Meeting",date:date||(String(o.fileName||"").match(/\d{4}-\d\d-\d\d/)||[])[0]||today(),sphere:DEFAULT_SPHERE,people:[],events:[],related:[],colls:[],created:Date.now(),history:[],src:{name:"Created from a transcript"}};created=true}
  ev.transcript=text;if(o.link)ev.tlink=o.link;if(o.name)ev.tname=o.name;else if(o.fileName&&!ev.tname)ev.tname=o.fileName;ev.trSig=null;
  await saveItem(ev);
  toast((created?"No matching event, so I made a meeting: ":"Attached to: ")+cleanTitle(ev).t+" · "+shortDate(ev.date),5000);
  const n=await extractActions(ev,{force:1});if(n)location.hash="#review"}
async function evNoteText(id){
  const sv=await evServer();const d=await S.mcp.describeTool(sv,"get_note").catch(()=>null);
  const props=d&&d.inputSchema&&d.inputSchema.properties;const k=pickKey(props,/note.*(id|guid)|^(id|guid)$/i,"noteId");
  const r=(await S.mcp.callTool(sv,"get_note",{[k]:id})).payload;
  const t=typeof r==="string"?r:(r&&(r.content||r.body||r.text||r.markdown))||JSON.stringify(r);
  return String(t).replace(/<\/(div|p|li|h\d|tr)>|<br\s*\/?>/gi,"\n").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/[ \t]+/g," ").replace(/\n\s*\n+/g,"\n").trim()}
async function openEvFind(id){
  const ev=S.items.find(i=>i.id===id);if(!ev)return;if(!S.mcp){toast("Connectors not available here");return}
  S.evmFor=id;const base=cleanTitle(ev).t.replace(/[^\w\s'’&-]/g," ").replace(/\s+/g," ").trim();
  openModal(`<h3 style="margin-top:0">Find meeting notes in Evernote</h3><p class="mute">Looking for notes on “${esc(base)}” (${esc(shortDate(ev.date))}). Pick the one that has the transcript or meeting notes.</p><div class="row"><input id="evmq" value="${esc(base)}" style="flex:1;min-width:180px"><button id="evmgo">Search</button></div><div id="evmres" class="mute" style="margin-top:8px">Searching…</div><div class="row" style="margin-top:8px"><span class="sp"></span><button data-act="mclose">Close</button></div>`,1);
  g("evmgo").onclick=()=>evmSearch(ev,[g("evmq").value.trim()]);
  g("evmq").onkeydown=e=>{if(e.key==="Enter")evmSearch(ev,[g("evmq").value.trim()])};
  const w=base.split(" ").filter(x=>x.length>=3);
  evmSearch(ev,[base,...(w.length>2?[w.slice(0,3).join(" ")]:[]),base+" "+ev.date])}
async function evmSearch(ev,qs){
  const box=g("evmres");qs=qs.filter(Boolean);if(!qs.length)return;box.textContent="Searching…";
  try{
    const sv=await evServer();const d=await S.mcp.describeTool(sv,"search_notes").catch(()=>null);
    const props=d&&d.inputSchema&&d.inputSchema.properties;const k=pickKey(props,/^(query|text|search|keywords?)$/i,"query");
    const seen=new Map();
    for(const q of qs){try{const r=(await S.mcp.callTool(sv,"search_notes",{[k]:q})).payload;
      const list=(r&&(r.notes||r.results||r.items))||(Array.isArray(r)?r:[]);
      list.forEach(n=>{const id=n.guid||n.id||n.noteId;if(id&&!seen.has(id))seen.set(id,n)})}catch(e){}}
    const words=cleanTitle(ev).t.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=3);
    const rows=[...seen.entries()].map(([id,n])=>{const t=String(n.title||n.name||"(untitled)"),lt=t.toLowerCase();let s=words.filter(w=>lt.includes(w)).length*2;
      if(lt.includes(ev.date))s+=5;const dm=lt.match(/\d{4}-\d\d-\d\d/);if(dm){const df=Math.abs((pd(dm[0])-pd(ev.date))/864e5);if(df<=1)s+=4;else if(df<=7)s+=1}
      return{id,t,s,n}}).sort((a,b)=>b.s-a.s).slice(0,12);
    if(!rows.length){box.textContent="No matching notes. Try different words above.";return}
    box.innerHTML=rows.map((r,i)=>`<div class="it"><div class="mid"><div class="ttl">${esc(r.t)}${i===0&&r.s>=4?' <span class="cb">best match</span>':""}</div>${r.n.snippet||r.n.summary?`<div class="clamp1">${esc(String(r.n.snippet||r.n.summary).slice(0,160))}</div>`:""}</div><button data-act="evmuse" data-nid="${esc(r.id)}" data-t="${esc(r.t)}">Use this note</button></div>`).join("")
  }catch(e){box.textContent="Evernote search failed: "+(e.code||e.message)}}
/* ---------- backfill / AI parse ---------- */
function openBackfill(d){
  openModal(`<h3 style="margin-top:0">Add or import info</h3><p class="mute" style="margin:0 0 6px">Paste text or load a file (.txt .md .vtt .srt). Ordinary text is split into proposals for the Inbox. A <b>meeting transcript</b> is attached to its event and the action items go to your Inbox.</p>
  <input type="file" id="b_f" accept=".txt,.md,.csv,.json,.vtt,.srt"><textarea id="b_t" class="bigta" placeholder="Paste text or a meeting transcript here…" style="margin-top:var(--s2)"></textarea>
  <div class="f" style="margin-top:8px"><label>Transcript</label><div><label><input type="checkbox" id="b_tr"> This is a meeting transcript</label> <span id="b_trh" class="mute"></span><div id="b_trev" style="display:none;margin-top:var(--s2)">Attach to <select id="b_ev" style="max-width:100%"></select></div></div>
  <label>Day</label><div><label><input type="checkbox" id="b_inf" checked> Work it out from the text (may span many days)</label><br><input type="date" id="b_d" value="${d}" disabled style="margin-top:var(--s1)"> <span class="mute">used when the text has no dates</span></div>
  <label>Where it's from</label><input id="b_sn" placeholder="e.g. 2019 paper notebook, Family log doc (optional)"><label>Where in it</label><input id="b_sl" placeholder="page 12, photo IMG_1234, timestamp (optional)"><label>Link</label><input id="b_su" placeholder="URL to the original or recording (optional)"></div>
  <div class="row" style="margin-top:8px"><button class="pri" id="b_go">${S.sample?"Review and split with AI":"Add for review"}</button><button id="b_c">Cancel</button></div>`,1);
  let fileNm="",manual=false,tm=null;
  const fillEv=()=>{const m=matchEvents(g("b_t").value,fileNm),seen=new Set();
    const rec=dedupeShow(V().filter(i=>i.kind==="event"&&i.date>=addDays(today(),-30)&&i.date<=addDays(today(),1))).sort((a,b)=>(b.date+(b.time||"")).localeCompare(a.date+(a.time||"")));
    const opt=e=>`<option value="${esc(e.id)}">${esc(shortDate(e.date))} · ${esc(cleanTitle(e).t.slice(0,60))}${e.transcript?" (has a transcript)":""}</option>`;
    const cur=g("b_ev").value;
    g("b_ev").innerHTML=`<option value="auto">Best match${m[0]?": "+esc(cleanTitle(m[0].e).t.slice(0,40)):" (finds the event, or makes a new meeting)"}</option>`+(m.length?`<optgroup label="Likely matches">${m.slice(0,5).map(x=>(seen.add(x.e.id),opt(x.e))).join("")}</optgroup>`:"")+`<optgroup label="Recent events">${rec.filter(e=>!seen.has(e.id)).slice(0,40).map(opt).join("")}</optgroup><option value="new">Make a new meeting for it</option>`;
    if(cur&&[...g("b_ev").options].some(o=>o.value===cur))g("b_ev").value=cur};
  const sync=()=>{const text=g("b_t").value,is=looksLikeTranscript(text,fileNm);if(!manual)g("b_tr").checked=is;
    const on=g("b_tr").checked;g("b_trh").textContent=is&&!manual?"Looks like one.":"";g("b_trev").style.display=on?"block":"none";
    g("b_go").textContent=on?"Attach and pull action items":(S.sample?"Review and split with AI":"Add for review");if(on)fillEv()};
  g("b_t").oninput=()=>{clearTimeout(tm);tm=setTimeout(sync,350)};g("b_tr").onchange=()=>{manual=true;sync()};
  g("b_c").onclick=closeModal;g("b_inf").onchange=()=>{g("b_d").disabled=g("b_inf").checked};
  g("b_f").onchange=async()=>{const f=g("b_f").files[0];if(f){fileNm=f.name;g("b_t").value=await f.text();if(!g("b_sn").value)g("b_sn").value=f.name;manual=false;sync()}};
  g("b_go").onclick=async()=>{const text=g("b_t").value.trim();if(!text)return;
    if(g("b_tr").checked){const o={fileName:fileNm,evId:g("b_ev").value,name:g("b_sn").value,link:g("b_su").value};closeModal();await attachTranscript(text,o);return}
    const def=g("b_inf").checked?"":g("b_d").value,src={name:g("b_sn").value,loc:g("b_sl").value,link:g("b_su").value};closeModal();await parseText(text,def,src)};
}
/* ---------- engine: one way to read any text and propose records ----------
   Every source (Capture/journal entry, meeting transcript, imported or pasted text, Evernote pull)
   goes through engineRun() (AI reads the text) and engineFile() (dedupe, trust rules, Inbox). */
const ENG_SRC={journal:"long captures",meeting:"meeting transcripts",import:"imported text",evernote:"Evernote notes",quick:"quick captures",email:"emails"};
const ENG_OUT={task:"Tasks",waiting:"Waiting-for items",event:"Events",note:"Notes"};
const engKey=(type,kind,list)=>(ENG_SRC[type]?type:"import")+":"+(kind==="task"&&list==="waiting"?"waiting":kind);
const engKeyLabel=k=>{const[a,b]=String(k).split(":");return(ENG_OUT[b]||b)+" from "+(ENG_SRC[a]||a)};
const ENG_KEYS=["journal:task","journal:event","journal:note","meeting:task","meeting:waiting","meeting:event","import:task","import:event","import:note","evernote:task","evernote:event","evernote:note","quick:task","quick:waiting","quick:event","quick:note","email:task","email:waiting","email:event","email:note"];
const okDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||"");
const ENG_GUIDE={
  journal:`This is a spoken or typed journal entry. It is already saved whole, so do not make a note that retells it. Pull out: events (things that happened or will happen that belong in a calendar log: meetings, outings, trips, appointments, calls, visits, including past ones the writer attended; set "match" when it is one of the existing events listed), tasks (things the writer says they need, plan or promised to do; waiting = someone else owes the writer something), and stand-alone notes only for a distinct topic worth its own note (an idea, a plan, a spec, a reflection), copied verbatim with Markdown structure. At most 12 events, 12 tasks and 5 notes. For every event and task, \"detail\" must carry ALL the relevant information the entry gives about it (what happened, who was there, where, what was said or decided, names and numbers), copied or tightly condensed, in short paragraphs or bullets. The same information appears in the note and in the item on purpose; never leave detail empty when the entry says more about the item.`,
  meeting:`This is a meeting transcript or meeting notes. Tasks: only real commitments that matter to the user: the user committed to it or was asked or assigned to do it (list "next"), or someone else committed to something the user relies on (list "waiting", text "Name to …", "who" = that name as spoken). Skip ideas, hypotheticals ("might", "could", "we should think about"), open discussion, things already done, and other people's tasks that don't involve the user. Speaker labels may be wrong; decide the owner from what was said and set "uncertain" true when unclear. Usually 3 to 10 tasks, at most 25. Events: only follow-up meetings or deadlines explicitly scheduled. No notes (the meeting gets its own summary).`,
  import:`This is imported journal text or notes. Split text that covers several days, topics or to-dos into separate outputs; every meaningful passage becomes exactly one output (a note unless it is clearly a task or an event). "text" = a short descriptive title for the passage (see the title rule); "detail" = the whole passage VERBATIM. Omit nothing meaningful. Infer each output's day from the text (dates, weekdays, "last week" relative to context); use null when it can't be determined.`};
ENG_GUIDE.evernote=ENG_GUIDE.import;
ENG_GUIDE.email="This is one email the owner received. Be strict. Create a task only when the owner must do something or reply (list \"next\"), or when someone owes the owner something (list \"waiting\", text \"Name to ...\", \"who\" = that name). Create an event only for a meeting, appointment or deadline with a stated date. Skip newsletters, receipts, notifications, marketing, automated messages and anything that needs no action: return an empty outputs list. Never create a note. At most 3 outputs.";
ENG_GUIDE.quick="This is something the owner typed or dictated into a quick capture box. It is already saved whole. Decide what it is and split it only where it really holds separate things: a note (information, a measurement, an idea, a reflection: NOT a task unless something must be done), a task (only when there is an action to take), an event (something with a date or time that belongs in a calendar log). A single line is usually exactly one output. A task is something to DO, even when it mentions an event: \"Edit photos from the holiday pops show\" is a task about an event, never the event itself. An event is something that happens at a time. If a task or note refers to a specific event, put that event's id from the existing events list in \"events\"; if it names a specific event that is not in the list, set \"mentionsEvent\" to the event's name. Put everything relevant that the text says about an output into its \"detail\" (repetition is fine). Never turn a plain statement into a task. If the owner gave a correction, follow it exactly and output the full corrected set. When the entry is one short line, \"text\" is that line (without its date words) and \"detail\" may be empty; when it says more, \"text\" is a short title and \"detail\" holds the full wording.";
/* extra things asked of the reader for captures: new people (with where they are from and how they relate) and new organizations */
const entSpec=()=>`,"contacts":[{"name":"full name as spoken, only for someone NOT in Known people","org":"their organization, school, church or company if said, else empty","role":"their role if said, else empty","rel":"how they relate to the writer or to someone else, e.g. Maria's husband, a neighbour, new colleague; else empty","how":"a short phrase on how or where the writer met them or why they matter, else empty"}],"orgs":[{"name":"an organization, school, church, company or group mentioned that is NOT in Known organizations","type":"one of ${ORG_TYPES.join(", ")}, or empty","about":"a short phrase, or empty"}],"moves":[{"event":"id of an EXISTING event from the list above that the writer says moved, was rescheduled or was cancelled (never a new event)","date":"YYYY-MM-DD the new day, or empty","time":"the new time, or empty","cancel":false,"confidence":0.8}]`;
/* what the owner taught the AI by dismissing and correcting its suggestions: Dismiss reasons, edits to what it made (in the Inbox or
   after Confirm), the wrong person swapped on the capture sheet, and Not a Name. Built fresh for every reading (src/lessons.ts). */
function aiLessons(type){
  const pn=id=>{const p=S.people.find(x=>x.id===id);return p?p.name:""};
  const suggestions=(S.props||[]).filter(p=>(p.kind==="add"||p.kind==="docTags")&&p.item&&p.srcType&&(p.status==="rejected"||p.status==="accepted")&&!p.auto)
    .map(p=>({srcType:p.srcType,kind:p.kind==="docTags"?"people and tags for document":p.item.kind,title:(p.ai&&p.ai.text)||p.item.text,status:p.status,reason:p.dismissReason,at:p.rejected||p.accepted||p.created||0}));
  const edits=V().filter(i=>i.ai&&i.ai.kind).map(i=>({srcType:i.ai.src||"",ai:i.ai,now:TL.snapOf({kind:i.kind,text:i.text,due:i.due,sphere:sphereOfIt(i),list:i.list},(i.people||[]).map(pn)),at:i.ai.at||i.created||0}));
  /* a document's suggested people and sphere that the owner changed before confirming */
  (S.props||[]).filter(p=>p.kind==="docTags"&&p.status==="accepted"&&p.ai).forEach(p=>edits.push({srcType:"document",ai:p.ai,now:TL.snapOf(p.item,p.tagPeople||[]),at:p.accepted||p.created||0}));
  return TL.lessonsText({type,now:Date.now(),suggestions,edits,nameFixes:(S.trust&&S.trust.names)||[],notNames:Object.values((S.ign&&S.ign.words)||{}).map(w=>w&&w.name).filter(Boolean)})}
async function engineRun(o){
  if(!S.sample)return null;
  const type=ENG_GUIDE[o.type]?o.type:"import",day=o.day||null,me=selfName();
  const dow=day?new Date(day+"T12:00:00").toLocaleDateString("en-US",{weekday:"long"}):"";
  const ppl=S.people.slice(0,250).map(p=>p.name+(p.rel?" ("+p.rel+")":"")+((p.akas||[]).length?" [also heard as "+p.akas.slice(0,4).join(", ")+"]":"")).join("; ");
  const learned=aiLessons(type);
  const evl=(o.events||[]).map(e=>e.id+"|"+e.date+"|"+(e.time||"")+"|"+cleanTitle(e).t.slice(0,70)).join("\n");
  const colls=aiCollText();
  const fixEx=o.type==="quick"?((S.trust&&S.trust.fixes)||[]).filter(f=>f.text).slice(-12).map(f=>"- \""+f.text+"\" was read as "+f.from+" but the owner changed it to "+f.to).join("\n"):"";
  const text=String(o.text||""),chunks=[];for(let i=0;i<text.length;i+=12000)chunks.push(text.slice(i,i+12000));
  const res={title:"",sphere:null,people:[],outputs:[]},seen=new Set();
  for(let ci=0;ci<chunks.length;ci++){
    const out=await S.sample.json(`You read ${o.what||"a piece of text"} for ${me}, the user, and turn it into records for their planner app, ${BR().name}.${o.title?` Source: "${o.title}".`:""} ${day?`The text belongs to ${day} (${dow}); resolve relative dates against it.`:"Infer dates from the text."} Today is ${today()}.${chunks.length>1?` This is part ${ci+1} of ${chunks.length}.`:""}
Spheres (one per output; return the exact string; each in ${me}'s own words, "I" is ${me}): ${aiSphereText()}.
Known people (when someone is the same person, use this exact full name): ${ppl||"(none)"}${o.attendees&&o.attendees.length?`\nKnown attendees: ${o.attendees.join(", ")}`:""}${o.entities?`\nKnown organizations (use the exact name when it is the same one): ${S.orgs.slice(0,250).map(x=>x.name).join("; ")||"(none)"}`:""}
Existing events near that date (id|date|time|title):
${evl||"(none)"}
Existing tags (return a tag's exact name in "collections"; where it sits and what belongs in it where known): ${colls||"(none)"}${aiTagText()?`
Other tags you may add the same way, by name in "collections", only when one clearly fits (at most one from a branch marked one per item): ${aiTagText()}`:""}
${ENG_GUIDE[type]}${fixEx?"\nHow the owner corrected earlier readings of similar entries (learn from these):\n"+fixEx:""}${learned?"\n"+learned:""}
Rules for every output: link an existing event (\"match\" or \"events\") only when the text is clearly about that same occasion; never link because of a shared topic, word or person alone; when unsure, leave it unlinked. When the writer is vague about when something happened (a year, a season, a month, \"around 2011\"), set \"date\" to YYYY or YYYY-MM and add \"datePrec\":\"year|month|season\", \"dateText\":\"their words\" and \"dateApprox\":true when they say around; copy the writer's words (only fix obvious line-break or transcription artefacts); never invent content; merge near-duplicates; every task gets a due date: the stated one, else your best guess with "dueGuess": true; a title never repeats its date or time (the date is its own field: "Call the plumber", not "Call the plumber tomorrow"); every "text" is a short descriptive title, 2 to 8 words and at most 60 characters, that says what the output is about (a task starts with its verb: "Ask Sam about the lease renewal"; an event names the occasion: "Lunch with Maria"; a note names its topic, and a note that covers several topics reads "Note about A, B and C"); "text" is never the whole passage or a long sentence: everything else goes in "detail", in the writer's words;${o.entities?" when the writer says an existing event moved or was cancelled, put that in \"moves\" and do not also output a new event for it;":""} "quote" = a short verbatim snippet (25 words or fewer) from the text that the output comes from; "confidence" = 0 to 1, how sure you are this output is right and wanted.
Return JSON {"title":"short descriptive title for the whole text, max 8 words, never its first words copied; when it covers several unrelated topics, 'Note about A, B and C'","sphere":"best sphere or null","people":["people mentioned, full name if known"],"outputs":[{"kind":"task|event|note","list":"next|waiting|someday or empty","text":"short descriptive title, max 60 characters","detail":"Markdown, verbatim where it comes from the text, or empty","date":"YYYY-MM-DD or null","due":"YYYY-MM-DD or null","dueGuess":true,"time":"e.g. 7:00 AM-12:00 PM, or empty","sphere":"one of the spheres or null","people":["names"],"who":"for waiting tasks the owner's name as spoken, else empty","uncertain":false,"match":"id of an existing event when this output IS that event, else empty","events":["ids of existing events it relates to"],"collections":["existing or sensible new collection names"],"quote":"…","confidence":0.8}]${o.entities?entSpec():""}}. If there is nothing, return an empty outputs list.\n\nTEXT:\n${chunks[ci]}`);
    if(!out)continue;
    if(ci===0){res.title=String(out.title||"").trim();res.sphere=aiSphere(out.sphere)}
    (Array.isArray(out.people)?out.people:[]).forEach(n=>{n=String(n||"").trim();if(n&&!res.people.includes(n))res.people.push(n)});
    if(o.entities){res.contacts=res.contacts||[];res.orgs=res.orgs||[];res.moves=res.moves||[];
      const evIds=new Set((o.events||[]).map(e=>e.id));
      (Array.isArray(out.moves)?out.moves:[]).forEach(m=>{const id=String(m&&m.event||"");if(evIds.has(id)&&!res.moves.some(z=>z.event===id)&&(m.cancel||okDate(m.date)||String(m.time||"").trim()))res.moves.push({event:id,date:okDate(m.date)?m.date:"",time:String(m.time||"").trim(),cancel:!!m.cancel,confidence:Math.max(0,Math.min(1,Number(m.confidence)||.6))})});
      (Array.isArray(out.contacts)?out.contacts:[]).forEach(c=>{const n=String(c&&c.name||"").trim();if(n&&!res.contacts.some(z=>z.name.toLowerCase()===n.toLowerCase()))res.contacts.push({name:n,org:String(c.org||"").trim(),role:String(c.role||"").trim(),rel:String(c.rel||"").trim(),how:String(c.how||"").trim()})});
      (Array.isArray(out.orgs)?out.orgs:[]).forEach(c=>{const n=String(c&&c.name||"").trim();if(n&&!res.orgs.some(z=>z.name.toLowerCase()===n.toLowerCase()))res.orgs.push({name:n,type:ORG_TYPES.includes(c.type)?c.type:"",about:String(c.about||"").trim()})})}
    for(const x of Array.isArray(out.outputs)?out.outputs:[]){if(!x||!String(x.text||x.detail||"").trim())continue;const k=(x.kind||"")+"|"+nzT(x.text||x.detail);if(seen.has(k))continue;seen.add(k);res.outputs.push(x)}}
  return res}
const engCanon=n=>{n=String(n||"").trim();const l=n.toLowerCase();if(!l)return"";const p=S.people.find(x=>x.name.toLowerCase()===l||(x.akas||[]).some(a=>String(a).toLowerCase()===l));return p?p.name:n};
const engKnown=n=>{const l=String(n||"").toLowerCase();return S.people.some(x=>x.name.toLowerCase()===l)};
function engDup(item,quote,src,parent){
  const k=nzT(item.text),qk=nzT(quote);if(!k)return"empty";
  if(S.ign&&S.ign.items[k])return"ignored";
  if(item.kind==="task"&&V().some(i=>i.kind==="task"&&isOpen(i)&&nzT(i.text)===k))return"open task";
  if(item.kind==="event"&&V().some(i=>i.kind==="event"&&i.date===item.date&&sameEv(i.text,item.text)))return"existing event";
  if(item.kind==="note"&&parent&&V().some(i=>i.kind==="note"&&i.parent===parent&&nzT(i.text)===k))return"existing note";
  for(const p of S.props){if(!p.item)continue;
    const same=nzT(p.item.text)===k,origin=(src&&src.link&&p.src&&p.src.link===src.link)||(parent&&p.parent===parent),sameSrc=origin||p.date===item.date;
    if(same&&p.status==="rejected")return"dismissed before";
    if(same&&sameSrc)return p.status==="accepted"?"already filed":"already in Inbox";
    if(qk&&qk.length>12&&origin&&nzT(p.quote)===qk)return"same quote"}
  return""}
/* outs: engine outputs. o: {type, day, itemDay, taskOnDue, src, parent, sphere, mapName(name)->name|null, evIds:Set, linkEv, reason} */
async function engineFile(outs,o){
  const r={n:0,auto:0,dup:0,matched:[]},mapName=o.mapName||engCanon;
  for(const x of outs||[]){
    const kind=["task","event","note"].includes(x.kind)?x.kind:"note";
    if(kind==="event"&&x.match&&o.evIds&&o.evIds.has(x.match)){r.matched.push(x.match);continue}
    let date=o.itemDay||(okDate(x.date)?x.date:(o.day||today()));
    const sphere=aiSphere(x.sphere)||o.sphere||DEFAULT_SPHERE;
    const people=[...new Set((Array.isArray(x.people)?x.people:[]).map(mapName).filter(Boolean))].filter(n=>engKnown(n)||!isIgnored(n));
    const item={kind,text:String(x.text||String(x.detail||"").split("\n")[0]).trim().slice(0,kind==="task"?300:600),detail:String(x.detail||""),sphere,date};
    /* every item gets a short descriptive title: when the AI still put the whole passage in the title, it moves into the body (src/titles.ts) */
    {const st=TT.splitTitle(item.text,item.detail);if(st.changed){item.text=st.text;item.detail=st.detail}}
    {const fz=kind==="task"?null:fuzzyFromOutput(x);if(fz){date=fz.date;item.date=date;item.datePrec=fz.prec;if(fz.label)item.dateText=fz.label;if(fz.approx)item.dateApprox=true}}
    if(kind==="task"){item.status=x.done?"done":"open";const due=okDate(x.due)?x.due:null;if(due){item.due=due}item.logged=o.day||today();if(x.list==="waiting"||x.list==="someday")item.list=x.list;if(o.taskOnDue&&due)item.date=date=due}
    if(kind==="event"){const tm=normRange(x.time);if(tm)item.time=tm}
    const evs=[...(o.linkEv?[o.linkEv]:[]),...(Array.isArray(x.events)?x.events:[]).filter(id=>o.evIds&&o.evIds.has(id))];if(evs.length)item.events=[...new Set(evs)];
    if(o.parent)item.parent=o.parent;
    const quote=String(x.quote||"").trim().slice(0,240);
    if(!String(item.detail||"").trim()&&quote&&kind!=="note")item.detail=quote;
    const why=engDup(item,quote,o.src,o.parent);if(why){r.dup++;continue}
    const key=engKey(o.type,kind,item.list),conf=Math.max(0,Math.min(1,Number(x.confidence)||0.5));
    const newPeople=people.filter(n=>!engKnown(n));
    const p=await addProp({kind:"add",date,src:o.src,parent:o.parent||null,capture:o.capture||null,...(o.origText?{original:o.origText,guessKind:kind}:{}),srcType:o.type,ruleKey:key,ai:TL.snapOf(item,people),quote,confidence:conf,dueGuess:kind==="task"&&!!item.due&&x.dueGuess!==false,
      reason:(o.reason||"From "+((o.src&&o.src.name)||"text"))+(kind==="task"&&x.list==="waiting"?" · waiting on "+(x.who||"someone"):"")+(x.uncertain?" · owner unclear, check":"")+(okDate(x.date)||kind!=="note"||o.day?"":" · day not found, check it"),
      ignoreGuess:(o.type==='meeting'||o.type==='evernote')?people.filter(n=>!engKnown(n)):[],...(kind!=="event"&&(item.events||[]).length?{linkEvents:item.events}:{}),...(kind!=="event"&&!(item.events||[]).length&&x.mentionsEvent?{eventOffer:{title:String(x.mentionsEvent).slice(0,100)}}:{}),tagPeople:people,tagEvents:[],tagColls:(Array.isArray(x.collections)?x.collections:[]).map(String).filter(Boolean).slice(0,4),item});
    /* added directly when the AI is sure enough for this kind of thing; how sure is learned from what the owner does (learnFrom) */
    if(directOn()&&!o.noDirect&&conf>=directTh(key)&&!newPeople.length&&!x.uncertain){await acceptProp(p.id,1,{auto:true});r.auto++;r.autoIds=(r.autoIds||[]).concat(p.id)}else r.n++}
  return r}
async function saveCapture(text,o){if(!S.db)return null;const c={id:uid("k"),type:o.type,src:o.src||{},day:o.day||null,text:String(text).slice(0,900000),at:Date.now(),...(o.extra||{})};upsertLocal("caps",c);await save("caps",c);return c}
/* ---------- processing status (owner, 2026-12-05: a dictated note said processing failed, and Captures showed nothing about it and
   had no way to try again) ----------
   cap.proc = {status: "ok" | "failed" | "none" (saved without processing), at, runs, why?}. Captures from before this have no proc:
   capProc reads it from what they hold (anything found or a result means processed; nothing at all means it never finished). */
function aiWhy(e){const c=e&&e.code;if(navigator.onLine===false||c==="offline")return"no connection";
  return({network:"the connection dropped",timeout:"it took too long",rate:"the AI service was busy",upstream:"the AI service returned an error"})[c]||"the AI service didn't answer"}
function capProc(cap){if(cap.proc)return cap.proc;const F=capFound(cap);
  return cap.result||capProps(cap.id).length||capMoves(cap.id).length||F.people.length||F.orgs.length?{status:"ok",at:cap.at,runs:1}:{status:"failed",at:cap.at,runs:0}}
function setProc(cap,status,why){cap.proc={status,at:Date.now(),runs:((cap.proc&&cap.proc.runs)||0)+(status==="ok"?1:0),...(why?{why}:{})}}
/* the Journal note a long capture was saved as (older captures didn't keep its id: found by its text and time) */
function capNoteOf(cap){if(cap.noteId)return itemById(cap.noteId)||null;if(cap.type!=="journal")return null;
  return S.items.find(n=>n.journal&&n.kind==="note"&&(n.original===cap.text||n.detail===cap.text)&&Math.abs((n.created||0)-(cap.at||0))<600000)||null}
const capWhen=t=>{const d=new Date(t);return shortDate(ymd(d))+" at "+d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})};
/* process a capture again (or for the first time, after a failure): the AI reads it, what isn't added yet is replaced, and the
   From your note card opens when something needs a decision */
async function processCapture(capId){const cap=(S.caps||[]).find(k=>k.id===capId);if(!cap)return;
  if(!S.sample){toast("AI is not available here.");return}if(S.capBusy===capId)return;
  if(S.capCard&&S.capCard.id===capId&&document.getElementById("modal").classList.contains("on"))closeModal();
  toast("Processing it…",30000);await reviseCapture(capId,"",{card:true,again:true})}
/* any note, from its … menu: processed through its capture record (made here if it has none, e.g. Save Only) */
async function processNote(noteId){const n=itemById(noteId);if(!n)return;if(!S.sample){toast("AI is not available here.");return}
  let cap=(S.caps||[]).find(k=>k.noteId===noteId)||(S.caps||[]).find(k=>capNoteOf(k)===n);
  if(!cap)cap=await saveCapture(n.detail||n.text,{type:"journal",src:{name:"Capture",loc:(n.src&&n.src.loc)||""},day:n.date||today(),extra:{noteId:n.id,title:n.text}});
  if(cap)await processCapture(cap.id)}
const noteCap=n=>(S.caps||[]).find(k=>k.noteId===n.id);
async function finishCapture(c,r){c.result={n:r.n,auto:r.auto,dup:r.dup};await save("caps",c)}
function engToast(r,lead,extra){
  const bits=[];if(r.auto)bits.push(r.auto+" added");if(r.n)bits.push(r.n+" in your Inbox for review");if(r.dup)bits.push(r.dup+" already there, skipped");if(extra)bits.push(extra);
  const m=(lead?lead+" · ":"")+(bits.join(" · ")||"nothing new to pull out");
  if(r.n)toastGo(m,"Review",()=>{S.inboxTab="New";location.hash="#review";render()},12000);
  else if(r.auto)toastUndo(m,async()=>{for(const id of r.autoIds||[])await undoAuto(id,1);toast("Undone.")});
  else toast(m,5000)}
/* ---------- "From your note": everything a capture became, shown together ----------
   (owner, 2026-12-04: "show the card for every note the AI sorted; let me turn on auto-confirm right there; add a new organization
   together with a new person; offer spouses and children, with an easy way to reject them".) After the AI reads a capture, the events,
   tasks and notes it found, and the new people and organizations, are listed in one sheet with Add / Skip per row and Accept all.
   S.maint.capReview: ask = nothing is added until you say (default); single = a capture that gave exactly one thing adds it;
   sure = things the AI is certain of (CAP_SURE) are added, the rest wait on the card. The card opens whenever something still needs
   a decision. What was found about new people and organizations is kept on the capture record (cap.found) until you decide. */
const CAP_MODES=[["ask","Ask me every time"],["single","Add single items for me"],["sure","Add what’s certain for me"]];
const capMode=()=>{const m=S.maint&&S.maint.capReview;return CAP_MODES.some(x=>x[0]===m)?m:"ask"};
const CAP_SURE=.98;
const capProps=id=>S.props.filter(p=>p.capture===id&&p.kind==="add"&&p.item);
const capMoves=id=>S.props.filter(p=>p.capture===id&&p.kind==="moveEv");
const capFound=c=>c.found||(c.found={people:[],orgs:[]});
/* "the dentist moved to Tuesday": a change to an event already in the log, not a second event. It always waits for a tap (it edits existing data). */
function capPrepare(res){const mv=(res&&res.moves)||[];if(!mv.length)return res;
  const evs=mv.map(m=>S.items.find(i=>i.id===m.event)).filter(Boolean);
  res.outputs=(res.outputs||[]).filter(x=>!(x.kind==="event"&&evs.some(ev=>sameEv(ev.text,x.text))));return res}
async function capFileMoves(cap,res){
  for(const m of(res&&res.moves)||[]){const ev=S.items.find(i=>i.id===m.event);if(!ev||ev.archivedAt)continue;
    const nd=m.date&&m.date!==ev.date?m.date:"",nt=m.time&&normRange(m.time)!==ev.time?m.time:"";
    if(!m.cancel&&!nd&&!nt)continue;
    if(S.props.some(p=>p.kind==="moveEv"&&p.targetId===ev.id&&p.capture===cap.id&&p.status!=="rejected"))continue;
    await addProp({kind:"moveEv",date:ev.date,capture:cap.id,targetId:ev.id,newDate:nd,newTime:nt,cancel:!!m.cancel,confidence:m.confidence,reason:"From your capture"})}}
const capPending=c=>capMoves(c.id).filter(p=>p.status==="pending").length+capProps(c.id).filter(p=>p.status==="pending").length+capFound(c).people.filter(f=>f.status==="pending").length+capFound(c).orgs.filter(f=>f.status==="pending").length;
/* a bare first name that matches exactly one known person means that person */
function capMapName(n){const c=engCanon(n);if(c!==n)return c;n=String(n||"").trim();if(n&&!/\s/.test(n)){const m=S.people.filter(p=>!p.isSelf&&p.name.split(/\s+/)[0].toLowerCase()===n.toLowerCase());if(m.length===1)return m[0].name}return n}
async function capFindEntities(cap,res){
  const F=capFound(cap),has=(L,n)=>L.some(z=>z.name.toLowerCase()===String(n).toLowerCase()),cs=(res&&res.contacts)||[],os=(res&&res.orgs)||[];
  const add=n=>{n=String(n||"").trim();if(!n||engKnown(n)||capMapName(n)!==n||isIgnored(n)||has(F.people,n)||F.people.length>=10)return;const c=cs.find(z=>z.name.toLowerCase()===n.toLowerCase())||{};F.people.push({name:n,org:c.org||"",role:c.role||"",rel:c.rel||"",how:c.how||"",status:"pending"})};
  const addOrg=(n,type,about)=>{n=String(n||"").trim();if(!n||orgByName(n)||(S.ign&&S.ign.orgs[ignKey(n)])||isIgnored(n)||has(F.orgs,n)||F.orgs.length>=6)return;F.orgs.push({name:n,type:type||"",about:about||"",status:"pending"})};
  cs.forEach(c=>add(c.name));
  capProps(cap.id).filter(p=>p.status==="pending").forEach(p=>(p.tagPeople||[]).forEach(add));
  os.forEach(o=>addOrg(o.name,o.type,o.about));
  F.people.filter(f=>f.status==="pending"&&f.org).forEach(f=>{const o=os.find(z=>z.name.toLowerCase()===f.org.toLowerCase());addOrg(f.org,o&&o.type,o&&o.about)});
  await save("caps",cap)}
async function capApplyMode(cap){
  const m=capMode(),F=capFound(cap),ps=capProps(cap.id).filter(p=>p.status==="pending"),unk=n=>!engKnown(n);
  let pick=[];
  if(m==="single"){if(ps.length===1&&!F.people.some(f=>f.status==="pending")&&!F.orgs.some(f=>f.status==="pending")&&!(ps[0].tagPeople||[]).some(unk))pick=ps}
  else if(m==="sure")pick=ps.filter(p=>(p.confidence||0)>=CAP_SURE&&!p.dueGuess&&!(p.tagPeople||[]).some(unk));
  for(const p of pick)await acceptProp(p.id,1,{auto:true});
  return pick.map(p=>p.id)}
/* after the AI has read a capture and its outputs are filed as proposals: add what the chosen setting allows, then open the card if anything is left to decide */
async function capAfterRead(cap,res,r,lead){
  cap.result={n:r.n,auto:0,dup:r.dup};setProc(cap,"ok");
  await capFileMoves(cap,res);
  await capFindEntities(cap,res);
  const ids=await capApplyMode(cap);cap.result.auto=ids.length;
  S.inboxTab="New";const t=document.getElementById("toast");if(t)t.style.display="none";
  await save("caps",cap);
  if(capPending(cap)){S.capCard=null;render();openCapCard(cap.id,{lead,dup:r.dup});return}
  render();
  if(ids.length)addedSheet(ids,lead);else engToast({n:0,auto:0,dup:r.dup},lead)}
async function capAddOrg(cap,name){
  const had=orgByName(name),oid=await ensureOrg(name);if(!oid)return null;const o=S.orgs.find(x=>x.id===oid),fo=capFound(cap).orgs.find(z=>z.name.toLowerCase()===String(name).toLowerCase());
  if(fo){if(!had)fo.created=true;fo.status="added";fo.id=oid;if(fo.type&&!o.type)o.type=fo.type;if(fo.about&&!o.note)o.note=fo.about;upsertLocal("orgs",o);await save("orgs",o)}
  return o}
async function capAddPerson(cap,f){
  const had=S.people.find(x=>x.name.toLowerCase()===f.name.toLowerCase()),pid=had?had.id:await ensureEntity("people",f.name),p=S.people.find(x=>x.id===pid);if(!p)return;
  if(!had)f.created=true;
  if(f.org){const o=await capAddOrg(cap,f.org);if(o&&!p.org){p.org=o.id;p.company=o.name}}
  if(f.role&&!p.role)p.role=f.role;
  const ctx=[f.rel,f.how].filter(Boolean).join(". ");if(ctx&&!p.context)p.context=ctx;
  if(p.company)reconcileCurrent(p);
  upsertLocal("people",p);await save("people",p);f.status="added";f.id=pid;await save("caps",cap)}
async function capUndoAll(cap){
  for(const p of[...capProps(cap.id),...capMoves(cap.id)].filter(p=>p.status==="accepted"))await undoAuto(p.id,1);
  const F=capFound(cap);
  for(const f of F.people.filter(f=>f.created&&f.status==="added")){if(!S.items.some(i=>(i.people||[]).includes(f.id))){S.people=S.people.filter(x=>x.id!==f.id);await del("people",f.id)}f.status="undone"}
  for(const f of F.orgs.filter(f=>f.created&&f.status==="added")){if(!S.people.some(p=>p.org===f.id||(p.orgs||[]).some(e=>e.org===f.id))){S.orgs=S.orgs.filter(x=>x.id!==f.id);await del("orgs",f.id)}f.status="undone"}
  S._m=null;await save("caps",cap)}
async function capAcceptAll(cap){
  const F=capFound(cap);
  for(const f of F.people.filter(f=>f.status==="pending"))await capAddPerson(cap,f);
  for(const f of F.orgs.filter(f=>f.status==="pending"))await capAddOrg(cap,f.name);
  for(const p of[...capProps(cap.id),...capMoves(cap.id)].filter(p=>p.status==="pending"))await acceptProp(p.id,1);
  await save("caps",cap)}
function capCardHtml(cap){
  const ps=capProps(cap.id),F=capFound(cap),C=S.capCard||{},mode=capMode(),streak=(S.trust&&S.trust.cardOk)||0;
  const title=cap.title||String(cap.text||"").split("\n")[0].slice(0,80),when=cap.at?new Date(cap.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):"";
  const lk=(a,id,t)=>`<button type="button" class="lnk" data-cc="${a}"${id!=null?` data-id="${esc(id)}"`:""}>${t}</button>`;
  /* a row's decision is two round icon buttons at its trailing edge, like iOS: ✕ skips, + adds (owner, 2026-12-06: "not an Apple
     design"); once decided, the state is a word on the detail line and Undo is the one trailing link */
  const cb=(a,id,icon,label,cls)=>`<button type="button" class="cc-cb ${cls}" data-cc="${a}"${id!=null?` data-id="${esc(id)}"`:""} aria-label="${label}" title="${label}">${ic(icon)}</button>`;
  const decide=(a,id,addLabel)=>cb(a+"skip",id,"close","Skip","cc-no")+cb(a+"add",id,"plus",addLabel||"Add","cc-yes");
  const stP=p=>p.status==="pending"?decide("",p.id):p.status==="accepted"?lk("undo",p.id,"Undo"):"";
  const stWord=s=>s==="accepted"||s==="added"?`<span class="cc-ok">${ic("check")}Added</span>`:s==="rejected"||s==="skipped"?`<span class="cc-st">Skipped</span>`:s==="undone"?`<span class="cc-st">Removed</span>`:"";
  const detail=p=>{const it=p.item,k=it.kind||"note",b=[];
    if(k==="event"){b.push(shortDate(it.date));if(it.time)b.push(it.time)}
    else if(k==="task"){if(it.due)b.push("due "+rel(it.due)+(p.dueGuess?" (guessed)":""));if(it.list==="waiting")b.push("waiting on someone");else if(it.list==="someday")b.push("someday")}
    else if(it.date&&it.date!==cap.day)b.push(shortDate(it.date));
    (p.tagPeople||[]).slice(0,3).forEach(n=>b.push(n));return b.join(" · ")};
  /* one row, iOS-style: kind tile, then the title over one grey detail line, then the decision at the trailing edge. A pending
     item's title is a button that opens it in the Inbox to edit (the old Edit link). */
  const row=(tile,main,sub,acts,o)=>{o=o||{};return`<div class="cc-row${o.off?" cc-off":""}"><span class="cc-t">${tile}</span><div class="cc-b">${o.edit?`<button type="button" class="cc-x" data-cc="edit" data-id="${esc(o.edit)}" title="Edit">${main}</button>`:`<div class="cc-x">${main}</div>`}${sub?`<div class="cc-m">${sub}</div>`:""}</div>${acts?`<div class="cc-a">${acts}</div>`:""}</div>`};
  /* each kind is an inset group under a small heading with its count, like Settings; the tiles carry the kind's colour */
  const block=(k,label,n,rows)=>`<section class="cc-sec k-${k}"><h4 class="cc-sh">${label}<span class="cc-n">${n}</span></h4><div class="cc-grp">${rows}</div></section>`;
  const sub=(word,...bits)=>[word,...bits].filter(Boolean).join(`<span class="cc-dot"> · </span>`);
  const mv=capMoves(cap.id),stM=p=>p.status==="pending"?cb("skip",p.id,"close","Skip","cc-no")+cb("add",p.id,"check",p.cancel?"Cancel it":"Move it","cc-yes"):p.status==="accepted"?lk("undo",p.id,"Undo"):"";
  const mvWord=p=>p.status==="accepted"?`<span class="cc-ok">${ic("check")}${p.cancel?"Cancelled":"Moved"}</span>`:p.status==="pending"?"":`<span class="cc-st">${p.undone?"Put back":"Skipped"}</span>`;
  const mvRow=p=>{const ev=S.items.find(i=>i.id===p.targetId),was=p.status==="accepted"&&p.prev?p.prev:ev;return row(kindTile("event"),esc(moveText(p)),sub(mvWord(p),was?esc("was "+shortDate(was.date)+(was.time?" · "+was.time:"")):""),stM(p),{off:p.status==="rejected"})};
  /* the sphere is read for each thing (no choice on the capture sheet) and can be changed here, like any other field */
  const sphSel=p=>{if(p.status==="rejected")return"";const it=p.status==="accepted"&&p.createdId&&itemById(p.createdId);return`<select class="sphsel cc-sph" data-cc-sph="${esc(p.id)}" aria-label="Sphere">${sphereOpts((it&&it.sphere)||p.item.sphere||DEFAULT_SPHERE)}</select>`};
  const group=(label,k)=>{const a=ps.filter(p=>(p.item.kind||"note")===k),m=k==="event"?mv:[];return a.length||m.length?block(k,label,a.length+m.length,a.map(p=>row(kindTile(k),esc(p.item.text),sub(stWord(p.status==="rejected"&&p.undone?"undone":p.status),esc(detail(p)),sphSel(p)),stP(p),{edit:p.status==="pending"&&p.id,off:p.status==="rejected"})).join("")+m.map(mvRow).join("")):""};
  const orgPend=F.orgs.filter(o=>o.status==="pending"),orgOf=f=>f.org&&orgPend.find(o=>o.name.toLowerCase()===f.org.toLowerCase());
  const stF=(i,kind,f,addLabel)=>f.status==="pending"?decide(kind,i,addLabel):"";
  const people=F.people.map((f,i)=>{const o=orgOf(f),s=[f.rel,f.org&&(f.org+(o?" (new organization)":"")),f.role,f.how].filter(Boolean).join(" · ");return row(`<span class="ktile k-person" aria-hidden="true">👤</span>`,esc(f.name),sub(stWord(f.status),esc(s)),stF(i,"p",f,o?"Add both":"Add"),{off:f.status==="skipped"||f.status==="undone"})}).join("");
  const orgs=F.orgs.map((f,i)=>({f,i})).filter(({f})=>f.status!=="pending"||!F.people.some(p=>p.status==="pending"&&p.org&&p.org.toLowerCase()===f.name.toLowerCase())).map(({f,i})=>row(`<span class="ktile k-org" aria-hidden="true">🏢</span>`,esc(f.name),sub(stWord(f.status),esc([f.type,f.about].filter(Boolean).join(" · "))),stF(i,"o",f),{off:f.status==="skipped"||f.status==="undone"})).join("");
  const nAcc=ps.filter(p=>p.status==="accepted").length+mv.filter(p=>p.status==="accepted").length+F.people.filter(f=>f.status==="added").length+F.orgs.filter(f=>f.status==="added").length;
  /* one pop-up, not three links in a row: the same choice in a line instead of three */
  const left=capPending(cap),modeLinks=`<select class="cc-modesel" data-cc-mode aria-label="For next time">${CAP_MODES.map(([v,l])=>`<option value="${v}"${mode===v?" selected":""}>${l}</option>`).join("")}</select>`;
  /* how processing went, and when; Process Again and the note it was saved as (owner, 2026-12-05) */
  const pr=capProc(cap),busyP=S.capBusy===cap.id,unproc=pr.status!=="ok",note=capNoteOf(cap);
  const procTxt=busyP?"Processing…":pr.status==="failed"?`<span class="cl-bad">Not processed.</span> ${pr.why?"Processing didn’t work ("+esc(pr.why)+") on "+esc(capWhen(pr.at))+".":"Processing didn’t finish."}${note?" Your note is safe.":""}`
    :pr.status==="none"?"Saved without processing"+(pr.at?" on "+esc(capWhen(pr.at)):"")+".":"Processed "+esc(capWhen(pr.at||cap.at))+(pr.runs>1?" · processed "+pr.runs+" times":"")+".";
  const nudge=mode==="ask"&&streak>=5?`You’ve accepted the last ${streak} as read. Tired of confirming?`:mode==="single"&&streak>=8?`You’ve accepted the last ${streak} as read. Want it bolder?`:"";
  const dup=C.dup||(cap.result&&cap.result.dup)||0,busy=S.capBusy===cap.id;
  /* laid out like an iOS sheet (owner, 2026-12-06: "looks clobbered together, not an Apple design"): a navigation bar (Undo All ·
     title · Done), the note and its status as a subtitle, inset groups per kind, a Messages-style field to revise, one full-width
     primary only while something waits, then a Settings-style group for the note itself (Open Note, Process Again, For Next Time). */
  return`<div class="cc-nav"><span class="cc-nl">${nAcc?lk("undoall",null,"Undo All"):""}</span><h3 class="cc-title">From your note</h3><span class="cc-nr"><button type="button" class="lnk cc-done" data-cc="close">Done</button></span></div>
  <div class="cc-head"><div class="cc-src">${esc(title)}</div><div class="cc-proc">${procTxt}${dup?" "+dup+" already there, skipped.":""}</div></div>
  <div class="cc-list">${group("Events","event")}${group("Tasks","task")}${group("Notes","note")}${people||orgs?block("person","New people and organizations",(people+orgs).split('class="cc-row').length-1,people+orgs):""}${!ps.length&&!mv.length&&!people&&!orgs?`<p class="cc-empty">${unproc?"Nothing yet. Process it to see the events, tasks and notes in it.":"Nothing new to pull out of this one."}</p>`:""}</div>
  ${S.sample&&!unproc?`<div class="cc-fix"><div class="cc-fbox"><input class="capfix" id="cc_fix" placeholder="${busy?"Reading it again…":"Tell me what to change"}" ${busy?"disabled":""} autocomplete="off" aria-label="Tell me what to change, e.g. the dentist is Tuesday">${S.dict&&!busy?`<button type="button" class="cc-mic" data-cc="mic" aria-label="Dictate" title="Dictate">${ic("mic")}</button>`:""}</div><button type="button" class="cc-send" data-cc="fix" aria-label="Revise" title="Revise" ${busy?"disabled":""}>${ic("up")}</button></div>`:""}
  ${unproc&&!left?`<div class="cc-go"><button type="button" class="pri" data-cc="again" ${S.sample&&!busyP?"":"disabled"}>${busyP?"Processing…":"Process Now"}</button></div>`:left?`<div class="cc-go"><button type="button" class="pri" data-cc="all">Accept All${left>1?" "+left:""}</button></div>`:""}
  <div class="cc-grp cc-opts">${note?`<button type="button" class="cc-opt" data-cc="note"><span>Open Note</span>${ic("chev")}</button>`:""}${!unproc&&S.sample&&!busyP?`<button type="button" class="cc-opt cc-acc" data-cc="again"><span>Process Again</span></button>`:""}<label class="cc-opt"><span>For Next Time</span>${modeLinks}</label></div>
  ${nudge?`<p class="cc-foot">${esc(nudge)}</p>`:""}`}
function openCapCard(capId,o){
  o=o||{};const cap=(S.caps||[]).find(k=>k.id===capId);if(!cap)return;
  if(!S.capCard||S.capCard.id!==capId)S.capCard={id:capId,skipped:false,dup:o.dup||0};
  openModal(capCardHtml(cap),false);g("mbox").classList.add("ccbox");g("mbox").onclick=capCardClick;
  g("mbox").onchange=async e=>{const md=e.target.closest&&e.target.closest("[data-cc-mode]");if(md){const b={dataset:{cc:"mode",v:md.value}};return capCardClick({target:{closest:()=>b}})}
    const s=e.target.closest&&e.target.closest("[data-cc-sph]");if(!s)return;const p=S.props.find(x=>x.id===s.dataset.ccSph);if(!p||!p.item)return;
    p.item.sphere=s.value;p.item.sphereSet=true;await save("props",p);const it=p.createdId&&itemById(p.createdId);if(it){it.sphere=s.value;await saveItem(it)}};
  g("mbox").onkeydown=e=>{if(e.key==="Enter"&&e.target&&e.target.id==="cc_fix"&&!e.isComposing){e.preventDefault();const b=g("mbox").querySelector('[data-cc="fix"]');if(b)b.click()}}}
/* repaint the open card (after the AI has read it again) */
function paintCapCard(){const C=S.capCard,cap=C&&(S.caps||[]).find(k=>k.id===C.id),m=g("mbox");
  if(!cap||!m||!document.getElementById("modal").classList.contains("on")||!m.querySelector(".cc-list"))return;const st=m.scrollTop;m.innerHTML=capCardHtml(cap);m.scrollTop=st}
async function capCardClick(e){
  const b=e.target.closest&&e.target.closest("[data-cc]");if(!b)return;const C=S.capCard;if(!C)return;const cap=(S.caps||[]).find(k=>k.id===C.id);if(!cap)return;
  const a=b.dataset.cc,id=b.dataset.id,F=capFound(cap),prop=id&&S.props.find(p=>p.id===id),i=+id;
  const paint=async()=>{await save("caps",cap);const m=g("mbox"),st=m.scrollTop;m.innerHTML=capCardHtml(cap);m.scrollTop=st;render()};
  const skipped=async()=>{C.skipped=true;if(S.trust){S.trust.cardOk=0;await saveTrust()}};
  switch(a){
    case"close":case"later":{closeModal();if(capPending(cap))toastGo(capPending(cap)+" waiting in your Inbox.","Review",()=>{S.inboxTab="New";location.hash="#review";render()},8000);return}
    case"add":if(prop)await acceptProp(id,1);return paint();
    case"skip":if(prop){await rejectProp(id,1);await skipped()}return paint();
    case"undo":if(prop)await undoAuto(id,1);return paint();
    case"edit":closeModal();S.inboxTab="New";S.inboxFocus=id;location.hash="#review";render();return;
    case"padd":{const f=F.people[i];if(f)await capAddPerson(cap,f);return paint()}
    case"pskip":{const f=F.people[i];if(f){f.status="skipped";for(const p of capProps(cap.id).filter(p=>p.status==="pending"&&(p.tagPeople||[]).some(n=>n.toLowerCase()===f.name.toLowerCase()))){p.tagPeople=p.tagPeople.filter(n=>n.toLowerCase()!==f.name.toLowerCase());await save("props",p)}await skipped()}return paint()}
    case"oadd":{const f=F.orgs[i];if(f)await capAddOrg(cap,f.name);return paint()}
    case"oskip":{const f=F.orgs[i];if(f){f.status="skipped";await skipped()}return paint()}
    case"all":{await capAcceptAll(cap);if(S.trust){S.trust.cardOk=C.skipped?0:(S.trust.cardOk||0)+1;await saveTrust()}return paint()}
    case"undoall":await capUndoAll(cap);return paint();
    case"again":return processCapture(cap.id);
    case"note":{const n=capNoteOf(cap);closeModal();if(n)openItem(n.id);return}
    case"fix":{const i=g("cc_fix"),v=i&&i.value.trim();if(!v){toast("Say or type what to change first.");return}
      S.capBusy=cap.id;await paint();await reviseCapture(cap.id,v,{inCard:true});return}
    case"mic":{const inp=g("cc_fix");if(!S.dict||!inp)return;if(S.capUi&&S.capUi.rec&&S.capUi.ta===inp){S.dict.stop();return}S.capUi={rec:false,dictated:false,ta:inp};inp.focus();S.dict.start().catch(()=>toast("Couldn't start dictation."));return}
    case"mode":{S.maint.capReview=b.dataset.v;await saveMaint();toast(b.dataset.v==="ask"?"I’ll ask every time.":b.dataset.v==="single"?"From the next capture, a single item is added for you.":"From the next capture, what the AI is certain of is added for you.",4000);return paint()}}}
/* ---------- Library › Captures: everything captured, and what each became ----------
   A page of its own (owner, 2026-12-05: the history was only reachable from the New sheet). Each capture is a card: a tile for what it
   was (a long note is a note, a quick line is the kind it was read as), its first words, when and how, and a chip per kind of thing it
   became with the count. A click opens the From your note card, where it can be looked at again, changed or undone. */
function capStats(cap){
  const ps=capProps(cap.id).filter(p=>p.status!=="rejected"),F=capFound(cap),mv=capMoves(cap.id).filter(p=>p.status==="accepted");
  const c={event:0,task:0,note:0,change:mv.length,person:F.people.filter(f=>f.status==="added").length,org:F.orgs.filter(f=>f.status==="added").length};
  ps.forEach(p=>{const k=p.item.kind||"note";c[k]=(c[k]||0)+1});
  const total=Object.values(c).reduce((a,b)=>a+b,0),first=capProps(cap.id)[0];
  return{c,total,waiting:capPending(cap),proc:capProc(cap),kind:cap.type==="journal"?"note":(first&&first.item.kind)||"note"}}
const CAP_CHIPS=[["event","🗓️","event"],["task","✅","task"],["note","📝","note"],["change","🔁","event change"],["person","👤","person"],["org","🏢","organization"]];
/* the standard list panel (docs/DESIGN.md › Lists): Show (the standard views, with counts), Filter (search and pills) and View
   (group, sort, direction), exactly as Events and Collections have them; rows are standard `.it` rows. */
const CAP_SORTS=[["new","Newest first"],["old","Oldest first"],["most","Most items"]];
const CAP_GROUPS=[["day","Day"],["month","Month"],["kind","What it was"],["","None"]];
const CAP_MADE=[["event","🗓️ Events"],["task","✅ Tasks"],["note","📝 Notes"],["change","🔁 Event changes"],["person","👤 People"],["org","🏢 Organizations"]];
function pageCaptures(){
  const F=S.capf=S.capf||{};F.view=F.view||"all";F.sort=F.sort||"new";F.group=F.group==null?"day":F.group;
  /* every capture, processed or not: one that failed or was saved without processing is listed too, so it can be processed */
  const all=(S.caps||[]).map(k=>({k,st:capStats(k),day:k.at?ymd(new Date(k.at)):""}));
  /* long notes captured before captures had a record of their own: the note in the Journal collection is the capture, and what was
     made from it is found by its `parent`. Read-only (nothing is written); a click opens the note. */
  const seenNote=new Set((S.caps||[]).map(k=>{const n=capNoteOf(k);return n&&n.id}).filter(Boolean));
  S.items.filter(i=>i.journal&&i.kind==="note"&&i.src&&i.src.name==="Capture"&&!i.archivedAt&&!seenNote.has(i.id)).forEach(n=>{
    const made=S.items.filter(i=>i.parent===n.id&&!i.archivedAt),waiting=S.props.filter(p=>p.parent===n.id&&p.kind==="add"&&p.status==="pending").length,c={event:0,task:0,note:0,change:0,person:0,org:0};
    made.forEach(i=>{const k=i.kind||"note";c[k]=(c[k]||0)+1});const total=made.length;if(!total&&!waiting)return;
    const at=n.created||(n.date?new Date(n.date+"T12:00:00").getTime():0);
    all.push({k:{id:"note:"+n.id,title:n.text,at,type:"journal",legacy:n.id},st:{c,total,waiting,kind:"note"},day:at?ymd(new Date(at)):n.date||""})});
  const t=today(),w0=weekStart(t),w1=addDays(w0,6),q=(F.q||"").toLowerCase();
  /* Waiting: something needs you, a decision on the card or a capture that wasn't processed */
  const VIEWS=[["all","All",()=>true],["wait","Waiting",x=>x.st.waiting>0||(x.st.proc&&x.st.proc.status==="failed")],["today","Today",x=>x.day===t],["week","This week",x=>x.day>=w0&&x.day<=w1]];
  const cnt=Object.fromEntries(VIEWS.map(([v,,f])=>[v,all.filter(f).length]));
  const vf=(VIEWS.find(v=>v[0]===F.view)||VIEWS[0])[2];
  const arr=all.filter(x=>vf(x)&&(!q||String(x.k.title||x.k.text||"").toLowerCase().includes(q))&&(!F.made||x.st.c[F.made]>0)&&(!F.len||(F.len==="long")===(x.k.type==="journal")));
  const by={new:(a,b)=>(b.k.at||0)-(a.k.at||0),old:(a,b)=>(a.k.at||0)-(b.k.at||0),most:(a,b)=>b.st.total-a.st.total||(b.k.at||0)-(a.k.at||0)};
  arr.sort(by[F.sort]||by.new);if(F.rev)arr.reverse();
  const pick=(k,label,opts)=>`<select class="pillsel ${F[k]?"on":""}" data-act="cpf" data-k="${k}"><option value="">${label}</option>${opts.map(([v,l])=>`<option value="${esc(v)}" ${F[k]===v?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const sel=(k,opts)=>`<select data-act="cpf" data-k="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${(F[k]||"")===v?"selected":""}>${esc(l)}</option>`).join("")}</select>`;
  const h=`<p class="mute lsub" style="margin:0 0 4px">Everything you’ve captured, whether it was processed, and what each became. Open one to look again, process it again, change it or undo it. · ${all.length} capture${all.length===1?"":"s"}</p><div class="ctlp" data-vk="captures"><div class="ctlr"><div class="ctll">Show</div><div class="ctlc"><div class="seg">${VIEWS.map(([v,l])=>`<button type="button" class="vw ${F.view===v?"on":""}" data-act="cpv" data-v="${v}">${l} <span class="mute">${cnt[v]}</span></button>`).join("")}</div></div></div>
  <div class="ctlr"><div class="ctll">Filter</div><div class="ctlc"><input data-act="cpq" data-q placeholder="Search captures" value="${esc(F.q||"")}" style="width:190px">${pick("made","Made",CAP_MADE)}${pick("len","Length",[["quick","Quick line"],["long","Long note"]])}</div></div>
  <div class="ctlr"><div class="ctll">View</div><div class="ctlc"><span class="mute">Group</span>${sel("group",CAP_GROUPS)}<span class="mute">Sort</span>${sel("sort",CAP_SORTS)}<button type="button" data-act="cpdir" title="Reverse the order" aria-label="Reverse the order">${F.rev?"↓":"↑"}</button><span class="sp"></span><span class="mute">${arr.length} of ${all.length}</span></div></div></div>`;
  if(!all.length)return h+`<p class="mute">Nothing yet. Notes the AI reads show up here, with what each became.</p>`;
  if(!arr.length)return h+`<p class="mute">No captures match.</p>`;
  const row=({k,st})=>{const tt=String(k.title||TT.localTitle(k.text)||"Capture").trim().split("\n")[0].slice(0,90),tm=k.at?new Date(k.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):"";
    /* like a Mail row: the first words with the time at the right, then one line in words saying what it became */
    const when=F.group==="day"||!k.at?tm:shortDate(ymd(new Date(k.at)));
    const made=CAP_CHIPS.filter(([key])=>st.c[key]).map(([key,,wd])=>st.c[key]+" "+(st.c[key]===1?wd:key==="person"?"people":wd+"s")).join(", ");
    /* how processing went comes first when it didn't happen: "Not processed · no connection", "Saved without processing" */
    const pr=st.proc||{},busy=S.capBusy===k.id;
    /* every row says whether it was processed, so a glance down the list tells (owner, 2026-12-05) */
    const stat=busy?`<span class="cl-w">Processing…</span>`:pr.status==="failed"?`<span class="cl-bad">Not processed</span>${pr.why?" · "+esc(pr.why):""}`:pr.status==="none"?`<span class="cl-bad">Not processed</span> · saved only`:`<span class="cl-ok">Processed</span>`;
    const done=!busy&&pr.status!=="failed"&&pr.status!=="none",line=stat+(made||st.waiting||done?" · ":"");
    return`<div class="it crow cprow" ${k.legacy?`data-go="item:${esc(k.legacy)}"`:`data-act="opencap" data-id="${esc(k.id)}"`} role="button" tabindex="0"><span class="gl">${kindTile(st.kind,"sm")}</span><div class="mid"><div class="cpl"><span class="ttl">${esc(tt)}</span><span class="cpt">${esc(when)}</span></div><div class="cps">${line}${st.waiting?`<span class="cl-w">${st.waiting} waiting</span>${made?" · ":""}`:""}${esc(made||(done&&!st.waiting?"nothing added":""))}${k.type==="journal"?" · long note":""}</div></div></div>`};
  const GK={day:x=>x.day?rel(x.day):"Earlier",month:x=>x.day?groupLabel(x.day.slice(0,7)):"Earlier",kind:x=>({event:"Events",task:"Tasks",note:"Notes"})[x.st.kind]||"Notes"};
  if(!F.group||!GK[F.group])return h+arr.map(row).join("");
  const m=new Map();arr.forEach(x=>{const g=GK[F.group](x);if(!m.has(g))m.set(g,[]);m.get(g).push(x)});
  return h+[...m].map(([g,a])=>`<div class="gt">${esc(g)} <span class="c">${a.length}</span></div>`+a.map(row).join("")).join("")}
/* ---------- adding directly: learned from what the owner does ----------
   Each kind of thing from each source ("a task from a quick capture") has a confidence bar. Something the AI is at least that
   sure about is added at once, with Undo; anything less goes to the Inbox. Confirming a proposal unchanged lowers the bar a
   little; editing it, dismissing it or undoing a direct add raises it. Quick and long captures start fairly trusting; email,
   meeting transcripts and imports start at "always ask" and only loosen as you confirm them. Settings › Capture… turns it off. */
const DIRECT_BASE={quick:.75,journal:.8};
const directOn=()=>((S.maint&&S.maint.directAdd)||"confident")!=="never";
function directTh(key){const L=((S.trust&&S.trust.learn)||{})[key];if(L&&typeof L.th==="number")return L.th;const b=DIRECT_BASE[String(key).split(":")[0]];return b==null?1:b}
async function learnFrom(key,what){if(!key||!S.trust)return;S.trust.learn=S.trust.learn||{};
  const L=S.trust.learn[key]=S.trust.learn[key]||{th:directTh(key),ok:0,edit:0,no:0,undo:0};
  if(what==="ok"){L.ok++;L.th=Math.max(.6,L.th-.03)}else if(what==="edit"){L.edit++;L.th=Math.min(1,L.th+.05)}
  else if(what==="no"){L.no++;L.th=Math.min(1,L.th+.05)}else if(what==="undo"){L.undo++;L.th=Math.min(1,L.th+.1)}
  L.th=Math.round(L.th*100)/100;await saveTrust()}
/* ---------- trust: review by default, auto-file only what Ian turns on ---------- */
S.trust={rules:{},streak:{},declined:{},fixes:[],names:[],learn:{},cardOk:0};
async function loadTrust(){try{const d=await S.db.doc("meta/trust").get();if(d.exists){const x=d.data()||{};S.trust={rules:x.rules||{},streak:x.streak||{},declined:x.declined||{},fixes:x.fixes||[],names:x.names||[],learn:x.learn||{},cardOk:x.cardOk||0}}}catch(e){}}
/* ---------- ignored: tracked only so the app stops suggesting them ---------- */
S.ign={people:{},items:{},orgs:{},words:{}};
const ignKey=n=>String(n||"").trim().toLowerCase();
/* words: names the owner said are not a name at all (a town, a book, a shop) from the capture sheet's Names I caught; treated like an
   ignored person everywhere a name is suggested, so the same filters cover both */
const isIgnored=n=>!!(S.ign&&(S.ign.people[ignKey(n)]||(S.ign.words||{})[ignKey(n)]));
async function loadIgn(){try{const d=await S.db.doc("meta/ignored").get();if(d.exists){const x=d.data()||{};S.ign={people:x.people||{},items:x.items||{},orgs:x.orgs||{},words:x.words||{}}}}catch(e){}}
async function saveIgn(){try{await S.db.doc("meta/ignored").set(S.ign)}catch(e){}}
async function ignorePerson(name){const k=ignKey(name);if(!k)return;S.ign.people[k]={name:String(name).trim(),at:Date.now(),n:((S.ign.people[k]||{}).n||0)+1};await saveIgn();
  for(const p of S.props.filter(x=>x.status==="pending"&&(x.tagPeople||[]).some(n=>ignKey(n)===k))){p.tagPeople=p.tagPeople.filter(n=>ignKey(n)!==k);await save("props",p)}}
async function ignoreItem(item){const k=nzT(item.text);if(!k)return;S.ign.items[k]={name:String(item.text).slice(0,80),kind:item.kind||"note",at:Date.now()};await saveIgn()}
async function ignoreWord(name){if(!S.ign.words)S.ign.words={};S.ign.words[ignKey(name)]={name:String(name).trim(),at:Date.now()};await saveIgn()}
async function ignoreOrg(name){S.ign.orgs[ignKey(name)]={name:String(name).trim(),at:Date.now()};await saveIgn()}
async function unignorePerson(k){const nm=(S.ign.people[k]||{}).name;delete S.ign.people[k];await saveIgn();for(const pp of S.people.filter(x=>x.ignored&&ignKey(x.name)===k)){delete pp.ignored;await save("people",pp)}}
/* ---------- collection types: a name plus fields each collection of that type fills in ---------- */
const headOf=t=>(String(t).toLowerCase().match(/[a-z']{2,}/)||[""])[0];
/* remember when the owner changes what a quick add was read as; after two like corrections the guess changes */
async function noteCorrection(p,to){const from=p&&p.guessKind;if(!from||!to||from===to||!p.original)return;
  const h=headOf(p.original);if(!h)return;S.trust.fixes=[...(S.trust.fixes||[]).filter(f=>!(f.head===h&&f.from===from&&f.to===to&&Date.now()-f.at<1000)).slice(-79),{head:h,from,to,text:String(p.original).slice(0,90),at:Date.now()}];p.guessKind=to;await saveTrust()}
function learnedKind(t,kind){const h=headOf(t);if(!h||!S.trust)return null;const f=(S.trust.fixes||[]).filter(x=>x.head===h&&x.from===kind);
  const to=["task","event","note"].find(k=>f.filter(x=>x.to===k).length>=2);return to?{kind:to,why:"you changed entries starting with “"+h+"” from "+kind+" to "+to+" before"}:null}
async function saveTrust(){try{await S.db.doc("meta/trust").set(S.trust)}catch(e){}}
const trustRule=k=>S.trust.rules[k]||null;
const TRUST_N=5;
async function trustNote(p,what){
  const k=p&&p.ruleKey;if(!k)return;
  await learnFrom(k,what==="accept"?(p.edited?"edit":"ok"):"no")}
function trustSuggestion(){return Object.keys(S.trust.streak).find(k=>S.trust.streak[k]>=TRUST_N&&!(S.trust.rules[k]&&S.trust.rules[k].on)&&!S.trust.declined[k])||null}
function trustWarning(){return Object.keys(S.trust.rules).find(k=>S.trust.rules[k].on&&(S.trust.rules[k].undos||0)>=3)||null}
async function setRule(k,on){S.trust.rules[k]={...(S.trust.rules[k]||{}),on,at:Date.now(),undos:0};if(on)delete S.trust.declined[k];S.trust.streak[k]=0;await saveTrust();render()}
async function undoAuto(pid,quiet){
  const p=S.props.find(x=>x.id===pid);if(!p)return;
  if(p.kind==="moveEv"){/* put the event back exactly as it was */
    const ev=S.items.find(i=>i.id===p.targetId);
    if(ev&&p.prev){ev.date=p.prev.date;if(p.prev.time==null)delete ev.time;else ev.time=p.prev.time;if(p.prev.archivedAt==null)delete ev.archivedAt;else ev.archivedAt=p.prev.archivedAt;ev.history=p.prev.history;await saveItem(ev)}
    p.status="rejected";p.undone=true;await save("props",p);if(!quiet)toast("Undone.");render();return}
  const it=p.createdId&&S.items.find(i=>i.id===p.createdId);
  if(it){S.items=S.items.filter(i=>i.id!==it.id);S._m=null;await del("items",it.id)}
  p.status="rejected";p.undone=true;await save("props",p);
  await learnFrom(p.ruleKey,"undo");
  if(!quiet)toast("Undone. It won't be proposed again.");render()}
/* the old per-source switch list is gone: learning (learnFrom) replaced it */
function trustPanel(){return""}

async function parseText(text,def,src){
  const fallback=def||today();const label=src.name||"Imported text";const type=/^Evernote/i.test(label)?"evernote":"import";
  const raw=await saveCapture(text,{type,src,day:def||null});
  if(!S.sample){
    const paras=text.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).slice(0,60);
    for(const t of paras)await addProp({kind:"add",date:fallback,src,parent:null,srcType:type,ruleKey:engKey(type,"note"),reason:"Imported text (no AI: split by paragraph, day not inferred)",item:{kind:"note",text:t.split("\n")[0].slice(0,200),detail:t.includes("\n")||t.length>200?t:"",sphere:DEFAULT_SPHERE}});
    location.hash="#review";return}
  S.busy="Reading…";render();
  let ctx=null;
  try{const ana=await analyzeContext(text,{kind:"imported journal text or notes",title:src.name||""});ctx=await contextCheck({kind:"import",ana,text,title:src.name||"",ev:null,drafts:null})}catch(e){ctx={sphere:null,map:{},rows:[]}}
  if(!ctx){S.busy="";render();toast("Cancelled. Nothing was created.");return}
  S.busy="Reading and splitting…";render();
  try{
    const res=await engineRun({type,text,day:def||null,title:src.name||"",what:type==="evernote"?"an Evernote note":"imported journal text or notes"});
    const mapName=nm=>{const id=mapLookup(ctx,nm);return id&&id!=="skip"&&id!=="self"?pfull(id):null};
    const r=await engineFile((res&&res.outputs)||[],{type,day:def||null,src,sphere:ctx.sphere||null,mapName,reason:"Split from "+label,capture:raw&&raw.id});
    if(raw)await finishCapture(raw,r);
    S.busy="";render();engToast(r,label);
  }catch(err){S.busy="";render();toast("AI split failed: "+(err.message||err.code||err))}
}
/* ---------- dynamic collections ---------- */
async function sweepCollection(id){
  const c=S.colls.find(x=>x.id===id);if(!c||!S.sample){toast("AI not available");return}
  S.busy="Sweeping items for “"+c.name+"”…";render();
  try{
    const pool=V().filter(i=>!(i.colls||[]).includes(id)).slice(-600);
    const lines=pool.map((i,n)=>n+"|"+i.date+"|"+i.text.slice(0,140));
    const out=await S.sample.json(`Collection: "${c.name}". Definition: ${c.definition||c.name}.
Pick items that belong. Each line is index|date|text. Return JSON {"matches":[{"i":index,"why":"short reason"}]}. Be selective.\n\n${lines.join("\n")}`);
    let n=0;for(const m of(out&&out.matches)||[]){const it=pool[m.i];if(!it)continue;
      await addProp({kind:"collAdd",date:it.date,targetId:it.id,collId:id,collName:c.name,reason:m.why||"",item:{text:it.text}});n++}
    c.lastRun=Date.now();await save("colls",c);toast(n+" proposed — open Review");
  }catch(e){toast("Sweep failed: "+(e.message||e.code))}
  S.busy="";render();
}
/* ---------- prefix search in "Search or ask" (src/search.ts): @ people, # tags and spheres, > pages; the same picker as @ and # in
   notes. Without a prefix the box works as before. "/" focuses the box. ---------- */
const PAGE_ICONS={today:"today",inbox:"inbox",review:"review",tasks:"tasks",next:"next",waiting:"waiting",someday:"someday",notes:"notes",documents:"docs",people:"people",events:"events",tags:"tag",spheres:"tag",images:"images",captures:"edit",settings:"gear",capture:"gear",assistant:"gear"};
function prefixRows(P){const T=window.tabulaSearch,c=tagCat(),byT=(a,b)=>a.title.localeCompare(b.title);let rows;
  if(P.mode==="people"){
    rows=[...S.people.filter(p=>!p.ignored&&p.kind!=="group").map(p=>({k:"person",id:p.id,title:dispName(p),alt:[p.name,...(p.akas||[]),...nicksOf(p)].join(" "),meta:[p.rel,p.company].filter(Boolean).join(" · "),go:"#person:"+p.id})),
      ...(S.orgs||[]).filter(o=>!o.ignored).map(o=>({k:"person",id:o.id,title:o.name,alt:"",meta:"Organization",go:"#org:"+o.id}))];
    rows=P.term?T.rankByName(rows,P.term,r=>r.title,r=>r.alt):rows.sort(byT)}
  else if(P.mode==="tags"){
    rows=c.tags.filter(t=>t.parent&&!t.archived).map(t=>{const sp=TG.rootOf(t.id,c)===TG.ROOT_SPHERES;return{k:"tag",id:t.id,title:t.name,sphere:sp,meta:TG.pathOf(t.parent,c,false)||(sp?"Sphere":"Tag"),go:(t.legacy&&t.legacy.coll?"#coll:":"#tag:")+t.id}});
    rows=P.term?T.rankByName(rows,P.term,r=>r.title):rows.sort((a,b)=>(b.sphere?1:0)-(a.sphere?1:0)||byT(a,b))}
  else rows=T.matchPages(P.term).map(p=>({k:"page",id:p.id,title:p.label,meta:p.act?"Settings":"Page",ic:PAGE_ICONS[p.id]||"view",page:p}));
  return rows.slice(0,12)}
function prefixGo(r){const sq=document.getElementById("sq"),mq=document.getElementById("msq");[sq,mq].forEach(n=>{if(n){n.value="";n.blur()}});S.q="";
  if(r.k!=="page"){location.hash=r.go;return}
  const p=r.page;if(p.act){const b=document.createElement("button");b.dataset.act=p.act;b.hidden=true;document.body.appendChild(b);b.click();b.remove();return}
  location.hash=window.tabulaSearch.pageHash(p,today());if(p.id==="spheres")setTimeout(()=>{S.tgCur=TG.ROOT_SPHERES;paintContent()},0)}
function prefixSearch(inp,P){S.pfx=P;
  if(amS&&amS.o.prefix&&amS.o.ta===inp){amS.o.q=P.term;amS.rows=prefixRows(P);amS.i=0;amPaint();return}
  const r=inp.getBoundingClientRect();amOpen({x:r.left,y:r.bottom+4,q:P.term,ta:inp,prefix:true,rows:()=>prefixRows(S.pfx),pick:prefixGo})}
document.addEventListener("keydown",e=>{if(e.key!=="/"||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;
  if(document.querySelector("dialog[open]")||document.getElementById("modal").classList.contains("on"))return;
  const find=()=>["sq","msq"].map(id=>document.getElementById(id)).find(n=>n&&n.offsetParent);
  let n=find();e.preventDefault();
  if(n){n.focus();n.select();return}
  const burger=document.getElementById("sbx");if(burger&&burger.offsetParent)burger.click();
  setTimeout(()=>{n=find();if(n){n.focus();n.select()}},60)});
/* ---------- export ---------- */
function mdAll(){
  const L=["# "+BR().name+" export","Exported "+new Date().toISOString(),""];
  const its=V();const days=[...new Set(its.map(i=>i.date))].sort();
  const sym=i=>i.kind==="event"?"○":i.kind==="note"?"–":({open:"•",done:"×",dropped:"~"})[i.status||"open"];
  const line=i=>`- ${sym(i)} ${i.star?"★ ":""}${i.text}${i.people&&i.people.length?" "+i.people.map(p=>"@"+pname(p)).join(" "):""}${i.events&&i.events.length?" "+i.events.map(p=>"#"+ename(p)).join(" "):""}${i.due?" (due "+i.due+")":""}${carriedN(i)?" [carried from "+i.history.join(", ")+"]":""}${i.src&&i.src.name?" — source: "+i.src.name+(i.src.loc?", "+i.src.loc:"")+(i.src.link?" <"+i.src.link+">":""):""}${i.detail?"\n  "+i.detail.replace(/\n/g,"\n  "):""}`;
  L.push("## Daily logs","");
  days.forEach(d=>{L.push("### "+dlabel(d));bySphere(its.filter(i=>i.date===d)).forEach((a,s)=>{if(a.length){L.push("**"+s+"**");a.forEach(i=>L.push(line(i)))}});L.push("")});
  L.push("## People","");S.people.forEach(p=>{L.push("### "+p.name+(p.rel?" ("+p.rel+")":""));if(p.note)L.push(p.note);its.filter(i=>(i.people||[]).includes(p.id)).forEach(i=>L.push("- "+i.date+" "+i.text));L.push("")});
  L.push("## Events","");S.events.forEach(p=>{L.push("### "+p.name+(p.start?" ("+p.start+(p.end?" – "+p.end:"")+")":""));if(p.note)L.push(p.note);its.filter(i=>(i.events||[]).includes(p.id)).forEach(i=>L.push("- "+i.date+" "+i.text));L.push("")});
  L.push("## Collections","");S.colls.forEach(p=>{L.push("### "+p.name+(p.definition?" — "+p.definition:""));its.filter(i=>(i.colls||[]).includes(p.id)).forEach(i=>L.push("- "+i.date+" "+i.text));L.push("")});
  return L.join("\n");
}
async function saveFile(name,data){if(!S.dl){toast("Downloads not available here");return}try{await S.dl.save({filename:name,data});toast("Saved")}catch(e){if(e.code!=="declined")toast("Download failed: "+e.code)}}
/* Export This View… (More menu of a list page): exactly the items the page shows with its filters, as Markdown or CSV
   (src/exportView.ts). The page records what it shows in S.exView when it paints. */
function exportViewRows(){const v=S.exView;if(!v)return null;
  const L0=v.items||sortItems(applyFilters(S.base[v.key]||[],v.key).slice(),v.key),L=L0.filter(i=>!i.sensitive&&!i.archivedAt),c=tagCat();
  return{skip:L0.length-L.length,rows:L.map(i=>{const t=(i.kind||"task")==="task";return{title:(i.kind==="event"?cleanTitle(i).t:i.text)||"",kind:({task:"Task",note:"Note",event:"Event"})[i.kind||"task"],day:i.date||"",due:t?(i.due||""):"",
    list:t?(LISTNAMES[listOf(i)]||""):"",status:t?fieldVals(i,"status")[0]:"",sphere:sphName(sphereOfIt(i)),
    tags:tagsOfIt(i).filter(id=>c.byId.has(id)&&TG.rootOf(id,c)!==TG.ROOT_SPHERES).map(id=>TG.pathOf(id,c,false)).filter(Boolean),people:(i.people||[]).map(pname)}})}}
function openExportView(){const x=exportViewRows();if(!x){toast("Nothing to export on this page.");return}
  openModal(`<h3 style="margin-top:0">Export This View</h3><p class="mute dsm">${x.rows.length} item${x.rows.length===1?"":"s"} as shown, with the current filters.${x.skip?" "+x.skip+" sensitive left out.":""}</p>
  <div class="row"><button data-act="exvmd">Copy as Markdown</button><button data-act="exvdl">Download Markdown (.md)</button><button data-act="exvcsv">Download CSV (.csv)</button></div><div class="row"><span class="sp"></span><button id="exv_c">Cancel</button></div>`);
  g("exv_c").onclick=closeModal}
async function exportViewDo(act){const x=exportViewRows();closeModal();if(!x)return;const X=window.tabulaExport,title=pageTitle();
  if(!x.rows.length){toast("Nothing to export: no items match.");return}
  if(act==="exvmd"){const md=X.buildMarkdown(title,x.rows);try{await navigator.clipboard.writeText(md)}catch(e){const ta=document.createElement("textarea");ta.value=md;document.body.appendChild(ta);ta.select();try{document.execCommand("copy")}catch(e2){}ta.remove()}toast("Copied "+x.rows.length+" item"+(x.rows.length===1?"":"s")+" as Markdown");return}
  const csv=act==="exvcsv",name=X.exportFilename(title,today(),csv?"csv":"md"),data=csv?X.buildCsv(x.rows):X.buildMarkdown(title,x.rows);
  if(S.dl){await saveFile(name,data);return}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:csv?"text/csv":"text/markdown"}));a.download=name;document.body.appendChild(a);a.click();a.remove();toast("Saved")}
function exportMd(){saveFile(BR().slug+"-"+today()+".md",mdAll())}
function exportJson(){saveFile(BR().slug+"-backup-"+today()+".json",JSON.stringify(backupBundle(),null,1))}
/* ---------- export: a folder of Markdown files (Obsidian-friendly) + images + full JSON backup, as one .zip ---------- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=~0;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return(~c)>>>0}
function makeZip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const d=new Date(),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  for(const f of files){
    const nm=enc.encode(f.name),data=typeof f.data==="string"?enc.encode(f.data):f.data,crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+data.length}
  const cs=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:"application/zip"})}
const yq=v=>JSON.stringify(String(v));
function frontmatter(o){
  const L=["---"];
  for(const[k,v]of Object.entries(o)){
    if(v===undefined||v===null||v===""||(Array.isArray(v)&&!v.length))continue;
    if(Array.isArray(v))L.push(k+":",...v.map(x=>"  - "+yq(x)));
    else if(typeof v==="number"||typeof v==="boolean")L.push(k+": "+v);
    else L.push(k+": "+yq(v))}
  L.push("---","");return L.join("\n")}
const fsafe=s=>String(s||"").replace(/[\\/:*?"<>|#^\[\]\n\r\t]+/g," ").replace(/\s+/g," ").trim().slice(0,70)||"untitled";
function backupBundle(){
  const b={format:"second-thoughts-backup",version:1,exported:new Date().toISOString(),meta:{spheres:SPHERES.slice(),trust:S.trust,maint:S.maint||null}};
  for(const c of Object.keys(COLS))b[c]=(S[c]||[]).concat(c==="people"||c==="colls"?(S["arch_"+c]||[]):[]);
  return b}
async function buildExportFiles(withImages){
  const files=[],names=new Map(),used=new Set(),items=S.items.filter(i=>!i.archivedAt);
  const uniq=(dir,base)=>{let n=base,i=2;while(used.has(dir+"/"+n.toLowerCase()))n=base+" ("+(i++)+")";used.add(dir+"/"+n.toLowerCase());return n};
  const kdir={task:"tasks",event:"events",note:"notes",document:"documents"};
  for(const it of items){const dir=kdir[it.kind]||"notes";names.set(it.id,{dir,name:uniq(dir,(it.date?it.date+" ":"")+fsafe(cleanTitle(it).t))})}
  const pn=new Map();for(const p of S.people.concat(S.arch_people||[]))pn.set(p.id,uniq("people",fsafe(p.name)));
  const cn=new Map();for(const c of S.colls.concat(S.arch_colls||[]))cn.set(c.id,uniq("collections",fsafe(c.name)));
  const en=new Map();for(const e of S.events||[])en.set(e.id,uniq("topics",fsafe(e.name||e.text||e.id)));
  const link=(id)=>{if(names.has(id))return"[["+names.get(id).name+"]]";if(en.has(id))return"[["+en.get(id)+"]]";return null};
  const imgPath=new Map();
  if(withImages){for(const m of S.imgs||[]){try{const r=await fetch(imgSrc(m));if(!r.ok)continue;const buf=new Uint8Array(await r.arrayBuffer());const ext=/png/i.test(r.headers.get("content-type")||"")?"png":"jpg";const p="assets/images/"+m.id+"."+ext;imgPath.set(m.id,p);files.push({name:BR().name+"/"+p,data:buf})}catch(e){}}}
  const imgsOf=it=>(S.imgs||[]).filter(m=>m.parent===it.id||(m.links||[]).includes(it.id));
  for(const it of items){
    const {dir,name}=names.get(it.id),src=it.src||{};
    const fm=frontmatter({id:it.id,kind:it.kind,title:cleanTitle(it).t,date:it.date,time:cleanTitle(it).time,due:it.due,status:it.kind==="task"?(it.status||"open"):undefined,list:it.list,star:it.star||undefined,sphere:it.sphere,
      people:(it.people||[]).map(id=>"[["+(pn.get(id)||pfull(id))+"]]"),links:[...(it.events||[]),...(it.related||[])].map(link).filter(Boolean),collections:(it.colls||[]).map(id=>"[["+(cn.get(id)||id)+"]]"),
      parent:it.parent?link(it.parent):undefined,source:src.name,source_location:src.loc,source_link:src.link,document_link:it.kind==="document"&&it.doc?it.doc.url:undefined,quote:it.quote,journal:it.journal||undefined,main:it.main||undefined,whose:it.whose,recur:it.recur?JSON.stringify(it.recur):undefined,
      carried_from:(it.history||[]).map(h=>typeof h==="string"?h:(h&&h.date)||"").filter(Boolean),sensitive:it.sensitive||undefined,auto_filed:it.autoFiled||undefined,created:it.created?new Date(it.created).toISOString():undefined,updated:it.updated?new Date(it.updated).toISOString():undefined,"second-thoughts":"item"});
    let body="# "+cleanTitle(it).t+"\n\n"+(it.detail?String(it.detail).replace(/\[img:([^\]]+)\]/g,(m,id)=>imgPath.has(id)?"![[images/"+imgPath.get(id).split("/").pop()+"]]":m)+"\n":"");
    if(it.summary)body+="\n## Summary\n\n"+it.summary+"\n";
    const ims=imgsOf(it);if(ims.length)body+="\n## Images\n\n"+ims.map(m=>(imgPath.has(m.id)?"![["+imgPath.get(m.id).split("/").pop()+"]]":"- image "+m.id+" (not exported)")+(m.desc?"\n"+m.desc:"")).join("\n\n")+"\n";
    if(it.transcript)body+="\n## Transcript\n\n```text\n"+String(it.transcript).replace(/```/g,"'''")+"\n```\n";
    files.push({name:BR().name+"/"+dir+"/"+name+".md",data:fm+body})}
  const byDay=new Map();for(const it of items){if(!it.date)continue;if(!byDay.has(it.date))byDay.set(it.date,[]);byDay.get(it.date).push(it)}
  for(const[d,arr]of byDay){
    const sec=(k,label)=>{const a=arr.filter(i=>i.kind===k);if(!a.length)return"";return"## "+label+"\n\n"+a.map(i=>(k==="task"?"- ["+(i.status==="done"?"x":i.status==="dropped"?"-":" ")+"] ":"- ")+(cleanTitle(i).time&&k==="event"?cleanTitle(i).time+" ":"")+"[["+names.get(i.id).name+"]]").join("\n")+"\n\n"};
    files.push({name:BR().name+"/journal/"+d.slice(0,4)+"/"+d.slice(5,7)+"/"+d+".md",data:frontmatter({date:d,"second-thoughts":"day"})+"# "+d+"\n\n"+sec("event","Events")+sec("task","Tasks")+sec("note","Notes")})}
  const backlinks=(field,id)=>items.filter(i=>(i[field]||[]).includes(id)).sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(i=>"- "+(i.date||"")+" [["+names.get(i.id).name+"]]").join("\n");
  for(const p of S.people.concat(S.arch_people||[]))files.push({name:BR().name+"/people/"+pn.get(p.id)+".md",data:frontmatter({id:p.id,name:p.name,aliases:p.akas,relationship:p.rel,context:p.context,area:p.area,email:p.email,phone:p.phone,company:p.company,role:p.role,self:p.isSelf||undefined,archived:p.archivedAt?true:undefined,"second-thoughts":"person"})+"# "+p.name+"\n\n"+(p.note||"")+"\n\n## Appears in\n\n"+backlinks("people",p.id)+"\n"});
  for(const c of S.colls.concat(S.arch_colls||[]))files.push({name:BR().name+"/collections/"+cn.get(c.id)+".md",data:frontmatter({id:c.id,name:c.name,definition:c.definition,"second-thoughts":"collection"})+"# "+c.name+"\n\n"+(c.note||"")+"\n\n## Items\n\n"+backlinks("colls",c.id)+"\n"});
  for(const e of S.events||[])files.push({name:BR().name+"/topics/"+en.get(e.id)+".md",data:frontmatter({id:e.id,name:e.name||e.text,"second-thoughts":"event-topic"})+"# "+(e.name||e.text||e.id)+"\n\n"+(e.note||"")+"\n\n## Items\n\n"+backlinks("events",e.id)+"\n"});
  for(const k of S.caps||[])files.push({name:BR().name+"/captures/"+new Date(k.at||Date.now()).toISOString().slice(0,10)+" "+fsafe((k.src&&k.src.name)||k.type)+" "+k.id+".md",data:frontmatter({id:k.id,type:k.type,day:k.day,source:k.src&&k.src.name,source_location:k.src&&k.src.loc,source_link:k.src&&k.src.link,captured:new Date(k.at||0).toISOString(),"second-thoughts":"capture"})+k.text+"\n"});
  files.push({name:BR().name+"/data/"+BR().slug+"-backup.json",data:JSON.stringify(backupBundle(),null,1)});
  files.push({name:BR().name+"/README.md",data:`# ${BR().name} export\n\nExported ${new Date().toISOString()}.\n\nOpen this folder as an Obsidian vault, or read it in any text editor. Every record is a Markdown file with YAML frontmatter; links use [[wiki links]].\n\n- journal/YYYY/MM/YYYY-MM-DD.md: one file per day, linking that day's events, tasks and notes\n- tasks/, events/, notes/, documents/: one file per item (frontmatter holds id, dates, status, sphere, people, source)\n- people/, collections/, topics/: one file per person, collection and event topic, with backlinks\n- captures/: imported text kept verbatim, the source of what was split out\n- assets/images/: the images attached to items\n- data/${BR().slug}-backup.json: the complete data, for restoring into ${BR().name} (Data page, Import)\n`});
  return files}
async function exportZip(withImages){
  if(S.busy)return;S.busy="Building the export…";render();
  try{const files=await buildExportFiles(withImages);const blob=makeZip(files);S.busy="";render();await saveFile(BR().slug+"-"+today()+".zip",blob);
    try{localStorage.setItem("tabula_lastexport",String(Date.now()))}catch(e){}}
  catch(e){S.busy="";render();toast("Export failed: "+(e.message||e))}}

/* ---------- Evernote (manual) ---------- */
async function evServer(){const lt=await S.mcp.listTools();const srv=lt.servers.find(x=>/evernote/i.test(x.server));if(!srv)throw{code:"server_not_connected"};return srv.server}
function pickKey(props,re,fallback){const k=Object.keys(props||{}).find(x=>re.test(x));return k||fallback}
async function evSearch(){
  const q=g("evq").value.trim(),box=g("evres");if(!q)return;
  if(!S.mcp){box.textContent="Connectors not available here.";return}
  box.textContent="Searching…";
  try{
    const sv=await evServer();const d=await S.mcp.describeTool(sv,"search_notes").catch(()=>null);
    const props=d&&d.inputSchema&&d.inputSchema.properties;const k=pickKey(props,/^(query|text|search|keywords?)$/i,"query");
    const r=(await S.mcp.callTool(sv,"search_notes",{[k]:q})).payload;
    const list=(r&&(r.notes||r.results||r.items))||(Array.isArray(r)?r:[]);
    if(!list.length){box.textContent="No notes found.";return}
    box.innerHTML=list.slice(0,15).map(n=>{const id=n.guid||n.id||n.noteId,t=n.title||n.name||"(untitled)";return`<div class="it"><div class="mid"><div class="ttl">${esc(t)}</div></div><button data-act="evpull" data-nid="${esc(id)}" data-t="${esc(t)}">Propose entries</button></div>`}).join("");
  }catch(e){box.textContent="Evernote search failed: "+(e.code||e.message)}
}
async function evPull(id,title){
  try{
    S.busy="Reading note…";render();
    const sv=await evServer();const d=await S.mcp.describeTool(sv,"get_note").catch(()=>null);
    const props=d&&d.inputSchema&&d.inputSchema.properties;const k=pickKey(props,/note.*(id|guid)|^(id|guid)$/i,"noteId");
    const r=(await S.mcp.callTool(sv,"get_note",{[k]:id})).payload;
    let text=typeof r==="string"?r:(r&&(r.content||r.body||r.text))||JSON.stringify(r);
    text=String(text).replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ");
    const m=(title||"").match(/(\d{4}-\d{2}-\d{2})/);
    await parseText(text,m?m[1]:today(),{name:"Evernote: "+title,loc:"",link:"evernote://view-note/"+id});
  }catch(e){toast("Evernote read failed: "+(e.code||e.message))}
  S.busy="";render();
}
async function snapshot(){
  const ym=g("snapm").value.trim();if(!/^\d{4}-\d{2}$/.test(ym))return toast("Use YYYY-MM");
  if(!S.mcp)return toast("Connectors not available");
  const items=V().filter(i=>monthOf(i.date)===ym);if(!items.length)return toast("No items that month");
  const days=[...new Set(items.map(i=>i.date))].sort();
  const html=days.map(d=>`<h2>${esc(dlabel(d))}</h2><ul>${sortItems(items.filter(i=>i.date===d),"snap").map(i=>`<li>${i.kind==="event"?"⚪ ":i.kind==="task"?(i.status==="done"?"[x] ":"[ ] "):""}${i.star?"⭐ ":""}${esc(i.text)}</li>`).join("")}</ul>`).join("");
  try{
    const sv=await evServer();const desc=await S.mcp.describeTool(sv,"create_note").catch(()=>null);
    const props=(desc&&desc.inputSchema&&desc.inputSchema.properties)||{title:1,content:1};
    const input={};if(props.title)input.title="Snapshot "+ym+" (from "+BR().name+")";
    for(const k of["content","body","text","html"])if(props[k]){input[k]=html;break}
    await S.mcp.callTool(sv,"create_note",input);toast("Snapshot note created in Evernote");
  }catch(e){toast("Snapshot failed: "+(e.code||e.message))}
}
/* ---------- format and light edit: used by the ✨ menu and by every capture ---------- */
const FMT_AGGR="Be aggressive about structure: break long paragraphs into short ones of one to three sentences, one topic each; start a new paragraph whenever the topic changes; turn runs of items, steps, names, options or decisions into bullet or numbered lists; when there are three or more topics, give each a short heading; leave prose as prose only when it is one short thought.";
const FMT_EDIT="Format and lightly edit this text. "+FMT_AGGR+" Then edit lightly: fix grammar, spelling, punctuation and capitalization, and remove filler words and false starts if it sounds dictated. Keep the writer's own words, voice, first person and meaning; never add facts or change names, dates, times or numbers. Keep Markdown markers, @mentions, #tags, URLs and [img:...] tokens exactly as written.";
const capFmtOn=()=>S.maint&&S.maint.capFmt!==false;
const capEnterOn=()=>!!(S.maint&&S.maint.capEnter);
const journalLoose=()=>{const jc=(S.colls.find(c=>String(c.name).toLowerCase()==="journal")||{}).id;return S.items.filter(i=>i.journal&&!i.archivedAt&&!(jc&&(i.colls||[]).includes(jc)))};
async function formatLight(text){if(!S.sample||!String(text||"").trim())return text;
  try{const r=await S.sample(`You edit text typed or dictated into a personal planner and journal. Reply with the edited text only, no commentary.\n\nTask: ${FMT_EDIT}\n\n<<<\n${text}\n>>>`,{modelTier:"default",cache:false});const o=(r.text||"").trim().replace(/^<<<\s*/,"").replace(/\s*>>>$/,"");return o||text}catch(e){return text}}
/* ---------- mentions: @ links in text, a hover card for any linked thing, and an @ picker ---------- */
const RECENT_KEY="bj_recent";
const getRecent=()=>{try{return JSON.parse(localStorage.getItem(RECENT_KEY)||"[]")}catch(e){return[]}};
function noteRecent(){const h=(location.hash||"").slice(1),i=h.indexOf(":");if(i<0)return;let k=h.slice(0,i);const id=h.slice(i+1);if(k==="obj")k="item";if(!["person","event","coll","item"].includes(k)||!id)return;
  const L=getRecent().filter(x=>!(x.k===k&&x.id===id));L.unshift({k,id,t:Date.now()});try{localStorage.setItem(RECENT_KEY,JSON.stringify(L.slice(0,40)))}catch(e){}}
addEventListener("hashchange",noteRecent);
const assocField=k=>k==="person"?"people":k==="coll"?"colls":k==="event"?"events":"related";
function mnEntity(k,id){
  if(k==="person"){const p=S.people.find(x=>x.id===id);return p?{k,id,title:dispName(p),meta:[p.rel,p.company].filter(Boolean).join(" · "),obj:p}:null}
  if(k==="coll"){const c=S.colls.find(x=>x.id===id);return c?{k,id,title:c.name,meta:"Collection · "+cntFor("coll",id)+" items",obj:c}:null}
  const i=S.items.find(x=>x.id===id);if(!i)return null;
  return{k:i.kind==="event"?"event":"item",id,title:shortOf(i),meta:({event:"Event",task:"Task",note:"Note"})[i.kind]+" · "+(i.date?dateLabel(i)||shortDate(i.date):""),obj:i}}
function mnCard(e){const o=e.obj;let h=`<b>${esc(e.title)}</b>`;
  if(e.k==="person"){const cur=orgsOf(o).filter(x=>!x.end)[0],n=cntFor("person",o.id),last=V().filter(i=>(i.people||[]).includes(o.id)).sort((a,b)=>(b.date||"").localeCompare(a.date||""))[0];
    h+=`<div class="mute">${esc([o.rel,cur?[cur.role||cur.rel,cur.name].filter(Boolean).join(" at "):"",o.place?"Lives in "+o.place:""].filter(Boolean).join(" · ")||"Person")}</div>${o.context?`<div>${esc(String(o.context).slice(0,110))}</div>`:""}<div class="mute dsm">${n} item${n===1?"":"s"}${last?" · last "+esc(shortDate(last.date)):""}</div>`}
  else if(e.k==="coll"){const last=V().filter(i=>(i.colls||[]).includes(o.id)).sort((a,b)=>(b.date||"").localeCompare(a.date||""))[0];h+=`<div class="mute">${esc(e.meta)}</div>${last?`<div class="mute dsm">Latest: ${esc(shortOf(last).slice(0,60))} · ${esc(shortDate(last.date))}</div>`:""}`}
  else{const sn=String(o.detail||"").replace(/\s+/g," ").trim().slice(0,130),pp=(o.people||[]).slice(0,3).map(pname).join(", ");
    h+=`<div class="mute">${esc(e.meta)}${o.time?" · "+esc(o.time):""}${o.kind==="task"?" · "+esc(({open:"Open",done:"Done",dropped:"Dropped"})[o.status||"open"]):""}</div>${sn?`<div>${esc(sn)}${String(o.detail).length>130?"…":""}</div>`:""}${pp?`<div class="mute dsm">${esc(pp)}</div>`:""}`}
  return h}
function mnCtx(a){const x=a.closest("[data-xid]")||a.closest("[data-id]");const id=x&&(x.dataset.xid||x.dataset.id);return id?S.items.find(i=>i.id===id)||null:null}
async function mnAssoc(it,k,id){if(!it||(k==="item"||k==="event")&&id===it.id)return;const f=assocField(k);it[f]=[...new Set([...(it[f]||[]),id])];
  if(k==="item"||k==="event"){const o=S.items.find(i=>i.id===id);if(o){o.related=[...new Set([...(o.related||[]),it.id])];if(k==="item")await saveItem(o)}}await saveItem(it)}
async function mnUnassoc(it,k,id){const f=assocField(k);it[f]=(it[f]||[]).filter(x=>x!==id);if(k==="item"||k==="event"){it.related=(it.related||[]).filter(x=>x!==id);const o=S.items.find(i=>i.id===id);if(o){o.related=(o.related||[]).filter(x=>x!==it.id);o.events=(o.events||[]).filter(x=>x!==it.id);await saveItem(o)}}}
const mnRx=(k,id)=>new RegExp("@\\[([^\\]]+)\\]\\("+k+":"+reEsc(id)+"\\)","g");
/* candidates: what you opened lately and what fits this item first; the search covers everything */
function mnRows(q,ctx){
  const pool=[];
  S.people.filter(p=>!p.ignored&&p.kind!=="group").forEach(p=>pool.push({k:"person",id:p.id,title:dispName(p),alt:[p.name,...(p.akas||[]),...nicksOf(p)].join(" ").toLowerCase(),meta:[p.rel,p.company].filter(Boolean).join(" · ")}));
  V().filter(i=>!i.sensitive&&!i.archivedAt&&(!ctx||i.id!==ctx.id)).forEach(i=>pool.push({k:i.kind==="event"?"event":"item",id:i.id,title:shortOf(i),alt:cleanTitle(i).t.toLowerCase(),meta:({event:"Event",task:"Task",note:"Note"})[i.kind]+" · "+(i.date?shortDate(i.date):"")}));
  S.colls.forEach(c=>pool.push({k:"coll",id:c.id,title:c.name,alt:c.name.toLowerCase(),meta:"Collection"}));
  const rec=getRecent(),rk=x=>{const r=rec.findIndex(y=>y.id===x.id&&((y.k==="item"&&(x.k==="item"||x.k==="event"))||y.k===x.k));return r<0?0:3-Math.min(2,r/10)};
  const have=new Set(ctx?[...(ctx.people||[]),...(ctx.events||[]),...(ctx.related||[]),...(ctx.colls||[])]:[]);
  if(!q){const near=ctx&&ctx.date?pool.filter(x=>x.k==="event"&&(S.items.find(i=>i.id===x.id)||{}).date&&Math.abs((pd(S.items.find(i=>i.id===x.id).date)-pd(ctx.date))/864e5)<=3).slice(0,3):[];
    const seen=new Set(),out=[];[...rec.map(r=>pool.find(x=>x.id===r.id)).filter(Boolean).slice(0,6),...near,...pool.filter(x=>x.k==="person"&&have.has(x.id)).slice(0,3)].forEach(x=>{if(!seen.has(x.id)&&out.length<10){seen.add(x.id);out.push(x)}});return out}
  const ql=q.toLowerCase();
  return pool.map(x=>{const t=x.title.toLowerCase();const sc=t.startsWith(ql)?5:t.split(/\s+/).some(w=>w.startsWith(ql))?4:x.alt.includes(ql)?2:t.includes(ql)?1:0;return{x,s:sc?sc+rk(x)+(have.has(x.id)?1:0):0}}).filter(r=>r.s).sort((a,b)=>b.s-a.s).slice(0,12).map(r=>r.x)}
let amEl=null,amS=null;
function amClose(){if(amEl){amEl.remove();amEl=null}amS=null}
function amPaint(){if(!amEl)return;const L=amS.rows;amEl.querySelector(".arl").innerHTML=L.length?L.map((r,n)=>`<div class="ar${n===amS.i?" hl":""}" data-n="${n}"><span class="ak">${ic(r.ic||(r.k==="tag"?(r.isNew?"plus":r.sphere?"tag":"colls"):r.k==="person"?"people":r.k==="coll"?"colls":r.k==="event"?"events":"notes"))}</span><span class="at">${esc(r.title)}</span><span class="am mute">${esc(r.meta||"")}</span></div>`).join(""):`<div class="mute" style="padding:var(--s2) var(--s3)">Nothing matches.</div>`}
function amOpen(o){amClose();amEl=document.createElement("div");amEl.className="atmenu";amEl.innerHTML=`${o.input?`<input class="ati" placeholder="Search everything…" autocomplete="off">`:""}<div class="arl"></div>`;document.body.appendChild(amEl);
  amS={rows:(o.rows||mnRows)(o.q||"",o.ctx),i:0,o};const r=amEl.getBoundingClientRect();amEl.style.left=Math.max(8,Math.min(o.x,innerWidth-r.width-8))+"px";amEl.style.top=Math.max(8,Math.min(o.y,innerHeight-Math.min(r.height,300)-8))+"px";amPaint();
  const inp=amEl.querySelector(".ati");if(inp){inp.focus();inp.oninput=()=>{amS.rows=(o.rows||mnRows)(inp.value.trim(),o.ctx);amS.i=0;amPaint()};inp.onkeydown=ev=>{amKey(ev)}} /* braces: an on-handler returning false would cancel every keystroke */
  amEl.addEventListener("mousedown",ev=>{ev.preventDefault();const row=ev.target.closest(".ar");if(row)amPick(+row.dataset.n)})}
function amKey(e){if(!amS)return false;const L=amS.rows;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopPropagation();if(L.length){amS.i=(amS.i+(e.key==="ArrowDown"?1:-1)+L.length)%L.length;amPaint()}return true}
  if(e.key==="Enter"||e.key==="Tab"){if(L.length){e.preventDefault();e.stopPropagation();amPick(amS.i);return true}}
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();amClose();return true}return false}
function amPick(n){const r=amS&&amS.rows[n];if(!r)return;const o=amS.o;amClose();o.pick(r)}
function caretXY(ta){const d=document.createElement("div"),cs=getComputedStyle(ta);["fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","paddingTop","paddingRight","paddingBottom","paddingLeft","borderTopWidth","borderLeftWidth","boxSizing","width","textTransform"].forEach(k=>d.style[k]=cs[k]);
  d.style.position="absolute";d.style.visibility="hidden";d.style.top="0";d.style.left="-9999px";d.style.whiteSpace="pre-wrap";d.style.wordWrap="break-word";d.textContent=ta.value.slice(0,ta.selectionStart);const sp=document.createElement("span");sp.textContent="x";d.appendChild(sp);document.body.appendChild(d);
  const r=ta.getBoundingClientRect(),lh=parseFloat(cs.lineHeight)||20,x=r.left+sp.offsetLeft-ta.scrollLeft,y=r.top+sp.offsetTop-ta.scrollTop+lh;document.body.removeChild(d);return{x,y}}
const atEligible=t=>t&&t.tagName==="TEXTAREA"&&(t.closest(".nedit")||t.dataset.f==="detail"||t.dataset.f==="summary");
document.addEventListener("input",e=>{const t=e.target;if(!atEligible(t))return;
  const m=t.value.slice(0,t.selectionStart).match(/(^|[\s(])@([^\n@\[\]()]{0,30})$/);
  if(!m){if(amS&&amS.o.ta===t&&!amS.o.tag)amClose();return}
  const q=m[2],ctx=(()=>{const x=t.closest("[data-xid]");return x?S.items.find(i=>i.id===x.dataset.xid)||null:null})();
  if(amS&&amS.o.ta===t&&!amS.o.tag){amS.o.q=q;amS.rows=mnRows(q,ctx);amS.i=0;amPaint();return}
  const{x,y}=caretXY(t);amOpen({x,y,q,ctx,ta:t,pick:async r=>{const start=t.value.lastIndexOf("@",t.selectionStart-1),ins="@["+r.title.replace(/[\[\]]/g,"")+"]("+r.k+":"+r.id+") ";
    t.value=t.value.slice(0,start)+ins+t.value.slice(t.selectionStart);const pos=start+ins.length;t.focus();t.setSelectionRange(pos,pos);t.dispatchEvent(new Event("input",{bubbles:true}));t.dispatchEvent(new Event("change",{bubbles:true}));
    setTimeout(async()=>{const it=ctx&&S.items.find(i=>i.id===ctx.id);if(it)await mnAssoc(it,r.k,r.id)},60)}})},true);
/* # in text: the tag picker. Spheres, collections and groups an item can be filed under (src/tags.ts › fileable: Family under
   Personal, groups in Collections; not Work, which holds spheres); a name that matches nothing offers a new collection. Picking
   files the item there, honoring the rules: a sphere, or a group inside one, replaces the item's sphere; a tag under a "one per
   item" rule replaces its siblings; anything else is added. */
function tagRows(q){const c=tagCat(),ql=String(q||"").toLowerCase().trim();
  const pool=c.tags.filter(t=>TG.fileable(t.id,c)).map(t=>({k:"tag",id:t.id,title:t.name,meta:TG.pathOf(t.parent,c,false)||(TG.rootOf(t.id,c)===TG.ROOT_SPHERES?"Sphere":"Tag"),sphere:TG.rootOf(t.id,c)===TG.ROOT_SPHERES}));
  const rows=ql?pool.map(x=>{const n=x.title.toLowerCase(),s=n.startsWith(ql)?3:n.split(/\s+/).some(w=>w.startsWith(ql))?2:n.includes(ql)?1:0;return{x,s}}).filter(r=>r.s).sort((a,b)=>b.s-a.s||a.x.title.localeCompare(b.x.title)).map(r=>r.x):pool.slice().sort((a,b)=>(b.sphere?1:0)-(a.sphere?1:0)||a.title.localeCompare(b.title));
  const out=rows.slice(0,12);if(ql&&!pool.some(x=>x.title.toLowerCase()===ql))out.push({k:"tag",id:"",title:q.trim(),meta:"New collection",isNew:true});return out}
/* file an item under a tag, or take it off (src/tags.ts › fileTag, unfileTag); true if anything changed */
function tagApply(it,r){if(!it||!r)return false;const same=(it.sphere||DEFAULT_SPHERE)===r.sphere&&JSON.stringify(it.colls||[])===JSON.stringify(r.colls)&&JSON.stringify(TG.tagsOf(it,tagCat()))===JSON.stringify(TG.tagsOf({...it,...r},tagCat()));
  if(same)return false;it.sphere=r.sphere;it.colls=r.colls;it.tags=r.tags;return true}
async function tagFile(it,tagId){const c=tagCat();if(!it||!c.byId.get(tagId))return;if(tagApply(it,TG.fileTag(it,tagId,c)))await saveItem(it)}
/* the "+ Tag…" picker (also the row menu's Add Tag…): search, pick, filed through tagFile */
function openTagPick(it,x,y,only){amOpen({x,y,q:"",input:true,tag:true,rows:q=>{const L=tagRows(q);return only?L.filter(r=>r.sphere):L},
  pick:async r=>{let tid=r.id;if(r.isNew){tid=await ensureEntity("colls",r.title);S._tc=null}await tagFile(it,tid)}})}
async function tagUnfile(it,tagId){const c=tagCat();if(!it)return;if(tagApply(it,TG.unfileTag(it,tagId,c)))await saveItem(it)}
document.addEventListener("input",e=>{const t=e.target;if(!atEligible(t))return;
  const m=t.value.slice(0,t.selectionStart).match(/(^|[\s(])#(?![\s#])([^\n#@\[\]()]{0,30})$/);
  if(!m){if(amS&&amS.o.ta===t&&amS.o.tag)amClose();return}
  const q=m[2],ctx=(()=>{const x=t.closest("[data-xid]");return x?S.items.find(i=>i.id===x.dataset.xid)||null:null})();
  if(amS&&amS.o.ta===t&&amS.o.tag){amS.o.q=q;amS.rows=tagRows(q);amS.i=0;amPaint();return}
  const{x,y}=caretXY(t);amOpen({x,y,q,ctx,ta:t,tag:true,rows:tagRows,pick:async r=>{let id=r.id;if(r.isNew){id=await ensureEntity("colls",r.title);S._tc=null}
    const nm=r.title.replace(/[\[\]]/g,""),start=t.value.lastIndexOf("#",t.selectionStart-1),ins="#["+nm+"](tag:"+id+") ";
    t.value=t.value.slice(0,start)+ins+t.value.slice(t.selectionStart);const pos=start+ins.length;t.focus();t.setSelectionRange(pos,pos);t.dispatchEvent(new Event("input",{bubbles:true}));t.dispatchEvent(new Event("change",{bubbles:true}));
    setTimeout(async()=>{const it=ctx&&S.items.find(i=>i.id===ctx.id);if(it)await tagFile(it,id)},60)}})},true);
document.addEventListener("keydown",e=>{if(amS&&amS.o.ta&&e.target===amS.o.ta)amKey(e)},true);
document.addEventListener("mousedown",e=>{if(amEl&&!e.target.closest(".atmenu")&&!e.target.closest(".mncard"))amClose()},true);
/* hover card */
(function(){let showT=null,hideT=null,card=null,cur=null;
  const kill=()=>{clearTimeout(showT);clearTimeout(hideT);if(card){card.remove();card=null}cur=null};
  const later=()=>{clearTimeout(hideT);hideT=setTimeout(kill,220)};
  function show(a){const go=a.dataset.mn||a.dataset.go||"",i=go.indexOf(":"),k0=go.slice(0,i),id=go.slice(i+1),k=k0==="obj"?"item":k0;if(!["person","event","coll","item"].includes(k))return;
    const e=mnEntity(k,id);if(!e)return;kill();cur=a;a.removeAttribute("title");const ctx=mnCtx(a),mine=a.classList.contains("mn")||a.classList.contains("tl");
    card=document.createElement("div");card.className="mncard";
    card.innerHTML=`${mnCard(e)}<div class="mna"><button class="lnk" data-m="open">Open</button><span class="sp"></span>${ctx?`<button class="tbi" data-m="change" title="Change what this points to" aria-label="Change">${ic("swap")}</button><button class="tbi" data-m="remove" title="Remove this link" aria-label="Remove link">${ic("unlink")}</button>`:""}</div>`;
    document.body.appendChild(card);const r=a.getBoundingClientRect(),w=card.offsetWidth,h=card.offsetHeight;card.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";card.style.top=(r.bottom+6+h>innerHeight?Math.max(8,r.top-h-6):r.bottom+6)+"px";
    card.addEventListener("mouseenter",()=>clearTimeout(hideT));card.addEventListener("mouseleave",later);
    card.addEventListener("click",async ev=>{const b=ev.target.closest("button[data-m]");if(!b)return;const m=b.dataset.m;
      if(m==="open"){kill();location.hash="#"+(k==="item"?"item":k)+":"+id;return}
      if(!ctx)return;
      if(m==="remove"){if(!await ask("Remove the link to “"+e.title.slice(0,50)+"”? Both stay; only the link is removed.","Remove Link"))return;
        if(a.classList.contains("mn")){const rx=mnRx(k,id);for(const f of["detail","text"])if(ctx[f])ctx[f]=ctx[f].replace(rx,"$1")}
        await mnUnassoc(ctx,k,id);await saveItem(ctx);kill();render();toast("Link removed.");return}
      if(m==="change"){const rc=card.getBoundingClientRect();kill();amOpen({x:rc.left,y:rc.top,q:"",ctx,input:true,pick:async r=>{
        if(a.classList.contains("mn")){const rx=mnRx(k,id),ins="@["+r.title.replace(/[\[\]]/g,"")+"]("+r.k+":"+r.id+")";for(const f of["detail","text"])if(ctx[f])ctx[f]=ctx[f].replace(rx,ins)}
        await mnUnassoc(ctx,k,id);await mnAssoc(ctx,r.k,r.id);await saveItem(ctx);render();toast("Link changed.")}})}});}
  /* a mouse only: on a phone a card shown from a tap's hover makes Safari wait for a second tap before it follows the link */
  document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse")return;const a=e.target.closest&&e.target.closest("a.mn,a.tl[data-go]");if(!a||a===cur)return;clearTimeout(hideT);clearTimeout(showT);showT=setTimeout(()=>show(a),200)});
  document.addEventListener("mouseout",e=>{const a=e.target.closest&&e.target.closest("a.mn,a.tl[data-go]");if(a){clearTimeout(showT);later()}});
  document.addEventListener("scroll",kill,true);
})();
/* ---------- AI quick-edit icon on text fields ---------- */
(function(){
  const css=document.createElement("style");
  css.textContent=`
  #aiq-btn{position:fixed;z-index:var(--z-card);width:24px;height:24px;padding:0;border-radius:7px;border:1px solid var(--line);background:var(--bg);color:var(--acc);font-size:13px;line-height:1;cursor:pointer;display:none;align-items:center;justify-content:center;box-shadow:var(--shadow)}
  #aiq-btn:hover,#aiq-btn.on{background:var(--accbg)}
  #aiq-btn.busy{opacity:.7;cursor:progress}
  #aiq-menu{position:fixed;z-index:var(--z-over);min-width:190px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:5px;box-shadow:0 6px 24px rgba(0,0,0,.18);display:none}
  #aiq-menu .h{font-size:11px;color:var(--mute);padding:5px 8px 2px;text-transform:uppercase;letter-spacing:.04em}
  #aiq-menu button{display:block;width:100%;text-align:left;border:0;background:transparent;color:var(--ink);padding:6px 8px;border-radius:6px;cursor:pointer;font:inherit}
  #aiq-menu button:hover{background:var(--soft)}
  #aiq-menu hr{border:0;border-top:1px solid var(--line);margin:4px 0}`;
  document.head.appendChild(css);
  const btn=document.createElement("button");btn.id="aiq-btn";btn.type="button";btn.title="AI quick edit";btn.setAttribute("aria-label","AI quick edit");btn.textContent="✨";
  const menu=document.createElement("div");menu.id="aiq-menu";
  document.body.appendChild(btn);document.body.appendChild(menu);

  const ACTS={
    fmtedit:["Format and light edit",FMT_EDIT,true],
    format:["Formatting review","Review the structure of this text and apply Markdown, changing ONLY structure and markers, never the words. For each passage decide whether it is a heading (use #, ## or ###), a bulleted list (\"- \"), a numbered list (\"1. \"), a multi-level list (indent child items by two spaces under their parent, mixing bullets and numbers where natural), a to-do list (\"- [ ] \" open, \"- [x] \" done), a short quote (\"> \"), or a phrase that deserves **bold**. Convert existing symbols and cues (•, –, ○, 1), a., (a), indentation, ALL-CAPS lines, bold or underlined lines used as headings) into proper Markdown. Put a blank line between paragraphs and leave plain prose as paragraphs. Be aggressive about structure: break long paragraphs into short ones of one to three sentences, one topic each, turn runs of items, steps or options into bullet or numbered lists, and give distinct topics short headings. Do not summarize, reword, reorder or drop anything.",true],
    dict:["Tidy dictation","Clean up speech-to-text: remove filler words and false starts, fix punctuation, capitalization and obvious mis-hearings, and break it into short paragraphs. Keep the speaker's own wording, meaning and first person.",false],
    tidy:["Light edit (grammar)","Fix grammar, spelling, punctuation and capitalization only. Do not change wording, tone, structure or length otherwise.",false],
    clear:["Rewrite for clarity","Rewrite for clarity: simpler, more direct sentences, same meaning, same voice, roughly the same length.",false],
    short:["Make shorter","Rewrite to be about half as long while keeping every key fact, name, date and decision.",false],
    long:["Make longer","Expand slightly with smoother connecting language and a little more explicit detail. Do not invent facts, names, dates or events that are not in the text.",false]
  };
  const SYS="You edit text typed into a personal planner and journal app. Preserve the writer's voice, first person, names, dates, times, numbers, URLs, #tags, @mentions, checkbox markers and any [img:...] tokens exactly as written. Never add commentary, quotes or explanations; add Markdown headings, lists or emphasis only when the task is about formatting. Reply with the edited text only.";

  let cur=null,busy=false,saved={};
  const multi=el=>el.tagName==="TEXTAREA";
  function eligible(el){
    if(!el||el.readOnly||el.disabled||!el.closest)return false;
    if(el.id==="aiq-btn"||el.closest("#aiq-menu"))return false;
    if(el.tagName==="TEXTAREA")return el.id!=="trta";
    if(el.tagName!=="INPUT")return false;
    if(el.type&&el.type!=="text")return false;
    if(el.dataset.pick||el.dataset.act||el.hasAttribute("list"))return false;
    return el.matches(".qa,[data-f=text],#n_t,#e_text,#ask_in");
  }
  function place(){
    if(!cur||!document.contains(cur)){hide();return}
    const r=cur.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight||r.width<80){btn.style.display="none";return}
    btn.style.display="flex";
    const x=Math.min(r.right-28,innerWidth-30);
    const y=multi(cur)?Math.min(r.bottom-28,innerHeight-30):r.top+(r.height-24)/2;
    btn.style.left=Math.max(4,x)+"px";btn.style.top=Math.max(4,y)+"px";
    if(menu.style.display==="block"){const b=btn.getBoundingClientRect();const mh=menu.offsetHeight;
      menu.style.left=Math.max(6,Math.min(b.right-menu.offsetWidth,innerWidth-menu.offsetWidth-6))+"px";
      menu.style.top=(b.bottom+4+mh>innerHeight?Math.max(6,b.top-mh-4):b.bottom+4)+"px"}
  }
  function pad(el,on){
    if(on){if(el.dataset.aiPad===undefined){el.dataset.aiPad=el.style.paddingRight||"";el.style.paddingRight="32px"}}
    else if(el.dataset.aiPad!==undefined){el.style.paddingRight=el.dataset.aiPad;delete el.dataset.aiPad}
  }
  function closeMenu(){menu.style.display="none";btn.classList.remove("on")}
  function hide(){closeMenu();btn.style.display="none";if(cur&&document.contains(cur))pad(cur,false);cur=null}
  function show(el){if(cur&&cur!==el&&document.contains(cur))pad(cur,false);cur=el;pad(el,true);closeMenu();place()}

  function openMenu(){
    const m=multi(cur);
    let h="";
    h+='<button data-k="fmtedit"><b>'+ACTS.fmtedit[0]+'</b></button><hr>';
    if(m){h+='<div class="h">Structure</div><button data-k="format">'+ACTS.format[0]+'</button><hr>'}
    h+='<div class="h">Edit</div>'+["tidy","dict","clear","short","long"].map(k=>`<button data-k="${k}">${ACTS[k][0]}</button>`).join("");
    if(window.getSelection&&cur.selectionStart!==cur.selectionEnd)h+='<div class="h" style="text-transform:none">Applies to selected text</div>';
    menu.innerHTML=h;menu.style.display="block";btn.classList.add("on");place();
  }

  async function run(k){
    const el=cur;closeMenu();
    if(!el||!document.contains(el))return;
    if(!S.sample){toast("AI isn't available in this view");return}
    if(busy)return;
    const hasSel=el.selectionStart!=null&&el.selectionStart!==el.selectionEnd;
    const a=el.selectionStart,b=el.selectionEnd,full=el.value;
    const src=hasSel?full.slice(a,b):full;
    if(!src.trim()){toast("Nothing to edit yet");return}
    busy=true;btn.classList.add("busy");btn.textContent="…";
    try{
      const r=await S.sample(`${SYS}\n\nTask: ${ACTS[k][1]}\n\nText to edit (between the markers):\n<<<\n${src}\n>>>\n\nReply with the edited text only.`,{modelTier:(k==="format"||k==="dict"||k==="fmtedit")?"default":"quick",cache:false});
      let out=(r.text||"").trim().replace(/^<<<\s*/,"").replace(/\s*>>>$/,"");
      if(!out){toast("No change returned");return}
      if(!document.contains(el)){toast("The field changed while the AI was working. Try again.");return}
      if(el.value!==full){toast("You edited the text meanwhile. Try again.");return}
      const next=hasSel?full.slice(0,a)+out+full.slice(b):out;
      el.value=next;
      el.dispatchEvent(new Event("input",{bubbles:true}));
      if(!el.classList.contains("qa"))el.dispatchEvent(new Event("change",{bubbles:true}));
      if(multi(el)&&typeof growTa==="function"&&el.closest(".nedit"))growTa(el);
      toastUndo(ACTS[k][0]+" done",()=>{if(!document.contains(el))return;el.value=full;el.dispatchEvent(new Event("input",{bubbles:true}));if(!el.classList.contains("qa"))el.dispatchEvent(new Event("change",{bubbles:true}))});
      place();
    }catch(e){
      if(e&&e.code==="not_granted")toast("AI isn't allowed here");
      else if(e&&e.code==="rate_limited")toast("AI is busy. Try again in a moment.");
      else toast("AI edit failed");
    }finally{busy=false;btn.classList.remove("busy");btn.textContent="✨";place()}
  }

  // keep focus in the field when pressing the icon or menu
  [btn,menu].forEach(n=>n.addEventListener("mousedown",e=>e.preventDefault()));
  btn.addEventListener("click",e=>{e.stopPropagation();if(busy)return;menu.style.display==="block"?closeMenu():openMenu()});
  menu.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;e.stopPropagation();run(b.dataset.k)});
  document.addEventListener("focusin",e=>{const t=e.target;if(eligible(t))show(t);else if(!(t.closest&&(t.closest("#aiq-menu")||t.id==="aiq-btn")))hide()});
  document.addEventListener("focusout",e=>{if(busy)return;setTimeout(()=>{const a=document.activeElement;if(!a||!eligible(a))hide()},120)});
  document.addEventListener("input",e=>{if(e.target===cur)place()});
  document.addEventListener("mouseup",e=>{if(menu.style.display==="block"&&!e.target.closest("#aiq-menu")&&e.target!==btn)closeMenu()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.style.display==="block"){closeMenu()}},true);
  addEventListener("scroll",place,true);addEventListener("resize",place);
  new MutationObserver(()=>{if(cur&&!document.contains(cur)){hide()}}).observe(document.body,{childList:true,subtree:true});
})();
/* ---------- markdown (all long text is Markdown; legacy • bullets still render as lists) ---------- */
const MN_RX=/(@\[[^\]]+\]\((?:person|event|coll|item):[^)\s]+\)|#\[[^\]]+\]\(tag:[^)\s]+\))/;
/* a #tag link shows the tag's current name (it is stored by id, so a rename never breaks it); a click opens the tag */
const tagHtml=m=>{const x=m.match(/^#\[([^\]]+)\]\(tag:([^)\s]+)\)$/);if(!x)return esc(m);const t=tagCat().byId.get(x[2]);
  return`<a class="tl mn tagmn" data-act="tgdo" data-id="${esc(x[2])}" title="${esc(t?TG.pathOf(t.id,tagCat()):"This tag no longer exists")}">#${esc(t?t.name:x[1])}</a>`};
const mnHtml=m=>{if(m[0]==="#")return tagHtml(m);const x=m.match(/^@\[([^\]]+)\]\((person|event|coll|item):([^)\s]+)\)$/);return x?`<a class="tl mn" data-mn="${esc(x[2]+":"+x[3])}" data-go="${esc(x[2]+":"+x[3])}">${esc(x[1])}</a>`:esc(m)};
function mdInline(it,s){
  const h=String(s).split(MN_RX).map((seg,i)=>i%2?mnHtml(seg):(it?linkTerms(it,seg):esc(seg))).join("");
  return h.split(/(<[^>]+>)/).map((p,i)=>i%2?p:p
    .replace(/`([^`]+)`/g,"<code>$1</code>")
    .replace(/\*\*([^*]+?)\*\*/g,"<b>$1</b>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g,"$1<i>$2</i>")
    .replace(/~~([^~]+?)~~/g,"<s>$1</s>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>')
  ).join("");
}
/* Markdown display mode: "formatted" (default) opens filled fields formatted and shows titles formatted; "markdown" always shows the raw Markdown */
try{S.mdMode=localStorage.getItem("tabula_mdmode")||"formatted"}catch(e){S.mdMode="formatted"}
function mdStart(id,val,store){if(store&&id&&store[id]!==undefined)return!!store[id];return S.mdMode!=="markdown"&&!!String(val||"").trim()}
function mdTitle(it,raw){return S.mdMode==="markdown"?linkTerms(it,raw):mdInline(it,raw)}
const mdStrip=s=>String(s||"").replace(/@\[([^\]]+)\]\([^)\s]*\)/g,"@$1").replace(/#\[([^\]]+)\]\(tag:[^)\s]*\)/g,"#$1").replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g,"$1").replace(/\*\*|~~|`/g,"").replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g,"$1$2");
function mdBar(on){return`<div class="mdbar"><button type="button" class="mdtog" data-act="mdtog" title="Switch between the Markdown text and the formatted view">${on?"Markdown":"Formatted"}</button></div>`}
function mdRender(it,src){
  const L=String(src||"").replace(/\r/g,"").split("\n"),out=[],st=[];let para=[],quote=[];
  const inl=s=>mdInline(it,s);
  const fp=()=>{if(para.length){out.push("<p>"+para.map(inl).join("<br>")+"</p>");para=[]}};
  const fq=()=>{if(quote.length){out.push("<blockquote>"+quote.map(inl).join("<br>")+"</blockquote>");quote=[]}};
  const cl=n=>{while(st.length>n)out.push("</li></"+st.pop().t+">")};
  const isLi=l=>/^\s*([-*+•]|\d+[.)])\s+\S/.test(l);
  for(let i=0;i<L.length;i++){const l=L[i];
    if(!l.trim()){fp();fq();let j=i+1;while(j<L.length&&!L[j].trim())j++;if(!(st.length&&j<L.length&&isLi(L[j])))cl(0);continue}
    let m=l.match(/^(#{1,4})\s+(.*)$/);
    if(m){fp();fq();cl(0);out.push("<h"+m[1].length+">"+inl(m[2])+"</h"+m[1].length+">");continue}
    if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)){fp();fq();cl(0);out.push("<hr>");continue}
    m=l.match(/^>\s?(.*)$/);
    if(m){fp();cl(0);quote.push(m[1]);continue}
    m=l.match(/^(\s*)([-*+•]|\d+[.)])\s+(.*)$/);
    if(m&&m[3].trim()!==""){fp();fq();
      const ind=m[1].replace(/\t/g,"    ").length,t=/\d/.test(m[2])?"ol":"ul";
      while(st.length&&st[st.length-1].ind>ind)out.push("</li></"+st.pop().t+">");
      const top=st[st.length-1];
      if(top&&top.ind===ind){if(top.t===t)out.push("</li><li>");else{out.push("</li></"+st.pop().t+"><"+t+"><li>");st.push({t,ind})}}
      else{out.push("<"+t+"><li>");st.push({t,ind})}
      let body=m[3];const cb=body.match(/^\[( |x|X)\]\s+(.*)$/);
      if(cb)body=(cb[1]===" "?"☐ ":"☑ ")+cb[2];
      out.push(mdInline(it,body));continue}
    if(st.length&&/^\s+\S/.test(l)){out.push("<br>"+mdInline(it,l.trim()));continue}
    fq();cl(0);para.push(l)}
  fp();fq();cl(0);return out.join("")}
const mdPlain=s=>String(s||"").replace(/@\[([^\]]+)\]\([^)\s]*\)/g,"@$1").replace(/#\[([^\]]+)\]\(tag:[^)\s]*\)/g,"#$1").replace(/^\s*(#{1,4}\s+|[-*+•]\s+|\d+[.)]\s+|>\s?)/gm,"").replace(/\*\*|~~|`/g,"");
function mdField(id,val,minh){const on=mdStart(null,val);return`<div class="mdwrap">${mdBar(on)}<textarea id="${id}" style="min-height:${minh||56}px" ${on?"hidden":""}>${esc(val||"")}</textarea><div class="mdp mkd" ${on?"":"hidden"}>${on?inlineImgs(mdRender(null,val),1):""}</div></div>`}
function mdToggle(el){
  const w=el.closest(".mdwrap");if(!w)return;
  const ta=w.querySelector("textarea"),pv=w.querySelector(".mdp"),btn=w.querySelector("[data-act=mdtog]");if(!ta||!pv)return;
  if(pv.hidden){const xp=w.closest(".exp"),it=xp?S.items.find(i=>i.id===xp.dataset.xid):null;
    pv.innerHTML=inlineImgs(mdRender(it,ta.value),1)||'<span class="mute">Nothing yet.</span>';pv.hidden=false;ta.hidden=true;if(btn)btn.textContent="Markdown"}
  else{pv.hidden=true;ta.hidden=false;if(btn)btn.textContent="Formatted";ta.focus();if(typeof growTa==="function"&&ta.closest(".nedit"))growTa(ta)}
  if(w.dataset.mdkey){S.mdPrev=S.mdPrev||{};S.mdPrev[w.dataset.mdkey]=!pv.hidden}
  const xp2=w.closest(".exp");if(xp2){if(ta.dataset.f==="summary"){S.sumEdit=S.sumEdit||{};S.sumEdit[xp2.dataset.xid]=pv.hidden}else if(ta.dataset.f==="detail"){S.mdPrev=S.mdPrev||{};S.mdPrev[xp2.dataset.xid]=!pv.hidden}}
}

/* ---------- capture: one box for a quick add or a long dictated journal entry ---------- */
const CAPKEY="bj_capdraft";
const wordsOf=t=>(String(t).trim().match(/\S+/g)||[]).length;
const journalish=t=>{const w=wordsOf(t),ln=String(t).trim().split(/\n+/).length;return w>=40||(ln>=3&&w>=12)};
function toastGo(m,label,fn,ms){const t=document.getElementById("toast");t.innerHTML=esc(m)+' <button id="tgo" style="margin-left:8px">'+esc(label)+'</button>';t.style.display="block";clearTimeout(toast.t);document.getElementById("tgo").onclick=()=>{t.style.display="none";fn()};toast.t=setTimeout(()=>t.style.display="none",ms||10000)}
function wireDict(){
  if(!S.dict||S.dictWired)return;S.dictWired=true;
  S.dict.onPartial(({text})=>{const l=g("cap_l");if(l&&S.capUi)l.textContent=text||""});
  S.dict.onFinal(({text})=>{const u=S.capUi;if(!u||!u.ta||!document.contains(u.ta))return;const t=u.ta,s=String(text||"").trim();if(!s)return;
    t.value=(t.value&&!/\s$/.test(t.value)?t.value+" ":t.value)+s;u.dictated=true;const l=g("cap_l");if(l)l.textContent="";
    t.dispatchEvent(new Event("input",{bubbles:true}));t.scrollTop=t.scrollHeight});
  if(S.dict.onError)S.dict.onError(({code})=>{const m=code==="not-allowed"||code==="service-not-allowed"?"Dictation is blocked. Allow the microphone and speech recognition for this site. On iPhone, also turn on Settings › General › Keyboard › Enable Dictation."
    :code==="audio-capture"?"No microphone was found."
    :code==="network"?"Dictation needs a connection. Your words so far are kept."
    :code==="language-not-supported"?"Dictation doesn't support this language."
    :code==="interrupted"?"Dictation paused when the screen locked or you left the app. A web page can't listen while the phone is locked. Your words so far are kept; tap Dictate to carry on."
    :"Dictation stopped ("+code+"). Your words so far are kept.";toast(m,8000)});
  /* Shake to Undo (iPhone) would undo the dictated text and its alert stops the listening. While dictating, the box is read-only
     and not focused, so there is nothing for a shake to undo, and any undo that still arrives is cancelled. */
  document.addEventListener("beforeinput",e=>{if(S.capUi&&S.capUi.rec&&(e.inputType==="historyUndo"||e.inputType==="historyRedo"))e.preventDefault()},true);
  S.dict.onState(({state})=>{const u=S.capUi;if(!u)return;u.rec=state==="listening";if(u.ta){u.ta.readOnly=u.rec;if(u.rec)u.ta.blur()}const m=g("cap_m");if(m){m.classList.toggle("live",u.rec);m.innerHTML=u.rec?ic("mic")+"<span>Stop</span>":ic("mic");const lb=u.rec?"Stop dictating":"Dictate";m.title=lb;m.setAttribute("aria-label",lb)}if(!u.rec){const l=g("cap_l");if(l)l.textContent=""}});
}
/* ---------- capture drafts: every capture autosaves; several can wait; they follow you between devices ----------
   Stored as records in the "drafts" collection, with a copy on the device (bj_drafts) for when there is no signal.
   A draft is removed only after its capture has been handed to the Inbox. Made offline, it waits and goes when the
   connection returns. */
const DRK="bj_drafts";
function draftsLocal(){try{return JSON.parse(localStorage.getItem(DRK)||"[]")}catch(_){return[]}}
function draftsSetLocal(a){try{localStorage.setItem(DRK,JSON.stringify(a.slice(-40)))}catch(_){}}
function draftPutLocal(d){draftsSetLocal(draftsLocal().filter(x=>x.id!==d.id).concat([d]))}
function draftsAll(){
  try{const old=localStorage.getItem(CAPKEY);if(old&&old.trim()){draftPutLocal({id:uid("d"),text:old,pill:"auto",created:Date.now(),updated:Date.now()});localStorage.removeItem(CAPKEY)}}catch(_){}
  const m=new Map();[...(S.drafts||[]),...draftsLocal()].forEach(d=>{const o=m.get(d.id);if(!o||(d.updated||0)>(o.updated||0))m.set(d.id,d)});
  return[...m.values()].filter(d=>String(d.text||"").trim()).sort((a,b)=>(b.updated||0)-(a.updated||0))}
async function draftSave(d){d.updated=Date.now();draftPutLocal(d);S.drafts=(S.drafts||[]).filter(x=>x.id!==d.id).concat([d]);
  if(!S.db||navigator.onLine===false)return;
  try{const{synced:_s,...rec}=d;await S.db.doc("drafts/"+d.id).set(rec);d.synced=true;draftPutLocal(d)}catch(_){}}
async function draftDrop(id){draftsSetLocal(draftsLocal().filter(x=>x.id!==id));S.drafts=(S.drafts||[]).filter(x=>x.id!==id);
  if(S.db){try{await S.db.doc("drafts/"+id).delete()}catch(_){}}}
function subscribeDrafts(){if(!S.db)return;
  S.db.collection("drafts").onSnapshot(snap=>{S.drafts=snap.docs.map(d=>({id:d.id,...d.data()}));
    const ids=new Set(S.drafts.map(d=>d.id));draftsSetLocal(draftsLocal().filter(x=>ids.has(x.id)||!x.synced));
    const b=g("cap_dr");if(b&&S.capDraft)b.outerHTML=draftBtn(S.capDraft.id);
    sendWaiting()},()=>{})}
/* while typing or dictating a long note: the names I can already see in it. People and organizations you have are solid chips;
   a capitalised name I don't know is dashed ("new?"): the AI checks it when the note is read. Local only, no AI call. */
const HEARD_STOP=new Set("Mon Tue Wed Thu Fri Sat Sun Monday Tuesday Wednesday Thursday Friday Saturday Sunday Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec January February March April June July August September October November December Today Tomorrow Tonight Yesterday Noon Midnight Christmas Easter Thanksgiving".split(" "));
function heardHtml(t,ok){
  let ids=[];try{ids=[...new Set(findPeople(t)||[])].slice(0,6)}catch(_){}
  const ppl=ids.map(id=>S.people.find(p=>p.id===id)).filter(Boolean),orgs=S.orgs.filter(o=>o.name.length>2&&new RegExp("\\b"+reEsc(o.name)+"\\b","i").test(t)).slice(0,4);
  const known=new Set([...ppl.map(p=>p.name.toLowerCase()),...orgs.map(o=>o.name.toLowerCase())]),fresh=[];
  for(const m of String(t).matchAll(/[a-z,;:]\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,}){0,2})/g)){
    const n=m[1].split(" ").filter(w=>!HEARD_STOP.has(w)).join(" "),l=n.toLowerCase();
    if(!n||known.has(l)||fresh.includes(n)||isIgnored(n)||(S.ign&&S.ign.orgs[l])||S.people.some(p=>p.name.toLowerCase()===l||p.name.split(/\s+/)[0].toLowerCase()===l||(p.akas||[]).some(a=>String(a).toLowerCase()===l))||S.orgs.some(o=>o.name.toLowerCase()===l))continue;fresh.push(n)}
  if(!ppl.length&&!orgs.length&&!fresh.length)return"";
  const okd=id=>ok&&ok.has(id)?" ✓":"";
  return`<div class="row heard"><span class="mute dsm">Names I caught</span>${ppl.map(p=>`<button type="button" class="chip" data-heard="p:${esc(p.id)}" aria-haspopup="menu" title="Tap to confirm or change">👤 ${esc(p.name)}${okd(p.id)}</button>`).join("")}${orgs.map(o=>`<button type="button" class="chip" data-heard="o:${esc(o.id)}" aria-haspopup="menu" title="Tap to confirm">🏢 ${esc(o.name)}${okd(o.id)}</button>`).join("")}${fresh.slice(0,5).map(n=>`<button type="button" class="chip heard-new" data-heard="n:${esc(n)}" aria-haspopup="menu" title="Not in your people or organizations yet. Tap to say who or what it is.">${esc(n)} · new?</button>`).join("")}</div>`}
/* tapping a Names I caught chip (owner, 2026-12-05: "if I see things that are wrong, I wanna fix it in the moment"). Every choice takes
   effect now, with Undo, so the reading that follows already knows: a new person or organization is created; "someone I know" keeps the
   heard spelling as that person's alias (dictation mishears the same name the same way); Don't Track and Not a Name go on the Not tracked
   list. A known person who is the wrong one is swapped in the text for the right one's full name. */
function heardPeopleLike(n,not){const ws=String(n).toLowerCase().split(/\s+/).filter(w=>w.length>2);
  return S.people.filter(p=>!p.isSelf&&!p.ignored&&p.id!==not&&p.name.toLowerCase().split(/\s+/).some(w=>ws.some(x=>w===x||(w.length>3&&x.length>3&&w.slice(0,3)===x.slice(0,3))))).slice(0,4)}
function heardPicker(n,not){
  return heardPeopleLike(n,not).map(p=>copt("is:"+p.id,esc(p.name))).join("")+`<input type="search" data-cvin="1" list="heard_dl" placeholder="Someone else…" aria-label="Pick a person"><datalist id="heard_dl">${S.people.filter(p=>!p.isSelf&&!p.ignored&&p.id!==not).map(p=>`<option value="${esc(p.name)}">`).join("")}</datalist>`}
function heardMenu(el,ctx){const v=el.dataset.heard,k=v[0],id=v.slice(2);
  const back=(m,fn)=>{ctx.after();toastUndo(m,async()=>{await fn();ctx.after()})};
  const byName=n=>S.people.find(p=>p.name.toLowerCase()===String(n).trim().toLowerCase());
  const picked=c=>c.startsWith("is:")?S.people.find(x=>x.id===c.slice(3)):c.startsWith("in:")?byName(c.slice(3)):null;
  if(k==="n"){const n=id;
    chipPop(el,copt("np","Add as a New Person")+copt("no","Add as a New Organization")+heardPicker(n)+copt("nn","Not a Name",false,"ink2")+copt("ig","Don’t Track This Person",false,"ink2"),async c=>{
      if(c==="np"){const pid=await ensureEntity("people",n);back("Added "+n+" to your people.",async()=>{S.people=S.people.filter(x=>x.id!==pid);await del("people",pid)});return}
      if(c==="no"){const oid=await ensureOrg(n);if(oid)back("Added "+n+" to your organizations.",async()=>{S.orgs=S.orgs.filter(x=>x.id!==oid);await del("orgs",oid)});return}
      if(c==="nn"){await ignoreWord(n);back(n+" won’t be caught as a name again.",async()=>{delete S.ign.words[ignKey(n)];await saveIgn()});return}
      if(c==="ig"){await ignorePerson(n);back(n+" won’t be suggested again.",()=>unignorePerson(ignKey(n)));return}
      const p=picked(c);if(!p){toast("I couldn’t find that person.");return}
      p.akas=[...(p.akas||[]),n];await save("people",p);
      back(n+" means "+p.name+" from now on.",async()=>{p.akas=(p.akas||[]).filter(a=>a!==n);await save("people",p)})});return}
  if(k==="o"){const o=S.orgs.find(x=>x.id===id);if(!o)return;
    chipPop(el,copt("ok","Yes, "+esc(o.name),ctx.ok.has(id)),c=>{if(c==="ok"){ctx.ok.add(id);ctx.after()}});return}
  const p=S.people.find(x=>x.id===id);if(!p)return;
  chipPop(el,copt("ok","Yes, "+esc(p.name),ctx.ok.has(id))+heardPicker(p.name,id),c=>{
    if(c==="ok"){ctx.ok.add(id);ctx.after();return}
    const q=picked(c);if(!q){toast("I couldn’t find that person.");return}
    /* the words in the note that matched the wrong person, longest first, replaced by the right person's full name */
    const was=ctx.ta.value,terms=[p.name,...(p.akas||[]),...nicksOf(p),p.preferred,pFirst(p)].filter(x=>x&&x.length>1).sort((a,b)=>b.length-a.length);
    let done=false,heard="";for(const w of terms){const re=new RegExp("(^|[^A-Za-z])("+reEsc(w)+")(?![A-Za-z])","i"),m=was.match(re);if(m){ctx.ta.value=was.replace(re,(m,pre)=>pre+q.name);done=true;heard=m[2];break}}
    if(!done){toast("I couldn’t find "+p.name+" in the text. Edit the name there.");return}
    ctx.ok.add(q.id);ctx.ta.dispatchEvent(new Event("input"));
    /* the AI reader learns that this word meant this person, not that one (aiLessons, src/lessons.ts) */
    const nf={heard,wrong:p.name,right:q.name,at:Date.now()};
    S.trust.names=[...(S.trust.names||[]).filter(f=>!(String(f.heard).toLowerCase()===heard.toLowerCase()&&f.right===q.name)).slice(-39),nf];saveTrust();
    toastUndo("Changed to "+q.name+".",()=>{ctx.ta.value=was;ctx.ta.dispatchEvent(new Event("input"));S.trust.names=(S.trust.names||[]).filter(f=>f!==nf);saveTrust()})})}
const recentBtn=()=>(S.caps||[]).some(k=>capProps(k.id).length)?`<button type="button" class="lnk" data-act="recentcaps">History</button>`:"";
function draftBtn(cur){const n=draftsAll().filter(d=>d.id!==cur).length;return n?`<button type="button" id="cap_dr" class="lnk" data-act="drafts">Drafts <span class="n">${n}</span></button>`:`<span id="cap_dr"></span>`}
/* hand a capture to the Inbox: exactly what Save and Process (raw: Save Only) did before drafts existed */
async function sendCapture(D){const text=String(D.text||"").trim();if(!text)return;
  const day=D.day||today(),sph=D.sphereSet?(D.sphere||undefined):undefined,pill=D.pill||"auto",files=D.files||[],dictated=!!D.dictated;
  const jr=pill==="journal"||(pill==="auto"&&journalish(text));
  if(jr||(pill==="note"&&journalish(text))){await captureJournal(text,{day,sphere:sph,dictated,files,ai:!!(jr&&!D.raw&&S.sample)});return}
  await captureToInbox(text,day,sph,dictated,pill==="auto"?undefined:pill,files,D.when||undefined)}
let SENDING=false;
async function sendWaiting(){if(SENDING||navigator.onLine===false||!S.ready)return;
  /* waiting: made here with no connection. incoming: sent from outside the app (capture-in) asking to be processed;
     claimed first (status "sending") so a second open device leaves it alone */
  const mine=new Set(draftsLocal().map(d=>d.id)),w=draftsAll().filter(d=>(d.status==="waiting"&&mine.has(d.id))||d.status==="incoming");if(!w.length)return;
  SENDING=true;let n=0,o=0;
  try{for(const d of w){try{const out=d.status==="incoming";if(out){d.status="sending";await draftSave(d)}await sendCapture(d);await draftDrop(d.id);if(out)o++;else n++}catch(_){}}}finally{SENDING=false}
  if(n)toast(n===1?"Sent the capture that was waiting for a connection.":"Sent "+n+" captures that were waiting for a connection.",5000);
  /* captures from a Shortcut or forwarded email */
  if(o)toast(o===1?"Processed a capture sent from outside the app.":"Processed "+o+" captures sent from outside the app.",5000)}
window.addEventListener("online",()=>sendWaiting());
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S.capDraft&&String(S.capDraft.text||"").trim())draftSave(S.capDraft)});
window.addEventListener("pagehide",()=>{if(S.capDraft&&String(S.capDraft.text||"").trim())draftPutLocal({...S.capDraft,updated:Date.now()})});
function openDrafts(){
  const L=draftsAll();
  const row=d=>{const t=String(d.text).trim(),first=t.split("\n")[0].slice(0,90),w=wordsOf(t);
    return`<div class="drow"><button type="button" class="drop-open" data-did="${esc(d.id)}"><span class="dt">${esc(first)}</span><span class="dm">${esc(rel(ymd(new Date(d.updated||d.created||Date.now()))))} · ${w} word${w===1?"":"s"}${d.status==="waiting"?' · <span class="od">Waiting to send</span>':""}</span></button><button type="button" class="lnk" data-del="${esc(d.id)}" aria-label="Delete draft">Delete</button></div>`};
  openModal(`<div class="row" style="margin-bottom:var(--s2)"><h3 style="margin:0;flex:1">Drafts</h3><button type="button" class="lnk" id="dr_x" aria-label="Close">${ic("close")}</button></div>
  ${L.length?`<div class="drows">${L.map(row).join("")}</div>`:`<p class="mute">No drafts. Anything you start in Capture is kept here until you save it.</p>`}
  <div class="row" style="margin-top:var(--s3)"><span class="sp"></span><button class="pri" id="dr_new">New Capture</button></div>`);
  g("dr_x").onclick=closeModal;g("dr_new").onclick=()=>openNew();
  g("mbox").querySelectorAll("[data-did]").forEach(b=>b.onclick=()=>openNew(undefined,undefined,b.dataset.did));
  g("mbox").querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{const d=draftsAll().find(x=>x.id===b.dataset.del);if(!d)return;await draftDrop(d.id);openDrafts();toastUndo("Draft deleted.",async()=>{delete d.synced;await draftSave(d);if(g("dr_new"))openDrafts()})});
}
function openNew(kind,day,draftId){
  const d0=day||(S.view==="daily"?S.date:today());
  const D=(draftId&&draftsAll().find(x=>x.id===draftId))||{id:uid("d"),created:Date.now(),text:"",pill:["task","event","note","journal"].includes(kind)?kind:"auto",day:d0};
  if(D.status==="waiting")delete D.status;
  let pill=D.pill==="journal"?"auto":(D.pill||"auto");
  /* no "Journal entry" type: a long entry is a note, filed in the built-in Journal collection (decision 2026-12-01) */
  const P=[["auto","Auto","✨"],["task","Task",KIND_EMO.task],["event","Event",KIND_EMO.event],["note","Note",KIND_EMO.note]];
  const PH={auto:"Type or dictate anything.\n\nA short line (“Starbucks 7–12 with Jen”) becomes a task, event or note. A longer entry is saved whole as a note in your Journal collection, then processed into events, tasks and notes.",task:"A task, due date, people…",event:"Event, date and time, people…",note:"A note or idea. Markdown works: - bullets, 1. numbers, ## headings."};
  openModal(`<div class="row" style="margin-bottom:6px;gap:var(--s3)"><h3 style="margin:0">New capture</h3><span class="sp"></span>${recentBtn()}${draftBtn(D.id)}<button type="button" id="cap_x" class="lnk" aria-label="Close and keep as a draft">${ic("close")}</button></div>
  <div class="seg capkind" id="cap_p" role="radiogroup" aria-label="What this is">${P.map(([v,l,e])=>`<button type="button" data-p="${v}" role="radio" aria-checked="${pill===v}" class="${pill===v?"on":""}"><span aria-hidden="true">${e}</span> ${l}</button>`).join("")}</div>
  <textarea id="cap_t" placeholder="${esc(PH[pill])}" autocomplete="off"></textarea>
  <div class="cap-live" id="cap_l"></div><div class="qapv" id="cap_pv" aria-live="polite"></div>
  <div class="cap-meta"><span class="cap-hint" id="cap_h"></span><span class="sp"></span><span class="cap-hint" id="cap_n"></span></div>
  <div class="cap-files" id="cap_f"></div>
  <div class="cap-tool">
   <div class="cap-tl">${S.dict?`<button type="button" id="cap_m" class="tbi cap-mic" title="Dictate" aria-label="Dictate">${ic("mic")}</button>`:""}${attachMode()!=="link"?`<button type="button" id="cap_att" class="tbi" title="Attach a file" aria-label="Attach a file">${ic("clip")}</button><input type="file" id="cap_fi" multiple hidden>`:""}<button type="button" id="cap_lk" class="tbi" title="Add a link" aria-label="Add a link">${ic("chain")}</button>
    <span class="cap-opt"><span>Day</span><input type="date" id="n_d" aria-label="Day" value="${esc(D.day||d0)}"></span>
    <span class="mwrap"><button type="button" class="tbi" data-act="imenu" aria-haspopup="menu" title="Capture options" aria-label="Capture options">${ic("more")}</button><div class="menu imenu cap-menu" role="menu"><button type="button" id="cap_fmt" role="menuitemcheckbox" aria-checked="${capFmtOn()}">${ic("check","mic")}<span>Format and Light Edit</span></button><button type="button" id="cap_ent" role="menuitemcheckbox" aria-checked="${capEnterOn()}" title="Off: Enter adds a new line, and ⌘↩ or Ctrl+↩ saves. On: Enter saves, and Shift+Enter adds a new line.">${ic("check","mic")}<span>Enter to Submit</span></button></div></span></div>
   <div class="cap-go"><button type="button" id="cap_raw" class="lnk" title="Save the text exactly as a note, without processing it">Save Only</button><button class="pri" id="cap_ok">Add</button></div>
  </div>`,1);
  g("mbox").classList.add("capbox");
  S.capDraft=D;
  const flip=(id,set)=>{const b=g(id);b.onclick=()=>{const v=b.getAttribute("aria-checked")!=="true";b.setAttribute("aria-checked",String(v));set(v)}};
  flip("cap_fmt",v=>{S.maint.capFmt=v;saveMaint()});
  flip("cap_ent",v=>{S.maint.capEnter=v;saveMaint();refresh();ta.focus()});
  const ta=g("cap_t"),ui=S.capUi={rec:false,dictated:!!D.dictated,ta,files:(D.files||[]).slice(),when:D.when||null,ok:new Set()};
  /* autosave: the device copy right away, the account copy after a short pause */
  let tl=null,tr=null,saved=false;
  const sync=()=>{D.text=ta.value;D.pill=pill;if(ui.when)D.when=ui.when;else delete D.when;D.day=g("n_d").value||d0;D.dictated=ui.dictated;D.files=ui.files.slice()};
  const autosave=()=>{sync();clearTimeout(tl);clearTimeout(tr);if(!D.text.trim())return;
    tl=setTimeout(()=>{D.updated=Date.now();draftPutLocal(D);if(!saved){saved=true;refresh()}},250);
    tr=setTimeout(()=>draftSave(D),1500)};
  /* attached files show as chips above the toolbar; the attach and link buttons live in the toolbar itself */
  const paintFiles=()=>{const box=g("cap_f");box.hidden=!ui.files.length;box.innerHTML=ui.files.map(f=>`<span class="chip">${esc(f.name)} <button type="button" class="lnk" data-i="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">×</button></span>`).join("");
    box.onclick=e=>{const x=e.target.closest("button[data-i]");if(!x)return;ui.files=ui.files.filter(f=>f.id!==x.dataset.i);paintFiles();autosave()}};
  const fi=g("cap_fi");if(fi){g("cap_att").onclick=()=>fi.click();fi.onchange=async()=>{const fs=[...fi.files];fi.value="";for(const f of fs){const r=await fileFromUpload(f);if(r)ui.files.push(r)}paintFiles();autosave()}}
  g("cap_lk").onclick=async()=>{const u=await askText("Link to the file (Google Drive, Evernote, or any web address):","https://");const f=u&&fileFromLink(u);if(u&&!f)toast("That doesn't look like a web address.");else if(f){ui.files.push(f);paintFiles();autosave()}};
  paintFiles();
  wireDict();
  const refresh=()=>{const t=ta.value,w=wordsOf(t),jr=pill==="journal"||(pill==="auto"&&journalish(t));
    ta.placeholder=PH[pill];const sk=matchMedia("(pointer:coarse)").matches?"":capEnterOn()?"Enter saves":/Mac|iPhone|iPad/.test(navigator.platform||"")?"⌘↩ saves":"Ctrl+↩ saves";
    g("cap_n").textContent=[w?w+" word"+(w===1?"":"s"):"",t.trim()&&saved?"Draft saved":"",sk].filter(Boolean).join(" · ");
    g("cap_ok").textContent=S.sample?"Save and Process":jr?"Save entry":"Add";
    g("cap_h").textContent=!t.trim()?"You can also tap the microphone key on your keyboard to dictate.":jr?(S.sample?"Saved whole as a note (in the Journal collection), then processed. You'll see everything I found and choose what to add.":"Saved whole as a note (in the Journal collection)."):pill==="auto"?(S.sample?"I'll work out what it is, then show you what I found to add.":"I'll work out whether it's a task, event or note."):"";
    g("cap_raw").style.display=(t.trim()&&jr&&S.sample)?"":"none";
    /* the quick-add preview, when the parser decides: a short entry, and no AI reading it (a type picked, or no AI here) */
    clearTimeout(ui.pvT);ui.pvT=setTimeout(()=>{const pv=g("cap_pv");if(!pv)return;const on=t.trim()&&!jr&&!(S.sample&&pill==="auto");if(!t.trim())ui.when=null;
      pv._toggle=v=>{ui.when=ui.when===v?null:v;refresh();autosave();ta.focus()};
      pv.innerHTML=on?qaPreviewHtml(t,pill==="auto"?undefined:pill,D.sphereSet&&D.sphere||undefined,ui.when||undefined,g("n_d").value||d0):(t.trim()&&(jr||(S.sample&&pill==="auto"))?heardHtml(t,ui.ok):"")},120)};
  if(D.text){ta.value=D.text;saved=true}
  refresh();
  g("cap_pv").addEventListener("click",e=>{const b=e.target.closest("[data-heard]");if(b)heardMenu(b,{ta,ok:ui.ok,after:refresh})});
  ta.addEventListener("input",()=>{refresh();autosave()});
  g("n_d").onchange=()=>{autosave();refresh()};
  g("cap_p").onclick=e=>{const b=e.target.closest("button[data-p]");if(!b)return;pill=b.dataset.p;[...g("cap_p").children].forEach(x=>{x.classList.toggle("on",x===b);x.setAttribute("aria-checked",String(x===b))});refresh();autosave();ta.focus()};
  const submit=async raw=>{if(ui.rec&&S.dict)S.dict.stop();sync();if(!D.text.trim())return;clearTimeout(tl);clearTimeout(tr);
    D.raw=raw;S.capDraft=null;closeModal();
    if(navigator.onLine===false){D.status="waiting";await draftSave(D);toast("No connection. It's kept in Drafts and will be processed when you're back online.",6000);return}
    draftPutLocal({...D,updated:Date.now()});
    try{await sendCapture(D);await draftDrop(D.id)}
    catch(e){D.status="waiting";await draftSave(D);toast("Couldn't process it. It's kept in Drafts and will be tried again.",6000)}};
  g("cap_ok").onclick=()=>submit(false);g("cap_raw").onclick=()=>submit(true);
  g("cap_x").onclick=()=>{if(ui.rec&&S.dict)S.dict.stop();sync();clearTimeout(tl);clearTimeout(tr);S.capDraft=null;closeModal();
    if(D.text.trim()){draftSave(D);toast("Kept in Drafts.",3000)}else if(draftId)draftDrop(D.id)};
  S.capLeave=()=>{if(ui.rec&&S.dict)S.dict.stop();sync();clearTimeout(tl);clearTimeout(tr);if(D.text.trim())draftSave(D);S.capDraft=null};
  /* Enter adds a new line, so a long entry is never saved by accident; ⌘↩ or Ctrl+↩ saves. "Enter to Submit" restores the old habit (Shift+Enter then adds the new line). */
  ta.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.isComposing)return;if(e.metaKey||e.ctrlKey||(capEnterOn()&&!e.shiftKey)){e.preventDefault();submit(false)}});
  const mic=g("cap_m");
  if(mic)mic.onclick=()=>{if(ui.rec){S.dict.stop();return}ta.focus();S.dict.start().catch(err=>{const c=err&&err.code;if(c==="not_granted")toast("Microphone access was declined.");else if(c!=="dismissed")toast("Couldn't start dictation.")})};
  ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
}
async function captureJournal(text,o){
  const raw=text;if(capFmtOn()&&S.sample){toast("Formatting and saving…",4000);text=await formatLight(text)}
  /* the first short sentence until the AI gives it a descriptive title (titleAuto); Save Only keeps this one */
  const day=o.day||today(),title=TT.localTitle(text)||"Capture";
  const it={id:uid("i"),kind:"note",text:title,detail:text,date:day,sphere:o.sphere||DEFAULT_SPHERE,people:[],events:[],related:[],colls:[],created:Date.now(),history:[],journal:true,...(text!==raw?{original:raw}:{}),src:{name:"Capture",loc:o.dictated?"dictated":"typed"}};if(o.files&&o.files.length)it.files=o.files;
  if(day===today())it.loggedAt=localIso();
  try{const jc=await ensureEntity("colls","Journal");if(!it.colls.includes(jc))it.colls.push(jc)}catch(_){}
  await saveItem(it);await autoTag(it);
  const capSrc={name:"Capture",loc:o.dictated?"dictated":"typed"};
  /* Save Only (with the AI available): kept as a capture marked "saved without processing", so Captures lists it with Process */
  if(!o.ai){if(S.sample){const c=await saveCapture(raw,{type:"journal",src:capSrc,day,extra:{noteId:it.id,title:it.text,titleAuto:true,proc:{status:"none",at:Date.now(),runs:0}}});if(c)render()}
    toast("Saved as a note in your Journal collection.");return}
  toast("Saved. Processing it into events, tasks and notes…",30000);
  const lo=addDays(day,-10),hi=addDays(day,45);
  const evs=V().filter(i=>i.kind==="event"&&i.date>=lo&&i.date<=hi).slice(0,120);
  let res=null;
  const cap=await saveCapture(raw,{type:"journal",src:capSrc,day,extra:{noteId:it.id,title:it.text}});
  try{res=await engineRun({type:"journal",text,day,events:evs,what:"a spoken or typed journal entry",entities:true})}
  catch(e){const why=aiWhy(e);
    if(!cap){toast("Saved. Processing didn't work ("+why+"), but the note is safe.",8000);return}
    cap.titleAuto=true;setProc(cap,"failed",why);await save("caps",cap);render();
    toastGo("Saved, but processing didn't work ("+why+"). The note is safe.","Try Again",()=>processCapture(cap.id),15000);return}
  res=res||{outputs:[]};capPrepare(res);
  if(res.title)it.text=res.title.slice(0,100);
  if(!o.sphere&&aiSphere(res.sphere))it.sphere=aiSphere(res.sphere);
  const known=new Set(it.people||[]);(res.people||[]).forEach(n=>{const l=String(n).toLowerCase();const p=S.people.find(x=>x.name.toLowerCase()===l);if(p)known.add(p.id)});it.people=[...known];
  const r=await engineFile(res.outputs,{type:"journal",day,taskOnDue:true,src:{name:"Capture",loc:it.text},parent:it.id,sphere:it.sphere,evIds:new Set(evs.map(e=>e.id)),reason:"From your capture “"+it.text+"”",capture:cap&&cap.id,noDirect:true,mapName:capMapName});
  it.events=[...new Set([...(it.events||[]),...r.matched])];
  await saveItem(it);
  const m=new Set(r.matched).size;
  if(cap){cap.title=it.text;cap.noteId=it.id;await capAfterRead(cap,res,r,"Saved as a note"+(m?" · linked to "+m+" existing event"+(m===1?"":"s"):""))}
  else engToast(r,"Saved as a note",m?"linked to "+m+" existing event"+(m===1?"":"s"):"");
}
document.addEventListener("mousedown",e=>{if(e.target.closest&&e.target.closest(".nedit .tb button,.mdbar button"))e.preventDefault()});
document.addEventListener("keydown",e=>{
  if(e.key!=="c"||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
  const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  if(document.getElementById("modal").classList.contains("on"))return;
  e.preventDefault();openNew(undefined,S.view==="daily"?S.date:today())});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-act='pundo'],[data-act='trust']");if(!b)return;
  if(b.dataset.act==="pundo"){const c=b.closest("[data-pid]");if(c)await undoAuto(c.dataset.pid);return}
  const k=b.dataset.k,v=b.dataset.v;
  if(v==="on")await setRule(k,true);
  else if(v==="off")await setRule(k,false);
  else if(v==="keep"){S.trust.rules[k].undos=0;await saveTrust();render()}
  else if(v==="later"){S.trust.streak[k]=0;await saveTrust();render()}
  else if(v==="never"){S.trust.declined[k]=Date.now();S.trust.streak[k]=0;await saveTrust();render()}});
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.act==="trustset")setRule(t.dataset.k,t.checked)});
document.addEventListener("toggle",e=>{if(e.target&&e.target.classList&&e.target.classList.contains("trules"))S.trustOpen=e.target.open},true);
/* ---------- boot ---------- */
(function(){
  try{const w=localStorage.getItem("bj-sw");if(w)document.documentElement.style.setProperty("--sw",w+"px")}catch(e){}
  const rs=document.getElementById("rs");if(!rs)return;
  rs.addEventListener("pointerdown",e=>{e.preventDefault();rs.classList.add("drag");rs.setPointerCapture(e.pointerId);
    const mv=ev=>{const w=Math.max(180,Math.min(480,ev.clientX));document.documentElement.style.setProperty("--sw",w+"px");rs._w=w};
    const up=()=>{rs.classList.remove("drag");rs.removeEventListener("pointermove",mv);rs.removeEventListener("pointerup",up);try{if(rs._w)localStorage.setItem("bj-sw",rs._w)}catch(e){}};
    rs.addEventListener("pointermove",mv);rs.addEventListener("pointerup",up)});
})();

/* ---------- phone helpers ---------- */
document.addEventListener("click",e=>{
  if(!window.matchMedia("(max-width:700px)").matches)return;
  const open=[...document.querySelectorAll(".menu.open")];if(!open.length||e.target.closest(".menu"))return;
  if(e.target.closest("[data-act=mmore],[data-act=smenu],[data-act=imenu]"))return;
  e.preventDefault();e.stopImmediatePropagation();open.forEach(m=>m.classList.remove("open"));S.smenuOpen=false},true);
/* ---------- the assistant: Ask (docs/product/plan-mobile-and-assistant.md, Part 3) ----------
   One conversation per visit (kept while the app is open; Save as Note keeps it for good). Commands come from
   src/commands.ts through window.tabulaAssistant; the app's functions go to them as window.tabulaBridge. */
function askCtx(){const it=(S.sel&&itemById(S.sel))||((S.view==="obj"||S.view==="event")&&itemById(S.arg));
  return["Today is "+WDL[pd(today()).getDay()]+", "+today()+".","On screen: "+(pageTitle()||S.view)+(S.view==="daily"?" ("+S.date+")":""),it?"Selected item: "+it.id+" ("+it.kind+") “"+String(it.text||"").slice(0,80)+"”":""].filter(Boolean).join("\n")}
function askLog(html){const A=S.ask;A.log.push(html);const L=g("ask_log");if(L){const h=L.querySelector(".askhint");if(h)h.remove();L.insertAdjacentHTML("beforeend",html);L.scrollTop=L.scrollHeight}}
function askMd(text){const out=[];let buf=[];const flush=()=>{if(buf.length){out.push(mdRender({},buf.join("\n")));buf=[]}};
  String(text).split("\n").forEach(l=>{const m=l.match(/^\s*[-*]?\s*\[\[item:([^\]\s]+)\]\]\s*$/);const it=m&&itemById(m[1]);if(it){flush();out.push(`<div class="arow">${itemRow(it,{showDate:1})}</div>`)}else buf.push(l.replace(/\[\[item:([^\]\s]+)\]\]/g,(_,id)=>{const x=itemById(id);return x?"“"+String(x.text||"").slice(0,80)+"”":""}))});
  flush();return out.join("")}
/* the answer so far while it streams (not kept in the log; the finished text replaces it); null removes it */
function askLive(m){const A=S.ask;if(!A)return;A.live=m;if(m==null){cancelAnimationFrame(A.raf||0);A.raf=0;const el=g("ask_live");if(el)el.remove();return}
  if(!A.raf)A.raf=requestAnimationFrame(()=>{A.raf=0;const L=g("ask_log");if(!L||A.live==null)return;let el=g("ask_live");
    if(!el){const h=L.querySelector(".askhint");if(h)h.remove();el=document.createElement("div");el.className="ab";el.id="ask_live";L.appendChild(el)}el.innerHTML=askMd(A.live);L.scrollTop=L.scrollHeight})}
function askState(){if(S.ask)return S.ask;const A=window.tabulaAssistant;if(!A)return null;
  const send=S.asst?(b,onText)=>S.asst.turn(b,onText):async()=>({error:"The assistant isn't available here."});
  S.ask={log:[],pending:{},busy:false};
  const ui={partial:m=>askLive(m),text:m=>{askLive(null);askLog(`<div class="ab">${askMd(m)}</div>`)},error:m=>{askLive(null);askLog(`<div class="ab aerr">${esc(m)}</div>`)},
    busy:(on,w)=>{S.ask.busy=on;const b=g("ask_busy");if(b){b.hidden=!on;b.textContent=w?"Looking up "+w.toLowerCase()+"…":"Thinking…"}const go=g("ask_go");if(go)go.disabled=on},
    confirm:c=>new Promise(res=>{const id=uid("k");S.ask.pending[id]=res;askLog(`<div class="acard" data-k="${id}"><div class="ak">Nothing changes until you confirm</div><div class="av">${esc(c.summary||c.title)}</div>${c.lines.length?`<ul>${c.lines.slice(0,40).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:""}<div class="row acbtn"><button class="pri" data-ok="${id}">Confirm</button><button data-no="${id}">Not Now</button></div></div>`)}),
    done:(t,u)=>{askLog(`<div class="adone">${ic("check")}<span>${esc(t)}</span>${u?`<button class="lnk" data-act="askundo">Undo</button>`:""}</div>`);render()}};
  S.ask.conv=new A.Conversation(window.tabulaBridge,send,ui);return S.ask}
function openAsk(text,listen){
  const A=askState();if(!A){toast("The assistant didn't load. Reload the page.");return}
  if(S.capLeave&&S.capDraft)S.capLeave();
  openModal(`<div class="askhead"><h3 style="margin:0">Ask</h3><span class="sp"></span>${A.log.length?`<button type="button" class="lnk" id="ask_save">Save as Note</button><button type="button" class="lnk" id="ask_new">New Chat</button>`:""}<button type="button" class="lnk" id="ask_x" aria-label="Close">${ic("close")}</button></div>
  <div class="asklog" id="ask_log">${A.log.join("")||`<p class="mute askhint">Ask about your tasks, events, notes and people, or say what to do. For example: “What's overdue?”, “Move the plumber task to Saturday”, “Process my inbox”.</p>`}</div>
  <p class="mute dsm" id="ask_busy" ${A.busy?"":"hidden"}>Thinking…</p><div class="cap-live" id="cap_l"></div>
  <div class="askin"><textarea id="ask_in" rows="1" placeholder="Ask, or say what to do" aria-label="Ask, or say what to do"></textarea>${S.dict?`<button type="button" id="cap_m" class="cap-mic" aria-label="Talk">${ic("mic")}</button>`:""}<button class="pri" id="ask_go" ${A.busy?"disabled":""}>Send</button></div>`);
  g("mbox").classList.add("askbox");
  const inp=g("ask_in"),L=g("ask_log");L.scrollTop=L.scrollHeight;
  const ui=S.capUi={rec:false,dictated:false,ta:inp,files:[],askHold:!!listen};
  wireDict();
  const send=()=>{if(ui.rec&&S.dict)S.dict.stop();const t=inp.value.trim();if(!t||A.busy)return;inp.value="";inp.style.height="";askLog(`<div class="au">${esc(t)}</div>`);A.conv.ask(t,askCtx())};
  g("ask_go").onclick=send;
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}});
  inp.addEventListener("input",()=>{inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,160)+"px"});
  g("ask_x").onclick=closeModal;
  if(g("ask_new"))g("ask_new").onclick=()=>{S.ask=null;openAsk()};
  if(g("ask_save"))g("ask_save").onclick=async()=>{const M=A.conv.messages,txt=[];M.forEach(m=>(m.content||[]).forEach(b=>{if(b.type==="text"&&b.text){const t=m.role==="user"?b.text.replace(/^<context>[\s\S]*?<\/context>\s*/,""):b.text;txt.push((m.role==="user"?"**You:** ":"")+t)}}));
    const first=(txt[0]||"Conversation").replace(/^\*\*You:\*\* /,"").slice(0,70);const it={id:uid("i"),kind:"note",text:"Conversation: "+first,detail:txt.join("\n\n"),date:today(),sphere:DEFAULT_SPHERE,people:[],events:[],colls:[],related:[],created:Date.now(),history:[],src:{name:"Assistant",loc:"conversation"}};
    await saveItem(it);toast("Saved as a note.")};
  L.onclick=e=>{const ok=e.target.closest("[data-ok]"),no=e.target.closest("[data-no]");
    if(ok||no){const id=(ok||no).dataset[ok?"ok":"no"],f=A.pending[id];if(f){delete A.pending[id];f(!!ok)}const row=(ok||no).closest(".acbtn");if(row)row.outerHTML=`<div class="mute dsm">${ok?"Confirmed.":"Not now."}</div>`;A.log=A.log.map(h=>h.includes('data-k="'+id+'"')?h.replace(/<div class="row acbtn">[\s\S]*?<\/div><\/div>$/,`<div class="mute dsm">${ok?"Confirmed.":"Not now."}</div></div>`):h);return}
    if(e.target.closest("[data-act=edit],[data-go],a"))closeModal()};
  const mic=g("cap_m");
  if(mic)mic.onclick=()=>{if(ui.rec){S.dict.stop();if(ui.askHold){ui.askHold=false;setTimeout(send,50)}return}inp.focus();S.dict.start().catch(()=>toast("Couldn't start dictation."))};
  if(text){inp.value=text;if(!listen)send()}
  if(listen&&S.dict&&mic)setTimeout(()=>mic.click(),150);else inp.focus();
}
function openAsstSettings(){const m=(S.maint&&S.maint.asstMode)||"bulk";
  openModal(`<h3 style="margin-top:0">Assistant</h3><p class="mute dsm">The assistant looks things up and opens pages at once. Changes you ask for by name run at once and can be undone.</p>
  <label class="row" style="gap:var(--s2)"><input type="radio" name="am" value="bulk" ${m!=="always"?"checked":""}> Ask before changes to several items, or ones that are hard to undo (recommended)</label>
  <label class="row" style="gap:var(--s2)"><input type="radio" name="am" value="always" ${m==="always"?"checked":""}> Ask before every change</label>
  <p class="mute dsm">Open it with the speech-bubble button, ⌘K or Ctrl+K, by pressing Enter in Search, or by holding the + button on a phone.</p>
  <div class="row"><span class="sp"></span><button class="pri" id="as_ok">Done</button></div>`);
  g("mbox").querySelectorAll("input[name=am]").forEach(r=>r.onchange=()=>{S.maint.asstMode=r.value;saveMaint()});g("as_ok").onclick=closeModal}
/* ⌘K or Ctrl+K opens Ask anywhere; Enter in a search box asks the question */
document.addEventListener("keydown",e=>{
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();openAsk();return}
  const t=e.target;if(e.key==="Enter"&&!e.isComposing&&t&&(t.id==="sq"||t.id==="msq")&&t.value.trim()){e.preventDefault();const q=t.value.trim();openAsk(q)}});
/* hold the + in the tab bar to talk to the assistant; a tap still opens Capture */
(function(){let tm=null;
  document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest("#bnav .capb");if(!b)return;clearTimeout(tm);S.capHeld=false;tm=setTimeout(()=>{S.capHeld=true;if(navigator.vibrate)navigator.vibrate(10);openAsk(undefined,true)},500)});
  ["pointerup","pointercancel","pointerleave"].forEach(n=>document.addEventListener(n,()=>clearTimeout(tm)));
  document.addEventListener("click",e=>{if(S.capHeld&&e.target.closest&&e.target.closest("#bnav .capb")){S.capHeld=false;e.preventDefault();e.stopImmediatePropagation()}},true);
  document.addEventListener("contextmenu",e=>{if(e.target.closest&&e.target.closest("#bnav .capb"))e.preventDefault()});
})();
/* ---------- touch drag (docs/DESIGN.md, Phone): hold anything draggable until it lifts (a short buzz), then move it. This sends the
   same dragstart, dragover, drop and dragend events a mouse drag does, so every drop target (task on task, the More page's Views,
   Today's blocks, tags, the month grid) works by touch with no second copy. Hold and let go without moving does the row's hold
   action instead (its … menu or editor). ---------- */
const TD={on:null,armed:false,drag:false,used:false};
(function(){
  if(!("ontouchstart" in window))return;
  const HOLD=420;
  let tm=0,x0=0,y0=0,x=0,y=0,ghost=null,over=null,ok=false,dt=null,raf=0,ptr="";
  const fake=()=>{const d={};return{dropEffect:"move",effectAllowed:"all",files:[],items:[],types:[],
    setData(k,v){d[k]=String(v);if(!this.types.includes(k))this.types.push(k)},getData:k=>d[k]||"",clearData(){},setDragImage(){}}};
  const fire=(type,el,cx,cy)=>{const ev=new Event(type,{bubbles:true,cancelable:true});
    Object.defineProperties(ev,{dataTransfer:{value:dt},clientX:{value:cx},clientY:{value:cy},pageX:{value:cx+scrollX},pageY:{value:cy+scrollY},relatedTarget:{value:null}});
    (el.isConnected?el:document.body).dispatchEvent(ev);return ev};
  const reset=()=>{clearTimeout(tm);cancelAnimationFrame(raf);raf=0;if(TD.on)TD.on.classList.remove("tdlift");if(ghost)ghost.remove();
    ghost=null;over=null;ok=false;TD.on=null;TD.armed=false;TD.drag=false};
  const move=()=>{if(ghost)ghost.style.transform=`translate(${x-ghost.dx}px,${y-ghost.dy}px) scale(1.02)`;
    const el=document.elementFromPoint(x,y);over=el;ok=!!el&&fire("dragover",el,x,y).defaultPrevented};
  /* near the top bar or the tab bar the page scrolls under the finger */
  const loop=()=>{raf=requestAnimationFrame(()=>{if(!TD.drag)return;const tb=document.getElementById("top"),nb=document.getElementById("bnav");
    const top=(tb?tb.getBoundingClientRect().bottom:0)+48,bot=(nb&&nb.offsetParent?nb.getBoundingClientRect().top:innerHeight)-48;
    const v=y<top?-(top-y)/3:y>bot?(y-bot)/3:0;if(v){scrollBy(0,v);move()}loop()})};
  const start=()=>{const s=TD.on;TD.drag=true;dt=fake();
    const tmp=!s.draggable;if(tmp)s.draggable=true;fire("dragstart",s,x0,y0);if(tmp)s.removeAttribute("draggable");
    const box=(s.matches(".grip")&&s.closest(".sec"))||s,b=box.getBoundingClientRect();
    ghost=box.cloneNode(true);ghost.removeAttribute("id");ghost.classList.remove("tdlift","dragging");ghost.classList.add("tdghost");
    ghost.style.width=b.width+"px";ghost.style.height=b.height+"px";ghost.dx=x0-b.left;ghost.dy=y0-b.top;box.parentNode.appendChild(ghost);loop()};
  /* the browser's own drag never starts from a finger (iOS would cancel the touch); a mouse or pencil-free trackpad keeps it */
  window.addEventListener("pointerdown",e=>{ptr=e.pointerType},true);
  window.addEventListener("dragstart",e=>{if(e.isTrusted&&ptr==="touch"){e.preventDefault();e.stopImmediatePropagation()}},true);
  window.addEventListener("contextmenu",e=>{if(TD.on){e.preventDefault();e.stopImmediatePropagation()}},true);
  document.addEventListener("touchstart",e=>{reset();TD.used=false;if(e.touches.length!==1)return;const t=e.target;
    const s=t.closest&&t.closest("[data-tdrag],[draggable=true]");if(!s||t.closest("input,select,textarea,[contenteditable=true],.menu"))return;
    const p=e.touches[0];x0=x=p.clientX;y0=y=p.clientY;TD.on=s;
    tm=setTimeout(()=>{if(TD.on!==s)return;TD.armed=true;s.classList.add("tdlift");if(navigator.vibrate)navigator.vibrate(10)},HOLD)},{passive:true});
  document.addEventListener("touchmove",e=>{if(!TD.on)return;const p=e.touches[0];x=p.clientX;y=p.clientY;
    if(!TD.armed){if(Math.hypot(x-x0,y-y0)>10)reset();return}
    if(e.cancelable)e.preventDefault();
    if(!TD.drag){if(Math.hypot(x-x0,y-y0)<6)return;start()}
    move()},{passive:false});
  const end=e=>{if(!TD.on)return;const s=TD.on;
    if(TD.drag){if(e.cancelable)e.preventDefault();TD.used=true;const o=over,k=ok;reset();if(k&&o&&e.type==="touchend")fire("drop",o,x,y);fire("dragend",s,x,y);return}
    if(TD.armed){if(e.cancelable)e.preventDefault();TD.used=true;reset();if(e.type==="touchend")s.dispatchEvent(new CustomEvent("tdhold",{bubbles:true}));return}
    reset()};
  document.addEventListener("touchend",end,{passive:false});document.addEventListener("touchcancel",end,{passive:false});
})();
/* ---------- pull to refresh (docs/DESIGN.md, Phone): at the top of a page, pull down and let go to fetch what changed on your other
   devices and check for a new version of the app. ---------- */
(function(){
  if(!("ontouchstart" in window))return;
  const GO=64,MAX=110,REST=48;let p=null,busy=false;
  const content=()=>document.getElementById("content");
  const spin=()=>{let s=document.getElementById("ptr");if(!s){s=document.createElement("div");s.id="ptr";s.setAttribute("aria-hidden","true");document.body.appendChild(s)}return s};
  const set=(d,anim)=>{const c=content();if(c){c.style.transition=anim?"transform .25s ease":"none";c.style.transform=d?`translateY(${d}px)`:""}
    const s=spin();s.style.opacity=s.classList.contains("spin")?"":String(Math.min(1,d/GO));s.style.transform=s.classList.contains("spin")?"":`rotate(${d*5}deg)`};
  const inner=t=>{for(let n=t;n&&n!==document.body;n=n.parentElement){if(n.scrollTop>0){const o=getComputedStyle(n).overflowY;if(o==="auto"||o==="scroll")return true}}return false};
  const blocked=t=>busy||!window.matchMedia("(max-width:700px)").matches||(typeof edOn==="function"&&edOn())||!t.closest||!t.closest("#main")
    ||!!document.querySelector("#modal.on,dialog[open],.menu.open,#mmenu.open")||!!t.closest("input,textarea,select,[contenteditable=true]")||inner(t);
  document.addEventListener("touchstart",e=>{p=null;if(e.touches.length!==1||window.scrollY>0||blocked(e.target))return;
    const t=e.touches[0];p={x:t.clientX,y:t.clientY,d:0,on:false}},{passive:true});
  document.addEventListener("touchmove",e=>{if(!p||TD.armed)return;const t=e.touches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;
    if(!p.on){if(Math.abs(dx)>8&&Math.abs(dx)>dy||dy<-4||window.scrollY>0){p=null;return}if(dy<8)return;p.on=true}
    if(e.cancelable)e.preventDefault();p.d=Math.min(MAX,Math.max(0,dy-8)*.55);set(p.d)},{passive:false});
  const end=()=>{if(!p)return;const q=p;p=null;if(!q.on)return;
    if(q.d<GO){set(0,true);return}
    busy=true;const s=spin();s.classList.add("spin");set(REST,true);if(navigator.vibrate)navigator.vibrate(10);const t0=Date.now();
    (async()=>{try{if(S.db&&S.db.refresh)await S.db.refresh();
        if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration){const r=await navigator.serviceWorker.getRegistration();if(r)r.update().catch(()=>{})}}catch(_){}
      await new Promise(r=>setTimeout(r,Math.max(0,700-(Date.now()-t0))))})()
      .finally(()=>{busy=false;s.classList.remove("spin");set(0,true);render()})};
  document.addEventListener("touchend",end);document.addEventListener("touchcancel",end);
})();
/* ---------- touch on rows (docs/DESIGN.md, Phone): hold opens a task, or an Inbox row's … menu; a tap on an Inbox row shows its quick
   fields. The swipes, and the actions they show, are in src/rowSwipe.ts (chosen in Settings › Swipe Actions…); each action runs here,
   through window.tabulaRows below. More (…) › Swipe Actions on Rows turns swipes off on this device. */
const swipesOn=()=>{try{return localStorage.getItem("bj_swipe")!=="off"}catch(_){return true}};
(function(){
  let st=null,lp=null;
  const rowOf=t=>t.closest&&t.closest("#content .it.prow,#content .it[data-id]");
  const act=(row,sel)=>{const b=row.querySelector(sel);if(b){b.click();return true}return false};
  const hold=r=>{if(!act(r,"[data-act=imenu]"))act(r,"[data-act=edit]")};
  /* a row that can be dragged: the touch-drag code above times the hold, and tells us (tdhold) when it ended without a move */
  document.addEventListener("tdhold",e=>{const t=e.target,r=rowOf(t)||(t.querySelector&&t.querySelector(".it[data-id]"));if(r&&r.closest("#content"))hold(r)});
  document.addEventListener("touchstart",e=>{const row=rowOf(e.target);if(!row||e.touches.length>1||e.target.closest("input,select,textarea,.menu,.swtray"))return;
    const t=e.touches[0];st={row,x:t.clientX,y:t.clientY};clearTimeout(lp);if(row.closest("[data-tdrag],[draggable=true]"))return;
    lp=setTimeout(()=>{if(!st)return;const r=st.row;st=null;if(navigator.vibrate)navigator.vibrate(10);hold(r)},550)},{passive:true});
  document.addEventListener("touchmove",e=>{if(!st)return;const t=e.touches[0];if(Math.hypot(t.clientX-st.x,t.clientY-st.y)>10){clearTimeout(lp);st=null}},{passive:true});
  const end=()=>{clearTimeout(lp);st=null};
  document.addEventListener("touchend",end);document.addEventListener("touchcancel",end);
  /* what a row is, for its swipe actions, and running one through the row's own buttons and menus (never a second copy) */
  window.tabulaRows={
    info:row=>{if(row.classList.contains("prow")||row.classList.contains("ibcard"))return row.querySelector("[data-act=pacc]")?{kind:"inbox"}:null;
      /* People cards, Library › Tags rows and Captures rows (not in Select mode, not a branch's root or a shortcut) */
      if(row.classList.contains("pcard")){const id=(row.dataset.go||"").replace(/^person:/,"");return S.people.some(p=>p.id===id)?{kind:"person",pinned:!!pinOf("person",id)}:null}
      if(row.classList.contains("tgrow")){const id=row.dataset.tid,c=tagCat();if(row.dataset.via||!row.querySelector(".ac")||!c.byId.has(id))return null;
        return{kind:"tag",pinned:!!pinOf("tag",id),canPin:TG.rootOf(id,c)!==TG.ROOT_SPHERES}}
      if(row.classList.contains("cprow"))return{kind:"capture",menu:false,canProcess:!!S.sample&&!row.querySelector(".cps .cl-w:first-child"),processed:!row.querySelector(".cl-bad")};
      const it=itemById(row.dataset.id);if(!it||it.sensitive||it.archivedAt)return null;
      return{kind:it.kind==="task"?"task":"item",open:isOpen(it),star:!!it.star,pinned:!!pinOf("item",it.id),list:it.list||"next",moveOn:!!row.querySelector("[data-act=qmig]")}},
    run:async(row,a,x,y)=>{
      if(row.classList.contains("prow")||row.classList.contains("ibcard")){const sel={confirm:"[data-act=pacc]",dismiss:"[data-act=prej]",edit:"[data-act=pedit]",snooze:'[data-act=psnzgo][data-v="tom"]',more:"[data-act=imenu]"}[a];if(sel)act(row,sel);return}
      if(row.classList.contains("pcard")){const id=(row.dataset.go||"").replace(/^person:/,"");if(a==="open")row.click();else if(a==="pin")await pinMany([["person",id]]);return}
      if(row.classList.contains("tgrow")){const id=row.dataset.tid,sel={open:"[data-act=tgopen]",rename:"[data-act=tgrename]",more:".ac [data-act=imenu]"}[a];
        if(sel)act(row,sel);else if(a==="pin")await pinMany([["tag",id]]);return}
      if(row.classList.contains("cprow")){if(a==="open")row.click();else if(a==="process"){const g=(row.dataset.go||"").match(/^item:(.+)$/);if(g)await processNote(g[1]);else await processCapture(row.dataset.id)}return}
      const it=itemById(row.dataset.id);if(!it)return;
      if(a==="open"){act(row,"[data-act=edit]");return}
      if(a==="moveon"){if(!act(row,"[data-act=qmig]"))await rowAct([it],"move",addDays(today(),1));return}
      if(a==="more"){openRowMenu(it.id,x,y);return}
      const m={done:["done"],reopen:["reopen"],today:["move",today()],tomorrow:["move",addDays(today(),1)],nextweek:["move",addDays(weekStart(today()),7)],pickday:["day"],
        star:[it.star?"unstar":"star"],next:["list","next"],waiting:["list","waiting"],someday:["list","someday"],tag:["tag"],pin:["pin"],drop:["drop"],archive:["archive"]}[a];
      if(m)await rowAct([it],m[0],m[1],x,y)}};
  /* a tap on an Inbox row (not on a control) shows or hides its quick fields */
  document.addEventListener("click",e=>{if(!window.matchMedia("(max-width:700px)").matches)return;const row=e.target.closest&&e.target.closest("#content .it.prow");
    if(!row||e.target.closest("button,select,input,a,[data-act],.menu"))return;S.pOpen=S.pOpen===row.dataset.pid?null:row.dataset.pid;
    document.querySelectorAll("#content .it.prow.qopen").forEach(x=>{if(x!==row)x.classList.remove("qopen")});row.classList.toggle("qopen",S.pOpen===row.dataset.pid)});
})();
function paintBnav(){
  /* Phone tab bar (docs/DESIGN.md): Today, Tasks, New, Inbox, More. */
  const n=document.getElementById("bnav");if(!n)return;
  const pend=(S.props||[]).filter(p=>p.status==="pending").length;
  const v=S.view;
  const tabs=[["day:"+today(),"today","Today",["daily","month","year"].includes(v)],["list:tasks","tasks","Tasks",v==="list"&&S.arg==="tasks"],["cap","plus","New",false],["review","inbox","Inbox",v==="review",pend]];
  n.innerHTML=tabs.map(([h,i,l,a,c])=>h==="cap"?`<a href="#" class="capb" data-act="capture"><span class="i">${ic(i)}</span>${l}</a>`:`<a href="#${h}" class="${a?"on":""}"><span class="i">${ic(i)}</span>${c?`<span class="n">${c>99?"99+":c}</span>`:""}${l}</a>`).join("")+`<a href="#more" class="${v==="more"?"on":""}"><span class="i">${ic("menu")}</span>More</a>`;
}
document.addEventListener("click",e=>{
  const m=document.getElementById("mmenu");
  const t=e.target.closest("[data-act=mmore],[data-act=mctl],[data-mside]");
  if(t&&t.dataset.act==="mmore"){e.preventDefault();e.stopPropagation();if(m&&m.classList.contains("open"))m.classList.remove("open");else{paintTop0();const m2=document.getElementById("mmenu");if(m2)m2.classList.add("open")}return}
  {const sm=document.getElementById("smenu");if(sm&&sm.classList.contains("open")&&!e.target.closest("[data-act=smenu]")){S.smenuOpen=false;setTimeout(()=>sm.classList.remove("open"),0)}}
  if(e.target.closest("#smenu"))setTimeout(closeDrawer,0);
  if(!e.target.closest("[data-act=imenu]"))document.querySelectorAll(".imenu.open").forEach(x=>setTimeout(()=>x.classList.remove("open"),0));
  if(m&&m.classList.contains("open")&&!e.target.closest("[data-act=mmore]"))setTimeout(()=>m.classList.remove("open"),0);
  if(t&&t.dataset.act==="mctl"){e.preventDefault();e.stopPropagation();S.mctl=!S.mctl;paintContent();return}
  if(t&&t.dataset.mside){e.preventDefault();e.stopPropagation();document.getElementById("side").classList.toggle("open");return}
  if(window.matchMedia("(max-width:700px)").matches){const sd=document.getElementById("side");if(sd.classList.contains("open")&&!e.target.closest("#side"))sd.classList.remove("open");}
},true);
(function(){
  /* Every control panel (docs/DESIGN.md: filters behind a button): search, Filter (n), View; rows open on demand;
     active filters show as removable chips. Open state is kept per list in S.copen. */
  S.copen=S.copen||{};
  const fix=()=>{document.querySelectorAll("#content .ctlp").forEach(p=>{
    if(p.querySelector(":scope>.ctlh"))return;
    const vk=p.dataset.vk||"x",st=S.copen[vk]||{};
    let fr=null,vr=null;
    p.querySelectorAll(":scope>.ctlr").forEach(r=>{const l=((r.querySelector(".ctll")||{}).textContent||"").trim().toLowerCase();
      if(l==="filter"){r.classList.add("fx");fr=r}else if(l==="rules"){r.classList.add("rx")}else if(l==="view"){r.classList.add("cv");vr=r}else r.classList.add("cshow");r.classList.toggle("cswp",l==="sweeps")});
    const head=document.createElement("div");head.className="ctlh";
    const q=fr&&fr.querySelector('input[data-act="fq"],input[data-q]');if(q){q.classList.add("ctlq");q.setAttribute("aria-label","Search this list");head.appendChild(q)}
    const sp=document.createElement("span");sp.className="sp";head.appendChild(sp);
    const fields=fr?[...fr.querySelectorAll("select.pillsel,input.pillsel")]:[];
    const on=fields.filter(x=>x.value),rules=[...p.querySelectorAll(".advrow")].filter(r=>{const v=r.querySelector('[data-act="advv"]');return!v||v.value.trim()!==""});
    /* Select sits beside Filter and View on the page's main list (its twin is More › Select …) */
    const selAct=S.view==="colls"&&vk==="colls"?"cselect":S.view==="people"&&vk==="people"?"pselect":S.view==="tags"&&vk==="tags"?"tgselect":tselOk()&&S.view!=="daily"&&vk===(S.view==="list"?"list-"+S.arg:S.view+S.arg)?"tselect":null;
    if(selAct){const on=selAct==="cselect"?cselOn():selAct==="pselect"?pselOn():selAct==="tgselect"?tgselOn():tselOn(),b=document.createElement("button");b.className="tbtn"+(on?" on":"");b.dataset.act=selAct;b.setAttribute("aria-pressed",String(on));b.title=on?"Stop selecting":"Select several to act on them together";b.setAttribute("aria-label","Select");b.innerHTML=`${ic("selbox")}<span>Select</span>`;head.appendChild(b)}
    if(fr){const b=document.createElement("button");b.className="tbtn"+(st.f?" on":"");b.dataset.act="ctlf";b.setAttribute("aria-expanded",String(!!st.f));b.setAttribute("aria-label","Filter");b.title="Filter";b.innerHTML=`${ic("filter")}<span>Filter${on.length+rules.length?" · "+(on.length+rules.length):""}</span>`;head.appendChild(b)}
    if(vr){const b=document.createElement("button");b.className="tbtn"+(st.v?" on":"");b.dataset.act="ctlv";b.setAttribute("aria-expanded",String(!!st.v));b.setAttribute("aria-label","View");b.title="View";b.innerHTML=`${ic("viewopts")}<span>View</span>`;head.appendChild(b)}
    p.insertBefore(head,p.querySelector(":scope>.ctlr:not(.cshow)"));
    if(on.length||rules.length){const chips=document.createElement("div");chips.className="ctlchips";
      rules.forEach(r=>{const c=document.createElement("span");c.className="chip";c.innerHTML=`${esc(r.dataset.sum||"Rule")}<button class="lnk" aria-label="Remove this rule">×</button>`;
        c.querySelector("button").addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();const b=r.querySelector('[data-act="advdel"]');if(b)b.click()});chips.appendChild(c)});
      on.forEach(x=>{const lab=x.tagName==="SELECT"?(x.options[0]&&x.options[0].text)||x.dataset.f:(x.placeholder||"").replace(/…$/,"");const c=document.createElement("span");c.className="chip";c.innerHTML=`${esc(lab)}: <b>${esc(x.dataset.f==="sphere"?sphName(x.value):x.value)}</b><button class="lnk" aria-label="Remove ${esc(lab)} filter">×</button>`;
        c.querySelector("button").addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();x.value="";x.dispatchEvent(new Event("change",{bubbles:true}))});chips.appendChild(c)});
      head.after(chips)}
    p.classList.toggle("fopen",!!st.f);p.classList.toggle("vopen",!!st.v);
  })};
  const c=document.getElementById("content");new MutationObserver(fix).observe(c,{childList:true});
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-act="ctlf"],[data-act="ctlv"]');if(!b)return;e.preventDefault();e.stopPropagation();
    const p=b.closest(".ctlp"),vk=p.dataset.vk||"x",st=S.copen[vk]=S.copen[vk]||{},k=b.dataset.act==="ctlf"?"f":"v";st[k]=!st[k];
    p.classList.toggle(k==="f"?"fopen":"vopen",st[k]);b.classList.toggle("on",st[k]);b.setAttribute("aria-expanded",String(st[k]))},true);
})();
/* the app's functions, for the assistant's commands (src/commands.ts) */
window.tabulaBridge={S,V:()=>V(),isOpen:i=>isOpen(i),listOf:i=>listOf(i),tday,today,itemById,matches,carriedN,sphName,shortDate,inboxNew:()=>inboxNew(),
  saveItem,save,del,upsertLocal,render,completeTask,reopenTask,migrate,setList,acceptProp,rejectProp,archiveItem,formatLight,runSweep,uid,linkItems,mergeProposal,mergeTasksInto,mergeProposalItems,mergeItemsInto,mergeColls,tagCat,tagsOf:tagsOfIt,tagMove,tagCreate,imgInh,imgLinks,
  get SPHERES(){return SPHERES},DEFAULT_SPHERE,readDocument,aiDocument,processNote,lensOpen,lensFields,
  openCapture:o=>{o=o||{};openNew(o.kind&&o.kind!=="auto"?o.kind:undefined);const t=g("cap_t");if(t&&o.text){t.value=o.text;t.dispatchEvent(new Event("input",{bubbles:true}))}if(o.listen){const m=g("cap_m");if(m)setTimeout(()=>m.click(),150)}}};
/* once, on an iPhone or iPad in Safari (not installed): how to install the app to the home screen */
setTimeout(()=>{try{const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),inst=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
  if(!ios||inst||localStorage.getItem("bj_installtip"))return;localStorage.setItem("bj_installtip","1");
  toast("Tip: install Second Thoughts on your home screen. Tap Share, then Add to Home Screen. It opens full screen, without Safari's bars.",12000)}catch(_){}},25000);
async function boot(){
  route();
  const use=async n=>{try{return await window.claude.use(n)}catch(e){return null}};
  S.db=await use("db");
  if(!S.db){S.loadErr="The database isn't available here. Reload, or sign in again.";render();return}
  [S.sample,S.mcp,S.dl,S.dict,S.assets,S.trash,S.asst]=await Promise.all([use("sample"),use("mcp"),use("downloads"),use("dictation"),use("assets"),use("trash"),use("assistant")]);
  if(S.trash)setTimeout(()=>S.trash.purgeOlder(30).catch(()=>{}),20000);
  subscribe();subscribeDrafts();
}
boot();
