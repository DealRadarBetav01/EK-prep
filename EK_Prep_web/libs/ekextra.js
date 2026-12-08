/* EK Prep extras: area briefing pack + prayer times in flight. Loaded after the main app script. */
(function(){
var st=document.createElement("style");st.textContent="\n#prayBanner{position:sticky;top:env(safe-area-inset-top,0px);z-index:20;display:flex;gap:10px;align-items:center;flex-wrap:wrap;\n  background:var(--accent);color:var(--accent-ink);padding:10px 14px;border-radius:10px;margin:8px 0;font:600 1rem var(--f-body)}\n#prayBanner button{font:600 .9rem var(--f-body);border:0;border-radius:8px;padding:6px 12px;background:var(--sheet);color:var(--ink);cursor:pointer}\n.pr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:10px 0}\n.pr-card{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--sheet);min-width:0}\n.pr-card h4{margin:0 0 6px;font:600 .8rem var(--f-body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}\n.pr-big{font:700 2rem var(--f-display);letter-spacing:.02em;color:var(--ink);line-height:1.1}\n.pr-sub{color:var(--muted);font-size:.9rem;margin-top:4px}\n.pr-dial{display:flex;gap:14px;align-items:center}\n.pr-dial svg{flex:0 0 auto}\n.pr-tbl{overflow-x:auto}\n.pr-tbl table{border-collapse:collapse;width:100%;font-size:.92rem}\n.pr-tbl th,.pr-tbl td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;white-space:nowrap}\n.pr-tbl th{font:600 .75rem var(--f-body);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}\n.pr-tbl tr.now td{background:var(--chip);font-weight:600}\n.pr-tbl td.inflt{color:var(--cyan);font-weight:600}\n.pr-set{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:end}\n.pr-set label{display:flex;flex-direction:column;gap:3px;font-size:.82rem;color:var(--muted)}\n.pr-set select,.pr-set input{font:1rem var(--f-body);padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--sheet);color:var(--ink)}\n.pr-how{line-height:1.5;max-width:70ch}\n.pr-how li{margin:3px 0}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<div id=\"prayBanner\" hidden><span id=\"prayBannerTxt\"></span><button id=\"prayBannerOk\" type=\"button\">OK</button><button id=\"prayBannerGo\" type=\"button\">Apri</button></div>\n\n<section class=\"sheet\" id=\"pane-pray\" hidden>\n  <h2 style=\"font-family:var(--f-display);letter-spacing:.04em;margin:.2em 0\">Preghiera in volo</h2>\n  <p class=\"note\" style=\"margin-top:0\">Orari calcolati per la posizione dell'aereo: GPS dell'iPad se disponibile, altrimenti la posizione stimata lungo la rotta dell'OFP caricato. A quota l'orizzonte si abbassa, quindi alba e tramonto arrivano prima o dopo rispetto al suolo; il calcolo ne tiene conto. \u00c8 un ausilio: in caso di dubbio chiedi al tuo riferimento religioso.</p>\n\n  <div class=\"pr-set\">\n    <label>Metodo<select id=\"prMethod\">\n      <option value=\"uq\">Umm al-Qura (Fajr 18,5\u00b0, Isha +90 min)</option>\n      <option value=\"uae\">UAE Awqaf (18,2\u00b0 / 18,2\u00b0)</option>\n      <option value=\"mwl\">Muslim World League (18\u00b0 / 17\u00b0)</option>\n      <option value=\"egy\">Egitto (19,5\u00b0 / 17,5\u00b0)</option>\n      <option value=\"isna\">ISNA (15\u00b0 / 15\u00b0)</option>\n    </select></label>\n    <label>Asr<select id=\"prAsr\"><option value=\"1\">Standard (Shafi'i, Maliki, Hanbali)</option><option value=\"2\">Hanafi</option></select></label>\n    <label>Posizione<select id=\"prSrc\"><option value=\"auto\">Automatica (GPS, poi OFP)</option><option value=\"ofp\">Solo rotta OFP</option><option value=\"gps\">Solo GPS</option></select></label>\n    <label>Decollo effettivo (UTC)<input id=\"prTO\" type=\"text\" inputmode=\"numeric\" placeholder=\"hh:mm\" style=\"width:6em\"></label>\n    <label>Preavviso (min)<input id=\"prLead\" type=\"number\" min=\"0\" max=\"60\" value=\"10\" style=\"width:5em\"></label>\n  </div>\n  <div style=\"display:flex;flex-wrap:wrap;gap:8px;margin:12px 0\">\n    <button class=\"btn\" id=\"prAlert\" type=\"button\">Attiva allerta</button>\n    <button class=\"btn\" id=\"prIcs\" type=\"button\">Calendario con allarmi (.ics)</button>\n    <button class=\"btn\" id=\"prGps\" type=\"button\">Usa GPS</button>\n  </div>\n  <p class=\"note\" id=\"prStatus\"></p>\n\n  <div class=\"pr-grid\">\n    <div class=\"pr-card\"><h4>Prossima preghiera</h4><div class=\"pr-big\" id=\"prNext\">\u2014</div><div class=\"pr-sub\" id=\"prNextSub\"></div></div>\n    <div class=\"pr-card\"><h4>Qibla</h4><div class=\"pr-dial\"><svg id=\"prDial\" width=\"120\" height=\"120\" viewBox=\"-60 -60 120 120\" aria-label=\"Direzione della qibla rispetto all'aereo\"></svg><div><div class=\"pr-big\" id=\"prQib\">\u2014</div><div class=\"pr-sub\" id=\"prQibSub\"></div></div></div></div>\n    <div class=\"pr-card\"><h4>Posizione</h4><div class=\"pr-big\" id=\"prPos\" style=\"font-size:1.4rem\">\u2014</div><div class=\"pr-sub\" id=\"prPosSub\"></div></div>\n  </div>\n\n  <h3 style=\"font-family:var(--f-display);letter-spacing:.04em\">Orari per questo volo</h3>\n  <div class=\"pr-tbl\" id=\"prTable\"><p class=\"note\">Carica un OFP nella scheda Briefing per vedere le preghiere lungo la rotta.</p></div>\n\n  <h3 style=\"font-family:var(--f-display);letter-spacing:.04em\">Come pregare a bordo</h3>\n  <ul class=\"pr-how\">\n    <li><b>Direzione:</b> la freccia indica la qibla rispetto al muso dell'aereo (ore 12 = avanti). Orientati all'inizio se puoi; se non \u00e8 possibile, la maggioranza dei giuristi ammette la direzione possibile.</li>\n    <li><b>Posizione:</b> in piedi se lo spazio lo permette (galley, crew rest); altrimenti seduto, con inchino e prosternazione accennati col capo, pi\u00f9 bassa la prosternazione.</li>\n    <li><b>Abluzione:</b> wudu' in lavatory con poca acqua; se l'acqua non si pu\u00f2 usare, tayammum.</li>\n    <li><b>Viaggiatore:</b> la maggioranza ammette qasr (Dhuhr, Asr e Isha a 2 rak'a) e jam' (Dhuhr con Asr, Maghrib con Isha), nell'orario di una delle due.</li>\n    <li><b>In servizio:</b> pianifica la preghiera nel tuo turno di riposo o nei momenti tranquilli di crociera, mai durante fasi critiche, punti di ingresso oceanico o con un solo pilota ai comandi senza briefing.</li>\n  </ul>\n</section>";while(d.firstChild)document.body.appendChild(d.firstChild);
})();

