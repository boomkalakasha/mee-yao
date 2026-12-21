(() => {
  'use strict';
  const KEY='mee-yao.save.v1';
  const COPY_KEY='mee-yao.coop-solo.v1';
  const COOP_KEY='mee-yao.coop-checkpoint.v1';
  const ONLINE_STATS_KEY='mee-yao.online-stats.v1';
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  const clampInt=(n,max=10000000)=>Number.isFinite(n)&&n>=0?Math.min(max,Math.floor(n)):0;
  const clampNum=(n,max=10000000)=>Number.isFinite(n)&&n>=0?Math.min(max,n):0;
  const emptyCatStat=()=>({relaysGiven:0,relaysReceived:0,friendlyHitsDealt:0,falls:0,rescuesGiven:0,catches:0,recoils:0});
  const freshRunStats=()=>({perfectBeats:0,maxRelayChain:0,falls:0,friendlyHits:0});
  const STATIONS=(typeof window!=='undefined'&&Array.isArray(window.RainLevels)&&window.RainLevels.length)?window.RainLevels.length:8;
  const LAST_ROOM=STATIONS-1;
  const hasFirstTrain=i=>(typeof window!=='undefined'&&window.RainLevels?.[i])?Boolean(window.RainLevels[i].firstTrainSeconds):(i===2||i===LAST_ROOM);
  const hasReservation=i=>(typeof window!=='undefined'&&window.RainLevels?.[i])?Boolean(window.RainLevels[i].reservation):(i===1||i===6);
  const freshLeaderboard=()=>({
    bestCampaignTime:null,bestTrainLeft:0,cleanClears:0,zeroFallClears:0,
    totalPerfectBeats:0,bestPerfectBeats:0,maxRelayChain:0,totalRelays:0,totalAirRelays:0,
    maxLaunchSpeed:0,totalRescues:0,maxFriendlyHits:0,totalFriendlyHits:0,maxFalls:0,totalFalls:0,
    bestCollectibles:Array(STATIONS).fill(0),collectiblesTotal:Array(STATIONS).fill(0),
    perCat:[0,1,2].map(emptyCatStat),recentRuns:[],runStats:freshRunStats()
  });
  const freshSideRecords=()=>({giftToss:null});
  const freshOnlineStats=()=>({version:1,duels:{played:0,wins:0,losses:0,streak:0,bestStreak:0,byGame:{}},recoilHits:0,recoilShields:0,coopClears:0,awardsEarned:[]});
  const fresh=()=>({version:1,unlocked:0,run:null,records:Array(STATIONS).fill(null),journeys:0,lastTicket:null,
    prefs:{volume:0.45,mute:false,reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches,touch:false},
    leaderboard:freshLeaderboard(),sideRecords:freshSideRecords()});

  function isPlainObj(v){return Boolean(v)&&typeof v==='object'&&!Array.isArray(v);}
  function validResult(r){return r&&Number.isFinite(r.time)&&r.time>=0&&r.time<=31536000&&integer(r.damage,10000000)&&integer(r.rescues,10000000)&&typeof r.firstTrain==='boolean';}
  function normalizeLeaderboard(raw){
    const d=freshLeaderboard();
    if(raw===undefined||raw===null)return d;
    if(!isPlainObj(raw))throw Error('排行榜数据无效');
    d.bestCampaignTime=raw.bestCampaignTime===null||raw.bestCampaignTime===undefined?null:(Number.isFinite(raw.bestCampaignTime)&&raw.bestCampaignTime>=0&&raw.bestCampaignTime<=31536000?raw.bestCampaignTime:null);
    d.bestTrainLeft=clampNum(raw.bestTrainLeft,3600);
    d.cleanClears=clampInt(raw.cleanClears);
    d.zeroFallClears=clampInt(raw.zeroFallClears);
    d.totalPerfectBeats=clampInt(raw.totalPerfectBeats);
    d.bestPerfectBeats=clampInt(raw.bestPerfectBeats);
    d.maxRelayChain=clampInt(raw.maxRelayChain);
    d.totalRelays=clampInt(raw.totalRelays);
    d.totalAirRelays=clampInt(raw.totalAirRelays);
    d.maxLaunchSpeed=clampNum(raw.maxLaunchSpeed);
    d.totalRescues=clampInt(raw.totalRescues);
    d.maxFriendlyHits=clampInt(raw.maxFriendlyHits);
    d.totalFriendlyHits=clampInt(raw.totalFriendlyHits);
    d.maxFalls=clampInt(raw.maxFalls);
    d.totalFalls=clampInt(raw.totalFalls);
    if(Array.isArray(raw.bestCollectibles))d.bestCollectibles=Array.from({length:STATIONS},(_,i)=>clampInt(raw.bestCollectibles[i],100));
    if(Array.isArray(raw.collectiblesTotal))d.collectiblesTotal=Array.from({length:STATIONS},(_,i)=>clampInt(raw.collectiblesTotal[i],100));
    if(Array.isArray(raw.perCat)){
      d.perCat=[0,1,2].map(i=>{
        const src=isPlainObj(raw.perCat[i])?raw.perCat[i]:{};
        const out=emptyCatStat();
        for(const k of Object.keys(out))out[k]=clampInt(src[k]);
        return out;
      });
    }
    if(Array.isArray(raw.recentRuns)){
      d.recentRuns=raw.recentRuns.filter(isPlainObj).map(x=>({
        time:clampNum(x.time,31536000),damage:clampInt(x.damage),rescues:clampInt(x.rescues),
        trainLeft:clampNum(x.trainLeft,3600),perfectBeats:clampInt(x.perfectBeats),
        maxRelayChain:clampInt(x.maxRelayChain),falls:clampInt(x.falls),friendlyHits:clampInt(x.friendlyHits)
      })).slice(0,5);
    }
    const rs=isPlainObj(raw.runStats)?raw.runStats:{};
    d.runStats={
      perfectBeats:clampInt(rs.perfectBeats),maxRelayChain:clampInt(rs.maxRelayChain),
      falls:clampInt(rs.falls),friendlyHits:clampInt(rs.friendlyHits)
    };
    return d;
  }
  function validGiftTossRecord(g){
    if(!isPlainObj(g))throw Error('投递屋记录无效');
    return {
      bestScore:clampInt(g.bestScore),bestCombo:clampInt(g.bestCombo),
      bestHits:clampInt(g.bestHits),bestAccuracy:clampNum(g.bestAccuracy,100),
      trainBonusHits:clampInt(g.trainBonusHits),games:clampInt(g.games),
      lastCat:integer(g.lastCat,2)?g.lastCat:0
    };
  }
  function normalizeSideRecords(raw){
    const d=freshSideRecords();
    if(raw===undefined||raw===null)return d;
    if(!isPlainObj(raw))throw Error('支线记录数据无效');
    if(raw.giftToss!==null&&raw.giftToss!==undefined)d.giftToss=validGiftTossRecord(raw.giftToss);
    return d;
  }
  function checked(a){
    if(!isPlainObj(a)||a.version!==1||!integer(a.unlocked,LAST_ROOM)||!integer(a.journeys,10000000)||!Array.isArray(a.records)||(a.records.length!==3&&a.records.length!==STATIONS))throw Error('存档格式或版本不兼容');
    if(!a.prefs||!Number.isFinite(a.prefs.volume)||a.prefs.volume<0||a.prefs.volume>1||['mute','reduced','touch'].some(k=>typeof a.prefs[k]!=='boolean'))throw Error('设置数据不完整');
    if(a.run!==null&&(!a.run||!integer(a.run.room,a.unlocked)||!Array.isArray(a.run.results)||a.run.results.length!==a.run.room||!a.run.results.every(validResult)))throw Error('检查点数据不完整');
    if(a.records.some(r=>r!==null&&(!validResult(r)||!integer(r.wins,10000000)||typeof r.clean!=='boolean'||typeof r.saved!=='boolean')))throw Error('车票数据无效');
    if(a.lastTicket!==null&&(!Array.isArray(a.lastTicket)||(a.lastTicket.length!==3&&a.lastTicket.length!==STATIONS)||!a.lastTicket.every(validResult)))throw Error('通关票据无效');
    const wasLegacy=a.records.length===3;
    const records=Array.from({length:STATIONS},(_,i)=>i<a.records.length?a.records[i]:null);
    let unlocked=a.unlocked;
    if(wasLegacy&&a.records[2]!==null&&LAST_ROOM>=3)unlocked=Math.max(unlocked,3);
    return {
      ...a,
      unlocked,
      records,
      lastTicket:a.lastTicket===null?null:a.lastTicket.slice(),
      run:a.run===null?null:{room:a.run.room,results:a.run.results.slice()},
      prefs:{volume:a.prefs.volume,mute:a.prefs.mute,reduced:a.prefs.reduced,touch:a.prefs.touch},
      leaderboard:normalizeLeaderboard(a.leaderboard),
      sideRecords:normalizeSideRecords(a.sideRecords)
    };
  }
  let key=KEY, state=fresh(), issue='', previous=null, roomMemory=null, onlineStatsMemory=null;

  function read(keyName) {
    try { return localStorage.getItem(keyName); }
    catch { return null; }
  }
  function loadSlot(which) {
    const raw=localStorage.getItem(which);
    let next=fresh(), damaged=null;
    if (raw!==null) {
      try { next=checked(JSON.parse(raw)); }
      catch { damaged=raw; }
    } else if (which===COPY_KEY) {
      throw Error('尚未保存联机副本。');
    }
    key=which;
    state=next;
    previous=damaged;
    issue=damaged===null?'':'原存档无法读取，已保留原文，可在设置中导出。';
  }
  try { loadSlot(KEY); }
  catch { issue='此浏览器限制本地存储，本局仍可游玩，请手动导出存档。'; }

  function write(){
    try {
      if(previous!==null){localStorage.setItem(key+'.recovery',previous);previous=null;}
      localStorage.setItem(key,JSON.stringify(checked(state)));
      issue='';
      return true;
    } catch {issue='本地保存失败，请在设置中导出存档备份。';return false;}
  }

  // A station entry carries previous game results only. It is safe to share in a new room.
  function ticket(result,station) {
    if (!validResult(result)) throw Error('车票数据无效');
    return {time:result.time,damage:result.damage,rescues:result.rescues,
      firstTrain:hasFirstTrain(station) && result.firstTrain,reservation:hasReservation(station) && result.reservation===true};
  }
  function entry(room,results) {
    if (!integer(room,LAST_ROOM) || !Array.isArray(results) || results.length!==room) throw Error('站台入口无效');
    return {version:1,room,results:results.map(ticket)};
  }
  function soloEntry() {
    if (state.run) return entry(state.run.room,state.run.results);
    if (state.lastTicket) {
      const target=Math.min(LAST_ROOM,state.lastTicket.length-1);
      return entry(target,state.lastTicket.slice(0,target));
    }
    return null;
  }
  function roomRecord(v) {
    if (!v || v.version!==1 || v.entry?.version!==1) throw Error('联机检查点格式无效');
    const base=entry(v.entry.room,v.entry.results);
    if (v.finalTicket!==null && base.room!==LAST_ROOM && base.room!==2) throw Error('终点车票数据无效');
    return {version:1,entry:base,finalTicket:v.finalTicket===null?null:ticket(v.finalTicket,base.room)};
  }
  function readRoom() {
    if (roomMemory?.volatile) return roomMemory.value;
    try {
      const raw=localStorage.getItem(COOP_KEY);
      return raw ? roomRecord(JSON.parse(raw)) : null;
    } catch {return roomMemory?.value || null;}
  }
  function fromWorld(world) {
    if (!Array.isArray(world.results) || world.results.length!==world.roomIndex+(world.completed?1:0)) throw Error('房间检查点不完整');
    const base=entry(world.roomIndex,world.results.slice(0,world.roomIndex));
    return roomRecord({version:1,entry:base,finalTicket:world.completed?world.results[world.roomIndex]:null});
  }
  function saveRoom(value) {
    const prepared=roomRecord(value);
    try {
      localStorage.setItem(COOP_KEY,JSON.stringify(prepared));
      roomMemory={value:prepared,volatile:false};
      return true;
    } catch {roomMemory={value:prepared,volatile:true};return false;}
  }
  function importRoomCopy(value) {
    const checkpoint=roomRecord(value);
    const {room,results}=checkpoint.entry;
    const tickets=checkpoint.finalTicket?[...results,checkpoint.finalTicket]:results;
    const next=fresh();
    next.prefs={...state.prefs};
    next.unlocked=room;
    next.run=checkpoint.finalTicket?null:{room,results};
    next.lastTicket=checkpoint.finalTicket?tickets:null;
    next.journeys=checkpoint.finalTicket?1:0;
    tickets.forEach((r,i)=>{next.records[i]={...r,wins:1,clean:r.damage===0,saved:r.rescues>0};});
    const raw=JSON.stringify(checked(next));
    // Commit the copy before changing the active slot, so a failed import leaves both journeys intact.
    try {localStorage.setItem(COPY_KEY,raw);}
    catch {throw Error('本机无法写入联机副本，请释放浏览器存储空间后重试。');}
    state=next;key=COPY_KEY;previous=null;issue='';
  }

  function applyLeaderboardStats(i,r,results,practice){
    const lb=normalizeLeaderboard(state.leaderboard);
    state.leaderboard=lb;
    if(r.damage===0)lb.cleanClears++;
    lb.totalRescues+=clampInt(r.rescues);
    if(hasFirstTrain(i)&&Number.isFinite(r.trainLeft)&&r.trainLeft>=0){
      lb.bestTrainLeft=Math.max(lb.bestTrainLeft,clampNum(r.trainLeft,3600));
    }
    const s=isPlainObj(r.stats)?r.stats:null;
    if(!practice&&i===0)lb.runStats=freshRunStats();
    if(s){
      if(clampInt(s.falls)===0)lb.zeroFallClears++;
      const pb=clampInt(s.perfectBeats),rc=clampInt(s.maxRelayChain),rel=clampInt(s.relays),air=clampInt(s.airRelays);
      const fh=clampInt(s.friendlyHits),fl=clampInt(s.falls),spd=clampNum(s.maxLaunchSpeed);
      lb.totalPerfectBeats+=pb;lb.bestPerfectBeats=Math.max(lb.bestPerfectBeats,pb);
      lb.maxRelayChain=Math.max(lb.maxRelayChain,rc);
      lb.totalRelays+=rel;lb.totalAirRelays+=air;
      lb.maxLaunchSpeed=Math.max(lb.maxLaunchSpeed,spd);
      lb.maxFriendlyHits=Math.max(lb.maxFriendlyHits,fh);lb.totalFriendlyHits+=fh;
      lb.maxFalls=Math.max(lb.maxFalls,fl);lb.totalFalls+=fl;
      if(!practice){
        lb.runStats.perfectBeats+=pb;
        lb.runStats.maxRelayChain=Math.max(lb.runStats.maxRelayChain,rc);
        lb.runStats.falls+=fl;
        lb.runStats.friendlyHits+=fh;
      }
      if(i>=0&&i<STATIONS){
        lb.bestCollectibles[i]=Math.max(lb.bestCollectibles[i],clampInt(s.collectibles,100));
        if(s.collectiblesTotal!==undefined)lb.collectiblesTotal[i]=Math.max(lb.collectiblesTotal[i],clampInt(s.collectiblesTotal,100));
      }
      if(Array.isArray(s.perCat)){
        [0,1,2].forEach(cIdx=>{
          const src=isPlainObj(s.perCat[cIdx])?s.perCat[cIdx]:null;
          if(!src)return;
          const dst=lb.perCat[cIdx];
          for(const k of Object.keys(dst))dst[k]=clampInt(dst[k]+clampInt(src[k]));
        });
      }
    }
    if(!practice&&i===LAST_ROOM&&Array.isArray(results)&&results.length===STATIONS){
      const totalTime=results.reduce((a,x)=>a+x.time,0);
      const totalDmg=results.reduce((a,x)=>a+x.damage,0);
      const totalResc=results.reduce((a,x)=>a+x.rescues,0);
      lb.bestCampaignTime=lb.bestCampaignTime===null?totalTime:Math.min(lb.bestCampaignTime,totalTime);
      lb.recentRuns.push({
        time:totalTime,damage:totalDmg,rescues:totalResc,
        trainLeft:Number.isFinite(r.trainLeft)&&r.trainLeft>=0?clampNum(r.trainLeft,3600):0,
        perfectBeats:clampInt(lb.runStats.perfectBeats),
        maxRelayChain:clampInt(lb.runStats.maxRelayChain),
        falls:clampInt(lb.runStats.falls),
        friendlyHits:clampInt(lb.runStats.friendlyHits)
      });
      lb.recentRuns.sort((a,b)=>a.time-b.time);
      if(lb.recentRuns.length>5)lb.recentRuns.length=5;
      lb.runStats=freshRunStats();
    }
  }

  function finish(i,r,practice){
    if(!integer(i,LAST_ROOM)||!validResult(r))throw Error('无效结算');
    const cleanRes={time:r.time,damage:r.damage,rescues:r.rescues,firstTrain:!!r.firstTrain,...(r.reservation===true?{reservation:true}:{})};
    const old=state.records[i];
    state.records[i]={time:Math.min(cleanRes.time,old?.time??Infinity),damage:cleanRes.damage,rescues:cleanRes.rescues,
      firstTrain:!!(cleanRes.firstTrain||old?.firstTrain),wins:(old?.wins||0)+1,clean:cleanRes.damage===0||!!old?.clean,saved:cleanRes.rescues>0||!!old?.saved};
    let completedResults=null;
    if(!practice){
      const results=[...(state.run?.results||[]),cleanRes];
      state.unlocked=Math.max(state.unlocked,Math.min(LAST_ROOM,i+1));
      if(i===LAST_ROOM){completedResults=results;state.lastTicket=results;state.journeys++;state.run=null;}
      else{state.run={room:i+1,results};}
    }
    applyLeaderboardStats(i,r,completedResults,practice);
    return write();
  }

  function recordGiftToss(res){
    if(!isPlainObj(res)||!Number.isFinite(res.score)||res.score<0)throw Error('无效投递结算');
    state.sideRecords=normalizeSideRecords(state.sideRecords);
    const prev=state.sideRecords.giftToss||{bestScore:0,bestCombo:0,bestHits:0,bestAccuracy:0,trainBonusHits:0,games:0,lastCat:0};
    const rawCat=Array.isArray(res.catUsed)?res.catUsed[res.catUsed.length-1]:res.catUsed;
    const next={
      bestScore:Math.max(prev.bestScore,clampInt(res.score)),
      bestCombo:Math.max(prev.bestCombo,clampInt(res.maxCombo)),
      bestHits:Math.max(prev.bestHits,clampInt(res.hits)),
      bestAccuracy:Math.max(prev.bestAccuracy,clampNum(res.accuracy,100)),
      trainBonusHits:prev.trainBonusHits+(res.trainBonusHit?1:0),
      games:prev.games+1,
      lastCat:integer(rawCat,2)?rawCat:prev.lastCat
    };
    state.sideRecords.giftToss=validGiftTossRecord(next);
    return write();
  }

  function normalizeOnlineStats(raw){
    const d=freshOnlineStats();
    if(!isPlainObj(raw)||raw.version!==1)return d;
    if(isPlainObj(raw.duels)){
      d.duels.played=clampInt(raw.duels.played);
      d.duels.wins=clampInt(raw.duels.wins);
      d.duels.losses=clampInt(raw.duels.losses);
      d.duels.streak=clampInt(raw.duels.streak);
      d.duels.bestStreak=clampInt(raw.duels.bestStreak);
      if(isPlainObj(raw.duels.byGame)){
        for(const [g,v] of Object.entries(raw.duels.byGame)){
          if(isPlainObj(v))d.duels.byGame[String(g).slice(0,24)]={wins:clampInt(v.wins),losses:clampInt(v.losses)};
        }
      }
    }
    d.recoilHits=clampInt(raw.recoilHits);
    d.recoilShields=clampInt(raw.recoilShields);
    d.coopClears=clampInt(raw.coopClears);
    if(Array.isArray(raw.awardsEarned)){
      d.awardsEarned=raw.awardsEarned.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()).slice(0,12);
    }
    return d;
  }
  function readOnlineStats(){
    if(onlineStatsMemory?.volatile)return normalizeOnlineStats(onlineStatsMemory.value);
    try{
      const raw=localStorage.getItem(ONLINE_STATS_KEY);
      return raw?normalizeOnlineStats(JSON.parse(raw)):freshOnlineStats();
    }catch{return onlineStatsMemory?normalizeOnlineStats(onlineStatsMemory.value):freshOnlineStats();}
  }
  function writeOnlineStats(next){
    const prepared=normalizeOnlineStats(next);
    try{
      localStorage.setItem(ONLINE_STATS_KEY,JSON.stringify(prepared));
      onlineStatsMemory={value:prepared,volatile:false};
      return true;
    }catch{
      onlineStatsMemory={value:prepared,volatile:true};
      return false;
    }
  }
  function recordOnlineDuel({won,finalGame}={}){
    const stats=readOnlineStats();
    stats.duels.played++;
    if(won){
      stats.duels.wins++;
      stats.duels.streak++;
      stats.duels.bestStreak=Math.max(stats.duels.bestStreak,stats.duels.streak);
    }else{
      stats.duels.losses++;
      stats.duels.streak=0;
    }
    if(finalGame){
      const keyName=String(finalGame).slice(0,24);
      const cur=stats.duels.byGame[keyName]||{wins:0,losses:0};
      if(won)cur.wins++;else cur.losses++;
      stats.duels.byGame[keyName]=cur;
    }
    return writeOnlineStats(stats);
  }
  function recordOnlineRecoil(kind='self'){
    const stats=readOnlineStats();
    if(kind==='shield')stats.recoilShields++;
    else stats.recoilHits++;
    return writeOnlineStats(stats);
  }
  function recordOnlineClear(awardTitle=''){
    const stats=readOnlineStats();
    stats.coopClears++;
    if(typeof awardTitle==='string'&&awardTitle.trim()){
      const clean=awardTitle.trim();
      stats.awardsEarned=[clean,...stats.awardsEarned.filter(t=>t!==clean)].slice(0,12);
    }
    return writeOnlineStats(stats);
  }

  window.RainSave={get KEY(){return key;},COPY_KEY,ONLINE_STATS_KEY,get data(){return state;},get issue(){return issue;},
    get inCopy(){return key===COPY_KEY;},get hasCopy(){return key===COPY_KEY || read(COPY_KEY)!==null;},
    get recovery(){return previous||read(key+'.recovery');},
    switchSolo(){loadSlot(key===COPY_KEY?KEY:COPY_KEY);},
    soloEntry,fromWorld,saveRoom,readRoom,importRoomCopy,
    write,finish,recordGiftToss,
    readOnlineStats,recordOnlineDuel,recordOnlineRecoil,recordOnlineClear,
    begin(){state.run={room:0,results:[]};state.leaderboard=normalizeLeaderboard(state.leaderboard);state.leaderboard.runStats=freshRunStats();return write();},
    import(raw){const next=checked(JSON.parse(raw));state=next;issue='';return write();},
    sync(raw){if(!raw)return false;try{state=checked(JSON.parse(raw));return true;}catch{return false;}}};
})();
