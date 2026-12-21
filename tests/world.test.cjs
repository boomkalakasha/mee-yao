'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {World} = require('../server/world.cjs');

function runWorld(ids, index=0) {
  const world=new World();
  if(index) world.openStation(index);
  world.setHumans(ids);
  let now=0;
  const advance=(n=1)=>{
    for(let step=0;step<n;step++) world.tick(1/60, now+=1000/60);
  };
  const until=(predicate,limit=1000)=>{
    for(let i=0;i<limit&&!predicate();i++)advance();
    const game=world.sim;
    assert.ok(predicate(),JSON.stringify({room:game.roomIndex, gate:game.gates, cats:game.cats.map(c=>[c.x,c.y,c.mode,c.hp]),plates:game.plates}));
  };
  const press=(seat,...actions)=>world.input(seat,{actions});
  const hold=(seat,next)=>world.input(seat,next);
  const walk=(seat,x)=>{
    const cat=world.sim.cats[seat],right=cat.x<x;
    hold(seat,right?{right:true}:{left:true});
    until(()=>right?cat.x>=x:cat.x<=x);
    hold(seat,{});
    advance(7);
  };
  const board=()=>{
    const game=world.sim;
    for(const id of ids)hold(id,{right:true});
    until(()=>game.exitCount===3);
    for(const id of ids)hold(id,{});
    press(ids[0],'interact');advance();
    assert.ok(game.cleared);
  };
  return {world,advance,until,press,hold,walk,board};
}

for (const ids of [[0,1,2],[0,1],[0,2],[1,2]]) {
  test('opening three stations from normal inputs reach Station 4, seats '+ids.join('/'),()=>{
    const {world,advance,until,press,hold,walk,board}=runWorld(ids);
    advance();
    if(ids.includes(2)) press(2,'brace');
    if(ids.includes(0)) press(0,'attack');
    until(()=>world.sim.gates.bridge);
    board();
    assert.equal(world.sim.roomIndex,1);
    if(ids.includes(1)){
      walk(1,444);
      until(()=>world.sim.cats[1].grounded&&world.sim.cats[1].y===466);
      press(1,'attack');
      hold(1,{right:true});
      until(()=>world.sim.cats[1].x>=614);
      walk(1,635);press(1,'interact');advance();
      assert.equal(world.sim.route,'service');
      walk(1,684);press(1,'interact');advance();
    }else until(()=>world.sim.gates.bridge);
    board();
    assert.equal(world.sim.roomIndex,2);
    if(ids.includes(0))press(0,'brace');
    if(ids.includes(1))press(1,'brace');
    advance();
    if(ids.includes(2))press(2,'attack');
    until(()=>world.sim.gates.bridge);
    board();
    assert.equal(world.sim.roomIndex,3);
    assert.equal(world.completed,false);
    assert.deepEqual(world.results.map(result=>result.route),['signal','service','duet']);
    const independent=new World();
    assert.equal(independent.snapshot().checkpoint,0);
    assert.equal(independent.results.length,0);
  });
}

function place(game,id,x,face=1) {
  const cat=game.cats[id];Object.assign(cat,{x,y:412,face,hp:3,mode:'wait',safe:{x,y:412},
    vx:0,vy:0,grounded:true,stun:0,cooldown:0,charging:false,invuln:0});
}

test('safe-point claim waits for landing and a guest cannot drive another guest’s cat',()=>{
  const {world,advance,hold,press,until}=runWorld([0,1,2]);
  place(world.sim,1,202);
  press(1,'jump');advance(3);
  const one=world.sim.cats[1];
  assert.ok(!one.grounded);
  world.setHumans([0,2]);
  assert.equal(hold(1,{right:true}),false);
  world.setHumans([0,1,2]);
  assert.deepEqual(world.snapshot().pendingSeatIds,[1]);
  assert.equal(press(1,'dash'),false);
  until(()=>world.snapshot().humanSeatIds.includes(1));
  const before=world.sim.cats[2].mode;
  press(0,'ai:2:braceRight','switch','reset');advance();
  assert.equal(world.sim.cats[2].mode,before);
  assert.equal(world.sim.roomIndex,0);
  assert.equal(world.input(6,{left:true}),false);
});