/* EK Prep: area briefing pack — OM-C 12.3 area briefs, Lido RSI (part 2) and airport items (OM-C 12.2 table, Lido mentions, AOI) */
(function(){
"use strict";
const REG={NAM:{n:"North America",omc:"12.3.4",rsi:"2.4"},CAR:{n:"Caribbean / Mexico",omc:"12.3.4",rsi:"2.6"},SAM:{n:"South America",omc:"12.3.5",rsi:"2.5"},
  EUR:{n:"Europe",omc:"12.3.2",rsi:"2.1"},MID:{n:"Middle East",omc:"12.3.6",rsi:"2.7"},ASIA:{n:"Asia / Indian subcontinent",omc:"12.3.7",rsi:"2.7"},
  AFI:{n:"Africa / Indian Ocean",omc:"12.3.3",rsi:"2.8"},PAC:{n:"Pacific",omc:"12.3.8",rsi:"2.9"},NAT:{n:"North Atlantic",omc:"12.3.4.2",rsi:"2.3"}};
const NATFIR=/^(CZQX|EGGX|BIRD|BGGL|KZWY|LPPO|CZQM|TTZO|ENOB)$/;
function regOf(c){if(!c)return null;c=c.toUpperCase();
  if(/^(PH|PG|PK|PT|PW|PM)/.test(c))return "PAC";if(/^(K|C|PA|PF|PO|PP)/.test(c))return "NAM";if(/^(M|T)/.test(c))return "CAR";if(/^S/.test(c))return "SAM";
  if(/^(E|L|B|U)/.test(c))return "EUR";if(/^O/.test(c))return "MID";if(/^(V|Z|R|W)/.test(c))return "ASIA";if(/^(D|F|G|H)/.test(c))return "AFI";if(/^(Y|N|A)/.test(c))return "PAC";return null;}
const KEY=/\b(must|shall|not (?:be )?permitted|prohibited|required|mandatory|do not|never|only|not authori[sz]ed|ensure|expect|report|contact|decline|not accept)\b/i;
const sents=t=>String(t||"").replace(/\|/g," ").replace(/-{3,}/g," ").replace(/\s+/g," ").split(/(?<=[.!?])\s+(?=[A-Z(•-])/).map(s=>s.trim()).filter(s=>s.length>30&&s.length<420);
async function tx(id){try{return await text(id);}catch(e){return "";}}
function secs(prefix){return KB.index.sections.filter(s=>s.i===prefix||s.i.startsWith(prefix+".")||s.i.startsWith(prefix+"~"));}
async function pack(src){
  if(typeof KB==="undefined"||!KB.ready)return null;
  const t=src||(typeof OFP!=="undefined"&&OFP&&OFP.text)||"";const m=window.RouteMap?RouteMap.parse(t):{};
  const R=typeof parseOffline==="function"?(()=>{try{return parseOffline(t);}catch(e){return {};}})():{};
  const dep=R.dep||m.dep,dest=R.dest||m.dest,alt=[...new Set([...(m.altn||[]),...(m.edtoAlts||[])])].filter(a=>a!==dep&&a!==dest);
  const firs=(m.firs||[]).map(f=>f.code);
  const regs=[];const add=k=>{if(k&&!regs.includes(k))regs.push(k);};
  add(regOf(dest));add(regOf(dep));firs.forEach(f=>NATFIR.test(f)?add("NAT"):add(regOf(f)));alt.forEach(a=>add(regOf(a)));
  const out={dep,dest,alt,regions:[],apts:[]};
  for(const k of regs){const r=REG[k];if(!r)continue;
    let om=secs("omc:"+r.omc);if(k==="NAM")om=om.filter(s=>!s.i.startsWith("omc:12.3.4.2"));
    const omx=[];for(const s of om){const x=await tx(s.i);const ks=sents(x).filter(y=>KEY.test(y));omx.push({s,x,ks});}
    omx.sort((a,b)=>b.ks.length-a.ks.length);
    const codes=[dep,dest,...alt].filter(Boolean),re=new RegExp("\\b("+codes.join("|")+")\\b");
    const rs=secs("lido:"+r.rsi).filter(s=>s.n>120);const rsx=[];
    for(const s of rs){const hitT=/(communicat|contingen|radio failure|speed|altimet|cpdlc|data ?link|special procedure|arrival|holding|reporting|transponder|gnss|rvsm|clearance|flight plan|weather deviation|offset)/i.test(s.t);
      if(!hitT&&rsx.length>40)continue;const x=hitT||rsx.length<60?await tx(s.i):"";const hitA=re.test(x);if(hitT||hitA)rsx.push({s,x,hitA,ks:sents(x).filter(y=>KEY.test(y)||re.test(y))});}
    const pen=o=>/VOLMET|ATIS|Frequenc/i.test(o.s.t)?1:0;rsx.sort((a,b)=>(pen(a)-pen(b))||(b.hitA-a.hitA)||(b.ks.length-a.ks.length));
    out.regions.push({k,name:r.n,omcRoot:r.omc,rsiRoot:r.rsi,omc:omx,rsi:rsx.slice(0,12)});}
  // airports: OM-C 12.2 table row + Lido mentions
  const tbl=KB.index.sections.filter(s=>/^omc:12\.2\.5\./.test(s.i));
  for(const a of [dest,dep,...alt].filter(Boolean)){const row={code:a,cls:"",remark:"",region:"",cat:"",mentions:[],tblId:""};
    for(const s of tbl){const x=await tx(s.i);const L=x.split("\n").find(l=>l.startsWith("| "+a+" |"));if(L){const c=L.split("|").map(z=>z.trim());row.cls=c[5];row.region=c[11];row.cat=c[12];row.remark=c[13]||"";row.tblId=s.i;break;}}
    const re=new RegExp("\\b"+a+"\\b");
    for(const s of KB.index.sections.filter(s=>s.d==="lido"&&/^lido:[23]\./.test(s.i))){if(row.mentions.length>=6)break;const x=await tx(s.i);if(!re.test(x))continue;
      const ss=sents(x).filter(y=>re.test(y)).slice(0,2);if(ss.length)row.mentions.push({s,ss});}
    out.apts.push(row);}
  return out;}
window.EKArea={pack,regOf,
  async excerpts(budget){const p=await pack();if(!p)return [];const L=[];let used=0;
    const push=(s,t)=>{if(!t||used>budget)return;t=t.slice(0,Math.min(3500,budget-used));used+=t.length+120;L.push({s,t});};
    for(const a of p.apts)if(a.tblId)push(KB.index.sections.find(z=>z.i===a.tblId),`AERODROME ${a.code}: A350 classification ${a.cls||"?"}, region ${a.region||"?"}, airfield category ${a.cat||"?"}. ${a.remark}`);
    for(const r of p.regions){for(const o of r.omc.slice(0,8))push(o.s,o.x);for(const o of r.rsi.slice(0,6))push(o.s,o.ks.length?o.ks.slice(0,12).join(" "):o.x);}
    for(const a of p.apts)for(const mm of a.mentions)push(mm.s,mm.ss.join(" "));
    return L;},
  async html(){const p=await pack();if(!p)return "";const e=s=>typeof esc==="function"?esc(s):String(s);const lk=s=>`<button class="idlink" data-open="${e(s.i)}">${e(s.t.replace(/^[\d.~]+\s*/,"").slice(0,48))}</button>`;
    let h=`<h2>3b. Area briefing (OM-C 12.3 · Lido RSI · AOI)</h2><p class="note">Rules of the areas of this flight, picked by rule from OM-C chapter 12.3 and the Lido Regional Supplementary Information; the full text is behind each link. The Lido AOI pages of the airports are not in the library: check them in Lido mPilot.</p>`;
    if(p.apts.length)h+=`<div class="tbl"><table><thead><tr><th>Airport</th><th>A350 class</th><th>Region</th><th>Category</th><th>Remarks / Lido</th></tr></thead><tbody>`+p.apts.map(a=>`<tr><td><b>${e(a.code)}</b>${a===p.apts[0]?" (DEST)":a.code===p.dep?" (DEP)":""}</td><td>${e(a.cls||"—")}</td><td>${e(a.region||"—")}</td><td>${e(a.cat||"—")}</td><td>${e(a.remark||"")}${a.mentions.map(m=>" · "+lk(m.s)).join("")} · AOI: mPilot</td></tr>`).join("")+`</tbody></table></div>`;
    for(const r of p.regions){const ks=[],seenK=new Set();r.omc.forEach(o=>o.ks.slice(0,3).forEach(y=>{if(ks.length<10&&!seenK.has(y)){seenK.add(y);ks.push({y,s:o.s});}}));
      h+=`<h3>${e(r.name)}</h3><p class="note">OM-C ${e(r.omcRoot)}: ${r.omc.slice(0,8).map(o=>lk(o.s)).join(" · ")}</p>`+(ks.length?`<ul>${ks.map(k=>`<li>${e(k.y)} <span class="note">(${e(k.s.t.split(" ")[0])})</span></li>`).join("")}</ul>`:"")+
      (r.rsi.length?`<p class="note">Lido RSI ${e(r.rsiRoot)}: ${r.rsi.slice(0,8).map(o=>lk(o.s)).join(" · ")}</p>`:"");}
    return h;}};
})();


(function(){
"use strict";
const D=Math.PI/180, KAABA={lat:21.4225,lon:39.8262};
const METHODS={uq:{fajr:18.5,ishaMin:90},uae:{fajr:18.2,isha:18.2},mwl:{fajr:18,isha:17},egy:{fajr:19.5,isha:17.5},isna:{fajr:15,isha:15}};
const NAMES={fajr:"Fajr",sunrise:"Alba (fine Fajr)",dhuhr:"Dhuhr",asr:"Asr",maghrib:"Maghrib",isha:"Isha"};
const PRAY=["fajr","dhuhr","asr","maghrib","isha"];
const LS={get(k,d){try{const v=localStorage.getItem("ekprep-pray-"+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem("ekprep-pray-"+k,JSON.stringify(v));}catch(e){}}};
const $p=id=>document.getElementById(id);

/* ---------- astronomy ---------- */
function sunPos(ms,lat,lon){const n=ms/864e5+2440587.5-2451545.0,L=(280.460+0.9856474*n)%360,g=(357.528+0.9856003*n)*D;
  const lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*D,eps=(23.439-4e-7*n)*D;
  const ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)),dec=Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst=(280.46061837+360.98564736629*n)%360;let H=((gmst+lon)*D-ra)/D;H=((H%360)+540)%360-180;
  const la=lat*D,alt=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H*D))/D;return {alt,H,dec:dec/D};}
