"use strict";
const {browser,url,startObservation,assert,output,fs,path,report} = require("./harness.cjs");
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const b=await browser(); const events=[],errors=[];
 try{
  const ctx=await b.newContext({viewport:{width:1280,height:800},reducedMotion:"reduce"});
  await ctx.addInitScript(startObservation); const p=await ctx.newPage();p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.message));await p.goto(url());
  const at=()=>p.evaluate(()=>{const g=window.__qaReadGame;return {active:g?.active,cats:g?.cats.map(c=>[Math.round(c.x),Math.round(c.y),c.hp,c.mode]),gates:g?.gates,goal:g?.goalText,modal:document.querySelector("#modal").open,visible:document.querySelector("#modal-title")?.textContent,time:g?.time};});
  async function mark(label){const state=await at();events.push({label,state});console.log(label,JSON.stringify(state));}
  async function check(cond,arg,ms=11000){try{await p.waitForFunction(cond,arg,{timeout:ms});}catch(e){throw new Error("Player input timed out. "+JSON.stringify(await at())+" Predicate: "+String(cond));}}
  async function walk(x,ms=15000){
   const start=await p.evaluate(()=>window.__qaReadGame.cats[window.__qaReadGame.active].x);
   if(Math.abs(start-x)<2)return;
   const key=start<x?"ArrowRight":"ArrowLeft";
   await p.keyboard.down(key);
   try{await check(({x,right})=>{const g=window.__qaReadGame;return right?g.cats[g.active].x>=x:g.cats[g.active].x<=x;},{x,right:start<x},ms);}
   finally{await p.keyboard.up(key);}
  }
  const press=k=>p.keyboard.press(k), enter=()=>p.locator('[data-act="go"]').click();
  async function gatheredExit(){
   const g=await p.evaluate(()=>{const s=window.__qaReadGame;return s.level?.exit||window.RainLevels.find(l=>(l.snowTitle||l.title)===document.querySelector("#room-name").textContent).exit;});
   await walk(g.x+g.w-25);
   await check(()=>{const world=window.__qaReadGame;return world.exitCount===3 && world.chip.carrier>=0 && world.holdLock<=0;});
   await press("KeyE");await p.waitForFunction(()=>document.querySelector('#modal').open&&Boolean(document.querySelector('.result-grid')));await mark("exit with three cats and chip");
  }
  await p.locator("#start").click();assert.equal(await p.locator("#room-name").textContent(),"启程雪夜教学站");await enter();
  await p.waitForFunction(()=>window.__qaReadGame?.isTutorial && !document.querySelector("#modal").open);
  await walk(295);
  await press("Space");await check(()=>window.__qaReadGame.tutorialStep>=1);
  await press("Digit3");await check(()=>window.__qaReadGame.tutorialStep>=2);
  await press("KeyK");await check(()=>window.__qaReadGame.tutorialStep>=3);
  await press("Digit1");await press("KeyJ");await check(()=>window.__qaReadGame.gates.bridge && window.__qaReadGame.tutorialStep>=4);
  const tutExit=await p.evaluate(()=>window.__qaReadGame.level.exit);
  await walk(tutExit.x+tutExit.w-25);
  await check(()=>{const world=window.__qaReadGame;return world.exitCount===3 && world.chip.carrier>=0 && world.holdLock<=0;});
  await p.screenshot({path:path.join(output,"tutorial-treat.png"),timeout:15000});
  await press("KeyE");
  await p.waitForFunction(()=>document.querySelector("#room-name").textContent==="落雪候车台" && document.querySelector("#modal").open,{timeout:8000});
  await mark("tutorial celebration and transition into station one");
  await enter();
  await p.locator("#hint-top").click();assert.match(await p.locator("#modal-title").innerText(),/通关提示/);await press("Escape");
  await p.locator("#cat1").click();await press("Digit1");assert.equal(await p.evaluate(()=>window.__qaReadGame.active),0);
  // Exercise a real failure and reset before beginning the clean run.
  await press("KeyJ");await check(()=>window.__qaReadGame.cats.some(c=>c.hp<3));
  await press("Escape");await p.locator('[data-act="reset?"]').click();await p.locator('[data-act="reset"]').click();
  assert(await p.evaluate(()=>window.__qaReadGame.cats.every(c=>c.hp===3)));await mark("friendly damage and room retry");
  await press("Digit3");await press("KeyK");await press("Digit1");await press("KeyJ");
  await check(()=>window.__qaReadGame.gates.bridge);await mark("room one braced launch latches bridge");await gatheredExit();
  // Deliberately reload at the result screen and continue the persisted next-room checkpoint.
  await p.reload();assert.match(await p.locator("#start").innerText(),/继续/);await p.locator("#start").click();
  assert.equal(await p.locator("#room-name").textContent(),"暖灯检票夹层");await enter();
  await press("Digit2");await walk(443);await check(()=>window.__qaReadGame.cats[1].y>=463);
  await p.keyboard.down("ArrowRight");await press("KeyJ");
  try{await check(()=>window.__qaReadGame.cats[1].x>603,null,6000);}finally{await p.keyboard.up("ArrowRight");}
  await walk(638);await press("KeyE");await check(()=>window.__qaReadGame.gates.bridge);await mark("Bailey unlocks low service gate");
  await walk(686);await check(()=>window.__qaReadGame.holdLock<=0&&window.__qaReadGame.current.grounded);await press("KeyE");await check(()=>window.__qaReadGame.cats[1].y<400);
  await gatheredExit();await p.locator('[data-act="next"]').click();await enter();
  await press("Digit1");await press("KeyK");await press("Digit2");await press("KeyK");await press("Digit3");await press("KeyJ");
  await check(()=>window.__qaReadGame.gates.bridge);await mark("two allies and a single wave lock final bridge");
  await gatheredExit();assert.match(await p.locator("#modal-title").innerText(),/站台通行票/);
  await p.locator('[data-act="next"]').click();await enter();
  assert.match(await p.locator("#room-name").textContent(),/冰桥高架/);
  await mark("station 3 transitions into station 4 frost viaduct");
  await p.reload();assert.match(await p.locator("#start").innerText(),/继续/);await p.locator("#start").click();
  assert.match(await p.locator("#room-name").textContent(),/冰桥高架/);await enter();
  await p.keyboard.press("Escape");await p.locator('[data-act="home"]').click();await p.locator("#tickets").click();
  assert.equal(await p.locator(".record").count(),8);
  await p.screenshot({path:path.join(output,"honor-8-stations.png"),timeout:15000});
  assert.deepEqual(errors,[]);
  report("campaign-ui.json",{events,errors,entry:url()});
 }catch(e){report("campaign-ui-failure.json",{events,errors,message:e.stack});throw e;}
 finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});


