'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {WebSocket} = require('ws');
const {Room, RESERVATION_MS} = require('../server/room.cjs');
const {World} = require('../server/world.cjs');
const {createRoomServer, config} = require('../server/start.cjs');
const {RECONNECT_MS, RESULT_MS, INVITE_MS} = require('../server/duel.cjs');

function fixture() {
  let now = 500_000;
  const room = new Room('EXAMPLE', new World());
  function peer() { return {messages:[], send(msg){this.messages.push(structuredClone(msg));}}; }
  const guests = Array.from({length:3}, () => {
    const guest=peer();room.attach(guest,undefined,now);return guest;
  });
  function command(seat,type,args={}) {
    const guest = guests[seat];
    room.command(guest,{seq:guest.seq+1,type,...args},now);
  }
  function duelCmd(seat,type,args={}) {
    command(seat,type,{id:room.duel.id,round:room.duel.round,...args});
  }
  function challenge(){
    command(0,'challenge',{target:1});duelCmd(1,'answer',{accept:true});
    assert.deepEqual(room.world.snapshot(now).frozenSeatIds,[0,1]);
  }
  function rps(a,b) {
    duelCmd(0,'move',{move:a});
    // A spectator can see who locked in, but cannot see either hand.
    const view=room.duel.view();
    assert.deepEqual(view.submitted,[0]);
    assert.ok(!Object.hasOwn(view,'hands'));
    assert.throws(()=>duelCmd(0,'move',{move:'rock'}));
    duelCmd(1,'move',{move:b});
  }
  function advance(ms) {now+=ms;room.maintain(now);}
  return {room,guests,peer,command,duelCmd,challenge,rps,advance,get now(){return now;}};
}
test('a third guest cannot answer, expired and declined invitations release both players without benefits', () => {
  const f=fixture();
  f.command(0,'challenge',{target:1});
  assert.throws(()=>f.duelCmd(2,'answer',{accept:true}));
  f.duelCmd(1,'answer',{accept:false});
  assert.equal(f.room.duel.phase,'cancelled');
  f.advance(RESULT_MS);
  f.command(0,'challenge',{target:1});
  f.advance(INVITE_MS);
  assert.throws(()=>f.duelCmd(1,'answer',{accept:true}));
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[]);
  assert.deepEqual(f.room.world.snapshot(f.now).frozenSeatIds,[]);
});
test('a drawn RPS repeats, loser chooses gomoku, 2:1 awards once, with third guest free', () => {
  const f=fixture(); f.challenge();
  assert.equal(f.room.duel.chooser,1);
  assert.throws(()=>f.duelCmd(0,'choose',{game:'gomoku'}));
  f.duelCmd(1,'choose',{game:'rps'});
  f.rps('rock','rock');
  assert.deepEqual(f.room.duel.score,[0,0]);
  assert.equal(f.room.duel.round,2);
  f.rps('paper','rock'); // first player leads
  assert.equal(f.room.duel.chooser,1);
  f.duelCmd(1,'choose',{game:'gomoku'});
  for(let x=0;x<5;x++){
    f.duelCmd(1,'move',{move:{x,y:4}});
    if(x===0)assert.throws(()=>f.duelCmd(0,'move',{move:{x,y:4}}));
    if(x<4)f.duelCmd(0,'move',{move:{x,y:6}});
  }
  assert.deepEqual(f.room.duel.score,[1,1]);
  assert.equal(f.room.duel.chooser,0);
  f.duelCmd(0,'choose',{game:'rps'}); f.rps('rock','scissors');
  const stamp=f.guests[1].seq;
  const award={winner:0,loser:1,expiresAt:f.now+120_000};
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[award]);
  f.room.command(f.guests[1],{seq:stamp,type:'move',id:f.room.duel.id,round:f.room.duel.round,move:'scissors'},f.now);
  assert.throws(()=>f.duelCmd(1,'move',{move:'scissors'}));
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[award]);
  assert.deepEqual(f.room.world.snapshot(f.now).frozenSeatIds,[]);
  assert.deepEqual(f.room.duel.score,[2,1]);
});
test('2:0 and exact 120 second expiry survive reconnect with same seat and token', () => {
  const f=fixture(); f.challenge();
  for(let n=0;n<2;n++){f.duelCmd(1,'choose',{game:'rps'});f.rps('paper','rock');}
  assert.equal(f.room.duel.winner,0);
  const token=f.room.seats[0].token;
  f.room.disconnect(f.guests[0],f.now); assert.equal(f.room.host,1);
  f.advance(2000);
  const resumed=f.peer();f.room.attach(resumed,token,f.now);
  assert.equal(resumed.seat,0);
  assert.throws(()=>f.room.attach(f.peer(),token,f.now));
  f.advance(118_000 - 1);
  assert.equal(f.room.world.snapshot(f.now).rewards.length,1);
  f.advance(1);assert.equal(f.room.world.snapshot(f.now).rewards.length,0);
});
test('paused duel accepts a reconnect within grace; technical expiration or explicit leave cannot settle a win', () => {
  const f=fixture(); f.challenge();f.duelCmd(1,'choose',{game:'rps'});
  f.rps('paper','rock');
  const token=f.room.seats[1].token;
  f.room.disconnect(f.guests[1],f.now);
  assert.equal(f.room.duel.paused,true);
  f.advance(RECONNECT_MS-1);
  const guest=f.peer();f.room.attach(guest,token,f.now);f.guests[1]=guest;
  assert.equal(f.room.duel.paused,false);
  assert.deepEqual(f.room.duel.score,[1,0]);
  f.duelCmd(1,'choose',{game:'gomoku'});
  f.room.disconnect(guest,f.now); f.advance(RECONNECT_MS);
  assert.equal(f.room.duel.phase,'cancelled');
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[]);
  f.advance(RESERVATION_MS);
  assert.throws(()=>f.room.attach(f.peer(),token,f.now));
  const replacement=f.peer();f.room.attach(replacement,undefined,f.now);
  assert.equal(replacement.seat,1);
  f.command(0,'challenge',{target:2});f.duelCmd(2,'answer',{accept:true});
  f.command(0,'leave');
  assert.equal(f.room.duel.phase,'cancelled');
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[]);
});
test('public service limits parent framing and accepts game-origin WS without a site account', async t => {
  assert.throws(()=>config({FRAME_ANCESTORS:'*'}));
  assert.throws(()=>config({EXTRA_ORIGINS:'*'}));
  assert.throws(()=>config({HOST:'0.0.0.0'}));
  const extraOrigin='https://mirror.example';
  const app=createRoomServer({ancestors:['https://parent.example'], extraOrigins:[extraOrigin]}); t.after(()=>app.close());
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  const origin='http://127.0.0.1:'+app.server.address().port;
  const page=await fetch(origin+'/');
  assert.equal(page.status,200);
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'self' https:\/\/parent\.example$/);
  assert.match(page.headers.get('content-security-policy'),/wss:\/\/mirror\.example/);
  const bad=new WebSocket(origin+'/rooms',{origin:'https://parent.example'});
  const [badError]=await once(bad,'error');assert.match(badError.message,/403/);
  const wsExtra=new WebSocket(origin+'/rooms',{origin:extraOrigin});
  await once(wsExtra,'open');wsExtra.close();await once(wsExtra,'close');
  const ws=new WebSocket(origin+'/rooms',{origin});
  const messages=[];ws.on('message',buf=>messages.push(JSON.parse(buf)));
  await once(ws,'open');ws.send(JSON.stringify({type:'create'}));
  await once(ws,'message');
  assert.equal(messages[0].type,'welcome');assert.equal(messages[0].seat,0);
  assert.match(messages[0].code,/^[A-Z2-9]{7}$/);
  assert.ok(!JSON.stringify(messages.filter(m=>m.type==='state')).includes(messages[0].token));
  ws.close();await once(ws,'close');
});