const dip=ft=>2.076*Math.sqrt(Math.max(0,(ft||0)*0.3048))/60;
const asrAlt=(lat,dec,f)=>Math.atan(1/(f+Math.tan(Math.abs(lat-dec)*D)))/D;
function brg(a,b){const p1=a.lat*D,p2=b.lat*D,dl=(b.lon-a.lon)*D;return (Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/D+360)%360;}
function gcd(a,b){const p1=a.lat*D,p2=b.lat*D,h=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin((b.lon-a.lon)*D/2)**2;return 2*3440.065*Math.asin(Math.min(1,Math.sqrt(h)));}
function gci(a,b,f){const d=gcd(a,b)/3440.065;if(d<1e-9)return {lat:a.lat,lon:a.lon};const p1=a.lat*D,l1=a.lon*D,p2=b.lat*D,l2=b.lon*D,A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d);
  const x=A*Math.cos(p1)*Math.cos(l1)+B*Math.cos(p2)*Math.cos(l2),y=A*Math.cos(p1)*Math.sin(l1)+B*Math.cos(p2)*Math.sin(l2),z=A*Math.sin(p1)+B*Math.sin(p2);
  return {lat:Math.atan2(z,Math.hypot(x,y))/D,lon:Math.atan2(y,x)/D};}

function events(pos,t0,t1,o){const out=[];let prev=null;
  const f=t=>{const p=pos(t),s=sunPos(t,p.lat,p.lon),h=-0.833-dip(p.ft);
    return {t,p,fa:s.alt+o.fajr,ss:s.alt-h,is:o.isha?s.alt+o.isha:1,as:s.alt-asrAlt(p.lat,s.dec,o.asr),H:s.H};};
  const ref=(a,b,k)=>{let lo=a.t,hi=b.t;for(let i=0;i<18;i++){const m=(lo+hi)/2;if((k(f(m))>0)===(k(a)>0))lo=m;else hi=m;}const v=f((lo+hi)/2);return {t:v.t,p:v.p};};
  for(let t=t0;t<=t1;t+=60000){const c=f(t);
    if(prev){
      if(prev.fa<0&&c.fa>=0)out.push({k:"fajr",...ref(prev,c,v=>v.fa)});
      if(prev.ss<0&&c.ss>=0)out.push({k:"sunrise",...ref(prev,c,v=>v.ss)});
      if(prev.H<0&&c.H>=0&&c.H-prev.H<90)out.push({k:"dhuhr",...ref(prev,c,v=>v.H)});
      if(c.H>0&&prev.as>0&&c.as<=0)out.push({k:"asr",...ref(prev,c,v=>v.as)});
      if(prev.ss>0&&c.ss<=0){const e={k:"maghrib",...ref(prev,c,v=>v.ss)};out.push(e);
        if(o.ishaMin){const ti=e.t+o.ishaMin*6e4;out.push({k:"isha",t:ti,p:pos(ti)});}}
      if(o.isha&&prev.is>0&&c.is<=0)out.push({k:"isha",...ref(prev,c,v=>v.is)});
    }prev=c;}
  return out.sort((a,b)=>a.t-b.t);}
