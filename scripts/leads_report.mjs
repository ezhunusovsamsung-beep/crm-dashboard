// Ежедневный отчёт по лидам и переданным контактам — сообщением в чат Битрикс24.
// Логика подсчёта как в update.mjs (регламент аудита): граница дня 18:00, колл-центр, статусы GOOD/BAD/REP.
// Запуск: BITRIX_WEBHOOK=<вебхук> DIALOG_ID=68534 node scripts/leads_report.mjs   (из корня репозитория)
// DRY_RUN=1 — только посчитать и напечатать, ничего не отправлять.
import fs from 'node:fs';
const BASE = process.env.BITRIX_WEBHOOK;
const DIALOG = process.env.DIALOG_ID || '68534';
if (!BASE) { console.error('Нет BITRIX_WEBHOOK'); process.exit(1); }
const OLD = fs.readFileSync('index.html', 'utf8');

function litEnd(s,i){let d=0,q=null;for(let k=i;k<s.length;k++){const c=s[k];if(q){if(c==='\\'){k++;continue;}if(c===q)q=null;continue;}if(c==='"'||c==='\''||c==='`'){q=c;continue;}if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(d===0)return k+1;}}throw new Error('litEnd fail');}
function getVar(s,name){const m=new RegExp('var '+name+'\\s*=\\s*').exec(s);if(!m)throw new Error('no var '+name);const a=m.index+m[0].length;const b=litEnd(s,a);return JSON.parse(s.slice(a,b));}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(m,p){for(let k=0;k<5;k++){try{const r=await fetch(BASE+m+'.json',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(p)});const j=await r.json();if(j.error){if(k===4)throw new Error(m+': '+j.error+' '+(j.error_description||''));await sleep(1200*(k+1));continue;}return j;}catch(e){if(k===4)throw e;await sleep(1200*(k+1));}}}

const TEAMS=['Уральск','Костанай','Актобе','Команда А','Команда В'];
const T2={'Уральск':[74614,68892,68658,80412,68432],'Костанай':[79136,87528,91352,89968],'Актобе':[30114,19757,68918,68940],'Команда А':[8837,56294,79404,87116,87118,92882],'Команда В':[9913,68434,81848,68700,89512]};
const TEAM_OF={};for(const t of TEAMS)for(const i of T2[t])TEAM_OF[i]=t;
const CCT='Колл-центр';const TEAM_OF_L={...TEAM_OF,68576:CCT,68534:CCT};const TL=[...TEAMS,CCT];
const UPD=[68576,1122,68534,73670,68654];
const H5=5*3600e3,D=86400e3,SH=6*3600e3;const now=new Date((process.env.NOW_MS?+process.env.NOW_MS:Date.now())+H5); // NOW_MS — для проверки прошлых дней
const dayStart=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-H5;
const dow=(now.getUTCDay()+6)%7;const weekStart=dayStart-dow*D;const monthStart=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)-H5;
const cap=dayStart+18*3600e3;
const cut=Math.min(monthStart,weekStart)-SH;const isoCut=new Date(cut+H5).toISOString().slice(0,10);
const pad=n=>String(n).padStart(2,'0');
const dm=ms=>{const d=new Date(ms+H5);return pad(d.getUTCDate())+'.'+pad(d.getUTCMonth()+1);};
const today=pad(now.getUTCDate())+'.'+pad(now.getUTCMonth()+1)+'.'+now.getUTCFullYear();

