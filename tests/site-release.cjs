'use strict';
const {fs,path,assert,browser,project,report}=require('./harness.cjs');
const crypto=require('node:crypto');
const http=require('node:http');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
async function run(){
 const baseHtml=fs.readFileSync(path.join(project,'index.html'),'utf8');
 let currentHtml=baseHtml;
 const swSource=fs.readFileSync(path.join(project,'sw.js'),'utf8');
 const server=http.createServer((req,res)=>{
  if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});res.end(currentHtml);return;}
  if(req.url==='/sw.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-cache, no-store, must-revalidate'});res.end(swSource);return;}
  res.writeHead(404);res.end();
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const br=await browser();const ctx=await br.newContext({acceptDownloads:true});const p=await ctx.newPage();
 const url='http://127.0.0.1:'+server.address().port+'/';const cases=[];const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 try{
  await p.goto(url);await p.evaluate(async()=>{await navigator.serviceWorker.ready});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  currentHtml=baseHtml.replace('8 站协作冒险 · 双 Boss','SW-UPDATED-MARKER');
  await p.reload();
  assert.match(await p.locator('.chapter').innerText(),/SW-UPDATED-MARKER/);
  cases.push('network-first Service Worker immediately renders updated HTML while online');
  currentHtml=baseHtml;
  await p.reload();
  assert.match(await p.locator('.chapter').innerText(),/8 站协作冒险 · 双 Boss/);
  await ctx.setOffline(true);await p.reload();await p.locator('#start').click();await p.locator('[data-act="skip-tutorial"]').click();await p.getByRole('button',{name:/进入站台/}).click();await p.keyboard.press('Escape');
  await p.locator('button[data-act="prefs"]').click();assert(await p.getByRole('heading',{name:'设置与存档'}).isVisible());cases.push('HTTPS-compatible Service Worker controls local HTTP origin and game starts after offline reload');
  const dlPromise=p.waitForEvent('download');await p.locator('[data-act="export"]').click();const dl=await dlPromise;const contents=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));assert.equal(contents.run.room,0);cases.push('export from pause produces a valid room-entry save');
  const old=await p.evaluate(()=>localStorage.getItem('mee-yao.save.v1'));
  await p.locator('#load-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":999}')});
  await p.getByRole('button',{name:'恢复备份',exact:true}).click();assert(await p.locator('.dialog-notice').isVisible());assert.equal(await p.evaluate(()=>localStorage.getItem('mee-yao.save.v1')),old);cases.push('invalid import displays a readable error and preserves previous progress');
  contents.prefs.volume=.61;await p.locator('#load-file').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(contents))});await p.getByRole('button',{name:'恢复备份',exact:true}).click();
  await p.locator('#start').waitFor({state:'visible'});assert.match(await p.locator('#start').innerText(),/继续行动/);await p.locator('#prefs').click();assert.equal(await p.locator('#volume').inputValue(),'61');cases.push('confirmed backup restores settings and checkpoint through file picker UI');
  await p.locator('[data-act="new?"]').click();await p.locator('[data-act="prefs"]').click();assert.equal(await p.locator('#volume').inputValue(),'61');cases.push('new journey confirmation can be cancelled without changing progress');
  assert.deepEqual(errors,[]);report('site-release.json',{build:hash(fs.readFileSync(path.join(project,'index.html'))),cases,errors});console.log(cases.join('\n'));
 }finally{await br.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