function prevPrayer(pos,t,o){ // which prayer is in force at t (scan back up to 26 h)
  const ev=events(pos,t-26*36e5,t,o).filter(e=>e.k!=="sunrise"||true);return ev.length?ev[ev.length-1]:null;}

/* ---------- flight from OFP ---------- */
function geoApts(){const base=(window.EKGEO||"");if(window.__prGeo)return Promise.resolve(window.__prGeo);
  return fetch(base+"geo.json").then(r=>r.ok?r.json():{}).then(j=>(window.__prGeo=(j&&j.apts)||{})).catch(()=>({}));}
const MON={JAN:0,FEB:1,MAR:2,APR:3,MAY:4,JUN:5,JUL:6,AUG:7,SEP:8,OCT:9,NOV:10,DEC:11};
async function flight(){
  if(typeof OFP==="undefined"||!OFP||!OFP.text)return null;const t=OFP.text;
  const R=typeof parseOffline==="function"?(()=>{try{return parseOffline(t);}catch(e){return {};}})():{};
  const m=window.RouteMap?RouteMap.parse(t):{route:[]};
  const dep=R.dep||m.dep,dest=R.dest||m.dest,apts=await geoApts(),A=Object.assign({},apts,OFP.apt||{});
  const ll=c=>A[c]?{lat:A[c][0],lon:A[c][1]}:null;
  const W=[];if(ll(dep))W.push(ll(dep));(m.route||[]).forEach(p=>{if(isFinite(p.lat)&&isFinite(p.lon))W.push({lat:p.lat,lon:p.lon});});if(ll(dest))W.push(ll(dest));
  if(W.length<2)return null;
  const hm=s=>{const x=/^(\d{2}):?(\d{2})$/.exec(s||"");return x?(+x[1])*60+(+x[2]):NaN;};
  // date: OFP header (e.g. 10DEC); else today UTC
  const now=new Date();let y=now.getUTCFullYear(),mo=now.getUTCMonth(),d=now.getUTCDate();
  const dm=/^(\d{2})([A-Z]{3})$/.exec(R.date||"");if(dm&&MON[dm[2]]!=null){d=+dm[1];mo=MON[dm[2]];if(mo<now.getUTCMonth()-6)y++;if(mo>now.getUTCMonth()+6)y--;}
  const std=hm(R.std),et=hm(R.et);if(!isFinite(std)||!isFinite(et))return {W,dep,dest,R,noTimes:true};
  const offb=Date.UTC(y,mo,d,0,std);const toMan=hm($p("prTO").value);
  let to=offb+20*6e4;if(isFinite(toMan)){to=Date.UTC(y,mo,d,0,toMan);if(to<offb-6*36e5)to+=864e5;}
  const ldg=to+et*6e4;const fl=+(String(R.crz||"").match(/\d{3}/)||[370])[0]*100||37000;
  const seg=[];let tot=0;for(let i=1;i<W.length;i++){const s=gcd(W[i-1],W[i]);seg.push(s);tot+=s;}
  const pos=tt=>{const f=Math.max(0,Math.min(1,(tt-to)/(ldg-to)));let dist=f*tot,i=0;while(i<seg.length-1&&dist>seg[i]){dist-=seg[i];i++;}
    const fr=seg[i]?dist/seg[i]:0,p=gci(W[i],W[i+1],fr),q=gci(W[i],W[i+1],Math.min(1,fr+0.02));
    const ft=tt<=to||tt>=ldg?0:Math.min(fl,fl*Math.min((tt-to)/(25*6e4),(ldg-tt)/(30*6e4)));
    return {lat:p.lat,lon:p.lon,ft,trk:brg(p,q)};};
  return {W,dep,dest,R,offb,to,ldg,pos,fl};
}

