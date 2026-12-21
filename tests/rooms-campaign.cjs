'use strict';
// Three independent WebSockets. Both directions of every packet are held for 50 ms.
// All game interactions below use the public wire protocol.
const {once} = require('node:events');
const {setTimeout:delay} = require('node:timers/promises');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {WebSocket} = require('ws');
const {createRoomServer} = require('../server/start.cjs');

async function socketClient(origin) {
  const ws=new WebSocket(origin+'/rooms',{origin});
  const c={ws,seq:0,history:new Map(),errors:[],state:null,welcome:null};
  ws.on('message',bytes=>setTimeout(()=>{
    const m=JSON.parse(bytes);
    if(m.type==='welcome')c.welcome=m;
    else if(m.type==='error')c.errors.push(m);
    else if(m.type==='state'){
      c.state=m;c.history.set(m.revision,m);
      if(c.history.size>180)c.history.delete(c.history.keys().next().value);
    }
  },50));
  c.send=async msg=>{await delay(50);if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(msg));};
  let held = {};
  c.input=(controls={})=>{
    const {actions, ...buttons}=controls;
    held=buttons;
    return c.send({type:'input',seq:++c.seq,...controls});
  };
  const heartbeat=setInterval(()=>{
    if(Object.values(held).includes(true))void c.send({type:'input',seq:++c.seq,...held});
  },350);
  ws.once('close',()=>clearInterval(heartbeat));
  await once(ws,'open');return c;
}