test('two duelists park in one place, keep the chip, and cannot be hit, pulled or used to board',()=>{
  const {world,advance,hold,press}=runWorld([0,1,2]);
  const {sim}=world;sim.chip.carrier=1;
  assert.equal(world.canDuel([0,1]),true);
  world.setFrozen([0,1]);
  const states=sim.cats.slice(0,2).map(cat=>[cat.x,cat.y,cat.hp]);
  assert.equal(world.input(1,{right:true}),false);
  hold(2,{left:true});advance(20);press(2,'attack');advance(14);
  assert.deepEqual(sim.cats.slice(0,2).map(cat=>[cat.x,cat.y,cat.hp]),states);
  assert.equal(sim.chip.carrier,1);
  assert.equal(world.canDuel([1,2]),false);
  assert.equal(sim.cats.length,3);
  sim._open('test');
  for(const cat of sim.cats){cat.x=1140;cat.y=412;cat.grounded=true;}
  press(2,'interact');advance();
  assert.equal(world.sim.roomIndex,0);
  world.setFrozen([]);assert.deepEqual(world.snapshot().frozenSeatIds,[]);
  press(2,'interact');advance();
  assert.equal(world.sim.roomIndex,1);
  assert.equal(world.sim.chip.carrier,0);
});

test('eligible friendly hit costs attacker one; normal invulnerability, relay, third party, environment and expiry',()=>{
  const w=new World(),g=w.sim;
  w.setHumans([0,1,2]);
  const setup=()=>{place(g,0,325,-1);place(g,1,215);place(g,2,800);};
  setup();assert.equal(w.reward(0,1,1000,1),true);
  assert.equal(w.reward(0,1,8000,1),false);
  assert.equal(w.snapshot().rewards[0].expiresAt,121000);
  g._strike(g.cats[1]);
  assert.equal(g.cats[0].hp,3);assert.equal(g.cats[1].hp,2);assert.equal(g.damage,1);
  setup();g.cats[0].invuln=.5;g._strike(g.cats[1]);
  assert.equal(g.cats[1].hp,3);assert.equal(g.cats[0].hp,3);
  setup();g.cats[1].invuln=.5;g._strike(g.cats[1]);assert.equal(g.cats[1].hp,2);
  setup();g.cats[0].mode='brace';g._strike(g.cats[1]);
  assert.ok(g.cats[0].flight>0);assert.equal(g.cats[1].hp,3);
  setup();place(g,2,410,-1);g._strike(g.cats[2]);assert.equal(g.cats[0].hp,2);
  setup();g._hurt(g.cats[0],1,'scanner');assert.equal(g.cats[0].hp,2);
  assert.equal(g.cats[1].hp,3);
  setup();w.tick(1/120,120999);g._strike(g.cats[1]);assert.equal(g.cats[0].hp,3);
  setup();w.tick(1/120,121000);g._strike(g.cats[1]);assert.equal(g.cats[0].hp,2);
  assert.deepEqual(w.snapshot(121000).rewards,[]);
});

test('one radial attack pays once for two protected winners; reverse rematch replaces only its pair',()=>{
  const w=new World(),g=w.sim;
  w.setHumans([0,1,2]);
  place(g,0,250);place(g,1,375);place(g,2,305);
  w.reward(0,2,100,1);w.reward(1,2,110,2);
  g._strike(g.cats[2]);assert.deepEqual(Array.from(g.cats,c=>c.hp),[3,3,2]);
  w.reward(2,0,120,3);
  assert.deepEqual(w.snapshot().rewards.map(x=>[x.winner,x.loser,x.expiresAt]),[[2,0,120120],[1,2,120110]]);
  // The same guest can reconnect and enter the next station inside its deadline.
  w.setHumans([0,1]);w.setHumans([0,1,2]);w.openStation(1);
  assert.equal(w.snapshot(120109).rewards.length,2);
  assert.equal(w.reward(0,2,120109,1),false);
  w.forgetSeat(0);
  assert.deepEqual(w.snapshot(120109).rewards.map(x=>x.winner),[1]);
  w.setHumans([]);w.tick(1/60,120110);
  assert.deepEqual(w.snapshot().rewards,[]);
});

test('carrying a chip into recoil knockout drops only one recoverable chip, no retaliatory recursion',()=>{
  const w=new World(),g=w.sim;
  w.setHumans([0,1,2]);
  place(g,0,270);place(g,1,325,-1);place(g,2,850);
  g.cats[1].hp=1;g.chip.carrier=1;w.reward(0,1,10,1);
  g._strike(g.cats[1]);
  assert.equal(g.cats[1].hp,0);assert.equal(g.cats[0].hp,3);assert.equal(g.damage,1);
  assert.equal(g.chip.carrier,-1);assert.equal(g.chip.x,g.cats[1].safe.x);
});