test('a full gomoku board with no five repeats the same game and score', () => {
  const f=fixture();f.challenge();f.duelCmd(1,'choose',{game:'gomoku'});
  const groups=[[],[]];
  for(let y=0;y<9;y++){
    for(let x=0;x<9;x++){
      groups[(Math.floor(x/2)+y)%2].push({x,y});
    }
  }
  assert.deepEqual(groups.map(group=>group.length),[41,40]);
  for(let n=0;n<41;n++){
    f.duelCmd(1,'move',{move:groups[0][n]});
    if(n<40)f.duelCmd(0,'move',{move:groups[1][n]});
  }
  assert.deepEqual(f.room.duel.score,[0,0]);
  assert.equal(f.room.duel.last.winner,null);
  assert.equal(f.room.duel.phase,'play');
  assert.equal(f.room.duel.round,2);
  assert.ok(f.room.duel.board.every(cell=>cell===-1));
});

test('a lost input heartbeat drops held movement and unspent charge without hitting another cat', () => {
  const f=fixture();
  const health=f.room.world.snapshot(f.now).sim.cats.map(cat=>cat.hp);
  f.command(0,'input',{left:true,attack:true,actions:['attack']});
  f.room.tick(1/60,f.now);
  assert.ok(f.room.world.sim.cats[0].charging);
  f.advance(1000);
  f.command(0,'input',{left:true,attack:true});
  f.advance(1199);
  assert.ok(f.room.world.sim.cats[0].charging);
  f.advance(1);
  for(let n=0;n<25;n++)f.room.tick(1/60,f.now+n*17);
  assert.equal(f.room.world.sim.cats[0].vx,0);
  assert.equal(f.room.world.sim.cats[0].charging,false);
  assert.deepEqual(f.room.world.snapshot(f.now).sim.cats.map(cat=>cat.hp),health);
});

