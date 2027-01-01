const CACHE_NAME='lux-wear-admin-v28';
const APP_SHELL=['./','./index.html','./admin-login.html','./admin-dashboard.html','./luxwear-supabase.js','./luxwear-login.js','./luxwear-dashboard.js','./luxwear-store.js','./luxwear-profile.js','./luxwear-employees.js','./luxwear-editors.js','./luxwear-android-back.js','./manifest.webmanifest','./icons/luxwear-icon.svg'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET') return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin) return;
 event.respondWith(fetch(request).then(response=>{
   if(response&&response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
   return response;
 }).catch(()=>caches.match(request).then(cached=>cached || (request.mode==='navigate' ? caches.match('./admin-login.html') : Response.error()))));
});