/* ---------- state + render ---------- */
let FL=null,GPS=null,watchId=null,ALERT=LS.get("alert",false),lastFired=LS.get("fired",{}),audio=null;
function opts(){const m=METHODS[$p("prMethod").value]||METHODS.uq;return Object.assign({asr:+$p("prAsr").value||1},m);}
const z=t=>new Date(t).toISOString().slice(11,16)+"Z";
const dxb=t=>new Date(t+4*36e5).toISOString().slice(11,16);
const lt=(t,lon)=>{const o=Math.round(lon/15);const s=new Date(t+o*36e5).toISOString().slice(11,16);return s+" (UTC"+(o>=0?"+":"")+o+")";};
const fmtLL=p=>`${Math.abs(p.lat).toFixed(1)}°${p.lat>=0?"N":"S"} ${Math.abs(p.lon).toFixed(1)}°${p.lon>=0?"E":"W"}`;
const rel=(p,h)=>((brg(p,KAABA)-h)%360+540)%360-180;
const clock=r=>{let h=Math.round(((r+360)%360)/30)%12;return "ore "+(h||12);};
function current(t){ // {p, src}
  const src=$p("prSrc").value;
  if(src!=="ofp"&&GPS&&Date.now()-GPS.ts<5*6e4)return {p:GPS,src:"GPS"};
  if(src!=="gps"&&FL&&FL.pos)return {p:FL.pos(t),src:t<FL.to?"OFP (a terra, partenza)":t>FL.ldg?"OFP (a terra, arrivo)":"OFP (stimata)"};
  if(GPS)return {p:GPS,src:"GPS (vecchio)"};return null;}
