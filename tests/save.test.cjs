"use strict";
const {test} = require("node:test");
const vm=require("node:vm");
const {assert,fs,path,project}=require("./harness.cjs");
const js=fs.readFileSync(path.join(project,"src/save.js"),"utf8");
function boot(data=new Map(),denied=false) {
 const scope={matchMedia:()=>({matches:false}),localStorage:{
  getItem:k=>{if(denied)throw Error("blocked");return data.has(k)?data.get(k):null;},
  setItem:(k,v)=>{if(denied)throw Error("quota");data.set(k,String(v));}
 }};
 scope.window=scope;vm.runInNewContext(js,scope);
 return scope.RainSave;
}
const result=(time,damage=0,rescues=0,firstTrain=false)=>({time,damage,rescues,firstTrain});
test("checkpoint replay, practice isolation, ending ticket, best times and import round trip",()=>{
 const data=new Map();let s=boot(data);
 s.begin();s.finish(0,result(34,2,1),false);
 s=boot(data);assert.equal(s.data.run.room,1);
 s.finish(0,result(20),true);assert.equal(s.data.run.room,1);assert.equal(s.data.records[0].wins,2);
 assert.equal(s.data.records[0].time,20);assert(s.data.records[0].clean);assert(s.data.records[0].saved);
 for(let r=1;r<7;r++){s.finish(r,result(30+r,0,0,r===2),false);s=boot(data);assert.equal(s.data.run.room,r+1);}
 s.finish(7,result(48,0,0,true),false);s=boot(data);
 assert.equal(s.data.run,null);assert.equal(s.data.journeys,1);assert.equal(s.data.lastTicket.length,8);assert.equal(s.data.records.length,8);
 const raw=JSON.stringify(s.data);const dest=boot();assert(dest.import(raw));assert.equal(JSON.stringify(dest.data),raw);
 for(const malformed of ["null","garbage",JSON.stringify({...s.data,version:42}),JSON.stringify({...s.data,run:{room:2,results:[]}})]) {
  assert.throws(()=>dest.import(malformed));assert.equal(JSON.stringify(dest.data),raw);
 }
});
test("corrupted local record can be recovered after a new save",()=>{
 const s0=boot(), damaged="{incomplete";const data=new Map([[s0.KEY,damaged]]);
 const s=boot(data);assert(s.issue);assert.equal(s.recovery,damaged);assert(s.begin());
 assert.equal(boot(data).recovery,damaged);assert.equal(boot(data).data.run.room,0);
});
test("without localStorage the run stays usable in memory and can be exported",()=>{
 const s=boot(new Map(),true);assert(s.issue);assert.equal(s.begin(),false);
 assert.equal(s.finish(0,result(22),false),false);assert.equal(s.data.run.room,1);
 const safe=boot();safe.import(JSON.stringify(s.data));assert.equal(safe.data.run.room,1);
});


test("portable entries and an explicitly imported solo copy never overwrite the original slot",()=>{
 const data=new Map();
 let s=boot(data);
 s.begin();
 s.finish(0,{...result(19,1),extra:"local-only"},false);
 const mainKey=s.KEY, original=data.get(mainKey);
 const start=s.soloEntry();
 assert.equal(start.version,1);
 assert.equal(start.room,1);
 assert.deepEqual(Object.keys(start.results[0]).sort(),["damage","firstTrain","rescues","reservation","time"]);
 assert.equal(start.results[0].time,19);
 const prior=[result(38),{...result(42,1,2),reservation:true}];
 const coop=s.fromWorld({roomIndex:2,results:prior,completed:false});
 assert.equal(s.saveRoom(coop),true);
 s=boot(data);
 assert.equal(s.readRoom().entry.results[1].reservation,true);
 assert.equal(s.hasCopy,false);
 assert.equal(data.get(mainKey),original);
 s.importRoomCopy(s.readRoom());
 assert.equal(s.inCopy,true);
 assert.equal(s.data.run.room,2);
 assert.equal(s.data.records[1].rescues,2);
 s.finish(2,result(17,0,1,true),false);
 assert.equal(s.data.run.room,3);
 assert.equal(s.data.records[2].firstTrain,true);
 assert.equal(s.data.journeys,0);
 for(let r=3;r<7;r++)s.finish(r,result(20+r),false);
 s.finish(7,result(45,0,1,true),false);
 assert.equal(s.data.journeys,1);
 assert.equal(data.get(mainKey),original);
 const copy=data.get(s.COPY_KEY);
 s=boot(data);
 assert.equal(s.hasCopy,true);
 assert.equal(s.inCopy,false);
 assert.equal(s.data.run.room,1);
 s.switchSolo();
 assert.equal(s.data.lastTicket.length,8);
 assert.equal(s.data.lastTicket[2].firstTrain,true);
 assert.equal(s.data.lastTicket[7].firstTrain,true);
 assert.equal(data.get(s.COPY_KEY),copy);
 s.switchSolo();
 assert.equal(s.data.run.room,1);
 assert.equal(data.get(mainKey),original);
});

