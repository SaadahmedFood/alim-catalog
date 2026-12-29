/* Alim catalog — offline shell only.
   The catalog itself is always fetched live; nothing about prices is cached here
   beyond what the page already keeps in localStorage. */
var SHELL = "alim-shell-v2";
var FILES = ["./", "./index.html", "./icon-192.png", "./icon-180.png", "./manifest.webmanifest", "./logo.png"];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(SHELL).then(function(c){
      return Promise.all(FILES.map(function(f){
        return c.add(new Request(f, {cache:"reload"})).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== SHELL) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url = new URL(req.url);
  if(url.origin !== location.origin) return;          /* catalog + images: never touched */

  if(req.mode === "navigate"){
    e.respondWith(
      fetch(req).then(function(r){
        var copy = r.clone();
        caches.open(SHELL).then(function(c){ c.put("./index.html", copy); });
        return r;
      }).catch(function(){ return caches.match("./index.html"); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(r){
        var copy = r.clone();
        caches.open(SHELL).then(function(c){ c.put(req, copy); });
        return r;
      });
    })
  );
});
