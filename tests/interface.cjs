"use strict";
const {assert,fs,path,project,output,report,browser,url,startObservation} = require("./harness.cjs");
const {createRoomServer} = require("../server/start.cjs");
const http = require("node:http");
const {WebSocketServer} = require("ws");
const cases=[];
async function check(name, run) { await run(); cases.push(name); console.log("PASS",name); }
async function run() {
 fs.mkdirSync(output,{recursive:true});
 const b=await browser();const errors=[],requests=[];
 try{
  const desktop=await b.newContext({viewport:{width:1280,height:800},reducedMotion:"reduce"});
  await desktop.addInitScript(startObservation);
  const p=await desktop.newPage();p.setDefaultTimeout(6500);
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>requests.push(r.url()));
  await p.goto(url());
  await check("desktop title is legible, interactive FX dock responds, and the inline offline bundle opens",async()=>{
   assert(await p.locator("#start").isVisible());
   assert.match(await p.title(),/咪咦嗷.*雪夜末班车/);
   assert.match(await p.locator("h1").innerText(),/咪咦嗷/);
   assert.match(await p.locator(".mast").innerText(),/咪咦嗷/);
   assert.match(await p.locator(".mast").innerText(),/雪夜末班车/);
   assert.equal(await p.locator("#gift-toss-btn").isVisible(),true);
   assert.equal(/雨线三猫|雨线电台|借你一爪/.test(await p.locator("#home").innerText()),false);
   assert(await p.locator("#hero-fx").isVisible());
   assert(await p.locator("#tutorial-btn").isVisible());
   const dock=p.locator("#crew-dock");assert(await dock.isVisible());
   await dock.locator('[data-hero-cat="2"]').click();
   assert.equal(await dock.locator('[data-hero-cat="2"]').getAttribute("aria-pressed"),"true");
   assert.match(await p.locator("#crew-tagline").innerText(),/Boss/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const heroMetrics=await p.evaluate(()=>{
    const cover=document.querySelector("#home .cover");
    const rect=cover?.getBoundingClientRect();
    const sR=document.querySelector("#start")?.getBoundingClientRect();
    const oR=document.querySelector("#online-start")?.getBoundingClientRect();
    const heroBtnDiff=sR&&oR?Math.abs(sR.height-oR.height):999;
    const ctxBlocked=["#home .cover","h1"].every(sel=>{
     const el=document.querySelector(sel);
     if(!el) return false;
     const ev=new MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2});
     return el.dispatchEvent(ev)===false && ev.defaultPrevented===true;
    });
    return {heroFill:!!rect && rect.height>=innerHeight*0.92,heroBtnDiff,ctxBlocked};
   });
   assert.equal(heroMetrics.heroFill,true);
   assert(heroMetrics.heroBtnDiff<=1,"Desktop hero CTAs height mismatch: "+heroMetrics.heroBtnDiff);
   assert.equal(heroMetrics.ctxBlocked,true);
   await p.screenshot({path:path.join(output,"title.png"),timeout:15000});
  });
  await check("manual, ticket box, and settings are reachable from the title, with active keyboard focus",async()=>{
   await p.setViewportSize({width:1280,height:720});
   await p.locator("#manual").click();assert(await p.locator("#modal").isVisible());
   assert(await p.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)));
   for (const tabAct of ["help-kb","help-touch","help-crew"]) {
    await p.locator(`[data-act="${tabAct}"]`).click();
    assert.equal(await p.locator(`[data-act="${tabAct}"]`).getAttribute("aria-selected"),"true");
    const mFit=await p.evaluate(()=>{
     const m=document.querySelector("#modal"),mr=m.getBoundingClientRect(),b=m.querySelector('[data-act="close"]')?.getBoundingClientRect();
     return {sh:m.scrollHeight,ch:m.clientHeight,bBot:b?b.bottom:0,mBot:mr.bottom,ih:innerHeight};
    });
    assert(mFit.sh<=mFit.ch+1,`720p manual (${tabAct}) overflows modal: `+JSON.stringify(mFit));
    assert(mFit.bBot>0 && mFit.bBot<=mFit.mBot+1 && mFit.bBot<=mFit.ih,`720p manual (${tabAct}) return button clipped: `+JSON.stringify(mFit));
   }
   assert.match(await p.locator("#modal-content").innerText(),/Goldie/);
   await p.keyboard.press("Escape");
   await p.waitForFunction(()=>!document.querySelector("#modal").open);
   await p.setViewportSize({width:1280,height:720});
   await p.locator("#tickets").click();assert(await p.locator("#modal").isVisible());
   assert.equal(await p.locator(".record").count(),3);
   for (const tAct of ["tickets-speed","tickets-skill","tickets-coop","tickets-bloopers","tickets-arcade"]) {
    await p.locator(`[data-act="${tAct}"]`).click();
    assert.equal(await p.locator(`[data-act="${tAct}"]`).getAttribute("aria-selected"),"true");
    assert(await p.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)));
    const hFit=await p.evaluate(()=>{
     const m=document.querySelector("#modal"),mr=m.getBoundingClientRect();
     return {sh:m.scrollHeight,ch:m.clientHeight,bot:mr.bottom,ih:innerHeight,ovX:document.documentElement.scrollWidth>innerWidth};
    });
    assert(hFit.sh<=hFit.ch+1,`720p honor tab (${tAct}) overflows modal: `+JSON.stringify(hFit));
    assert(hFit.bot<=hFit.ih+1,`720p honor tab (${tAct}) clipped: `+JSON.stringify(hFit));
    assert.equal(hFit.ovX,false);
   }
   await p.keyboard.press("Escape");
   await p.waitForFunction(()=>!document.querySelector("#modal").open);
   await p.setViewportSize({width:1280,height:800});
   await p.locator("#prefs").click();assert(await p.locator("#modal").isVisible());
   assert.match(await p.locator("#volume-val").innerText(),/%$/);
   await p.locator('[data-act="export"]').click();
   assert(await p.locator(".dialog-success").isVisible());
   await p.keyboard.press("Escape");
   await p.waitForFunction(()=>!document.querySelector("#modal").open);
  });
  await check("warm-up tutorial opens first, skip enters station one, keyboard switches actors, pause freezes simulation",async()=>{
   await p.locator("#start").click();assert.match(await p.locator("#room-name").textContent(),/启程.*教学站/);
   await p.locator('[data-act="go"]').click();
   await p.waitForFunction(()=>window.__qaReadGame?.isTutorial && !document.querySelector("#modal").open && !document.querySelector("#play").hidden);
   assert(await p.locator("#tutorial-bar").isVisible());
   assert(await p.locator("#stage-bubble").isVisible());
   const stageMetrics=await p.evaluate(()=>{
    const sb=document.querySelector("#stage-bubble");
    const st=document.querySelector("#stage");
    if(!sb||!st) return {text:"",inside:false,ctxBlocked:false};
    const r1=sb.getBoundingClientRect();
    const r2=st.getBoundingClientRect();
    const ev=new MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2});
    const ctxBlocked=st.dispatchEvent(ev)===false && ev.defaultPrevented===true;
    return {
     text:sb.innerText||"",
     inside:r1.width>0&&r1.height>0&&r1.left>=r2.left-1&&r1.right<=r2.right+1&&r1.top>=r2.top-1&&r1.bottom<=r2.bottom+1,
     ctxBlocked
    };
   });
   assert.match(stageMetrics.text,/教学/);
   assert.match(stageMetrics.text,/步骤/);
   assert.equal(stageMetrics.inside,true);
   assert.equal(stageMetrics.ctxBlocked,true);
   await p.locator("#skip-tutorial").click();
   await p.locator('[data-act="go"]').waitFor({timeout:5000});
   assert.match(await p.locator("#room-name").textContent(),/雨棚候车台|落雪候车台/);
   await p.locator('[data-act="go"]').click();
   await p.waitForFunction(()=>window.__qaReadGame && !window.__qaReadGame.isTutorial && !document.querySelector("#modal").open && !document.querySelector("#play").hidden);
   const fitMetrics=await p.evaluate(()=>({
    scrollH:document.documentElement.scrollHeight,
    innerH:innerHeight,
    deckB:document.querySelector(".deck")?.getBoundingClientRect().bottom||0,
    keyB:document.querySelector(".keyline")?.getBoundingClientRect().bottom||0
   }));
   assert(fitMetrics.scrollH<=fitMetrics.innerH+1,"Desktop vertical overflow: "+JSON.stringify(fitMetrics));
   assert(fitMetrics.deckB<=fitMetrics.innerH+1,"Desktop .deck cut off: "+JSON.stringify(fitMetrics));
   assert(fitMetrics.keyB<=fitMetrics.innerH+1,"Desktop .keyline cut off: "+JSON.stringify(fitMetrics));
   await p.locator("#key-scheme").click();
   assert.equal(await p.locator("#key-scheme").getAttribute("aria-pressed"),"true");
   assert.match(await p.locator(".keyline [data-move-keys]").innerText(),/A D/);
   await p.locator("#key-scheme").click();
   assert.equal(await p.locator("#key-scheme").getAttribute("aria-pressed"),"false");
   for (const vp of [{width:1280,height:720},{width:1536,height:740}]) {
    await p.setViewportSize(vp);
    const vpFit=await p.evaluate(()=>({w:innerWidth,h:innerHeight,sh:document.documentElement.scrollHeight,kb:document.querySelector(".keyline")?.getBoundingClientRect().bottom||0}));
    assert(vpFit.sh<=vpFit.h+1,"Viewport vertical overflow: "+JSON.stringify(vpFit));
    assert(vpFit.kb<=vpFit.h+1,"Viewport keyline cut off: "+JSON.stringify(vpFit));
   }
   await p.setViewportSize({width:1280,height:800});
   for(const i of [1,2,0]){
    await p.keyboard.press("Digit"+(i+1));assert.equal(await p.evaluate(()=>window.__qaReadGame.active),i);
   }
   await p.locator("#cat1").click();
   assert.equal(await p.evaluate(()=>document.activeElement===document.getElementById("game")),true);
   await p.keyboard.press("Digit1");assert.equal(await p.evaluate(()=>window.__qaReadGame.active),0);
   await p.keyboard.press("Escape");assert(await p.locator("#modal").isVisible());
   const before=await p.evaluate(()=>window.__qaReadGame.cats.map(a=>[a.x,a.y,a.hp]));
   await p.keyboard.down("ArrowRight");await p.waitForTimeout(200);await p.keyboard.up("ArrowRight");
   const after=await p.evaluate(()=>window.__qaReadGame.cats.map(a=>[a.x,a.y,a.hp]));
   assert.deepEqual(after,before);await p.keyboard.press("Escape");await p.waitForFunction(()=>!document.querySelector("#modal").open);
   await p.locator("#hint-top").click();assert(await p.locator("#modal").isVisible());
   assert.match(await p.locator("#modal-title").innerText(),/通关提示/);
   await p.keyboard.press("Escape");
   await p.screenshot({path:path.join(output,"play-desktop.png"),timeout:15000});
  });
  await check("airplane-mode reload and fresh start via the same portable entry",async()=>{
   await desktop.setOffline(true);await p.reload();assert(await p.locator("#start").isVisible());
   await p.locator("#start").click();await p.locator('[data-act="go"]').click();await p.waitForFunction(()=>window.__qaReadGame && !document.querySelector("#play").hidden);
  });
  await desktop.close();
  const mobile=await b.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await mobile.addInitScript(startObservation);
  const m=await mobile.newPage();m.on("pageerror",e=>errors.push(e.message));await m.goto(url());
  await check("landscape touch controls switch roles, move via floating joystick, suppress contextmenu, and open pause",async()=>{
   const heroBtnMatch=await m.evaluate(()=>{const a=document.querySelector("#start").getBoundingClientRect(),b=document.querySelector("#online-start").getBoundingClientRect();return Math.abs(a.height-b.height);});
   assert(heroBtnMatch<=1,"Landscape hero CTAs height mismatch: "+heroBtnMatch);
   await m.locator("#start").tap();await m.locator('[data-act="go"]').tap();await m.waitForFunction(()=>window.__qaReadGame && !document.querySelector("#modal").open);
   const cards=m.locator("#crew button");await cards.nth(1).tap();assert.equal(await m.evaluate(()=>window.__qaReadGame.active),1);
   const btn=m.locator('#touch [data-key=right]');assert(await btn.isVisible());const box=await btn.boundingBox();
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=845&&box.y+box.height<=391);
   const oldX=await m.evaluate(()=>window.__qaReadGame.cats[1].x);const cdp=await mobile.newCDPSession(m);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   await m.waitForFunction(x=>window.__qaReadGame.cats[1].x>x+9,oldX);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   const joy=m.locator("#solo-joy");const jbox=await joy.boundingBox();
   assert(jbox.x>=0&&jbox.y>=0&&jbox.x+jbox.width<=845&&jbox.y+jbox.height<=391);
   const jx0=jbox.x+jbox.width*0.5,jy0=jbox.y+jbox.height*0.45;
   const preLeftX=await m.evaluate(()=>window.__qaReadGame.cats[1].x);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:jx0,y:jy0}]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:jbox.x+10,y:jy0}]});
   await m.waitForFunction(x=>window.__qaReadGame.cats[1].x<x-8&&document.querySelector("#solo-joy").classList.contains("dir-left"),preLeftX);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   await m.waitForFunction(()=>!document.querySelector("#solo-joy").classList.contains("is-active"));
   const ctxBlocked=await m.evaluate(()=>["#game","#solo-joy","#touch .act-attack"].every(sel=>{
    const el=document.querySelector(sel);const ev=new MouseEvent("contextmenu",{bubbles:true,cancelable:true});
    return el.dispatchEvent(ev)===false&&ev.defaultPrevented===true;
   }));
   assert.equal(ctxBlocked,true);
   const actInfo=await m.evaluate(()=>({iw:innerWidth,ih:innerHeight,boxes:Array.from(document.querySelectorAll("#touch .act-btn")).map(b=>{const r=b.getBoundingClientRect();return{key:b.dataset.key,l:r.left,t:r.top,r:r.right,b:r.bottom};})}));
   assert.equal(actInfo.boxes.length,5);
   for(const b of actInfo.boxes)assert(b.l>=0&&b.t>=0&&b.r<=actInfo.iw+1&&b.b<=actInfo.ih+1,"action button out of bounds: "+b.key);
   for(let i=0;i<actInfo.boxes.length;i++)for(let j=i+1;j<actInfo.boxes.length;j++){
    const a=actInfo.boxes[i],c=actInfo.boxes[j];
    assert(a.r<=c.l+1||c.r<=a.l+1||a.b<=c.t+1||c.b<=a.t+1,`landscape buttons overlap: ${a.key} & ${c.key}`);
   }
   assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await m.screenshot({path:path.join(output,"play-mobile.png"),timeout:15000});
   await m.locator("#pause").tap();assert(await m.locator("#modal").isVisible());
   await cdp.detach();
  });
  await mobile.close();
  const portrait=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await portrait.addInitScript(startObservation);
  const pm=await portrait.newPage();pm.on("pageerror",e=>errors.push(e.message));await pm.goto(url());
  await check("portrait touch layout places joystick and circular buttons cleanly below canvas without overlap",async()=>{
   await pm.locator("#start").tap();await pm.locator('[data-act="go"]').tap();await pm.waitForFunction(()=>window.__qaReadGame && !document.querySelector("#modal").open);
   assert.equal(await pm.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const layout=await pm.evaluate(()=>{
    const g=document.getElementById("game").getBoundingClientRect();
    const t=document.getElementById("touch").getBoundingClientRect();
    const joy=document.getElementById("solo-joy").getBoundingClientRect();
    const btns=Array.from(document.querySelectorAll("#touch .act-btn")).map(b=>{const r=b.getBoundingClientRect();return{key:b.dataset.key,l:r.left,t:r.top,r:r.right,b:r.bottom};});
    return{g:{b:g.bottom},t:{t:t.top,b:t.bottom},joy:{l:joy.left,t:joy.top,r:joy.right,b:joy.bottom},btns,w:innerWidth,h:innerHeight};
   });
   assert(layout.t.t>=layout.g.b-1,"touch area overlaps portrait canvas");
   const ctxLayout=await pm.evaluate(()=>{
    const c=document.getElementById("context").getBoundingClientRect();
    const b=document.getElementById("stage-bubble").getBoundingClientRect();
    const sep=c.height===0||(c.bottom<=b.top+1||b.bottom<=c.top+1||c.right<=b.left+1||b.right<=c.left+1);
    return{h:c.height,sep};
   });
   assert(ctxLayout.h<60,"portrait #context stretched vertically: "+ctxLayout.h);
   assert(ctxLayout.sep,"portrait #context overlaps #stage-bubble");
   assert(layout.joy.l>=0&&layout.joy.r<=layout.w&&layout.joy.t>=0&&layout.joy.b<=layout.h);
   for(const b of layout.btns)assert(b.l>=0&&b.r<=layout.w+1&&b.t>=0&&b.b<=layout.h+1,"portrait button out of bounds: "+b.key);
   for(let i=0;i<layout.btns.length;i++)for(let j=i+1;j<layout.btns.length;j++){
    const a=layout.btns[i],c=layout.btns[j];
    const sep=a.r<=c.l+1||c.r<=a.l+1||a.b<=c.t+1||c.b<=a.t+1;
    assert(sep,`portrait buttons overlap: ${a.key} & ${c.key}`);
   }
   await pm.screenshot({path:path.join(output,"play-mobile-portrait.png"),timeout:15000});
  });
  await portrait.close();
  const srv=createRoomServer();
  await new Promise(r=>srv.server.listen(0,"127.0.0.1",r));
  const roomOrigin="http://127.0.0.1:"+srv.server.address().port+"/";
  try{
   const onDesk=await b.newContext({viewport:{width:1280,height:720},reducedMotion:"reduce"});
   const op=await onDesk.newPage();op.setDefaultTimeout(8000);op.on("pageerror",e=>errors.push(e.message));
   await onDesk.grantPermissions(["clipboard-read","clipboard-write"],{origin:roomOrigin});
   await check("online room header copy persists state, restores canvas focus, keeps #net-message clean, and fits 390px portrait",async()=>{
    await op.goto(roomOrigin);
    await op.locator("#online-start").click();
    await op.locator("#net-create").click();
    await op.locator("#net-game").waitFor({state:"visible"});
    await op.locator("#net-copy-code").waitFor({state:"visible"});
    await op.locator("#net-copy-code").click();
    await op.waitForTimeout(250);
    const copyState=await op.evaluate(()=>({
     copied:document.getElementById("net-copy-code")?.classList.contains("is-copied"),
     activeId:document.activeElement?.id||""
    }));
    assert.equal(copyState.copied,true);
    assert.equal(copyState.activeId,"net-game");
    await op.locator("#net-tools-btn").click();
    await op.locator("#net-panel").getByRole("button",{name:"复制邀请码",exact:true}).click();
    await op.locator("#net-dlg-msg").waitFor({state:"visible"});
    assert.equal(await op.locator("#net-message").isVisible(),false);
    await op.locator("#net-close").click();
    assert.equal(await op.locator("#net-message").isVisible(),false);

    const onMob=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const mp=await onMob.newPage();mp.setDefaultTimeout(8000);mp.on("pageerror",e=>errors.push(e.message));
    await mp.goto(roomOrigin);
    await mp.locator("#online-start").click();
    await mp.locator("#net-create").click();
    await mp.locator("#net-game").waitFor({state:"visible"});
    await mp.locator("#net-copy-code").waitFor({state:"visible"});
    assert.equal(await mp.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"390x844 online room horizontal overflow");
    await onMob.close();
   });
   await onDesk.close();
  }finally{await srv.close();}

  await check("gift toss runtime shell mounts only when modules exist and records into isolated honor wall tab",async()=>{
   const gCtx=await b.newContext({viewport:{width:1280,height:720},reducedMotion:"reduce"});
   const gp=await gCtx.newPage();gp.setDefaultTimeout(6500);gp.on("pageerror",e=>errors.push(e.message));
   await gp.goto(url());
   await gp.evaluate(()=>{
    delete window.GiftTossGame;
    window.dispatchEvent(new Event("mee-yao:home-refresh"));
   });
   assert.equal(await gp.locator("#gift-toss-btn").isVisible(),false);
   await gp.evaluate(()=>{
    const log=[];window.__gtLog=log;window.__gtDrawCalls=[];window.__gtStepAngles=[];
    window.GiftTossGame=class{
     constructor(opts={}){
      const fn=typeof opts==="function"?opts:(opts?.onEvent||(()=>{}));
      this.onEvent=fn;this.activeCat=0;this.score=0;this.combo=0;this.wind=0.4;this.calmTimer=0;
      this.timeLeft=60;this.time=0;this.shots=0;this.charging=false;this.aimAngle=-0.68;this._canBoost=true;
      window.__gtInstance=this;
     }
     get effectiveWind(){return this.calmTimer>0?0:this.wind;}
     selectCat(i){this.activeCat=i;log.push(["selectCat",i]);}
     action(a){
      log.push(["action",a]);
      if(a==="throwStart"){this.charging=true;return true;}
      if(a==="throwRelease"){this.charging=false;this.shots++;return true;}
      if(a==="bossBoost"){if(!this._canBoost)return false;this.score+=200;return true;}
      return false;
     }
     throwAt(p,ang){log.push(["throwAt",p,ang]);this.score+=500;this.combo=3;this.shots++;return true;}
     step(dt,inp={}){this.time+=dt;if(Number.isFinite(inp.aimAngle))window.__gtStepAngles.push(inp.aimAngle);}
    };
    window.GiftTossRenderer=class{
     draw(game,opts){window.__gtDrawCalls.push({argc:arguments.length,reduced:!!opts?.reducedMotion});}
    };
    window.dispatchEvent(new Event("mee-yao:home-refresh"));
   });
   await gp.locator("#gift-toss-btn").waitFor({state:"visible"});
   await gp.locator("#gift-toss-btn").click();
   await gp.locator("#gift-toss").waitFor({state:"visible"});
   assert.equal(await gp.locator("#gt-combo").textContent(),"×0");
   assert.equal(await gp.evaluate(()=>document.getElementById("gt-stage").contains(document.getElementById("gt-tip"))),false);
   await gp.locator("#gt-cat2").click();
   assert.equal(await gp.locator("#gt-cat2").getAttribute("aria-pressed"),"true");
   await gp.keyboard.press("KeyJ");
   assert.equal(await gp.evaluate(()=>window.__gtLog.some(x=>x[0]==="action"&&x[1]==="bossBoost") && !window.__gtLog.some(x=>x[0]==="action"&&x[1]==="throwStart")),true);
   const box=await gp.locator("#gt-canvas").boundingBox();
   await gp.mouse.move(box.x+box.width*0.5,box.y+box.height*0.5);
   await gp.mouse.down();
   await gp.mouse.move(box.x+box.width*0.4,box.y+box.height*0.65);
   await gp.waitForTimeout(80);
   await gp.mouse.up();
   assert(await gp.evaluate(()=>window.__gtStepAngles.length>0));
   assert(await gp.evaluate(()=>window.__gtDrawCalls.some(c=>c.argc===2 && c.reduced===true)));
   await gp.evaluate(()=>{window.__gtInstance.calmTimer=2.5;});
   await gp.waitForFunction(()=>document.getElementById("gt-wind").textContent.includes("静风"));
   await gp.evaluate(()=>{
    window.__gtInstance.onEvent("sound",{name:"bell"});
    window.__gtInstance.onEvent("finish",{score:1620,maxCombo:7,hits:12,shots:14,accuracy:0.86,trainBonusHit:true,catUsed:[0,2]});
   });
   await gp.locator("#modal").waitFor({state:"visible"});
   assert.match(await gp.locator("#modal-content").innerText(),/1620/);
   await gp.locator('[data-act="tickets-arcade"]').click();
   assert.equal(await gp.locator('[data-act="tickets-arcade"]').getAttribute("aria-selected"),"true");
   assert.match(await gp.locator("#modal-content").innerText(),/1620 分/);
   const savedGt=await gp.evaluate(()=>JSON.parse(localStorage.getItem("mee-yao.save.v1")).sideRecords.giftToss);
   assert.equal(savedGt.bestScore,1620);
   assert.equal(savedGt.bestCombo,7);
   assert.equal(savedGt.lastCat,2);
   await gp.locator('[data-act="close"]').click();
   await gp.locator("#gt-exit").click();
   await gp.locator("#home").waitFor({state:"visible"});
   await gCtx.close();
  });

  // Mock WS contract test covering BeatRush, Connect-4 across 4 viewports, and world.awards + third key isolation
  const mockHttp=http.createServer((req,res)=>{
   const rel=req.url==="/"||req.url==="/index.html"?"index.html":req.url==="/sw.js"?"sw.js":null;
   if(!rel){res.writeHead(404);res.end();return;}
   res.writeHead(200,{"Content-Type":rel.endsWith(".js")?"application/javascript":"text/html; charset=utf-8"});
   res.end(fs.readFileSync(path.join(project,rel)));
  });
  const wss=new WebSocketServer({server:mockHttp,path:"/rooms"});
  let activeWs=null,mockState=null,sentPackets=[],mockSeat=0;
  wss.on("connection",ws=>{
   activeWs=ws;
   ws.on("message",buf=>{
    const pkt=JSON.parse(String(buf));
    sentPackets.push(pkt);
    if(pkt.type==="create"){
     ws.send(JSON.stringify({type:"welcome",code:"XMAS24",token:"tok-"+mockSeat,seat:mockSeat}));
     mockState={
      type:"state",code:"XMAS24",seat:mockSeat,host:mockSeat,now:1000,
      seats:[{id:0,connected:true,occupied:true,ready:true},{id:1,connected:true,occupied:true,ready:true},{id:2,connected:true,occupied:true,ready:true}],
      world:{
       roomIndex:0,completed:false,results:[],rewards:[],pendingSeatIds:[],frozenSeatIds:[],
       sim:{time:12.4,cats:[{id:0,x:120,y:360,vx:0,vy:0,hp:3,mode:"follow",face:1},{id:1,x:200,y:360,vx:0,vy:0,hp:3,mode:"follow",face:1},{id:2,x:280,y:360,vx:0,vy:0,hp:3,mode:"follow",face:1}],chip:{x:120,y:340,carrier:0},gates:{bridge:false},damage:0,rescues:0}
      },
      duel:{
       id:"d1",phase:"choose",players:[0,1],score:[0,0],chooser:0,round:1,game:null,turn:null,board:null,submitted:[],cancelVotes:[],deadline:35000,paused:false,last:null,winner:null,reason:"",stateVersion:1,
       availableGames:[
        {id:"rps",name:"暗号猜拳",shortDesc:"猜拳"},
        {id:"gomoku",name:"九路五子棋",shortDesc:"五子棋"},
        {id:"beatrush",name:"电台抢拍王",shortDesc:"圣诞铃抢拍"},
        {id:"connect4",name:"重力四子棋",shortDesc:"7x6四连"}
       ]
      }
     };
     ws.send(JSON.stringify(mockState));
    }else if(pkt.type==="choose"){
     mockState.now+=200;mockState.duel.phase="play";mockState.duel.game=pkt.game;mockState.duel.stateVersion++;
     if(pkt.game==="beatrush"){
      mockState.duel.gameState={subround:1,subScore:[0,0],phase:"wait",signalLive:false,lastEvent:null};
     }else if(pkt.game==="connect4"){
      mockState.duel.turn=0;
      mockState.duel.gameState={cells:Array(42).fill(-1),lastCol:-1,lastRow:-1,winCells:[]};
     }
     ws.send(JSON.stringify(mockState));
    }
   });
  });
  await new Promise(r=>mockHttp.listen(0,"127.0.0.1",r));
  const mockOrigin="http://127.0.0.1:"+mockHttp.address().port+"/";
  const pushState=mut=>{mockState.now+=150;mut(mockState);activeWs.send(JSON.stringify(mockState));};
  try{
   const pkCtx=await b.newContext({viewport:{width:1280,height:720},reducedMotion:"reduce"});
   const pkp=await pkCtx.newPage();pkp.setDefaultTimeout(7000);pkp.on("pageerror",e=>errors.push(e.message));
   await pkp.goto(mockOrigin);
   await pkp.evaluate(()=>localStorage.setItem("mee-yao.save.v1",JSON.stringify({version:1,unlocked:0,run:null,records:[null,null,null],journeys:0,lastTicket:null,prefs:{volume:.45,mute:false,reduced:true,touch:false}})));
   const soloBefore=await pkp.evaluate(()=>localStorage.getItem("mee-yao.save.v1"));
   await check("PK arcade renders BeatRush, Connect-4 without clipping across 4 viewports, world.awards, and third-key isolation",async()=>{
    await pkp.locator("#online-start").click();
    await pkp.locator("#net-create").click();
    await pkp.locator("#net-dialog").waitFor({state:"visible"});
    assert.equal(await pkp.locator("[data-game]").count(),4);
    await pkp.locator('[data-game="beatrush"]').click();
    await pkp.locator(".net-beat-lamp[data-phase='wait']").waitFor();
    pushState(s=>{s.duel.stateVersion++;s.duel.gameState.phase="decoy";});
    await pkp.locator(".net-beat-lamp[data-phase='decoy']").waitFor();
    pushState(s=>{s.duel.stateVersion++;s.duel.gameState.phase="go";s.duel.gameState.signalLive=true;});
    await pkp.locator(".net-beat-lamp[data-phase='go']").waitFor();
    sentPackets.length=0;
    await pkp.locator("[data-beat-trigger]").focus();
    await pkp.locator("[data-beat-trigger]").click();
    await pkp.waitForTimeout(60);
    const beatMove=sentPackets.find(x=>x.type==="move");
    assert.deepEqual(beatMove.move,{subround:1});
    pushState(s=>{s.duel.stateVersion++;s.duel.gameState={subround:1,subScore:[1,0],phase:"subround_end",signalLive:false,lastEvent:{winner:0,reactionMs:182}};});
    await pkp.locator(".net-beat-event").waitFor();
    assert.match(await pkp.locator(".net-beat-event").innerText(),/182 ms/);
    assert.equal(await pkp.evaluate(()=>document.getElementById("net-dialog").contains(document.activeElement)),true);
    // Late click during subround_end causes zero error message
    await pkp.locator("[data-beat-trigger]").click({force:true});
    assert.equal(await pkp.locator("#net-message").isVisible(),false);
    // Switch to Connect-4 & verify 4 viewports
    pushState(s=>{s.duel.round=2;s.duel.phase="choose";s.duel.game=null;s.duel.gameState=null;s.duel.stateVersion++;});
    await pkp.locator('[data-game="connect4"]').click();
    await pkp.locator(".net-c4-grid").waitFor();
    assert.equal(await pkp.locator(".net-c4-cell").count(),42);
    sentPackets.length=0;
    await pkp.locator('[data-c4-col="3"]').click();
    await pkp.waitForTimeout(60);
    const c4Move=sentPackets.find(x=>x.type==="move");
    assert.deepEqual(c4Move.move,{col:3});
    pushState(s=>{
     s.duel.stateVersion++;
     const cells=Array(42).fill(-1);
     for(let c=0;c<4;c++)cells[5*7+c]=0;
     s.duel.gameState={cells,lastCol:3,lastRow:5,winCells:[35,36,37,38]};
    });
    await pkp.waitForFunction(()=>document.querySelectorAll(".net-c4-cell.is-win").length===4&&document.querySelectorAll(".net-c4-cell.is-last").length===1);
    assert.equal(await pkp.locator(".net-c4-cell.is-win").count(),4);
    assert.equal(await pkp.locator(".net-c4-cell.is-last").count(),1);
    for(const vp of [{width:1280,height:720},{width:844,height:390},{width:844,height:320},{width:390,height:844}]){
     await pkp.setViewportSize(vp);
     const fit=await pkp.evaluate(()=>{
      const d=document.getElementById("net-dialog"),r=d.getBoundingClientRect();
      return {w:innerWidth,h:innerHeight,ovX:document.documentElement.scrollWidth>innerWidth,sh:d.scrollHeight,ch:d.clientHeight,top:r.top,bot:r.bottom};
     });
     assert.equal(fit.ovX,false,"Connect-4 ovX at "+JSON.stringify(fit));
     assert(fit.sh<=fit.ch+1,"Connect-4 dialog overflows vertically at "+JSON.stringify(fit));
     assert(fit.bot<=fit.h+1 && fit.top>=-1,"Connect-4 clipped outside viewport at "+JSON.stringify(fit));
    }
    await pkp.setViewportSize({width:1280,height:720});
    pushState(s=>{s.duel.phase="finished";s.duel.winner=0;s.duel.score=[2,0];s.duel.last={round:2,game:"connect4",winner:0};});
    pushState(s=>{
     s.world.roomIndex=2;
     s.world.completed=true;
     s.world.results=[{time:22,damage:0,rescues:1,firstTrain:false},{time:28,damage:1,rescues:0,firstTrain:false},{time:35,damage:0,rescues:2,firstTrain:true}];
     s.world.awards=[
      {catId:0,badge:"shield",title:"赶车闪电爪",detail:"全队最快冲刺"},
      {catId:1,badge:"relay",title:"黄金接力搭档",detail:"三次空中接力"},
      {catId:2,badge:"beat",title:"节拍指挥官",detail:"第二拍零失误"}
     ];
    });
    await pkp.locator(".net-award-card").first().waitFor();
    assert.equal(await pkp.locator(".net-award-card").count(),3);
    assert.deepEqual(await pkp.locator(".net-award-badge").allTextContents(),["反伤盾","接力","节拍"]);
    assert.equal(await pkp.evaluate(()=>localStorage.getItem("mee-yao.save.v1")),soloBefore);
    const onStats=await pkp.evaluate(()=>JSON.parse(localStorage.getItem("mee-yao.online-stats.v1")));
    assert.equal(onStats.duels.wins,1);
    assert.equal(onStats.coopClears,1);
    assert.equal(onStats.awardsEarned[0],"赶车闪电爪");
   });
   await pkCtx.close();

   // Verify Connect-4 pIdx->seat mapping for Bailey/Boss (players:[1,2], chooser:2) and ArrowRight skipping full columns
   mockSeat=2;
   const c4Ctx=await b.newContext({viewport:{width:1280,height:720},reducedMotion:"reduce"});
   const c4p=await c4Ctx.newPage();c4p.setDefaultTimeout(7000);c4p.on("pageerror",e=>errors.push(e.message));
   await check("Connect-4 maps pIdx cells to real player seats/colors and arrow keys skip full columns",async()=>{
    await c4p.goto(mockOrigin);
    await c4p.locator("#online-start").click();
    await c4p.locator("#net-create").click();
    await c4p.locator("#net-game").waitFor({state:"visible"});
    pushState(s=>{
     s.seat=2;s.host=2;
     const cells=Array(42).fill(-1);
     cells[5*7+0]=0; // pIdx 0 -> seat 1 (Bailey -> red)
     cells[5*7+2]=1; // pIdx 1 -> seat 2 (Boss / chooser -> gold)
     cells[1]=0;     // column 1 top occupied -> disabled
     s.duel={
      id:"d2",phase:"play",players:[1,2],score:[0,0],chooser:2,round:1,game:"connect4",turn:2,board:null,submitted:[],cancelVotes:[],deadline:40000,paused:false,last:null,winner:null,reason:"",stateVersion:1,
      availableGames:[{id:"connect4",name:"重力四子棋"}],
      gameState:{cells,lastCol:2,lastRow:5,winCells:[]}
     };
    });
    await c4p.locator(".net-c4-grid").waitFor();
    const cellCheck=await c4p.evaluate(()=>{
     const baileyCell=document.querySelector('[data-c4-row="5"][data-c4-col-cell="0"]');
     const bossCell=document.querySelector('[data-c4-row="5"][data-c4-col-cell="2"]');
     const chips=Array.from(document.querySelectorAll(".net-c4-chip")).map(el=>({text:el.textContent,disc:el.querySelector("i")?.dataset?.disc}));
     return {
      bDisc:baileyCell?.dataset?.disc, bLbl:baileyCell?.getAttribute("aria-label"),
      sDisc:bossCell?.dataset?.disc, sLbl:bossCell?.getAttribute("aria-label"),
      chips
     };
    });
    assert.equal(cellCheck.bDisc,"red");
    assert.match(cellCheck.bLbl,/Bailey/);
    assert.equal(cellCheck.sDisc,"gold");
    assert.match(cellCheck.sLbl,/Boss/);
    assert.deepEqual(cellCheck.chips,[{text:"Bailey",disc:"red"},{text:"Boss",disc:"gold"}]);
    await c4p.locator('[data-c4-col="0"]').focus();
    await c4p.keyboard.press("ArrowRight");
    assert.equal(await c4p.evaluate(()=>document.activeElement?.dataset?.c4Col),"2");
   });
   await c4Ctx.close();
  }finally{wss.close();await new Promise(r=>mockHttp.close(r));}
  assert.deepEqual(errors,[]);assert.equal(requests.filter(u=>/^https?:/i.test(u)&&!u.startsWith(new URL(url()).origin)).length,0);
  report("interface.json",{cases,errors,networkRequests:requests.filter(u=>/^https?:/.test(u)),entry:url()});
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