test('a downed guest can reclaim the fallen cat and receive an AI rescue; an unreachable team returns to its own checkpoint',()=>{
  const {world,advance}=runWorld([0,1],1);
  const game=world.sim;
  game.cats[0].hp=0;game.cats[0].naturalDown=true;
  world.setHumans([1]);world.setHumans([0,1]);
  assert.ok(world.snapshot().humanSeatIds.includes(0));
  Object.assign(game.cats[2],{x:game.cats[0].x+30,y:game.cats[0].y,hp:3,grounded:true});
  advance(40);
  assert.equal(game.cats[0].hp,1);assert.equal(game.rescues,1);
  game.cats[0].hp=0;game.cats[1].hp=0;
  Object.assign(game.cats[2],{x:830,y:370,grounded:true,mode:'wait'});
  advance(500);
  assert.notEqual(world.sim,game);
  assert.equal(world.sim.roomIndex,1);
  assert.ok(world.sim.cats.every(c=>c.hp===3));
});

test('input while parked is discarded, only current seat controls count, and the immutable snapshot does not change after a tick',()=>{
  const {world,press,hold,advance}=runWorld([0,1,2]);
  const initial=world.snapshot(0);
  hold(2,{right:true});press(2,'jump');
  world.setFrozen([1,2]);
  advance(10);
  assert.equal(world.sim.cats[2].flight,0);
  world.setFrozen([]);advance(3);
  assert.equal(world.sim.cats[2].x,initial.sim.cats[2].x);
  hold(2,{right:true});advance(15);
  assert.ok(world.sim.cats[2].x>initial.sim.cats[2].x);
  assert.equal(initial.sim.cats[2].x,346);
});

test('a braced cat waiting on a platform lip walks back to a safe foothold before a pending join',()=>{
  const {world,until}=runWorld([0,1]);
  const cat=world.sim.cats[2];
  Object.assign(cat,{x:417,y:412,grounded:true,mode:'brace',safe:{x:399,y:412}});
  world.setHumans([0,1,2]);
  assert.deepEqual(world.snapshot().pendingSeatIds,[2]);
  until(()=>world.humans.has(2),120);
  assert.ok(cat.x<=404&&cat.x>370);
  assert.ok(cat.grounded && cat.hp===3);
});

test('a knockout by recoil does not move the origin of that same radial wave',()=>{
  const w=new World(),g=w.sim;
  w.setHumans([0,1,2]);
  place(g,0,260);place(g,1,380);place(g,2,300);
  g.cats[2].hp=1;g.cats[2].safe={x:40,y:412};
  w.reward(0,2,1000,1);
  g._strike(g.cats[2]);
  assert.deepEqual(Array.from(g.cats,c=>c.hp),[3,2,0]);
  assert.equal(g.cats[2].x,40);
});

test('portable station entries restore prior tickets and bonus, with fresh actors, chip and duel state', () => {
  const first = {time:14.5, damage:1, rescues:0, firstTrain:false};
  const second = {time:38.125, damage:2, rescues:1, firstTrain:false, reservation:true};
  const data = {version:1, room:2, results:[first,second]};
  const world = new World(data);
  const view = world.snapshot(1);
  assert.equal(view.roomIndex,2);
  assert.equal(view.checkpoint,2); // Older room clients still receive the integer.
  assert.deepEqual(view.entryCheckpoint,{version:1,room:2,results:[{...first,reservation:false},second]});
  assert.equal(world.sim.trainBonus,9);
  assert.equal(view.sim.time,0);
  assert.equal(view.sim.chip.carrier,0);
  assert.deepEqual(view.sim.cats.map(cat=>cat.hp),[3,3,3]);
  assert.deepEqual(view.rewards,[]);
  assert.deepEqual(view.frozenSeatIds,[]);
  second.reservation=false;
  first.time=999;
  assert.equal(world.results[0].time,14.5);
  assert.equal(world.results[1].reservation,true);
  // A finished 8-station campaign keeps its complete score and a replayable final-station entrance.
  const prior7=Array.from({length:7},(_,i)=>({time:15+i,damage:0,rescues:0,firstTrain:i===2,reservation:i===1||i===6}));
  const finalEntry={version:1,room:7,results:prior7};
  const fw=new World(finalEntry);
  assert.equal(fw.sim.trainBonus,9);
  fw.setHumans([0]);
  fw.finishedStation={time:59,damage:0,rescues:0,firstTrain:true,route:'boss',reservation:false};
  fw.tick(1/60,2);
  const done=fw.snapshot(2);
  assert.equal(done.completed,true);
  assert.equal(done.results.length,8);
  assert.deepEqual(done.entryCheckpoint,finalEntry);
  assert.equal(new World(done.entryCheckpoint).snapshot().completed,false);
});

