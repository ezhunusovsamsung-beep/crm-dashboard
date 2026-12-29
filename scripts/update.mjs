// CRM audit pipeline — автообновление дашборда из Битрикс24.
// Логика 1:1 из регламента crm-audit-pipeline-current-2026-12-09.md (ШАГ 1 + ШАГ 2).
// Запуск: BITRIX_WEBHOOK=<вебхук> node scripts/update.mjs  (из корня репозитория)
// Если хоть одна проверка не сходится — файл НЕ меняется, выход с ошибкой.
import fs from 'node:fs';
const BASE = process.env.BITRIX_WEBHOOK;
if (!BASE) { console.error('Нет секрета BITRIX_WEBHOOK'); process.exit(1); }
const OLD = fs.readFileSync('index.html', 'utf8');

function litEnd(s,i){let d=0,q=null;for(let k=i;k<s.length;k++){const c=s[k];if(q){if(c==='\\'){k++;continue;}if(c===q)q=null;continue;}if(c==='"'||c==='\''||c==='`'){q=c;continue;}if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(d===0)return k+1;}}throw new Error('litEnd fail');}
function getVar(s,name){const m=new RegExp('var '+name+'\\s*=\\s*').exec(s);if(!m)throw new Error('no var '+name);const a=m.index+m[0].length;const b=litEnd(s,a);return JSON.parse(s.slice(a,b));}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(m,p){for(let k=0;k<5;k++){try{const r=await fetch(BASE+m+'.json',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(p)});const j=await r.json();if(j.error){await sleep(1200*(k+1));continue;}return j;}catch(e){await sleep(1200*(k+1));}}throw new Error('api fail '+m);}
const TEAMS=['Уральск','Костанай','Актобе','Команда А','Команда В'];
const T2={'Уральск':[74614,68892,68658,80412,68432],'Костанай':[79136,87528,91352,89968],'Актобе':[30114,19757,68918,68940],'Команда А':[8837,56294,79404,87116,87118,92882],'Команда В':[9913,68434,81848,68700,89512]};
const IDS=[];const TEAM_OF={};for(const t of TEAMS)for(const i of T2[t]){IDS.push(i);TEAM_OF[i]=t;}
const CCT='Колл-центр';const CCIDS=[68576,68534];const TEAMSL=[...TEAMS,CCT];const T2L={...T2,[CCT]:CCIDS};const TEAM_OF_L={...TEAM_OF};CCIDS.forEach(i=>TEAM_OF_L[i]=CCT);const IDSL=[...IDS,...CCIDS];
const EXCL=[68746];const UPD=[68576,1122,68534,73670,68654];
const OLDM=getVar(OLD,'MOP_DATA');if(OLDM.length!==IDS.length)throw new Error('roster len '+OLDM.length);const NAMES={};IDS.forEach((id,i)=>NAMES[id]=OLDM[i].name);NAMES[68576]='Назерке Қурас';NAMES[68534]='Евгения Мусаева';
const now=new Date(Date.now()+5*3600e3),H5=5*3600e3,D=86400e3,SH=6*3600e3;
const dayStart=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-H5;
const dow=(now.getUTCDay()+6)%7;const weekStart=dayStart-dow*D;const monthStart=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)-H5;
const nextMon=weekStart+7*D,laterFrom=weekStart+14*D;const cut=Math.min(monthStart,weekStart)-SH;const isoCut=new Date(cut+H5).toISOString().slice(0,10);
const pad=n=>String(n).padStart(2,'0');
const almaty=pad(now.getUTCDate())+'.'+pad(now.getUTCMonth()+1)+'.'+now.getUTCFullYear()+' '+pad(now.getUTCHours())+':'+pad(now.getUTCMinutes());
const ddmm=ms=>{const d=new Date(ms+H5);return pad(d.getUTCDate())+'.'+pad(d.getUTCMonth()+1);};
async function cursor(method,base){let all=[],last=0;for(;;){const p={...base,'order[ID]':'ASC','filter[>ID]':last,start:-1};const j=await api(method,p);const r=j.result||[];if(!r.length)break;all=all.concat(r);last=r[r.length-1].ID;if(r.length<50)break;}return all;}
const dealsP=Promise.all(IDS.map(async id=>{const r=await cursor('crm.deal.list',{'filter[STAGE_SEMANTIC_ID]':'P','filter[ASSIGNED_BY_ID]':id,'select[0]':'ID','select[1]':'CATEGORY_ID'});return r.map(d=>({id:+d.ID,cat:+d.CATEGORY_ID,mop:id}));}));
const actsP=(async()=>{const mind={};let scanned=0,matched=0,last=0;for(;;){const j=await api('crm.activity.list',{'filter[COMPLETED]':'N','filter[OWNER_TYPE_ID]':2,'select[0]':'ID','select[1]':'OWNER_ID','select[2]':'DEADLINE','select[3]':'RESPONSIBLE_ID','order[ID]':'ASC','filter[>ID]':last,start:-1});const r=j.result||[];if(!r.length)break;for(const a of r){scanned++;if(EXCL.includes(+a.RESPONSIBLE_ID))continue;const ts=a.DEADLINE?Date.parse(a.DEADLINE):NaN;if(isNaN(ts))continue;matched++;const o=+a.OWNER_ID;if(!(o in mind)||ts<mind[o])mind[o]=ts;}last=r[r.length-1].ID;if(r.length<50)break;}return {mind,scanned,matched};})();
const limP=Promise.all(IDS.map(async id=>{const c=await api('crm.contact.list',{'filter[ASSIGNED_BY_ID]':id,'select[0]':'ID',start:0});const k=await api('crm.company.list',{'filter[ASSIGNED_BY_ID]':id,'select[0]':'ID',start:0});return {id,contacts:+c.total,companies:+k.total};}));
const leadsP=(async()=>{const st={},so={};for(const [e,o] of [['STATUS',st],['SOURCE',so]]){const j=await api('crm.status.list',{'filter[ENTITY_ID]':e});for(const s of j.result||[])o[s.STATUS_ID]=s.NAME;}
const sel={'select[0]':'ID','select[1]':'ASSIGNED_BY_ID','select[2]':'STATUS_ID','select[3]':'DATE_CREATE','select[4]':'SOURCE_ID','select[5]':'COMMENTS'};
const first=await api('crm.lead.list',{'filter[>=DATE_CREATE]':isoCut+'T00:00:00+05:00','order[ID]':'ASC',...sel,start:0});
let all=first.result||[];
if(all.length>=50){let last=all[all.length-1].ID;for(;;){const j=await api('crm.lead.list',{'order[ID]':'ASC','filter[>ID]':last,...sel,start:-1});const r=j.result||[];if(!r.length)break;all=all.concat(r);last=r[r.length-1].ID;if(r.length<50)break;}}
// Правило Ермека (11.12.2026): лид ИЗ ЗВОНКА (МОП позвонил / клиент позвонил) с фразой «не квал» в комментарии
// (поле или лента) не учитывается. Маркетинговые лиды (Instagram, WhatsApp, формы, Kolesa) это правило не трогает.
const CALL_SRC=new Set(['RC_GENERATOR','CALL','8','20','44']); // Мои звонки, Мои Звонки - Android, Входящий 700 111 22 55 / 700 599 69 69 / 700 599 69 00
const NQ_RE=/(^|[^а-яёa-z])не квал(?![а-яёa-z])/i; // ровно «не квал», без вариаций
const nq=new Set();
const mine=all.filter(l=>TEAM_OF_L[+l.ASSIGNED_BY_ID]&&CALL_SRC.has(String(l.SOURCE_ID)));
for(const l of mine)if(NQ_RE.test(l.COMMENTS||''))nq.add(+l.ID);
for(let i=0;i<mine.length;i+=50){const chunk=mine.slice(i,i+50);const p={};chunk.forEach((l,k)=>{p['cmd[c'+k+']']='crm.timeline.comment.list?'+new URLSearchParams({'filter[ENTITY_TYPE]':'lead','filter[ENTITY_ID]':l.ID,'select[0]':'COMMENT'});});
const b=await api('batch',p);const res=(b.result&&b.result.result)||{};const err=(b.result&&b.result.result_error)||{};if(Object.keys(err).length)throw new Error('batch comments error');
chunk.forEach((l,k)=>{if((res['c'+k]||[]).some(c=>NQ_RE.test(c.COMMENT||'')))nq.add(+l.ID);});}
return {all:all.filter(l=>!nq.has(+l.ID)),st,so,nq:nq.size};})();
// Передачи от маркетинга (Мусаева 68534, Назерке 68576) — по истории изменений Битрикса
// (REST 3.0: crm.contact.history.list / crm.lead.history.list, поле «Ответственный»). Правило Ермека 15.12.2026.
// Найденные передачи хранятся в index.html (NAZ_SEEN — контакты, REP_SEEN — повторные лиды, HIST_STATE.ts — до какого момента просмотрено),
// поэтому каждый запуск запрашивает историю только за последние часы.
const MK=[68534,68576];
const V3=BASE.replace('/rest/','/rest/api/');
async function v3(m,body){for(let k=0;k<8;k++){try{const r=await fetch(V3+m,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(j.error){if(k===7)throw new Error(m+': '+JSON.stringify(j.error).slice(0,200));await sleep(3000*(k+1));continue;}return j;}catch(e){if(k===7)throw e;await sleep(3000*(k+1));}}}
const isoA=ms=>new Date(ms+H5).toISOString().slice(0,19)+'+05:00';
async function histChunk(m,a,b){let out=[],page=1;for(;;){const j=await v3(m,{select:['ownerId','createdTime','authorId','newValue'],filter:[['fieldName','ASSIGNED_BY_ID'],['createdTime','>=',isoA(a)],['createdTime','<',isoA(b)]],order:{id:'ASC'},pagination:{page,limit:50}});const it=(j.result&&j.result.items)||[];out=out.concat(it.filter(x=>MK.includes(+x.authorId)));if(it.length<50)break;if(++page>200)throw new Error('history pages');}return out;}
async function assignHist(m,fromMs,toMs){const res=[];for(let x=fromMs;x<toMs;x+=D)res.push(...await histChunk(m,x,Math.min(x+D,toMs)));return res;}
const HIST_IDS=[...new Set(Object.keys(TEAM_OF_L).map(Number))];
const histP=(async()=>{
 let HS={ts:0};try{HS=getVar(OLD,'HIST_STATE')}catch(e){}
 const seed=!!HS.ts; const histFrom=seed?Math.max(cut,HS.ts-2*3600e3):cut; const histTo=Date.now()+60e3;
 const NAME2ID={};for(const id of HIST_IDS){const u=(((await api('user.get',{ID:id}))||{}).result||[])[0]||{};NAME2ID[[u.NAME,u.SECOND_NAME,u.LAST_NAME].filter(Boolean).join(' ')]=id;NAME2ID[[u.NAME,u.LAST_NAME].filter(Boolean).join(' ')]=id;}
 const hc=await assignHist('crm.contact.history.list',histFrom,histTo);
 const hl=await assignHist('crm.lead.history.list',histFrom,histTo);
 const c=new Map(),l=new Map();
 if(seed){for(const e of getVar(OLD,'NAZ_SEEN'))if(e[1]>=cut)c.set(e[0],e);let RS=[];try{RS=getVar(OLD,'REP_SEEN')}catch(e){}for(const e of RS)if(e[1]>=cut)l.set(e[0],e);}
 const put=(m,id,e)=>{const pr=m.get(id);if(!pr||e[1]>=pr[1])m.set(id,e);};
 for(const x of hc){const o=NAME2ID[x.newValue];if(!o)continue;put(c,+x.ownerId,[+x.ownerId,Date.parse(x.createdTime),o,+x.authorId]);}
 // лиды: повторный = лиду больше 24 ч на момент передачи (новые ночные лиды передаются в течение суток)
 const lt=[];for(const x of hl){const o=NAME2ID[x.newValue];if(!o)continue;lt.push([+x.ownerId,Date.parse(x.createdTime),o,+x.authorId]);}
 const ids=[...new Set(lt.map(e=>e[0]))];const cr={};
 for(let i=0;i<ids.length;i+=50){const p={};ids.slice(i,i+50).forEach((id,k)=>{p['cmd[c'+k+']']='crm.lead.get?id='+id;});const b=await api('batch',p);const rr=(b.result&&b.result.result)||{};ids.slice(i,i+50).forEach((id,k)=>{if(rr['c'+k])cr[id]=Date.parse(rr['c'+k].DATE_CREATE);});}
 for(const e of lt){if(!(e[0] in cr))continue;if(e[1]-cr[e[0]]>=D)put(l,e[0],e);else if(l.has(e[0])&&l.get(e[0])[1]<e[1])l.delete(e[0]);}
 return {c,l,state:{ts:histTo},scanned:[hc.length,hl.length]};})();
const [deals,A,lim,LD,H]=await Promise.all([dealsP,actsP,limP,leadsP,histP]);
const NAZ_SEEN=[...H.c.values()].filter(e=>TEAM_OF[e[2]]).sort((a,b)=>a[0]-b[0]);
const bucket=ts=>ts===undefined?'none':ts<dayStart?'overdue':ts<dayStart+D?'today':ts<nextMon?'week':ts<laterFrom?'nextWeek':'later';
const mk=()=>({overdue:0,today:0,week:0,nextWeek:0,later:0,none:0});
const DATA={spec:{},repeat:{}};for(const t of TEAMS){DATA.spec[t]=mk();DATA.repeat[t]=mk();}
const mopAgg={};IDS.forEach(i=>mopAgg[i]={overdue:0,none:0,deals:0});
let specCount=0,repeatCount=0;const DEAL_ITEMS={m:IDS.map(i=>NAMES[i]),o:[],n:[],t:[]};
for(const d of deals.flat()){if(d.cat!==51)mopAgg[d.mop].deals++;const k=d.cat===0?'spec':d.cat===51?'repeat':null;if(!k)continue;if(k==='spec')specCount++;else repeatCount++;const b=bucket(A.mind[d.id]);DATA[k][TEAM_OF[d.mop]][b]++;if(b==='overdue'){mopAgg[d.mop].overdue++;DEAL_ITEMS.o.push([IDS.indexOf(d.mop),d.id,k==='spec'?'s':'r',A.mind[d.id]]);}if(b==='today'){DEAL_ITEMS.t.push([IDS.indexOf(d.mop),d.id,k==='spec'?'s':'r',A.mind[d.id]]);}if(b==='none'){mopAgg[d.mop].none++;DEAL_ITEMS.n.push([IDS.indexOf(d.mop),d.id,k==='spec'?'s':'r']);}}
const MOP_DATA=IDS.map(i=>({team:TEAM_OF[i],name:NAMES[i],overdue:mopAgg[i].overdue,none:mopAgg[i].none}));
const limMap={};lim.forEach(l=>limMap[l.id]=l);
const LIMITS_DATA=IDS.map(i=>({team:TEAM_OF[i],name:NAMES[i],deals:mopAgg[i].deals,contacts:limMap[i].contacts,companies:limMap[i].companies}));
const GOOD=['CONVERTED'],BAD=['JUNK','UC_FO80S4','56','23'],REP=['UC_722953'];
const lbl=ms=>ddmm(ms-SH)+' 18:00';
const per=[{key:'today',label:'Сегодня',from:lbl(dayStart),ms:dayStart-SH},{key:'week',label:'Неделя',from:lbl(weekStart),ms:weekStart-SH},{key:'month',label:'Месяц',from:lbl(monthStart),ms:monthStart-SH}];
const LEADS_DATA={periods:per.map(p=>({key:p.key,label:p.label,from:p.from,ms:p.ms}))};
const leads=LD.all.filter(l=>TEAM_OF_L[+l.ASSIGNED_BY_ID]).map(l=>({id:+l.ID,o:+l.ASSIGNED_BY_ID,s:l.STATUS_ID,src:l.SOURCE_ID,ts:Date.parse(l.DATE_CREATE)}));
const REP_SEEN=[...H.l.values()].sort((a,b)=>a[0]-b[0]);const HIST_STATE=H.state;
const reLeads=REP_SEEN.filter(e=>TEAM_OF[e[2]]).map(e=>({id:e[0],o:e[2],ts:e[1]}));
const REP_NAME='Повторное обращение (старый лид передан маркетингом)';
const kOf=s=>GOOD.includes(s)?'good':BAD.includes(s)?'bad':REP.includes(s)?'repeat':'work';
const NAZ_NAME='Переданный контакт (смена ответственного)';
for(const p of per){const teams={},mops={},stc={},soc={};for(const t of TEAMSL){teams[t]={total:0,good:0,bad:0,repeat:0,work:0,naz:0};mops[t]=T2L[t].map(i=>({name:NAMES[i],total:0,good:0,bad:0,repeat:0,work:0,naz:0}));}
for(const l of leads){if(!(l.ts>=p.ms))continue;const t=TEAM_OF_L[l.o];const m=mops[t][T2L[t].indexOf(l.o)];const k=kOf(l.s);for(const o of [teams[t],m]){o.total++;o[k]++;}const sn=LD.st[l.s]||l.s;stc[sn]=(stc[sn]||0)+1;const sr=LD.so[l.src]||l.src||'—';(soc[sr]=soc[sr]||{name:sr,total:0,good:0});soc[sr].total++;if(k==='good')soc[sr].good++;}
for(const r of reLeads){if(!(r.ts>=p.ms))continue;const t=TEAM_OF[r.o];const m=mops[t][T2L[t].indexOf(r.o)];for(const o of [teams[t],m]){o.total++;o.repeat++;}stc[REP_NAME]=(stc[REP_NAME]||0)+1;}
for(const e of NAZ_SEEN){if(!(e[1]>=p.ms))continue;const t=TEAM_OF[e[2]];const m=mops[t][T2L[t].indexOf(e[2])];for(const o of [teams[t],m]){o.naz++;o.total++;o.work++;}stc[NAZ_NAME]=(stc[NAZ_NAME]||0)+1;}
LEADS_DATA[p.key]={teams,mops,statuses:Object.entries(stc).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count),sources:Object.values(soc).sort((a,b)=>b.total-a.total).slice(0,8)};}
const cm={good:'g',bad:'b',repeat:'r',work:'w'};
const LEAD_ITEMS={m:IDSL.map(i=>NAMES[i]),i:[...leads.filter(l=>l.ts>=cut).map(l=>['l',l.id,l.ts,IDSL.indexOf(l.o),cm[kOf(l.s)]]),...reLeads.filter(r=>r.ts>=cut).map(r=>['l',r.id,r.ts,IDSL.indexOf(r.o),'r']),...NAZ_SEEN.filter(e=>e[1]>=cut).map(e=>['c',e[0],e[1],IDSL.indexOf(e[2]),'n'])]};
const R={almaty,DATA,MOP_DATA,LIMITS_DATA,LEADS_DATA,NAZ_SEEN,REP_SEEN,HIST_STATE,LEAD_ITEMS,DEAL_ITEMS,specCount,repeatCount,scanned:A.scanned,matched:A.matched};

