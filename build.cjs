'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;
const readText = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const read = name => readText(path.join('src', name));
const license = readText('LICENSE').trimEnd();
let html = read('index.template.html').replace('<!--__LICENSE__-->', () => '<!--\n' + license + '\n-->');
const css=read('style.css').replace('__COVER__','data:image/jpeg;base64,'+fs.readFileSync(path.join(root,'assets/cover.jpg')).toString('base64'));
const sections={CSS:css+'\n'+read('online.css'),ONLINE:read('online.js'),LEVELS:read('levels.js'),ENGINE:read('engine.js'),RENDER:read('render.js'),SOUND:read('sound.js'),SAVE:read('save.js'),MOBILE:read('mobile.js'),APP:read('app.js'),HERO:read('hero.js')};
for(const [id,source] of Object.entries(sections)){
 const sectionMarker = '/*__' + id + '__*/';
 if (!html.includes(sectionMarker)) throw Error('Missing slot ' + id);
 html=html.replace(sectionMarker,()=>id==='CSS'?source:source.replace(/<\/script/gi,'<\\/script'));
}
if(/\/\*__[A-Z]+__\*\//.test(html))throw Error('Incomplete bundle');
const hash=crypto.createHash('sha256').update(html).digest('hex').slice(0,16);
fs.writeFileSync(path.join(root,'index.html'),html);
const sw=`'use strict';
const base=new URL('./',self.location.href);
const entry=new URL('index.html',base).href;
const prefix='mee-yao:'+base.pathname+':';
const cacheName=prefix+'${hash}';
self.addEventListener('install',event=>{event.waitUntil((async()=>{const c=await caches.open(cacheName);const r=await fetch(entry,{cache:'reload'});if(!r.ok)throw Error('Game is unavailable');await c.put(entry,r);await self.skipWaiting();})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET')return;const u=new URL(event.request.url);if(u.origin!==base.origin||!(u.pathname===base.pathname||u.pathname===new URL(entry).pathname))return;
event.respondWith((async()=>{const c=await caches.open(cacheName);try{const fresh=await fetch(entry,{cache:'no-cache'});if(fresh&&fresh.ok){await c.put(entry,fresh.clone());return fresh;}}catch{}const saved=await c.match(entry);return saved||fetch(event.request);})());});`;
fs.writeFileSync(path.join(root,'sw.js'),sw);
console.log('Mee-Yao',hash,Buffer.byteLength(html),'bytes');

