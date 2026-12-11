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
const T2={'Уральск':[74614,68892,68658,80412,68432],'Костанай':[79136,87528,91352,89968],'Актобе':[30114,19757,68918,68940],'Команда А':[8837,56294,79404,87116,87118],'Команда В':[9913,68434,81848,68700,89512]};
const TEAM_OF={};for(const t of TEAMS)for(const i of T2[t])TEAM_OF[i]=t;
const CCT='Колл-центр';const TEAM_OF_L={...TEAM_OF,68576:CCT,68534:CCT};const TL=[...TEAMS,CCT];
const UPD=[68576,1122,68534,73670,68654];
const H5=5*3600e3,D=86400e3,SH=6*3600e3;const now=new Date(Date.now()+H5);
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
const nm=new Map();for(const e of getVar(OLD,'NAZ_SEEN')){if(e[1]>=cut&&TEAM_OF[e[2]])nm.set(e[0],e);}
await Promise.all(UPD.map(async u=>{let start=0,pg=0;for(;;){const j=await api('crm.item.list',{entityTypeId:3,'select[0]':'id','select[1]':'assignedById','select[2]':'updatedTime','filter[updatedBy]':u,'filter[>=updatedTime]':isoCut+'T00:00:00+05:00','order[id]':'ASC',start});const it=((j.result||{}).items)||[];for(const c of it){const id=+c.id,o=+c.assignedById;if(TEAM_OF[o])nm.set(id,[id,Date.parse(c.updatedTime),o,u]);else nm.delete(id);}pg++;if(j.next===undefined||pg>80)break;start=j.next;}}));
const GOOD=['CONVERTED'],BAD=['JUNK','UC_FO80S4','56','23'],REP=['UC_722953'];
const kOf=s=>GOOD.includes(s)?'good':BAD.includes(s)?'bad':REP.includes(s)?'repeat':'work';
const per={today:dayStart-SH,week:weekStart-SH,month:monthStart-SH};
const z=()=>({total:0,good:0,bad:0,repeat:0,work:0,naz:0});
const res={};
for(const [k,from] of Object.entries(per)){const T={};for(const t of TL)T[t]=z();
for(const l of all){const t=TEAM_OF_L[+l.ASSIGNED_BY_ID];if(!t)continue;const ts=Date.parse(l.DATE_CREATE);if(ts<from||ts>=cap)continue;T[t].total++;T[t][kOf(l.STATUS_ID)]++;}
for(const e of nm.values()){if(e[1]<from||e[1]>=cap)continue;const t=TEAM_OF[e[2]];T[t].naz++;T[t].total++;T[t].work++;}
res[k]=T;}

const row=(n,o)=>n.padEnd(11)+[o.total,o.good,o.bad,o.repeat,o.work,o.naz].map(x=>String(x).padStart(6)).join('');
const sumT=T=>TL.reduce((a,t)=>{for(const k in a)a[k]+=T[t][k];return a;},z());
const cols=['Лиды','Кач','Некач','Повт','Враб','Конт'].map(x=>x.padStart(6)).join('');
const line='-'.repeat(11+36);
const t1=['Отдел'.padEnd(11)+cols,line,...TL.map(x=>row(x,res.today[x])),line,row('ИТОГО',sumT(res.today))].join('\n');
const t2=['Период'.padEnd(11)+cols,line,row('Сегодня',sumT(res.today)),row('Неделя',sumT(res.week)),row('Месяц',sumT(res.month))].join('\n');
const msg='[B]Отчёт по лидам и контактам — '+today+'[/B]\nСегодня = '+dm(dayStart-SH)+' 18:00 – '+dm(dayStart)+' 18:00\n[CODE]'+t1+'[/CODE]\n[B]Итого по периодам[/B] (неделя с '+dm(weekStart-SH)+' 18:00, месяц с '+dm(monthStart-SH)+' 18:00)\n[CODE]'+t2+'[/CODE]\nКач — качественные, Некач — некачественные, Повт — повторные, Враб — в работе, Конт — переданные контакты (смена ответственного; входят в «Лиды» и «В работе»).';
const S=k=>Object.values(sumT(res[k])).join('/');
console.log(JSON.stringify({today:S('today'),week:S('week'),month:S('month')}));
if (process.env.DRY_RUN) { console.log(msg); process.exit(0); }
const r=await api('im.message.add',{DIALOG_ID:DIALOG,MESSAGE:msg});
const c=await api('im.dialog.messages.get',{DIALOG_ID:DIALOG,LIMIT:'1'});
const m=((c.result||{}).messages||[])[0];
const ok = m && String(m.id)===String(r.result);
console.log(JSON.stringify({sent:r.result,confirmed:!!ok,author:m&&m.author_id}));
if (!ok) process.exit(3);