test("a completed cooperative ticket opens in its own slot and replays from the last station",()=>{
 const data=new Map(),s=boot(data);
 s.begin();
 const original=data.get(s.KEY);
 const coop=s.fromWorld({roomIndex:2,results:[result(11),result(12),result(13,1,0,true)],completed:true});
 assert.equal(s.saveRoom(coop),true);
 s.importRoomCopy(s.readRoom());
 assert.equal(s.data.run,null);
 assert.equal(s.data.lastTicket.length,3);
 assert.equal(s.data.journeys,1);
 assert.equal(s.soloEntry().room,2);
 assert.equal(s.soloEntry().results.length,2);
 s.switchSolo();
 assert.equal(data.get(s.KEY),original);
 assert.throws(()=>s.importRoomCopy({...coop,entry:{...coop.entry,room:0}}));
 assert.equal(s.inCopy,false);
 assert.equal(data.get(s.KEY),original);
});

test("failed copy import cannot switch slots or discard a previous copy",()=>{
 class Storage extends Map {
   set(k,v){if(this.refuse && k.endsWith('coop-solo.v1'))throw Error('capacity');return super.set(k,v);}
 }
 const data=new Storage(),s=boot(data);
 s.begin();
 const main=data.get(s.KEY);
 const cp=s.fromWorld({roomIndex:1,results:[result(8)],completed:false});
 s.importRoomCopy(cp);
 const before=data.get(s.KEY);
 s.switchSolo();data.refuse=true;
 assert.throws(()=>s.importRoomCopy(cp));
 assert.equal(s.inCopy,false);
 assert.equal(data.get(s.KEY),main);
 assert.equal(data.get(s.COPY_KEY),before);
});

test("legacy v1 saves without leaderboard/sideRecords import cleanly and migrate 3-station clears to unlock Station 4",()=>{
 const legacy={version:1,unlocked:1,run:{room:1,results:[result(25,1,0)]},
  records:[{time:25,damage:1,rescues:0,firstTrain:false,wins:1,clean:false,saved:false},null,null],
  journeys:0,lastTicket:null,prefs:{volume:.5,mute:false,reduced:false,touch:false}};
 const data=new Map([['mee-yao.save.v1',JSON.stringify(legacy)]]);
 const s=boot(data);
 assert.equal(s.issue,'');
 assert.equal(s.data.run.room,1);
 assert.equal(s.data.unlocked,1);
 assert.equal(s.data.records.length,8);
 assert.equal(s.data.leaderboard.bestCampaignTime,null);
 assert.equal(s.data.leaderboard.bestCollectibles.length,8);
 assert.deepEqual([...s.data.leaderboard.bestCollectibles.slice(0,3)],[0,0,0]);
 assert.equal(s.data.sideRecords.giftToss,null);
 assert.throws(()=>s.import(JSON.stringify({...legacy,leaderboard:[]})));
 // Completed legacy 3-station save auto-unlocks Station 4 (index 3) and preserves legacy ticket/records.
 const legacyDone={version:1,unlocked:2,run:null,
  records:[
   {time:20,damage:0,rescues:0,firstTrain:false,wins:1,clean:true,saved:false},
   {time:30,damage:1,rescues:0,firstTrain:false,wins:1,clean:false,saved:false},
   {time:40,damage:0,rescues:1,firstTrain:true,wins:1,clean:true,saved:true}
  ],
  journeys:1,lastTicket:[result(20),result(30,1),result(40,0,1,true)],
  prefs:{volume:.72,mute:false,reduced:true,touch:false}};
 const m=boot(new Map([['mee-yao.save.v1',JSON.stringify(legacyDone)]]));
 assert.equal(m.issue,'');
 assert.equal(m.data.unlocked,3);
 assert.equal(m.data.records.length,8);
 assert.equal(m.data.records[2].firstTrain,true);
 assert.equal(m.data.records[3],null);
 assert.equal(m.data.lastTicket.length,3);
 assert.equal(m.data.prefs.volume,0.72);
 assert.equal(m.soloEntry().room,2);
});