test('only the current host can direct an unclaimed AI across reservations, duels and handover', () => {
  const f=fixture(), w=f.room.world;
  const ai=(seat,target,order)=>f.command(seat,'input',{actions:[`ai:${target}:${order}`]});
  const unavailable=fun=>assert.throws(fun,err=>err.code==='ai-unavailable');
  unavailable(()=>ai(0,2,'wait')); // Owned by a connected player.
  f.room.disconnect(f.guests[2],f.now);
  f.advance(RESERVATION_MS-1);
  unavailable(()=>ai(0,2,'wait')); // AI is piloting a reserved seat.
  f.advance(1);
  unavailable(()=>ai(1,2,'wait'));
  ai(0,2,'braceRight');
  f.room.tick(1/60,f.now);
  assert.equal(w.sim.cats[2].mode,'brace');
  assert.equal(w.sim.cats[2].face,1);

  const hostToken=f.room.seats[0].token;
  f.challenge();
  ai(0,2,'wait'); // Parked contestants cannot issue inputs.
  f.room.tick(1/60,f.now);
  assert.equal(w.sim.cats[2].mode,'brace');
  f.duelCmd(0,'cancel');
  f.duelCmd(1,'cancel');
  ai(0,2,'wait'); // Still pending when the host disconnects.
  f.room.disconnect(f.guests[0],f.now);
  const returned=f.peer();
  f.room.attach(returned,hostToken,f.now);
  f.guests[0]=returned;
  assert.equal(f.room.host,1);
  unavailable(()=>ai(0,2,'braceRight'));
  ai(1,2,'braceLeft');
  f.room.tick(1/60,f.now);
  assert.equal(w.sim.cats[2].face,-1);

  ai(1,2,'wait');
  const newcomer=f.peer();
  f.room.attach(newcomer,undefined,f.now);
  const before=w.sim.cats[2].mode;
  f.room.tick(1/60,f.now);
  assert.equal(w.sim.cats[2].mode,before); // Queued order lost authority on claim.
  unavailable(()=>ai(1,2,'attack'));
});

test('WebSocket create rejects invalid entry, accepts a validated checkpoint and preserves legacy join', async t => {
  const app=createRoomServer({maxRooms:1});
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  t.after(()=>app.close());
  const origin='http://127.0.0.1:'+app.server.address().port;
  async function guest(){
    const socket=new WebSocket(origin+'/rooms',{origin});
    await once(socket,'open');
    return socket;
  }
  function receive(socket,type) {
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{socket.off('message',read);reject(Error('No '+type+' reply'));},2500);
      function read(buf){
        const msg=JSON.parse(buf);
        if(msg.type!==type)return;
        clearTimeout(timeout);socket.off('message',read);resolve(msg);
      }
      socket.on('message',read);
    });
  }
  const host=await guest();
  const rejected=receive(host,'error');
  host.send(JSON.stringify({type:'create',checkpoint:{version:1,room:2,results:[]}}));
  assert.equal((await rejected).code,'bad-checkpoint');
  const welcome=receive(host,'welcome'), state=receive(host,'state');
  const ticket={time:5,damage:0,rescues:0,firstTrain:false,reservation:false};
  const checkpoint={version:1,room:1,results:[ticket]};
  host.send(JSON.stringify({type:'create',checkpoint}));
  const {code}=await welcome;
  assert.deepEqual((await state).world.entryCheckpoint,checkpoint);
  const legacy=await guest(), joined=receive(legacy,'state');
  legacy.send(JSON.stringify({type:'join',code:code.toLowerCase()}));
  const view=await joined;
  assert.equal(view.world.checkpoint,1);
  assert.equal(view.world.results[0].time,5);
  assert.deepEqual(view.world.entryCheckpoint,checkpoint);
  legacy.close();host.close();
});