function dial(r){const s=$p("prDial");if(!s)return;const a=(r==null?0:r)*D;
  s.innerHTML=`<circle r="54" fill="none" stroke="var(--line)" stroke-width="2"/>`+[0,90,180,270].map(k=>`<line x1="0" y1="-54" x2="0" y2="-46" stroke="var(--muted)" stroke-width="2" transform="rotate(${k})"/>`).join("")+
  `<path d="M0,-18 L4,-6 L16,2 L16,6 L4,2 L3,12 L8,16 L8,18 L0,16 L-8,18 L-8,16 L-3,12 L-4,2 L-16,6 L-16,2 L-4,-6 Z" fill="var(--navy)"/>`+
  (r==null?"":`<g transform="rotate(${r})"><line x1="0" y1="-20" x2="0" y2="-50" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/><path d="M0,-56 L-7,-44 L7,-44 Z" fill="var(--accent)"/></g>`);}
function evList(){if(!FL||!FL.pos)return [];return events(FL.pos,FL.offb-2*36e5,FL.ldg+2*36e5,opts());}
function render(){
  const now=Date.now(),c=current(now),o=opts();
  if(c){const p=c.p,s=sunPos(now,p.lat,p.lon);$p("prPos").textContent=fmtLL(p);
    $p("prPosSub").textContent=`${c.src}${p.ft?` · FL${Math.round(p.ft/100)}`:""} · sole ${s.alt.toFixed(0)}° · ora locale ≈ ${lt(now,p.lon)}`;
    const q=brg(p,KAABA),h=isFinite(p.trk)&&!/a terra/.test(c.src)?p.trk:null;
    if(h!=null){const r=rel(p,h);$p("prQib").textContent=clock(r);$p("prQibSub").textContent=`${Math.abs(r).toFixed(0)}° ${r<0?"a sinistra":"a destra"} della prua · QDM qibla ${q.toFixed(0)}° vero · rotta ${h.toFixed(0)}°`;dial(r);}
    else{$p("prQib").textContent=q.toFixed(0)+"°";$p("prQibSub").textContent="Rotta vera della qibla (prua non nota)";dial(null);}
    const pos=FL&&FL.pos&&!(c.src.startsWith("GPS"))?FL.pos:(()=>{const P={lat:p.lat,lon:p.lon,ft:p.ft||0};return ()=>P;})();
    const nx=events(pos,now,now+20*36e5,o).filter(e=>e.k!=="sunrise")[0],cur=prevPrayer(pos,now,o);
    if(nx){const mins=Math.round((nx.t-now)/6e4);$p("prNext").textContent=`${NAMES[nx.k]} ${z(nx.t)}`;
      $p("prNextSub").textContent=`tra ${Math.floor(mins/60)} h ${mins%60} min · Dubai ${dxb(nx.t)}`+(cur?` · ora in corso: ${NAMES[cur.k]}`:"");}
    else{$p("prNext").textContent="—";$p("prNextSub").textContent=cur?`In corso: ${NAMES[cur.k]}`:"";}
  }else{$p("prPos").textContent="—";$p("prPosSub").textContent="Nessuna posizione: carica un OFP o attiva il GPS.";dial(null);}
  // table
  const ev=evList();
  if(ev.length){let nowRow=-1;ev.forEach((e,i)=>{if(e.t<=now)nowRow=i;});
    $p("prTable").innerHTML=`<table><thead><tr><th>Preghiera</th><th>UTC</th><th>Dubai</th><th>Locale ≈</th><th>Posizione</th><th>Quota</th><th>Qibla</th><th>Fino a</th></tr></thead><tbody>`+
    ev.map((e,i)=>{const nxt=ev.slice(i+1).find(x=>x.k!==e.k);const fly=e.t>FL.to&&e.t<FL.ldg;const p=e.p;const r=isFinite(p.trk)&&fly?rel(p,p.trk):null;
      const where=e.t<=FL.to?(FL.dep||"DEP"):e.t>=FL.ldg?(FL.dest||"DEST"):fmtLL(p);
      return `<tr${i===nowRow?' class="now"':""}><td class="${fly?"inflt":""}">${NAMES[e.k]}${fly?" ✈":""}</td><td>${z(e.t)}</td><td>${dxb(e.t)}</td><td>${lt(e.t,p.lon)}</td><td>${where}</td><td>${p.ft?"FL"+Math.round(p.ft/100):"suolo"}</td><td>${r==null?"—":clock(r)+" ("+(r<0?"sx ":"dx ")+Math.abs(r).toFixed(0)+"°)"}</td><td>${nxt&&e.k!=="sunrise"?z(nxt.t):"—"}</td></tr>`;}).join("")+
    `</tbody></table><p class="note">Volo ${FL.R.flight||""} ${FL.dep}→${FL.dest} · decollo ${z(FL.to)}${$p("prTO").value?"":" (stimato: STD + 20 min)"} · atterraggio ${z(FL.ldg)} · rotta da OFP, FL${Math.round(FL.fl/100)}. ✈ = in volo. Locale ≈ = ora solare dal meridiano, non il fuso ufficiale.</p>`;}
  else if(FL&&FL.noTimes)$p("prTable").innerHTML=`<p class="note">OFP senza STD/ET leggibili: inserisci il decollo effettivo.</p>`;
  checkAlert(now,ev);
}
/* ---------- alerts ---------- */
function beep(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const t=audio.currentTime;[0,0.35,0.7].forEach((d,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=i===2?784:660;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(0.0001,t+d);g.gain.exponentialRampToValueAtTime(0.3,t+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d+0.3);o.start(t+d);o.stop(t+d+0.32);});}catch(e){}}
function notify(txt){$p("prayBannerTxt").textContent=txt;$p("prayBanner").hidden=false;beep();try{navigator.vibrate&&navigator.vibrate([300,150,300]);}catch(e){}
  try{if(window.Notification&&Notification.permission==="granted"){if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification("EK Prep · Preghiera",{body:txt,tag:"ekpray"}));else new Notification("EK Prep · Preghiera",{body:txt});}}catch(e){}}