test("finish aggregates trainLeft, stats, recentRuns across 8 stations, and recordGiftToss persists across reloads",()=>{
 const data=new Map();
 let s=boot(data);
 s.begin();
 s.finish(0,{...result(21,0,1),stats:{relays:3,airRelays:1,maxRelayChain:2,maxLaunchSpeed:420,friendlyHits:0,falls:0,perfectBeats:1,collectibles:2,collectiblesTotal:2,perCat:[{relaysGiven:3},{relaysReceived:1},{catches:2}]}},false);
 s=boot(data);
 s.finish(1,{...result(33,1,0),reservation:true,stats:{falls:1,collectibles:1,collectiblesTotal:3}},false);
 s=boot(data);
 for(let r=2;r<7;r++){s.finish(r,result(10,0,0,r===2),false);s=boot(data);}
 s.finish(7,{...result(40,0,2,true),trainLeft:18.5,stats:{relays:2,airRelays:2,maxRelayChain:3,maxLaunchSpeed:510,friendlyHits:1,falls:0,perfectBeats:4,collectibles:2,collectiblesTotal:3}},false);
 s.recordGiftToss({score:1480,maxCombo:6,hits:11,accuracy:0.85,trainBonusHit:true,catUsed:[0,2]});
 s=boot(data);
 assert.equal(s.data.leaderboard.bestCampaignTime,144);
 assert.equal(s.data.leaderboard.bestTrainLeft,18.5);
 assert.equal(s.data.leaderboard.cleanClears,7);
 assert.equal(s.data.leaderboard.zeroFallClears,2);
 assert.equal(s.data.leaderboard.maxRelayChain,3);
 assert.equal(s.data.leaderboard.totalAirRelays,3);
 assert.equal(s.data.leaderboard.maxLaunchSpeed,510);
 assert.equal(s.data.leaderboard.totalPerfectBeats,5);
 assert.equal(s.data.leaderboard.bestPerfectBeats,4);
 assert.deepEqual([...s.data.leaderboard.bestCollectibles],[2,1,0,0,0,0,0,2]);
 assert.equal(s.data.leaderboard.perCat[0].relaysGiven,3);
 assert.equal(s.data.leaderboard.recentRuns.length,1);
 assert.equal(s.data.leaderboard.recentRuns[0].perfectBeats,5);
 assert.equal(s.data.leaderboard.recentRuns[0].maxRelayChain,3);
 assert.equal(s.data.leaderboard.recentRuns[0].falls,1);
 assert.equal(s.data.leaderboard.recentRuns[0].friendlyHits,1);
 assert.equal(s.data.sideRecords.giftToss.bestScore,1480);
 assert.equal(s.data.sideRecords.giftToss.lastCat,2);
 assert.equal(s.data.sideRecords.giftToss.trainBonusHits,1);
 const raw=JSON.stringify(s.data);
 const clone=boot();
 assert(clone.import(raw));
 assert.equal(JSON.stringify(clone.data),raw);
});

test("online stats third key stays strictly isolated from main solo and copy slots",()=>{
 const data=new Map();
 let s=boot(data);
 s.begin();
 s.finish(0,result(19,0,0),false);
 const soloBefore=data.get(s.KEY);
 s.recordOnlineDuel({won:true,finalGame:'beatrush'});
 s.recordOnlineDuel({won:false,finalGame:'connect4'});
 s.recordOnlineRecoil('self');
 s.recordOnlineRecoil('shield');
 s.recordOnlineClear('赶车闪电爪');
 assert.equal(data.get(s.KEY),soloBefore);
 assert.equal(data.get(s.COPY_KEY),undefined);
 assert.equal(s.ONLINE_STATS_KEY,'mee-yao.online-stats.v1');
 s=boot(data);
 const on=s.readOnlineStats();
 assert.equal(on.duels.played,2);
 assert.equal(on.duels.wins,1);
 assert.equal(on.duels.losses,1);
 assert.equal(on.duels.bestStreak,1);
 assert.equal(on.duels.byGame.beatrush.wins,1);
 assert.equal(on.duels.byGame.connect4.losses,1);
 assert.equal(on.recoilHits,1);
 assert.equal(on.recoilShields,1);
 assert.equal(on.coopClears,1);
 assert.deepEqual([...on.awardsEarned],['赶车闪电爪']);
});
