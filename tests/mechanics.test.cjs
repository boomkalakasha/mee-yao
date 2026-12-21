"use strict";
const {test}=require("node:test");
const {assert,engine}=require("./harness.cjs");
const {simulation}=require("./simulate.cjs");
function select(r,id) { r.action("switch",id); }
function firstRelay(r){
 select(r,2);r.action("brace");select(r,0);r.action("attack");
 r.until(g=>g.gates.bridge,150);
}
function openService(r){
 select(r,1);r.walk(443);r.until(g=>g.current.grounded&&g.current.y===466,100);
 r.action("attack");r.until(g=>g.current.x>611,150,{right:true});r.walk(635);r.action("interact");
 assert.equal(r.game.route,"service");r.walk(684);r.action("interact");
 assert.equal(r.game.current.y,370);
}
function finishAtExit(r){
 const exit=r.game.level.exit;
 r.walk(exit.x+exit.w-30);
 r.until(g=>g.exitCount===3,650);
 assert(r.game.chip.carrier>=0);
 r.action("interact");assert(r.game.cleared);assert.equal(r.events.filter(e=>e.type==="clear").length,1);
 r.action("interact");r.advance(3);assert.equal(r.events.filter(e=>e.type==="clear").length,1);
}
test("friendly damage, invulnerability, wrong-facing guard, sticky commands and correct relay",()=>{
 const r=simulation(0);r.action("command",{cat:2,order:"braceRight"});
 assert.equal(r.game.active,0);assert.equal(r.game.cats[2].mode,"brace");assert(r.game.risk.includes(2));
 r.action("attack");r.advance(2);assert.equal(r.game.cats[2].hp,2);assert.equal(r.game.damage,1);
 r.action("attack");r.advance(6);assert.equal(r.game.damage,1);
 r.action("reset");r.action("command",{cat:2,order:"braceLeft"});assert(r.game.trajectory.some(x=>x.cat===2));
 select(r,1);select(r,0);assert.equal(r.game.cats[2].mode,"brace");
 r.action("attack");r.advance(3);assert(r.game.cats[2].flight>0);assert.equal(r.game.cats[2].hp,3);
 r.until(g=>g.gates.bridge,150);assert.equal(r.game.route,"signal");
 finishAtExit(r);
});
test("ordinary jump, safety net, safety ladder, role switch while airborne, chip handoff",()=>{
 const r=simulation(0);r.advance(8,{left:true});r.action("interact");assert.equal(r.game.chip.carrier,1);
 r.action("jump");r.advance(3);const air=r.game.cats[0].y;assert(air<400);
 select(r,1);r.advance(4);assert(r.game.cats[0].y<air);
 select(r,0);r.advance(65);r.walk(444);r.until(g=>g.current.grounded&&g.current.y===503,90);
 assert.equal(r.game.gates.bridge,false);assert.equal(r.game.current.hp,3);
 r.action("interact");assert.equal(r.game.current.y,412);assert.equal(r.game.current.x,395);
});
test("service tunnel refuses a non-sliding actor; Bailey's slide and the lever open a full exit",()=>{
 const r=simulation(1);select(r,1);r.walk(447);r.advance(90,{right:true});assert(r.game.current.x<481);
 assert.equal(r.game.gates.bridge,false);r.action("attack");r.until(g=>g.current.x>=616,140,{right:true});
 r.walk(634);r.action("interact");assert.equal(r.game.route,"service");
 r.walk(684);r.action("interact");assert.equal(r.game.current.y,370);finishAtExit(r);
});
test("alternate upper ledge route, automatic grab and raised-platform lever",()=>{
 const r=simulation(1);
 select(r,1);r.walk(325);r.action("command","braceLeft");select(r,0);r.walk(250);r.action("attack");
 r.until(g=>g.cats[1].grounded&&g.cats[1].y===278,150);
 assert(r.events.some(e=>e.type==="sound"&&e.payload==="grab"));
 select(r,1);r.walk(575);r.action("interact");assert.equal(r.game.route,"canopy");r.until(g=>g.current.x>726,180,{right:true,down:true});finishAtExit(r);
});
test("single radial beat sends allies to opposite platforms, exits with first train",()=>{
 const r=simulation(2);r.action("command",{cat:0,order:"braceRight"});r.action("command",{cat:1,order:"braceLeft"});
 assert(r.game.trajectory.some(pt=>pt.cat===0));assert(r.game.trajectory.some(pt=>pt.cat===1));
 r.action("attack");assert(r.game.cats[0].vx<0);assert(r.game.cats[1].vx>0);
 r.until(g=>g.gates.bridge,150);assert.equal(r.game.route,"duet");finishAtExit(r);
 assert.equal(r.events.find(e=>e.type==="clear").payload.firstTrain,true);
});
test("missed first train: two separate cargo weights unlock an exit on the following train",()=>{
 const r=simulation(2);r.advance(3960);assert.equal(r.game.firstTrain,false);
 r.walk(552);r.advance(40);assert.equal(r.game.current.y,504);
 r.walk(588);r.action("attack");r.advance(110);assert.equal(r.game.gates.bridge,false);
 r.walk(880);r.action("attack");r.advance(120);assert.equal(r.game.route,"weights");
 r.walk(1180);r.action("interact");assert.equal(r.game.current.y,392);
 finishAtExit(r);assert.equal(r.events.find(e=>e.type==="clear").payload.firstTrain,false);
});