const sel={'select[0]':'ID','select[1]':'ASSIGNED_BY_ID','select[2]':'STATUS_ID','select[3]':'DATE_CREATE','select[4]':'SOURCE_ID','select[5]':'COMMENTS'};
let all=[];const first=await api('crm.lead.list',{'filter[>=DATE_CREATE]':isoCut+'T00:00:00+05:00','order[ID]':'ASC',...sel,start:0});all=first.result||[];
if(all.length>=50){let last=all[all.length-1].ID;for(;;){const j=await api('crm.lead.list',{'order[ID]':'ASC','filter[>ID]':last,...sel,start:-1});const r=j.result||[];if(!r.length)break;all=all.concat(r);last=r[r.length-1].ID;if(r.length<50)break;}}
// Правило Ермека (11.12.2026), как в update.mjs: лид ИЗ ЗВОНКА с фразой «не квал» в комментарии
// (поле или лента) не учитывается. Маркетинговые лиды правило не трогает.
const CALL_SRC=new Set(['RC_GENERATOR','CALL','8','20','44']);
const NQ_RE=/(^|[^а-яёa-z])не квал(?![а-яёa-z])/i;
const nq=new Set();
{const cand=all.filter(l=>TEAM_OF_L[+l.ASSIGNED_BY_ID]&&CALL_SRC.has(String(l.SOURCE_ID)));
for(const l of cand)if(NQ_RE.test(l.COMMENTS||''))nq.add(+l.ID);
for(let i=0;i<cand.length;i+=50){const chunk=cand.slice(i,i+50);const p={};chunk.forEach((l,k)=>{p['cmd[c'+k+']']='crm.timeline.comment.list?'+new URLSearchParams({'filter[ENTITY_TYPE]':'lead','filter[ENTITY_ID]':l.ID,'select[0]':'COMMENT'});});
const b=await api('batch',p);const res=(b.result&&b.result.result)||{};const err=(b.result&&b.result.result_error)||{};if(Object.keys(err).length)throw new Error('batch comments error');
chunk.forEach((l,k)=>{if((res['c'+k]||[]).some(c=>NQ_RE.test(c.COMMENT||'')))nq.add(+l.ID);});}}
all=all.filter(l=>!nq.has(+l.ID));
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
const H=await histP;
const nm=new Map([...H.c].filter(([,e])=>TEAM_OF[e[2]]));
const reLeads=[...H.l.values()].filter(e=>TEAM_OF[e[2]]);
const GOOD=['CONVERTED'],BAD=['JUNK','UC_FO80S4','56','23'],REP=['UC_722953'];
const kOf=s=>GOOD.includes(s)?'good':BAD.includes(s)?'bad':REP.includes(s)?'repeat':'work';
const per={today:dayStart-SH,week:weekStart-SH,month:monthStart-SH};
const z=()=>({total:0,good:0,bad:0,repeat:0,work:0,naz:0});
const res={};
for(const [k,from] of Object.entries(per)){const T={};for(const t of TL)T[t]=z();
for(const l of all){const t=TEAM_OF_L[+l.ASSIGNED_BY_ID];if(!t)continue;const ts=Date.parse(l.DATE_CREATE);if(ts<from||ts>=cap)continue;T[t].total++;T[t][kOf(l.STATUS_ID)]++;}
for(const e of nm.values()){if(e[1]<from||e[1]>=cap)continue;const t=TEAM_OF[e[2]];T[t].naz++;T[t].total++;T[t].work++;}
for(const e of reLeads){if(e[1]<from||e[1]>=cap)continue;const t=TEAM_OF[e[2]];T[t].total++;T[t].repeat++;}
res[k]=T;}

const row=(n,o)=>n.padEnd(11)+[o.total,o.good,o.bad,o.repeat,o.work,o.naz].map(x=>String(x).padStart(6)).join('');
const sumT=T=>TL.reduce((a,t)=>{for(const k in a)a[k]+=T[t][k];return a;},z());
const cols=['Лиды','Кач','Некач','Повт','Враб','Конт'].map(x=>x.padStart(6)).join('');
const line='-'.repeat(11+36);
const t1=['Отдел'.padEnd(11)+cols,line,...TL.map(x=>row(x,res.today[x])),line,row('ИТОГО',sumT(res.today))].join('\n');
const t2=['Период'.padEnd(11)+cols,line,row('Сегодня',sumT(res.today)),row('Неделя',sumT(res.week)),row('Месяц',sumT(res.month))].join('\n');
const msg='[B]Отчёт по лидам и контактам — '+today+'[/B]\nСегодня = '+dm(dayStart-SH)+' 18:00 – '+dm(dayStart)+' 18:00\n[CODE]'+t1+'[/CODE]\n[B]Итого по периодам[/B] (неделя с '+dm(weekStart-SH)+' 18:00, месяц с '+dm(monthStart-SH)+' 18:00)\n[CODE]'+t2+'[/CODE]\nКач — качественные, Некач — некачественные, Повт — повторные (статус «Повторный» или старый лид, переданный маркетингом), Враб — в работе, Конт — контакты, переданные маркетингом (по истории смены ответственного; входят в «Лиды» и «В работе»).';
const S=k=>Object.values(sumT(res[k])).join('/');
console.log(JSON.stringify({today:S('today'),week:S('week'),month:S('month')}));
if (process.env.DRY_RUN) { console.log(msg); process.exit(0); }
const r=await api('im.message.add',{DIALOG_ID:DIALOG,MESSAGE:msg});
const c=await api('im.dialog.messages.get',{DIALOG_ID:DIALOG,LIMIT:'1'});
const m=((c.result||{}).messages||[])[0];
const ok = m && String(m.id)===String(r.result);
console.log(JSON.stringify({sent:r.result,confirmed:!!ok,author:m&&m.author_id}));
if (!ok) process.exit(3);
