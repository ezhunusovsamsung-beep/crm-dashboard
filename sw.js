// Service worker: сначала сеть, сохранённая копия — только если сети нет.
// Раньше было наоборот: при открытии показывалась старая копия, свежая — лишь со второго раза.
var CACHE = "crm-audit-v3";

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(["./index.html", "./manifest.json", "./my.js", "./pin.js"]); }).catch(function(){}));
  self.skipWaiting();
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  var u = new URL(e.request.url);
  if(e.request.method !== "GET" || u.origin !== self.location.origin || u.searchParams.has("net")) return;   // ?net — проверка, есть ли связь
  var key = u.origin + u.pathname.replace(/\/$/, "/index.html");   // без ?t=…, чтобы копия была одна
  e.respondWith(
    fetch(e.request.url, {cache: "no-cache"}).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        e.waitUntil(caches.open(CACHE).then(function(c){ return c.put(key, copy); }));
      }
      return resp;
    }).catch(function(){
      return caches.match(key).then(function(hit){ return hit || Response.error(); });
    })
  );
});
