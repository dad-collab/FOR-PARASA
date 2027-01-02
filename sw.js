const CACHE="mti-shell-v83";
const ASSETS=["./","index.html","style.css","app.js","chatbot.js","syllabus-data.js","notes-maths-science.js","notes-sst-computer.js","notes-languages.js","notes-extra.js","notes-early.js","notes-content.js","supabase-config.js","supabase-client.js","manifest.json","logo.png","logo-mark.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});

/* Notification par tap: app kholo aur sahi page par le jao */
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 const page=(e.notification.data&&e.notification.data.page)||"dashboard";
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
  for(const c of list){if("focus" in c){c.focus();c.postMessage({type:"mti-open-page",page});return}}
  if(clients.openWindow)return clients.openWindow("./#"+page);
 }));
});
/* Backend push (VAPID server) kal ko lage to yahi handler chalega.
   Abhi koi push server nahi hai — app khula/background mein polling
   se notification aata hai, band app par push nahi jata. */
self.addEventListener("push",e=>{
 let d={title:"Mohit Teaching Institute",body:"Naya update aaya hai",page:"dashboard"};
 try{if(e.data)d={...d,...e.data.json()}}catch(err){if(e.data)d.body=e.data.text()}
 e.waitUntil(self.registration.showNotification(d.title,{
  body:d.body,icon:"logo-mark.png",badge:"icon-192.png",tag:"mti-push-"+Date.now(),renotify:true,requireInteraction:true,vibrate:[300,100,300,100,500],data:{page:d.page||"dashboard"}}));
});
