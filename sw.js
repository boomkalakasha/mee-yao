'use strict';
const base=new URL('./',self.location.href);
const entry=new URL('index.html',base).href;
const prefix='mee-yao:'+base.pathname+':';
const cacheName=prefix+'2a50e84a2404e7bd';
self.addEventListener('install',event=>{event.waitUntil((async()=>{const c=await caches.open(cacheName);const r=await fetch(entry,{cache:'reload'});if(!r.ok)throw Error('Game is unavailable');await c.put(entry,r);await self.skipWaiting();})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET')return;const u=new URL(event.request.url);if(u.origin!==base.origin||!(u.pathname===base.pathname||u.pathname===new URL(entry).pathname))return;
event.respondWith((async()=>{const c=await caches.open(cacheName);try{const fresh=await fetch(entry,{cache:'no-cache'});if(fresh&&fresh.ok){await c.put(entry,fresh.clone());return fresh;}}catch{}const saved=await c.match(entry);return saved||fetch(event.request);})());});