async function until(condition, name, timeout=10000) {
  const start=performance.now();
  do {const result=condition();if(result)return result;await delay(12);}while(performance.now()-start<timeout);
  throw Error('Timed out: '+name);
}
async function run(){
  const app=createRoomServer();const sockets=[],crew=[],evidence=[];
  const connect=async origin=>{const c=await socketClient(origin);sockets.push(c);return c;};
  const cat=id=>crew[id].state.world.sim.cats[id];
  async function parity(label,predicate){
    const common=await until(()=>{
      for(const [rev,s] of [...crew[0].history].reverse()){
        if(!predicate(s))continue;
        const batch=crew.map(c=>c.history.get(rev));
        if(batch.every(Boolean))return batch;
      }
    },label);
    const first=common[0];for(const s of common.slice(1))assert.deepEqual(s.world,first.world);
    const w=first.world;
    const record={label,revision:first.revision,station:w.roomIndex,damage:w.sim.damage,
      health:w.sim.cats.map(c=>c.hp),chip:w.sim.chip.carrier,gate:w.sim.gates.bridge,results:w.results.length};
    console.log(JSON.stringify(record));evidence.push(record);return w;
  }
  async function walkTogether(x){
    await Promise.all(crew.map(async(c,id)=>{
      if(cat(id).x>=x)return;
      await c.input({right:true});
      await until(()=>cat(id).x>=x,'walk '+id+' to '+x,14000);
      await c.input();
    }));
    await until(()=>crew.every((_,id)=>cat(id).grounded && Math.abs(cat(id).vx)<5),'stationary team');
  }
  async function exitStation(index,x){
    await walkTogether(x);
    await parity('all three board station '+(index+1),s=>s.world.roomIndex===index&&s.world.sim.exitCount===3);
    await crew[0].input({actions:['interact']});
    await parity('checkpoint '+(index+1),s=>s.world.results.length===index+1);
  }
  try{
    app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
    const origin='http://127.0.0.1:'+app.server.address().port;
    for(let i=0;i<3;i++)crew.push(await connect(origin));
    await crew[0].send({type:'create'});await until(()=>crew[0].welcome,'create');
    const code=crew[0].welcome.code;
    for(const c of crew.slice(1)){await c.send({type:'join',code});await until(()=>c.welcome,'join');}
    await parity('three anonymous guests',s=>s.seats.every(p=>p.ready&&p.connected));
    const old=crew[2],original=old.welcome,probe=await connect(origin);
    await probe.send({type:'resume',code,token:original.token});await until(()=>probe.errors.some(e=>e.code==='seat-in-use'),'duplicate rejected');
    old.ws.close();await once(old.ws,'close');
    await until(()=>crew[0].state.seats[2].occupied&&!crew[0].state.seats[2].connected,'AI controls reserved guest');
    await probe.send({type:'join',code});await until(()=>probe.errors.some(e=>e.code==='full'),'no seat theft');
    await probe.send({type:'resume',code,token:original.token});await until(()=>probe.welcome,'restore original guest');crew[2]=probe;
    assert.equal(probe.welcome.seat,2);
    await parity('same seat resumed after AI handoff',s=>s.seats.every(p=>p.ready&&p.connected));
    if(cat(2).mode!=='brace')await crew[2].input({actions:['brace']});
    await until(()=>cat(2).mode==='brace','Boss braces');
    await crew[0].input({actions:['attack']});
    await parity('relay opens first gate',s=>s.world.roomIndex===0&&s.world.sim.gates.bridge);
    await walkTogether(800);
    await crew[0].input({actions:['interact']});
    await parity('chip handoff',s=>s.world.roomIndex===0&&s.world.sim.chip.carrier!==0);
    await crew[2].input({actions:['attack']});
    await parity('friendly damage agrees',s=>s.world.roomIndex===0&&s.world.sim.damage>0);
    await exitStation(0,1100);

    const bailey=crew[1];
    await bailey.input({right:true});
    await until(()=>cat(1).x>=420&&cat(1).y>=463,'enter service tunnel');
    await bailey.input({right:true,actions:['attack']});
    await until(()=>cat(1).x>=605,'pass grille');
    await bailey.input();
    await until(()=>Math.abs(cat(1).vx)<5,'stop near lever');
    await bailey.input({actions:['interact']});
    await parity('service lever opens second gate',s=>s.world.roomIndex===1&&s.world.sim.gates.bridge);
    if(cat(1).x<640){
      await bailey.input({right:true});await until(()=>cat(1).x>=646,'approach service ladder');await bailey.input();
    }
    await delay(320);await bailey.input({actions:['interact']});
    await until(()=>cat(1).y<400,'Bailey climbs service ladder');
    await exitStation(1,1100);

    await Promise.all([crew[0].input({actions:['brace']}),crew[1].input({actions:['brace']})]);
    await until(()=>cat(0).mode==='brace'&&cat(1).mode==='brace','two teammates brace');
    await crew[2].input({actions:['attack']});
    await parity('two plates open final bridge',s=>s.world.roomIndex===2&&s.world.sim.gates.bridge);
    await exitStation(2,1360);
    await parity('all three clients transition to station 4 (viaduct)',s=>s.world.roomIndex===3&&s.world.results.length===3);
    // Also verify a fresh 3-client room entering the final boss station (room 7) stays synchronized.
    const prior7=Array.from({length:7},(_,i)=>({time:15+i,damage:0,rescues:0,firstTrain:i===2,reservation:i===1||i===6}));
    const bossCrew=[];
    for(let i=0;i<3;i++){const c=await connect(origin);bossCrew.push(c);}
    await bossCrew[0].send({type:'create',checkpoint:{version:1,room:7,results:prior7}});
    await until(()=>bossCrew[0].welcome,'create finalboss room');
    const bCode=bossCrew[0].welcome.code;
    for(const c of bossCrew.slice(1)){await c.send({type:'join',code:bCode});await until(()=>c.welcome,'join finalboss room');}
    await until(()=>bossCrew.every(c=>c.state&&c.state.world.roomIndex===7&&c.state.world.sim.boss?.hp===4&&c.state.world.sim.boss?.kind==='plow'),'finalboss synced across 3 clients');
    assert.deepEqual(bossCrew[0].state.world.sim.boss.hp,bossCrew[2].state.world.sim.boss.hp);
    assert.equal(bossCrew[0].state.world.sim.trainBonus,9);
    evidence.push({label:'finalboss room synced with 9s reservation bonus',station:7,bossHp:4,trainBonus:9});
    if(process.env.MEE_YAO_QA_DIR){fs.mkdirSync(process.env.MEE_YAO_QA_DIR,{recursive:true});
      fs.writeFileSync(path.join(process.env.MEE_YAO_QA_DIR,'rooms-campaign.json'),JSON.stringify({oneWayDelayMs:50,clients:3,events:evidence},null,2));}
  }catch(e){
    const s=crew[0]?.state;
    if(s)console.error('Last shared state:',JSON.stringify({station:s.world.roomIndex,gate:s.world.sim.gates,chip:s.world.sim.chip,cats:s.world.sim.cats.map(c=>({x:c.x,y:c.y,face:c.face,mode:c.mode,hp:c.hp,stun:c.stun})),notice:s.world.notice}));
    throw e;
  }finally{
    for(const c of sockets)c.ws.terminate();
    await app.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