test('mid-duel cancel requires both players while invite cancel belongs only to the challenger', () => {
  const f=fixture();
  f.command(0,'challenge',{target:1});
  assert.throws(()=>f.duelCmd(1,'cancel'),err=>err.code==='bad-cancel');
  f.duelCmd(0,'cancel');
  assert.equal(f.room.duel.phase,'cancelled');
  f.advance(RESULT_MS);

  f.challenge();
  f.duelCmd(1,'choose',{game:'rps'});
  f.duelCmd(0,'cancel');
  assert.equal(f.room.duel.phase,'play');
  assert.deepEqual(f.room.duel.view().cancelVotes,[0]);
  assert.deepEqual(f.room.world.snapshot(f.now).frozenSeatIds,[0,1]);
  f.duelCmd(1,'cancel');
  assert.equal(f.room.duel.phase,'cancelled');
  assert.deepEqual(f.room.world.snapshot(f.now).frozenSeatIds,[]);
  assert.deepEqual(f.room.world.snapshot(f.now).rewards,[]);
});

test('TRUST_PROXY_HOPS isolates proxied clients and rejects invalid or spoofed proxy headers', async t => {
  assert.throws(()=>config({TRUST_PROXY_HOPS:'-1'}),/TRUST_PROXY_HOPS/);
  assert.throws(()=>config({TRUST_PROXY_HOPS:'6'}),/TRUST_PROXY_HOPS/);
  assert.throws(()=>config({TRUST_PROXY_HOPS:'abc'}),/TRUST_PROXY_HOPS/);
  assert.throws(()=>config({TRUST_PROXY_HOPS:' '}),/TRUST_PROXY_HOPS/);
  assert.equal(config({TRUST_PROXY_HOPS:'2'}).trustProxyHops,2);

  const app=createRoomServer({trustProxyHops:2,maxRooms:64});
  t.after(()=>app.close());
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  const origin='http://127.0.0.1:'+app.server.address().port;
  const openCreate=async xff=>{
    const ws=new WebSocket(origin+'/rooms',{origin,headers:{'x-forwarded-for':xff}});
    await once(ws,'open');
    const msg=new Promise(resolve=>ws.once('message',buf=>resolve(JSON.parse(buf))));
    ws.send(JSON.stringify({type:'create'}));
    const reply=await msg;
    ws.close();
    return reply;
  };
  for(let i=0;i<18;i++){
    const reply=await openCreate(`203.0.113.${i+1}, 198.51.100.10, 192.0.2.1`);
    assert.equal(reply.type,'welcome');
  }
  const blocked=await openCreate('203.0.113.250, 198.51.100.10, 192.0.2.1');
  assert.equal(blocked.type,'error');
  assert.equal(blocked.code,'capacity');
  const isolated=await openCreate('203.0.113.250, 198.51.100.20, 192.0.2.1');
  assert.equal(isolated.type,'welcome');
});

