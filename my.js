/* Вкладка «Мои показатели»: в приложении человек уже выбран при входе (crmSetMe), в браузере выбирает себя один раз.
   Данные те же, что в общем дашборде (window.CRM), план/факт — plan.json, отпуск — vacation.html.
   Это удобство, а не защита: выбрать можно любое имя. */
(function(){
  if(!window.CRM||!document.querySelector('.topnav'))return;
  var C=window.CRM,K='crmMe',nav=document.querySelector('.topnav'),plan=null,kpi=null,sales=null,smon='',sopen={},vac=null,gm=null,gkeys=null,gopen={},gerr='',gbusy=false,period='today',peek=null,app=false;
  var me=null;try{me=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
  if(me&&me.t==='mop'&&!C.MOP_DATA.some(function(m){return m.team===me.team&&m.name===me.name}))me=null;
  var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})};
  var pct=function(a,b){return b?Math.round(a/b*100)+'%':'—'};

  /* Отдел маркетинга: вместо показателей — проданная техника (sales.json) */
  var MK='Отдел маркетинга',MKN='Евгения Мусаева';
  function mkt(o){return o&&o.team===MK?{t:'mkt',team:MK,name:MKN}:o}
  var st=document.createElement('style');
  st.textContent='.topnav{grid-template-columns:repeat(4,1fr)!important}.topnav button{padding:8px 6px!important}@media(max-width:480px){.topnav{gap:6px!important}.topnav button{font-size:12px!important;padding:8px 2px!important;white-space:normal!important;line-height:1.15}}'
  +'#crmRefresh{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:40;display:flex;align-items:center;gap:8px;min-height:46px;padding:10px 18px;border:0;border-radius:23px;background:var(--accent);color:#fff;font:inherit;font-weight:600;font-size:15px;box-shadow:0 3px 12px rgba(0,0,0,.28);cursor:pointer;touch-action:manipulation}#crmRefresh em{font-style:normal}#crmRefresh span{font-size:19px;line-height:1}#crmRefresh.go span{animation:crmspin .9s linear infinite}@keyframes crmspin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#crmRefresh.go span{animation:none}}body{padding-bottom:84px!important}body.vac #crmRefresh#crmRefresh#crmRefresh{display:flex!important}#myWrap{display:none;max-width:760px;margin:0 auto;padding-bottom:40px}body.me #myWrap{display:block}body.me .topnav ~ *:not(#myWrap):not(#leadModal):not(#crmRefresh):not(#pinGate):not(script):not(style){display:none!important}'
  +'body.me .topnav .tn1,body.duty .topnav .tn1{background:var(--surface);color:var(--accent);border-color:var(--border)}body.duty .topnav .tn4{background:var(--accent);color:#fff;border-color:var(--accent)}#dutyWrap{display:none;max-width:760px;margin:0 auto;padding-bottom:40px}body.duty #dutyWrap{display:block}body.duty .topnav ~ *:not(#dutyWrap):not(#leadModal):not(#crmRefresh):not(#pinGate):not(script):not(style){display:none!important}#dutyWrap h2{font-size:26px;line-height:1.15;margin:0}#dutyWrap .sub{color:var(--ink-2);font-size:14px;margin-top:4px}#dutyWrap .fil{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}#dutyWrap .fil button{font:inherit;font-size:14px;font-weight:600;min-height:44px;padding:8px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--ink);cursor:pointer}#dutyWrap .fil button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}#dutyWrap .card{background:var(--surface);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow);padding:14px 16px;margin-bottom:12px}#dutyWrap .mine{background:var(--accent-soft);border-color:var(--accent)}#dutyWrap h3{margin:0 0 4px;font-size:17px}#dutyWrap h3 span{font-weight:500;color:var(--ink-2);font-size:14px}#dutyWrap h4{margin:26px 0 10px;font-size:15px;color:var(--ink-2)}#dutyWrap .g{display:grid;grid-template-columns:84px 1fr;gap:10px;padding:10px 0;border-top:1px solid var(--border);font-size:15px}#dutyWrap .g>span{color:var(--ink-2);font-size:14px;padding-top:2px}#dutyWrap .p{display:flex;justify-content:space-between;gap:10px;align-items:baseline}#dutyWrap .p+.p{margin-top:8px}#dutyWrap .p b{font-weight:600}#dutyWrap .p i{font-style:normal;color:var(--ink-2);font-size:14px;white-space:nowrap}#dutyWrap .p.i b,#dutyWrap .p.i i{color:var(--accent)}#dutyWrap summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--accent);font-size:15px}body.me .topnav .tn3{background:var(--accent);color:#fff;border-color:var(--accent)}'
  +'#myWrap h2{font-size:26px;line-height:1.15;margin:0}#myWrap .sub{color:var(--ink-2);font-size:14px;margin-top:4px}#myWrap .top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:18px}'
  +'#myWrap button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#myWrap .chg{flex:none;min-height:44px;padding:8px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--accent);font-weight:600;font-size:14px}'
  +'#myWrap .card{background:var(--surface);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow);padding:16px;margin-bottom:14px}#myWrap .card h3{margin:0 0 10px;font-size:16px}#myWrap .big{font-size:38px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}#myWrap .big small{font-size:17px;font-weight:500;color:var(--ink-2)}'
  +'#myWrap .bar{height:10px;border-radius:5px;background:var(--surface-2);overflow:hidden;margin:12px 0 8px}#myWrap .bar i{display:block;height:100%;border-radius:5px;background:var(--accent)}#myWrap .bar i.ok{background:var(--good)}#myWrap .bar i.no{background:var(--critical)}'
  +'#myWrap .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}#myWrap .seg button{min-height:44px;border:1px solid var(--border);border-radius:10px;background:none;font-weight:600;font-size:14px}#myWrap .seg button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}'
  +'#myWrap .row{display:flex;width:100%;min-height:46px;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border:0;border-top:1px solid var(--border);background:none;text-align:left;font-size:15px}#myWrap .row:disabled{cursor:default;color:inherit;opacity:1}#myWrap .row b{font-size:18px;font-variant-numeric:tabular-nums}#myWrap button.row:not(:disabled) b{color:var(--accent);text-decoration:underline;text-underline-offset:3px}#myWrap .row.in{padding-left:16px;color:var(--ink-2)}'
  +'#myWrap .goal{font-size:16px;font-weight:600;line-height:1.35}#myWrap .team{border-color:var(--accent);background:var(--accent-soft)}#myWrap .team .bar{background:var(--surface)}#myWrap .team.done{border-color:var(--good);background:var(--good-soft)}#myWrap .team.done .goal{color:var(--good)}#myWrap .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}#myWrap .two .card{text-align:left;width:100%}#myWrap .bad .big{color:var(--critical)}#myWrap .good .big{color:var(--good)}#myWrap .lim{display:grid;grid-template-columns:1fr auto;gap:0 12px;font-size:15px;margin-top:10px}#myWrap .lim .bar{grid-column:1/-1;margin:6px 0 0;height:8px}'
  +'#myWrap .left{font-weight:700}#myWrap .left.ok{color:var(--good)}#myWrap .code{display:flex;gap:8px;margin-bottom:8px}#myWrap .code input{flex:1;min-width:0;min-height:46px;font:inherit;font-size:16px;letter-spacing:.06em;padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--ink)}#myWrap .code button{min-height:46px;padding:8px 16px;border:0;border-radius:10px;background:var(--accent);color:#fff;font-weight:600}#myWrap .er{color:var(--critical)}#planSec table{min-width:0;width:100%;font-size:13px}#planSec th,#planSec td{font-family:inherit;padding:10px 8px;text-align:right;white-space:nowrap;text-transform:none;letter-spacing:0}#planSec th{font-size:12px;font-weight:500}#planSec th:first-child,#planSec td:first-child{text-align:left;white-space:normal}#planSec button{font:inherit;font-weight:600;color:var(--ink);border:0;background:none;padding:6px 0;text-align:left;cursor:pointer}#planSec .in{padding-left:22px;color:var(--ink-2)}#planSec .z{color:var(--ink-3)}#planSec .tt td{font-weight:700;border-bottom:0}#planSec .ok b{color:var(--good)}#planSec .mb{display:block;height:4px;border-radius:2px;background:var(--surface-2);margin-top:5px;overflow:hidden}#planSec .mb i{display:block;height:100%;background:var(--accent)}#planSec .ok .mb i{background:var(--good)}@media(max-width:480px){#planSec th,#planSec td{padding:9px 4px;font-size:12px}#planSec .in{padding-left:12px}}#myWrap .pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}#myWrap .pick button{min-height:48px;padding:8px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);text-align:left;font-size:16px}#myWrap .grp{margin:20px 0 8px;font-weight:600;font-size:14px;color:var(--ink-2)}'
  +'#myWrap table{width:100%;min-width:0;table-layout:auto;border-collapse:collapse;font:inherit;font-size:14px}#myWrap th,#myWrap td{font-family:inherit;white-space:normal;min-width:0;text-transform:none;letter-spacing:0;padding:10px 3px;border-top:1px solid var(--border);text-align:right;font-variant-numeric:tabular-nums}#myWrap th{border:0;font-size:12px;font-weight:500;color:var(--ink-2)}#myWrap th:first-child,#myWrap td:first-child{text-align:left}#myWrap td:nth-child(2){white-space:nowrap}#myWrap td button{font-size:14px;line-height:1.2;border:0;background:none;padding:6px 0;text-align:left;color:var(--accent);font-weight:600}#myWrap tr.sum td{font-weight:700}';
  st.textContent+='#myWrap .mon{display:flex;gap:8px;margin-bottom:14px}#myWrap .mon button{flex:none;width:48px;min-height:48px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--accent);font-size:20px;font-weight:600}#myWrap .mon button:disabled{opacity:.35;cursor:default}#myWrap .mon select{flex:1;min-width:0;min-height:48px;padding:8px 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;font-size:16px;font-weight:600}'
  +'#myWrap .reg{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 6px}#myWrap .reg h3{margin:0;font-size:18px}#myWrap .reg b{font-size:26px;line-height:1;font-variant-numeric:tabular-nums}#myWrap .row .ar{display:inline-block;width:18px;color:var(--ink-2)}#myWrap button.mp b{color:var(--ink)!important;text-decoration:none!important}'
  +'#myWrap .sale{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:46px;padding:4px 0 4px 18px;border-top:1px solid var(--border);font-size:15px}#myWrap .sale span{min-width:0;overflow-wrap:anywhere}#myWrap .sale i{font-style:normal;font-size:12px;font-weight:600;padding:2px 7px;border-radius:6px;background:var(--accent-soft);color:var(--accent);margin-left:6px;white-space:nowrap}#myWrap .sale a{flex:none;display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:600;font-size:14px;text-decoration:underline;text-underline-offset:3px}#myWrap .sale em{flex:none;font-style:normal;font-size:13px;color:var(--ink-2)}';
  document.head.appendChild(st);

  var b1=nav.querySelector('.tn1'),b2=nav.querySelector('.tn2'),b3=document.createElement('button');
  b3.type='button';b3.className='tn3';b3.textContent='Мои показатели';var b4=document.createElement('button');b4.type='button';b4.className='tn4';b4.textContent='Дежурства';nav.appendChild(b4);nav.appendChild(b3);
  b1.addEventListener('click',function(){document.body.classList.remove('me','duty')});
  b2.addEventListener('click',function(){document.body.classList.remove('me','duty')});
  var dbox=document.createElement('div');dbox.id='dutyWrap';nav.parentNode.insertBefore(dbox,nav.nextSibling);
  b4.addEventListener('click',function(){document.body.classList.remove('vac','me');document.body.classList.add('duty');dfil=null;drawDuty();window.scrollTo(0,0)});
  var box=document.createElement('div');box.id='myWrap';nav.parentNode.insertBefore(box,nav.nextSibling);
  b3.addEventListener('click',function(){document.body.classList.remove('vac','duty');document.body.classList.add('me');peek=null;draw();window.scrollTo(0,0)});

  function norm(s){var a='қңғүұөәіһё',b='кнгууоаихе';return s.toLowerCase().split('').map(function(c){var i=a.indexOf(c);return i<0?c:b[i]}).join('').trim().split(/\s+/)}
  function same(full,v){var f=norm(full),x=norm(v);return full===v||f.length>1&&x.length>1&&f[f.length-1]===x[0]&&f[0][0]===x[1][0]}
  function sumT(per,t){return C.LEADS_DATA[per].teams[t]}
  function mopL(per,t,n){return (C.LEADS_DATA[per].mops[t]||[]).filter(function(m){return m.name===n})[0]}

  /* ---- части экрана ---- */
  /* План отдела выполнен -> МОП отдела получают +15% к бонусам (правило Ермека, 23.12.2026) */
  function bonus(t){
    var p=tP(t);if(!p)return '';
    var left=p.plan-p.fact,ok=p.plan>0&&left<=0,r=p.plan?p.fact/p.plan:0,old=plan.monthNo!==new Date(Date.now()+18e6).getUTCMonth()+1;
    return '<div class="card team'+(ok?' done':'')+'"><h3>'+esc(t)+' · план отдела, '+esc(plan.month)+'</h3><div class="big">'+p.fact+' <small>из '+p.plan+' ед.</small></div>'
      +'<div class="bar"><i class="'+(ok?'ok':'')+'" style="width:'+Math.min(100,r*100)+'%"></i></div>'
      +'<div class="goal">'+(!p.plan?'План отдела не поставлен':ok?'План выполнен'+(left<0?', сверх плана '+(-left)+' ед':'')+'. МОП получают +15% к бонусам':'Ещё '+left+' ед. до плана, и МОП получат +15% к бонусам')+'</div>'
      +'<div class="sub">Выполнено '+pct(p.fact,p.plan)+' · сводная таблица, '+esc(plan.updated)+(old?' · новый месяц ещё не загружен':'')+'</div></div>'}
  function pBlock(p,rank){
    if(!plan)return '';
    var now=new Date(Date.now()+18e6),old=plan.monthNo!==now.getUTCMonth()+1;
    var h='<div class="card"><h3>'+(me.t==='mop'?'Мои продажи, ':'Продажи, ')+esc(plan.month)+'</h3>';
    if(!p)return h+'<div class="sub">В сводной таблице плана нет</div></div>';
    var r=p.plan?p.fact/p.plan:(p.fact?1:0),left=p.plan-p.fact;
    return h+'<div class="big">'+p.fact+' <small>'+(p.plan?'из '+p.plan+' ':'')+'ед.</small></div><div class="bar"><i class="'+(r>=1?'ok':'')+'" style="width:'+Math.min(100,r*100)+'%"></i></div>'
      +'<div class="sub">'+(p.plan?'Выполнено '+pct(p.fact,p.plan)+' · '+(left>0?'осталось '+left+' ед.':left<0?'сверх плана '+(-left)+' ед.':'план закрыт'):'План не поставлен')+(rank?' · '+rank:'')+'</div>'
      +'<div class="sub">Сводная таблица, '+esc(plan.updated)+(old?' · новый месяц ещё не загружен':'')+'</div></div>'}
  /* KPI из Power BI: [факт, план] */
  function kBlock(t,n){
    var T=kpi&&kpi.teams[t],k=T&&(n?T.mops[n]:T.total);if(!k||!(k.calls[1]||k.visits[1]||k.cat[1]))return '';
    return '<div class="card"><h3>'+(n?(me.t==='mop'?'Мой KPI':'KPI'):'KPI отдела')+'</h3>'+[['calls','Звонки'],['visits','Выезды'],['cat','Единицы по категории']].filter(function(a){return k[a[0]][1]>0}).map(function(a){
      var f=k[a[0]][0],p=k[a[0]][1],left=p-f;
      return '<div class="lim"><span>'+a[1]+' <b>'+f+'</b> из '+p+'</span><span class="left'+(left>0?'':' ok')+'">'+(left>0?'ещё '+left:'выполнено')+'</span><div class="bar"><i class="'+(left>0?'':'ok')+'" style="width:'+Math.min(100,f/p*100)+'%"></i></div></div>'}).join('')
      +'<div class="sub" style="margin-top:12px">По данным BI на '+esc(kpi.updated)+'. Звонки: исходящие, уникальные, дольше 30 секунд</div></div>'}
  /* Маржа отдела: только РОП/ДФ (свой отдел) и директор. gm.json зашифрован, открывается кодом. */
  var GK='crmGm',b64=function(x){return Uint8Array.from(atob(x),function(c){return c.charCodeAt(0)})},money=function(v){return (v<0?'−':'')+String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0$'};
  function gwho(){return me&&(me.t==='head'?me.team:me.t==='all'?'all':null)}
  function gUnlock(code,quiet){
    var w=gwho(),k=w&&gkeys&&gkeys.keys[w],raw=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!k||!gm||!raw||gbusy)return;
    gbusy=true;gerr='';if(!quiet)draw();var S=crypto.subtle;
    S.importKey('raw',new TextEncoder().encode(raw),'PBKDF2',false,['deriveKey']).then(function(m){return S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(k.salt),iterations:gkeys.iter},m,{name:'AES-GCM',length:256},false,['decrypt'])})
    .then(function(a){return S.decrypt({name:'AES-GCM',iv:b64(k.iv)},a,b64(k.priv))}).then(function(p){return S.importKey('pkcs8',p,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt'])})
    .then(function(p){var T=Object.keys(gm.teams).filter(function(t){return w==='all'||t===w});return Promise.all(T.map(function(t){return S.decrypt({name:'RSA-OAEP'},p,b64(gm.teams[t][w==='all'?'all':'own']))})).then(function(R){var o={};T.forEach(function(t,i){o[t]=JSON.parse(new TextDecoder().decode(R[i]))});return o})})
    .then(function(o){gopen={};gopen[w]=o;try{localStorage.setItem(GK,JSON.stringify({w:w,c:raw}))}catch(e){}},function(){gerr=quiet?'':'Неверный код';if(quiet)try{localStorage.removeItem(GK)}catch(e){}})
    .then(function(){gbusy=false;draw()})}
  function gAuto(){if(!gm||!gkeys||gopen[gwho()])return;var v=null;try{v=JSON.parse(localStorage.getItem(GK)||'null')}catch(e){}if(v&&v.w===gwho())gUnlock(v.c,true)}
  function gRow(t,x){var left=x.p-x.g,rr=x.p?x.g/x.p:0;
    return '<div class="big">'+money(x.g)+' <small>из '+money(x.p)+'</small></div><div class="bar"><i class="'+(left<=0?'ok':'')+'" style="width:'+Math.max(0,Math.min(100,rr*100))+'%"></i></div>'
      +'<div class="sub">'+(left>0?'Осталось '+money(left):'План выполнен, сверх плана '+money(-left))+' · '+Math.round(rr*100)+'%</div>'}
  function gBlock(t){
    var w=gwho();if(!w||!gm||!gkeys)return '';
    var h='<div class="card"><h3>План по марже, '+esc(gm.month)+'</h3>',o=gopen[w];
    if(!o)return h+'<form class="code"><input name="c" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Код руководителя" aria-label="Код руководителя"><button type="submit"'+(gbusy?' disabled':'')+'>'+(gbusy?'Проверяю…':'Открыть')+'</button></form><div class="sub'+(gerr?' er':'')+'">'+(gerr||'Код вводится один раз. МОП маржу не видят')+'</div></div>';
    var f='<div class="sub" style="margin-top:8px">Сводная, лист «даш борд», '+esc(gm.updated)+'</div></div>';
    if(t)return h+gRow(t,o[t])+f;
    return h+'<table><thead><tr><th></th><th>Факт</th><th>План</th><th>%</th></tr></thead><tbody>'+Object.keys(o).map(function(t){var x=o[t];return '<tr><td>'+esc(t)+'</td><td>'+money(x.g)+'</td><td>'+money(x.p)+'</td><td>'+(x.p?Math.round(x.g/x.p*100):0)+'%</td></tr>'}).join('')+'</tbody></table>'+f}

  /* Дежурства: duty.json, графики руководителей из группы Битрикса «Дежурство суб воск» */
  var duty=null,dfil=null,WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'],MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  function drawDuty(){
    if(!document.body.classList.contains('duty'))return;
    if(!duty){dbox.innerHTML='<h2>Дежурства</h2><div class="sub">Загружаю график…</div>';return}
    var today=new Date(Date.now()+18e6).toISOString().slice(0,10),mine=me&&me.t==='mop'?me.name:'',G=['Алматы','Актобе','Уральск','Костанай'];
    if(dfil===null){var t=me&&(me.t==='mop'||me.t==='head')?me.team:'';dfil=/^Команда/.test(t)?'Алматы':G.indexOf(t)>=0?t:''}
    function dt(x){var d=new Date(x.d+'T00:00:00Z');return {t:d.getUTCDate()+' '+MG[d.getUTCMonth()],w:WD[d.getUTCDay()]+(x.h?', '+x.h:'')}}
    function note(r){return [r.w,r.t].filter(Boolean).join(', ')}
    function day(x){var z=dt(x);return '<div class="card"><h3>'+z.t+' <span>'+z.w+'</span></h3>'+G.filter(function(g){return !dfil||g===dfil}).map(function(g){
      var R=x.r.filter(function(r){return r.g===g});return R.length?'<div class="g"><span>'+g+'</span><div>'+R.map(function(r){return '<div class="p'+(r.n===mine?' i':'')+'"><b>'+esc(r.n)+(r.n===mine?' (ты)':'')+'</b><i>'+esc(note(r))+'</i></div>'}).join('')+'</div></div>':''}).join('')+'</div>'}
    var next=duty.days.filter(function(x){return x.d>=today}),past=duty.days.filter(function(x){return x.d<today}).reverse(),h='<h2>Дежурства</h2><div class="sub">'+duty.days.map(function(x){return x.d.slice(0,7)}).filter(function(v,i,a){return a.indexOf(v)===i}).map(function(v){return ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'][v.slice(5)-1]+' '+v.slice(0,4)}).join(', ')+' · графики руководителей от '+esc(duty.updated)+'</div>';
    if(mine){var M=[];next.forEach(function(x){x.r.forEach(function(r){if(r.n===mine)M.push([x,r])})});
      h+='<div class="card mine" style="margin-top:16px"><h3>Твои дежурства</h3>'+(M.length?M.map(function(m){var z=dt(m[0]);return '<div class="p" style="margin-top:8px"><b>'+z.t+', '+z.w+'</b><i>'+esc(note(m[1]))+'</i></div>'}).join(''):'<div class="sub">В этом месяце дежурств больше нет</div>')+'</div>'}
    h+='<div class="fil">'+[''].concat(G).map(function(g){return '<button type="button" data-g="'+g+'" aria-pressed="'+(g===dfil)+'">'+(g||'Все')+'</button>'}).join('')+'</div>';
    h+=next.length?'<h4 style="margin-top:4px">Ближайшие</h4>'+next.map(day).join(''):'<div class="card">Новый график ещё не загружен</div>';
    if(past.length)h+='<details'+(next.length?'':' open')+'><summary>Прошедшие дежурства, '+past.length+'</summary>'+past.map(day).join('')+'</details>';
    dbox.innerHTML=h}
  dbox.addEventListener('click',function(e){var b=e.target.closest('button[data-g]');if(b){dfil=b.dataset.g;drawDuty()}});

  /* Общий дашборд: продажи и KPI по отделам, сразу после верхних карточек */
  var mainOpen={};
  function drawMain(){
    var g=document.getElementById('kpiGrid');if(!g||!plan)return;
    var x=document.getElementById('planSec');if(!x){x=document.createElement('div');x.className='section';x.id='planSec';g.parentNode.insertBefore(x,g.nextSibling);
      x.addEventListener('click',function(e){var b=e.target.closest('button[data-t]');if(b){mainOpen[b.dataset.t]=!mainOpen[b.dataset.t];drawMain()}})}
    var T=[];C.MOP_DATA.forEach(function(m){if(T.indexOf(m.team)<0)T.push(m.team)});
    function cell(f,p){if(!p&&!f)return '<td class="z">—</td>';var c=p?(f>=p?'ok':''):'';return '<td class="'+c+'"><b>'+f+'</b>'+(p?' / '+p:'')+(p?'<span class="mb"><i style="width:'+Math.min(100,f/p*100)+'%"></i></span>':'')+'</td>'}
    function cells(p,k){return cell(p?p.fact:0,p?p.plan:0)+['calls','visits','cat'].map(function(a){return k?cell(k[a][0],k[a][1]):'<td class="z">—</td>'}).join('')}
    var S={plan:0,fact:0},Q={calls:[0,0],visits:[0,0],cat:[0,0]},rows=T.map(function(t){
      var p=tP(t),K=kpi&&kpi.teams[t];if(p){S.plan+=p.plan;S.fact+=p.fact}if(K)Object.keys(Q).forEach(function(a){Q[a][0]+=K.total[a][0];Q[a][1]+=K.total[a][1]});
      var h='<tr class="tm"><td><button type="button" data-t="'+esc(t)+'" aria-expanded="'+!!mainOpen[t]+'">'+(mainOpen[t]?'▾ ':'▸ ')+esc(t)+'</button></td>'+cells(p,K&&K.total)+'</tr>';
      if(mainOpen[t])C.MOP_DATA.forEach(function(m){if(m.team!==t)return;var a=mP(t,m.name),k=K&&K.mops[m.name];if(a||k)h+='<tr><td class="in">'+esc(m.name)+'</td>'+cells(a,k)+'</tr>'});return h}).join('');
    x.innerHTML='<div class="section-head"><h2>Продажи и KPI по отделам, '+esc(plan.month)+'</h2><p>Факт / план. Нажми на отдел, чтобы раскрыть МОП. Единицы — сводная таблица на '+esc(plan.updated)+(kpi?', KPI — BI на '+esc(kpi.updated):'')+'.</p></div><div class="table-wrap"><table><thead><tr><th>Отдел</th><th>Единицы</th><th>Звонки</th><th>Выезды</th><th>Катег.</th></tr></thead><tbody>'+rows
      +'<tr class="tt"><td>Итого</td>'+cells(S,kpi&&Q)+'</tr></tbody></table></div>'}
  function seg(){return '<div class="seg">'+C.LEADS_DATA.periods.map(function(p){return '<button type="button" data-p="'+p.key+'" aria-pressed="'+(p.key===period)+'">'+esc(p.label)+'</button>'}).join('')+'</div>'}
  function lBlock(o,t,n){
    var per=C.LEADS_DATA.periods.filter(function(p){return p.key===period})[0];
    function row(l,k,c){var v=o[k]||0;return '<button type="button" class="row '+(c||'')+'" data-k="'+k+'"'+(v?'':' disabled')+'><span>'+l+'</span><b>'+v+'</b></button>'}
    return '<div class="card" data-t="'+esc(t)+'" data-m="'+esc(n||'')+'"><h3>Лиды и контакты</h3>'+seg()+'<div class="big">'+o.total+' <small>принято с '+esc(per.from)+'</small></div><div class="sub" style="margin-bottom:10px">Качественных '+pct(o.good,o.total)+'</div>'
      +row('Качественные','good')+row('Некачественные','bad')+row('Повторные','repeat')+row('В работе','work')+row('из них переданные контакты','naz','in')+'</div>'}
  function dBlock(ov,no,t,n){
    function c(v,l,k){return '<button type="button" class="card '+(v?'bad':'good')+'" data-d="'+k+'" data-t="'+esc(t||'')+'" data-m="'+esc(n||'')+'"'+(v?'':' disabled')+'><h3>'+l+'</h3><div class="big">'+v+'</div><div class="sub">'+(v?'открыть список':'всё в порядке')+'</div></button>'}
    return '<div class="two">'+c(ov,'Просроченные сделки','o')+c(no,'Сделки без дел','n')+'</div>'}
  function limBlock(t,n){
    var l=C.LIMITS_DATA.filter(function(x){return x.team===t&&x.name===n})[0];if(!l)return '';
    return '<div class="card"><h3>Загрузка</h3>'+[['deals','Сделки'],['contacts','Контакты'],['companies','Компании']].map(function(a){var v=l[a[0]],c=C.LIMIT_CAPS[a[0]];
      return '<div class="lim"><span>'+a[1]+'</span><span><b>'+v+'</b> из '+c+(v>c?' · превышен':'')+'</span><div class="bar"><i class="'+(v>c?'no':'')+'" style="width:'+Math.min(100,v/c*100)+'%"></i></div></div>'}).join('')+'</div>'}
  function vBlock(t,n){
    if(!vac)return '';
    var day=Math.floor((Date.now()+18e6)/864e5),L=vac.rows.filter(function(v){return v[1]===t&&same(n,v[0])}).map(function(v){
      var a=v[3].split('.'),b=v[4].split('.');return {s:Date.UTC(vac.y,a[1]-1,+a[0])/864e5,e:Date.UTC(vac.y,b[1]-1,+b[0])/864e5,a:v[3],b:v[4]}}).filter(function(v){return v.e>=day}).sort(function(a,b){return a.s-b.s});
    var h='<div class="card"><h3>Отпуск '+vac.y+'</h3>';if(!L.length)return h+'<div class="sub">В графике отпуска нет</div></div>';
    return h+L.map(function(v){var d=v.s-day;return '<div class="row"><span>'+v.a+' – '+v.b+' · '+(v.e-v.s+1)+' дн.</span><span class="sub">'+(d>0?'через '+d+' дн.':'сейчас в отпуске')+'</span></div>'}).join('')+'</div>'}
  function tP(t){return plan&&plan.teams[t]}
  function mP(t,n){return tP(t)&&tP(t).mops[n]}

  function person(t,n){
    var m=C.MOP_DATA.filter(function(x){return x.team===t&&x.name===n})[0],p=mP(t,n),rank='';
    if(p){var all=Object.keys(tP(t).mops).map(function(k){return tP(t).mops[k].fact});rank='место '+(1+all.filter(function(f){return f>p.fact}).length)+' из '+all.length+' в отделе'}
    return bonus(t)+pBlock(p,rank)+kBlock(t,n)+dBlock(m.overdue,m.none,t,n)+lBlock(mopL(period,t,n)||{total:0},t,n)+limBlock(t,n)+vBlock(t,n)}
  function table(rows,sum){
    return '<div class="card"><h3>'+(me.t==='all'&&!peek?'По отделам':'По сотрудникам')+'</h3>'+seg()+'<table><thead><tr><th></th><th>Факт / план</th><th>Лиды</th><th>Кач.</th><th>Проср.</th><th>Без дел</th></tr></thead><tbody>'
      +rows.map(function(r){return '<tr><td><button type="button" data-go="'+esc(r.go)+'">'+esc(r.n)+'</button></td><td>'+(r.p?r.p.fact+' / '+r.p.plan:'—')+'</td><td>'+r.l.total+'</td><td>'+r.l.good+'</td><td>'+r.o+'</td><td>'+r.x+'</td></tr>'}).join('')+'</tbody></table></div>'}
  function add(L,k){return L.reduce(function(a,m){return a+m[k]},0)}
  function team(t){
    var M=C.MOP_DATA.filter(function(m){return m.team===t});
    return bonus(t)+gBlock(t)+kBlock(t,'')+dBlock(add(M,'overdue'),add(M,'none'),t,'')+table(M.map(function(m){return {n:m.name,go:'m|'+t+'|'+m.name,p:mP(t,m.name),l:mopL(period,t,m.name)||{total:0,good:0},o:m.overdue,x:m.none}}))}
  function all(){
    var T=[];C.MOP_DATA.forEach(function(m){if(T.indexOf(m.team)<0)T.push(m.team)});
    var s=plan&&{plan:0,fact:0};if(s)T.forEach(function(t){if(tP(t)){s.plan+=tP(t).plan;s.fact+=tP(t).fact}});
    return pBlock(s)+gBlock('')+dBlock(add(C.MOP_DATA,'overdue'),add(C.MOP_DATA,'none'),'','')+table(T.map(function(t){var M=C.MOP_DATA.filter(function(m){return m.team===t});return {n:t,go:'t|'+t,p:tP(t),l:sumT(period,t),o:add(M,'overdue'),x:add(M,'none')}}))+'<div class="card"><h3>Проданная техника</h3><button type="button" class="row" data-sall="1"><span>По отделам и МОП, со ссылками на сделки</span><b>→</b></button></div>'}

  var MONN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  function sBlock(){
    if(!sales)return '<div class="card"><div class="sub">Загружаю продажи…</div></div>';
    var K=Object.keys(sales.months).sort();if(!sales.months[smon])smon=K[K.length-1];
    var i=K.indexOf(smon),M=sales.months[smon],T=[],q=function(L){return L.reduce(function(a,r){return a+(r.q||1)},0)};
    C.MOP_DATA.forEach(function(m){if(T.indexOf(m.team)<0)T.push(m.team)});
    var L={d:['deal','Сделка'],k:['contact','Контакт'],c:['company','Компания'],l:['lead','Лид']};
    var h='<div class="mon"><button type="button" data-sm="'+(K[i-1]||'')+'" aria-label="Предыдущий месяц"'+(i?'':' disabled')+'>←</button><select aria-label="Месяц">'
      +K.slice().reverse().map(function(k){return '<option value="'+k+'"'+(k===smon?' selected':'')+'>'+MONN[k.slice(5)-1]+' '+k.slice(0,4)+'</option>'}).join('')
      +'</select><button type="button" data-sm="'+(K[i+1]||'')+'" aria-label="Следующий месяц"'+(i<K.length-1?'':' disabled')+'>→</button></div>'
      +'<div class="card"><h3>Продано техники</h3><div class="big">'+q(M.rows)+' <small>ед. по всем отделам</small></div>'+(i===K.length-1?'<div class="sub" style="margin-top:8px">Обновлено '+esc(sales.updated)+'</div>':'')+'</div>';
    return h+T.map(function(t){
      var R=M.rows.filter(function(r){return r.t===t}),N=[],n=q(R),tot=M.tot&&(M.tot[t]||0);
      R.forEach(function(r){if(N.indexOf(r.m)<0)N.push(r.m)});
      N=N.map(function(m){var a=R.filter(function(r){return r.m===m});return {m:m,a:a,n:q(a)}}).sort(function(a,b){return b.n-a.n||a.m.localeCompare(b.m)});
      return '<div class="card"><div class="reg"><h3>'+esc(t)+'</h3><b>'+n+'</b></div>'+(M.tot&&tot!==n?'<div class="sub">В итогах года в «Сводной»: '+tot+'</div>':'')+(R.length?'':'<div class="sub">Продаж нет</div>')
        +N.map(function(p){var k=t+'|'+p.m,o=!!sopen[k];
          return '<button type="button" class="row mp" data-so="'+esc(k)+'" aria-expanded="'+o+'"><span><span class="ar">'+(o?'▾':'▸')+'</span>'+esc(p.m)+'</span><b>'+p.n+'</b></button>'
            +(o?p.a.map(function(r){var u=r.l&&L[r.l[0]];return '<div class="sale"><span>'+esc(r.x)+(r.q?' × '+r.q:'')+(r.b?'<i>БУ</i>':'')+'</span>'+(u?'<a href="https://nkb.bitrix24.kz/crm/'+u[0]+'/details/'+(+r.l[1])+'/" target="_blank" rel="noopener">'+u[1]+' ↗</a>':'<em>нет ссылки</em>')+'</div>'}).join(''):'')}).join('')+'</div>'}).join('')}

  function choose(){
    var h='<div class="top"><div><h2>Кто ты?</h2><div class="sub">Выбери себя один раз, дальше здесь будут твои показатели</div></div></div>',t='';
    C.MOP_DATA.forEach(function(m){if(m.team!==t){if(t)h+='</div>';t=m.team;h+='<div class="grp">'+esc(t)+'</div><div class="pick"><button type="button" data-me="head|'+esc(t)+'|">Руководитель отдела</button>'}h+='<button type="button" data-me="mop|'+esc(t)+'|'+esc(m.name)+'">'+esc(m.name)+'</button>'});
    return h+'</div><div class="grp">Другое</div><div class="pick"><button type="button" data-me="all||">Директор, все отделы</button><button type="button" data-me="mkt|'+MK+'|'+MKN+'">'+MKN+' · отдел маркетинга</button></div>'}

  function draw(){
    if(!document.body.classList.contains('me'))return;
    if(app&&(!me||me.t==='view')){box.innerHTML='<div class="card"><h3>Сотрудник не выбран</h3><div class="sub">Нажми на полоску вверху экрана и выбери себя, здесь появятся твои показатели</div></div>';return}
    if(!me){box.innerHTML=choose();return}
    gAuto();
    var v=peek||me,title=v.t==='mkt'?(peek?'Проданная техника':v.name):v.t==='mop'||v.t==='staff'?v.name:v.t==='head'?v.team:'Все отделы',date=(document.querySelector('.header .date')||{}).textContent||'';
    box.innerHTML='<div class="top"><div><h2>'+esc(title)+'</h2><div class="sub">'+(v.t==='mkt'?'Проданная техника по отделам и МОП':(v.t==='mop'||v.t==='staff'?esc(v.team)+' · ':'')+'срез '+esc(date))+'</div></div>'+(app&&!peek?'':'<button type="button" class="chg" data-x="'+(peek?'back':'who')+'">'+(peek?'← Назад':'Сменить')+'</button>')+'</div>'
      +(v.t==='mkt'?sBlock():v.t==='staff'?vBlock(v.team,v.name):v.t==='mop'?person(v.team,v.name):v.t==='head'?team(v.team):all())}

  var stack=[];
  /* Вызывает приложение «Аудит CRM» (1.4+): кто выбран при входе. t: mop | head | all | staff | view */
  window.crmSetMe=function(o){
    o=mkt(o);
    if(o.t==='mop'&&!C.MOP_DATA.some(function(m){return m.team===o.team&&m.name===o.name}))o={t:'view'};
    var s=JSON.stringify(o);if(app&&s===JSON.stringify(me))return;
    app=true;me=o;peek=null;stack=[];try{localStorage.setItem(K,s)}catch(e){}dfil=null;drawDuty();draw()};
  box.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b||b.disabled)return;var D=b.dataset;
    if(D.me!==undefined){var a=D.me.split('|');me={t:a[0],team:a[1],name:a[2]};try{localStorage.setItem(K,JSON.stringify(me))}catch(x){}peek=null;stack=[];draw();window.scrollTo(0,0)}
    else if(D.x==='who'){me=null;peek=null;draw();window.scrollTo(0,0)}
    else if(D.x==='back'){peek=stack.pop()||null;draw();window.scrollTo(0,0)}
    else if(D.go){var g=D.go.split('|');stack.push(peek);peek=g[0]==='t'?{t:'head',team:g[1]}:{t:'mop',team:g[1],name:g[2]};draw();window.scrollTo(0,0)}
    else if(D.sm){smon=D.sm;draw()}
    else if(D.so){sopen[D.so]=!sopen[D.so];draw()}
    else if(D.sall!==undefined){stack.push(peek);peek=mkt({team:MK});draw();window.scrollTo(0,0)}
    else if(D.p){period=D.p;draw()}
    else if(D.d)window.openDealList(D.d==='o'?'p':D.d,D.t||null,D.m||null);
    else if(D.k){var c=b.closest('.card');window.openLeadList(D.k,c.dataset.t,c.dataset.m,period)}
  });

  box.addEventListener('change',function(e){if(e.target.matches('.mon select')){smon=e.target.value;draw()}});
  box.addEventListener('submit',function(e){e.preventDefault();gUnlock(e.target.elements.c.value)});
  fetch('duty.json?t='+Date.now()).then(function(r){return r.ok?r.json():null}).then(function(j){duty=j;drawDuty()}).catch(function(){});
  Promise.all(['gm.json','gmkeys.json'].map(function(f){return fetch(f+'?t='+Date.now()).then(function(r){return r.ok?r.json():null})})).then(function(a){gm=a[0];gkeys=a[1];draw()}).catch(function(){});
  fetch('plan.json?t='+Date.now()).then(function(r){return r.ok?r.json():null}).then(function(j){plan=j;drawMain();draw()}).catch(function(){});
  fetch('sales.json?t='+Date.now()).then(function(r){return r.ok?r.json():null}).then(function(j){sales=j;draw()}).catch(function(){});
  fetch('kpi.json?t='+Date.now()).then(function(r){return r.ok?r.json():null}).then(function(j){kpi=j;drawMain();draw()}).catch(function(){});
  fetch('vacation.html').then(function(r){return r.ok?r.text():''}).then(function(h){
    var m=/const DATA=(\[\[.*?\]\]);/.exec(h),y=/new Date\((\d{4}),m-1/.exec(h);if(m&&y){vac={rows:JSON.parse(m[1]),y:+y[1]};draw()}}).catch(function(){});

  /* Кнопка «Обновить»: забирает всё свежее с сайта и возвращает на ту же вкладку */
  var TK='crmTab',rb=document.createElement('button'),rbusy=false;
  rb.type='button';rb.id='crmRefresh';rb.innerHTML='<span>↻</span> <em>Обновить</em>';document.body.appendChild(rb);
  function say(t){rb.querySelector('em').textContent=t}
  function refresh(quiet){
    if(rbusy)return;rbusy=true;rb.classList.add('go');say('Обновляю…');
    var tab=['vac','me','duty'].filter(function(c){return document.body.classList.contains(c)})[0]||'main';
    var F=['./','index.html','my.js','pin.js','plan.json','kpi.json','sales.json','duty.json','gm.json','gmkeys.json','vacation.html'];
    fetch('manifest.json?net='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return navigator.serviceWorker?navigator.serviceWorker.getRegistrations().then(function(g){return Promise.all(g.map(function(x){return x.update()}))}).catch(function(){}):0})
    .then(function(){return Promise.all(F.map(function(f){return fetch(f,{cache:'reload'}).catch(function(){})}))})
    .then(function(){try{sessionStorage.setItem(TK,JSON.stringify({t:tab,at:Date.now()}))}catch(e){}location.reload()})
    .catch(function(){rbusy=false;rb.classList.remove('go');say(quiet?'Обновить':'Нет сети');if(!quiet)setTimeout(function(){say('Обновить')},3000)})}
  rb.addEventListener('click',function(){refresh(false)});
  try{var tk=JSON.parse(sessionStorage.getItem(TK)||'null');sessionStorage.removeItem(TK);
    if(tk&&Date.now()-tk.at<60000){var go={vac:b2,me:b3,duty:b4}[tk.t];if(go)go.click();say('Обновлено');setTimeout(function(){say('Обновить')},3000)}}catch(e){}
  /* вернулся в приложение после 10 минут — обновляем сами */
  var hid=0;document.addEventListener('visibilitychange',function(){
    if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>600000){hid=0;refresh(true)}});
})();