function parkPartners(r) {
 for(let i=0;i<3;i++) r.action("command",{cat:i,order:"wait"});
}
function scannerDown(r,id) {
 select(r,id);
 for(let k=0;k<1600 && r.game.cats[id].hp>0;k++) {
  const x=r.game.current.x;r.advance(1,{left:x>874,right:x<865});
 }
 assert.equal(r.game.cats[id].hp,0);
}
test("a downed carrier drops the chip, another cat revives it and retrieves the recording",()=>{
 const r=simulation(1);openService(r);parkPartners(r);scannerDown(r,0);
 assert.equal(r.game.chip.carrier,-1);const at=r.game.cats[0].x;
 select(r,1);r.walk(at);r.advance(16,{interact:true});assert.equal(r.game.cats[0].hp,0);
 r.advance(9);assert.equal(r.game.cats[0].reviveProgress,0);
 r.advance(36,{interact:true});assert.equal(r.game.cats[0].hp,1);assert.equal(r.game.rescues,1);
 r.advance(5);r.action("interact");assert.equal(r.game.chip.carrier,1);
});
test("three environmental knockouts reset only the current room and restore the chip",()=>{
 const r=simulation(1);openService(r);parkPartners(r);
 for(let id=0;id<3;id++){scannerDown(r,id);}
 r.advance(75);assert(r.events.some(e=>e.type==="wipe"));assert.equal(r.game.roomIndex,1);
 assert(r.game.cats.every(c=>c.hp===3));assert.equal(r.game.chip.carrier,0);assert.equal(r.game.gates.bridge,false);
});

test("short pounce pushes a nearby crate without damaging a partner",()=>{
 const r=simulation(0),box=r.game.crates[0].x;r.walk(172);r.action("dash");r.advance(32);
 assert(r.game.crates[0].x<box);assert.equal(r.game.damage,0);assert(r.game.cats.every(c=>c.hp===3));
});
test("Bailey can pull a teammate up from the net beside the platform edge",()=>{
 const r=simulation(0);select(r,1);r.walk(382);r.action("command","wait");
 select(r,0);r.walk(427);r.until(g=>g.current.grounded&&g.current.y===503,150);
 select(r,1);assert.equal(r.game.current.y,412);r.action("interact");
 assert.equal(r.game.cats[0].y,412);assert(r.game.cats[0].grounded);assert(r.events.some(e=>e.type==="sound"&&e.payload==="grab"));
});
test("lower-deck pit returns the carrier and dropped chip to the same reachable safe edge",()=>{
 const r=simulation(2);select(r,0);r.walk(546);r.until(g=>g.current.grounded&&g.current.y===504,120);
 r.until(g=>g.current.hp<3,570,{right:true});assert.equal(r.game.current.hp,2);assert.equal(r.game.chip.carrier,-1);
 assert(r.game.current.grounded);assert(r.game.current.x<1244);assert(Math.abs(r.game.current.x-r.game.chip.x)<3);
 r.action("interact");assert.equal(r.game.chip.carrier,0);
});
test("warm-up tutorial tracks five guided steps, collects the finish cat treat, and allows immediate relay",()=>{
 const r=simulation(-1);
 assert.equal(r.game.isTutorial,true);
 assert.equal(r.game.tutorialStep,0);
 r.advance(10,{right:true});r.action("jump");r.advance(2);
 assert.equal(r.game.tutorialStep,1);
 select(r,2);assert.equal(r.game.tutorialStep,2);
 r.action("brace");assert.equal(r.game.tutorialStep,3);
 select(r,0);r.action("attack");r.until(g=>g.gates.bridge,150);
 assert.equal(r.game.tutorialStep,4);
 finishAtExit(r);
 assert.equal(r.game.tutorialStep,5);
 assert(r.events.some(e=>e.type==="sound"&&e.payload==="celebrate"));

 const fast=simulation(-1);
 select(fast,2);fast.action("brace");select(fast,0);fast.action("attack");
 fast.until(g=>g.gates.bridge,150);
 assert.equal(fast.game.tutorialStep,4);
 finishAtExit(fast);
});

