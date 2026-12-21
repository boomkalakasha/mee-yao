(() => {
  'use strict';
  const TITLES=['Goldie','Bailey','Boss'];
  const WALK=[225,251,226],RANGE=[117,119,150];
  const GRAVITY=1410, JUMP=467;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const approach=(x,y,d)=>x<y?Math.min(y,x+d):Math.max(y,x-d);
  const copyList=items=>(items||[]).map(v=>({...v}));
  const near=(a,b,dx,dy)=>Math.abs(a.x-b.x)<=dx && Math.abs(a.y-b.y)<=dy;
  const makeStats=(collectiblesTotal=0)=>({
    relays:0,airRelays:0,maxRelayChain:0,maxLaunchSpeed:0,friendlyHits:0,falls:0,
    perfectBeats:0,collectibles:0,collectiblesTotal,
    perCat:[0,1,2].map(()=>({activeTime:0,attacks:0,relaysGiven:0,relaysReceived:0,
      friendlyHitsDealt:0,falls:0,rescuesGiven:0,catches:0,recoils:0}))
  });
  const cloneStats=s=>({...s,perCat:s.perCat.map(p=>({...p}))});

  class RainGame {
    constructor(roomIndex=0,onEvent=()=>{}) {
      const rawIndex=Math.trunc(Number(roomIndex)||0);
      if(rawIndex===-1&&window.RainTutorial){
        this.roomIndex=-1;
        this.level=window.RainTutorial;
        this.isTutorial=true;
      }else{
        this.roomIndex=clamp(rawIndex,0,window.RainLevels.length-1);
        this.level=window.RainLevels[this.roomIndex];
        this.isTutorial=false;
      }
      this.onEvent=onEvent;
      this.trainBonus=0;
      this.reset(false);
    }
    setTrainBonus(seconds) {
      this.trainBonus=clamp(Number(seconds)||0,0,12);
      if(this.level.firstTrainSeconds) this.trainLeft=Math.max(0,this.level.firstTrainSeconds+this.trainBonus-this.time);
    }
    _rebuildPlatforms() {
      const base=this.level.platforms.filter(p=>!p.gate||this.gates[p.gate]);
      this.platforms=this.movers&&this.movers.length?base.concat(this.movers):base;
    }
    _walls() {
      if(Array.isArray(this.level.walls))return this.level.walls;
      return this.level.wall?[this.level.wall]:[];
    }
    _makeBoss(spec) {
      if(!spec)return null;
      return {
        kind:spec.kind,name:spec.name,x:spec.x,y:spec.y,w:spec.w||110,h:spec.h||110,
        face:-1,vx:0,hp:spec.maxHp||3,maxHp:spec.maxHp||3,phase:1,
        state:'patrol',stateTime:0,attackKind:'',attackCount:0,
        shield:true,invuln:0,ventSide:'left',minX:spec.minX||520,maxX:spec.maxX||1320,
        hazards:[]
      };
    }
    _restoreAtCheckpoint(lost) {
      const cp=this.checkpoints.find(c=>c.id===this.checkpointId);
      const keepGates={...this.gates};
      this.reset(false);
      if(cp){
        this.checkpointId=cp.id;
        for(const k of Object.keys(keepGates))if(keepGates[k]&&k!=='bridge')this.gates[k]=true;
        this._rebuildPlatforms();
        this.checkpoints.forEach(item=>{item.active=item.id===cp.id;});
        this.cats.forEach((cat,id)=>{
          const ox=clamp(cp.x+(id-1)*38,24,this.level.width-24);
          Object.assign(cat,{x:ox,y:cp.y,safe:{x:cp.x,y:cp.y},vx:0,vy:0,grounded:true,hp:3,mode:id===this.active?'wait':'follow'});
        });
        this.chip={carrier:0,x:this.cats[0].x,y:this.cats[0].y-26,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{x:cp.x,y:cp.y}};
      }
      this.onEvent('wipe',{damage:lost,checkpoint:this.checkpointId||''});
      this._note(cp?'全队休整，已回到「'+cp.label+'」。':'全队休整，已返回入房检查点。');
    }
    reset(announce=true) {
      const l=this.level;
      this.active=this.roomIndex===2?2:0;
      this.time=0;this.damage=0;this.rescues=0;this.cleared=false;
      this.effects=[];this.gates={bridge:false,...(l.initialGates||{})};
      this.movers=copyList(l.movers).map(m=>({...m,originX:m.x,originY:m.y,h:m.h||18,vx:0,vy:0,kind:'mover'}));
      this._rebuildPlatforms();
      this.cats=l.spawns.map(([x,y,face],id)=>({
        id,name:TITLES[id],x,y,face,vx:0,vy:0,hp:3,mode:(this.roomIndex<=0&&id===2)||this.roomIndex===2?'wait':'follow',
        grounded:true,state:'idle',invuln:0,attackTime:0,charge:0,charging:false,cooldown:0,
        stun:0,flight:0,slide:0,dash:0,dashCooldown:0,returnGrace:0,hang:null,coyote:.10,jumpBuffer:0,safe:{x,y},naturalDown:false,
        reviveProgress:0,explicitFollow:false,squash:0,emote:null,relayChain:0
      }));
      this.chip={carrier:0,x:this.cats[0].x,y:this.cats[0].y,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...this.cats[0].safe}};
      this.crates=copyList(l.crates).map(v=>({...v,vx:0,home:v.x}));
      this.plates=copyList(l.plates).map(v=>({...v,pressed:false}));
      this.switches=copyList(l.switches).map(v=>({...v,on:false,cooldown:0}));
      this.checkpoints=copyList(l.checkpoints).map(v=>({...v,active:false}));
      this.checkpointId='';
      this.boss=this._makeBoss(l.bossSpec);
      this.gustState=l.gusts?{phase:'calm',force:0,ratio:0}:null;
      this.hazards=copyList(l.hazards).map(v=>({...v,origin:v.x,active:false,phase:0}));
      this.giftPads=copyList(l.giftPads).map(g=>({...g,bounceAnim:0}));
      this.collectibles=copyList(l.collectibles).map(item=>({...item,taken:false}));
      this.stats=makeStats(this.collectibles.length);
      this.banter=null;this._banterOnce=new Set();this._held={};
      this.exitCount=0;
      this.firstTrain=Boolean(l.firstTrainSeconds);
      this.trainLeft=l.firstTrainSeconds?l.firstTrainSeconds+this.trainBonus:0;
      this.reservation=false;this.route='';this.lastHint=-20;this.holdLock=0;this.reviveTarget=-1;
      this.goalText=l.objective;this.prompt='';this.trajectory=[];this.risk=[];this.previous={};this.failTime=0;
      this.tutorialStep=0;this.tutFlags={moved:false,jumped:false,switchedBoss:false,bracedBoss:false};
      if(!this.isTutorial){
        const lines=[
          [1,'风雪把墨镜都吹起雾了，Goldie 借一爪？','open0'],
          [1,'暖灯真亮堂，低槽或者雨棚我来探路！','open1'],
          [2,'踩准第二拍，送两位同时上踏板！','open2'],
          [0,'冰桥太滑啦，先去拉高架闸门吧！','open3'],
          [2,'蒸汽机甲挡路！拉泄压阀或者直接接力撞它！','open4'],
          [1,'缆车启动，钟楼的双钟铃板交给我们！','open5'],
          [0,'风好大！听见预警就按 K 接招稳住！','open6'],
          [2,'最终战！除雪巨兽冲完会过热，趁机冲上末班车！','open7']
        ];
        const entry=lines[this.roomIndex];
        if(entry)this._say(entry[0],entry[1],0,entry[2],3.0,false);
      }
      this._hud();
      if(announce)this._note(this.isTutorial?'已回到教学站起点。':'已回到本房检查点。');
    }
    _say(catId,text,priority=1,onceKey='',life=2.8,sound=true){
      if(onceKey&&this._banterOnce.has(onceKey))return;
      if(this.banter&&this.banter.life>0&&priority<this.banter.priority)return;
      if(onceKey)this._banterOnce.add(onceKey);
      this.banter={catId,text,life,maxLife:life,priority};
      if(sound&&priority>=1)this._sfx('banter');
    }
    _syncTutorial(){
      if(!this.isTutorial)return;
      const prev=this.tutorialStep;
      if(this.active===2)this.tutFlags.switchedBoss=true;
      if(this.cats[2].mode==='brace'&&this.cats[2].face===-1)this.tutFlags.bracedBoss=true;
      let next=0;
      if(this.cleared)next=5;
      else if(this.gates.bridge)next=4;
      else if(this.cats[2].mode==='brace'&&this.cats[2].face===-1)next=3;
      else if(this.active===2||(this.tutFlags.moved&&this.tutFlags.jumped&&this.tutFlags.switchedBoss))next=2;
      else if(this.tutFlags.moved&&this.tutFlags.jumped)next=1;
      if(next!==prev){
        this.tutorialStep=next;
        if(next>prev&&next<4){
          this._sfx('step');
          const notes=[
            '',
            '热身完成！现在按 3 切换到 Boss。',
            '很好！确认 Boss 面向左后，按 K 进入接招姿态。',
            '接招就位！按 1 切回 Goldie，面对 Boss 按 J 送它过桥！'
          ];
          if(notes[next])this._note(notes[next]);
        }else if(next===4&&prev<4){
          this._sfx('step');
        }
      }
    }
    _note(text) { this.onEvent('notice',text); }
    _sfx(sound) { this.onEvent('sound',sound); }
    _fx(type,x,y,id=-1,face=1,life=.42) {
      this.effects.push({type,x,y,id,face,life,maxLife:life});
      if(this.effects.length>55)this.effects.shift();
    }
    get current() {return this.cats[this.active];}
    action(name,arg) {
      if(this.cleared)return false;
      let c=this.current;
      if(name==='command'&&arg&&typeof arg==='object'){
        const target=arg.cat;
        if(!Number.isInteger(target)||target<0||target>2)return false;
        c=this.cats[target];arg=arg.order;
      }
      if(name==='reset'){this.reset();return true;}
      if(name==='switch') {
        const id=Number(arg);
        if(!Number.isInteger(id)||id<0||id>2||id===this.active)return false;
        if(c.charging)this._cancelCharge(c);
        if(c.mode==='follow'&&!c.explicitFollow)c.mode='wait';
        this.active=id;this._sfx('switch');this._syncTutorial();this._hud();return true;
      }
      if(name==='regroup') {
        for(const a of this.cats)if(a.hp>0){a.mode='follow';a.explicitFollow=true;}
        this._note('伙伴已收到集合指令。');return true;
      }
      if(c.hp<=0) {this._note('这只猫需要救援。切换同伴，靠近后按住 E。');return false;}
      if(name==='command'){
        if(!['follow','wait','braceLeft','braceRight'].includes(arg))return false;
        if(String(arg).startsWith('brace')){
          if(c.stun>0||c.hang){this._note('受击或攀檐中暂时无法接招。');return false;}
          c.face=arg==='braceLeft'?-1:1;c.mode='brace';if(c.grounded)c.vx=0;this._cancelCharge(c);
        }else{c.mode=arg;c.explicitFollow=arg==='follow';}
        this._sfx('order');this._syncTutorial();this._hud();return true;
      }
      if(name==='brace') {
        if(c.mode==='brace'){c.mode='wait';this._sfx('order');this._syncTutorial();this._hud();return true;}
        return this.action('command',c.face>0?'braceRight':'braceLeft');
      }
      if(name==='jump') {
        if(c.hang){this._climb(c);return true;}
        if(c.mode==='brace'||c.stun>0)return false;
        c.jumpBuffer=.13;if(this.isTutorial)this.tutFlags.jumped=true;this._syncTutorial();
        return true;
      }
      if(name==='dash') {
        if(!c.grounded||c.mode==='brace'||c.stun>0||c.hang||c.flight>0||c.slide>0||c.dashCooldown>0)return false;
        c.dash=.17;c.dashCooldown=.72;c.vx=c.face*(WALK[c.id]+135);this._cancelCharge(c);
        this._fx('dash',c.x,c.y-10,c.id,c.face,.25);this._sfx('slide');return true;
      }
      if(name==='attack') {
        if(c.cooldown>0 || c.stun>0 || c.flight>0 || c.mode==='brace'||c.hang)return false;
        if(c.id===0){if(!c.charging){c.charging=true;c.charge=0;} return true;}
        this._strike(c);return true;
      }
      if(name==='interact'){
        if(this.holdLock>0)return false;
        const completed=this._interact(c,arg);
        if(completed)this.holdLock=Math.max(this.holdLock,.16);
        return completed;
      }
      return false;
    }
    _cancelCharge(c){c.charging=false;c.charge=0;}
    _floor(x,y,tolerance=4) {
      return this.platforms.find(p=>x>=p.x-2&&x<=p.x+p.w+2&&Math.abs(y-p.y)<=tolerance);
    }
    _stair(c){return this.level.ladders.find(l=>(!l.gate||this.gates[l.gate])&&Math.abs(c.x-l.x)<53&&Math.abs(c.y-l.y)<25);}
    _stairDown(c){return this.level.ladders.find(l=>(!l.gate||this.gates[l.gate])&&l.topY<l.y-30&&Math.abs(c.x-l.topX)<42&&Math.abs(c.y-l.topY)<25&&this._floor(l.x,l.y)?.kind!=='net');}
    _ladder(c,l) {
      Object.assign(c,{x:l.topX,y:l.topY,vx:0,vy:0,grounded:true,hang:null,flight:0,slide:0,dash:0,stun:0,coyote:.1,relayChain:0});
      c.safe={x:c.x,y:c.y};this._fx('land',c.x,c.y,c.id);this._sfx('jump');
    }
    _ladderDown(c,l) {
      Object.assign(c,{x:l.x,y:l.y,vx:0,vy:0,grounded:true,hang:null,flight:0,slide:0,dash:0,stun:0,coyote:.1,relayChain:0});
      c.safe={x:c.x,y:c.y};this._fx('land',c.x,c.y,c.id);this._sfx('jump');
    }
    _climb(c) {
      if(!c.hang)return;
      const ledge=c.hang;
      c.x=clamp(c.x,ledge.x+18,ledge.x+ledge.w-18);c.y=ledge.y;c.vy=0;c.vx=0;c.grounded=true;c.hang=null;c.flight=0;c.relayChain=0;
      c.safe={x:c.x,y:c.y};this._sfx('grab');
    }
    _onExit(c){
      const e=this.level.exit;
      return !c.parked&&c.hp>0&&c.grounded&&c.x>=e.x-4&&c.x<=e.x+e.w+4&&Math.abs(c.y-e.y)<16;
    }
    _reviveNear(c){return this.cats.find(o=>o.id!==c.id&&!o.parked&&o.hp===0&&near(c,o,76,57));}
    _pickupNear(c){return this.chip.carrier===-1&&near(c,this.chip,62,57);}
    _catchable(c){
      if(c.id!==1||!c.grounded)return null;
      const deck=this._floor(c.x,c.y);
      if(!deck||deck.kind==='net')return null;
      const left=c.x-deck.x<48,right=deck.x+deck.w-c.x<48;
      if(!left&&!right)return null;
      return this.cats.filter(o=>o!==c&&!o.parked&&o.hp>0&&o.y-c.y>12&&o.y-c.y<145&&
        ((left&&o.x<deck.x+10&&o.x>deck.x-72)||(right&&o.x>deck.x+deck.w-10&&o.x<deck.x+deck.w+72))
      ).sort((a,b)=>Math.abs(a.y-c.y)-Math.abs(b.y-c.y))[0]||null;
    }
    _interact(c,heldArg) {
      if(c.hang){this._climb(c);return true;}
      if(this._reviveNear(c)){this._note('按住 E 扶起同伴。');return true;}
      if(this._pickupNear(c)){
        this.chip={carrier:c.id,x:c.x,y:c.y-26,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...c.safe}};
        this._fx('chip',c.x,c.y-35,c.id);this._sfx('chip');this._hud();return true;
      }
      const catchCat=this._catchable(c);
      if(catchCat){
        const deck=this._floor(c.x,c.y);
        catchCat.x=clamp(c.x+Math.sign(c.x-catchCat.x)*22,deck.x+16,deck.x+deck.w-16);
        catchCat.y=deck.y;catchCat.safe={x:catchCat.x,y:deck.y};
        Object.assign(catchCat,{grounded:true,flight:0,stun:0,slide:0,vx:0,vy:0,hang:null,mode:'wait',relayChain:0});
        this.stats.perCat[c.id].catches++;
        c.emote={kind:'happy',life:1.0};catchCat.emote={kind:'spark',life:1.0};
        this._fx('rescue',c.x,c.y-20,c.id,c.face);this._sfx('grab');this._note('Bailey 抓住 '+catchCat.name+'，把它拉上了平台。');return true;
      }
      const lever=this.switches.find(s=>near(c,s,61,38));
      if(lever&&lever.kind==='bossSwitch'){
        if(this.boss&&this.boss.state!=='defeated'){
          if((lever.cooldown||0)>0){this._note('阀门正在泄压冷却中…');return false;}
          lever.on=true;lever.cooldown=8.0;
          this.boss.shield=false;this.boss.state='vulnerable';this.boss.stateTime=0;this.boss.vx=0;this.boss.hazards=[];
          this.boss.ventSide=lever.side==='left'?'right':'left';
          this._fx('airRelay',this.boss.x,this.boss.y-50,-1,1,.65);this._sfx('bossBreak');
          this._note(lever.label+'启动！'+this.boss.name+' 护盾已破，快攻击核心！');
          return true;
        }
        return false;
      }
      if(lever){
        const gateName=lever.opens||'bridge';
        if(!this.gates[gateName]){
          const req=lever.onlyCat===undefined?1:lever.onlyCat;
          if(req!==-1&&c.id!==req){this._note('拉环藏在护罩里，换 '+TITLES[req]+' 操作。');return false;}
          lever.on=true;this.route=lever.id;
          if(gateName==='bridge'){
            this._open(lever.id==='canopy'?'雨棚捷径已开启，检修梯与连接桥已锁定。':lever.label+'已打开，前方通路已锁定。');
          }else{
            this._openGate(gateName,lever.label+'已打开！前方通道解锁。');
          }
          return true;
        }
      }
      if(this._onExit(c)){
        if(!this.gates.bridge){this._note('先解除本房的门锁。');return false;}
        this._hud();
        if(this.exitCount!==3){this._note('出口需要三只猫到齐。切换或指挥落后的同伴跟随。');return false;}
        if(this.chip.carrier<0){this._note('芯片留在路上，找到发光的芯片后按 E。');return false;}
        const exitMid=this.level.exit.x+this.level.exit.w*.5;
        this._fx('treat',exitMid,this.level.exit.y-36,-1,1,1.4);
        this.cleared=true;this._syncTutorial();this._sfx('celebrate');
        this.onEvent('clear',{
          time:this.time,damage:this.damage,rescues:this.rescues,
          firstTrain:Boolean(this.level.firstTrainSeconds)&&this.firstTrain,
          trainLeft:this.level.firstTrainSeconds?this.trainLeft:0,
          route:this.route,reservation:this.reservation,tutorial:this.isTutorial,
          stats:cloneStats(this.stats)
        });
        return true;
      }
      const ladder=this._stair(c);
      if(ladder&&c.grounded){this._ladder(c,ladder);this.holdLock=.24;return true;}
      if(this.chip.carrier===c.id) {
        const other=this.cats.filter(o=>o!==c&&!o.parked&&o.hp>0&&o.grounded&&near(c,o,68,32)).sort((a,b)=>Math.abs(a.x-c.x)-Math.abs(b.x-c.x))[0];
        if(other&&c.grounded){
          this.chip={carrier:other.id,x:other.x,y:other.y-26,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...other.safe}};
          this._fx('chip',other.x,other.y-39,other.id);this._sfx('chip');
          this._note('芯片已交给 '+other.name+'。');this.holdLock=.28;return true;
        }
        if(c.grounded){
          const ladderDown=this._stairDown(c);
          if(ladderDown&&!this.gates.bridge){this._ladderDown(c,ladderDown);this.holdLock=.24;return true;}
          const h=heldArg&&typeof heldArg==='object'?heldArg:this._held;
          const movingDir=h?.right?1:h?.left?-1:(Math.abs(c.vx)>25?Math.sign(c.vx):0);
          if(movingDir!==0){
            c.face=movingDir;
            this.chip={
              carrier:-1,x:c.x+movingDir*14,y:c.y-28,
              vx:movingDir*290,vy:-260,tossed:true,thrower:c.id,throwLock:.25,ownerSafe:{...c.safe}
            };
            this._fx('toss',this.chip.x,this.chip.y,c.id,movingDir,.35);this._sfx('toss');
            this._note(c.name+' 抛出了录音芯片！');this.holdLock=.22;this._hud();return true;
          }
        }
      }
      const ladderDown=this._stairDown(c);
      if(ladderDown&&c.grounded&&!this.gates.bridge){this._ladderDown(c,ladderDown);this.holdLock=.24;return true;}
      return false;
    }
    _openGate(name,text) {
      if(this.gates[name])return;
      this.gates[name]=true;this._rebuildPlatforms();
      this._fx('gate',this.cats[this.active]?.x||400,(this.cats[this.active]?.y||400)-20,-1,1,.65);
      this._sfx('gate');this._note(text);this._hud();
    }
    _open(text) {
      if(this.gates.bridge)return;
      this.gates.bridge=true;this._rebuildPlatforms();
      for(const o of this.cats)if(!o.parked&&o.hp>0){o.mode='follow';o.explicitFollow=true;}
      this._fx('gate',this.level.exit.x,this.level.exit.y,-1,1,.75);this._sfx('gate');this._note(text);this._hud();
    }
    _hitBoss(sourceCat,viaRelay=false) {
      const b=this.boss;
      if(!b||b.state==='defeated'||b.invuln>0)return false;
      if(!viaRelay&&b.shield){
        this._note(b.name+' 护盾开启中！拉闸破盾或用接力飞猫直撞！');
        this._sfx('hit');
        return false;
      }
      b.hp=Math.max(0,b.hp-1);
      b.invuln=1.1;b.hazards=[];b.vx=0;
      if(viaRelay){
        this._sfx('bossBreak');
        this._fx('airRelay',b.x,b.y-b.h*.5,sourceCat.id,Math.sign(b.x-sourceCat.x)||1,.75);
        const dir=Math.sign(sourceCat.x-b.x)||-1;
        Object.assign(sourceCat,{vx:dir*220,vy:-340,flight:0,invuln:1.2,grounded:false,relayChain:0});
      }else{
        this._sfx('bossHit');
        this._fx('hit',b.x,b.y-b.h*.5,sourceCat.id,sourceCat.face,.55);
      }
      if(b.hp<=0){
        b.state='defeated';b.shield=false;b.stateTime=0;
        this._sfx('bossDefeat');
        this._fx('treat',b.x,b.y-b.h*.5,-1,1,1.3);
        this._open(b.name+' 已被击破！胜利桥放下，带全员登车！');
      }else{
        b.phase=b.maxHp-b.hp+1;
        b.state='hurt';b.stateTime=0;
        b.shield=false;
        b.ventSide=b.ventSide==='left'?'right':'left';
        this._note('漂亮击中！'+b.name+' 剩余 '+b.hp+'/'+b.maxHp+' 核（进入第 '+b.phase+' 阶段）');
      }
      return true;
    }
    _tickBoss(dt) {
      const b=this.boss;
      if(!b||b.state==='defeated')return;
      if(b.invuln>0)b.invuln=Math.max(0,b.invuln-dt);
      b.stateTime+=dt;
      const aliveCats=this.cats.filter(c=>!c.parked&&c.hp>0);
      const focus=aliveCats.length?aliveCats.reduce((best,c)=>Math.abs(c.x-b.x)<Math.abs(best.x-b.x)?c:best):this.cats[0];
      if(b.state==='hurt'){
        if(b.stateTime>=0.9){b.state='patrol';b.stateTime=0;b.shield=true;b.attackCount=0;}
      }else if(b.state==='vulnerable'){
        b.shield=false;b.vx=0;
        if(b.stateTime>=6.0){b.state='patrol';b.stateTime=0;b.shield=true;b.attackCount=0;this._note(b.name+' 重新升起护盾！');}
      }else if(b.state==='patrol'){
        const dir=focus?(Math.sign(focus.x-b.x)||b.face):b.face;
        b.face=dir;
        const spd=(b.kind==='plow'?105:72)+(b.phase-1)*18;
        if(focus&&Math.abs(focus.x-b.x)>95)b.vx=dir*spd;
        else b.vx=0;
        b.x=clamp(b.x+b.vx*dt,b.minX,b.maxX);
        if(b.stateTime>=1.6){
          b.vx=0;b.stateTime=0;
          if(b.attackCount>=2){
            b.state='vulnerable';b.shield=false;b.attackCount=0;
            this._note(b.name+' 核心过热暴露！快按 J 进攻或接力飞撞！');
          }else{
            if(b.kind==='mech'){
              b.attackKind=(b.attackCount%2===0)?'beam':'shock';
            }else{
              if(b.phase===1)b.attackKind='charge';
              else if(b.phase===2)b.attackKind=(b.attackCount%2===0)?'charge':'bombs';
              else b.attackKind=['charge','bombs','shock'][b.attackCount%3];
            }
            b.state='telegraph';
            this._sfx('bossWarn');
          }
        }
      }else if(b.state==='telegraph'){
        b.vx=0;
        const warnDur=b.attackKind==='charge'?1.3:b.attackKind==='bombs'?1.25:1.15;
        if(b.stateTime>=warnDur){
          b.state='attack';b.stateTime=0;b.hazards=[];
          if(b.attackKind==='beam'){
            b.hazards.push({kind:'beam',x:b.x+b.face*360,y:b.y-36,w:700,h:28,dir:b.face,life:1.1,maxLife:1.1});
          }else if(b.attackKind==='shock'){
            const sSpd=265+(b.phase-1)*42;
            b.hazards.push({kind:'shock',x:b.x-42,y:b.y,w:36,h:24,vx:-sSpd,life:2.3,maxLife:2.3});
            b.hazards.push({kind:'shock',x:b.x+42,y:b.y,w:36,h:24,vx:sSpd,life:2.3,maxLife:2.3});
          }else if(b.attackKind==='charge'){
            const cDir=focus?(Math.sign(focus.x-b.x)||b.face):b.face;
            b.face=cDir;b.vx=cDir*(430+(b.phase-1)*45);
          }else if(b.attackKind==='bombs'){
            const xs=[b.x-280,b.x-30,b.x+250].map(v=>clamp(v,260,1540));
            for(let i=0;i<xs.length;i++){
              b.hazards.push({kind:'bomb',x:xs[i]+(b.phase>2?(i-1)*45:0),y:b.y,w:66,h:34,warn:.95,life:1.35,maxLife:1.35});
            }
          }
        }
      }else if(b.state==='attack'){
        if(b.attackKind==='charge'){
          b.x+=b.vx*dt;
          if(b.x<=b.minX||b.x>=b.maxX){
            b.x=clamp(b.x,b.minX,b.maxX);b.vx=0;
            b.state='vulnerable';b.stateTime=0;b.shield=false;b.attackCount=0;
            this._fx('hit',b.x,b.y-40,-1,-b.face,.5);this._sfx('bossBreak');
            this._note(b.name+' 撞边过热破盾！趁现在进攻核心！');
            return;
          }
          if(b.stateTime>=2.2){b.vx=0;b.state='patrol';b.stateTime=0;b.attackCount++;}
        }else{
          const maxDur=b.attackKind==='beam'?1.2:b.attackKind==='bombs'?1.55:2.0;
          if(b.stateTime>=maxDur){b.state='patrol';b.stateTime=0;b.attackCount++;}
        }
      }
      // Advance Boss hazards deterministically.
      for(let i=b.hazards.length-1;i>=0;i--){
        const hz=b.hazards[i];
        hz.life-=dt;
        if(hz.kind==='shock')hz.x+=hz.vx*dt;
        if(hz.kind==='bomb'&&hz.warn>0)hz.warn=Math.max(0,hz.warn-dt);
        if(hz.life<=0)b.hazards.splice(i,1);
      }
      // Collisions with cats (skip parked/dueling cats).
      for(const c of this.cats){
        if(c.parked||c.hp<=0)continue;
        const overlapBoss=Math.abs(c.x-b.x)<(b.w*.48+18)&&Math.abs((c.y-22)-(b.y-b.h*.5))<(b.h*.52+20);
        if(overlapBoss){
          if(c.flight>0){this._hitBoss(c,true);continue;}
          if(b.state==='attack'&&b.attackKind==='charge')this._hurt(c,Math.sign(c.x-b.x)||b.face,'boss');
        }
        for(const hz of b.hazards){
          if(hz.kind==='bomb'&&hz.warn>0)continue;
          const hit=hz.kind==='beam'
            ?Math.abs(c.x-hz.x)<hz.w*.5&&Math.abs((c.y-20)-hz.y)<hz.h*.5+16
            :Math.abs(c.x-hz.x)<hz.w*.5+12&&Math.abs(c.y-hz.y)<hz.h+12;
          if(hit)this._hurt(c,Math.sign(c.x-hz.x)||1,'boss');
        }
      }
    }
    _inRange(c,o){
      if(o===c||o.parked||c.parked||o.hp===0)return false;
      const delta=(o.x-c.x)*c.face,range=RANGE[c.id]+(c.id===0?22*c.charge/.48:0);
      return Math.abs(o.y-c.y)<(c.id===2?104:84)&&(c.id===2?Math.abs(delta)<=range:delta>=-6&&delta<=range);
    }
    _ready(c,o){const d=Math.sign(o.x-c.x)||c.face;return o.mode==='brace'&&o.face===-d&&o.stun<=0&&!o.hang;}
    _launch(c,o,isAir=false) {
      const dir=Math.sign(o.x-c.x)||c.face;
      let speed=[467+45*c.charge/.48,420,441][c.id];
      if(c.id===2&&Math.floor(this.time/.56)%3===1)speed+=19;
      if(c.id===2&&this.chip.carrier===2)speed+=14;
      return {vx:dir*speed,vy:isAir?-445:[-506,-465,-485][c.id],isAir};
    }
    _strike(c) {
      c.attackTime=c.id===2?.36:.28;
      c.cooldown=c.id===1&&this.chip.carrier===1?.42:[.48,.5,.69][c.id];
      c.hang=null;
      this.stats.perCat[c.id].attacks++;
      if(c.id===2&&Math.floor(this.time/.56)%3===1){
        this.stats.perfectBeats++;
        this._sfx('perfectBeat');
        this._fx('perfectBeat',c.x,c.y-16,2,c.face,.48);
      }
      this._fx(['swipe','slide','pulse'][c.id],c.x,c.y-17,c.id,c.face,c.attackTime);this._sfx(['swipe','slide','pulse'][c.id]);
      if(c.id===1){
        const onIce=c.grounded&&this._floor(c.x,c.y)?.surface==='ice';
        c.slide=.42;c.vx=c.face*(onIce?485:410);
        if(onIce)this._sfx('ice');
      }
      const strike={recoil:0};
      for(const o of this.cats){
        if(!this._inRange(c,o))continue;
        const dir=Math.sign(o.x-c.x)||c.face;
        if(this._ready(c,o)) {
          const isAir=!o.grounded||o.flight>0;
          const v=this._launch(c,o,isAir);
          Object.assign(o,{vx:v.vx,vy:v.vy,mode:'wait',grounded:false,flight:isAir?1.05:1.12,hang:null,stun:0,slide:0,coyote:0});
          o.relayChain=isAir?Math.max(1,o.relayChain)+1:1;
          this.stats.relays++;
          if(isAir)this.stats.airRelays++;
          this.stats.maxRelayChain=Math.max(this.stats.maxRelayChain,o.relayChain);
          this.stats.maxLaunchSpeed=Math.max(this.stats.maxLaunchSpeed,Math.round(Math.hypot(v.vx,v.vy)));
          this.stats.perCat[c.id].relaysGiven++;this.stats.perCat[o.id].relaysReceived++;
          c.emote={kind:'happy',life:1.0};o.emote={kind:'spark',life:1.2};
          if(isAir){
            this._fx('airRelay',o.x,o.y-22,o.id,dir,.62);this._sfx('airRelay');
            this._note('空中二段接力 · '+o.name+' 腾空！');
            this._say(c.id,o.relayChain>=2?'空中接住！漂亮连击！':'空中借力送出！',2,'',2.4);
          }else{
            this._fx('relay',o.x,o.y-22,o.id,dir,.55);this._sfx('relay');
            this._note('接力成功 · '+o.name+' 起跳！');
          }
        }else this._hurt(o,dir,'friendly',c,strike);
      }
      if(c.id===0&&this.chip.carrier===-1){
        const cd=(this.chip.x-c.x)*c.face;
        if(Math.abs(this.chip.y-(c.y-18))<60&&cd>=-12&&cd<=RANGE[0]+24){
          Object.assign(this.chip,{vx:c.face*270,vy:-255,tossed:true,thrower:c.id,throwLock:.14});
          this._fx('toss',this.chip.x,this.chip.y,0,c.face,.35);this._sfx('toss');
        }
      }
      for(const b of this.crates){
        const d=(b.x-c.x)*c.face;
        if(Math.abs(b.y-c.y)<65&&(c.id===2?Math.abs(d)<=150:d>=-12&&d<=RANGE[c.id]+18)){
          b.vx=(Math.sign(b.x-c.x)||c.face)*[330,256,302][c.id];this._fx('hit',b.x,b.y-10,c.id,Math.sign(b.vx));
        }
      }
      if(this.boss&&this.boss.state!=='defeated'){
        const d=(this.boss.x-c.x)*c.face;
        const reach=RANGE[c.id]+this.boss.w*.46+(c.id===0?22*c.charge/.48:0);
        if(Math.abs(this.boss.y-c.y)<110&&(c.id===2?Math.abs(d)<=reach:d>=-20&&d<=reach)){
          this._hitBoss(c,false);
        }
      }
      // Resolve every target from the same origin before recoil can return a downed cat to safety.
      if(strike.recoil&&c.hp>0){
        this._applyDamage(c,strike.recoil,'recoil');
        this._note(c.name+' 触发对决保护，反扣一心。');
      }
      this._cancelCharge(c);this._hud();
    }
    _hurt(c,d,cause,source,strike) {
      if(c.parked||c.hp<=0||c.invuln>0)return;
      if(cause==='friendly'&&source&&this.reflectFriendly?.(source.id,c.id)){
        if(!strike.recoil)strike.recoil=-d;
        return;
      }
      this._applyDamage(c,d,cause,source?.id??-1);
    }
    _applyDamage(c,d,cause,sourceId=-1) {
      c.hp--;this.damage++;this._cancelCharge(c);
      const resumeFollowing=cause==='scanner'&&c.mode==='follow';
      Object.assign(c,{invuln:1.1,stun:.28,flight:0,slide:0,dash:0,mode:resumeFollowing?'follow':'wait',hang:null,relayChain:0});
      c.vx=d*215;c.vy=-168;c.grounded=false;c.emote={kind:'dizzy',life:cause==='recoil'?1.0:.9};
      this._fx('hit',c.x,c.y-23,c.id,d);this._sfx('hit');
      if(cause==='friendly'){
        this.stats.friendlyHits++;
        if(sourceId>=0&&this.stats.perCat[sourceId])this.stats.perCat[sourceId].friendlyHitsDealt++;
        if(c.hp>0)this._say(c.id,'按 K 接招啊喂！不是让你真打！',2,'ff-'+c.id,2.5);
      }else if(cause==='recoil'){
        this.stats.perCat[c.id].recoils++;
      }
      if(c.hp===0){
        c.naturalDown=cause!=='friendly'&&cause!=='recoil';c.state='down';c.vx=0;c.vy=0;c.grounded=true;c.x=c.safe.x;c.y=c.safe.y;
        if(this.chip.carrier===c.id){this.chip={carrier:-1,x:c.x,y:c.y,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...c.safe}};}
        this._note(c.name+' 倒下了，切换同伴靠近并按住 E 救援。');
      }else if(cause==='friendly')this._note(c.name+' 被误伤。面向出招者按 K 可以借力。');
    }
    _fall(c) {
      c.invuln=0;this._hurt(c,0,'fall');
      this.stats.falls++;this.stats.perCat[c.id].falls++;
      Object.assign(c,{x:c.safe.x,y:c.safe.y,vx:0,vy:0,stun:0,grounded:true,flight:0,slide:0,dash:0,hang:null,returnGrace:.55,relayChain:0});
      c.invuln=1.15;this._fx('splash',c.x,c.y,c.id);
      if(this.chip.carrier===c.id){this.chip={carrier:-1,x:c.x,y:c.y,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...c.safe}};this._note('落水掉落了芯片，靠近发光处按 E 拾起。');}
    }
    _ai(c,dt) {
      if(c.mode!=='follow'||c.hp<=0||c.flight>0)return 0;
      const lead=this.current;if(lead.hp<=0)return 0;
      let target=lead.x-lead.face*(31+24*(c.id===((this.active+1)%3)?0:1));
      if(this._onExit(lead))target=this.level.exit.x+47+51*c.id;
      if(c.y>lead.y+55){
        const open=this.level.ladders.filter(l=>(!l.gate||this.gates[l.gate])&&Math.abs(l.y-c.y)<26&&l.topY<c.y-30);
        const direct=open.filter(l=>Math.abs(l.topY-lead.y)<35);
        const pool=direct.length?direct:(this.gates.bridge?open.filter(l=>l.topY>=lead.y-35):open.filter(l=>this._floor(c.x,c.y)?.kind==='net'||l.topY>=lead.y-35));
        const next=pool.sort((a,b)=>Math.abs(c.x-a.x)-Math.abs(c.x-b.x))[0];
        if(next){target=next.x;if(c.grounded&&Math.abs(c.x-target)<16){this._ladder(c,next);return 0;}}
      }
      if(c.grounded&&c.y+55<lead.y&&this.gates.bridge&&this._floor(c.x,c.y)?.kind==='ledge'){
        target=this.level.platforms.find(p=>p.kind==='ledge').x-38;
      }
      const dx=target-c.x;if(Math.abs(dx)<8)return 0;
      const dir=Math.sign(dx);
      if(c.grounded&&!this._floor(c.x+dir*17,c.y)) {
        // After opening the gate, the canopy is directly above safe walkable deck.
        const safeDrop=this.gates.bridge&&this._floor(c.x,c.y)?.kind==='ledge'&&this.platforms.some(p=>p.y>c.y&&p.y-c.y<110&&c.x+dir*22>=p.x&&c.x+dir*22<=p.x+p.w);
        if(!safeDrop)return 0;
      }
      if(c.grounded&&this.hazards.some(h=>h.active&&Math.abs(c.y-h.y)<45&&Math.abs(c.x+dir*18-h.x)<h.w/2&&Math.abs(c.x-h.x)>h.w/2))return 0;
      return dir;
    }
    _move(c,dt,held,controlled=c.id===this.active) {
      if(c.hp<=0){c.state='down';return;}
      c.invuln=Math.max(0,c.invuln-dt);c.cooldown=Math.max(0,c.cooldown-dt);
      c.stun=Math.max(0,c.stun-dt);c.attackTime=Math.max(0,c.attackTime-dt);c.slide=Math.max(0,c.slide-dt);
      c.dash=Math.max(0,c.dash-dt);c.dashCooldown=Math.max(0,c.dashCooldown-dt);
      c.flight=Math.max(0,c.flight-dt);c.jumpBuffer=Math.max(0,c.jumpBuffer-dt);
      c.squash=Math.max(0,(c.squash||0)-dt*6);
      if(c.emote){c.emote.life-=dt;if(c.emote.life<=0)c.emote=null;}
      c.coyote=c.grounded?.11:Math.max(0,c.coyote-dt);
      let dir=controlled?(Number(!!held.right)-Number(!!held.left)):this._ai(c,dt);
      if(c.returnGrace>0){
        c.returnGrace=dir?Math.max(0,c.returnGrace-dt):0;
        if(c.returnGrace>0)dir=0;
      }
      if(c.charging){
        c.charge=Math.min(.48,c.charge+dt);
        if(!controlled||!held.attack||c.charge>=.48)this._strike(c);
      }
      if(c.hang){
        if(!controlled||held.up||held.jump){this._climb(c);}
        else if(held.down){c.hang=null;c.x-=c.face*24;c.grounded=false;c.vy=60;}
        else {c.state='hang';return;}
      }
      const onIce=c.grounded&&this._floor(c.x,c.y)?.surface==='ice';
      if(c.mode==='brace'&&c.grounded){c.vx=0;c.jumpBuffer=0;}
      else if(c.stun<=0&&c.slide<=0&&c.dash<=0){
        if(c.flight>0){
          if(controlled&&dir)c.vx=clamp(c.vx+dir*95*dt,-550,550);
        }else{
          if(dir)c.face=dir;
          c.vx=approach(c.vx,dir*WALK[c.id]*(c.charging?.42:1),dt*(c.grounded?(onIce?520:1950):1060));
        }
      }
      if(c.jumpBuffer>0&&c.coyote>0&&c.mode!=='brace'&&c.stun<=0){
        if(c.dash>0){c.dash=0;c.vx=clamp(c.vx,-WALK[c.id],WALK[c.id]);}
        const pad=c.grounded&&this.giftPads.find(g=>Math.abs(c.x-g.x)<=g.w*.5+8&&Math.abs(c.y-g.y)<=8);
        c.vy=pad?-565:-JUMP;
        c.grounded=false;c.coyote=0;c.jumpBuffer=0;c.y-=1;
        if(pad){
          c.flight=.85;pad.bounceAnim=.35;
          this._sfx('bell');this._fx('bell',pad.x,pad.y-12,c.id,c.face,.42);
        }else{
          this._sfx('jump');this._fx('land',c.x,c.y,c.id,c.face,.18);
        }
      }
      const oldX=c.x,oldY=c.y,oldGrounded=c.grounded;
      if(c.dash>0&&(!c.grounded||!this._floor(c.x+c.face*9,c.y))){
        c.dash=0;c.vx=clamp(c.vx,-WALK[c.id],WALK[c.id]);
      }
      c.x=clamp(c.x+c.vx*dt,16,this.level.width-16);
      if(this.gustState?.phase==='blow'&&c.mode!=='brace'&&!c.parked&&c.hp>0){
        c.x=clamp(c.x+this.gustState.force*0.28*dt,16,this.level.width-16);
      }
      if(c.dash>0)for(const b of this.crates){
        if(Math.abs(c.y-b.y)<15&&(b.x-c.x)*c.face>=0&&(b.x-c.x)*c.face<b.w/2+19){
          b.vx=c.face*Math.max(Math.abs(b.vx),85);
        }
      }
      for(const wall of this._walls()){
        if(wall.blockGate&&this.gates[wall.blockGate])continue;
        if(!wall.blockGate&&this.gates.bridge)continue;
        if(c.y>wall.y+16&&c.y<=wall.y+wall.h+44){
          const inside=c.x>wall.x-11&&c.x<wall.x+wall.w+11;
          const canCrawl=wall.kind==='grille'&&c.id===1&&(c.slide>0||c.tunnelPass)&&c.y>=wall.y+wall.h+3;
          if(inside&&canCrawl)c.tunnelPass=true;
          else if(inside){c.x=oldX<=wall.x?wall.x-12:oldX>=wall.x+wall.w?wall.x+wall.w+12:oldX;c.vx=0;}
          if(!inside)c.tunnelPass=false;
        }else if(c.tunnelPass&&wall.kind==='grille')c.tunnelPass=false;
      }
      if(!this._walls().length)c.tunnelPass=false;
      c.vy=Math.min(790,c.vy+GRAVITY*dt);
      const oldVy=c.vy;
      c.y+=c.vy*dt;c.grounded=false;
      if(c.vy>=0){
        const possible=this.platforms.filter(p=>c.x>=p.x-2&&c.x<=p.x+p.w+2&&oldY<=p.y+2&&c.y>=p.y).sort((a,b)=>a.y-b.y);
        const p=possible[0];
        if(p){
          const pad=!oldGrounded&&oldVy>40&&c.stun<=0&&this.giftPads.find(g=>Math.abs(c.x-g.x)<=g.w*.5+8&&Math.abs(p.y-g.y)<=8);
          if(pad){
            c.y=p.y-1;c.vy=-565;c.grounded=false;c.flight=.85;c.relayChain=0;pad.bounceAnim=.35;
            this._sfx('bell');this._fx('bell',pad.x,pad.y-12,c.id,c.face,.42);
          }else{
            c.y=p.y;c.vy=0;c.grounded=true;c.relayChain=0;
            if(!oldGrounded){c.squash=1;this._fx('land',c.x,c.y,c.id,c.face,.25);if(controlled||c.flight>0)this._sfx('land');}
            c.flight=0;
            if(p.kind!=='net'&&p.kind!=='mover'&&p.w>=44&&c.x>=p.x+14&&c.x<=p.x+p.w-14&&!this.hazards.some(h=>Math.abs(c.x-h.x)<h.w/2+21&&Math.abs(c.y-h.y)<20)){
              c.safe={x:c.x,y:c.y};
            }
          }
        }
      }
      if(!c.grounded&&c.id===1&&c.vy>=-85&&c.stun<=0&&!held.down){
        const ledge=this.platforms.find(p=>p.kind==='ledge'&&Math.abs(c.y-p.y)<49&&(Math.abs(c.x-p.x)<17||Math.abs(c.x-(p.x+p.w))<17));
        if(ledge){c.hang=ledge;c.flight=0;c.relayChain=0;c.x=c.x<ledge.x+ledge.w/2?ledge.x-6:ledge.x+ledge.w+6;c.y=ledge.y+27;c.vx=0;c.vy=0;this._sfx('grab');}
      }
      if(c.y>this.level.height+46)this._fall(c);
      c.state=c.hp===0?'down':c.hang?'hang':c.stun>0?'hurt':c.attackTime>0||c.charging?'attack':c.mode==='brace'&&c.grounded?'brace':!c.grounded?'jump':Math.abs(c.vx)>16?'run':'idle';
      if(this.isTutorial&&controlled){
        if(Math.abs(c.vx)>20||held.left||held.right)this.tutFlags.moved=true;
        if(!c.grounded&&c.vy<-100)this.tutFlags.jumped=true;
      }
      if(oldX!==c.x&&this.level.reservation&&!this.reservation&&this.chip.carrier===c.id&&c.stun>0&&oldX<this.level.reservation.x&&c.x>=this.level.reservation.x){
        this.reservation=true;this._sfx('gate');this._note('芯片擦线检票！末班车将额外停靠 9 秒。');
      }
    }
    _world(dt,held,controls){
      this.time+=dt;this.holdLock=Math.max(0,this.holdLock-dt);
      if(this.banter){this.banter.life-=dt;if(this.banter.life<=0)this.banter=null;}
      for(const g of this.giftPads)if(g.bounceAnim>0)g.bounceAnim=Math.max(0,g.bounceAnim-dt);
      for(const sw of this.switches)if(sw.cooldown>0){sw.cooldown=Math.max(0,sw.cooldown-dt);if(sw.cooldown===0&&sw.kind==='bossSwitch')sw.on=false;}
      // Advance deterministic moving platforms and carry grounded cats & crates.
      for(const m of this.movers){
        const prevX=m.x,prevY=m.y;
        const u=0.5-0.5*Math.cos(2*Math.PI*(this.time/(m.period||5)+(m.phase||0)));
        m.x=m.originX+(m.dx||0)*u;
        m.y=m.originY+(m.dy||0)*u;
        const mdx=m.x-prevX,mdy=m.y-prevY;
        m.vx=dt>0?mdx/dt:0;m.vy=dt>0?mdy/dt:0;
        for(const c of this.cats){
          if(!c.parked&&c.hp>0&&c.grounded&&c.x>=prevX-4&&c.x<=prevX+m.w+4&&Math.abs(c.y-prevY)<=6){
            c.x=clamp(c.x+mdx,16,this.level.width-16);c.y+=mdy;
          }
        }
        for(const b of this.crates){
          if(b.x>=prevX-4&&b.x<=prevX+m.w+4&&Math.abs(b.y-prevY)<=6){b.x+=mdx;b.y+=mdy;}
        }
      }
      // Compute periodic blizzard gusts.
      const gSpec=this.level.gusts;
      if(gSpec&&(!gSpec.bossPhaseMin||(this.boss&&this.boss.phase>=gSpec.bossPhaseMin&&this.boss.state!=='defeated'))){
        const gp=(this.time%gSpec.period)/gSpec.period;
        const gPhase=gp>=gSpec.activeStart&&gp<gSpec.activeEnd?'blow':gp>=gSpec.warnStart&&gp<gSpec.activeStart?'warn':'calm';
        this.gustState={phase:gPhase,force:gPhase==='blow'?gSpec.force:0,ratio:gp};
      }else if(this.gustState){
        this.gustState={phase:'calm',force:0,ratio:0};
      }
      if(this.stats.perCat[this.active]&&this.cats[this.active]?.hp>0)this.stats.perCat[this.active].activeTime+=dt;
      for(const h of this.hazards){
        const phase=(this.time%h.period)/h.period;h.phase=phase;h.active=phase>=.68&&phase<.88;
        h.x=h.origin+h.travel*(.5-.5*Math.cos(2*Math.PI*phase));
      }
      for(const c of this.cats){
        if(c.parked)continue;
        if(controls)this._move(c,dt,controls.get(c.id)||{},controls.has(c.id));
        else this._move(c,dt,held);
      }
      for(const c of this.cats){
        if(c.parked||c.hp<=0)continue;
        for(const item of this.collectibles){
          if(item.taken)continue;
          if(Math.abs(c.x-item.x)<=28&&Math.abs((c.y-24)-item.y)<=34){
            item.taken=true;this.stats.collectibles++;c.emote={kind:'spark',life:1.2};
            this._fx('treat',item.x,item.y,c.id,1,.75);this._sfx('bell');
            this._note('收集到雪夜彩蛋：'+item.label+'（'+this.stats.collectibles+'/'+this.stats.collectiblesTotal+'）');
            this._say(c.id,'藏着一根烤鱼干糖！',2,'gift-'+item.id,2.4);
          }
        }
      }
      for(const b of this.crates){
        const crateFloor=this.platforms.find(p=>b.x>=p.x&&b.x<=p.x+p.w&&Math.abs(b.y-p.y)<=6);
        const friction=crateFloor?.surface==='ice'?.95:2.55;
        b.x=clamp(b.x+b.vx*dt,b.w/2,this.level.width-b.w/2);b.vx*=Math.exp(-dt*friction);
        // Emergency loads ride captive rails or explicit min/max bounds so a box cannot be lost.
        if(Number.isFinite(b.minX)&&Number.isFinite(b.maxX))b.x=clamp(b.x,b.minX,b.maxX);
        else if(this.roomIndex===2)b.x=b.home<700?clamp(b.x,393,555):clamp(b.x,885,1064);
        else if(this.roomIndex<=0)b.x=clamp(b.x,25,390);
        if(Math.abs(b.vx)<1)b.vx=0;
      }
      for(const cp of this.checkpoints){
        if(cp.active)continue;
        if(this.cats.some(c=>!c.parked&&c.hp>0&&Math.abs(c.x-cp.x)<42&&Math.abs(c.y-cp.y)<48)){
          cp.active=true;this.checkpointId=cp.id;
          for(const c of this.cats)c.safe={x:cp.x,y:cp.y};
          this._sfx('checkpoint');this._fx('gate',cp.x,cp.y-24,-1,1,.65);
          this._note('已点亮检查点：'+cp.label+'！');
        }
      }
      this._tickBoss(dt);
      for(const h of this.hazards)if(h.active)for(const c of this.cats){
        if(c.hp>0&&Math.abs(c.x-h.x)<h.w/2&&Math.abs(c.y-h.y)<48)this._hurt(c,Math.sign(c.x-h.x)||1,'scanner');
      }
      for(const p of this.plates){
        p.pressed=(p.auxiliary?this.crates:this.cats.filter(c=>!c.parked&&c.hp>0&&c.grounded)).some(o=>o.x>=p.x&&o.x<=p.x+p.w&&Math.abs(o.y-p.y)<9);
      }
      if(!this.gates.bridge){
        if(this.roomIndex<=0&&this.plates[0]?.pressed){this.route='signal';this._open(this.isTutorial?'教学桥已落下！带齐三只猫去领右侧圣诞猫条。':'信号踏板接通！断桥已落下，全员可以通过。');}
        if(this.roomIndex===2){
          const [l,r,al,ar]=this.plates;
          if((l.pressed||al.pressed)&&(r.pressed||ar.pressed)){
            this.route=(l.pressed&&r.pressed)?'duet':'weights';this._open(this.route==='duet'?'双拍接力成功！登车桥已锁定。':'配重锁住道岔！登车桥已开启。');
          }
        }
        const twinPlates=this.plates.filter(p=>p.group==='twin');
        if(twinPlates.length>=2&&twinPlates.every(p=>p.pressed)){
          const target=twinPlates[0].opens||'bridge';
          this.route='twin';
          if(target==='bridge')this._open('双钟铃板共鸣！终桥已锁定！');
          else this._openGate(target,'双板联动完成！通道已开启。');
        }
        for(const p of this.plates){
          if(!p.group&&p.opens&&p.pressed){
            this.route=p.id;
            if(p.opens==='bridge')this._open(p.label+'已压实！前方桥梁解锁。');
            else this._openGate(p.opens,p.label+'已触发！');
          }
        }
      }
      const helpers = controls
        ? this.cats.filter(c=>!c.parked && c.hp>0 && controls.get(c.id)?.interact)
        : held.interact && this.current.hp>0 ? [this.current] : [];
      const aided = new Set();
      this.reviveTarget=-1;
      for(const c of helpers){
        const target=this._reviveNear(c);
        if(!target || aided.has(target.id))continue;
        aided.add(target.id);
        this.reviveTarget=target.id;target.reviveProgress+=dt;
        if(target.reviveProgress>=.55){
          target.hp=1;target.invuln=1.8;target.mode='follow';target.explicitFollow=true;target.reviveProgress=0;target.state='idle';
          this.stats.perCat[c.id].rescuesGiven++;target.emote={kind:'happy',life:1.2};
          if(target.naturalDown){this.rescues=1;target.naturalDown=false;}
          this._sfx('rescue');this._fx('rescue',target.x,target.y-22,target.id);this._note(target.name+' 站起来了。');
        }
      }
      for(const c of this.cats)if(!aided.has(c.id))c.reviveProgress=0;
      if(this.chip.carrier>=0){
        const c=this.cats[this.chip.carrier];
        this.chip.x=c.x;this.chip.y=c.y-26;this.chip.ownerSafe={...c.safe};
      }else if(this.chip.tossed){
        this.chip.throwLock=Math.max(0,(this.chip.throwLock||0)-dt);
        const oldChipY=this.chip.y;
        this.chip.x=clamp(this.chip.x+this.chip.vx*dt,16,this.level.width-16);
        const wall=this.level.wall;
        if(wall&&!this.gates.bridge&&this.chip.y>wall.y&&this.chip.y<=wall.y+wall.h+32&&this.chip.x>wall.x-6&&this.chip.x<wall.x+wall.w+6){
          this.chip.vx=-this.chip.vx*.35;
          this.chip.x=this.chip.x<wall.x+wall.w/2?wall.x-7:wall.x+wall.w+7;
        }
        this.chip.vy=Math.min(720,this.chip.vy+GRAVITY*dt);
        this.chip.y+=this.chip.vy*dt;
        if(this.chip.vy>=0){
          const p=this.platforms.filter(pl=>this.chip.x>=pl.x-2&&this.chip.x<=pl.x+pl.w+2&&oldChipY<=pl.y+4&&this.chip.y>=pl.y).sort((a,b)=>a.y-b.y)[0];
          if(p){
            this.chip.y=p.y;this.chip.vy=0;this.chip.vx*=Math.exp(-dt*12);
            if(Math.abs(this.chip.vx)<8){this.chip.vx=0;this.chip.tossed=false;}
          }
        }
        const catcher=this.cats.find(o=>!o.parked&&o.hp>0&&(o.id!==this.chip.thrower||this.chip.throwLock<=0)&&Math.abs(o.x-this.chip.x)<=26&&Math.abs((o.y-18)-this.chip.y)<=32);
        if(catcher){
          this.chip={carrier:catcher.id,x:catcher.x,y:catcher.y-26,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...catcher.safe}};
          catcher.emote={kind:'spark',life:.9};this._fx('chip',catcher.x,catcher.y-36,catcher.id);this._sfx('chip');
          this._note(catcher.name+' 接住了芯片！');
        }else if(this.chip.y>this.level.height+36){
          const safe=this.chip.ownerSafe||this.cats[0].safe;
          this.chip={carrier:-1,x:safe.x,y:safe.y,vx:0,vy:0,tossed:false,thrower:-1,throwLock:0,ownerSafe:{...safe}};
          this._fx('splash',safe.x,safe.y,-1);this._note('芯片被风雪吹回安全平台。');
        }
      }
      if(this.level.firstTrainSeconds){
        this.trainLeft=Math.max(0,this.level.firstTrainSeconds+this.trainBonus-this.time);
        if(this.firstTrain&&this.trainLeft<=15&&this.trainLeft>0)this._say(2,'铃声催了，全员冲刺！',1,'train15',2.8);
        if(this.trainLeft===0&&this.firstTrain){this.firstTrain=false;this._note('首班已离站。下一班等你们到齐，登车桥继续开放。');this._sfx('depart');}
      }
      this.effects.forEach(e=>e.life-=dt);this.effects=this.effects.filter(e=>e.life>0);
      this._syncTutorial();
      if(this.cats.every(c=>c.hp===0)){
        this.failTime+=dt;
        if(this.failTime>.8){const lost=this.damage;this._restoreAtCheckpoint(lost);}
      }
    }
    step(dt,held={}) {
      this._held=held;
      if(this.cleared||!Number.isFinite(dt)||dt<=0)return;
      // The host can provide buttons as held inputs, one-shot actions, or both.
      for(const key of ['jump','attack','interact','dash'])if(held[key]&&!this.previous[key])this.action(key,key==='interact'?held:undefined);
      this.previous={jump:!!held.jump,attack:!!held.attack,interact:!!held.interact,dash:!!held.dash};
      if(this.cleared)return;
      const available=Math.min(dt,.12),parts=Math.ceil(available/(1/120));
      for(let k=0;k<parts;k++)this._world(available/parts,held);
      this._hud();
    }
    _hud() {
      const c=this.current;
      this.exitCount=this.cats.filter(o=>this._onExit(o)).length;
      this.goalText=this.gates.bridge?'带齐三只猫和芯片，到右侧出口按 E。':this.level.objective;
      this.prompt='';
      if(c.hp===0)this.prompt='切换可行动的猫，靠近倒地同伴按住 E 救援';
      else if(this._reviveNear(c))this.prompt='按住 E 扶起同伴';
      else if(this._pickupNear(c))this.prompt='E 拾起芯片';
      else if(this._catchable(c))this.prompt='E 伸爪拉上同伴';
      else if(c.hang)this.prompt='空格 攀上白檐 · ↓ 松爪';
      else if(!this.gates.bridge&&this.switches.some(s=>near(c,s,61,38)))this.prompt='E 拉动手闸';
      else if(this._onExit(c))this.prompt=this.exitCount===3&&this.gates.bridge?(this.isTutorial?'E 领圣诞猫条 · 正式启程':'E 领圣诞猫条 · 全员出发'):'全员集合 '+this.exitCount+'/3';
      else if(this._stair(c)||(!this.gates.bridge&&this._stairDown(c)))this.prompt='E 攀梯';
      else if(c.mode==='brace')this.prompt='接招就绪 · K 解除';
      else if(this.chip.carrier===c.id&&this.cats.some(o=>o!==c&&!o.parked&&o.hp>0&&o.grounded&&near(c,o,68,32)))this.prompt='E 将芯片交给同伴';
      if(this.boss&&this.boss.state!=='defeated'){
        this.goalText=this.boss.shield
          ?('Boss 护盾中（'+this.boss.hp+'/'+this.boss.maxHp+' 核）：拉高台阀门或用接力飞猫撞击破盾！')
          :('Boss 过热暴露（'+this.boss.hp+'/'+this.boss.maxHp+' 核）：趁现在按 J 进攻或接力飞撞！');
      }
      if(this.roomIndex===2&&!this.gates.bridge&&c.y>460)this.goalText='将下层两只配重推上黄铜轨，或从梯子返回双月台。';
      if(this.isTutorial){
        const goals=[
          '步骤 1/5：用 ← → 移动并按 空格 跳一下热身',
          '步骤 2/5：按 3 切换到戴驯鹿角红耳机的 Boss',
          '步骤 3/5：面朝左侧按 K，让 Boss 站稳准备接招',
          '步骤 4/5：按 1 切回 Goldie，站到 Boss 左侧按 J 送它过桥',
          '步骤 5/5：带齐三只猫与芯片，到右侧出口按 E 领圣诞猫条',
          '教学完成！圣诞猫条到手，准备进入正式站台'
        ];
        this.goalText=goals[this.tutorialStep]||this.level.objective;
      }
      this.trajectory=[];this.risk=[];
      for(const o of this.cats){
        if(!this._inRange(c,o))continue;
        if(!this._ready(c,o)){this.risk.push(o.id);continue;}
        const v=this._launch(c,o,!o.grounded||o.flight>0);
        for(let k=1;k<=12;k++){const t=k*.054;this.trajectory.push({x:o.x+t*v.vx,y:o.y-18+t*v.vy+.5*GRAVITY*t*t,cat:o.id});}
      }
    }
  }
  const TOSS_G = 920;
  const TOSS_WINDS = [-0.35, 0.55, -0.75, 0.40, -0.55];
  const TOSS_CATS = [
    { speedMin: 420, speedSpan: 510, gravityScale: 1.0, windFactor: 0.55, chimneyBonus: 25, hitPad: 4 },
    { speedMin: 500, speedSpan: 580, gravityScale: 0.85, windFactor: 0.85, chimneyBonus: 0, hitPad: 10 },
    { speedMin: 440, speedSpan: 500, gravityScale: 0.94, windFactor: 0.78, chimneyBonus: 0, hitPad: 5 }
  ];

  class GiftTossGame {
    constructor(opts = {}) {
      const handler = typeof opts === 'function' ? opts : (opts?.onEvent || (() => {}));
      this.onEvent = handler;
      this.width = 960;
      this.height = 540;
      this.origin = { x: 118, y: 406 };
      this.reset();
    }
    reset() {
      this.timeLeft = 60;
      this.time = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.hits = 0;
      this.shots = 0;
      this.finished = false;
      this.activeCat = 0;
      this._catCounts = [0, 0, 0];
      this.wind = TOSS_WINDS[0];
      this.windClock = 0;
      this.calmTimer = 0;
      this.aimAngle = -0.68;
      this.charge = 0;
      this.charging = false;
      this.trainBonusHit = false;
      this.parcels = [];
      this._nextId = 1;
      this.targets = [
        { id: 'chimneyA', kind: 'chimney', x: 540, y: 405, baseY: 405, w: 62, h: 46, amp: 0, speed: 0, points: 100, hitAnim: 0 },
        { id: 'chimneyB', kind: 'chimney', x: 790, y: 315, baseY: 315, w: 64, h: 48, amp: 38, speed: 1.35, points: 100, hitAnim: 0 },
        { id: 'bell', kind: 'bell', x: 665, y: 170, baseX: 665, baseY: 170, w: 46, h: 46, amp: 68, speed: 2.0, points: 180, hitAnim: 0 }
      ];
      this.train = { active: false, x: 1040, y: 448, w: 128, h: 36, vx: -175, timer: 4.0, hit: false };
      this.popups = [];
      this.effects = [];
    }
    _emit(name, payload) { this.onEvent(name, payload); }
    _sound(name) { this._emit('sound', { name }); }
    _fx(type, x, y, life = .48) {
      this.effects.push({ type, x, y, life, maxLife: life });
      if (this.effects.length > 40) this.effects.shift();
    }
    _popup(x, y, text, color = '#ffd166') {
      this.popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
      if (this.popups.length > 16) this.popups.shift();
    }
    get effectiveWind() { return this.calmTimer > 0 ? 0 : this.wind; }
    selectCat(id) {
      if (this.finished) return false;
      const n = Number(id);
      if (!Number.isInteger(n) || n < 0 || n > 2) return false;
      this.activeCat = n;
      this.charging = false;
      this.charge = 0;
      this._sound('switch');
      return true;
    }
    action(name) {
      if (this.finished) return false;
      if (name === 'throwStart') {
        if (!this.charging) { this.charging = true; this.charge = 0; }
        return true;
      }
      if (name === 'throwRelease') {
        if (!this.charging) return false;
        const p = Math.max(0.22, this.charge);
        this.charging = false;
        this.charge = 0;
        return this.throwAt(p, this.aimAngle);
      }
      if (name === 'bossBoost') {
        let parcel = null;
        for (let i = this.parcels.length - 1; i >= 0; i--) {
          const p = this.parcels[i];
          if (p.alive && !p.boosted && (p.catId === 2 || this.activeCat === 2)) { parcel = p; break; }
        }
        if (!parcel) return false;
        parcel.vx += 135;
        parcel.vy -= 140;
        parcel.boosted = true;
        this._fx('airRelay', parcel.x, parcel.y, .45);
        this._sound('perfectBeat');
        this._popup(parcel.x, parcel.y - 18, '声浪加速!', '#80e1c9');
        return true;
      }
      return false;
    }
    throwAt(power01, angleRad) {
      if (this.finished) return false;
      const p01 = clamp(Number(power01) || 0, 0.15, 1);
      const ang = clamp(Number.isFinite(angleRad) ? Number(angleRad) : this.aimAngle, -1.35, -0.15);
      const spec = TOSS_CATS[this.activeCat] || TOSS_CATS[0];
      const speed = spec.speedMin + spec.speedSpan * p01;
      this.parcels.push({
        id: this._nextId++,
        catId: this.activeCat,
        x: this.origin.x + 18,
        y: this.origin.y - 24,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        gravityScale: spec.gravityScale,
        windFactor: spec.windFactor,
        chimneyBonus: spec.chimneyBonus,
        hitPad: spec.hitPad,
        boosted: false,
        alive: true,
        rot: 0
      });
      this.shots++;
      this._catCounts[this.activeCat]++;
      this._fx('toss', this.origin.x + 18, this.origin.y - 24, .32);
      this._sound('toss');
      return true;
    }
    _awardHit(parcel, basePoints, x, y, label, sfxName = 'gate', color = '#ffd166') {
      parcel.alive = false;
      this.hits++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const mult = this.combo >= 4 ? 3 : this.combo >= 3 ? 2 : this.combo >= 2 ? 1.5 : 1;
      const boostExtra = parcel.boosted ? 40 : 0;
      const gained = Math.round(basePoints * mult) + boostExtra;
      this.score += gained;
      this._fx('treat', x, y, .52);
      this._sound(sfxName);
      this._popup(x, y - 16, `${label} +${gained}${this.combo >= 2 ? ` ×${mult}` : ''}`, color);
    }
    _stepSlice(dt, input) {
      if (this.finished) return;
      const inp = input || {};
      if (Number.isFinite(inp.aimAngle)) {
        this.aimAngle = clamp(Number(inp.aimAngle), -1.35, -0.15);
      } else {
        const aimDir = (inp.up ? -1 : 0) + (inp.down ? 1 : 0);
        if (aimDir) this.aimAngle = clamp(this.aimAngle + aimDir * dt * 1.35, -1.35, -0.15);
      }
      if (inp.charge && !this.charging) this.action('throwStart');
      else if (inp.charge === false && this.charging) this.action('throwRelease');
      if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.15);

      this.time += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.calmTimer > 0) this.calmTimer = Math.max(0, this.calmTimer - dt);
      this.windClock += dt;
      const targetWind = TOSS_WINDS[Math.floor(this.windClock / 12) % TOSS_WINDS.length];
      this.wind = approach(this.wind, targetWind, dt * 1.5);

      for (const t of this.targets) {
        if (t.hitAnim > 0) t.hitAnim = Math.max(0, t.hitAnim - dt);
        if (t.id === 'chimneyB') t.y = t.baseY + Math.sin(this.time * t.speed) * t.amp;
        if (t.id === 'bell') t.x = t.baseX + Math.sin(this.time * t.speed) * t.amp;
      }

      if (this.train.active) {
        this.train.x += this.train.vx * dt;
        if (this.train.x < -140) {
          this.train.active = false;
          this.train.hit = false;
          this.train.timer = 11.5;
        }
      } else {
        this.train.timer -= dt;
        if (this.train.timer <= 0) {
          this.train.active = true;
          this.train.hit = false;
          this.train.x = 1040;
        }
      }

      const wind = this.effectiveWind;
      for (const p of this.parcels) {
        if (!p.alive) continue;
        p.vx += wind * 145 * p.windFactor * dt;
        p.vy += TOSS_G * p.gravityScale * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += dt * 5;
        const pad = p.hitPad || 4;

        const bell = this.targets[2];
        if (Math.abs(p.x - bell.x) <= bell.w * .5 + pad && Math.abs(p.y - bell.y) <= bell.h * .5 + pad) {
          bell.hitAnim = .45;
          this.calmTimer = 3.0;
          this._awardHit(p, bell.points, bell.x, bell.y, '金铃静风', 'bell', '#80e1c9');
          continue;
        }

        if (this.train.active && !this.train.hit) {
          const tx = this.train.x + this.train.w * .5;
          const ty = this.train.y - this.train.h * .5;
          if (Math.abs(p.x - tx) <= this.train.w * .46 + pad && Math.abs(p.y - ty) <= this.train.h * .65 + pad) {
            this.train.hit = true;
            if (!this.trainBonusHit) {
              this.trainBonusHit = true;
              this.timeLeft = Math.min(60, this.timeLeft + 4);
              this._popup(tx, ty - 34, '加时 +4s!', '#80e1c9');
            }
            this._awardHit(p, 300, tx, ty, '圣诞专列', 'celebrate', '#ffd166');
            continue;
          }
        }

        let hitChimney = false;
        for (const ch of [this.targets[0], this.targets[1]]) {
          if (Math.abs(p.x - ch.x) <= ch.w * .5 + pad && Math.abs(p.y - (ch.y - ch.h * .25)) <= ch.h * .65 + pad) {
            ch.hitAnim = .38;
            this._awardHit(p, ch.points + (p.chimneyBonus || 0), ch.x, ch.y - 24, '烟囱投递', 'gate', '#ffca79');
            hitChimney = true;
            break;
          }
        }
        if (hitChimney) continue;

        if (p.y > 550 || p.x > 990 || p.x < -30) {
          p.alive = false;
          this.combo = 0;
          this._sound('land');
        }
      }
      this.parcels = this.parcels.filter(p => p.alive);
      for (const pop of this.popups) pop.life -= dt;
      this.popups = this.popups.filter(pop => pop.life > 0);
      for (const fx of this.effects) fx.life -= dt;
      this.effects = this.effects.filter(fx => fx.life > 0);

      if (this.timeLeft <= 0 && !this.finished) {
        this.finished = true;
        this.charging = false;
        this.charge = 0;
        const accuracy = this.shots > 0 ? Math.round((this.hits / this.shots) * 100) / 100 : 0;
        const catUsed = [0, 1, 2].filter(i => this._catCounts[i] > 0);
        if (!catUsed.length) catUsed.push(this.activeCat);
        this._sound('celebrate');
        this._emit('finish', {
          score: this.score,
          maxCombo: this.maxCombo,
          hits: this.hits,
          shots: this.shots,
          accuracy,
          trainBonusHit: this.trainBonusHit,
          catUsed
        });
      }
    }
    step(dt, input) {
      if (this.finished || !Number.isFinite(dt) || dt <= 0) return;
      const inp = input || {};
      const total = Math.min(dt, 120);
      const steps = Math.max(1, Math.ceil(total / (1 / 60)));
      const slice = total / steps;
      for (let i = 0; i < steps && !this.finished; i++) this._stepSlice(slice, inp);
    }
  }

  if (typeof window !== 'undefined') {
    window.RainGame=RainGame;
    window.GiftTossGame=GiftTossGame;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = { RainGame, GiftTossGame };
  }
})();
