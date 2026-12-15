window.RainMobile=(()=>{
 const DOC=document;
 const BLOCK_SEL='#home .cover, #play, #online, #gift-toss, #touch, #net-controls, .joy-zone, .act-pad, .catcard, .stage-bubble, .net-hud, canvas';
 const EDIT_SEL='input, textarea, select, [contenteditable="true"], [data-allow-select="true"]';
 const isEditable=t=>!!(t&&t.closest&&t.closest(EDIT_SEL));
 let userExited=false;
 let lastFs=false;

 function clamp(v,min,max){return v<min?min:v>max?max:v;}

 function isFullscreen(){
  return !!(DOC.fullscreenElement||DOC.webkitFullscreenElement||DOC.msFullscreenElement);
 }

 function hasFullscreenApi(){
  const el=DOC.documentElement;
  return !!(el&&(el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen));
 }

 function isStandaloneTouch(){
  try{if(window.parent!==window)return false;}catch(_){return false;}
  return !!(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches);
 }

 function syncFullscreenUi(){
  const fs=isFullscreen();
  if(!fs&&lastFs)userExited=true;
  lastFs=fs;
  DOC.body.classList.toggle('is-fullscreen',fs);
  DOC.body.classList.toggle('no-fullscreen-api',!hasFullscreenApi());
  DOC.querySelectorAll('[data-fullscreen-btn]').forEach(btn=>{
   btn.setAttribute('aria-pressed',String(fs));
   btn.textContent=fs?'退出全屏':'全屏';
   btn.setAttribute('aria-label',fs?'退出全屏':'进入全屏');
  });
 }

 async function enterFullscreen(){
  const el=DOC.documentElement;
  const req=el&&(el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen);
  if(!req)return false;
  try{
   const res=req.call(el,{navigationUI:'hide'});
   if(res&&typeof res.then==='function')await res;
  }catch(_){
   try{
    const res2=req.call(el);
    if(res2&&typeof res2.then==='function')await res2;
   }catch(__){return false;}
  }
  try{
   if(screen.orientation&&typeof screen.orientation.lock==='function'){
    await screen.orientation.lock('landscape');
   }
  }catch(_){}
  syncFullscreenUi();
  return isFullscreen();
 }

 async function exitFullscreen(){
  const ex=DOC.exitFullscreen||DOC.webkitExitFullscreen||DOC.msExitFullscreen;
  if(!ex)return false;
  try{
   const res=ex.call(DOC);
   if(res&&typeof res.then==='function')await res;
  }catch(_){return false;}
  try{
   if(screen.orientation&&typeof screen.orientation.unlock==='function'){
    screen.orientation.unlock();
   }
  }catch(_){}
  syncFullscreenUi();
  return !isFullscreen();
 }

 async function autoFullscreen(){
  if(!isStandaloneTouch()||userExited||isFullscreen())return false;
  return enterFullscreen();
 }

 async function toggleFullscreen(){
  if(isFullscreen()){
   userExited=true;
   return exitFullscreen();
  }
  userExited=false;
  return enterFullscreen();
 }

 function isBlockedSurface(target){
  if(!target||!target.closest||isEditable(target))return false;
  if(DOC.body.classList.contains('in-game')||DOC.body.classList.contains('in-live-room')||DOC.body.classList.contains('in-gift-toss'))return true;
  return !!target.closest(BLOCK_SEL);
 }

 const blockContext=e=>{if(!isEditable(e.target))e.preventDefault();};
 DOC.addEventListener('contextmenu',blockContext,{capture:true,passive:false});
 window.addEventListener('contextmenu',blockContext,{capture:true,passive:false});

 DOC.addEventListener('selectstart',e=>{
  if(isBlockedSurface(e.target))e.preventDefault();
 },{capture:true});

 DOC.addEventListener('dragstart',e=>{
  if(isBlockedSurface(e.target))e.preventDefault();
 },{capture:true});

 for(const ev of ['fullscreenchange','webkitfullscreenchange','MSFullscreenChange']){
  DOC.addEventListener(ev,syncFullscreenUi);
 }
 DOC.addEventListener('click',e=>{
  const btn=e.target&&e.target.closest?e.target.closest('[data-fullscreen-btn]'):null;
  if(!btn)return;
  e.preventDefault();
  toggleFullscreen();
  if(e.detail>0){
   const g=DOC.body.classList.contains('in-live-room')?DOC.getElementById('net-game'):DOC.body.classList.contains('in-gift-toss')?DOC.getElementById('gt-canvas'):DOC.getElementById('game');
   if(g&&!g.closest('[hidden]'))g.focus({preventScroll:true});
  }
 });
 if(DOC.readyState==='loading')DOC.addEventListener('DOMContentLoaded',syncFullscreenUi,{once:true});
 else syncFullscreenUi();

 function bindJoystick(zoneEl,opts={}){
  if(!zoneEl)return{reset(){}};
  const baseEl=zoneEl.querySelector('.joy-base');
  const allowDown=!!opts.allowDown;
  const keys=allowDown?['left','right','down']:['left','right'];
  const state={left:false,right:false,down:false};
  let activeId=null;
  let baseX=0;
  let baseY=0;
  let baseR=48;
  let zoneRect=null;

  function applyVars(bx,by,jx,jy){
   zoneEl.style.setProperty('--bx',bx.toFixed(1)+'px');
   zoneEl.style.setProperty('--by',by.toFixed(1)+'px');
   zoneEl.style.setProperty('--jx',jx.toFixed(1)+'px');
   zoneEl.style.setProperty('--jy',jy.toFixed(1)+'px');
  }

  function syncDirs(next){
   for(const k of keys){
    const on=!!next[k];
    if(on!==state[k]){
     state[k]=on;
     if(opts.onChange)opts.onChange(k,on);
    }
    zoneEl.classList.toggle('dir-'+k,on);
    const btn=zoneEl.querySelector('.joy-'+k);
    if(btn)btn.classList.toggle('is-on',on);
   }
  }

  function updateFromDelta(dx,dy,forcedDir){
   const maxR=Math.max(24,baseR*0.64);
   const dist=Math.hypot(dx,dy);
   const scale=dist>maxR?maxR/dist:1;
   applyVars(
    baseX-(zoneRect?zoneRect.width/2:0),
    baseY-(zoneRect?zoneRect.height/2:0),
    dx*scale,
    dy*scale
   );
   const next={left:false,right:false,down:false};
   const deadX=12;
   const deadDown=22;
   if(forcedDir&&Math.abs(dx)<deadX&&(!allowDown||dy<deadDown)){
    next[forcedDir]=true;
   }else{
    if(dx<-deadX&&(!allowDown||dy<=Math.abs(dx)*1.35))next.left=true;
    else if(dx>deadX&&(!allowDown||dy<=Math.abs(dx)*1.35))next.right=true;
    if(allowDown&&dy>deadDown&&dy>Math.abs(dx)*0.8)next.down=true;
   }
   syncDirs(next);
  }

  function reset(){
   activeId=null;
   zoneEl.classList.remove('is-active');
   applyVars(0,0,0,0);
   syncDirs({left:false,right:false,down:false});
  }

  zoneEl.addEventListener('pointerdown',e=>{
   if(activeId!==null&&activeId!==e.pointerId)return;
   if(e.pointerType==='mouse'&&e.button!==0)return;
   e.preventDefault();
   if(opts.onStart&&opts.onStart(e)===false)return;
   activeId=e.pointerId;
   try{zoneEl.setPointerCapture(e.pointerId);}catch(_){}
   zoneRect=zoneEl.getBoundingClientRect();
   const bRect=baseEl?baseEl.getBoundingClientRect():null;
   baseR=bRect&&bRect.width>0?bRect.width/2:48;
   const px=e.clientX-zoneRect.left;
   const py=e.clientY-zoneRect.top;
   const dirBtn=e.target&&e.target.closest?e.target.closest('.joy-dir'):null;
   const forcedDir=dirBtn?(dirBtn.dataset.key||dirBtn.dataset.control||''):'';
   zoneEl.classList.add('is-active');
   if(dirBtn){
    baseX=zoneRect.width/2;
    baseY=zoneRect.height/2;
    let dx=px-baseX;
    let dy=py-baseY;
    if(Math.hypot(dx,dy)<18){
     dx=forcedDir==='left'?-30:forcedDir==='right'?30:0;
     dy=forcedDir==='down'?30:0;
    }
    updateFromDelta(dx,dy,forcedDir);
   }else{
    const margin=Math.min(baseR*0.72,zoneRect.width*0.36);
    const marginY=Math.min(baseR*0.72,zoneRect.height*0.38);
    baseX=clamp(px,margin,Math.max(margin,zoneRect.width-margin));
    baseY=clamp(py,marginY,Math.max(marginY,zoneRect.height-marginY));
    updateFromDelta(px-baseX,py-baseY,'');
   }
  });

  zoneEl.addEventListener('pointermove',e=>{
   if(e.pointerId!==activeId||!zoneRect)return;
   e.preventDefault();
   const px=e.clientX-zoneRect.left;
   const py=e.clientY-zoneRect.top;
   updateFromDelta(px-baseX,py-baseY,'');
  });

  for(const ev of ['pointerup','pointercancel','lostpointercapture']){
   zoneEl.addEventListener(ev,e=>{
    if(e.pointerId===activeId)reset();
   });
  }
  window.addEventListener('blur',reset);
  DOC.addEventListener('visibilitychange',()=>{if(DOC.hidden)reset();});

  return{reset};
 }

 return{autoFullscreen,toggleFullscreen,isFullscreen,bindJoystick};
})();