test("Block 1: snowTitle/title compatibility, air relay chain, and full sim.stats + clear payload",()=>{
 const r=simulation(0);
 assert.equal(r.game.level.title,"雨棚候车台");
 assert.equal(r.game.level.snowTitle,"落雪候车台");
 assert.equal(r.game.level.snowEn,"SNOWFALL PLATFORM");
 // Position Goldie facing right, then launch Bailey into the air and brace for air relay.
 select(r,0);r.walk(275);
 select(r,1);r.walk(320);r.action("jump");r.advance(6);
 assert.equal(r.game.cats[1].grounded,false);
 r.action("command","braceLeft");
 assert.equal(r.game.cats[1].mode,"brace");
 select(r,0);r.action("attack");
 r.advance(3);
 assert.equal(r.game.stats.relays,1);
 assert.equal(r.game.stats.airRelays,1);
 assert(r.game.stats.maxRelayChain>=2);
 assert(r.events.some(e=>e.type==="sound"&&e.payload==="airRelay"));
 // Check Boss beat-2 chip boost and clear payload trainLeft + stats on station 2.
 const s2=simulation(2);
 s2.action("command",{cat:0,order:"braceRight"});
 s2.action("command",{cat:1,order:"braceLeft"});
 s2.action("interact"); // handoff chip from Goldie? No, Goldie is cat 0, Boss is active at 700 -> walk near Goldie to pick/receive or move Boss to beat 2.
 while(Math.floor(s2.game.time/.56)%3!==1)s2.advance(1);
 s2.action("attack");
 assert(s2.game.stats.perfectBeats>=1);
 assert(s2.events.some(e=>e.type==="sound"&&e.payload==="perfectBeat"));
 s2.until(g=>g.gates.bridge,150);
 finishAtExit(s2);
 const clearPayload=s2.events.find(e=>e.type==="clear").payload;
 assert(typeof clearPayload.trainLeft==="number"&&clearPayload.trainLeft>0);
 assert.equal(clearPayload.stats.perCat.length,3);
 for(const k of ["relays","airRelays","maxRelayChain","maxLaunchSpeed","friendlyHits","falls","perfectBeats","collectibles","collectiblesTotal","perCat"]){
  assert(Object.hasOwn(clearPayload.stats,k));
 }
});

