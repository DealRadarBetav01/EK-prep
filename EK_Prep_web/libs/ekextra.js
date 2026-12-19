/* EK Prep extras: area briefing, prayer times, airport briefing, offline study. Loaded after the main app script. */
(function(){
/* ---- area.html ---- */
var st=document.createElement("style");st.textContent=".ugrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:start}.ugrid>div{min-width:0}.ugrid>div:has(table th:nth-child(5)){grid-column:1/-1}table.uconv td,table.uconv th{text-align:center;padding:2px 5px;font-variant-numeric:tabular-nums}table.uconv td.uk{font-weight:700}";document.head.appendChild(st);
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

/* ---- Units & conversions per country (Lido CRAR "Units of Measurement" + Lido 1.7.7 tables) ---- */
function countryOf(c){if(!c)return null;c=c.toUpperCase();let best=null,bl=0;for(const k of (KB.index.countries||[]))for(const p of k.prefixes||[])if(c.startsWith(p)&&p.length>bl){best=k;bl=p.length;}return best;}
const RVR=[[300,"75"],[600,"175"],[700,"200"],[1000,"300"],[1200,"350"],[1400,"450"],[1600,"500"],[1800,"550"],[2000,"600"],[2400,"700–750"],[3000,"900"],[4000,"1200"],[5000,"1500"],[6000,"1900"]];
const VIS=[["¼","400–500"],["½","550–800"],["⅝","900–1100"],["¾","1200–1300"],["⅞","1400"],["1","1500–1700"],["1¼","1900–2000"],["1½","2400"],["2","2800–3200"],["3","4400–4800"],["4","6000–6400"],["5","7600–8000"],["6+","9200+"]];
const CNE=[[600,"2000"],[1200,"3900"],[1800,"5900"],[2400,"7900"],[3000,"9800"],[3600,"11800"],[4200,"13800"],[4800,"15700"],[5400,"17700"],[6000,"19700"],[6600,"21700"],[7200,"23600"],[7800,"25600"],[8400,"27600"],[9200,"FL301"],[9800,"FL321"],[10400,"FL341"],[11000,"FL361"],[11600,"FL381"],[12200,"FL401"],[13100,"FL431"]];
const CNO=[[900,"3000"],[1500,"4900"],[2100,"6900"],[2700,"8900"],[3300,"10800"],[3900,"12800"],[4500,"14800"],[5100,"16700"],[5700,"18700"],[6300,"20700"],[6900,"22600"],[7500,"24600"],[8100,"26600"],[8900,"FL291"],[9500,"FL311"],[10100,"FL331"],[10700,"FL351"],[11300,"FL371"],[11900,"FL391"],[12500,"FL411"],[13700,"FL451"]];
async function unitsInfo(codes){const out=[],seen=new Set();
  for(const a of codes.filter(Boolean)){const k=countryOf(a);if(!k||seen.has(k.name))continue;seen.add(k.name);
    const sec=KB.index.sections.find(s=>s.i.startsWith(k.root+".")&&/Units of Measurement\s*$/i.test(s.t));const x=sec?await tx(sec.i):"";
    const f={inhg:/inch|inHG/i.test(x),mmhg:/mmHG|\bmm\b|millimet/i.test(x),ft:/\bRVR\b[^\n]*\|\s*[^|\n]*\bft\b/i.test(x)||/VIS[^\n]*RVR[^\n]*\bSM\b/i.test(x),
      sm:/\bSM\b|statute/i.test(x),alt_m:/(ALT|Altitude|ELEV|HGT|heights)[^\n|]*\|\s*m\b/i.test(x)||/heights?\s*\|\s*m\b/i.test(x),
      ms:/m\/s/.test(x),kmh:/km\/h/.test(x),degF:/°F/.test(x),lbs:/\blbs\b/i.test(x),
      china:/^(Z[BGHJLPSUWY])/.test(a.toUpperCase())};
    if(f.sm)f.ft=f.ft||/RVR[^\n]*\|\s*ft/i.test(x);
    out.push({code:a,name:k.name,sec,x,f,any:Object.entries(f).some(([n,v])=>v&&n!=="lbs")});}
  return out;}
function uHtml(u,e,lk){const f=u.f;let h=`<h3>${e(u.name)} (${e(u.code)})</h3>`;
  h+=`<p class="note">${u.sec?lk(u.sec):"Lido CRAR: no units table found"}${u.sec?" — "+e(u.x.replace(/^[^\n]*\n/,"").replace(/\|/g," ").replace(/-{3,}/g,"").replace(/\s+/g," ").trim().slice(0,260)):""}</p>`;
  if(!u.any)return h+`<p class="note">ICAO SI units: metres, hPa. No conversion needed.</p>`;
  const T=(hd,rows)=>`<div class="tbl"><table class="uconv"><thead><tr>${hd.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td${i===0?' class="uk"':""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const parts=[];
  if(f.ft||f.sm)parts.push(`<b>RVR ft → m</b> (Lido 1.7.7.1.3)`+T(["RVR ft","m"],RVR.map(r=>[r[0],r[1]])));
  if(f.sm)parts.push(`<b>Visibility SM → m</b> (Lido 1.7.7.1.3)`+T(["SM","m"],VIS));
  if(f.inhg){const rows=[];for(let b=29.0;b<=30.51;b+=0.5){const r=[b.toFixed(2)];for(let d=0;d<10;d++)r.push(Math.round((b+d*0.05)*33.8638));rows.push(r);}
    parts.push(`<b>QNH inHg → hPa</b> (Lido 1.7.7.9; 1 inHg = 33.86 hPa)`+T(["inHg","+.00","+.05","+.10","+.15","+.20","+.25","+.30","+.35","+.40","+.45"],rows));}
  if(f.mmhg){const rows=[];for(let b=720;b<=780;b+=10){const r=[b];for(let d=0;d<10;d++)r.push(Math.round((b+d)*1.33322));rows.push(r);}
    parts.push(`<b>QNH/QFE mmHg → hPa</b> (Lido 1.7.7.8; 1 mmHg = 1.333 hPa)`+T(["mmHg","+0","+1","+2","+3","+4","+5","+6","+7","+8","+9"],rows));}
  if(f.china){const n=Math.max(CNE.length,CNO.length),rows=[];for(let i=0;i<n;i++){const a=CNO[i]||["",""],b=CNE[i]||["",""];rows.push([a[0]?a[0]+" m":"",a[1],b[0]?b[0]+" m":"",b[1]]);}
    parts.push(`<b>China metric levels → fly in feet</b> (Lido 3.36.7.1: clearance in metres, fly the feet in the table; RVSM 8900–12500 m)`+T(["000–179° m","ft / FL","180–359° m","ft / FL"],rows));}
  else if(f.alt_m){const rows=[300,600,900,1200,1500,1800,2100,2400,3000,3600,4200,4800,6000].map(m=>[m,Math.round(m/0.3048)]);parts.push(`<b>Altitude m → ft</b>`+T(["m","ft"],rows));}
  if(f.ms||f.kmh){const rows=[5,10,15,20,25].map(v=>[v,Math.round(v*1.94384),Math.round(v*3.6)]);parts.push(`<b>Wind m/s → kt · km/h</b>`+T(["m/s","kt","km/h"],rows));}
  if(f.degF){const rows=[23,32,41,50,59,68,77,86,95,104,113].map(F=>[F,Math.round((F-32)*5/9)]);parts.push(`<b>Temperature °F → °C</b>`+T(["°F","°C"],rows));}
  if(f.lbs)parts.push(`<p class="note">Weights may be in lbs: 1 kg = 2.2046 lb · 1 lb = 0.4536 kg.</p>`);
  return h+`<div class="ugrid">${parts.map(p=>`<div>${p}</div>`).join("")}</div><p class="note">The metric values are the Lido equivalent values. Visibility (SM) is not RVR: convert met visibility to CMV per OM-A. Applicable minima: Lido chart, OM-A, CCI.</p>`;}
function uText(u){const f=u.f;let t=`UNITS ${u.name} (${u.code}): `+u.x.replace(/^[^\n]*\n/,"").replace(/\|/g," ").replace(/-{3,}/g,"").replace(/\s+/g," ").trim().slice(0,300)+".";
  if(f.ft||f.sm)t+=" RVR ft→m (Lido): "+RVR.map(r=>r[0]+"="+r[1]).join(", ")+".";
  if(f.sm)t+=" VIS SM→m: "+VIS.map(r=>r[0]+"="+r[1]).join(", ")+".";
  if(f.inhg)t+=" QNH inHg→hPa: 29.50=999, 29.70=1006, 29.92=1013, 30.00=1016, 30.10=1019, 30.20=1023, 30.30=1026.";
  if(f.mmhg)t+=" mmHg→hPa: 740=987, 750=1000, 760=1013, 770=1027.";
  if(f.china)t+=" China: clearance in metres, fly the feet in the Lido table (e.g. 8900m=FL291, 9800m=FL321, 10700m=FL351, 11600m=FL381, 12500m=FL411).";
  return t+" INCLUDE A UNIT CONVERSION TABLE FOR THIS COUNTRY IN THE BRIEFING.";}
window.EKArea={pack,regOf,unitsInfo,
  async excerpts(budget){const p=await pack();if(!p)return [];const L=[];let used=0;
    const push=(s,t)=>{if(!t||used>budget)return;t=t.slice(0,Math.min(3500,budget-used));used+=t.length+120;L.push({s,t});};
    try{for(const u of await unitsInfo([p.dest,p.dep,...p.alt]))if(u.any&&u.sec)push(u.sec,uText(u));}catch(_){}
    for(const a of p.apts)if(a.tblId)push(KB.index.sections.find(z=>z.i===a.tblId),`AERODROME ${a.code}: A350 classification ${a.cls||"?"}, region ${a.region||"?"}, airfield category ${a.cat||"?"}. ${a.remark}`);
    for(const r of p.regions){for(const o of r.omc.slice(0,8))push(o.s,o.x);for(const o of r.rsi.slice(0,6))push(o.s,o.ks.length?o.ks.slice(0,12).join(" "):o.x);}
    for(const a of p.apts.slice(0,1).concat(p.apts.filter(x=>x.code===p.dep))){for(const k of ["cci","aoi"]){const id="apt:"+a.code+"."+k;if(KB.byId.has(id)){const t=(await tx(id)).replace(/\s+\n/g,"\n");push(KB.byId.get(id),t.slice(0,k==="cci"?3000:3500));}}}
    for(const a of p.apts)for(const mm of a.mentions)push(mm.s,mm.ss.join(" "));
    return L;},
  async html(){const p=await pack();if(!p)return "";const e=s=>typeof esc==="function"?esc(s):String(s);const lk=s=>`<button class="idlink" data-open="${e(s.i)}">${e(s.t.replace(/^[\d.~]+\s*/,"").slice(0,48))}</button>`;
    let h=`<h2>3b. Area briefing (OM-C 12.3 · Lido RSI · AOI)</h2><p class="note">Rules of the areas of this flight, picked by rule from OM-C chapter 12.3 and the Lido Regional Supplementary Information; the full text is behind each link. Airport pages (Emirates CCI, Lido AOI, chart notes) are in the Aeroporto tab, offline.</p>`;
    if(p.apts.length)h+=`<div class="tbl"><table><thead><tr><th>Airport</th><th>A350 class</th><th>Region</th><th>Category</th><th>Remarks / Lido</th></tr></thead><tbody>`+p.apts.map(a=>`<tr><td><b>${e(a.code)}</b>${a===p.apts[0]?" (DEST)":a.code===p.dep?" (DEP)":""}</td><td>${e(a.cls||"—")}</td><td>${e(a.region||"—")}</td><td>${e(a.cat||"—")}</td><td>${e(a.remark||"")}${a.mentions.map(m=>" · "+lk(m.s)).join("")}${KB.byId.has("apt:"+a.code+".aoi")||KB.byId.has("apt:"+a.code+".cci")?` · <button class="idlink" data-aptopen="${e(a.code)}">AOI/CCI ${e(a.code)}</button>`:""}</td></tr>`).join("")+`</tbody></table></div>`;
    try{const us=await unitsInfo([p.dest,p.dep,...p.alt]);const nonSI=us.filter(u=>u.any);if(nonSI.length)h+=`<h2>3c. Units &amp; conversions</h2><p class="note">For the countries of this flight that do not use ICAO SI units (Lido CRAR "Units of Measurement").</p>`+nonSI.map(u=>uHtml(u,e,lk)).join("")+(us.length>nonSI.length?`<p class="note">SI units (no conversion): ${us.filter(u=>!u.any).map(u=>e(u.name)).join(", ")}.</p>`:"");}catch(_){}
    for(const r of p.regions){const ks=[],seenK=new Set();r.omc.forEach(o=>o.ks.slice(0,3).forEach(y=>{if(ks.length<10&&!seenK.has(y)){seenK.add(y);ks.push({y,s:o.s});}}));
      h+=`<h3>${e(r.name)}</h3><p class="note">OM-C ${e(r.omcRoot)}: ${r.omc.slice(0,8).map(o=>lk(o.s)).join(" · ")}</p>`+(ks.length?`<ul>${ks.map(k=>`<li>${e(k.y)} <span class="note">(${e(k.s.t.split(" ")[0])})</span></li>`).join("")}</ul>`:"")+
      (r.rsi.length?`<p class="note">Lido RSI ${e(r.rsiRoot)}: ${r.rsi.slice(0,8).map(o=>lk(o.s)).join(" · ")}</p>`:"");}
    return h;}};
})();
/* ---- module.html ---- */
var st=document.createElement("style");st.textContent="\n#prayBanner{position:sticky;top:env(safe-area-inset-top,0px);z-index:20;display:flex;gap:10px;align-items:center;flex-wrap:wrap;\n  background:var(--accent);color:var(--accent-ink);padding:10px 14px;border-radius:10px;margin:8px 0;font:600 1rem var(--f-body)}\n#prayBanner button{font:600 .9rem var(--f-body);border:0;border-radius:8px;padding:6px 12px;background:var(--sheet);color:var(--ink);cursor:pointer}\n.pr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:10px 0}\n.pr-card{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--sheet);min-width:0}\n.pr-card h4{margin:0 0 6px;font:600 .8rem var(--f-body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}\n.pr-big{font:700 2rem var(--f-display);letter-spacing:.02em;color:var(--ink);line-height:1.1}\n.pr-sub{color:var(--muted);font-size:.9rem;margin-top:4px}\n.pr-dial{display:flex;gap:14px;align-items:center}\n.pr-dial svg{flex:0 0 auto}\n.pr-tbl{overflow-x:auto}\n.pr-tbl table{border-collapse:collapse;width:100%;font-size:.92rem}\n.pr-tbl th,.pr-tbl td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;white-space:nowrap}\n.pr-tbl th{font:600 .75rem var(--f-body);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}\n.pr-tbl tr.now td{background:var(--chip);font-weight:600}\n.pr-tbl td.inflt{color:var(--cyan);font-weight:600}\n.pr-set{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:end}\n.pr-set label{display:flex;flex-direction:column;gap:3px;font-size:.82rem;color:var(--muted)}\n.pr-set select,.pr-set input{font:1rem var(--f-body);padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--sheet);color:var(--ink)}\n.pr-how{line-height:1.5;max-width:70ch}\n.pr-how li{margin:3px 0}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<div id=\"prayBanner\" hidden><span id=\"prayBannerTxt\"></span><button id=\"prayBannerOk\" type=\"button\">OK</button><button id=\"prayBannerGo\" type=\"button\">Apri</button></div>\n\n<section class=\"sheet\" id=\"pane-pray\" hidden>\n  <h2 style=\"font-family:var(--f-display);letter-spacing:.04em;margin:.2em 0\">Preghiera in volo</h2>\n  <p class=\"note\" style=\"margin-top:0\">Orari calcolati per la posizione dell'aereo: GPS dell'iPad se disponibile, altrimenti la posizione stimata lungo la rotta dell'OFP caricato. A quota l'orizzonte si abbassa, quindi alba e tramonto arrivano prima o dopo rispetto al suolo; il calcolo ne tiene conto. \u00c8 un ausilio: in caso di dubbio chiedi al tuo riferimento religioso.</p>\n\n  <div class=\"pr-set\">\n    <label>Metodo<select id=\"prMethod\">\n      <option value=\"uq\">Umm al-Qura (Fajr 18,5\u00b0, Isha +90 min)</option>\n      <option value=\"uae\">UAE Awqaf (18,2\u00b0 / 18,2\u00b0)</option>\n      <option value=\"mwl\">Muslim World League (18\u00b0 / 17\u00b0)</option>\n      <option value=\"egy\">Egitto (19,5\u00b0 / 17,5\u00b0)</option>\n      <option value=\"isna\">ISNA (15\u00b0 / 15\u00b0)</option>\n    </select></label>\n    <label>Asr<select id=\"prAsr\"><option value=\"1\">Standard (Shafi'i, Maliki, Hanbali)</option><option value=\"2\">Hanafi</option></select></label>\n    <label>Posizione<select id=\"prSrc\"><option value=\"auto\">Automatica (GPS, poi OFP)</option><option value=\"ofp\">Solo rotta OFP</option><option value=\"gps\">Solo GPS</option></select></label>\n    <label>Decollo effettivo (UTC)<input id=\"prTO\" type=\"text\" inputmode=\"numeric\" placeholder=\"hh:mm\" style=\"width:6em\"></label>\n    <label>Preavviso (min)<input id=\"prLead\" type=\"number\" min=\"0\" max=\"60\" value=\"10\" style=\"width:5em\"></label>\n  </div>\n  <div style=\"display:flex;flex-wrap:wrap;gap:8px;margin:12px 0\">\n    <button class=\"btn\" id=\"prAlert\" type=\"button\">Attiva allerta</button>\n    <button class=\"btn\" id=\"prIcs\" type=\"button\">Calendario con allarmi (.ics)</button>\n    <button class=\"btn\" id=\"prGps\" type=\"button\">Usa GPS</button>\n  </div>\n  <p class=\"note\" id=\"prStatus\"></p>\n\n  <div class=\"pr-grid\">\n    <div class=\"pr-card\"><h4>Prossima preghiera</h4><div class=\"pr-big\" id=\"prNext\">\u2014</div><div class=\"pr-sub\" id=\"prNextSub\"></div></div>\n    <div class=\"pr-card\"><h4>Qibla</h4><div class=\"pr-dial\"><svg id=\"prDial\" width=\"120\" height=\"120\" viewBox=\"-60 -60 120 120\" aria-label=\"Direzione della qibla rispetto all'aereo\"></svg><div><div class=\"pr-big\" id=\"prQib\">\u2014</div><div class=\"pr-sub\" id=\"prQibSub\"></div></div></div></div>\n    <div class=\"pr-card\"><h4>Posizione</h4><div class=\"pr-big\" id=\"prPos\" style=\"font-size:1.4rem\">\u2014</div><div class=\"pr-sub\" id=\"prPosSub\"></div></div>\n  </div>\n\n  <h3 style=\"font-family:var(--f-display);letter-spacing:.04em\">Orari per questo volo</h3>\n  <div class=\"pr-tbl\" id=\"prTable\"><p class=\"note\">Carica un OFP nella scheda Briefing per vedere le preghiere lungo la rotta.</p></div>\n\n  <h3 style=\"font-family:var(--f-display);letter-spacing:.04em\">Come pregare a bordo</h3>\n  <ul class=\"pr-how\">\n    <li><b>Direzione:</b> la freccia indica la qibla rispetto al muso dell'aereo (ore 12 = avanti). Orientati all'inizio se puoi; se non \u00e8 possibile, la maggioranza dei giuristi ammette la direzione possibile.</li>\n    <li><b>Posizione:</b> in piedi se lo spazio lo permette (galley, crew rest); altrimenti seduto, con inchino e prosternazione accennati col capo, pi\u00f9 bassa la prosternazione.</li>\n    <li><b>Abluzione:</b> wudu' in lavatory con poca acqua; se l'acqua non si pu\u00f2 usare, tayammum.</li>\n    <li><b>Viaggiatore:</b> la maggioranza ammette qasr (Dhuhr, Asr e Isha a 2 rak'a) e jam' (Dhuhr con Asr, Maghrib con Isha), nell'orario di una delle due.</li>\n    <li><b>In servizio:</b> pianifica la preghiera nel tuo turno di riposo o nei momenti tranquilli di crociera, mai durante fasi critiche, punti di ingresso oceanico o con un solo pilota ai comandi senza briefing.</li>\n  </ul>\n</section>";while(d.firstChild)document.body.appendChild(d.firstChild);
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
/* ---- airport.html ---- */
var st=document.createElement("style");st.textContent="\n.ap-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0 10px}\n.ap-bar .inp{max-width:11rem;text-transform:uppercase;font-family:var(--f-mono)}\n.ap-chips{display:flex;flex-wrap:wrap;gap:6px}\n.ap-chips button{font:600 .85rem var(--f-mono);border:1px solid var(--line);background:var(--chip);color:var(--ink);border-radius:999px;padding:4px 10px;cursor:pointer}\n.ap-chips button small{font:500 .7rem var(--f-body);color:var(--muted);margin-left:4px}\n.ap-head{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;margin:4px 0 8px}\n.ap-head h2{margin:0;font:700 1.7rem var(--f-display);letter-spacing:.02em}\n.ap-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:10px 0}\n.ap-card{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--sheet);min-width:0}\n.ap-card h3{margin:0 0 8px;font:600 .8rem var(--f-body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}\n.ap-card ul{margin:0;padding-left:1.1em}.ap-card li{margin:.25em 0}\n.ap-flag{display:flex;gap:8px;align-items:flex-start;padding:7px 9px;border-radius:8px;margin:5px 0;background:var(--chip);font-size:.95rem}\n.ap-flag b.k{flex:0 0 auto;font:700 .72rem var(--f-body);letter-spacing:.06em;text-transform:uppercase;padding:2px 6px;border-radius:5px;color:#fff}\n.ap-flag.no b.k{background:var(--bad)}.ap-flag.yes b.k{background:var(--warn)}.ap-flag.ok b.k{background:var(--ok)}.ap-flag.info b.k{background:var(--cyan)}\n.ap-freq{font-family:var(--f-mono);font-size:.9rem}\n.ap-src{font-size:.8rem;color:var(--muted)}\n.ap-raw details{border-top:1px solid var(--line);padding:6px 0}.ap-raw summary{cursor:pointer;font-weight:600}\n.ap-raw pre{white-space:pre-wrap;font:.85rem/1.4 var(--f-mono);background:var(--code-bg);padding:10px;border-radius:8px;max-height:60vh;overflow:auto}\n.ap-lvo{overflow-x:auto}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<section class=\"sheet\" id=\"pane-apt\" hidden>\n  <p class=\"note\">Briefing dell'aeroporto offline, dalle pagine Lido (CCI Emirates, AOI, note delle carte AGC/APC) nella biblioteca, pi\u00f9 OM-C 12.2 e le regole del paese. Le restrizioni con apertura alare sono gi\u00e0 confrontate con l'A350 (64,75 m, codice ICAO E). Fanno fede Lido mPilot, NOTAM e ATIS.</p>\n  <div class=\"ap-bar\">\n    <input class=\"inp\" id=\"apQ\" maxlength=\"4\" placeholder=\"ICAO es. KMCO\" aria-label=\"Codice ICAO\">\n    <button class=\"btn primary\" id=\"apGo\">Briefing</button>\n    <div class=\"ap-chips\" id=\"apChips\"></div>\n  </div>\n  <p class=\"note\" id=\"apMsg\"></p>\n  <div id=\"apOut\"></div>\n</section>";while(d.firstChild)document.body.appendChild(d.firstChild);
(function(){
"use strict";
const $a=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const A350={span:64.75,spanFt:212,tail:17.1,code:"E",adg:"V",mtow:283000};
const ready=()=>typeof KB!=="undefined"&&KB.ready&&KB.byId;
async function T(id){try{return ready()&&KB.byId.has(id)?(await text(id))||"":"";}catch(e){return "";}}
const LS={get(k,d){try{const v=localStorage.getItem("ekapt."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem("ekapt."+k,JSON.stringify(v));}catch(e){}}};

/* ---------- A350 applicability of a restriction ---------- */
function toM(n,u){n=parseFloat(n);return /ft|feet/i.test(u)?n*0.3048:n;}
function judge(s){
  const t=s.replace(/\s+/g," ");
  if(/wing ?span/i.test(t)){
    const m=t.match(/(\d+(?:\.\d+)?)\s*(m|ft)\b/i);if(!m)return null;const x=toM(m[1],m[2]);
    const ceil=/(max(?:imum)?|below|up to|less than|not exceeding|smaller than|limited to|<)\s*(?:wing ?span\s*)?(?:of\s*)?(?:below\s*)?\d|max(?:imum)? wing ?span|wing ?span (?:below|up to|less than|not exceeding)/i.test(t)&&!/(above|exceeding|greater than|more than|at or above|over|>)\s*\d/i.test(t.replace(/max(?:imum)? wing ?span below/i,""));
    const floor=/(above|exceeding|greater than|more than|at or above|over|equal to or greater|≥|>)\s*(?:\d|wing)/i.test(t);
    if(ceil&&!floor)return A350.span>=x?{v:"no",w:`Vietato all'A350: limite ${x.toFixed(1)} m, A350 ${A350.span} m`}:{v:"ok",w:"A350 entro il limite"};
    if(floor){const inc=/at or above|equal to or greater|≥/i.test(t);const ap=inc?A350.span>=x:A350.span>x;
      return ap?{v:"yes",w:`Si applica all'A350 (${A350.span} m oltre ${x.toFixed(1)} m)`}:{v:"ok",w:`Non si applica all'A350 (${A350.span} m, soglia ${x.toFixed(1)} m)`};}
    return {v:"info",w:"Restrizione di apertura alare: verifica"};}
  if(/\bcode\s*(?:letter\s*)?([A-F])\b|\bADG\s*(I{1,3}|IV|V|VI)\b|\bgroup\s*(IV|V|VI)\b/i.test(t)){
    const cm=t.match(/\bcode\s*(?:letter\s*)?([A-F](?:\s*(?:\/|,|and|or)\s*[A-F]\b)*)/i);const c=cm?cm[1].toUpperCase().match(/[A-F]/g).sort().pop():undefined;const g=(t.match(/\b(?:ADG|group)\s*(I{1,3}|IV|VI|V)\b/i)||[])[1];
    const lim=/(max|up to|limited to|restricted to|only|or (?:smaller|less|below)|\bAVBL up)/i.test(t);
    if(c){const ord="ABCDEF".indexOf(c.toUpperCase());if(lim&&ord<4)return {v:"no",w:`Limitato al codice ${c.toUpperCase()}: l'A350 è codice E`};
      if(ord===4)return {v:"yes",w:"Riguarda il codice E (A350)"};if(ord===5)return {v:"ok",w:"Riguarda il codice F (A380), non l'A350"};}
    if(g){const ord=["I","II","III","IV","V","VI"].indexOf(g.toUpperCase());if(lim&&ord<4)return {v:"no",w:`Limitato all'ADG ${g}: l'A350 è ADG V`};
      if(ord===4)return {v:"yes",w:"Riguarda l'ADG V (A350)"};if(ord===5)return {v:"ok",w:"Riguarda l'ADG VI (A380), non l'A350"};}
    return null;}
  if(/tail height/i.test(t)){const m=t.match(/(\d+(?:\.\d+)?)\s*(m|ft)\b/i);if(m){const x=toM(m[1],m[2]);
      if(/(max|below|less than|up to)/i.test(t)&&!/(above|at or above|greater)/i.test(t))return A350.tail>=x?{v:"no",w:`Altezza deriva A350 ${A350.tail} m oltre ${x.toFixed(1)} m`}:{v:"ok",w:"Altezza deriva entro il limite"};
      return A350.tail>=x?{v:"yes",w:`Si applica (deriva A350 ${A350.tail} m)`}:{v:"ok",w:"Non si applica"};}}
  if(/(\d{3}[ ,.]?\d{3})\s*kg|(\d{3})\s*t(?:onnes)?\b/i.test(t)&&/(weight|mass|rated|MTOW|bridge|PCN|PCR|max)/i.test(t)){
    const m=t.match(/(\d{3})[ ,.]?(\d{3})\s*kg/i);if(m){const kg=parseInt(m[1]+m[2]);return kg>=A350.mtow?{v:"ok",w:`Limite ${Math.round(kg/1000)} t: A350 (max ~${A350.mtow/1000} t) entro`}:{v:"no",w:`Limite ${Math.round(kg/1000)} t: inferiore alla massa A350`};}}
  if(/\bA350\b|\bA35K\b/i.test(t))return {v:"yes",w:"Cita l'A350"};
  if(/\b(?:CAT |category )?Heavy\b/i.test(t)&&/(prohibit|not (?:permitted|allowed)|only|restrict)/i.test(t))return {v:"yes",w:"L'A350 è categoria di scia Heavy"};
  if(/\bA380\b|\bA388\b|\bB747-8|\bcode F\b/i.test(t))return {v:"ok",w:"Riguarda A380/codice F"};
  return null;}

/* ---------- text helpers ---------- */
const lines=t=>String(t||"").split("\n").map(x=>x.replace(/\s+$/,"").replace(/^\s+/,"")).filter(Boolean);
function sentencesOf(t){const out=[];let cur="";const flush=()=>{if(cur)out.push(cur);cur="";};
  for(const x of lines(t)){if(/^#{1,6} /.test(x)||/^\*\*[^*]+\*\*$/.test(x)||/^_?Changes:/.test(x)){flush();continue;}
    if(/^(•|-|\d+\.)\s/.test(x)){flush();cur=x.replace(/^(•|-)\s*/,"");if(x.length<70||/[.!]$/.test(x))flush();continue;}
    cur=cur?cur+" "+x:x;if(/[.!]$/.test(x)||x.length<70)flush();}
  flush();return out.map(s=>s.replace(/\s+/g," ").trim()).filter(s=>s.length>12);}
function block(t,head,stopRx){const L=lines(t);const i=L.findIndex(x=>x.replace(/\*\*/g,"").replace(/^#+\s*/,"")===head||x.replace(/\*\*/g,"").replace(/^#+\s*/,"").toUpperCase()===head.toUpperCase());if(i<0)return [];
  const out=[];for(let k=i+1;k<L.length;k++){const x=L[k].replace(/\*\*/g,"").replace(/^#+\s*/,"");if(stopRx.test(x))break;out.push(x);}return out;}
function cciBits(t){
  const keys=["CAUTION","GHA","PARKING BAY","BRAKE COOLING","RETI","ANTI/DE-ICING","ADDITIONAL CONSIDERATIONS","PRE DEPARTURE","ARRIVAL","DEPARTURE","GROUND OPERATION","NOTE","WARNING"];
  const stop=/^(CAT [A-D]|ARRIVAL|DEPARTURE|GROUND OPERATION|PRE DEPARTURE|CAUTION|GHA|PARKING BAY|BRAKE COOLING|RETI|ADDITIONAL CONSIDERATIONS|B777 FREIGHTER OPERATION|CCI|LOW VISIBILITY OPERATIONS.*|####.*)$/;
  const L=lines(t).map(x=>x.replace(/\*\*/g,"").replace(/^#+\s*/,""));const res={};let cur=null,sec=null,skipF=false;const MAJ=["PRE DEPARTURE","ARRIVAL","DEPARTURE","GROUND OPERATION","ADDITIONAL CONSIDERATIONS"];
  for(const x of L){if(/^#### CCI|^CCI$|^C-\d\d$|Please provide feedback|^\*\d+\*$|^Powered by|^[A-Z]{3}-[A-Z]{4}$|^\d\d-[A-Z]{3}-\d{4}$|^Effective \d|^CAT [A-D]$/.test(x)){if(/^C-\d\d$|^#### /.test(x)){cur=null;sec=null;}continue;}
    if(/^LOW VISIBILITY OPERATIONS/.test(x)){cur=null;sec=null;skipF=false;continue;}
    if(/^B777 FREIGHTER OPERATION/.test(x)){skipF=true;cur=null;continue;}
    const k=keys.find(k=>x===k||x.startsWith(k+" ")&&k!=="NOTE");
    if(k&&MAJ.includes(k)&&x===k){skipF=false;sec=k;cur=k;res[k]=res[k]||[];continue;}
    if(skipF)continue;
    if(k){const rest=x.slice(k.length).trim();(res[k]=res[k]||[]);if(rest){res[k].push(rest);cur=sec||k;}else cur=k;continue;}
    if(cur&&!stop.test(x))(res[cur]=res[cur]||[]).push(x);}
  for(const k in res){const seen=new Set();res[k]=res[k].filter(x=>{const y=x.toLowerCase();if(seen.has(y))return false;seen.add(y);return true;});}
  return res;}
function freqs(t){const out=new Set();for(const x of lines(t)){const m=x.match(/^(D-ATIS|ATIS|TWR|GND|Ramp|Apron|DEL|CLR|DEP|APP|Clearance)\b.*\d{3}\.\d{2,3}/i);if(m)out.add(x.replace(/\s+/g," "));}
  for(const x of sentencesOf(t)){if(/(GND FREQ|ground frequency|Ramp Control|contact|FREQ)[^.]*\d{3}\.\d{1,3}/i.test(x)&&x.length<220)out.add(x);}return [...out].slice(0,14);}

/* ---------- airport data ---------- */
function aptSecs(c){return ready()?(KB.byDoc.get("apt")||[]).filter(s=>s.i.startsWith("apt:"+c+".")):[];}
async function omcRow(c){if(!ready())return null;for(const s of KB.index.sections.filter(s=>/^omc:12\.2\.5\./.test(s.i))){const x=await T(s.i);const L=x.split("\n").find(l=>l.startsWith("| "+c+" |"));
    if(L){const k=L.split("|").map(z=>z.trim());return {cls:k[5],region:k[11],cat:k[12],remark:k[13]||"",id:s.i,row:k};}}return null;}
async function mentions(c,docs,max){if(!ready())return [];const re=new RegExp("\\b"+c+"\\b");const out=[];
  for(const s of KB.index.sections.filter(s=>docs.includes(s.d)&&!(s.d==="lido"&&(/^lido:1\./.test(s.i)||/Decod|Encod|List of|Codes|ATIS Frequenc|VOLMET|Abbreviation/i.test(s.t))))){if(out.length>=max)break;const x=await T(s.i);if(!re.test(x))continue;
    const ss=x.replace(/\s+/g," ").split(/(?<=[.!?])\s+/).filter(y=>re.test(y)).slice(0,2).map(y=>y.slice(0,240));out.push({s,ss});}return out;}
function ofpApts(){const r={};try{const t=(typeof OFP!=="undefined"&&OFP&&OFP.text)||"";if(!t)return r;const m=window.RouteMap?RouteMap.parse(t):{};
    const R=typeof parseOffline==="function"?(()=>{try{return parseOffline(t);}catch(e){return {};}})():{};
    if(R.dep||m.dep)r[R.dep||m.dep]="DEP";if(R.dest||m.dest)r[R.dest||m.dest]="DEST";(m.altn||[]).forEach(a=>{if(!r[a])r[a]="ALTN";});(m.edtoAlts||[]).forEach(a=>{if(!r[a])r[a]="ERA";});}catch(e){}return r;}

/* ---------- what to expect (rules over the extracted text) ---------- */
function expect(all,cci){const X=[];const has=rx=>rx.test(all);
  if(has(/\bRWSL\b|Runway Status Light/i))X.push(["info","RWSL","Luci di stato pista: REL rosse sulle uscite verso la pista = pista occupata o in uso, non entrare o attraversare; THL rosse in testata = non decollare. Rosso vuol dire stop anche con l'autorizzazione: fermarsi e chiamare ATC. Spente non vuol dire autorizzati."]);
  if(has(/ASDE-?X|ASSC|A-SMGCS/i))X.push(["info","Transponder","Surface surveillance (ASDE-X/A-SMGCS): transponder con altitudine e ADS-B attivi su tutte le superfici, dalla richiesta di pushback fino al parcheggio."]);
  if(has(/hot ?spot|\bHS ?\d/i)||/HOTSPOT/i.test(cci))X.push(["yes","Hot spot","L'aeroporto ha hot spot: ripassali sulla AGC in mPilot prima di rullare, insieme al percorso previsto."]);
  if(has(/runway crossing|RWY crossing|crossing clearance/i))X.push(["yes","Attraversamenti","Attraversamenti di pista attivi: readback completo di ogni hold short e crossing, luci e strobe accesi, non attraversare senza autorizzazione esplicita."]);
  if(has(/Readback of all runway holding/i))X.push(["info","Readback","Obbligatorio il readback di tutte le istruzioni di hold short (USA)."]);
  if(has(/judgmental oversteering|judgemental oversteering/i))X.push(["yes","Oversteering","Richiesto il judgmental oversteering (apertura ≥ 36 m o deriva ≥ 13,7 m): l'A350 rientra, niente centerline steering in curva sui raccordi indicati."]);
  if(has(/LLWAS|TDWR|wind ?shear/i))X.push(["info","Wind shear","Sistemi windshear (LLWAS/TDWR) in servizio: aspettati allarmi windshear dall'ATC con temporali."]);
  if(has(/Bright lights on road|mistaken for (?:a )?(?:runway|RWY)/i))X.push(["yes","Illusione","Luci stradali che sembrano una pista: conferma la pista con ILS/FMS e luci di avvicinamento."]);
  if(/Not Available/i.test((cci["BRAKE COOLING"]||[]).join(" ")))X.push(["yes","Freni","Brake cooling non disponibile al parcheggio: valuta la temperatura freni prima del parcheggio e per la turnaround."]);
  if(has(/Class B/i)&&has(/200 ?KT/i))X.push(["info","Velocità","Max 250 kt sotto FL100, max 200 kt sotto lo spazio di classe B."]);
  if(has(/\bLAHSO\b/i))X.push(["yes","LAHSO","LAHSO in uso: Emirates non accetta LAHSO (OM-C/CRAR); rifiutalo con \"unable LAHSO\"."]);
  if(has(/simultaneous (?:APCH|approach|parallel)/i))X.push(["info","Parallele","Avvicinamenti paralleli simultanei: niente overshoot del localizer, attenzione ai breakout."]);
  if(has(/noise/i))X.push(["info","Rumore","Procedure antirumore attive: piste preferenziali e NAP in AOI."]);
  if(has(/de-?icing/i)&&!/Not published|NIL/i.test((cci["ANTI/DE-ICING"]||[]).join(" ")))X.push(["info","De-icing","Procedure de-icing pubblicate: vedi AOI e CCI."]);
  if(has(/GNSS (?:interference|jamming|spoofing)|jamming/i))X.push(["no","GNSS","Interferenze GNSS segnalate: rivedi la procedura FCOM GNSS interference e le eventuali SCB."]);
  if(has(/bird/i))X.push(["info","Volatili","Attività volatili segnalata in AOI."]);
  if(has(/CPDLC|DCL|PDC/))X.push(["info","Clearance","Clearance via datalink (CPDLC DCL/PDC) disponibile: vedi CCI."]);
  return X;}

/* ---------- render ---------- */
let CUR=null;
async function brief(code){
  code=String(code||"").trim().toUpperCase();if(!/^[A-Z]{4}$/.test(code)){$a("apMsg").textContent="Scrivi un codice ICAO di 4 lettere.";return;}
  if(!ready()){$a("apMsg").textContent="Biblioteca non ancora caricata.";return;}
  CUR=code;LS.set("last",code);$a("apQ").value=code;$a("apMsg").textContent="Preparo il briefing di "+code+"…";$a("apOut").innerHTML="";
  const ss=aptSecs(code);const get=async k=>{const s=ss.find(x=>x.i==="apt:"+code+"."+k);return s?{s,t:await T(s.i)}:{s:null,t:""};};
  const [cci,aoi,chart,lvo]=await Promise.all(["cci","aoi","chart","lvo"].map(get));
  const row=await omcRow(code);
  if(!ss.length&&!row){$a("apMsg").textContent=`${code}: non trovo pagine Lido né riga OM-C 12.2 nella biblioteca.`;return;}
  if(CUR!==code)return;
  const name=(ss[0]&&(ss[0].p||"").split(" > ").pop())||code;const date=(aoi.s&&aoi.s.k)||"";
  const all=[cci.t,aoi.t,chart.t].join("\n");const cb=cciBits(cci.t);
  let h=`<div class="ap-head"><h2>${E(code)}</h2><span>${E(name.replace(/^[A-Z]{4}\s*/,""))}</span>${row?`<span class="note">OM-C 12.2: A350 <b>${E(row.cls||"—")}</b> · regione ${E(row.region||"—")} · categoria <b>${E(row.cat||"—")}</b></span>`:""}</div>`;
  if(row&&row.remark)h+=`<p class="note">Remarks OM-C: ${E(row.remark)}</p>`;
  // Restrictions judged for A350
  const rs=[];const seen=new Set();
  let a380=0;
  const cand=[...sentencesOf(aoi.t).map(x=>[x,0]),...sentencesOf(chart.t).filter(x=>/wing ?span|\bcode (?:letter )?E\b|ADG V\b|\bA350\b|oversteer|tail height/i.test(x)).map(x=>[x,1])];
  for(const [x] of cand){if(!/wing ?span|\bcode (?:letter )?[A-F]\b|ADG|tail height|\bA350\b|\bA380\b|kg\b|oversteer|PPR|prohibited|not (?:permitted|authori[sz]ed|available)|restricted|closed|only for|max(?:imum)? (?:weight|wing)|width/i.test(x))continue;
    const k=x.toLowerCase().slice(0,90);if(seen.has(k))continue;seen.add(k);
    if(/\bA380\b|\bA388\b|code F\b/i.test(x)&&!/\bA350\b|code (?:letter )?E\b|wing ?span/i.test(x)){a380++;continue;}
    const j=judge(x);rs.push({x,j});}
  rs.sort((a,b)=>{const o={no:0,yes:1,info:2,undefined:3,ok:4};return (o[a.j&&a.j.v]??3)-(o[b.j&&b.j.v]??3);});
  const flag=(v,k,t,w)=>`<div class="ap-flag ${v}"><b class="k">${E(k)}</b><span>${E(t)}${w?` <span class="ap-src">— ${E(w)}</span>`:""}</span></div>`;
  // Key CCI
  const cciCard=()=>{const order=[["PRE DEPARTURE","Prima della partenza"],["CAUTION","Caution"],["ARRIVAL","Arrivo"],["GHA","Handling"],["PARKING BAY","Parcheggio"],["BRAKE COOLING","Brake cooling"],["RETI","RETI"],["DEPARTURE","Partenza"],["ANTI/DE-ICING","De-icing"],["ADDITIONAL CONSIDERATIONS","Altro"]];
    const li=order.filter(([k])=>cb[k]&&cb[k].length).map(([k,n])=>`<li><b>${E(n)}:</b> ${cb[k].slice(0,14).map(E).join(" · ")}</li>`).join("");
    return li?`<div class="ap-card"><h3>CCI Emirates</h3><ul>${li}</ul>${cci.s?`<p class="ap-src"><button class="idlink" data-open="${E(cci.s.i)}">Apri la CCI completa</button></p>`:""}</div>`:"";};
  const ex=expect(all,cci.t);
  h+=`<div class="ap-grid">`;
  h+=`<div class="ap-card"><h3>Cosa aspettarsi a terra</h3>${ex.length?ex.map(([v,k,t])=>flag(v,k,t)).join(""):"<p class='note'>Niente di particolare segnalato nei testi.</p>"}</div>`;
  h+=cciCard();
  h+=`<div class="ap-card"><h3>Taxi e restrizioni per l'A350</h3>${rs.length?rs.slice(0,18).map(r=>flag(r.j?r.j.v:"info",r.j?({no:"vietato",yes:"si applica",ok:"ok A350",info:"verifica"}[r.j.v]):"nota",r.x,r.j&&r.j.w)).join(""):"<p class='note'>Nessuna restrizione trovata nei testi AOI.</p>"}${a380?`<p class="ap-src">${a380} note solo A380 nascoste (vedi testo completo).</p>`:""}</div>`;
  const fq=freqs(all);if(fq.length)h+=`<div class="ap-card"><h3>Frequenze a terra</h3><ul class="ap-freq">${fq.map(x=>`<li>${E(x)}</li>`).join("")}</ul></div>`;
  h+=`</div>`;
  // Arrival / departure notes from AOI
  const used=new Set();const pick=(t,rx,n)=>sentencesOf(t).filter(x=>rx.test(x)&&x.length<280&&!/radio fail|communication failure|COM failure|\bEAT\b|last assigned (?:FL|level)|D\d+ [A-Z]{3}|R\d{3}\b.*VOR/i.test(x)&&!used.has(x)&&used.add(x)).slice(0,n);
  const arr=pick(aoi.t,/(expect|vector|RWY .*assign|non-standard|GP intercept|speed|MAX IAS|noise|simultaneous|track shortening|visual|circuit|traffic pattern|caution|do not|mistake)/i,10);
  const dep=pick(aoi.t,/(start-?up|push|GND|ground|clearance|SID|climb gradient|depart|engine start|de-?icing|lateral navigation|taxi)/i,10);
  h+=`<div class="ap-grid">`+(arr.length?`<div class="ap-card"><h3>Arrivo (AOI)</h3><ul>${arr.map(x=>`<li>${E(x)}</li>`).join("")}</ul></div>`:"")+(dep.length?`<div class="ap-card"><h3>Partenza e messa in moto (AOI)</h3><ul>${dep.map(x=>`<li>${E(x)}</li>`).join("")}</ul></div>`:"")+`</div>`;
  // LVO
  if(lvo.t){const m=lvo.t.split(/\n(?=#### )/).find(b=>/A350/.test(b))||lvo.t;h+=`<details class="ap-raw"><summary>Low visibility (CCI, A350)</summary><pre>${E(m.replace(/^#### .*\n/,"").slice(0,4000))}</pre></details>`;}
  // Other references
  const [scb,lido,nr,fcn]=await Promise.all([mentions(code,["scb"],3),mentions(code,["lido"],5),mentions(code,["nr"],3),mentions(code,["fcn"],3)]);
  if(CUR!==code)return;
  const refs=[...scb.map(m=>["SCB",m]),...nr.map(m=>["NR",m]),...fcn.map(m=>["FCN",m]),...lido.map(m=>["Lido RM",m])];
  if(refs.length)h+=`<div class="ap-card"><h3>Citato anche in</h3><ul>${refs.map(([d,m])=>`<li><b>${d}</b> <button class="idlink" data-open="${E(m.s.i)}">${E(m.s.t.slice(0,70))}</button><br><span class="ap-src">${E(m.ss.join(" "))}</span></li>`).join("")}</ul></div>`;
  if(window.EKArea){const rg=EKArea.regOf(code);if(rg)h+=`<p class="note">Regole d'area: OM-C 12.3 e Lido RSI per ${E(rg)} nel Briefing OFP (sezione 3b).</p>`;}
  // Raw pages
  h+=`<div class="ap-raw">`+[["CCI Emirates",cci],["AOI Lido",aoi],["Note carte AGC/APC",chart]].filter(([,o])=>o.t).map(([n,o])=>`<details><summary>${E(n)} — testo completo</summary><pre>${E(o.t.slice(0,60000))}</pre></details>`).join("")+`</div>`;
  h+=`<p class="ap-src">Fonte: Lido Charts Backup (Terminal, rev ${E(date||"2647")}) da DocuNet, OM-C 12.2.5. Solo per preparazione: fanno fede Lido mPilot, NOTAM, ATIS e istruzioni ATC.</p>`;
  $a("apOut").innerHTML=h;$a("apMsg").textContent=ss.length?"":"Pagine Lido non presenti per questo aeroporto: mostro solo OM-C.";
}
function chips(){const r=ofpApts();const last=LS.get("recent",[]);const c=$a("apChips");if(!c)return;
  const list=[...Object.entries(r).map(([k,v])=>[k,v]),...last.filter(k=>!r[k]).slice(0,5).map(k=>[k,""])];
  c.innerHTML=list.map(([k,v])=>`<button data-apt="${E(k)}">${E(k)}${v?`<small>${E(v)}</small>`:""}</button>`).join("");}
function go(c){c=String(c||"").toUpperCase();if(!c)return;const rec=[c,...LS.get("recent",[]).filter(x=>x!==c)].slice(0,8);LS.set("recent",rec);brief(c).catch(e=>{$a("apMsg").textContent="Errore: "+e.message;});chips();}
function showApt(){document.querySelectorAll("nav [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.id==="tab-apt")));
  document.querySelectorAll("section.sheet").forEach(s=>{s.hidden=s.id!=="pane-apt";});chips();
  if(!$a("apOut").innerHTML){const r=ofpApts();const d=Object.keys(r).find(k=>r[k]==="DEST")||LS.get("last","");if(d)go(d);}}
function wire(){const nav=document.querySelector("nav[role=tablist]");if(!nav||$a("tab-apt"))return;
  const b=document.createElement("button");b.setAttribute("role","tab");b.id="tab-apt";b.setAttribute("aria-selected","false");b.textContent="Aeroporto";
  const ref=$a("tab-ask");ref&&ref.parentNode===nav?nav.insertBefore(b,ref):nav.appendChild(b);b.addEventListener("click",showApt);
  nav.addEventListener("click",e=>{const t=e.target.closest("[role=tab]");if(t&&t!==b){b.setAttribute("aria-selected","false");$a("pane-apt").hidden=true;}});
  const pane=$a("pane-apt"),first=document.querySelector("section.sheet:not(#pane-apt)");if(first&&first.parentNode)first.parentNode.insertBefore(pane,first.nextSibling);
  $a("apGo").addEventListener("click",()=>go($a("apQ").value));$a("apQ").addEventListener("keydown",e=>{if(e.key==="Enter")go($a("apQ").value);});
  $a("apChips").addEventListener("click",e=>{const x=e.target.closest("[data-apt]");if(x)go(x.dataset.apt);});
  // keep extra panes hidden when the app switches tab itself (e.g. opening a manual section)
  if(typeof window.show==="function"&&!window.show.__ek){const o=window.show;const w=function(t){document.querySelectorAll("#pane-apt,#pane-pray,#pane-study").forEach(p=>p.hidden=true);["tab-apt","tab-pray","tab-study"].forEach(i=>{const x=$a(i);x&&x.setAttribute("aria-selected","false");});return o.apply(this,arguments);};w.__ek=1;window.show=w;try{show=w;}catch(e){}}
  if(typeof DOCORDER!=="undefined"){["apt","scb","study","tre"].forEach(d=>{if(!DOCORDER.includes(d))DOCORDER.push(d);});}
}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-aptopen]");if(x){e.preventDefault();showApt();go(x.dataset.aptopen);}});
window.EKApt={brief:go,judge,cciBits,expect,show:showApt};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();
/* ---- study.html ---- */
var st=document.createElement("style");st.textContent="\n.st-q{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}\n.st-q .inp{flex:1 1 260px;min-width:0}\n.st-ans{display:flex;flex-direction:column;gap:10px;margin:10px 0}\n.st-hit{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--sheet);min-width:0}\n.st-hit ul{margin:.4em 0 0;padding-left:1.1em}.st-hit li{margin:.25em 0}\n.st-card{border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--sheet);margin:10px 0;min-width:0}\n.st-card .tp{font:600 .72rem var(--f-body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}\n.st-card .qq{font:600 1.15rem/1.35 var(--f-body);margin:.35em 0 .6em}\n.st-card .aa{border-top:1px solid var(--line);padding-top:10px;margin-top:8px}\n.st-card textarea{width:100%;min-height:5em;box-sizing:border-box}\n.st-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.st-stats{font-size:.85rem;color:var(--muted)}\n.st-seg{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}\n.st-seg button[aria-pressed=true]{background:var(--navy);color:var(--sheet)}\n.tr-pts{list-style:none;padding:0;margin:6px 0}.tr-pts li{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--line)}.tr-pts input{width:22px;height:22px;flex:0 0 auto;margin-top:1px}\n.tr-bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden;margin:6px 0}.tr-bar i{display:block;height:100%;background:var(--accent)}\n.tr-sum{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--chip);margin-top:10px}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<section class=\"sheet\" id=\"pane-study\" hidden>\n  <div class=\"st-seg\" id=\"stModes\"><button class=\"btn sm\" data-m=\"ask\" aria-pressed=\"true\">Domanda offline</button><button class=\"btn sm\" data-m=\"cards\" aria-pressed=\"false\">Interview comando</button><button class=\"btn sm\" data-m=\"ebt\" aria-pressed=\"false\">EBT 1</button><button class=\"btn sm\" data-m=\"tre\" aria-pressed=\"false\">Briefing TRE</button></div>\n  <div id=\"st-ask\">\n    <p class=\"note\">Funziona senza rete: cerca in tutta la biblioteca sul dispositivo e ti mostra le frasi dei manuali che rispondono, con il link alla sezione. Con la rete puoi poi chiedere la spiegazione a Claude in Studio manuali.</p>\n    <div class=\"st-q\"><input class=\"inp\" id=\"stQ\" type=\"search\" placeholder=\"Es. minimum fuel, approach ban, controlled rest, RFFS A350\"><button class=\"btn primary\" id=\"stGo\">Cerca risposta</button><button class=\"btn\" id=\"stAi\">Chiedi a Claude</button></div>\n    <p class=\"note\" id=\"stMsg\"></p>\n    <div class=\"st-ans\" id=\"stOut\"></div>\n  </div>\n  <div id=\"st-ebt\" hidden>\n    <p class=\"note\">EBT Modulo 1 (Programma 3): struttura delle sessioni, manovre, SBT e manual handling dall'A350 Training Manual Appendix, con i punti chiave di FCOM, FCTM, OM-A e OM-C. Tutto offline. Le orientation ufficiali per il trainee sono su FTRS.</p>\n    <div class=\"st-row\"><button class=\"btn primary sm\" id=\"stEbtCards\">Domande EBT 1</button><button class=\"btn sm\" id=\"stEbtTre\">Briefing TRE</button><button class=\"btn sm\" data-open=\"tm:5\">Training Manual cap. 3 (testo)</button><button class=\"btn sm\" id=\"stCmd\">Command Handbook</button></div>\n    <div id=\"stEbtList\" class=\"st-ans\"></div>\n  </div>\n  <div id=\"st-tre\" hidden>\n    <p class=\"note\">Domande orali come al briefing con il TRE: una alla volta, mescolando SOP, FCTM, OM-A, OM-C e Lido. Rispondi a voce o scrivendo (puoi dettare con il microfono della tastiera), poi spunta i punti chiave che hai detto. Sotto il 75% la domanda torna presto. Fanno fede i manuali: apri i riferimenti.</p>\n    <div class=\"st-seg\" id=\"trArea\"></div>\n    <div class=\"st-row\"><button class=\"btn primary sm\" id=\"trSess\">Sessione da 10</button><button class=\"btn sm\" id=\"trNext\">Domanda singola</button><span class=\"st-stats\" id=\"trStats\"></span></div>\n    <div id=\"trCard\"></div>\n  </div>\n  <div id=\"st-cards\" hidden>\n    <p class=\"note\">Domande aperte tipo interview comando (OM-A, OM-C, OM-E, FCOM) con risposta modello e riferimenti. Prova a rispondere ad alta voce o scrivendo, poi confronta. Le carte segnate \"da ripassare\" tornano pi\u00f9 spesso.</p>\n    <div class=\"st-row\"><select class=\"btn sm\" id=\"stTopic\"><option value=\"\">Tutti gli argomenti</option></select><button class=\"btn sm\" id=\"stNext\">Nuova domanda</button><span class=\"st-stats\" id=\"stStats\"></span></div>\n    <div id=\"stCard\"></div>\n  </div>\n</section>";while(d.firstChild)document.body.appendChild(d.firstChild);
(function(){
"use strict";
const $s=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const LS={get(k,d){try{const v=localStorage.getItem("ekstudy."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem("ekstudy."+k,JSON.stringify(v));}catch(e){}}};
const ready=()=>typeof KB!=="undefined"&&KB.ready&&KB.byId;
const SW=new Set("the and for of in to a on at by with from or is be are as that this it an shall should may will can not de la le il di che per un una cosa come quando quale quali dove perché e o del della dei delle nel nella con su".split(" "));
const qterms=q=>[...new Set(q.toLowerCase().split(/[^a-z0-9àèéìòù/.-]+/i).filter(w=>w.length>1&&!SW.has(w)))];
function sents(t){return String(t||"").replace(/\|\s*---[^\n]*/g," ").replace(/\|/g," ").replace(/[#*_>]+/g," ").replace(/\s+/g," ").split(/(?<=[.!?;:])\s+(?=[A-Z0-9(“"•–-])/).map(x=>x.trim()).filter(x=>x.length>25&&x.length<600);}
async function answer(q){
  q=q.trim();if(!q)return;if(!ready()){$s("stMsg").textContent="Biblioteca non ancora caricata.";return;}
  const ts=qterms(q);$s("stOut").innerHTML="";$s("stGo").disabled=true;
  try{
    let hits=[];
    const stem=w=>w.length>5?w.replace(/(ing|ed|es|e|s)$/,""):w;const sq=ts.map(stem).join(" ");
    if(typeof fullText==="function"){hits=await fullText(sq||q,{limit:20,onp:(k,n)=>{$s("stMsg").textContent=`Carico la biblioteca sul dispositivo… ${k}/${n}`;}});}
    if(!hits.length&&typeof search==="function"){hits=(search(q,{limit:10})||[]).map(s=>({s:s.s||s}));}
    if(hits.length<6&&ts.length>1&&typeof fullText==="function"){const L=[...ts].map(stem).sort((a,b)=>b.length-a.length).slice(0,6);
      for(let d=0;d<L.length&&hits.length<8;d++){const sub=L.filter((_,i)=>i!==d);if(sub.length){hits.push(...await fullText(sub.join(" "),{limit:6}));}}
      for(const t of L.slice(0,3)){if(hits.length>=8)break;hits.push(...await fullText(t,{limit:4}));}}
    const out=[];const seen=new Set();
    for(const h of hits){const s=h.s;if(!s||seen.has(s.i))continue;seen.add(s.i);const t=await text(s.i);
      const sc=sents(t).map((x,i)=>{const lx=x.toLowerCase();let k=0;for(const w of ts)if(lx.includes(w))k+=w.length>4?2:1;if(/\b(shall|must|means|is defined|definition|required|minimum|maximum|not permitted|prohibited)\b/i.test(x))k+=.5;return {x,k,i};}).filter(o=>o.k>0);
      sc.sort((a,b)=>b.k-a.k||a.i-b.i);const best=sc.slice(0,3).sort((a,b)=>a.i-b.i);
      const DW={oma:4,omc:2.5,fcom:2.5,qrh:2.5,fctm:2,ome:2,omd:1.5,mel:1,lido:1,study:3,apt:.5,gom:0,raig:0,nr:.5,fcn:1};
      if(best.length)out.push({s,best,score:best.reduce((a,b)=>a+b.k,0)+(ts.some(w=>s.t.toLowerCase().includes(stem(w)))?4:0)+(DW[s.d]??1)});if(out.length>=14)break;}
    out.sort((a,b)=>b.score-a.score);out.splice(8);
    const hl=x=>{let h=E(x);for(const w of ts.filter(w=>w.length>2))h=h.replace(new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","gi"),"<mark>$1</mark>");return h;};
    $s("stOut").innerHTML=out.map(o=>`<div class="st-hit"><button class="idlink" data-open="${E(o.s.i)}"><b>${E((KB.docs.get(o.s.d)||{}).short||o.s.d)}</b> · ${E(o.s.t.slice(0,90))}</button><ul>${o.best.map(b=>`<li>${hl(b.x)}</li>`).join("")}</ul></div>`).join("");
    $s("stMsg").textContent=out.length?`Frasi dei manuali per "${q}" (offline). Apri la sezione per il contesto completo.`:`Niente trovato per "${q}". Prova parole del manuale in inglese (es. "approach ban", "minimum fuel").`;
  }catch(e){$s("stMsg").textContent="Errore: "+(e.message||e);}finally{$s("stGo").disabled=false;}}
/* ---------- cards ---------- */
let CARDS=[];
async function loadCards(){if(!ready())return [];const ss=KB.byDoc.get("study")||[];const out=[];
  for(const s of ss){const t=await text(s.i);const m=t.match(/^Q:\s*([\s\S]*?)\n\nA:\s*([\s\S]*?)(?:\n\nRif:\s*([^\n]*))?\s*$/m);if(!m)continue;
    out.push({id:s.i,topic:(s.p||"").split(" > ").pop()||"Generale",q:m[1].trim(),a:m[2].trim(),refs:(m[3]||"").split(/[\s,]+/).filter(Boolean)});}
  return out;}
function pick(){const tp=$s("stTopic").value;const box=LS.get("box",{});const pool=CARDS.filter(c=>!tp||c.topic===tp);if(!pool.length)return null;
  const w=pool.map(c=>({c,w:{0:4,1:2,2:1}[box[c.id]==null?0:Math.min(2,box[c.id])]||1}));const last=LS.get("lastCard","");
  let tot=w.reduce((a,b)=>a+(b.c.id===last&&pool.length>1?0:b.w),0),r=Math.random()*tot;for(const o of w){if(o.c.id===last&&pool.length>1)continue;r-=o.w;if(r<=0)return o.c;}return pool[0];}
function stats(){const box=LS.get("box",{});const k=CARDS.filter(c=>(box[c.id]||0)>=2).length;$s("stStats").textContent=`${CARDS.length} domande · ${k} consolidate`;}
function showCard(c){if(!c){$s("stCard").innerHTML="<p class='note'>Nessuna domanda nella biblioteca: aggiorna la biblioteca (EK_biblioteca.ekb).</p>";return;}
  LS.set("lastCard",c.id);const refs=c.refs.filter(r=>KB.byId.has(r));
  $s("stCard").innerHTML=`<div class="st-card"><div class="tp">${E(c.topic)}</div><div class="qq">${E(c.q)}</div><textarea class="inp" placeholder="La tua risposta (facoltativa)…" aria-label="La tua risposta"></textarea>
    <div class="st-row" style="margin-top:8px"><button class="btn primary sm" id="stShow">Mostra risposta modello</button></div><div class="aa" hidden id="stA"><p>${E(c.a)}</p>
    ${refs.length?`<p class="note">Riferimenti: ${refs.map(r=>`<button class="idlink" data-open="${E(r)}">${E((KB.byId.get(r).t||r).slice(0,60))}</button>`).join(" · ")}</p>`:""}
    <div class="st-row"><button class="btn sm" id="stOk">La sapevo</button><button class="btn sm" id="stNo">Da ripassare</button></div></div></div>`;
  $s("stShow").onclick=()=>{$s("stA").hidden=false;$s("stShow").hidden=true;};
  const mark=d=>{const b=LS.get("box",{});b[c.id]=Math.max(0,(b[c.id]||0)+d);if(d<0)b[c.id]=0;LS.set("box",b);stats();showCard(pick());};
  $s("stOk").onclick=()=>mark(1);$s("stNo").onclick=()=>mark(-1);}
async function initCards(){if(CARDS.length)return;CARDS=await loadCards();const tps=[...new Set(CARDS.map(c=>c.topic))];
  $s("stTopic").innerHTML=`<option value="">Tutti gli argomenti</option>`+tps.map(t=>`<option>${E(t)}</option>`).join("");stats();showCard(pick());}
function ebtList(){if(!ready())return;const ss=KB.byDoc.get("ebt")||[];$s("stEbtList").innerHTML=ss.length?ss.map(x=>`<div class="st-hit"><button class="idlink" data-open="${E(x.i)}"><b>${E(x.t.replace(/^EBT 1 — /,""))}</b></button></div>`).join(""):"<p class='note'>Carica la biblioteca aggiornata (EK_biblioteca.ekb) per avere la guida EBT 1.</p>";
  const tm=(KB.byDoc.get("tm")||[]).find(x=>/^3 /.test(x.t));const b=document.querySelector('#st-ebt [data-open="tm:5"]');if(b){if(tm)b.dataset.open=tm.i;else b.hidden=true;}}

/* ---- Briefing TRE ---- */
let TRE=[],TS=null;
async function loadTre(){if(!ready())return [];const ss=KB.byDoc.get("tre")||[];const out=[];
  for(const s of ss){const t=await text(s.i);const m=t.match(/^Q:\s*([\s\S]*?)\n\nP:\n([\s\S]*?)\n\nA:\s*([\s\S]*?)(?:\n\nRif:\s*([^\n]*))?\s*$/);if(!m)continue;
    out.push({id:s.i,area:s.k||(s.p||"").split(" > ").pop(),q:m[1].trim(),pts:m[2].split("\n").map(x=>x.replace(/^-\s*/,"").trim()).filter(Boolean),a:m[3].trim(),refs:(m[4]||"").split(/[\s,]+/).filter(Boolean)});}
  return out;}
function trPick(ex){const ar=LS.get("trArea","");const box=LS.get("trBox",{});const last=LS.get("trLast","");
  const pool=TRE.filter(c=>(!ar||c.area===ar)&&!(ex||[]).includes(c.id)&&(TRE.length<2||c.id!==last));if(!pool.length)return null;
  const w=pool.map(c=>({c,w:box[c.id]==null?4:box[c.id]>=2?1:box[c.id]===1?2:5}));let tot=w.reduce((a,b)=>a+b.w,0),r=Math.random()*tot;for(const o of w){r-=o.w;if(r<=0)return o.c;}return pool[0];}
function trStats(){const box=LS.get("trBox",{});const k=TRE.filter(c=>(box[c.id]||0)>=2).length;const ar=LS.get("trArea","");const n=TRE.filter(c=>!ar||c.area===ar).length;
  $s("trStats").textContent=`${n} domande${ar?" ("+ar+")":""} · ${k} consolidate in totale`;}
function trAreas(){const ar=LS.get("trArea","");const as=[...new Set(TRE.map(c=>c.area))];
  $s("trArea").innerHTML=[["","Tutte"],...as.map(a=>[a,a])].map(([v,l])=>`<button class="btn sm" data-a="${E(v)}" aria-pressed="${v===ar}">${E(l)}</button>`).join("");}
function trShow(c){const box=$s("trCard");if(!c){box.innerHTML=TRE.length?"<p class='note'>Nessuna domanda per questo filtro.</p>":"<p class='note'>Le domande TRE sono nella biblioteca: aggiorna la biblioteca (EK_biblioteca.ekb del 19 dicembre o successiva).</p>";return;}
  LS.set("trLast",c.id);const refs=c.refs.filter(r=>KB.byId.has(r));const sess=TS?`Domanda ${TS.i+1} di ${TS.n} · `:"";
  box.innerHTML=`<div class="st-card"><div class="tp">${sess}${E(c.area)}</div><div class="qq">${E(c.q)}</div>
    <textarea class="inp" id="trMy" placeholder="La tua risposta (scrivi o detta)…" aria-label="La tua risposta"></textarea>
    <div class="st-row" style="margin-top:8px"><button class="btn primary sm" id="trRev">Ho risposto: mostra i punti</button><button class="btn sm" id="trAsk">Fammi valutare da Claude</button></div>
    <div class="aa" id="trA" hidden><p class="note">Spunta i punti che hai detto:</p><ul class="tr-pts">${c.pts.map((p,i)=>`<li><input type="checkbox" id="trp${i}"><label for="trp${i}">${E(p)}</label></li>`).join("")}</ul>
      <p><b>Risposta modello.</b> ${E(c.a)}</p>
      ${refs.length?`<p class="note">Riferimenti: ${refs.map(r=>`<button class="idlink" data-open="${E(r)}">${E((KB.byId.get(r).t||r).slice(0,55))}</button>`).join(" · ")}</p>`:""}
      <div class="st-row"><button class="btn primary sm" id="trDone">Registra e vai avanti</button><span class="st-stats" id="trPct"></span></div></div></div>`;
  const pct=()=>{const n=c.pts.length,k=c.pts.filter((_,i)=>$s("trp"+i).checked).length;return Math.round(100*k/n);};
  $s("trRev").onclick=()=>{$s("trA").hidden=false;$s("trRev").hidden=true;$s("trA").scrollIntoView({behavior:"smooth",block:"nearest"});};
  $s("trA").addEventListener("change",()=>{$s("trPct").textContent=pct()+"% dei punti";});
  $s("trAsk").onclick=()=>{const my=$s("trMy").value.trim();const msg=`Fai il TRE e valuta la mia risposta (punti mancanti, errori, risposta modello con riferimenti). Domanda: ${c.q}\nLa mia risposta: ${my||"(non ho risposto)"}`;
    if(typeof show==="function")show("ask");try{showMode&&showMode("chat");}catch(e){}const ta=document.getElementById("q");if(ta){ta.value=msg;ta.focus();}};
  $s("trDone").onclick=()=>{const p=pct();const b=LS.get("trBox",{});b[c.id]=p>=75?(b[c.id]||0)+1:0;LS.set("trBox",b);
    const h=LS.get("trHist",[]);h.push({id:c.id,p,t:Date.now()});LS.set("trHist",h.slice(-300));trStats();
    if(TS){TS.res.push({c,p});TS.i++;if(TS.i>=TS.n){trSummary();return;}trShow(trPick(TS.res.map(r=>r.c.id)));}else trShow(trPick());};}
function trSummary(){const r=TS.res;const avg=Math.round(r.reduce((a,b)=>a+b.p,0)/r.length);const weak=r.filter(x=>x.p<75);
  $s("trCard").innerHTML=`<div class="tr-sum"><div class="qq">Sessione finita: ${avg}% dei punti chiave</div><div class="tr-bar"><i style="width:${avg}%"></i></div>
    ${weak.length?`<p><b>Da ripassare:</b></p><ul>${weak.map(x=>`<li>${E(x.c.q)} <span class="note">(${x.p}%)</span> ${x.c.refs.filter(z=>KB.byId.has(z)).slice(0,2).map(z=>`<button class="idlink" data-open="${E(z)}">${E(z)}</button>`).join(" ")}</li>`).join("")}</ul>`:"<p>Tutte sopra il 75%. Ottimo.</p>"}
    <div class="st-row"><button class="btn primary sm" id="trAgain">Nuova sessione</button></div></div>`;TS=null;$s("trAgain").onclick=trSession;}
function trSession(){const ar=LS.get("trArea","");const n=Math.min(10,TRE.filter(c=>!ar||c.area===ar).length);if(!n){trShow(null);return;}TS={n,i:0,res:[]};trShow(trPick([]));}
async function initTre(){if(!TRE.length)TRE=await loadTre();trAreas();trStats();if(!$s("trCard").innerHTML)trShow(trPick());}
function mode(m){document.querySelectorAll("#stModes button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.m===m)));$s("st-ask").hidden=m!=="ask";$s("st-cards").hidden=m!=="cards";$s("st-ebt").hidden=m!=="ebt";$s("st-tre").hidden=m!=="tre";LS.set("mode",m);if(m==="tre")initTre();if(m==="cards")initCards();if(m==="ebt")ebtList();}
function showStudy(){document.querySelectorAll("nav [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.id==="tab-study")));
  document.querySelectorAll("section.sheet").forEach(s=>{s.hidden=s.id!=="pane-study";});mode(LS.get("mode","ask"));}
function wire(){const nav=document.querySelector("nav[role=tablist]");if(!nav||$s("tab-study"))return;
  const b=document.createElement("button");b.setAttribute("role","tab");b.id="tab-study";b.setAttribute("aria-selected","false");b.textContent="Ripasso offline";
  const ref=$s("tab-fdp");ref&&ref.parentNode===nav?nav.insertBefore(b,ref):nav.appendChild(b);b.addEventListener("click",showStudy);
  nav.addEventListener("click",e=>{const t=e.target.closest("[role=tab]");if(t&&t!==b){b.setAttribute("aria-selected","false");$s("pane-study").hidden=true;}});
  const pane=$s("pane-study"),anchor=$s("pane-ask");if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(pane,anchor.nextSibling);
  $s("stGo").addEventListener("click",()=>answer($s("stQ").value));$s("stQ").addEventListener("keydown",e=>{if(e.key==="Enter")answer($s("stQ").value);});
  $s("stAi").addEventListener("click",()=>{const q=$s("stQ").value.trim();if(typeof show==="function")show("ask");try{showMode&&showMode("chat");}catch(e){}const ta=document.getElementById("q");if(ta&&q){ta.value=q;ta.focus();}});
  document.querySelectorAll("#stModes button").forEach(x=>x.addEventListener("click",()=>mode(x.dataset.m)));
  $s("stEbtCards").addEventListener("click",async()=>{mode("cards");await initCards();$s("stTopic").value="EBT 1";showCard(pick());});
  $s("stEbtTre").addEventListener("click",()=>mode("tre"));
  $s("stCmd").addEventListener("click",()=>{const c=(KB.byDoc.get("cmdhb")||[])[0];if(c&&typeof openSection==="function")openSection(c.i);});
  $s("trArea").addEventListener("click",e=>{const x=e.target.closest("[data-a]");if(!x)return;LS.set("trArea",x.dataset.a);TS=null;trAreas();trStats();trShow(trPick());});
  $s("trSess").addEventListener("click",trSession);$s("trNext").addEventListener("click",()=>{TS=null;trShow(trPick());});
  $s("stNext").addEventListener("click",()=>showCard(pick()));$s("stTopic").addEventListener("change",()=>showCard(pick()));
}
window.EKStudy={answer,show:showStudy};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();
/* ---- rest.html ---- */
var st=document.createElement("style");st.textContent="\n.rq{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--sheet);margin:4px 0 14px;min-width:0}\n.rq h3{margin:0 0 4px;font:700 1.25rem var(--f-display);letter-spacing:.03em}\n.rq .rqrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0}\n.rq .rqrow label{min-width:7.5em;color:var(--muted);font-size:.9rem}\n.rq .big{font:600 1.15rem var(--f-mono);width:6.2em;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}\n.rq .pill{display:inline-flex;gap:0;border:1px solid var(--line);border-radius:999px;overflow:hidden}\n.rq .pill button{border:0;background:transparent;color:var(--ink);padding:8px 14px;font:600 .95rem var(--f-body);cursor:pointer}\n.rq .pill button[aria-pressed=true]{background:var(--navy);color:var(--sheet)}\n.rq-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:10px}\n.rq-slot{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg);min-width:0}\n.rq-slot.now{border:2px solid var(--accent);background:var(--chip)}\n.rq-slot .who{font:700 1.05rem var(--f-body)}\n.rq-slot .t{font:700 1.5rem var(--f-mono);letter-spacing:.01em;margin:2px 0}\n.rq-slot .s{color:var(--muted);font-size:.88rem}\n.rq-now{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:var(--accent);color:var(--accent-ink);font:600 1rem var(--f-body)}\n.rq-order{display:flex;flex-wrap:wrap;gap:6px;align-items:center}\n.rq-order button{font:600 .9rem var(--f-body);border:1px solid var(--line);border-radius:8px;background:var(--chip);color:var(--ink);padding:6px 10px;cursor:pointer}\n.rq-set summary{cursor:pointer;color:var(--muted);font-size:.9rem;margin-top:6px}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<div class=\"rq\" id=\"rqBox\">\n  <h3>Riposo in volo \u00b7 piano rapido</h3>\n  <p class=\"note\" id=\"rqSrc\">Bastano decollo e atterraggio: il resto lo calcolo io. Orari in UTC.</p>\n  <div class=\"rqrow\"><label>Piloti</label><span class=\"pill\" id=\"rqCrew\"><button data-v=\"3\">3</button><button data-v=\"4\">4</button></span></div>\n  <div class=\"rqrow\"><label for=\"rqTo\">Decollo (UTC)</label><input class=\"big\" id=\"rqTo\" inputmode=\"numeric\" placeholder=\"hh:mm\"><button class=\"btn sm\" id=\"rqNow\">Adesso</button></div>\n  <div class=\"rqrow\"><label for=\"rqLd\">Atterraggio (UTC)</label><input class=\"big\" id=\"rqLd\" inputmode=\"numeric\" placeholder=\"hh:mm\"><span class=\"note\">ETA dell'FMS</span></div>\n  <div class=\"rqrow\" id=\"rq4\"><label>Turni</label><span class=\"pill\" id=\"rqTurns\"><button data-v=\"1\">1 a testa</button><button data-v=\"2\">2 a testa</button></span>\n    <span class=\"pill\" id=\"rqFirst\"><button data-v=\"B\">Riposa prima il rinforzo</button><button data-v=\"A\">Riposa prima chi decolla</button></span></div>\n  <div class=\"rqrow\" id=\"rq3\" hidden><label>Ordine</label><span class=\"rq-order\" id=\"rqOrd\"></span><span class=\"note\">tocca per spostare in avanti</span></div>\n  <details class=\"rq-set\"><summary>Margini (opzionale)</summary>\n    <div class=\"rqrow\"><label for=\"rqA\">Dopo il decollo</label><input class=\"big\" id=\"rqA\" value=\"0:20\" inputmode=\"numeric\"><label for=\"rqB\">Prima dell'atterraggio</label><input class=\"big\" id=\"rqB\" value=\"1:00\" inputmode=\"numeric\"><label for=\"rqH\">Passaggio consegne</label><input class=\"big\" id=\"rqH\" value=\"0:10\" inputmode=\"numeric\"></div>\n  </details>\n  <div id=\"rqOut\"></div>\n  <div class=\"rqrow\"><button class=\"btn sm\" id=\"rqCopy\">Copia per il cabin crew</button><button class=\"btn sm\" id=\"rqIcs\">Sveglie nel Calendario</button><button class=\"btn sm\" id=\"rqFdp\">Controlla l'FDP con questi orari</button><span class=\"note\" id=\"rqMsg\"></span></div>\n</div>";while(d.firstChild)document.body.appendChild(d.firstChild);
(function(){
"use strict";
const $r=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem("ekrest."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem("ekrest."+k,JSON.stringify(v));}catch(e){}}};
const hm=s=>{s=String(s||"").trim().replace(/[.h]/,":");let m=/^(\d{1,2}):?(\d{2})$/.exec(s);if(!m)return NaN;return (+m[1])*60+(+m[2]);};
const fmt=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
const dur=m=>Math.floor(m/60)+"h"+String(Math.round(m%60)).padStart(2,"0");
const nowU=()=>{const d=new Date();return d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;};
const st={crew:LS.get("crew",4),turns:LS.get("turns",1),first:LS.get("first","B"),ord:(o=>o&&o.includes("AUG")?o:["AUG","OP1","OP2"])(LS.get("ord",null))};
function ofp(){try{const t=(typeof OFP!=="undefined"&&OFP&&OFP.text)||"";if(!t||typeof parseOffline!=="function")return null;const R=parseOffline(t);
  const std=hm(R.std),et=hm(R.et);if(!isFinite(std)||!isFinite(et))return null;return {to:std+20,ld:std+20+et,R};}catch(e){return null;}}
function pills(id,val,cb){const p=$r(id);p.querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.v==String(val)));b.onclick=()=>{cb(b.dataset.v);calc();};});}
function anchor(to){const a=LS.get("anc",null);if(a&&a.to===to)return a.ts;
  const d=new Date(),b=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())+((to%1440)+1440)%1440*60000;let best=b;
  for(const k of [-1,1]){const c=b+k*864e5;if(Math.abs(c-Date.now())<Math.abs(best-Date.now()))best=c;}
  LS.set("anc",{to,ts:best});return best;}
function setAnchorDate(to,dd){const M="JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC";const m=/^(\d{2})([A-Z]{3})$/.exec(dd||"");if(!m)return;const mo=M.indexOf(m[2])/3;if(mo<0)return;
  const y=new Date().getUTCFullYear();LS.set("anc",{to,ts:Date.UTC(y,mo,+m[1])+((to%1440)+1440)%1440*60000});}
const NM={AUG:"Pilota di rinforzo",OP1:"Pilota operativo 1",OP2:"Pilota operativo 2"};
function plan(){
  let to=hm($r("rqTo").value),ld=hm($r("rqLd").value);if(!isFinite(to)||!isFinite(ld))return null;if(ld<=to)ld+=1440;
  const a=hm($r("rqA").value)||0,b=hm($r("rqB").value)||0,h=hm($r("rqH").value)||0;
  const ws=to+a,we=ld-b;let who=[];
  if(st.crew==3)who=st.ord.map(x=>NM[x]||x);
  else{const A="Equipaggio A (CA1 + FO1, decollo)",B="Equipaggio B (CA2 + FO2, rinforzo)";const seq=st.first==="A"?[A,B]:[B,A];who=st.turns==2?[...seq,...seq]:seq;}
  const n=who.length,len=Math.floor((we-ws-(n-1)*h)/n);const sl=[];let t=ws;
  for(let i=0;i<n;i++){sl.push({who:who[i],from:t,to:t+len,len});t+=len+h;}
  return {to,ld,ws,we,len,sl,h};}
function calc(){
  pills("rqCrew",st.crew,v=>{st.crew=+v;LS.set("crew",st.crew);});pills("rqTurns",st.turns,v=>{st.turns=+v;LS.set("turns",st.turns);});pills("rqFirst",st.first,v=>{st.first=v;LS.set("first",v);});
  $r("rq4").hidden=st.crew!=4;$r("rq3").hidden=st.crew!=3;
  $r("rqOrd").innerHTML=st.ord.map((x,i)=>`<button data-i="${i}">${i+1}. ${NM[x]||x}</button>`).join("")+(st.ord.join()!=="AUG,OP1,OP2"?` <button data-reset="1">Ordine OM-A</button>`:"");
  const rb=$r("rqOrd").querySelector("[data-reset]");if(rb)rb.onclick=()=>{st.ord=["AUG","OP1","OP2"];LS.set("ord",st.ord);calc();};
  $r("rqOrd").querySelectorAll("button[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(i>0){const o=st.ord;[o[i-1],o[i]]=[o[i],o[i-1]];LS.set("ord",o);calc();}});
  LS.set("to",$r("rqTo").value);LS.set("ld",$r("rqLd").value);LS.set("m",[$r("rqA").value,$r("rqB").value,$r("rqH").value]);
  const P=plan();const out=$r("rqOut");
  if(!P){out.innerHTML="<p class='note'>Scrivi decollo e atterraggio (es. 23:25 e 15:50).</p>";return;}
  if(P.len<30){out.innerHTML=`<p class="err">Tempo disponibile troppo corto (${dur(Math.max(0,P.len))} a turno): rivedi orari o margini.</p>`;return;}
  const n=P.to+(Date.now()-anchor(P.to))/60000;
  const cur=P.sl.find(s=>n>=s.from&&n<s.to),next=P.sl.find(s=>s.from>n);
  const dxb=m=>fmt(m+240);
  out.innerHTML=`<p class="note">Tempo per il riposo: ${fmt(P.ws)}–${fmt(P.we)}Z (${dur(P.we-P.ws)}), <b>${P.sl.length} turni da ${dur(P.len)}</b>, ${P.h?dur(P.h)+" di passaggio consegne tra un turno e l'altro":"senza passaggio consegne"}.</p>`+
   `<div class="rq-slots">${P.sl.map((s,i)=>`<div class="rq-slot${s===cur?" now":""}"><div class="s">Turno ${i+1}</div><div class="who">${s.who}</div><div class="t">${fmt(s.from)}–${fmt(s.to)}Z</div><div class="s">${dur(s.len)} · ora Dubai ${dxb(s.from)}–${dxb(s.to)}</div></div>`).join("")}</div>`+
   (()=>{const per=P.len*(st.crew==4?st.turns:1);const std=st.crew==3?st.ord.join()==="AUG,OP1,OP2":st.first==="B";
     return `<p class="note">${std?"Ordine come da strategia OM-A 7.7.1.3":"Ordine diverso dalla strategia OM-A 7.7.1.3 (rinforzo per primo): se lo cambi, avvisa i colleghi almeno 24 h prima del report"}. Riposo a pilota: <b>${dur(per)}</b>${per<180?` — <span class="err">sotto le 3 h: niente estensione dell'FDP per in-flight relief (OM-A 7.7.1.4)</span>`:" — almeno 3 h: estensione FDP possibile (OM-A 7.7.1.4)"}.</p>`;})()+
   (cur?`<div class="rq-now">Ora riposa: ${cur.who} · sveglia alle ${fmt(cur.to)}Z (tra ${dur(cur.to-n)})</div>`:next?`<div class="rq-now">Prossimo turno: ${next.who} alle ${fmt(next.from)}Z (tra ${dur(next.from-n)})</div>`:"");
}
function text(){const P=plan();if(!P)return "";return `Riposo equipaggio di condotta (UTC)\nDecollo ${fmt(P.to)}Z · atterraggio ${fmt(P.ld)}Z\n`+P.sl.map((s,i)=>`${i+1}. ${s.who}: ${fmt(s.from)}–${fmt(s.to)}Z (Dubai ${fmt(s.from+240)}–${fmt(s.to+240)})`).join("\n")+`\nSveglia 10 min prima della fine di ogni turno.`;}
function ics(){const P=plan();if(!P)return;const a0=anchor(P.to);const n=P.to+(Date.now()-a0)/60000;const z=m=>{const t=new Date(a0+(m-P.to)*60000);return t.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");};
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//EK Prep//Riposo//IT"];
  P.sl.forEach((s,i)=>{L.push("BEGIN:VEVENT","UID:ekrest-"+i+"-"+Date.now()+"@ekprep","DTSTAMP:"+z(n),"DTSTART:"+z(s.from),"DTEND:"+z(s.to),"SUMMARY:Riposo "+(i+1)+": "+s.who,
    "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Sveglia "+s.who,"TRIGGER;RELATED=END:-PT10M","END:VALARM","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Inizio riposo "+s.who,"TRIGGER:PT0M","END:VALARM","END:VEVENT");});
  L.push("END:VCALENDAR");const txt=L.join("\r\n"),name="Riposo_in_volo.ics";
  (async()=>{try{if(window.claude&&claude.use){const dl=await claude.use("downloads");if(dl){await dl.save({filename:name,data:new Blob([txt],{type:"text/calendar"})});return;}}}catch(e){}
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/calendar"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);})();
  $r("rqMsg").textContent="Apri il file e aggiungilo al Calendario: avvisa all'inizio di ogni turno e 10 minuti prima della sveglia.";}
function toFdp(){const P=plan();if(!P)return;const set=(id,v)=>{const e=$r(id);if(e){e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}};
  try{const o=ofp();if(o&&typeof fdpFromOfp==="function")fdpFromOfp();}catch(e){}
  const btn=document.querySelector('#fmode [data-v="act"]');btn&&btn.click();
  set("ato",fmt(P.to));set("aeta",fmt(P.ld));set("ahand",$r("rqH").value);set("aaft",$r("rqA").value);set("abef",$r("rqB").value);
  try{typeof actCalc==="function"&&actCalc();}catch(e){}const o=$r("fd-act");o&&o.scrollIntoView({block:"start"});
  $r("rqMsg").textContent="Orari copiati nel calcolo completo (In volo · orari reali): lì vedi FDP massimo e margine.";}
function fill(){const o=ofp();if(o){const key=(o.R.flight||"")+(o.R.date||"")+o.R.std;if(LS.get("ofpKey","")!==key){LS.set("ofpKey",key);$r("rqTo").value=fmt(o.to);setAnchorDate(o.to%1440,o.R.date);$r("rqLd").value=fmt(o.ld);}else if(!$r("rqTo").value){$r("rqTo").value=LS.get("to","")||fmt(o.to);$r("rqLd").value=LS.get("ld","")||fmt(o.ld);}
    }if(o){$r("rqSrc").textContent=`Dall'OFP ${o.R.flight||""} ${o.R.dep||""}–${o.R.dest||""}: decollo stimato STD+20 min, atterraggio + ET ${o.R.et}. Correggi con gli orari reali.`;}
  if(!o){$r("rqTo").value=$r("rqTo").value||LS.get("to","");$r("rqLd").value=$r("rqLd").value||LS.get("ld","");}
  const m=LS.get("m",null);if(m&&!LS.get("v2",false)){m[1]="1:00";LS.set("m",m);LS.set("v2",true);}if(m){$r("rqA").value=m[0];$r("rqB").value=m[1];$r("rqH").value=m[2];}calc();}
function wire(){setTimeout(()=>{const e=$r("abef");if(e&&!LS.get("abef1",false)){if(e.value==="0:50"){e.value="1:00";e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}LS.set("abef1",true);}},1500);const pane=$r("pane-fdp"),box=$r("rqBox");if(!pane||!box)return;const anchor=pane.querySelector("#fmode");pane.insertBefore(box,anchor||pane.firstChild);
  ["rqTo","rqLd","rqA","rqB","rqH"].forEach(id=>$r(id).addEventListener("input",()=>{calc();}));
  $r("rqNow").onclick=()=>{$r("rqTo").value=fmt(nowU());LS.set("anc",{to:hm($r("rqTo").value),ts:Date.now()});calc();};
  $r("rqCopy").onclick=async()=>{const t=text();try{await navigator.clipboard.writeText(t);$r("rqMsg").textContent="Copiato: incollalo nel messaggio al Purser.";}catch(e){$r("rqMsg").textContent=t;}};
  $r("rqIcs").onclick=ics;$r("rqFdp").onclick=toFdp;
  const t=$r("tab-fdp");t&&t.addEventListener("click",()=>setTimeout(fill,50));
  setInterval(()=>{if(!pane.hidden&&document.visibilityState==="visible")calc();},30000);fill();}
window.EKRest={calc,plan,fill};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();
/* ---- conv.html ---- */
var st=document.createElement("style");st.textContent="\n.cv-bar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px}\n.cv-bar button{border:1px solid var(--line);border-radius:999px;background:var(--chip);color:var(--ink);padding:8px 13px;font:600 .95rem var(--f-body);cursor:pointer}\n.cv-bar button[aria-pressed=true]{background:var(--navy);color:var(--sheet);border-color:var(--navy)}\n.cv-card{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--sheet);margin:0 0 14px;min-width:0}\n.cv-card h3{margin:0 0 8px;font:700 1.15rem var(--f-display)}\n.cv-in{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.cv-in input{font:600 1.5rem var(--f-mono);width:6.5em;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}\n.cv-units{display:inline-flex;flex-wrap:wrap;gap:0;border:1px solid var(--line);border-radius:10px;overflow:hidden}\n.cv-units button{border:0;border-right:1px solid var(--line);background:transparent;color:var(--ink);padding:9px 12px;font:600 1rem var(--f-body);cursor:pointer}\n.cv-units button:last-child{border-right:0}\n.cv-units button[aria-pressed=true]{background:var(--accent);color:var(--accent-ink)}\n.cv-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:12px}\n.cv-out div{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--bg);min-width:0}\n.cv-out b{display:block;font:700 1.45rem var(--f-mono);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}\n.cv-out span{color:var(--muted);font-size:.85rem}\n.cv-note{color:var(--muted);font-size:.86rem;margin:8px 0 0}\n.cv-tbls{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:10px}\n.cv-tbls table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}\n.cv-tbls th,.cv-tbls td{border-bottom:1px solid var(--line);padding:3px 6px;text-align:center}\n.cv-tbls td:first-child{font-weight:700}\n.cv-tbls caption{text-align:left;font-weight:700;padding:0 0 4px}\n.cv-res{margin-top:12px;padding:12px;border-radius:10px;background:var(--chip);font:600 1.05rem var(--f-body)}\n.cv-res b{font:700 1.5rem var(--f-mono)}\n";document.head.appendChild(st);
var d=document.createElement("div");d.innerHTML="<section class=\"sheet\" id=\"pane-conv\" hidden>\n  <p class=\"note\">Conversioni rapide, offline. Scrivi il valore, scegli l'unit\u00e0: vedi subito tutte le altre. Per visibilit\u00e0 e RVR ci sono anche i valori equivalenti Lido (1.7.7.1.3), che sono quelli da usare con le minime. Fanno fede carta Lido, OM-A e CCI.</p>\n  <div class=\"cv-bar\" id=\"cvCat\"></div>\n  <div class=\"cv-card\" id=\"cvBox\">\n    <h3 id=\"cvTitle\"></h3>\n    <div class=\"cv-in\"><input id=\"cvVal\" inputmode=\"decimal\" autocomplete=\"off\" aria-label=\"Valore\"><span class=\"cv-units\" id=\"cvUnits\"></span></div>\n    <div class=\"cv-out\" id=\"cvOut\"></div>\n    <p class=\"cv-note\" id=\"cvNote\"></p>\n    <div class=\"cv-tbls\" id=\"cvTbl\"></div>\n  </div>\n  <div class=\"cv-card\" id=\"cvTC\">\n    <h3>Correzione di temperatura (OM-C 10.4.1.2)</h3>\n    <div class=\"cv-in\" style=\"margin-bottom:8px\"><label style=\"min-width:9em;color:var(--muted)\">OAT aeroporto \u00b0C</label><input id=\"tcT\" inputmode=\"decimal\" placeholder=\"-10\" style=\"width:5em\"></div>\n    <div class=\"cv-in\"><label style=\"min-width:9em;color:var(--muted)\">Altezza sopra l'aeroporto ft</label><input id=\"tcH\" inputmode=\"decimal\" placeholder=\"1500\" style=\"width:5em\"><span class=\"note\">quota pubblicata \u2212 elevazione</span></div>\n    <div class=\"cv-res\" id=\"tcOut\">Inserisci temperatura e altezza.</div>\n    <p class=\"cv-note\">Prende la riga di temperatura pi\u00f9 fredda e la colonna di altezza pi\u00f9 alta (conservativo); sopra 5000 ft estrapola. Nessuna correzione con OAT sopra 0 \u00b0C, sotto vettori radar, su FL assegnato, o con OAT \u2265 minimo della carta. Non modificare FMS/FCU per meno di 100 ft, ma DA/MDA si corregge sempre. I due piloti calcolano indipendentemente (OM-A 8.3.20.2.20). Avvisa l'ATC.</p>\n  </div>\n</section>";while(d.firstChild)document.body.appendChild(d.firstChild);
(function(){
const $c=id=>document.getElementById(id);
const F=(x,d)=>{if(!isFinite(x))return"—";const a=Math.abs(x);const dd=d!=null?d:(a>=1000?0:a>=100?0:a>=10?1:2);return x.toLocaleString("it-IT",{maximumFractionDigits:dd,minimumFractionDigits:0});};
const fr=v=>{const s=String(v).trim().replace(",",".");let m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/);if(m)return +m[1]+ m[2]/m[3];m=s.match(/^(\d+)\/(\d+)$/);if(m)return m[1]/m[2];const u={"¼":.25,"½":.5,"¾":.75,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875};m=s.match(/^(\d*)\s*([¼½¾⅛⅜⅝⅞])$/);if(m)return (+m[1]||0)+u[m[2]];return parseFloat(s);};
const smFrac=sm=>{if(!isFinite(sm))return"—";const w=Math.floor(sm+1e-9),r=sm-w;const fs=[[0,""],[.125,"⅛"],[.25,"¼"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[.75,"¾"],[.875,"⅞"],[1,""]];let best=fs[0];for(const f of fs)if(Math.abs(r-f[0])<Math.abs(r-best[0]))best=f;const ww=best[0]===1?w+1:w;return (ww?ww:"")+(best[1]?(ww?" ":"")+best[1]:"")||"0";};
const RVR=[[300,"75"],[600,"175"],[700,"200"],[1000,"300"],[1200,"350"],[1400,"450"],[1600,"500"],[1800,"550"],[2000,"600"],[2400,"700–750"],[3000,"900"],[4000,"1200"],[5000,"1500"],[6000,"1900"]];
const VIS=[["¼","400–500"],["½","550–800"],["⅝","900–1100"],["¾","1200–1300"],["⅞","1400"],["1","1500–1700"],["1¼","1900–2000"],["1½","2400"],["2","2800–3200"],["3","4400–4800"],["4","6000–6400"],["5","7600–8000"],["6+","9200+"]];
const tbl=(cap,hd,rows)=>`<table><caption>${cap}</caption><thead><tr>${hd.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
// each category: units [key,label,toBase,fromBase], base unit is the first
const C={
 vis:{t:"Visibilità",u:[["sm","SM",v=>v*1609.344],["m","m",v=>v],["km","km",v=>v*1000],["ft","ft",v=>v*0.3048]],def:"sm",
   out:b=>[[smFrac(b/1609.344)+" SM","statute miles ("+F(b/1609.344,2)+")"],[F(b,0)+" m","metri"],[F(b/1000,2)+" km","chilometri"],[F(b/0.3048,0)+" ft","piedi"]],
   note:"Valori matematici. Per minime e approach ban usa i valori equivalenti Lido qui sotto (es. ½ SM → Lido 550–800 m, non il calcolo 805 m). La visibilità METAR non è RVR: per la CMV vedi OM-A.",
   tbl:()=>tbl("Visibilità SM → m (Lido)",["SM","m"],VIS)+tbl("RVR ft → m (Lido)",["ft","m"],RVR)},
 rvr:{t:"RVR",u:[["ft","ft",v=>v*0.3048],["m","m",v=>v]],def:"ft",
   out:b=>{const ft=b/0.3048;const ex=RVR.find(r=>Math.abs(r[0]-ft)<1);let lido;if(ex)lido=[ex[1]+" m","valore Lido per "+ex[0]+" ft"];else{const lo=[...RVR].reverse().find(r=>r[0]<ft),hi=RVR.find(r=>r[0]>ft);lido=[(lo?lo[1]:"—")+" / "+(hi?hi[1]:"—")+" m","Lido tra "+(lo?lo[0]:"?")+" e "+(hi?hi[0]:"?")+" ft"];}return[[F(b,0)+" m","metri (matematico)"],[F(ft,0)+" ft","piedi"],lido];},
   note:"In USA e Canada l'RVR è in piedi. Canada: ½ SM = RVR 2600 ft, ¾ SM = 4000 ft, 1 SM = 5000 ft (Lido 3.30.4.1.5).",
   tbl:()=>tbl("RVR ft → m (Lido)",["ft","m"],RVR)+tbl("Canada VIS ↔ RVR",["SM","RVR ft"],[["¼","1400"],["½","2600"],["¾","4000"],["1","5000"]])},
 alt:{t:"Quote e altezze",u:[["ft","ft",v=>v],["m","m",v=>v/0.3048],["fl","FL",v=>v*100]],def:"ft",
   out:b=>[[F(b,0)+" ft","piedi"],[F(b*0.3048,0)+" m","metri"],["FL"+String(Math.round(b/100)).padStart(3,"0"),"flight level (con 1013)"]],
   note:"Cina: l'autorizzazione è in metri, ma si vola il valore in piedi della tabella Lido (es. 8900 m = FL291, 9800 m = FL321, 10700 m = FL351, 11600 m = FL381). Vedi briefing area.",
   tbl:()=>tbl("m → ft",["m","ft"],[300,600,900,1200,1500,1800,2400,3000,3600,4800,6000].map(m=>[m,Math.round(m/0.3048)]))},
 qnh:{t:"QNH",u:[["hpa","hPa",v=>v],["inhg","inHg",v=>v*33.8639],["mmhg","mmHg",v=>v*1.33322]],def:"inhg",
   out:b=>[[F(b,0)+" hPa","ettopascal"],[(b/33.8639).toFixed(2)+" inHg","pollici di mercurio"],[F(b/1.33322,0)+" mmHg","millimetri di mercurio"]],
   note:"1 inHg = 33,86 hPa · 1 mmHg = 1,333 hPa · 29.92 inHg = 1013 hPa. Canada: oltre 31.00 inHg procedura speciale (Lido 3.30.6.3).",
   tbl:()=>{const r=[];for(let b=29.0;b<=30.51;b+=0.1)r.push([b.toFixed(2),Math.round(b*33.8639)]);return tbl("inHg → hPa",["inHg","hPa"],r)+tbl("mmHg → hPa",["mmHg","hPa"],[730,740,745,750,755,760,765,770,780].map(m=>[m,Math.round(m*1.33322)]));}},
 temp:{t:"Temperatura",u:[["c","°C",v=>v],["f","°F",v=>(v-32)*5/9]],def:"f",
   out:b=>[[F(b,1)+" °C","Celsius"],[F(b*9/5+32,1)+" °F","Fahrenheit"]],note:"°C = (°F − 32) × 5/9.",
   tbl:()=>tbl("°F → °C",["°F","°C"],[-4,5,14,23,32,41,50,59,68,77,86,95,104].map(f=>[f,Math.round((f-32)*5/9)]))},
 wind:{t:"Vento e velocità",u:[["kt","kt",v=>v],["kmh","km/h",v=>v/1.852],["ms","m/s",v=>v*1.94384],["mph","mph",v=>v/1.15078]],def:"ms",
   out:b=>[[F(b,0)+" kt","nodi"],[F(b*1.852,0)+" km/h","chilometri/ora"],[F(b/1.94384,1)+" m/s","metri/secondo"],[F(b*1.15078,0)+" mph","miglia/ora"]],
   note:"Russia e Cina possono dare il vento in m/s: 1 m/s ≈ 2 kt.",tbl:()=>tbl("m/s → kt",["m/s","kt"],[2,4,5,6,8,10,12,15,20,25].map(v=>[v,Math.round(v*1.94384)]))},
 dist:{t:"Distanze",u:[["nm","NM",v=>v*1852],["km","km",v=>v*1000],["sm","SM",v=>v*1609.344],["m","m",v=>v],["ft","ft",v=>v*0.3048]],def:"nm",
   out:b=>[[F(b/1852,1)+" NM","miglia nautiche"],[F(b/1000,1)+" km","chilometri"],[F(b/1609.344,1)+" SM","miglia terrestri"],[F(b,0)+" m","metri"],[F(b/0.3048,0)+" ft","piedi"]],note:"Lunghezze pista spesso in ft in USA/Canada: 10000 ft = 3048 m."},
 mass:{t:"Pesi",u:[["kg","kg",v=>v],["t","t",v=>v*1000],["lb","lb",v=>v*0.45359237]],def:"lb",
   out:b=>[[F(b,0)+" kg","chilogrammi"],[F(b/1000,1)+" t","tonnellate"],[F(b/0.45359237,0)+" lb","libbre"]],note:"1 kg = 2,2046 lb."},
 fuel:{t:"Carburante",u:[["kg","kg",v=>v],["l","litri",null],["usg","USG",null],["lb","lb",v=>v*0.45359237]],def:"l",dens:true,
   out:(b,d)=>[[F(b,0)+" kg","chilogrammi"],[F(b/d,0)+" L","litri"],[F(b/d/3.78541,0)+" USG","galloni USA"],[F(b/0.45359237,0)+" lb","libbre"]],
   note:"Densità dalla ricevuta del rifornimento (tipico Jet A-1 0,78–0,82 kg/L). Controllo rifornimento e discrepanze: OM-A/FCOM."}
};
const S={cat:"vis",unit:null,dens:0.8};
try{const s=JSON.parse(localStorage.getItem("ekconv")||"{}");Object.assign(S,s);}catch(e){}
function save(){try{localStorage.setItem("ekconv",JSON.stringify({cat:S.cat,dens:S.dens}));}catch(e){}}
function render(){const c=C[S.cat];if(!S.unit||!c.u.find(u=>u[0]===S.unit))S.unit=c.def;
  $c("cvCat").innerHTML=Object.entries(C).map(([k,v])=>`<button data-c="${k}" aria-pressed="${k===S.cat}">${v.t}</button>`).join("");
  $c("cvTitle").textContent=c.t;
  $c("cvUnits").innerHTML=c.u.map(u=>`<button data-u="${u[0]}" aria-pressed="${u[0]===S.unit}">${u[1]}</button>`).join("")+(c.dens?`<label style="margin-left:10px;color:var(--muted)">densità <input id="cvDens" value="${S.dens}" inputmode="decimal" style="font:600 1rem var(--f-mono);width:4.2em;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)"> kg/L</label>`:"");
  $c("cvNote").textContent=c.note||"";$c("cvTbl").innerHTML=c.tbl?c.tbl():"";
  if(c.dens)$c("cvDens").addEventListener("input",e=>{const d=fr(e.target.value);if(d>0.5&&d<1){S.dens=d;save();calc();}});
  calc();}
function calc(){const c=C[S.cat],v=fr($c("cvVal").value);if(!isFinite(v)){$c("cvOut").innerHTML="";return;}
  const u=c.u.find(x=>x[0]===S.unit);let b;
  if(c.dens){b=S.unit==="l"?v*S.dens:S.unit==="usg"?v*3.78541*S.dens:u[2](v);$c("cvOut").innerHTML=c.out(b,S.dens).map(o=>`<div><b>${o[0]}</b><span>${o[1]}</span></div>`).join("");return;}
  b=u[2](v);$c("cvOut").innerHTML=c.out(b).map(o=>`<div><b>${o[0]}</b><span>${o[1]}</span></div>`).join("");}
// OM-C 10.4.1.2 table
const TH=[200,300,400,500,600,700,800,900,1000,1500,2000,3000,4000,5000];
const TT={0:[20,20,30,30,40,40,50,50,60,90,120,170,230,280],"-10":[20,30,40,50,60,70,80,90,100,150,200,290,390,490],"-20":[30,50,60,70,90,100,120,130,140,210,280,420,570,710],"-30":[40,60,80,100,120,140,150,170,190,280,380,570,760,950],"-40":[50,80,100,120,150,170,190,220,240,360,480,720,970,1210],"-50":[60,90,120,150,180,210,240,270,300,450,590,890,1190,1500]};
function tc(){const t=fr($c("tcT").value),h=fr($c("tcH").value),o=$c("tcOut");
  if(!isFinite(t)||!isFinite(h)||h<=0){o.textContent="Inserisci temperatura e altezza.";return;}
  if(t>0){o.innerHTML="OAT sopra 0 °C: <b>nessuna correzione</b>.";return;}
  if(t<-50){o.textContent="Sotto −50 °C: fuori tabella OM-C.";return;}
  const row=Math.max(-50,-10*Math.ceil(-t/10-1e-9));const r=TT[String(row)];let corr,col;
  if(h<=5000){const i=TH.findIndex(x=>x>=h);col=TH[i];corr=r[i];}else{const slope=(r[13]-r[12])/1000;corr=Math.round(r[13]+(h-5000)*slope);col="estrapolato";}
  o.innerHTML=`Correzione <b>+${corr} ft</b> · quota corretta <b>${F(h+corr,0)} ft</b> sopra l'aeroporto<br><span class="note">riga ${row} °C, colonna ${col}${typeof col==="number"?" ft":""}${corr<100?" · meno di 100 ft: non toccare FMS/FCU (ma correggi DA/MDA)":""}</span>`;}
function showConv(){document.querySelectorAll("nav [role=tab]").forEach(b=>b.setAttribute("aria-selected",String(b.id==="tab-conv")));
  document.querySelectorAll("section.sheet").forEach(s=>{s.hidden=s.id!=="pane-conv";});render();}
function wire(){const nav=document.querySelector("nav[role=tablist]");if(!nav||$c("tab-conv"))return;
  const b=document.createElement("button");b.setAttribute("role","tab");b.id="tab-conv";b.setAttribute("aria-selected","false");b.textContent="Conversioni";
  const ref=document.getElementById("tab-ask");ref&&ref.parentNode===nav?nav.insertBefore(b,ref):nav.appendChild(b);b.addEventListener("click",showConv);
  nav.addEventListener("click",e=>{const t=e.target.closest("[role=tab]");if(t&&t!==b){b.setAttribute("aria-selected","false");$c("pane-conv").hidden=true;}});
  const pane=$c("pane-conv"),last=[...document.querySelectorAll("section.sheet")].filter(s=>s!==pane).pop();if(last&&last.parentNode)last.parentNode.insertBefore(pane,last.nextSibling);
  $c("cvCat").addEventListener("click",e=>{const x=e.target.closest("[data-c]");if(x){S.cat=x.dataset.c;S.unit=null;save();render();}});
  $c("cvUnits").addEventListener("click",e=>{const x=e.target.closest("[data-u]");if(x){S.unit=x.dataset.u;render();}});
  $c("cvVal").addEventListener("input",calc);$c("tcT").addEventListener("input",tc);$c("tcH").addEventListener("input",tc);
  if(typeof window.show==="function"&&!window.show.__ekc){const o=window.show;const w=function(){$c("pane-conv").hidden=true;b.setAttribute("aria-selected","false");return o.apply(this,arguments);};w.__ekc=1;w.__ek=o.__ek;window.show=w;try{show=w;}catch(e){}}
  render();}
window.EKConv={show:showConv};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wire);else wire();
})();
})();