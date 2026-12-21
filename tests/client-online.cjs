'use strict';

const net = require('node:net');
const {setTimeout: sleep} = require('node:timers/promises');
const {assert, browser, report, fs, path, output} = require('./harness.cjs');
const {createRoomServer} = require('../server/start.cjs');

// A real TCP relay adds 50 ms in each direction to HTTP and WebSocket traffic.
async function network() {
  const sockets = new Set();
  let backend;
  const delay = 50;
  const relay = net.createServer(downstream => {
    const upstream = net.connect(backend.server.address().port,'127.0.0.1');
    for (const [from,to] of [[downstream,upstream],[upstream,downstream]]) {
      sockets.add(from);
      from.on('data',chunk => setTimeout(() => {if (!to.destroyed) to.write(chunk);},delay));
      from.on('end',() => setTimeout(() => to.end(),delay));
      from.on('error',()=>to.destroy());
      from.on('close',()=>{sockets.delete(from);to.destroy();});
    }
  });
  await new Promise(resolve=>relay.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+relay.address().port;
  backend=createRoomServer({origin});
  await new Promise(resolve=>backend.server.listen(0,'127.0.0.1',resolve));
  return {origin,async close(){
    for (const socket of sockets) socket.destroy();
    await backend.close();
    await new Promise(resolve=>relay.close(resolve));
  }};
}

const events=[];
const errors=[];
function mark(name){events.push(name);console.log('PASS',name);}
async function until(fn, label, timeout=12000) {
  const end=Date.now()+timeout;
  while (Date.now()<end) {if (fn()) return;await sleep(35);}
  throw Error('Timed out: '+label);
}
const button=(player,name)=>player.page.getByRole('button',{name,exact:true});
async function player(br,origin,mobile=false,soloBefore=false) {
  const ctx=await br.newContext({viewport:mobile?{width:844,height:320}:{width:1120,height:710},
    hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  const page=await ctx.newPage();
  page.setDefaultTimeout(8000);
  const p={page,ctx,state:null};
  page.on('pageerror',e=>errors.push(e.message));
  page.on('websocket',ws=>ws.on('framereceived',frame=>{
    const packet=JSON.parse(frame.payload.toString());
    if (packet.type==='state') p.state=packet;
  }));
  await page.goto(origin);
  if (soloBefore) {
    await page.locator('#start').click();
    await page.locator('[data-act="go"]').click();
    await page.keyboard.press('Escape');
    await page.locator('[data-act="home"]').click();
  }
  p.offlineSave=await page.evaluate(()=>localStorage.getItem('mee-yao.save.v1'));
  if (soloBefore) assert(p.offlineSave);
  await page.locator('#online-start').click();
  return p;
}
async function join(p, code) {
  if (code) {await p.page.locator('#net-code').fill(code);await p.page.locator('#net-join').click();}
  else await p.page.locator('#net-create').click();
  await p.page.locator('#net-game').waitFor({state:'visible'});
  await until(()=>p.state,'first room state');
}
async function keys(p,key) {
  await p.page.locator('#net-game').focus();
  await p.page.keyboard.press(key);
}
async function walk(p,target,timeout=15000) {
  const id=p.state.seat, x=()=>p.state.world.sim.cats[id].x, dir=x()<target?1:-1;
  if (Math.abs(x()-target)<8) return;
  const key=dir>0?'ArrowRight':'ArrowLeft';
  await p.page.locator('#net-game').focus();
  await p.page.keyboard.down(key);
  try { await until(()=>dir*(x()-target)>=0,'walk '+id+' to '+target+' from '+x(),timeout); }
  finally {await p.page.keyboard.up(key);}
}
async function align(p,target,face=0) {
  const cat=()=>p.state.world.sim.cats[p.state.seat];
  const canvas=p.page.locator('#net-game');
  await canvas.focus();
  if (cat().mode==='brace') {
    await keys(p,'KeyK');
    await until(()=>cat().mode!=='brace','release stance');
  }
  // Short ordinary key presses let the player approach without overshooting on a delayed link.
  // Advance only after the server has simulated the release and the replicated body is at rest.
  for (let attempt=0;attempt<16;attempt++) {
    const current=cat(), delta=target-current.x;
    if (current.grounded && current.vx===0 && Math.abs(delta)<=14 && (!face || current.face===face)) return;
    // If turning would carry the cat out of the target area, first walk behind it,
    // then approach from the requested side. This avoids alternating across its boundary.
    const needsRunUp=face && current.face!==face && delta*face<12;
    const distance=needsRunUp?target-face*36-current.x:delta;
    const direction=Math.sign(distance);
    if (direction) {
      const key=direction>0?'ArrowRight':'ArrowLeft';
      await canvas.focus();
      await p.page.keyboard.down(key);
      try {await sleep(Math.max(60,Math.min(180,Math.abs(distance)*3.2)));}
      finally {await p.page.keyboard.up(key);}
    }
    const observedAt=p.state.now;
    await until(()=>p.state.now>=observedAt+360 && cat().grounded && cat().vx===0,
      'replicated stop for seat '+p.state.seat);
  }
  throw Error('Could not establish launch/interaction position: '+JSON.stringify({
    seat:p.state.seat,target,face,actualX:cat().x,actualFace:cat().face,grounded:cat().grounded}));
}
async function invite(a,b,accept=true) {
  await until(()=>!a.state.duel,'previous result clears');
  if (await a.page.locator('#net-dialog').evaluate(d=>d.open)) await a.page.locator('#net-close').click();
  await a.page.locator('#net-tools-btn').click();
  await button(a,'挑战 Bailey').click();
  await button(b,accept?'接受挑战':'拒绝挑战').click();
}
async function hands(a,b,first,second) {
  await Promise.all([button(a,first).click(),button(b,second).click()]);
}
async function picture(p,name) {
  fs.mkdirSync(output,{recursive:true});
  await p.page.screenshot({path:path.join(output,name+'.png')});
}
async function five(a,b) {
  for (let i=0;i<5;i++) {
    if(i===3) await picture(b,'online-board');
    for (const [p,cell] of [[b,i],[a,9+i]]) {
      if (i===4 && p===a) break;
      await until(()=>p.state.duel.turn===p.state.seat,'board turn');
      await p.page.locator('[data-cell="'+cell+'"]').click();
      await button(p,'确认落子').click();
      await until(()=>p.state.duel.board?.[cell]===p.state.seat || p.state.duel.phase!=='play','board move');
    }
  }
}

async function fullDuel(a,b,c,br,origin) {
  await invite(a,b,false);
  await until(()=>a.state.duel?.phase==='cancelled','decline');
  assert.equal(a.state.world.rewards.length,0);
  mark('decline keeps the co-op room and awards nothing');
  await until(()=>!a.state.duel,'cancelled duel clears before hint and mutual cancel check');
  await a.page.locator('#net-hint-btn').click();
  await a.page.getByRole('heading',{name:/通关提示/}).waitFor();
  await a.page.locator('#net-close').click();
  await invite(a,b);
  await button(b,'暗号猜拳').click();
  await hands(a,b,'石头','石头');
  await until(()=>a.state.duel.round===2 && a.state.duel.last.winner===null,'RPS tie');
  assert.deepEqual(a.state.duel.score,[0,0]);
  if (c.state.world.sim.cats[2].mode==='brace') {
    await c.page.locator('#net-controls [data-control="brace"]').tap();
    await until(()=>c.state.world.sim.cats[2].mode!=='brace','touch unbrace');
  }
  const room=b.state.code;
  await b.page.goto('about:blank');
  await until(()=>a.state.duel.paused,'duel waits for disconnected guest');
  const extra=await player(br,origin);
  try {
    await extra.page.locator('#net-code').fill(room);await extra.page.locator('#net-join').click();
    await extra.page.getByText(/房间席位已满/).first().waitFor();
  } finally {await extra.ctx.close();}
  await b.page.goto(origin);await b.page.locator('#online-start').click();await b.page.locator('#net-resume').click();
  await until(()=>a.state.seats[1].connected && !a.state.duel.paused,'same guest resumes');
  await button(b,'石头').waitFor();
  assert.equal(b.state.seat,1);
  mark('a fourth guest cannot take the reserved seat; reloading guest resumes the same unfinished duel');
  const cx=c.state.world.sim.cats[2].x;
  // Exercise a real pointer on the touch controls while the other two cats are parked.
  const touch=c.page.locator('#net-controls [data-control="left"]');
  const box=await touch.boundingBox();
  const cdp=await c.ctx.newCDPSession(c.page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  try {await until(()=>c.state.world.sim.cats[2].x<cx-10,'third player touch movement');}
  finally {await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  assert.deepEqual(c.state.world.frozenSeatIds.slice().sort(),[0,1]);
  await hands(a,b,'石头','剪刀');
  await button(b,'九路五子棋').click();
  await five(a,b);
  await button(a,'暗号猜拳').click();
  await hands(a,b,'布','石头');
  await until(()=>a.state.duel?.phase==='finished','2:1 finish');
  assert.deepEqual(a.state.duel.score,[2,1]);
  await Promise.all([button(a,'返回协作').click(),button(b,'返回协作').click()]);
  assert.match(await a.page.locator('#net-perk').innerText(),/免伤.*Bailey/);
  assert.match(await b.page.locator('#net-perk').innerText(),/反扣.*Goldie/);
  assert(await c.page.locator('#net-perk').isHidden());
  assert.equal(a.state.code,b.state.code);
  assert.equal(a.state.world.frozenSeatIds.length,0);
  mark('two real games, RPS tie, nine board moves, loser chooses, 2:1 and two-sided 120-second UI; third guest keeps playing');
  await invite(a,b);
  await button(b,'暗号猜拳').click();
  await hands(a,b,'剪刀','石头');
  await button(a,'暗号猜拳').click();
  await hands(a,b,'石头','布');
  await until(()=>a.state.duel?.phase==='finished','2:0 finish');
  assert.deepEqual(a.state.duel.score,[0,2]);
  await Promise.all([button(a,'返回协作').click(),button(b,'返回协作').click()]);
  assert.equal(a.state.world.rewards.length,1);
  assert.match(await a.page.locator('#net-perk').innerText(),/反扣.*Bailey/);
  mark('2:0 rematch replaces the earlier relation and both players return to the same room');
}

async function campaign(players) {
  const [a,b,c]=players;
  const all=(fn,label)=>until(()=>players.every(p=>fn(p.state.world)),label);
  const cats=()=>a.state.world.sim.cats;
  async function gatheredExit(x,room) {
    for (const p of players) await walk(p,x);
    await all(w=>w.sim.exitCount===3,'all three at exit '+room);
    await keys(a,'KeyE');
    await all(w=>room===7?w.completed:w.roomIndex===room+1,'room transition '+room);
  }
  await align(c,350,-1);
  await align(a,cats()[1].x+43,-1);
  await all(w=>{const [g,b,third]=w.sim.cats;return g.face===-1 && g.hp===3 && b.hp===3 && third.hp===3 && g.grounded && b.grounded && third.x>g.x+8 && g.x-b.x>=20 && g.x-b.x<=80;},'legal post-battle strike distance and facing');
  await keys(a,'KeyJ');
  await all(w=>w.sim.cats[0].hp===2 && w.sim.cats[1].hp===3 && w.sim.cats[2].hp===3,'winner immune; loser loses one; third unaffected');
  mark('actual post-battle strike preserves winner HP and costs exactly one loser heart on all clients');
  await all(w=>w.sim.cats[0].invuln===0 && w.sim.cats[0].stun===0,'recoil recovery');
  // Set the catcher first, then move the striker relative to the actual catcher (never to a guessed spawn).
  await align(c,350,-1);
  await keys(c,'KeyK');
  await all(w=>w.sim.cats[2].mode==='brace','Boss braced');
  await align(a,cats()[2].x-73,1);
  await all(w=>{
    const [g,,catcher]=w.sim.cats, gap=catcher.x-g.x;
    return g.hp>0 && catcher.hp>0 && g.grounded && catcher.grounded && g.face===1 && catcher.face===-1 &&
      g.vx===0 && catcher.vx===0 && Math.abs(g.y-catcher.y)<4 && catcher.mode==='brace' &&
      catcher.x>=335 && catcher.x<=365 && gap>=50 && gap<=95;
  },'confirmed catch zone and uncharged swipe on every client');
  await keys(a,'KeyJ');
  await all(w=>w.sim.gates.bridge,'first bridge');
  await gatheredExit(1140,0);
  mark('three browsers see the same first bridge, chip and station transition at 100 ms added RTT');
  await walk(b,426);
  await until(()=>b.state.world.sim.cats[1].y>=464,'lower passage');
  await b.page.keyboard.down('ArrowRight');
  try {await keys(b,'KeyJ');await until(()=>b.state.world.sim.cats[1].x>=600,'slide under gate');}
  finally {await b.page.keyboard.up('ArrowRight');}
  await until(()=>b.state.world.sim.cats[1].slide<=0,'slide ends');
  await align(b,639);
  await keys(b,'KeyE');
  await all(w=>w.sim.gates.bridge,'service lever');
  await align(b,685);
  await keys(b,'KeyE');
  await until(()=>b.state.world.sim.cats[1].y===370,'climb service ladder');
  await gatheredExit(1140,1);
  mark('three independent players clear the ticket bay and carry a single chip into the last station');
  await keys(a,'KeyK');await keys(b,'KeyK');
  await all(w=>w.sim.cats[0].mode==='brace'&&w.sim.cats[1].mode==='brace','paired brace');
  await keys(c,'KeyJ');
  await all(w=>w.sim.gates.bridge,'last bridge');
  await gatheredExit(1410,2);
  for (const p of players) {
    assert.equal(p.state.world.roomIndex,3);
    assert.equal(p.state.world.results.length,3);
    assert.equal(p.state.world.sim.cats.length,3);
    assert(p.state.world.sim.chip.carrier>=0);
    assert.equal(p.state.world.sim.damage,players[0].state.world.sim.damage);
    assert.equal(p.state.world.sim.chip.carrier,players[0].state.world.sim.chip.carrier);
    assert.match(await p.page.locator('#net-title').innerText(),/冰桥高架/);
    assert.equal(await p.page.evaluate(()=>localStorage.getItem('mee-yao.save.v1')),p.offlineSave);
  }
  mark('all three clients clear opening 3 stations into Station 4; online session never writes the offline save');
}

async function main(){
  const netGame=await network();
  let br;
  const players=[];
  try {
    br=await browser();
    const a=await player(br,netGame.origin,false,true);players.push(a);await join(a);
    const b=await player(br,netGame.origin);players.push(b);await join(b,a.state.code);
    const c=await player(br,netGame.origin,true);players.push(c);await join(c,a.state.code);
    await until(()=>a.state.seats.every(s=>s.ready),'three safe seats');
    assert.deepEqual(players.map(p=>p.state.seat),[0,1,2]);
    mark('three separate guest contexts claim different cats over an actual delayed transport');
    await picture(c,'online-landscape-guest');
    await fullDuel(a,b,c,br,netGame.origin);
    await campaign(players);
    await picture(a,'online-station4-arrived');
    if (await a.page.locator('#net-dialog').evaluate(d=>d.open)) await a.page.locator('#net-close').click();
    await a.page.locator('#net-back').click();await button(a,'确认离开').click();
    await until(()=>b.state.host===1 && !b.state.seats[0].occupied,'host transfers after explicit leave');
    assert.match(await a.page.locator('#start').innerText(),/继续行动/);
    mark('host departure hands the room to Bailey; original single-player checkpoint remains usable');
    assert.deepEqual(errors,[]);
    report('client-online.json',{events,errors,latencyMsEachWay:50});
  } catch(error) {
    for (const p of players) console.error('Seat',p.state?.seat,JSON.stringify({room:p.state?.world.roomIndex,cats:p.state?.world.sim.cats.map(c=>[c.id, Math.round(c.x),Math.round(c.y),c.hp,c.mode,c.face]),duel:p.state?.duel?.phase,panel:await p.page.locator('#net-panel').innerText().catch(()=>''),message:await p.page.locator('#net-message').textContent().catch(()=>'' )}));
    console.error('Page errors',errors);
    throw error;
  } finally {
    if (br) await br.close();
    await netGame.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