test('players can switch to unclaimed AI cats with host and real-friend priority, duel reset, and disconnect release', () => {
  let now = 700_000;
  const room = new Room('SOLOAI1', new World());
  const peer = () => ({messages:[], send(msg){this.messages.push(structuredClone(msg));}});
  const host = peer();
  room.attach(host, undefined, now);
  const cmd = (p, type, args={}) => room.command(p, {seq:p.seq+1, type, ...args}, now);
  const tick = (n=1) => { for (let i=0;i<n;i++) room.tick(1/60, now+=17); };

  // Solo host switches directly to Boss (2), braces left, then switches back to Goldie (0) preserving brace.
  room.world.sim.cats[0].x = 90; // Keep AI Goldie out of instant launch range during control-preservation check.
  cmd(host, 'control', {target: 2});
  let snap = room.world.snapshot(now);
  assert.deepEqual(snap.activeControl, [2, 1, 2]);
  assert.deepEqual(snap.controlMap, [-1, -1, 0]);
  cmd(host, 'input', {actions: ['brace']});
  tick(2);
  assert.equal(room.world.sim.cats[2].mode, 'brace');
  assert.equal(room.world.sim.cats[2].face, -1);
  cmd(host, 'control', {target: 0});
  assert.equal(room.world.sim.cats[2].mode, 'brace');
  assert.deepEqual(room.world.snapshot(now).activeControl, [0, 1, 2]);

  // Guest joins seat 1; neither host nor guest can take over an occupied human seat.
  const guest = peer();
  room.attach(guest, undefined, now);
  assert.throws(() => cmd(host, 'control', {target: 1}), err => err.code === 'control-unavailable');
  assert.throws(() => cmd(guest, 'control', {target: 0}), err => err.code === 'control-unavailable');

  // Guest takes unoccupied Boss (2); host preempts Boss (2), returning guest cleanly to seat 1.
  cmd(guest, 'control', {target: 2});
  assert.deepEqual(room.world.snapshot(now).controlMap, [0, -1, 1]);
  cmd(host, 'control', {target: 2});
  assert.deepEqual(room.world.snapshot(now).controlMap, [-1, 1, 0]);
  assert.deepEqual(room.world.snapshot(now).activeControl, [2, 1, 2]);
  assert.throws(() => cmd(guest, 'control', {target: 2}), err => err.code === 'control-unavailable');

  // Starting a duel resets host's overridden control back to primary seat 0 before parking.
  cmd(host, 'challenge', {target: 1});
  cmd(guest, 'answer', {id: room.duel.id, accept: true});
  assert.deepEqual(room.world.snapshot(now).activeControl, [0, 1, 2]);
  assert.deepEqual(room.world.snapshot(now).frozenSeatIds, [0, 1]);
  assert.throws(() => cmd(host, 'control', {target: 2}), err => err.code === 'control-unavailable');
  cmd(host, 'cancel', {id: room.duel.id});
  cmd(guest, 'cancel', {id: room.duel.id});

  // Real friend joining seat 2 immediately reclaims ownership from host.
  cmd(host, 'control', {target: 2});
  const friend = peer();
  room.attach(friend, undefined, now);
  assert.equal(friend.seat, 2);
  assert.deepEqual(room.world.snapshot(now).activeControl, [0, 1, 2]);
  assert.deepEqual(room.world.snapshot(now).controlMap, [0, 1, 2]);
  assert.match(room.world.notice, /Boss/);

  // Leaving releases any piloted AI cat cleanly back to AI.
  room.disconnect(friend, now, true);
  cmd(host, 'control', {target: 2});
  assert.equal(room.world.pilotOf(2), 0);
  room.disconnect(host, now, true);
  assert.equal(room.world.pilotOf(2), -1);
});

test('AI recovery climbs off Station 0 safety net before bridge opens and AI Goldie approaches braced Boss', () => {
  const w = new World();
  w.setHumans([2]); // Solo human controls Boss; Goldie (0) and Bailey (1) are AI.
  let now = 0;
  const tick = (n=1) => { for (let i=0;i<n;i++) w.tick(1/60, now+=1000/60); };
  // Drop Boss onto the safety net, verify switching control away lets AI recover it via ladder.
  Object.assign(w.sim.cats[2], {x: 490, y: 503, grounded: true, vx: 0, vy: 0, mode: 'follow', safe: {x: 490, y: 503}});
  w.switchControl(2, 1); // Boss becomes AI while human drives Bailey.
  // Clear human control on Boss and verify AI Boss climbs back onto upper deck y=412 before bridge opens.
  for (let i=0;i<240 && w.sim.cats[2].y > 412;i++) tick(1);
  assert.equal(w.sim.gates.bridge, false);
  assert.equal(w.sim.cats[2].y, 412);

  // Move Boss back to x=392 facing left and braced; AI Goldie walks into range and launches Boss across gap.
  w.switchControl(2, 2);
  Object.assign(w.sim.cats[2], {x: 392, y: 412, face: -1, grounded: true, vx: 0, vy: 0, mode: 'brace'});
  Object.assign(w.sim.cats[0], {x: 245, y: 412, face: 1, grounded: true, vx: 0, vy: 0, mode: 'wait'});
  for (let i=0;i<240 && !w.sim.gates.bridge;i++) tick(1);
  assert.equal(w.sim.gates.bridge, true);
});