// ---- ШАГ 2 ----
const src=OLD;let s=src;const chk={};
function setVar(name,v){const m=new RegExp('var '+name+'\\s*=\\s*').exec(s);if(!m)throw new Error('no var '+name);const a=m.index+m[0].length;const b=litEnd(s,a);s=s.slice(0,a)+JSON.stringify(v)+s.slice(b);}
const same=(a,b)=>{if(a===undefined||b===undefined)return true;return JSON.stringify(Object.keys(a))===JSON.stringify(Object.keys(b));};
const oL=getVar(src,'LIMITS_DATA'),oM=getVar(src,'MOP_DATA'),oD=getVar(src,'DATA'),oLD=getVar(src,'LEADS_DATA'),oLI=getVar(src,'LEAD_ITEMS');
const T='Уральск';
chk.struct=[same(oL[0],R.LIMITS_DATA[0]),same(oM[0],R.MOP_DATA[0]),same(oD,R.DATA),same(oD.spec[T],R.DATA.spec[T]),same(oLD,R.LEADS_DATA),same(oLD.today,R.LEADS_DATA.today),same(oLD.week.teams,R.LEADS_DATA.week.teams),same(oLD.week.teams[T],R.LEADS_DATA.week.teams[T]),same(oLD.week.mops[T][0],R.LEADS_DATA.week.mops[T][0]),same(oLD.periods[0],R.LEADS_DATA.periods[0]),same(oLD.week.sources[0],R.LEADS_DATA.week.sources[0]),same(oLD.week.statuses[0],R.LEADS_DATA.week.statuses[0]),same(oLI,R.LEAD_ITEMS)].every(Boolean);
for(const [k,v] of [['LIMITS_DATA',R.LIMITS_DATA],['MOP_DATA',R.MOP_DATA],['DATA',R.DATA],['LEADS_DATA',R.LEADS_DATA],['LEAD_ITEMS',R.LEAD_ITEMS],['NAZ_SEEN',R.NAZ_SEEN],['DEAL_ITEMS',R.DEAL_ITEMS],['REP_SEEN',R.REP_SEEN],['HIST_STATE',R.HIST_STATE]])setVar(k,v);
// Строка для приложения: просрочено = старые дела + сегодняшние, время которых прошло к срезу. APK берёт первую «var MOP_DATA» на странице.
const snapT=Math.floor(now.getTime()/6e4)*6e4-H5;const APP=R.MOP_DATA.map((m,i)=>({team:m.team,name:m.name,overdue:m.overdue+R.DEAL_ITEMS.t.filter(r=>r[0]===i&&r[3]<snapT).length}));
// вход для маркетинга: в приложении выбирает себя, my.js открывает проданную технику
APP.push({team:'Отдел маркетинга',name:'Евгения Мусаева',overdue:0});
chk.app=(s.match(/<!--APP var MOP_DATA: .*?; -->/g)||[]).length;s=s.replace(/<!--APP var MOP_DATA: .*?; -->/,()=>'<!--APP var MOP_DATA: '+JSON.stringify(APP)+'; -->');chk.appOver=APP.reduce((a,m)=>a+m.overdue,0);
const dm=s.match(/\d{2}\.\d{2}\.\d{4}\s*\d{2}:\d{2}/g)||[];chk.dateMatches=dm.length;chk.oldDate=dm[0];
s=s.replace(/\d{2}\.\d{2}\.\d{4}\s*\d{2}:\d{2}/,R.almaty);
const cnt=(x)=>s.split(x).length-1;
chk.title=cnt('<title>');chk.sw=cnt('serviceWorker');chk.lim=cnt('Лимиты нагрузки на МОП');chk.rl=cnt('function renderLeads');chk.LT=cnt('var LT=');
chk.lines=[s.split('\n').length,src.split('\n').length];chk.len=s.length;
const sum=o=>Object.values(o).reduce((a,t)=>a+Object.values(t).reduce((x,y)=>x+y,0),0);
chk.spec=[sum(R.DATA.spec),R.specCount];chk.rep=[sum(R.DATA.repeat),R.repeatCount];
const ov=Object.values(R.DATA.spec).concat(Object.values(R.DATA.repeat)).reduce((a,t)=>a+t.overdue,0);chk.ov=[ov,R.MOP_DATA.reduce((a,m)=>a+m.overdue,0)];
let bad=0;const scripts=[...s.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)];chk.scripts=scripts.length;for(const m of scripts){try{new Function(m[1]);}catch(e){bad++;}}chk.scriptErr=bad;
let tests=0,diff=0;const LDd=R.LEADS_DATA;
for(const p of LDd.periods){const mm=LDd[p.key];const flat=[];for(const t of TEAMSL)for(const m of mm.mops[t])flat.push(m);for(let i=0;i<R.LEAD_ITEMS.m.length;i++){const m=flat[i];if(m.name!==R.LEAD_ITEMS.m[i]){diff++;continue;}let tot=0,g=0,b=0,r=0,w=0,n=0;for(const it of R.LEAD_ITEMS.i){if(it[3]!==i||!(it[2]>=p.ms))continue;tot++;if(it[4]==='g')g++;else if(it[4]==='b')b++;else if(it[4]==='r')r++;else if(it[4]==='w')w++;else if(it[4]==='n'){n++;w++;}}tests++;if(m.total!==tot||m.good!==g||m.bad!==b||m.repeat!==r||m.work!==w||m.naz!==n)diff++;}}
chk.dealItems=[R.DEAL_ITEMS.o.length===R.MOP_DATA.reduce((a,m)=>a+m.overdue,0),R.DEAL_ITEMS.n.length===R.MOP_DATA.reduce((a,m)=>a+m.none,0),R.DEAL_ITEMS.t.length===Object.values(R.DATA.spec).concat(Object.values(R.DATA.repeat)).reduce((a,t)=>a+t.today,0)].every(Boolean);chk.tests=tests;chk.diff=diff;chk.mops=R.MOP_DATA.length;chk.itemsM=R.LEAD_ITEMS.m.length;
chk.ok = chk.struct && chk.dateMatches===1 && chk.title===1 && chk.sw===2 && chk.lim===2 && chk.rl===1 && chk.LT===1 && chk.lines[0]===chk.lines[1] && chk.spec[0]===chk.spec[1] && chk.rep[0]===chk.rep[1] && chk.ov[0]===chk.ov[1] && chk.scripts===1 && chk.scriptErr===0 && chk.diff===0 && chk.mops===IDS.length && chk.itemsM===IDSL.length && chk.dealItems && chk.app===1;