test('invalid station transfers are rejected rather than partially applied', () => {
  const ticket={time:2,damage:0,rescues:0,firstTrain:false};
  const pass={version:1, room:1, results:[ticket]};
  const invalid=[null,[],{}, {...pass,version:2}, {...pass,room:0}, {...pass,room:8},
    {...pass,room:1.25}, {...pass,results:null}, {...pass,results:[]}, {...pass,results:[null]},
    {...pass,prefs:{}}, {...pass,rewards:[]}, {...pass,results:[{...ticket,position:{x:30}}]},
    ...[{time:-1},{time:Infinity},{time:31_536_001},{damage:2.5},{damage:10_000_001},
        {rescues:-1},{firstTrain:true},{reservation:'no'},{reservation:true}]
      .map(change=>({...pass,results:[{...ticket,...change}]}))];
  for(const data of invalid) assert.throws(()=>new World(data),err=>err.code==='bad-checkpoint');
  assert.deepEqual(new World().snapshot().entryCheckpoint,{version:1,room:0,results:[]});
  assert.deepEqual(new World({version:1,room:0,results:[]}).snapshot().entryCheckpoint,
    {version:1,room:0,results:[]});
});

test('Block 1 world snapshot exposes telemetry fields, online chip short-toss works, and checkpoint whitelist stays strict', () => {
  const {world,advance,hold,press,walk} = runWorld([0,1,2]);
  const snap = world.snapshot(10);
  assert.ok(snap.sim.stats && Array.isArray(snap.sim.collectibles) && Array.isArray(snap.sim.giftPads));
  assert.equal(snap.sim.stats.perCat.length, 3);
  walk(1, 50);
  walk(2, 60);
  walk(0, 220);
  world.input(0, {right: true, actions: ['interact']});
  advance(2);
  assert.equal(world.sim.chip.carrier, -1);
  assert.equal(world.sim.chip.tossed, true);
  assert.throws(() => new World({version:1, room:1, results:[{time:5,damage:0,rescues:0,firstTrain:false,stats:{}}]}), err => err.code==='bad-checkpoint');
});

test('Block 3 World.snapshot attaches live stats and three deterministic awards upon 8-station campaign completion', () => {
  const prior7=Array.from({length:7},(_,i)=>({time:15+i,damage:0,rescues:0,firstTrain:i===2,reservation:i===1||i===6}));
  const world=new World({version:1,room:7,results:prior7});
  world.setHumans([0,1,2]);
  let now=0;
  const advance=(n=1)=>{for(let s=0;s<n;s++)world.tick(1/60,now+=1000/60);};
  assert.equal(world.snapshot(10).awards, undefined);
  assert.ok(world.snapshot(10).stats);
  // Record a duel win for Bailey (seat 1).
  assert.equal(world.reward(1, 0, 500, 1), true);
  // Defeat the 4-HP final plow boss via relay body-checks.
  const b=world.sim.boss;
  for(let k=0;k<4;k++){
    Object.assign(world.sim.cats[0],{x:b.x-30,y:b.y-40,grounded:false,flight:0.8,vx:200,vy:-100,invuln:0});
    advance(2);
    if(k<3)advance(80);
  }
  assert.equal(world.sim.gates.bridge,true);
  for(const id of [0,1,2])world.input(id,{right:true});
  for(let i=0;i<1500&&world.sim.exitCount<3;i++)advance();
  assert.equal(world.sim.exitCount,3);
  for(const id of [0,1,2])world.input(id,{});
  world.input(0,{actions:['interact']});advance();
  assert.equal(world.completed, true);
  const doneSnap = world.snapshot(2000);
  assert.ok(doneSnap.stats);
  assert.equal(doneSnap.results.length, 8);
  assert.equal(doneSnap.awards.length, 3);
  assert.deepEqual(doneSnap.awards.map(a => a.catId), [0, 1, 2]);
  assert.ok(doneSnap.awards.every(a => typeof a.badge === 'string' && typeof a.title === 'string' && a.title.length > 0 && typeof a.detail === 'string'));
  assert.equal(doneSnap.awards[1].title, '站台单挑王');
  assert.deepEqual(world.snapshot(2000).awards, doneSnap.awards);
  // Whitelist on checkpoint remains untouched.
  assert.deepEqual(Object.keys(doneSnap.entryCheckpoint.results[0]).sort(), ['damage','firstTrain','rescues','reservation','time']);
});