test("Block 1: chip short-toss respects stationary safety, mid-air catch, pit recovery, Goldie flick and Bailey cooldown",()=>{
 const r=simulation(0);
 // Park Bailey & Boss away so priority 8 near-teammate handoff does not fire.
 select(r,1);r.walk(60);r.action("command","wait");
 select(r,2);r.walk(80);r.action("command","wait");
 select(r,0);r.walk(230);
 // Stationary interact should NOT throw away the chip.
 r.action("interact");
 assert.equal(r.game.chip.carrier,0);
 // Moving right + interact throws chip forward cleanly.
 r.advance(6,{right:true});
 r.action("interact");
 assert.equal(r.game.chip.carrier,-1);
 assert.equal(r.game.chip.tossed,true);
 assert(r.game.chip.vx>200);
 r.until(g=>!g.chip.tossed,160);
 assert(r.game.chip.x>290);
 // Goldie flicks dropped chip forward safely even at <= 18px without self-catching during throwLock.
 r.walk(r.game.chip.x-16);
 r.game.cats[0].face=1;
 r.action("attack");
 r.advance(2);
 assert.equal(r.game.chip.carrier,-1);
 assert.equal(r.game.chip.tossed,true);
 assert.equal(r.game.chip.thrower,0);
 assert(r.game.chip.vx>200);
 r.advance(4);
 assert.equal(r.game.chip.carrier,-1);
 r.until(g=>!g.chip.tossed,160);
 // Toss chip into the chasm and ensure automatic pit recovery onto ownerSafe.
 r.walk(r.game.chip.x);r.action("interact");assert.equal(r.game.chip.carrier,0);
 r.walk(395);
 r.advance(4,{right:true});
 r.action("interact");
 r.until(g=>g.chip.carrier===-1&&!g.chip.tossed,240);
 assert(r.game.chip.x<=425&&r.game.chip.y===412);
 // Bailey carrying chip reduces slide cooldown from 0.50 to 0.42.
 r.walk(r.game.chip.x);r.action("interact");assert.equal(r.game.chip.carrier,0);
 select(r,1);r.walk(r.game.cats[0].x-30);
 select(r,0);r.action("interact");assert.equal(r.game.chip.carrier,1);
 select(r,1);r.action("attack");
 assert(r.game.cats[1].cooldown<=0.421&&r.game.cats[1].cooldown>0.39);
});

test("Block 1: spring giftPads ignore horizontal walking, bounce on jump/land, ice surface slides, collectibles count",()=>{
 const r=simulation(0);
 select(r,2);r.action("brace");select(r,0);r.action("attack");r.until(g=>g.gates.bridge,150);
 // Horizontal walk over r-pad1 (x=845, y=412) does NOT bounce.
 r.walk(880);
 assert.equal(r.game.cats[0].y,412);
 assert.equal(r.game.cats[0].grounded,true);
 // Walk back onto r-pad1 and press jump -> launches upward onto high ice ledge and collects r-gift2!
 r.walk(845);
 r.action("jump");
 r.advance(4);
 assert(r.game.cats[0].vy<-450);
 assert(r.events.some(e=>e.type==="sound"&&e.payload==="bell"));
 r.until(g=>g.cats[0].grounded&&g.cats[0].y===310,160,{right:true});
 // Walk on ice ledge and collect r-gift2 (928, 278)
 r.walk(935);
 assert.equal(r.game.stats.collectibles,2);
 // Bailey ice slide emits ice sfx and reaches 485 slide velocity.
 select(r,1);r.walk(845);r.action("jump");r.until(g=>g.cats[1].hang||(g.cats[1].grounded&&g.cats[1].y===310),160,{right:true});
 if(r.game.cats[1].hang){r.action("jump");r.advance(2);}
 r.action("attack");
 assert.equal(r.game.cats[1].vx,485);
 assert(r.events.some(e=>e.type==="sound"&&e.payload==="ice"));
});

