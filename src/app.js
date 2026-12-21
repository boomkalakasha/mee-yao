(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const embedded = parent !== window;
 if (embedded) document.documentElement.classList.add('embedded');
 const home=$('home'),play=$('play'),giftSection=$('gift-toss'),dlg=$('modal'),panel=$('modal-content'),save=RainSave,audio=RainSound;
 const names=['Goldie','Bailey','Boss'],badges=['collar','glasses','phones'],roles=['金项圈金铃 · 横扫','圣诞帽墨镜 · 滑铲','驯鹿红耳机 · 声浪'];
 const displayTime=n=>{const t=Math.max(0,Math.floor(n||0));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');};
 const roomTitle=lvl=>lvl?.snowTitle||lvl?.title||'';
 const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const hasGiftToss=()=>typeof window.GiftTossGame==='function'&&typeof window.GiftTossRenderer==='function';
 const TUT_KEY='mee-yao.tutorial.v1';
 const SCHEME_KEY='mee-yao.keyScheme';
 const TOTAL_ROOMS=RainLevels.length,LAST_ROOM=TOTAL_ROOMS-1;
 let sim=null,render,mode='home',dialogName='',practice=false,selectedRoom=0,commandCat=0,tabFromKey=false,last=0,debt=0,lastHud=0,toastUntil=0,flashTimer=0,summary=null,lastCampaign=[],celebrateTime=0,transitionTimer=0;
 let held={},pendingImport=null,focusBefore=null,manualTab='',ticketTab='speed';
 let gtSim=null,gtRender=null,gtCat=0,gtFinishSaved=false,gtAimDrag=null,gtInput={up:false,down:false,throwHeld:false};
 const sources=new Map();
 const isTouch=()=>matchMedia('(pointer:coarse)').matches||save.data.prefs.touch;
 const isReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||save.data.prefs.reduced;
 const tutorialDone=()=>{try{return localStorage.getItem(TUT_KEY)==='1';}catch{return false;}};
 const markTutorialDone=()=>{try{localStorage.setItem(TUT_KEY,'1');}catch{}};
 const text=(id,str)=>{const el=$(id);if(el&&el.textContent!==str)el.textContent=str;};
 const formatAcc=v=>!Number.isFinite(v)||v<=0?'0%':(v<=1?Math.round(v*100):Math.round(v))+'%';

 function getKeyScheme(){
  try{return sessionStorage.getItem(SCHEME_KEY)==='wasd'?'wasd':'arrows';}catch{return 'arrows';}
 }
 function applyKeyScheme(next){
  const scheme=next==='wasd'?'wasd':'arrows';
  try{sessionStorage.setItem(SCHEME_KEY,scheme);}catch{}
  document.querySelectorAll('[data-move-keys]').forEach(el=>{el.textContent=scheme==='wasd'?'A D':'← →';});
  const btn=$('key-scheme');
  if(btn){
   btn.setAttribute('aria-pressed',String(scheme==='wasd'));
   btn.title=scheme==='wasd'?'已切换 WASD 提示，点击切回方向键':'切换方向键 / WASD 键位提示';
  }
  window.dispatchEvent(new CustomEvent('mee-yao:key-scheme',{detail:scheme}));
 }
 function adaptKeysText(str){
  if(getKeyScheme()!=='wasd')return str;
  return String(str).replace(/←\s*→\s*或\s*A\s*D|←\s*→（或\s*A\s*D）|←\s*→|←\/→/g,m=>m.includes('（')?'A D（或 ← →）':m.includes('或')?'A D 或 ← →':(m.includes('/')?'A/D':'A D'));
 }
 const TOKEN_RE=/(\[[^\]]+\]|←\s*→|←\/→|A\s*D|A\/D|空格|Shift|Tab|「(?:[123]\s+(?:Goldie|Bailey|Boss)|[^」]{1,4})」|\b(?:Goldie|Bailey|Boss)\b|(?<!\d)(?:[123](?=\s*(?:选|切|→)|、(?=[23])|\/(?=[23](?!\s*核)))|(?<=1\/2\/)3|(?<=1\/)2(?=\/3(?!\s*核))|(?<=1、2、)3)|(?<=[\s，。、：；/（(]|^)(?:J|K|E)(?=[\s，。！：；/）)]|$))/g;
 function formatKeysHtml(str){
  const s=adaptKeysText(str);
  let out='',lastIdx=0,m;
  TOKEN_RE.lastIndex=0;
  while((m=TOKEN_RE.exec(s))!==null){
   if(m.index>lastIdx)out+=esc(s.slice(lastIdx,m.index));
   const tok=m[0];
   if(/^(Goldie|Bailey|Boss)$/.test(tok))out+='<strong>'+esc(tok)+'</strong>';
   else out+='<kbd class="sb-key">'+esc(tok.replace(/^\[|\]$/g,''))+'</kbd>';
   lastIdx=TOKEN_RE.lastIndex;
  }
  if(lastIdx<s.length)out+=esc(s.slice(lastIdx));
  return out;
 }

 function dialogBanner(cls,s){
  panel.querySelectorAll('.dialog-notice:not(#storage-warning),.dialog-success').forEach(n=>n.remove());
  const note=document.createElement('p');
  note.className=cls;
  note.setAttribute('role','status');
  note.textContent=s;
  panel.append(note);
 }
 function notify(s){
  if(dlg.open){dialogBanner('dialog-notice',s);return;}
  clearTimeout(flashTimer);text('alert',s);$('alert').classList.add('on');flashTimer=setTimeout(()=>$('alert').classList.remove('on'),3700);
 }
 function toast(s){if(typeof s!=='string'||!s)return;text('toast',s);$('toast').classList.add('on');toastUntil=performance.now()+3000;}
 let soloJoy=null;
 function clearInput(){
  held={};sources.clear();debt=0;
  gtInput={up:false,down:false,throwHeld:false};gtAimDrag=null;
  if(gtSim&&gtSim.charging){gtSim.charging=false;if('charge' in gtSim)gtSim.charge=0;}
  if(soloJoy)soloJoy.reset();
  $('touch').querySelectorAll('.act-pad .is-on').forEach(b=>b.classList.remove('is-on'));
 }
 function input(k,id,on){if(on)sources.set(id,k);else sources.delete(id);held[k]=[...sources.values()].includes(k);}
 function dismiss(){
  dialogName='';tabFromKey=false;if(dlg.open)dlg.close();clearInput();
  if(mode==='home'&&focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
  if(mode==='play')$('game').focus({preventScroll:true});
  if(mode==='gifttoss')$('gt-canvas')?.focus({preventScroll:true});
 }
 function open(name,title,inner,{locked=false,kicker='',focusSelector=''}={}){
   if(!dlg.open)focusBefore=document.activeElement;
   clearInput();dialogName=name;
   panel.innerHTML=(kicker?'<small class="eyebrow">'+esc(kicker)+'</small>':'')+'<h2 id="modal-title">'+esc(title)+'</h2>'+inner;
   $('dismiss').hidden=locked;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
   const f=(focusSelector&&panel.querySelector(focusSelector))||panel.querySelector('[data-focus],button,input');(f||$('dismiss')).focus({preventScroll:true});
 }
 function button(action,title,style='secondary',attrs=''){return '<button type="button" data-act="'+action+'" class="'+style+'"'+(attrs?' '+attrs:'')+'>'+title+'</button>';}
 const stageBubble=$('stage-bubble');
 function renderBubble(tag,goalText,ready){
  if(!stageBubble)return;
  if(mode!=='play'||!sim||sim.cleared){stageBubble.hidden=true;return;}
  stageBubble.hidden=false;
  stageBubble.classList.toggle('is-ready',!!ready);
  const adapted=adaptKeysText(goalText);
  const sig=tag+'|'+adapted+'|'+!!ready;
  if(stageBubble.dataset.sig===sig)return;
  stageBubble.dataset.sig=sig;
  const tagEl=document.createElement('span');
  tagEl.className='sb-tag';
  tagEl.textContent=tag;
  const txtEl=document.createElement('span');
  txtEl.className='sb-text';
  TOKEN_RE.lastIndex=0;
  let lastIdx=0,m;
  while((m=TOKEN_RE.exec(adapted))!==null){
   if(m.index>lastIdx)txtEl.append(document.createTextNode(adapted.slice(lastIdx,m.index)));
   const tok=m[0];
   if(/^(Goldie|Bailey|Boss)$/.test(tok)){
    const b=document.createElement('strong');
    b.textContent=tok;
    txtEl.append(b);
   }else{
    const k=document.createElement('kbd');
    k.className='sb-key';
    k.textContent=tok.replace(/^\[|\]$/g,'');
    txtEl.append(k);
   }
   lastIdx=TOKEN_RE.lastIndex;
  }
  if(lastIdx<adapted.length)txtEl.append(document.createTextNode(adapted.slice(lastIdx)));
  stageBubble.replaceChildren(tagEl,txtEl);
  stageBubble.classList.remove('is-pop');
  void stageBubble.offsetWidth;
  stageBubble.classList.add('is-pop');
 }
 function menu(){
  clearTimeout(transitionTimer);$('stage-transition').hidden=true;$('tutorial-bar').hidden=true;$('skip-tutorial').hidden=true;
  if(stageBubble)stageBubble.hidden=true;
  dismiss();sim=null;gtSim=null;mode='home';practice=false;
  home.hidden=false;play.hidden=true;if(giftSection)giftSection.hidden=true;
  document.body.classList.remove('in-game','in-gift-toss');
  applyPrefs();refreshHome();$('start').focus({preventScroll:true});
  window.dispatchEvent(new Event('mee-yao:home-refresh'));
 }
 function refreshHome(){
  const d=save.data;
  $('start').innerHTML=(d.run?'继续行动':d.journeys?'再次出发':'开始行动')+' '+icon('arrow');
  const note=d.run?'检查点 · '+roomTitle(RainLevels[d.run.room]):d.journeys?'已送达 '+d.journeys+' 次雪夜全线广播':'';
  text('resume-note',save.inCopy?'联机副本 · '+(note||'新行程'):note);
  $('slot-switch').hidden=!save.hasCopy;
  text('slot-switch',save.inCopy?'切回单人原档':'切到联机副本');
  const gtBtn=$('gift-toss-btn');
  if(gtBtn)gtBtn.hidden=!hasGiftToss();
  const tutBtn=$('tutorial-btn');
  if(tutBtn){
   const pending=!tutorialDone();
   tutBtn.dataset.tutPending=String(pending);
   tutBtn.title=pending?'首次游玩建议先完成 5 步操作教学':'随时重温 5 步基础操作教学';
  }
 }
 function syncMuteBtn(){
  const m=Boolean(save.data.prefs.mute);
  const b=$('solo-mute');
  if(b){b.setAttribute('aria-pressed',String(m));b.textContent=m?'已静音':'音效开';b.title=m?'点击恢复音效':'点击快速静音';}
 }
 function applyPrefs(){
  document.body.classList.toggle('touch-on',isTouch());
  document.body.classList.toggle('reduced-motion',isReduced());
  audio.settings();
  syncMuteBtn();
  if(mode==='home')window.dispatchEvent(new Event('mee-yao:home-refresh'));
 }
 function loadRoom(i,replay=false){
  clearTimeout(transitionTimer);$('stage-transition').hidden=true;dismiss();selectedRoom=i;practice=replay;summary=null;celebrateTime=0;gtSim=null;mode='play';
  home.hidden=true;play.hidden=false;if(giftSection)giftSection.hidden=true;
  document.body.classList.remove('in-gift-toss');document.body.classList.add('in-game');
  if(!render)render=new RainRenderer($('game'));
  sim=new RainGame(i,onGameEvent);if(RainLevels[i]?.firstTrainSeconds&&i>0&&!practice&&save.data.run?.results?.[i-1]?.reservation)sim.setTrainBonus(9);last=performance.now();debt=0;toastUntil=0;$('toast').classList.remove('on');
  const isTut=i===-1;$('skip-tutorial').hidden=!isTut;$('stage').classList.toggle('has-tut',isTut);
  const tName=roomTitle(sim.level);
  text('room-count',isTut?'启程教学 · 00/0'+TOTAL_ROOMS:(replay?'重游 · ':'雪夜车站 · ')+(i+1)+'/'+TOTAL_ROOMS);text('room-name',tName);hud();render.draw(sim,0,{reducedMotion:isReduced(),touch:isTouch()});
  const stepsHtml=(sim.level.walkthrough||[]).map((w,idx)=>'<div class="brief-step"><b>'+(idx+1)+'</b><span>'+formatKeysHtml(w.text.replace(/^\d+\/\d+\s+/,''))+'</span></div>').join('');
  const acts=isTut
    ?button('go','进入教学站　→','primary')+button('skip-tutorial','跳过教学，直接第一站')+button('home','主菜单')
    :button('go','进入站台　→','primary')+button('home','主菜单');
  open('briefing',tName,'<p>'+esc(sim.level.objective)+'</p><div class="controls-box">'+(isTut?stepsHtml:formatKeysHtml(roomTips[i][0]))+'</div><div class="actions">'+acts+'</div>',{locked:true,kicker:(isTut?'雪夜热身 / 00':(replay?'重游':'雪夜行动')+' / 0'+(i+1))});
 }
 function transitionToRoom(nextIndex){
   clearTimeout(transitionTimer);dismiss();
   const target=RainLevels[nextIndex];if(!target){menu();return;}
   mode='transition';home.hidden=true;play.hidden=false;document.body.classList.add('in-game');
   $('skip-tutorial').hidden=true;$('tutorial-bar').hidden=true;if(stageBubble)stageBubble.hidden=true;
   audio.play('depart');
   const tr=$('stage-transition');
   const track=tr.querySelector('.tr-track');
   if(track){
     track.innerHTML=[-1,...RainLevels.map((_,idx)=>idx)].map(st=>{
       const lbl=st<0?'00':'0'+(st+1);
       const cls='tr-step'+(st<nextIndex?' done':st===nextIndex?' cur':'');
       return '<span class="'+cls+'" data-st="'+st+'">'+lbl+'</span>';
     }).join('');
   }
   text('tr-kicker',nextIndex===0?'教学完成 · 即将进站 STATION 01':'下一站 · STATION 0'+(nextIndex+1));
   text('tr-title',roomTitle(target));text('tr-sub',target.objective);
   tr.hidden=false;
   transitionTimer=setTimeout(()=>{if(mode==='transition')loadRoom(nextIndex,false);},isReduced()?140:1050);
 }
 function start(){audio.wake();if(window.RainMobile)RainMobile.autoFullscreen();const fresh=!save.data.run&&save.data.journeys===0;if(!save.data.run&&!save.begin())notify(save.issue);if(fresh&&!tutorialDone()&&window.RainTutorial)loadRoom(-1);else loadRoom(save.data.run.room);}
 function finishCelebration(){
   if(mode!=='celebrate')return;
   if(selectedRoom===-1){transitionToRoom(0);return;}
   mode='result';result();
 }
 function onGameEvent(name,payload){
   if(name==='sound'){audio.play(typeof payload==='string'?payload:'hit');return;}
   if(name==='notice'){toast(payload);return;}
   if(name==='wipe'){clearInput();toast('队伍重新集结，站台已复位。');return;}
   if(name!=='clear'||mode!=='play'||summary)return;
   if(selectedRoom===-1){
     markTutorialDone();
     summary={time:Number(payload.time),damage:payload.damage|0,rescues:payload.rescues|0,firstTrain:false,reservation:false};
     mode='celebrate';celebrateTime=0;clearInput();if(stageBubble)stageBubble.hidden=true;
     return;
   }
   const trainLeftVal=Number.isFinite(payload.trainLeft)?payload.trainLeft:(Boolean(RainLevels[selectedRoom]?.firstTrainSeconds)&&sim?sim.trainLeft:undefined);
   const statsVal=payload.stats||sim?.stats||undefined;
   const r={time:Number(payload.time),damage:payload.damage|0,rescues:payload.rescues|0,firstTrain:Boolean(RainLevels[selectedRoom]?.firstTrainSeconds)&&!!payload.firstTrain,reservation:payload.reservation===true};
   const rSave={...r,...(trainLeftVal!==undefined?{trainLeft:trainLeftVal}:{}),...(statsVal?{stats:statsVal}:{})};
   summary=r;if(!practice)lastCampaign=[...save.data.run.results,r];
   if(!save.finish(selectedRoom,rSave,practice))notify(save.issue);
   mode='celebrate';celebrateTime=0;clearInput();if(stageBubble)stageBubble.hidden=true;
 }
 function result(){
  const isEnd=selectedRoom===LAST_ROOM&&!practice,rs=isEnd?lastCampaign:[summary];
  const sum=(k)=>rs.reduce((a,r)=>a+r[k],0);
  const r=summary;
  let badgesHtml='';if(sum('damage')===0)badgesHtml+='<span class="medal">全员无伤</span>';if(r.firstTrain)badgesHtml+='<span class="medal">赶上首班</span>';if(sum('rescues')>0)badgesHtml+='<span class="medal">一个也没落下</span>';
  const narrative=isEnd?'三枚爪印落在同一张雪夜车票上。Boss 接通电台上行信号，风雪夜空响彻全城：「雪夜末班车仍在西侧暖灯月台接应，全员上车！」':'芯片与三只猫均已抵达，本次成绩已记入车票荣誉墙。';
  open('result',isEnd?'雪夜全线广播已送达':'站台通行票','<p>'+narrative+'</p><div class="result-grid"><div><small>用时</small><strong>'+displayTime(sum('time'))+'</strong></div><div><small>受伤</small><strong>'+sum('damage')+'</strong></div><div><small>救援</small><strong>'+sum('rescues')+'</strong></div></div>'+(badgesHtml?'<div>'+badgesHtml+'</div>':'')+'<div class="actions">'+(isEnd||practice?button('home','返回主菜单','primary'):button('next','下一站　→','primary'))+button('tickets','查看荣誉墙')+'</div>',{locked:true,kicker:isEnd?'雪夜车站 / 全程车票':roomTitle(RainLevels[selectedRoom])});
 }
 function hud(){if(!sim)return;
  const modes={follow:'跟随',wait:'留守',brace:'接招'};sim.cats.forEach((c,i)=>{
   const el=$('cat'+i);el.setAttribute('aria-pressed',String(i===sim.active));const carry=sim.chip.carrier===i;
   const hp=Math.max(0,Math.min(3,c.hp|0));const meta=(c.hp<=0?'待救':modes[c.mode]||'行动')+(carry?' · 芯片':'');
   const state='♥'.repeat(hp)+'♡'.repeat(3-hp);
   if(el.dataset.state!==state+meta){el.dataset.state=state+meta;el.querySelector('small').innerHTML='<span class="lives">'+state+'</span> '+meta;}
   el.setAttribute('aria-label',names[i]+'，'+hp+'颗心，'+meta+'，切换角色');
  });
  text('context',sim.prompt||'');$('context').hidden=!sim.prompt;
  $('trainbar').hidden=!RainLevels[selectedRoom]?.firstTrainSeconds;
  if(RainLevels[selectedRoom]?.firstTrainSeconds)text('trainbar',sim.firstTrain?'首班发车　'+displayTime(Math.ceil(sim.trainLeft)):'下一班 · 等候登车');
  const touch=isTouch();
  const tutBar=$('tutorial-bar');
  $('stage').classList.toggle('has-tut',Boolean(sim.isTutorial));
  if(sim.isTutorial){
    tutBar.hidden=false;
    const labels=touch?['摇杆+跳','点 Boss','点「接」','点击过桥','点互动']:['移动跳跃','3 选 Boss','K 接招','1 → J 送过桥','E 领猫条'];
    const sig=sim.tutorialStep+':'+sim.cleared+':'+(touch?1:0);
    if(tutBar.dataset.sig!==sig){
      tutBar.dataset.sig=sig;
      tutBar.innerHTML=labels.map((lbl,idx)=>{
        const done=sim.tutorialStep>idx||sim.cleared;
        const cur=!done&&sim.tutorialStep===idx;
        return '<span class="'+(done?'done':cur?'cur':'')+'">'+(done?'✓ ':(idx+1)+'. ')+lbl+'</span>';
      }).join('');
    }
  }else tutBar.hidden=true;
  const touchTutObj=['步骤 1/5：拖动左摇杆移动，点「跳」热身','步骤 2/5：点下方「3 Boss」头像切换到 Boss','步骤 3/5：确认 Boss 面向左后，点「接」站稳接招','步骤 4/5：点「1 Goldie」头像，点「击」送 Boss 落上踏板','步骤 5/5：桥已放下！带三只猫和芯片到右侧出口点「互动」领猫条'];
  const goalStr=sim.isTutorial&&touch?touchTutObj[Math.min(4,sim.tutorialStep|0)]:(sim.goalText||sim.level.objective);
  const bubbleTag=sim.isTutorial?('教学 '+(Math.min(4,sim.tutorialStep|0)+1)+'/5'):(sim.gates.bridge?'出口就绪':'第'+(selectedRoom+1)+'站目标');
  showBeat();text('objective',goalStr);renderBubble(bubbleTag,goalStr,sim.gates.bridge);text('clock',displayTime(sim.time));
 }
 function showBeat(){const el=document.getElementById('rhythm');el.hidden=sim.active!==2;if(!el.hidden)el.dataset.beat=String(Math.floor(sim.time/.56)%3);}
 function act(a,k){if(mode==='play'&&!dlg.open&&sim){sim.action(a,k);hud();}}

 function gtHud(){
  if(!gtSim)return;
  const curCat=Number.isInteger(gtSim.cat)?gtSim.cat:(Number.isInteger(gtSim.activeCat)?gtSim.activeCat:gtCat);
  gtCat=curCat;
  text('gt-score',String(Math.round(gtSim.score||0)));
  text('gt-combo','×'+(gtSim.combo??0));
  const calm=Number(gtSim.calmTimer||0);
  const w=Number(gtSim.effectiveWind??gtSim.wind??0);
  text('gt-wind',calm>0?'静风 '+calm.toFixed(1)+'s':(Math.abs(w)<0.04?'静谧 0.00':(w>0?'→ 顺风 '+w.toFixed(2):'← 逆风 '+Math.abs(w).toFixed(2))));
  const left=Number.isFinite(gtSim.timeLeft)?gtSim.timeLeft:Math.max(0,60-(gtSim.time||0));
  text('gt-time',displayTime(Math.ceil(left)));
  [0,1,2].forEach(i=>{const b=$('gt-cat'+i);if(b)b.setAttribute('aria-pressed',String(i===curCat));});
  const boostBtn=$('gt-boost-btn');
  if(boostBtn)boostBtn.hidden=curCat!==2;
 }
 function finishGiftToss(payload){
  if(gtFinishSaved||mode!=='gifttoss')return;
  gtFinishSaved=true;clearInput();
  const src=payload&&typeof payload==='object'?payload:(gtSim?.result||gtSim?.summary||gtSim||{});
  const score=Math.max(0,Math.round(Number(src.score??gtSim?.score??0)||0));
  const maxCombo=Math.max(0,Math.round(Number(src.maxCombo??gtSim?.maxCombo??gtSim?.combo??0)||0));
  const hits=Math.max(0,Math.round(Number(src.hits??gtSim?.hits??0)||0));
  const shots=Number(src.shots??gtSim?.shots??src.throws??0);
  const accRaw=Number(src.accuracy??gtSim?.accuracy??(shots>0?hits/shots:0))||0;
  const trainBonusHit=Boolean(src.trainBonusHit??gtSim?.trainBonusHit);
  const rawCat=Array.isArray(src.catUsed)?src.catUsed[src.catUsed.length-1]:src.catUsed;
  const catUsed=Number.isInteger(rawCat)&&rawCat>=0&&rawCat<=2?rawCat:(Number.isInteger(gtCat)?gtCat:0);
  if(!save.recordGiftToss({score,maxCombo,hits,accuracy:accRaw,trainBonusHit,catUsed}))notify(save.issue);
  const best=save.data.sideRecords?.giftToss?.bestScore||score;
  open('gt-result','礼物投递结算',
   '<p>本局投递结束，成绩已计入第 5 维荣誉墙！'+(trainBonusHit?'（已触发圣诞货车高分加时！）':'')+'</p>'+
   '<div class="result-grid"><div><small>本局得分</small><strong>'+score+'</strong></div><div><small>最高连击</small><strong>×'+maxCombo+'</strong></div><div><small>命中 / 准度</small><strong>'+hits+' · '+formatAcc(accRaw)+'</strong></div></div>'+
   '<p class="honor-note">个人历史最高分：<strong>'+best+'</strong></p>'+
   '<div class="actions">'+button('gt-replay','再来一局','primary')+button('tickets-arcade','查看荣誉墙')+button('gt-home','返回主菜单')+'</div>',
   {locked:true,kicker:'雪夜礼物投递屋'});
 }
 function startGiftToss(){
  if(!hasGiftToss()){notify('《雪夜礼物投递屋》模块尚未加载。');return;}
  audio.wake();if(window.RainMobile)RainMobile.autoFullscreen();
  clearTimeout(transitionTimer);clearInput();dismiss();
  sim=null;mode='gifttoss';gtFinishSaved=false;
  home.hidden=true;play.hidden=true;if(giftSection)giftSection.hidden=false;
  document.body.classList.remove('in-game');document.body.classList.add('in-gift-toss');
  gtRender=new window.GiftTossRenderer($('gt-canvas'));
  gtSim=new window.GiftTossGame({
   onEvent:(evName,evPayload)=>{
    if(evName==='sound'){audio.play(typeof evPayload==='string'?evPayload:(evPayload?.name||'toss'));return;}
    if(evName==='clear'||evName==='finish'||evName==='end')finishGiftToss(evPayload);
   }
  });
  gtCat=Number.isInteger(gtSim?.cat)?gtSim.cat:(Number.isInteger(gtSim?.activeCat)?gtSim.activeCat:0);
  last=performance.now();debt=0;
  gtHud();
  gtRender.draw(gtSim,{reducedMotion:isReduced(),touch:isTouch()});
  $('gt-canvas')?.focus({preventScroll:true});
 }
 function exitGiftToss(){clearInput();gtSim=null;menu();}

 function renderFrame(now){
  const dt=Math.max(0,Math.min(.1,(now-(last||now))/1000));last=now;
  const focused=!embedded||document.hasFocus();
  const active=mode==='play'&&!dlg.open&&!document.hidden&&focused;
  if(mode==='celebrate'&&sim){
    if(!dlg.open&&!document.hidden){
      celebrateTime+=dt;
      render.draw(sim,sim.time+celebrateTime,{reducedMotion:isReduced(),touch:isTouch(),celebrating:true,celebrateTime});
      if(celebrateTime>=(isReduced()?.22:1.75))finishCelebration();
    }
    debt=0;
  }else if(mode==='gifttoss'&&gtSim){
    if(!dlg.open&&!document.hidden&&focused){
      debt+=dt;
      while(debt>=1/60&&mode==='gifttoss'&&!dlg.open){
        if(typeof gtSim.step==='function')gtSim.step(1/60,gtInput);
        debt-=1/60;
      }
      if(gtSim.finished||gtSim.done||(Number.isFinite(gtSim.timeLeft)&&gtSim.timeLeft<=0)){
        finishGiftToss(gtSim.result||gtSim.summary||gtSim);
      }
      if(now-lastHud>80){gtHud();lastHud=now;}
      gtRender?.draw?.(gtSim,{reducedMotion:isReduced(),touch:isTouch()});
    }else debt=0;
  }else if(active&&sim){debt+=dt;while(debt>=1/60&&mode==='play'&&!dlg.open){sim.step(1/60,held);debt-=1/60;}if(now-lastHud>80){hud();lastHud=now;}
   render.draw(sim,sim.time,{reducedMotion:isReduced(),touch:isTouch()});}
  else debt=0;
  audio.tick(dt,active);
  if(toastUntil&&now>toastUntil){$('toast').classList.remove('on');toastUntil=0;}
  requestAnimationFrame(renderFrame);
 }
 const roomTips=[
 ['第一棒：按 3 选起点右侧的 Boss，按 K 面对 Goldie 接招。按 1 切回 Goldie，再按 J 横扫。触屏可用头像以及「接」「击」键。','用 1/2/3 选接收者，移动调整朝向，K 压低身体。切换后接招仍保持。','等桥板固定，再把队友和芯片带到出口，按 E。'],
 ['检票通道有两条路线。Bailey 擅长贴地滑过低处，也能借同伴一击跃向高台。','先检查低槽的手闸和高处抓点，再决定走维修通道还是检修梯。','白漆檐口可以抓取，已开启的通路可供另外两只猫通过。'],
 ['月台要同时压住两块板。让 Boss 站中间，两侧同伴分别面向它接招。','按 Tab 暂停布置。Boss 的声浪会向两侧推动范围内目标。也可以用配重代替猫。','错过首班仍可过关。桥锁定后让三只猫和芯片一起登车。'],
 ['冰面摩擦力较低，注意刹车与起跳时机。先踩左台弹簧礼盒上高架冰檐拉闸。','过前桥踩亮调车中继桩，团灭时会从此处满血复活并保留前桥。','低槽铁栅仅 Bailey 滑铲可通过，拉动总闸后乘梯上桥并避开扫描闸。'],
 ['机甲护盾开启时普通出招无效！跃上左右高台按 E 拉蒸汽泄压阀可破盾 6 秒。','进阶技巧：用接力飞猫（K+J）直接撞向机甲，无视护盾直扣一核！','低空光束可跳上高台或按 E 钻地下检修道躲避；地面震波及时按空格跳起。'],
 ['先乘水平缆车进入中庭点亮检查桩，再搭垂直电梯登上阳台拉开钟摆锁扣。','冰晶回廊有双钟铃板：分别让两只猫借弹簧礼盒跃上左右高台同时踩住。','安全网下方两端均有梯子，意外掉下随时按 E 返回。'],
 ['听到狂风预警立即按 K 接招稳姿，以免被吹下站台！','低槽铁栅由 Bailey 滑穿开启风挡信号闸；后段推冰箱压锁扣或上高檐拉直通闸。','出口前的检票线会让芯片触发 +9 秒终局末班车加时。'],
 ['霜岚除雪巨兽共 4 核！冲锋撞边或拉左右紧急制动阀都会破盾暴露核心。','也可用接力飞猫直撞破核！第 3 阶段狂风来袭时记得按 K 稳住身位。','击破巨兽后终局桥放下，在末班车倒计时内携芯片全员登车。']
 ];
 function help(tab=manualTab||(isTouch()?'touch':'kb')){
  const wasHelp=dialogName==='help';
  manualTab=tab;
  const inGame=mode==='play';
  const tabs=[['kb','kbI','键鼠操作'],['touch','touchI','触屏手势'],['crew','sparkI','小队技能']].map(([id,ic,lbl])=>
   '<button type="button" role="tab" class="manual-tab" data-act="help-'+id+'" aria-selected="'+String(tab===id)+'">'+icon(ic)+lbl+'</button>').join('');
  const pages={
   kb:[
    ['移动 / 跳跃','← → 或 A D 移动，空格跳跃；Shift 短扑。底部键位栏支持切换「方向键 / WASD」显示。'],
    ['换猫 / 布置','1、2、3 切换操控小猫；按住 Tab 布置同伴指令，松开立即继续。'],
    ['J · 重击','释放当前小猫专属动作（横扫 / 滑铲 / 声浪）。注意面向，误击会伤到队友。'],
    ['K · 接招','面朝队友按一次进入稳姿等待接应，再按一次取消；空中亦可提前摆姿接力。'],
    ['E · 互动','拉闸、拾取/交接芯片、到出口全员登车；移动中按 E 可轻抛芯片。'],
    ['Esc · 暂停','随时打开暂停菜单查看通关提示、存档与导出设置或回到主菜单。']
   ],
   touch:[
    ['悬浮摇杆','左侧区域任意按住即可随指落盘拖动，左右移动；松开自动回中归零。'],
    ['右侧弧形键','按拇指半径排布「击 / 跳 / 冲 / 接 / 互动」，大按钮为重击与跳跃，防误触。'],
    ['点按与长按','轻点下方猫头像立即换猫；长按约 0.5 秒打开该猫的战术指令面板。'],
    ['全屏模式','点击右上角「全屏」进入沉浸横屏（可随时再次点击退出全屏）。']
   ],
   crew:[
    ['01 Goldie','金铃围巾重击手：J 蓄力横扫，可将面向自己的接招同伴高抛送过断桥或上高台。'],
    ['02 Bailey','圣诞帽潜行手：J 贴地滑铲穿越低矮槽道（冰面提速）；E 攀附白漆檐口拉闸接应。'],
    ['03 Boss','驯鹿耳机声浪手：J 发出双向声浪同时推动两侧队友；按第 2 拍（金格）发招更远。'],
    ['芯片规则','任意小猫携带发光录音芯片均可过关，但终点出口需三只猫与芯片全员到齐。']
   ]
  };
  const rows=(pages[tab]||pages.kb).map(row=>'<div class="row"><b>'+esc(row[0])+'</b><span>'+formatKeysHtml(row[1])+'</span></div>').join('');
  open('help','操作手册','<p>一爪可以误伤，也可以把伙伴送上另一侧。先让接收者面朝来击方向按 K，再换猫出招。</p><div class="manual-tabs" role="tablist" aria-label="操作手册分类">'+tabs+'</div><div class="rows" role="tabpanel">'+rows+'</div><div class="actions">'+button(inGame?'pause':'close','返回','primary')+'</div>',{kicker:'雪夜车站指南',focusSelector:wasHelp?'[data-act="help-'+tab+'"]':''});
 }
 function pause(){
  if(mode!=='play')return;
  const lvl=sim?.level||RainLevels[selectedRoom];
  const stageBadge=(selectedRoom===-1?'启程教学':'第 '+(selectedRoom+1)+'/'+TOTAL_ROOMS+' 站')+' · 用时 '+displayTime(sim?.time||0);
  open('pause','行动暂停',
   '<span class="pause-meta">'+stageBadge+'</span><p>'+esc(roomTitle(lvl))+(selectedRoom===-1?' · 热身教学关卡，可直接跳过进入第一站。':' · 检查点存于房间入口，随时可重开本房或回主菜单。')+'</p>'+
   '<div class="actions">'+button('go','继续行动','primary')+'</div>'+
   '<div class="pause-tools">'+button('tips','通关提示')+button('help','操作手册')+button('mute-toggle',save.data.prefs.mute?'恢复音效':'快速静音')+button('prefs','设置与存档')+'</div>'+
   '<hr class="pause-sep"><div class="actions">'+button('reset?','重试本房','secondary')+(selectedRoom===-1?button('skip-tutorial','跳过教学'):button('tutorial','重玩教学'))+button('home','返回主菜单','danger')+'</div>',
   {kicker:selectedRoom===-1?'热身教学':'行动暂停'});
 }
 function stepDone(id){
  if(!sim)return false;
  if(sim.isTutorial)return ({move:sim.tutorialStep>=1,switch:sim.tutorialStep>=2,brace:sim.tutorialStep>=3,relay:sim.tutorialStep>=4,treat:sim.cleared})[id]||false;
  if(id==='gate1')return !!sim.gates.gate1;
  if(id==='checkpoint')return !!sim.checkpointId;
  if(id==='boss')return !sim.boss||sim.boss.state==='defeated';
  if(['brace','launch','route','lever','duet','wave','twin','bridge'].includes(id))return !!sim.gates.bridge;
  return id==='exit'?!!sim.cleared:false;
 }
 function hints(){
  const lvl=sim?.level||RainLevels[selectedRoom]||RainLevels[0];
  let firstPending=true;
  const steps=(lvl.walkthrough||[]).map((w,i)=>{
    const done=stepDone(w.id),cur=!done&&firstPending;if(cur)firstPending=false;
    const cls='brief-step hint-step'+(done?' is-done':cur?' is-cur':'');
    return '<div class="'+cls+'"><b class="'+(done?'done':cur?'cur':'')+'">'+(done?'✓':(i+1))+'</b><span>'+formatKeysHtml(w.text.replace(/^\d+\/\d+\s+/,''))+'</span></div>';
  }).join('');
  const extra=selectedRoom>=0&&roomTips[selectedRoom]?'<div class="rows">'+roomTips[selectedRoom].map((s,i)=>'<div class="row"><b>提示 '+(i+1)+'</b><span>'+formatKeysHtml(s)+'</span></div>').join('')+'</div>':'';
  open('hint',roomTitle(lvl)+' · 通关提示','<div class="controls-box">'+steps+'</div>'+extra+'<p>'+formatKeysHtml(lvl.hint)+'</p><div class="actions">'+button('go','回到游戏','primary')+'</div>',{kicker:'雪夜站台攻略'});
 }
 function tactical(i=sim.active,fromKey=false){
  if(mode!=='play')return;
  const wasCmd=dialogName==='command';
  commandCat=i;
  const modeNames={follow:'跟随',wait:'留守',brace:'接招'};
  const crewHtml=names.map((x,n)=>{
   const c=sim?.cats?.[n];
   const hp=c?Math.max(0,Math.min(3,c.hp|0)):3;
   const st=c?(c.hp<=0?'待救':modeNames[c.mode]||'行动'):'待命';
   return '<button type="button" class="'+(n===i?'active':'')+'" data-act="cmdcat'+n+'">'+icon(badges[n])+'<b>'+x+'</b><small>'+'♥'.repeat(hp)+' · '+st+'</small></button>';
  }).join('');
  open('command','战术指令','<div class="inline-crew">'+crewHtml+'</div><p>'+roles[i]+'。选择同伴并布置站位，当前操控角色保持不变。</p><div class="chips">'+button('cmd-wait','原地留守')+button('cmd-follow','跟随')+button('cmd-braceLeft','面朝左接招')+button('cmd-braceRight','面朝右接招')+button('regroup','全员跟随')+'</div><div class="actions">'+button('go','继续行动','primary')+'</div>',{kicker:'小队调度',focusSelector:wasCmd?'[data-act="cmdcat'+i+'"]':''});
  tabFromKey=fromKey;
 }
 function tickets(tab=ticketTab||'speed'){
  const wasTickets=dialogName==='tickets';
  const tabsMeta=[['speed','极速赶车'],['skill','丝滑操作'],['coop','默契协作'],['bloopers','趣味黑历史'],['arcade','支线与PK']];
  ticketTab=tabsMeta.some(x=>x[0]===tab)?tab:'speed';
  const d=save.data,lb=d.leaderboard||{},perCat=Array.isArray(lb.perCat)?lb.perCat:[{},{},{}];
  const tabsHtml='<div class="honor-tabs" role="tablist" aria-label="车站荣誉墙维度">'+tabsMeta.map(([id,lbl])=>
   '<button type="button" role="tab" class="honor-tab" data-act="tickets-'+id+'" aria-selected="'+String(ticketTab===id)+'">'+lbl+'</button>').join('')+'</div>';

  let bodyHtml='';
  if(ticketTab==='speed'){
   const stationCards=RainLevels.map((l,i)=>{
    const r=d.records[i];
    const openSt=i<=d.unlocked;
    const statusCls=r?' is-cleared':openSt?' is-open':'';
    const meta=r?'最快 '+displayTime(r.time)+' · 完成 '+r.wins+' 次'+(r.clean?' · 全员无伤':'')+(r.firstTrain?' · 赶上首班':'')+(r.saved?' · 成功救援':''):openSt?'站台已开放，等待首发通行':'完成上一站后开放';
    const medals=r?[r.clean?'全员无伤':'',r.firstTrain?'赶上首班':'',r.saved?'成功救援':''].filter(Boolean).map(m=>'<span class="medal">'+m+'</span>').join(''):'';
    return '<div class="record'+statusCls+'"><div class="record-main"><strong>0'+(i+1)+'　'+esc(roomTitle(l))+'</strong><small>'+meta+'</small>'+(medals?'<div>'+medals+'</div>':'')+'</div>'+(openSt&&mode!=='play'?button('replay'+i,'重游此站'):'')+'</div>';
   }).join('');
   const gotGifts=(lb.bestCollectibles||[]).reduce((a,b)=>a+(b|0),0);
   const maxGifts=(lb.collectiblesTotal||[]).reduce((a,b)=>a+(b|0),0);
   bodyHtml='<p class="honor-sub">已完成雪夜全线广播 '+d.journeys+' 次。通关后可重游已解锁站台，刷新个人极速纪录。</p>'+
    '<div class="honor-records">'+stationCards+'</div>'+
    '<div class="honor-kpis">'+
     '<div class="honor-kpi"><small>最短全线耗时</small><strong>'+(lb.bestCampaignTime!=null?displayTime(lb.bestCampaignTime):'待通关')+'</strong></div>'+
     '<div class="honor-kpi"><small>末班车最大余秒</small><strong>'+(lb.bestTrainLeft>0?lb.bestTrainLeft.toFixed(1)+'s':'待赶首班')+'</strong></div>'+
     '<div class="honor-kpi is-aqua"><small>隐藏礼盒收集</small><strong>'+gotGifts+(maxGifts?' / '+maxGifts:'')+'</strong></div>'+
    '</div>';
  }else if(ticketTab==='skill'){
   const clean=lb.cleanClears|0,zf=lb.zeroFallClears|0,pb=lb.totalPerfectBeats|0,bestPb=lb.bestPerfectBeats|0;
   const hasAny=clean>0||zf>0||pb>0||(lb.recentRuns||[]).length>0;
   const runs=(lb.recentRuns||[]).slice(0,3).map((x,idx)=>
    '<div class="honor-row"><span>全程纪录 #'+(idx+1)+' · 受伤 '+x.damage+' · 完美节拍 '+x.perfectBeats+'</span><strong>'+displayTime(x.time)+'</strong></div>'
   ).join('');
   bodyHtml='<div class="honor-kpis">'+
     '<div class="honor-kpi"><small>无伤过站</small><strong>'+clean+' 次</strong></div>'+
     '<div class="honor-kpi is-aqua"><small>零落水过站</small><strong>'+zf+' 次</strong></div>'+
     '<div class="honor-kpi"><small>Boss 第2拍神声浪</small><strong>'+pb+' 次'+(bestPb?'（单站 '+bestPb+'）':'')+'</strong></div>'+
    '</div>'+
    (hasAny?(runs?'<div class="honor-list">'+runs+'</div>':'<div class="honor-list is-grid">'+RainLevels.map((l,i)=>'<div class="honor-row"><span>0'+(i+1)+' '+esc(roomTitle(l))+'</span><strong>'+(lb.bestCollectibles?.[i]|0)+(lb.collectiblesTotal?.[i]?' / '+lb.collectiblesTotal[i]:'')+'</strong></div>').join('')+'</div>')
    :'<div class="honor-empty">尚未解锁丝滑操作纪录。<br>在任意雪夜站台保持零伤/零落水过关，或用 Boss 踩准第 2 拍声浪即可点亮。</div>');
  }else if(ticketTab==='coop'){
   const chain=lb.maxRelayChain|0,air=lb.totalAirRelays|0,rescues=lb.totalRescues|0,relays=lb.totalRelays|0,spd=Math.round(lb.maxLaunchSpeed||0);
   const hasAny=chain>0||air>0||rescues>0||relays>0;
   const catCards=names.map((nm,idx)=>{
    const c=perCat[idx]||{};
    return '<div class="honor-cat-card"><b>'+nm+'</b>出招接力 '+(c.relaysGiven|0)+'<br>空中接应 '+(c.relaysReceived|0)+' · 救援 '+(c.rescuesGiven|0)+'</div>';
   }).join('');
   bodyHtml='<div class="honor-kpis">'+
     '<div class="honor-kpi"><small>最长连续接力链</small><strong>'+chain+' 连</strong></div>'+
     '<div class="honor-kpi is-aqua"><small>空中二段接力</small><strong>'+air+' 次</strong></div>'+
     '<div class="honor-kpi"><small>成功同伴救援</small><strong>'+rescues+' 次</strong></div>'+
    '</div>'+
    (hasAny?'<div class="honor-list"><div class="honor-row"><span>累计三猫协作接力</span><strong>'+relays+' 次</strong></div><div class="honor-row"><span>最强一爪抛射速度</span><strong>'+spd+' px/s</strong></div></div><div class="honor-cat-grid">'+catCards+'</div>'
    :'<div class="honor-empty">尚未留下高光协作数据。<br>让伙伴按 K 接招后横扫推进，或在半空提前按 K 触发二段空中接力！</div>');
  }else if(ticketTab==='bloopers'){
   const on=save.readOnlineStats();
   const fh=lb.maxFriendlyHits|0,falls=lb.totalFalls|0,rec=on.recoilHits|0;
   const hasAny=fh>0||falls>0||rec>0||(lb.totalFriendlyHits|0)>0;
   const catCards=names.map((nm,idx)=>{
    const c=perCat[idx]||{};
    return '<div class="honor-cat-card"><b>'+nm+'</b>友伤 '+(c.friendlyHitsDealt|0)+' · 掉坑 '+(c.falls|0)+'<br>反伤撞墙 '+(c.recoils|0)+'</div>';
   }).join('');
   bodyHtml='<div class="honor-kpis">'+
     '<div class="honor-kpi"><small>单站最高友伤 <span class="honor-tag is-fun">合法内鬼</span></small><strong>'+fh+' 次</strong></div>'+
     '<div class="honor-kpi"><small>累计雪夜跳水 <span class="honor-tag is-fun">跳水王</span></small><strong>'+falls+' 次</strong></div>'+
     '<div class="honor-kpi"><small>120s 反伤中招 <span class="honor-tag is-fun">头铁硬汉</span></small><strong>'+rec+' 次</strong></div>'+
    '</div>'+
    (hasAny?'<div class="honor-cat-grid">'+catCards+'</div><p class="honor-note">趣味统计纯属雪夜整活纪念，绝不影响通关奖励。</p>'
    :'<div class="honor-empty">三只小猫目前零黑历史！还没有诞生「合法内鬼」或「雪夜跳水王」名场面。</div>');
  }else{
   const gt=d.sideRecords?.giftToss,on=save.readOnlineStats(),duels=on.duels||{};
   const gtHtml=gt&&gt.games>0
    ?'<div class="honor-list"><div class="honor-row"><span>《雪夜礼物投递屋》最高分（'+gt.games+' 局 · 常用 '+names[gt.lastCat||0]+'）</span><strong>'+gt.bestScore+' 分</strong></div>'+
      '<div class="honor-row"><span>投递屋最高连击 / 命中率 / 货车加分</span><strong>×'+gt.bestCombo+' · '+formatAcc(gt.bestAccuracy)+' · '+gt.trainBonusHits+' 次</strong></div></div>'
    :'<div class="honor-empty">尚未挑战《雪夜礼物投递屋》。'+(hasGiftToss()?'点击下方「开启投递屋」即可体验 60 秒物理抛物线打靶。':'支线模块就位后即可在此记录成绩与开启入口。')+'</div>';
   const gameLabels={beatrush:'电台抢拍王',connect4:'重力四子棋',rps:'暗号猜拳',gomoku:'九路五子棋'};
   const byGameHtml=Object.entries(duels.byGame||{}).map(([g,st])=>
    '<div class="honor-row"><span>1v1 · '+(gameLabels[g]||g)+'</span><strong>'+(st.wins|0)+' 胜 '+(st.losses|0)+' 负</strong></div>').join('');
   const awardsHtml=(on.awardsEarned||[]).length?'<div class="honor-list"><div class="honor-row"><span>联机已获 MVP 称号</span><strong>'+on.awardsEarned.slice(0,3).map(esc).join(' / ')+'</strong></div></div>':'';
   bodyHtml=gtHtml+
    '<div class="honor-kpis">'+
     '<div class="honor-kpi"><small>联机 PK 胜场</small><strong>'+(duels.wins|0)+' / '+(duels.played|0)+'</strong></div>'+
     '<div class="honor-kpi is-aqua"><small>PK 最高连胜</small><strong>'+(duels.bestStreak|0)+' 连</strong></div>'+
     '<div class="honor-kpi"><small>联机全线通关</small><strong>'+(on.coopClears|0)+' 次</strong></div>'+
    '</div>'+
    (byGameHtml?'<div class="honor-list">'+byGameHtml+'</div>':'')+awardsHtml+
    '<p class="honor-note">联机 PK 战绩写入独立本地存储槽位（'+save.ONLINE_STATS_KEY+'），绝不覆盖单人主档。</p>';
  }
  const extraAct=ticketTab==='arcade'&&hasGiftToss()&&mode==='home'
   ?button('play-gifttoss','开启投递屋','secondary')
   :(ticketTab==='speed'&&mode==='home'&&window.RainTutorial?button('tutorial','重玩教学站','secondary'):'');
  open('tickets','车票夹 · 车站荣誉墙',tabsHtml+'<div role="tabpanel">'+bodyHtml+'</div><div class="actions">'+extraAct+button(mode==='result'?'result':'close','返回','primary')+'</div>',{kicker:'雪夜乘车档案',focusSelector:wasTickets?'[data-act="tickets-'+ticketTab+'"]':''});
 }
 function prefs(){
  const d=save.data,p=d.prefs,vol=Math.round(p.volume*100);
  const slotName=save.inCopy?'联机副本':'单人原档';
  const progName=d.run?roomTitle(RainLevels[d.run.room]):(d.journeys?'全线已完成':'尚未出发');
  const summaryHtml='<div class="save-summary"><div><small>当前档案槽</small><strong>'+slotName+'</strong></div><div><small>最近检查点</small><strong>'+esc(progName)+'</strong></div><div><small>已解锁站台</small><strong>'+(d.unlocked+1)+' / '+TOTAL_ROOMS+' 站</strong></div><div><small>雪夜广播</small><strong>'+d.journeys+' 次</strong></div></div>';
  open('prefs','设置与存档',
   summaryHtml+
   '<label class="setting">音量<span class="setting-ctrl"><span id="volume-val" class="setting-val">'+vol+'%</span><input type="range" id="volume" min="0" max="100" value="'+vol+'"></span></label>'+
   [['mute','静音'],['reduced','减少动态效果'],['touch','始终显示触屏按键']].map(([k,s])=>'<label class="setting">'+s+'<input id="setting-'+k+'" type="checkbox" '+(p[k]?'checked':'')+'></label>').join('')+
   '<p>进度在本机浏览器中保存。换设备、移动离线文件或清理浏览器前，可导出 JSON 备份。</p>'+(save.issue?'<p id="storage-warning" class="dialog-notice">'+esc(save.issue)+'</p>':'')+
   '<div class="actions">'+button('export','导出存档')+button('import','导入存档')+(save.recovery?button('recovery','导出原始备份'):'')+(save.data.run?button('new?','从第一站重开','danger'):'')+button(mode==='play'?'pause':'close','返回','primary')+'</div>',
   {kicker:'雪夜电台设置'});
 }
 function downfile(data,name){const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function handle(a){
  audio.wake();audio.play('click');
  if(a==='go'||a==='close'){if(mode==='result'){result();return;}if(a==='go'&&mode==='play'&&window.RainMobile)RainMobile.autoFullscreen();dismiss();return;}
  if(a==='home'||a==='gt-home'){exitGiftToss();return;}
  if(a==='pause'){pause();return;}if(a==='help'){help();return;}
  if(a.startsWith('help-')){help(a.slice(5));return;}
  if(a==='prefs'){pendingImport=null;prefs();return;}
  if(a==='tickets'){tickets();return;}
  if(a.startsWith('tickets-')){tickets(a.slice(8));return;}
  if(a==='play-gifttoss'||a==='gt-replay'){dismiss();startGiftToss();return;}
  if(a==='result'){result();return;}if(a==='tips'){hints();return;}
  if(a==='next'){if(save.data.run)transitionToRoom(save.data.run.room);else menu();return;}
  if(a==='tutorial'){if(window.RainMobile)RainMobile.autoFullscreen();loadRoom(-1);return;}
  if(a==='mute-toggle'){save.data.prefs.mute=!save.data.prefs.mute;applyPrefs();save.write();if(mode==='play'&&dialogName==='pause')pause();return;}
  if(a==='skip-tutorial'){if(window.RainMobile)RainMobile.autoFullscreen();markTutorialDone();if(!save.data.run&&!save.begin())notify(save.issue);transitionToRoom(0);return;}
  if(a==='new?'){open('new-confirm','从第一站重新出发？','<p>当前行程的入口检查点会被替换。已获得的车票、最快纪录和已解锁站台保留。</p><div class="actions">'+button('prefs','取消','primary')+button('new','重新出发','danger')+'</div>',{kicker:'重开行程'});return;}
  if(a==='new'){if(window.RainMobile)RainMobile.autoFullscreen();if(!save.begin())notify(save.issue);loadRoom(0);return;}
  if(a==='reset?'){open('confirm','重新开始本房？','<p>三只猫、芯片和机关将回到入房状态，已完成的站台和车票保留。</p><div class="actions">'+button('pause','返回','primary')+button('reset','重试本房','danger')+'</div>',{kicker:'重置房间'});return;}
  if(a==='reset'){sim.reset();dismiss();hud();toast(selectedRoom===-1?'已回到教学站起点。':'已回到房间入口。');return;}
  if(a.startsWith('replay')){if(window.RainMobile)RainMobile.autoFullscreen();loadRoom(Number(a.slice(-1)),true);return;}
  if(a.startsWith('cmdcat')){const keep=tabFromKey;tactical(Number(a.slice(-1)),keep);return;}
  if(a==='regroup'){sim.action('regroup');dismiss();hud();return;}
  if(a.startsWith('cmd-')){sim.action('command',{cat:commandCat,order:a.slice(4)});dismiss();hud();return;}
  if(a==='export'){
   downfile(JSON.stringify(save.data,null,2),'咪咦嗷-雪夜存档.json');
   dialogBanner('dialog-success','✓ 已导出「咪咦嗷-雪夜存档.json」，请妥善保存备份文件。');
   return;
  }
  if(a==='recovery'){
   downfile(save.recovery||'','咪咦嗷-原始存档.json');
   dialogBanner('dialog-success','✓ 已导出「咪咦嗷-原始存档.json」。');
   return;
  }
  if(a==='import'){$('load-file').value='';$('load-file').click();return;}
  if(a==='accept-import'){try{save.import(pendingImport);menu();notify(save.issue||'已恢复备份中的进度。');}catch(e){prefs();notify(e.message);}pendingImport=null;}
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)handle(b.dataset.act);});
 panel.addEventListener('input',e=>{
  const id=e.target.id,p=save.data.prefs;
  if(id==='volume'){
   p.volume=Number(e.target.value)/100;
   const valEl=$('volume-val');if(valEl)valEl.textContent=Math.round(p.volume*100)+'%';
  }else if(id.startsWith('setting-'))p[id.slice(8)]=e.target.checked;
  else return;
  applyPrefs();save.write();
 });
 $('load-file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>100000){notify('存档文件过大。');return;}
  try{
   pendingImport=await f.text();
   const parsed=JSON.parse(pendingImport);
   const sizeKb=(Math.max(1,Math.round(f.size/102.4))/10).toFixed(1)+' KB';
   const validMeta=parsed&&parsed.version===1&&Number.isInteger(parsed.unlocked)&&parsed.unlocked>=0&&parsed.unlocked<=LAST_ROOM;
   const roomLbl=validMeta?(parsed.run&&Number.isInteger(parsed.run.room)&&RainLevels[parsed.run.room]?roomTitle(RainLevels[parsed.run.room]):'无进行中检查点'):'格式待校验';
   const journeys=Number.isInteger(parsed?.journeys)&&parsed.journeys>=0?parsed.journeys:0;
   open('import-confirm','恢复这个存档？','<p>确认后将采用备份中的站台、纪录和设置，并返回主菜单。</p><div class="import-preview" id="import-preview"></div><div class="actions">'+button('prefs','取消','secondary')+button('accept-import','恢复备份','primary')+'</div>',{kicker:'导入确认'});
   const preview=$('import-preview');
   if(preview){
    const addRow=(label,value)=>{
     const row=document.createElement('div');
     const sm=document.createElement('small');sm.textContent=label;
     const sp=document.createElement('span');sp.textContent=value;
     row.append(sm,sp);preview.append(row);
    };
    addRow('备份文件',`${f.name}（${sizeKb}）`);
    if(validMeta){
     addRow('解锁进度',`已解锁 ${parsed.unlocked+1}/${TOTAL_ROOMS} 站 · 全线 ${journeys} 次`);
     addRow('检查点',roomLbl);
    }else{
     addRow('格式提示','版本或字段异常，点击确认将执行严格校验');
    }
   }
  }catch{pendingImport=null;notify('无法读取该 JSON 文件。');}
 };
 function back(){
  if(dialogName==='briefing'||dialogName==='result'||dialogName==='gt-result')return;
  if(dialogName==='new-confirm'||dialogName==='import-confirm'){pendingImport=null;prefs();return;}
  if(mode==='result'){result();return;}
  if(mode==='play'&&['prefs','help','confirm'].includes(dialogName)){pause();return;}
  dismiss();
 }
 $('dismiss').onclick=back;dlg.addEventListener('cancel',e=>{e.preventDefault();back();});
 $('slot-switch').onclick=()=>{
   try {save.switchSolo();menu();} catch {notify('暂时无法读取这个单人档。');}
 };
 $('key-scheme').onclick=()=>{
  const next=getKeyScheme()==='wasd'?'arrows':'wasd';
  applyKeyScheme(next);
  if(sim)hud();
  if(mode==='play'&&!dlg.open)$('game').focus({preventScroll:true});
 };
 window.addEventListener('mee-yao:copy-open',()=>{
   menu();
   if(save.data.run) start(); else tickets();
 });
 window.addEventListener('mee-yao:home-refresh',refreshHome);
 $('start').onclick=start;
 $('tutorial-btn').onclick=()=>{audio.wake();if(window.RainMobile)RainMobile.autoFullscreen();loadRoom(-1);};
 $('manual').onclick=()=>help();
 $('tickets').onclick=()=>tickets();
 $('prefs').onclick=prefs;
 $('pause').onclick=pause;
 $('plan').onclick=()=>tactical();
 $('solo-mute')?.addEventListener('click',()=>{
  save.data.prefs.mute=!save.data.prefs.mute;
  applyPrefs();save.write();
  if(mode==='play'&&!dlg.open)$('game').focus({preventScroll:true});
 });
 $('hint-top').onclick=hints;
 $('skip-tutorial').onclick=()=>{if(window.RainMobile)RainMobile.autoFullscreen();markTutorialDone();if(!save.data.run&&!save.begin())notify(save.issue);transitionToRoom(0);};
 $('gift-toss-btn')?.addEventListener('click',startGiftToss);
 $('gt-restart')?.addEventListener('click',startGiftToss);
 $('gt-exit')?.addEventListener('click',exitGiftToss);
 [0,1,2].forEach(idx=>{
  $('gt-cat'+idx)?.addEventListener('click',()=>{
   if(mode!=='gifttoss'||!gtSim)return;
   audio.wake();audio.play('click');
   gtSim.selectCat?.(idx);gtCat=idx;gtHud();$('gt-canvas')?.focus({preventScroll:true});
  });
 });
 const gtThrow=$('gt-throw-btn');
 if(gtThrow){
  gtThrow.addEventListener('pointerdown',e=>{
   e.preventDefault();if(mode!=='gifttoss'||!gtSim||dlg.open)return;
   audio.wake();try{gtThrow.setPointerCapture(e.pointerId);}catch(_){}
   gtInput.throwHeld=true;gtSim.action?.('throwStart');
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']){
   gtThrow.addEventListener(ev,()=>{
    if(gtInput.throwHeld){gtInput.throwHeld=false;if(mode==='gifttoss'&&gtSim)gtSim.action?.('throwRelease');}
   });
  }
 }
 $('gt-boost-btn')?.addEventListener('click',()=>{
  if(mode==='gifttoss'&&gtSim&&!dlg.open){audio.wake();gtSim.action?.('bossBoost');$('gt-canvas')?.focus({preventScroll:true});}
 });
 const gtCanvas=$('gt-canvas');
 if(gtCanvas){
  const aimFromDrag=(startX,startY,curX,curY)=>{
   const dx=startX-curX,dy=curY-startY;
   const fwdDx=Math.abs(dx)<8&&curX>startX?curX-startX:dx;
   const dist=Math.hypot(dx,dy);
   const power01=Math.max(0.15,Math.min(1,dist/140));
   const angleRad=Math.max(-1.35,Math.min(-0.15,-Math.atan2(Math.max(12,Math.abs(dy)+18),Math.max(24,Math.abs(fwdDx)+24))));
   return {dist,power01,angleRad};
  };
  gtCanvas.addEventListener('pointerdown',e=>{
   if(mode!=='gifttoss'||!gtSim||dlg.open)return;
   audio.wake();gtCanvas.focus({preventScroll:true});
   try{gtCanvas.setPointerCapture(e.pointerId);}catch(_){}
   gtAimDrag={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,power01:0.2,angleRad:Number.isFinite(gtSim.aimAngle)?gtSim.aimAngle:-0.68};
   gtInput.aimAngle=gtAimDrag.angleRad;
  });
  gtCanvas.addEventListener('pointermove',e=>{
   if(!gtAimDrag||e.pointerId!==gtAimDrag.id)return;
   gtAimDrag.x=e.clientX;gtAimDrag.y=e.clientY;
   const calc=aimFromDrag(gtAimDrag.x0,gtAimDrag.y0,e.clientX,e.clientY);
   gtAimDrag.power01=calc.power01;gtAimDrag.angleRad=calc.angleRad;
   gtInput.aimAngle=calc.angleRad;
  });
  const endAim=e=>{
   if(!gtAimDrag||e.pointerId!==gtAimDrag.id)return;
   const calc=aimFromDrag(gtAimDrag.x0,gtAimDrag.y0,e.clientX,e.clientY);
   gtAimDrag=null;
   delete gtInput.aimAngle;
   if(mode!=='gifttoss'||!gtSim||dlg.open)return;
   if(calc.dist>=12&&typeof gtSim.throwAt==='function')gtSim.throwAt(calc.power01,calc.angleRad);
   else if(gtCat===2)gtSim.action?.('bossBoost');
  };
  gtCanvas.addEventListener('pointerup',endAim);
  gtCanvas.addEventListener('pointercancel',()=>{gtAimDrag=null;delete gtInput.aimAngle;});
 }

 $('game').addEventListener('pointerdown',()=>{if(mode==='celebrate')finishCelebration();else if(mode==='play'&&!dlg.open)$('game').focus({preventScroll:true});});
 const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'jump',KeyJ:'attack',KeyK:'brace',KeyE:'interact',ShiftLeft:'dash',ShiftRight:'dash'};
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(mode==='celebrate'&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();finishCelebration();return;}
   if(mode==='gifttoss'){
    if(dlg.open)return;
    if(embedded&&document.activeElement!==$('gt-canvas'))return;
    if(e.code==='Escape'){e.preventDefault();clearInput();open('gt-pause','礼物投递暂停','<p>投递计时已暂停，随时可以继续或重新开一局。</p><div class="actions">'+button('go','继续投递','primary')+button('gt-replay','重开本局')+button('gt-home','返回主菜单','danger')+'</div>',{kicker:'雪夜礼物投递屋'});return;}
    if(/^(Digit|Numpad)[123]$/.test(e.code)){e.preventDefault();if(!e.repeat&&gtSim){const i=Number(e.code.slice(-1))-1;gtSim.selectCat?.(i);gtCat=i;gtHud();}return;}
    if(e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault();gtInput.up=true;return;}
    if(e.code==='ArrowDown'||e.code==='KeyS'){e.preventDefault();gtInput.down=true;return;}
    if(e.code==='KeyJ'||e.code==='Space'){
     e.preventDefault();if(e.repeat||!gtSim)return;audio.wake();
     if(gtCat===2&&gtSim.action?.('bossBoost'))return;
     gtInput.throwHeld=true;gtSim.action?.('throwStart');
    }
    return;
   }
   if(mode!=='play')return;
   if(dlg.open){if(dialogName==='command'&&e.code==='Tab'&&tabFromKey){e.preventDefault();}return;}
   if(embedded && (e.code==='Tab' || document.activeElement!==$('game')))return;
   if(embedded && e.code==='KeyT'){e.preventDefault();if(!e.repeat)tactical();return;}
   if(e.code==='Escape'){e.preventDefault();pause();return;}
   if(e.code==='Tab'){e.preventDefault();if(!e.repeat)tactical(sim.active,true);return;}
   if(/^(Digit|Numpad)[123]$/.test(e.code)){e.preventDefault();if(!e.repeat)act('switch',Number(e.code.slice(-1))-1);return;}
   const k=bindings[e.code];if(!k)return;e.preventDefault();if(e.repeat)return;
   audio.wake();input(k,e.code,true);if(['jump','brace','interact','attack','dash'].includes(k))act(k,k==='interact'?held:undefined);
 });
 window.addEventListener('keyup',e=>{
  if(mode==='gifttoss'){
   if(e.code==='ArrowUp'||e.code==='KeyW')gtInput.up=false;
   if(e.code==='ArrowDown'||e.code==='KeyS')gtInput.down=false;
   if((e.code==='KeyJ'||e.code==='Space')&&gtInput.throwHeld){gtInput.throwHeld=false;if(gtSim&&!dlg.open)gtSim.action?.('throwRelease');}
   return;
  }
  if(e.code==='Tab'&&tabFromKey){e.preventDefault();dismiss();return;}
  const k=bindings[e.code];if(k)input(k,e.code,false);
 });
 function stopIfAway(){clearInput();if(!embedded&&mode==='play'&&!dlg.open){pause();}}
 window.addEventListener('blur',stopIfAway);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopIfAway();});
 window.addEventListener('storage',e=>{if(e.key===save.COPY_KEY && e.key!==save.KEY){refreshHome();return;}if(e.key===save.KEY&&save.sync(e.newValue)){if(!$('online').hidden){refreshHome();return;}menu();notify('已载入另一窗口保存的进度。');}});
 for(let i=0;i<3;i++){
  const b=document.createElement('button');b.id='cat'+i;b.className='catcard';b.innerHTML=icon(badges[i])+'<b>'+(i+1)+'　'+names[i]+'</b><small></small>';let timer,opened=false;
  b.onpointerdown=e=>{opened=false;if(e.pointerType!=='mouse')timer=setTimeout(()=>{opened=true;tactical(i);},480);};
  for(const ev of ['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>clearTimeout(timer));
  b.onclick=()=>{if(!opened){act('switch',i);if(mode==='play'&&!dlg.open)$('game').focus({preventScroll:true});}opened=false;};$('crew').append(b);
 }
 if(window.RainMobile)soloJoy=RainMobile.bindJoystick($('solo-joy'),{
  allowDown:false,
  onStart:()=>{if(mode!=='play'||dlg.open)return false;audio.wake();$('game').focus({preventScroll:true});return true;},
  onChange:(k,on)=>input(k,'joy-'+k,on)
 });
 $('touch').querySelectorAll('.act-pad [data-key]').forEach(b=>{
  const k=b.dataset.key;
  const off=e=>{b.classList.remove('is-on');input(k,e.pointerId,false);};
  b.onpointerdown=e=>{e.preventDefault();if(mode!=='play'||dlg.open)return;audio.wake();try{b.setPointerCapture(e.pointerId);}catch(_){}b.classList.add('is-on');input(k,e.pointerId,true);act(k,k==='interact'?held:undefined);};
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,off);
 });
 window.addEventListener('error',e=>{console.error('Mee-Yao',e.error||e.message);});
 applyKeyScheme(getKeyScheme());applyPrefs();refreshHome();if(save.issue)notify(save.issue);requestAnimationFrame(renderFrame);
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  const hadCtrl=Boolean(navigator.serviceWorker.controller);let swReloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadCtrl||swReloading||mode!=='home')return;swReloading=true;location.reload();});
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update().catch(()=>{})).catch(()=>{});
 }
})();