const L=R.LEADS_DATA;
const top=[...R.LIMITS_DATA].sort((a,b)=>b.contacts-a.contacts).slice(0,3).map(x=>x.name+' '+x.contacts);
const none=R.MOP_DATA.filter(m=>m.none>0).map(m=>m.name+' '+m.none);const over=R.MOP_DATA.filter(m=>m.overdue>0).map(m=>m.name+' '+m.overdue);
const tot=k=>{const o=TEAMSL.map(t=>L[k].teams[t]).reduce((a,t)=>({total:a.total+t.total,good:a.good+t.good,bad:a.bad+t.bad,repeat:a.repeat+t.repeat,work:a.work+t.work,naz:a.naz+t.naz}),{total:0,good:0,bad:0,repeat:0,work:0,naz:0});return Object.values(o).join('/');};
const tm=Object.fromEntries(TEAMSL.map(t=>[t,Object.values(L.today.teams[t]).join('/')]));
const summary={chk,almaty:R.almaty,top,none,over,today:tot('today'),week:tot('week'),month:tot('month'),tm,spec:R.specCount,rep:R.repeatCount,scanned:R.scanned,nqExcluded:LD.nq,reLeads:reLeads.length,nazSeen:NAZ_SEEN.length,histScanned:H.scanned};
console.log(JSON.stringify(summary,null,1));
if (!chk.ok) { console.error('ПРОВЕРКИ НЕ СОШЛИСЬ — сайт не обновлён'); process.exit(2); }
fs.writeFileSync('index.html', s);
fs.writeFileSync(process.env.GITHUB_OUTPUT || '/dev/null', 'stamp=' + R.almaty + '\n', { flag: 'a' });