test("Block 3 GiftTossGame: 60s countdown, three-cat physics, bossBoost, chimney combo, bell calmTimer, train bonus & single finish",()=>{
 const scope=engine();
 const events=[];
 const g=new scope.GiftTossGame({onEvent:(type,payload)=>events.push({type,payload})});
 assert.equal(g.timeLeft,60);
 assert.equal(g.finished,false);
 assert.equal(g.activeCat,0);

 // Step via input charge + release + aiming angle adjustment.
 const oldAngle=g.aimAngle;
 g.step(0.2,{up:true,charge:true});
 assert(g.aimAngle<oldAngle);
 assert.equal(g.charging,true);
 g.step(0.05,{charge:false});
 assert.equal(g.shots,1);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);

 // Find clean trajectory using probe simulation matching exact engine state.
 const findAim=(predicate,cat=0)=>{
  for(let p=0.2;p<=1.001;p+=0.05){
   for(let a=-1.3;a<=-0.19;a+=0.05){
    const probe=new scope.GiftTossGame();
    probe.time=g.time;probe.timeLeft=g.timeLeft;probe.wind=g.wind;
    probe.windClock=g.windClock;probe.calmTimer=g.calmTimer;
    probe.train={...g.train};
    probe.targets=g.targets.map(t=>({...t,hitAnim:0}));
    probe.selectCat(cat);
    probe.throwAt(p,a);
    for(let k=0;k<160&&probe.parcels.length;k++){
     probe.step(1/60);
     if(predicate(probe))return{p,a};
    }
   }
  }
  return null;
 };

 const chA=findAim(pr=>pr.targets[0].hitAnim>0,0);
 assert(chA,"Should find clean hit trajectory for chimneyA (Goldie)");
 g.selectCat(0);
 g.throwAt(chA.p,chA.a);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.hits,1);
 assert.equal(g.combo,1);
 assert.equal(g.score,125); // combo 1 = x1 (100 + 25)

 // Hits 2..4 with Bailey (cat 1) verify combo multipliers x1.5, x2, x3!
 const chA2=findAim(pr=>pr.targets[0].hitAnim>0,1);
 assert(chA2,"Should find clean hit trajectory for chimneyA (Bailey #2)");
 g.selectCat(1);
 g.throwAt(chA2.p,chA2.a);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.combo,2);
 assert.equal(g.score,275); // +100 * 1.5 = +150

 const chA3=findAim(pr=>pr.targets[0].hitAnim>0,1);
 assert(chA3,"Should find clean hit trajectory for chimneyA (Bailey #3)");
 g.selectCat(1);
 g.throwAt(chA3.p,chA3.a);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.combo,3);
 assert.equal(g.score,475); // +100 * 2 = +200

 const chA4=findAim(pr=>pr.targets[0].hitAnim>0,1);
 assert(chA4,"Should find clean hit trajectory for chimneyA (Bailey #4)");
 g.selectCat(1);
 g.throwAt(chA4.p,chA4.a);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.combo,4);
 assert.equal(g.maxCombo,4);
 assert.equal(g.score,775); // +100 * 3 = +300

 // Boss boost mid-air alters trajectory, emits perfectBeat, consumes once, and misses high -> combo resets to 0!
 g.selectCat(2);
 g.throwAt(0.95,-1.25);
 const vxBefore=g.parcels[0].vx,vyBefore=g.parcels[0].vy;
 assert.equal(g.action("bossBoost"),true);
 assert(g.parcels[0].vx>vxBefore&&g.parcels[0].vy<vyBefore);
 assert.equal(g.action("bossBoost"),false);
 assert(events.some(e=>e.type==="sound"&&e.payload.name==="perfectBeat"));

 // Let Boss shot miss -> combo resets to 0!
 for(let k=0;k<220&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.combo,0);

 // Ring the bell -> calmTimer jumps to ~3.0s and effectiveWind === 0!
 const bellAim=findAim(pr=>pr.calmTimer>2.5,1);
 assert(bellAim,"Should find trajectory to hit swinging bell");
 g.selectCat(1);
 g.throwAt(bellAim.p,bellAim.a);
 for(let k=0;k<180&&g.parcels.length;k++)g.step(1/60);
 assert(g.calmTimer>2.0,"Bell hit triggers calm wind bonus");
 assert.equal(g.effectiveWind,0);

 // Wait for train to enter strike zone [680..820] and hit train once (+300 score and +4s bonus once).
 while(g.timeLeft>10&&(!g.train.active||g.train.x<680||g.train.x>820))g.step(1/60);
 const trAim=findAim(pr=>pr.trainBonusHit,1);
 assert(trAim,"Should find trajectory to hit festive cargo train");
 const timeBefore=g.timeLeft;
 g.selectCat(1);
 g.throwAt(trAim.p,trAim.a);
 for(let k=0;k<180&&!g.trainBonusHit&&g.parcels.length;k++)g.step(1/60);
 assert.equal(g.trainBonusHit,true);
 assert(g.timeLeft>timeBefore,"Train bonus adds +4s");

 // Fast-forward remaining timer -> single finish event & locked state.
 g.step(65);
 assert.equal(g.finished,true);
 assert.equal(g.timeLeft,0);
 assert.equal(g.selectCat(0),false);
 assert.equal(g.throwAt(0.5,-0.5),false);
 g.step(5);
 const finishes=events.filter(e=>e.type==="finish");
 assert.equal(finishes.length,1);
 const fin=finishes[0].payload;
 assert(fin.score>0&&fin.shots>0&&fin.hits>=2);
 assert(fin.accuracy>=0&&fin.accuracy<=1);
 assert(fin.catUsed.includes(0)&&fin.catUsed.includes(1)&&fin.catUsed.includes(2));
});

