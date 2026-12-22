/* Вход по PIN-коду. Это защита от случайного просмотра, а не шифрование данных. */
(function(){
  var H='910c0c95831f4ea8780a677c0a84abea7fbd0da4f7a71b49366836fcca77d6b3', K='crmPin';
  var ok=false; try{ok=localStorage.getItem(K)===H}catch(e){}
  if(ok) return;
  document.documentElement.className+=' locked';
  var st=document.createElement('style');
  st.textContent='html.locked body{visibility:hidden;overflow:hidden}#pinGate{visibility:visible;position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#1E2429;font-family:system-ui,sans-serif;padding:20px}#pinGate form{background:#fff;border-radius:16px;padding:28px 24px;width:min(340px,100%);text-align:center;box-shadow:0 20px 60px #0007}#pinGate h2{margin:0 0 6px;font-size:22px;color:#1E2429}#pinGate p{margin:0 0 18px;color:#57616A;font-size:14px}#pinGate input{width:100%;font-size:28px;letter-spacing:10px;text-align:center;padding:12px;border:1px solid #DEDACC;border-radius:10px;box-sizing:border-box}#pinGate button{margin-top:14px;width:100%;min-height:48px;font-size:17px;font-weight:600;border:0;border-radius:10px;background:#2B5F82;color:#fff}#pinGate .er{color:#AA3A2E;min-height:20px;margin-top:10px;font-size:14px}';
  document.head.appendChild(st);
  function sha(t){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}
  function show(){
    var g=document.createElement('div');g.id='pinGate';
    g.innerHTML='<form><h2>Аудит CRM</h2><p>NKB GROUP · введите PIN-код</p><input type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN-код"><button type="submit">Войти</button><div class="er"></div></form>';
    document.body.appendChild(g);
    var f=g.querySelector('form'),i=g.querySelector('input'),er=g.querySelector('.er');i.focus();
    f.addEventListener('submit',function(e){e.preventDefault();sha(i.value.trim()).then(function(h){
      if(h===H){try{localStorage.setItem(K,H)}catch(e){}document.documentElement.className=document.documentElement.className.replace(' locked','');g.remove();}
      else{er.textContent='Неверный PIN-код';i.value='';i.focus();}
    })});
  }
  if(document.body)show();else document.addEventListener('DOMContentLoaded',show);
})();