function checkAlert(now,ev){if(!ALERT)return;const lead=(+$p("prLead").value||0)*6e4;
  let list=ev;if(!list.length){const c=current(now);if(!c)return;const P={lat:c.p.lat,lon:c.p.lon,ft:c.p.ft||0};list=events(()=>P,now-36e5,now+36e5,opts());}
  for(const e of list){if(e.k==="sunrise")continue;const key=e.k+"@"+Math.round(e.t/6e4);
    const c=current(e.t);const r=c&&isFinite(c.p.trk)?rel(c.p,c.p.trk):null;const q=r==null?"":` Qibla ${clock(r)}.`;
    if(lead&&now>=e.t-lead&&now<e.t&&!lastFired["pre"+key]){lastFired["pre"+key]=1;LS.set("fired",lastFired);notify(`${NAMES[e.k]} tra ${Math.round((e.t-now)/6e4)} min (${z(e.t)}).${q}`);}
    if(now>=e.t&&now<e.t+15*6e4&&!lastFired[key]){lastFired[key]=1;LS.set("fired",lastFired);notify(`È ora del ${NAMES[e.k]} (${z(e.t)}, Dubai ${dxb(e.t)}).${q}`);}}}
function ics(){const ev=evList().filter(e=>e.k!=="sunrise");if(!ev.length){$p("prStatus").textContent="Serve un OFP caricato per creare il calendario.";return;}
  const lead=+$p("prLead").value||0,st=t=>new Date(t).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//EK Prep//Preghiera//IT","CALSCALE:GREGORIAN"];
  ev.forEach((e,i)=>{const p=e.p,fly=e.t>FL.to&&e.t<FL.ldg,r=fly&&isFinite(p.trk)?rel(p,p.trk):null;
    L.push("BEGIN:VEVENT","UID:ekpray-"+st(e.t)+"-"+e.k+"@ekprep","DTSTAMP:"+st(Date.now()),"DTSTART:"+st(e.t),"DTEND:"+st(e.t+15*6e4),
      "SUMMARY:"+NAMES[e.k]+(fly?" ✈ "+(FL.R.flight||""):" "+(e.t<=FL.to?FL.dep:FL.dest)),
      "DESCRIPTION:"+(fly?"In volo "+fmtLL(p)+" FL"+Math.round(p.ft/100)+(r!=null?". Qibla "+clock(r)+" ("+(r<0?"sinistra ":"destra ")+Math.abs(r).toFixed(0)+"°)":""):"A terra")+". Dubai "+dxb(e.t)+".",
      "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+NAMES[e.k],"TRIGGER:PT0M","END:VALARM");
    if(lead)L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+NAMES[e.k]+" tra "+lead+" min","TRIGGER:-PT"+lead+"M","END:VALARM");
    L.push("END:VEVENT");});
  L.push("END:VCALENDAR");const txt=L.join("\r\n"),name=`Preghiere_${FL.R.flight||"volo"}_${FL.dep}-${FL.dest}.ics`;
  (async()=>{try{if(window.claude&&claude.use){const dl=await claude.use("downloads");if(dl){await dl.save({filename:name,data:new Blob([txt],{type:"text/calendar"})});return;}}}catch(e){}
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/calendar"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);})();
  $p("prStatus").textContent=`Calendario con ${ev.length} preghiere e allarmi creato: aprilo e aggiungilo al Calendario dell'iPad, così gli avvisi arrivano anche con l'app chiusa.`;}
function startGps(){if(!navigator.geolocation){$p("prStatus").textContent="GPS non disponibile su questo dispositivo.";return;}
  if(watchId!=null)return;$p("prStatus").textContent="Attendo il GPS… (gli iPad solo Wi-Fi non hanno GPS: in quel caso uso la rotta OFP)";
  let last=null;watchId=navigator.geolocation.watchPosition(ps=>{const c=ps.coords;let trk=isFinite(c.heading)&&c.heading!=null&&(c.speed||0)>20?c.heading:null;
      const p={lat:c.latitude,lon:c.longitude,ft:c.altitude?c.altitude/0.3048:0,ts:Date.now()};
      if(trk==null&&last&&gcd(last,p)>1)trk=brg(last,p);if(trk==null&&FL&&FL.pos){const q=FL.pos(Date.now());trk=q.trk;}
      p.trk=trk;if(!last||gcd(last,p)>1)last=p;GPS=p;$p("prStatus").textContent=`GPS attivo (±${Math.round(c.accuracy)} m).`;render();},
    err=>{$p("prStatus").textContent="GPS non disponibile ("+(err.message||err.code)+"): uso la rotta OFP.";watchId=null;},{enableHighAccuracy:true,maximumAge:30000,timeout:60000});}
async function refresh(){try{FL=await flight();}catch(e){FL=null;}render();}

/* ---------- tab wiring ---------- */
function showPray(){document.querySelectorAll("nav [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.id==="tab-pray")));
  document.querySelectorAll("section.sheet").forEach(s=>{s.hidden=s.id!=="pane-pray";});refresh();}
function wire(){const nav=document.querySelector("nav[role=tablist]");if(!nav||$p("tab-pray"))return;
  const b=document.createElement("button");b.setAttribute("role","tab");b.id="tab-pray";b.setAttribute("aria-selected","false");b.textContent="Preghiera";nav.appendChild(b);
  b.addEventListener("click",showPray);
  nav.querySelectorAll("[role=tab]").forEach(x=>{if(x!==b)x.addEventListener("click",()=>{b.setAttribute("aria-selected","false");$p("pane-pray").hidden=true;});});
  const pane=$p("pane-pray"),last=[...document.querySelectorAll("section.sheet")].filter(s=>s!==pane).pop();if(last&&last.parentNode)last.parentNode.insertBefore(pane,last.nextSibling);
  const ban=$p("prayBanner");nav.parentNode.insertBefore(ban,nav.nextSibling);
  $p("prMethod").value=LS.get("method","uq");$p("prAsr").value=LS.get("asr","1");$p("prSrc").value=LS.get("src","auto");$p("prLead").value=LS.get("lead",10);
  ["prMethod","prAsr","prSrc","prLead","prTO"].forEach(id=>$p(id).addEventListener("change",()=>{LS.set({prMethod:"method",prAsr:"asr",prSrc:"src",prLead:"lead",prTO:"to"}[id],$p(id).value);refresh();}));
  $p("prTO").value=LS.get("to","");
  const setA=()=>{$p("prAlert").textContent=ALERT?"Allerta attiva ✓ (tocca per spegnere)":"Attiva allerta";};setA();
  $p("prAlert").addEventListener("click",async()=>{ALERT=!ALERT;LS.set("alert",ALERT);setA();if(ALERT){beep();try{if(window.Notification&&Notification.permission==="default")await Notification.requestPermission();}catch(e){}
    try{navigator.wakeLock&&navigator.wakeLock.request("screen").catch(()=>{});}catch(e){}
    $p("prStatus").textContent="Allerta attiva: suono e banner mentre l'app è aperta. Per gli avvisi con app chiusa usa anche il calendario (.ics).";}render();});
  $p("prIcs").addEventListener("click",ics);$p("prGps").addEventListener("click",startGps);
  $p("prayBannerOk").addEventListener("click",()=>{$p("prayBanner").hidden=true;});$p("prayBannerGo").addEventListener("click",()=>{$p("prayBanner").hidden=true;showPray();});
  if(LS.get("src","auto")!=="ofp"&&navigator.geolocation&&navigator.permissions&&navigator.permissions.query){navigator.permissions.query({name:"geolocation"}).then(s=>{if(s.state==="granted")startGps();}).catch(()=>{});}
  setInterval(()=>{if(document.visibilityState!=="visible")return;if(!$p("pane-pray").hidden)render();else if(ALERT){const n=Date.now();if(!FL||!window.__prLastF||n-window.__prLastF>6e5){window.__prLastF=n;flight().then(f=>{FL=f;checkAlert(n,evList());}).catch(()=>{});}else checkAlert(n,evList());}},30000);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&ALERT)refresh();});
  refresh();
}
window.EKPray={events,sunPos,brg,flight,refresh,KAABA};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();