test("P2-5: deep pit below lastcar gap (1244..1332) triggers chip.y > height+36 recovery onto ownerSafe",()=>{
 const pit=simulation(2);
 select(pit,0);
 pit.walk(845);
 pit.until(g=>g.cats[0].grounded&&g.cats[0].y===504,120);
 pit.walk(1095);
 pit.advance(4,{right:true});
 const safeBefore={...pit.game.cats[0].safe};
 pit.action("interact");
 assert.equal(pit.game.chip.carrier,-1);
 assert.equal(pit.game.chip.tossed,true);
 pit.until(g=>!g.chip.tossed,120);
 assert(pit.events.some(e=>e.type==="notice"&&e.payload.includes("风雪吹回安全平台")));
 assert.equal(pit.game.chip.carrier,-1);
 assert.equal(pit.game.chip.x,safeBefore.x);
 assert.equal(pit.game.chip.y,504);
});

test("P1-1 & P1-2: direct Node require('./src/engine.js') succeeds without window and step(dt, null) does not throw",()=>{
 const direct=require("../src/engine.js");
 assert.equal(typeof direct.RainGame,"function");
 assert.equal(typeof direct.GiftTossGame,"function");
 const gt=new direct.GiftTossGame();
 gt.step(1/60,null);
 assert(gt.timeLeft<60&&gt.timeLeft>59.9);
});

test("Station 3 (viaduct): multi-gate switch opens gate1, checkpoint lights up, Bailey slides low grille to open bridge",()=>{
 const r=simulation(3);
 assert.equal(r.game.gates.gate1,false);
 assert.equal(r.game.gates.bridge,false);
 Object.assign(r.game.cats[0],{x:645,y:305,grounded:true,safe:{x:645,y:305}});
 r.action("interact");
 assert.equal(r.game.gates.gate1,true);
 assert.equal(r.game.gates.bridge,false);
 Object.assign(r.game.cats[0],{x:930,y:412,grounded:true});
 r.advance(2);
 assert.equal(r.game.checkpointId,"v-cp1");
 select(r,1);
 Object.assign(r.game.cats[1],{x:1195,y:468,grounded:true,face:1});
 r.action("attack");
 r.until(g=>g.current.x>1338,140,{right:true});
 r.walk(1468);
 r.action("interact");
 assert.equal(r.game.gates.bridge,true);
});

test("Station 4 (depotboss): steam-mech boss shield breaks via valve and relay body-check, opens exit bridge on 3 hits",()=>{
 const r=simulation(4);
 const b=r.game.boss;
 assert.equal(b.kind,"mech");
 assert.equal(b.hp,3);
 assert.equal(b.shield,true);
 // Normal J attack against shielded Boss does NOT deal damage.
 Object.assign(r.game.cats[0],{x:b.x-70,y:412,grounded:true,face:1});
 r.action("attack");
 assert.equal(b.hp,3);
 // Pulling ventL valve breaks shield so J attack deals 1 HP.
 Object.assign(r.game.cats[0],{x:470,y:305,grounded:true});
 r.action("interact");
 assert.equal(b.shield,false);
 assert.equal(b.state,"vulnerable");
 Object.assign(r.game.cats[0],{x:b.x-70,y:412,grounded:true,face:1,cooldown:0});
 r.action("attack");
 r.advance(2);
 assert.equal(b.hp,2);
 // Advance past invuln/hurt so shield re-engages, then relay-flight body-check ignores shield!
 r.advance(80);
 assert.equal(b.shield,true);
 Object.assign(r.game.cats[0],{x:b.x-30,y:b.y-40,grounded:false,flight:0.8,vx:200,vy:-100,invuln:0});
 r.advance(2);
 assert.equal(b.hp,1);
 // Final blow after invuln expires defeats boss and opens victory bridge.
 r.advance(80);
 Object.assign(r.game.cats[0],{x:b.x-30,y:b.y-40,grounded:false,flight:0.8,vx:200,vy:-100,invuln:0});
 r.advance(2);
 assert.equal(b.hp,0);
 assert.equal(b.state,"defeated");
 assert.equal(r.game.gates.bridge,true);
});

test("Station 5 (clocktower): moving lifts carry cats, balcony switch opens gateWall, twin bell plates unlock bridge",()=>{
 const r=simulation(5);
 assert.equal(r.game.movers.length,2);
 const m0=r.game.movers[0];
 const startX=m0.x;
 Object.assign(r.game.cats[0],{x:m0.x+40,y:m0.y,grounded:true});
 r.advance(90);
 assert(m0.x>startX+40);
 assert(r.game.cats[0].x>startX+80);
 // Gatewall switch
 Object.assign(r.game.cats[0],{x:785,y:265,grounded:true});
 r.action("interact");
 assert.equal(r.game.gates.gate1,true);
 // Twin bell plates require BOTH pressed simultaneously
 Object.assign(r.game.cats[0],{x:1410,y:315,grounded:true});
 r.advance(2);
 assert.equal(r.game.gates.bridge,false);
 Object.assign(r.game.cats[1],{x:1750,y:315,grounded:true});
 r.advance(2);
 assert.equal(r.game.gates.bridge,true);
});

test("Station 6 (signalridge): gusts push unbraced cats while brace resists, checkpoint preserves gate1 on wipe",()=>{
 const r=simulation(6);
 // Force time into blow phase (period 7.5, blow starts 0.68 -> 5.1s).
 r.game.time=5.4;
 Object.assign(r.game.cats[0],{x:320,y:404,grounded:true,mode:"wait",vx:0});
 r.advance(10);
 assert(r.game.cats[0].x<315,"gust should push unbraced cat left");
 const bracedX=320;
 Object.assign(r.game.cats[0],{x:bracedX,y:404,grounded:true,mode:"brace",vx:0});
 r.advance(10);
 assert.equal(r.game.cats[0].x,bracedX);
 // Light checkpoint, open gate1, wipe team -> revive at checkpoint keeping gate1 open!
 Object.assign(r.game.cats[0],{x:960,y:404,grounded:true});
 r.advance(2);
 assert.equal(r.game.checkpointId,"s-cp1");
 r.game.gates.gate1=true;
 r.game.cats.forEach(c=>{c.hp=0;});
 r.advance(60);
 assert.equal(r.game.gates.gate1,true);
 assert(r.game.cats.every(c=>c.hp===3&&Math.abs(c.x-960)<=45));
});

test("Station 7 (finalboss): 4-HP plow boss charge wall-overheat opens shield, defeating unlocks last car exit",()=>{
 const r=simulation(7);
 const b=r.game.boss;
 assert.equal(b.kind,"plow");
 assert.equal(b.hp,4);
 assert.equal(r.game.firstTrain,true);
 assert.equal(r.game.trainLeft,150);
 // Wall crash overheat test during charge attack
 Object.assign(b,{state:"attack",attackKind:"charge",vx:-450,x:b.minX+5,shield:true,stateTime:0});
 r.advance(3);
 assert.equal(b.state,"vulnerable");
 assert.equal(b.shield,false);
 // Defeat remaining 4 HP via relay strikes
 for(let step=0;step<4;step++){
  Object.assign(r.game.cats[0],{x:b.x-30,y:b.y-40,grounded:false,flight:0.8,vx:200,vy:-100,invuln:0});
  r.advance(2);
  if(step<3)r.advance(80);
 }
 assert.equal(b.state,"defeated");
 assert.equal(r.game.gates.bridge,true);
 finishAtExit(r);
 assert.equal(r.events.find(e=>e.type==="clear").payload.firstTrain,true);
});
