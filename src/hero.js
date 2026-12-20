(function(){
  const canvas=document.getElementById('hero-fx');
  const glCanvas=document.getElementById('hero-gl');
  const cover=document.querySelector('#home .cover');
  if(!canvas||!cover)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;

  const mq=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>!!(mq&&mq.matches)||document.documentElement.dataset.motion==='reduce';
  const homeActive=()=>!document.body.classList.contains('in-game')&&!document.body.classList.contains('in-room')&&!document.body.classList.contains('in-gift-toss')&&!document.hidden;

  const CREW={
    '0':{name:'Goldie',hex:'#f6c46d',glow:'rgba(246, 196, 109, .28)',rgb:[0.965,0.769,0.427],tag:'Goldie · 金铃围巾 · 蓄力横扫送队友越过雪夜断桥',origin:[0.30,0.48]},
    '1':{name:'Bailey',hex:'#8edbd2',glow:'rgba(142, 219, 210, .28)',rgb:[0.557,0.859,0.824],tag:'Bailey · 圣诞毛线帽 · 冰面高速滑铲与抓檐接应',origin:[0.56,0.48]},
    '2':{name:'Boss',hex:'#ff8476',glow:'rgba(255, 132, 118, .28)',rgb:[1.000,0.518,0.463],tag:'Boss · 驯鹿耳机 · 踩中第二拍发出八音雪浪',origin:[0.79,0.44]}
  };

  let activeCat='0';
  const dock=document.getElementById('crew-dock');
  const tagline=document.getElementById('crew-tagline');
  const pills=dock?Array.from(dock.querySelectorAll('[data-hero-cat]')):[];
  for(const p of pills){
    if(p.getAttribute('aria-pressed')==='true'&&CREW[p.dataset.heroCat]){
      activeCat=p.dataset.heroCat;
      break;
    }
  }

  let W=1,H=1,dpr=1;
  const ptr={x:.5,y:.44,tx:.5,ty:.44,active:false};
  const accentCur=[...CREW[activeCat].rgb];
  const waves=[];
  const skillFx=[];
  const bursts2d=[];
  const orbit={rx:.26,ry:.42,vrX:0,vrY:0,pulse:0,dragging:false,moved:0,lx:0,ly:0};
  const SNOW_COUNT=600;
  let totalTris=0;

  window.__heroFxMode='2d';
  window.__hero3dStats={mode:'2d',triangles:0,particles:86};

  // Extract CSS cover URL before toggling .has-gl
  let coverSrc='';
  try{
    const bg=getComputedStyle(cover).backgroundImage||'';
    const m=bg.match(/url\(["']?(data:[^"')]+|[^"')]+)["']?\)/);
    if(m)coverSrc=m[1];
  }catch(_){}

  // Fallback 2D snow particles (rendered only when GL is unavailable)
  const snow2d=Array.from({length:86},(_,i)=>{
    const layer=i<48?0:(i<76?1:2);
    return {
      x:Math.random(),y:Math.random(),
      vx:(Math.random()-.32)*(0.015+layer*0.012),
      vy:0.04+layer*0.048+Math.random()*0.025,
      r:layer===0?(1+Math.random()*1.2):(layer===1?(1.8+Math.random()*1.6):(3.2+Math.random()*2.2)),
      a:layer===0?0.34:(layer===1?0.62:0.32),
      p:Math.random()*6.28
    };
  });

  // Zero-dependency 4x4 column-major matrix math
  function mId(){const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m;}
  function mMul(a,b){
    const o=new Float32Array(16);
    for(let c=0;c<4;c++){
      for(let r=0;r<4;r++){
        o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
      }
    }
    return o;
  }
  function mPersp(fov,aspect,near,far){
    const f=1/Math.tan(fov*0.5),nf=1/(near-far);
    const o=new Float32Array(16);
    o[0]=f/Math.max(aspect,0.1);o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf;
    return o;
  }
  function mTrans(x,y,z){const m=mId();m[12]=x;m[13]=y;m[14]=z;return m;}
  function mScale(s){const m=mId();m[0]=m[5]=m[10]=s;return m;}
  function mRotX(a){const m=mId(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m;}
  function mRotY(a){const m=mId(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
  function mRotZ(a){const m=mId(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m;}

  function vSub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function vCross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function vNorm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
  function pushV(out,p,n){out.push(p[0],p[1],p[2],n[0],n[1],n[2]);}
  function pushTriFlat(out,a,b,c){
    const n=vNorm(vCross(vSub(b,a),vSub(c,a)));
    pushV(out,a,n);pushV(out,b,n);pushV(out,c,n);
  }
  function pushTriOriented(out,a,b,c,center){
    const n0=vCross(vSub(b,a),vSub(c,a));
    const mid=[(a[0]+b[0]+c[0])/3-center[0],(a[1]+b[1]+c[1])/3-center[1],(a[2]+b[2]+c[2])/3-center[2]];
    if(n0[0]*mid[0]+n0[1]*mid[1]+n0[2]*mid[2]<0)pushTriFlat(out,a,c,b);
    else pushTriFlat(out,a,b,c);
  }

  // Procedural 3D meshes ("雪夜轨道星盘 · 猫耳信号仪")
  function buildCrystalCatCore(){
    const out=[];
    const t=(1+Math.sqrt(5))/2;
    const raw=[
      [-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],
      [0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],
      [t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]
    ].map(vNorm);
    const faces=[
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
    ];
    const R=0.33;
    const sub=[];
    for(const [ia,ib,ic] of faces){
      const a=raw[ia],b=raw[ib],c=raw[ic];
      const ab=vNorm([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
      const bc=vNorm([(b[0]+c[0])/2,(b[1]+c[1])/2,(b[2]+c[2])/2]);
      const ca=vNorm([(c[0]+a[0])/2,(c[1]+a[1])/2,(c[2]+a[2])/2]);
      sub.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);
    }
    for(const [a,b,c] of sub){
      pushTriOriented(out,[a[0]*R,a[1]*R*.94,a[2]*R*.86],[b[0]*R,b[1]*R*.94,b[2]*R*.86],[c[0]*R,c[1]*R*.94,c[2]*R*.86],[0,0,0]);
    }
    // Sculpted twin 3D cat-ear prisms crowning the crystal core
    for(const side of [-1,1]){
      const tip=[side*0.33,0.47,0.02];
      const b0=[side*0.10,0.22,0.12];
      const b1=[side*0.29,0.15,0.08];
      const b2=[side*0.27,0.16,-0.11];
      const b3=[side*0.09,0.22,-0.10];
      const ctr=[side*0.20,0.25,0];
      pushTriOriented(out,b0,b1,tip,ctr);
      pushTriOriented(out,b1,b2,tip,ctr);
      pushTriOriented(out,b2,b3,tip,ctr);
      pushTriOriented(out,b3,b0,tip,ctr);
      pushTriOriented(out,b0,b3,b2,ctr);
      pushTriOriented(out,b0,b2,b1,ctr);
    }
    return new Float32Array(out);
  }

  function buildTorusMesh(R,r,segU,segV){
    const out=[];
    function pt(u,v){
      const cu=Math.cos(u),su=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);
      return {
        p:[(R+r*cv)*cu,r*sv,(R+r*cv)*su],
        n:[cv*cu,sv,cv*su]
      };
    }
    for(let i=0;i<segU;i++){
      const u0=(i/segU)*Math.PI*2,u1=((i+1)/segU)*Math.PI*2;
      for(let j=0;j<segV;j++){
        const v0=(j/segV)*Math.PI*2,v1=((j+1)/segV)*Math.PI*2;
        const p00=pt(u0,v0),p10=pt(u1,v0),p11=pt(u1,v1),p01=pt(u0,v1);
        pushV(out,p00.p,p00.n);pushV(out,p10.p,p10.n);pushV(out,p11.p,p11.n);
        pushV(out,p00.p,p00.n);pushV(out,p11.p,p11.n);pushV(out,p01.p,p01.n);
      }
    }
    return new Float32Array(out);
  }

  function buildFacetGem(r){
    const out=[];
    const seg=8;
    const top=[0,r*1.32,0],bot=[0,-r*1.32,0];
    const ctr=[0,0,0];
    for(let i=0;i<seg;i++){
      const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2;
      const p0=[Math.cos(a0)*r,r*0.24,Math.sin(a0)*r];
      const p1=[Math.cos(a1)*r,r*0.24,Math.sin(a1)*r];
      const q0=[Math.cos(a0+0.2)*r*0.72,-r*0.26,Math.sin(a0+0.2)*r*0.72];
      const q1=[Math.cos(a1+0.2)*r*0.72,-r*0.26,Math.sin(a1+0.2)*r*0.72];
      pushTriOriented(out,p0,p1,top,ctr);
      pushTriOriented(out,p0,q0,p1,ctr);
      pushTriOriented(out,p1,q0,q1,ctr);
      pushTriOriented(out,q1,q0,bot,ctr);
    }
    return new Float32Array(out);
  }

  function pushWave(nx,ny,amp){
    if(reduced())return;
    const now=performance.now()*0.001;
    if(waves.length>=4)waves.shift();
    waves.push({x:nx,y:ny,start:now,amp:amp||1});
  }

  function spawnSkillBurst(cat,nx,ny){
    if(reduced())return;
    const now=performance.now()*0.001;
    const cfg=CREW[cat]||CREW['0'];
    skillFx.push({cat,x:nx,y:ny,start:now,dur:cat==='2'?1.25:1.05,hex:cfg.hex,rgb:cfg.rgb});
    if(skillFx.length>6)skillFx.shift();
    if(!glReady){
      for(let i=0;i<16;i++){
        const a=(i/16)*6.283+Math.random()*0.3;
        const sp=42+Math.random()*90;
        bursts2d.push({x:nx*W,y:ny*H,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-16,r:2+Math.random()*2.5,life:0,max:0.55+Math.random()*0.3,col:cfg.hex});
      }
      if(bursts2d.length>72)bursts2d.splice(0,bursts2d.length-72);
    }
  }

  function selectCat(catId,opts={}){
    const key=CREW[catId]?String(catId):'0';
    activeCat=key;
    const cfg=CREW[key];
    cover.style.setProperty('--hero-accent',cfg.hex);
    cover.style.setProperty('--hero-glow',cfg.glow);
    for(const p of pills){
      const on=p.dataset.heroCat===key;
      p.setAttribute('aria-pressed',on?'true':'false');
      if(on&&opts.focus)try{p.focus();}catch(_){}
    }
    if(tagline&&opts.updateTag!==false){
      const activePill=pills.find(p=>p.dataset.heroCat===key);
      tagline.textContent=(activePill&&activePill.dataset.tagline)||cfg.tag;
    }
    if(!opts.silent){
      const o=cfg.origin;
      pushWave(o[0],o[1],1.0);
      spawnSkillBurst(key,o[0],o[1]);
      orbit.vrY+=4.2;
      orbit.vrX+=1.2;
      orbit.pulse=1.0;
    }
    if(opts.sound&&window.RainSound){
      try{
        window.RainSound.wake?.();
        window.RainSound.play?.(key==='0'?'swipe':(key==='1'?'slide':'wave'));
      }catch(_){}
    }
  }

  if(dock){
    dock.addEventListener('click',e=>{
      const btn=e.target&&e.target.closest&&e.target.closest('[data-hero-cat]');
      if(!btn)return;
      selectCat(btn.dataset.heroCat,{sound:true,updateTag:true});
    });
    dock.addEventListener('pointerenter',e=>{
      const btn=e.target&&e.target.closest&&e.target.closest('[data-hero-cat]');
      if(!btn)return;
      const o=(CREW[btn.dataset.heroCat]||CREW['0']).origin;
      ptr.tx=o[0];ptr.ty=o[1];ptr.active=true;
    },true);
    dock.addEventListener('keydown',e=>{
      const idx=pills.indexOf(document.activeElement);
      if(idx<0)return;
      let next=idx;
      if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(idx+1)%pills.length;
      else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(idx-1+pills.length)%pills.length;
      else return;
      e.preventDefault();
      selectCat(pills[next].dataset.heroCat,{focus:true,sound:true,updateTag:true});
    });
  }

  // Interactive button sheen tracking (--mx / --my) & 3D orbit drag physics
  const sheenSel='#start, .home-room, .crew-pills button';
  cover.addEventListener('pointermove',e=>{
    const r=cover.getBoundingClientRect();
    if(r.width>0&&r.height>0){
      ptr.tx=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
      ptr.ty=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
      ptr.active=true;
    }
    if(orbit.dragging){
      const dx=e.clientX-orbit.lx,dy=e.clientY-orbit.ly;
      orbit.lx=e.clientX;orbit.ly=e.clientY;
      orbit.moved+=Math.abs(dx)+Math.abs(dy);
      orbit.ry+=dx*0.011;
      orbit.rx=Math.max(-1.1,Math.min(1.1,orbit.rx+dy*0.009));
      orbit.vrY=dx*0.18;
      orbit.vrX=dy*0.14;
    }
    const btn=e.target&&e.target.closest&&e.target.closest(sheenSel);
    if(btn){
      const br=btn.getBoundingClientRect();
      btn.style.setProperty('--mx',(e.clientX-br.left).toFixed(1)+'px');
      btn.style.setProperty('--my',(e.clientY-br.top).toFixed(1)+'px');
    }
  });
  cover.addEventListener('pointerleave',()=>{
    ptr.tx=.52;ptr.ty=.44;ptr.active=false;
    orbit.dragging=false;
  });
  cover.addEventListener('pointerdown',e=>{
    if(e.target&&e.target.closest&&e.target.closest('button,a'))return;
    orbit.dragging=true;orbit.moved=0;orbit.lx=e.clientX;orbit.ly=e.clientY;
  });
  window.addEventListener('pointerup',e=>{
    if(!orbit.dragging)return;
    orbit.dragging=false;
    if(orbit.moved<10){
      const r=cover.getBoundingClientRect();
      if(r.width>0&&r.height>0){
        const nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
        if(nx>=0&&nx<=1&&ny>=0&&ny<=1){
          pushWave(nx,ny,1.15);
          spawnSkillBurst(activeCat,nx,ny);
          orbit.vrY+=2.4;orbit.pulse=Math.max(orbit.pulse,0.75);
        }
      }
    }
  });
  window.addEventListener('pointercancel',()=>{orbit.dragging=false;});

  // WebGL2/WebGL1 state
  let gl=null,glVer='2d',glReady=false,coverImg=null,tex=null;
  let texW=1280,texH=720;
  let progBg=null,progSnow=null,progMesh=null;
  let vboQuad=null,vboSnow=null;
  let meshCore=null,meshRing1=null,meshRing2=null,meshGem=null;
  let uBg={},uSnow={},uMesh={};

  const VS_BG=`
    attribute vec2 aPos;
    varying vec2 vUv;
    void main(){
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FS_BG=`
    precision highp float;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform vec2 uTexSize;
    uniform vec2 uPointer;
    uniform float uTime;
    uniform vec3 uAccent;
    uniform vec4 uWaves[4];
    varying vec2 vUv;

    vec2 coverUv(vec2 sxTop){
      float arV = max(uRes.x / max(uRes.y, 1.0), 0.01);
      float arT = max(uTexSize.x / max(uTexSize.y, 1.0), 0.01);
      vec2 uv = vec2(sxTop.x, 1.0 - sxTop.y);
      if(arV > arT){
        float scale = arT / arV;
        uv.y = 0.5 + (uv.y - 0.5) * scale;
      }else{
        float scale = arV / arT;
        uv.x = 0.64 + (uv.x - 0.64) * scale;
      }
      return uv;
    }

    void main(){
      vec2 sx = vec2(vUv.x, 1.0 - vUv.y);
      float aspect = uRes.x / max(uRes.y, 1.0);

      // Procedural 2.5D depth parallax
      float skyMask = 1.0 - smoothstep(0.28, 0.56, sx.y);
      float floorMask = smoothstep(0.68, 0.94, sx.y);
      float depth = 0.005 * skyMask + 0.010 * (1.0 - skyMask) + 0.008 * floorMask;
      vec2 pOff = vec2(uPointer.x - 0.5, 0.45 - uPointer.y) * depth;

      // Combine up to 4 refractive chromatic waves
      vec2 waveDisp = vec2(0.0);
      float waveGlow = 0.0;
      for(int i=0; i<4; i++){
        vec4 w = uWaves[i];
        if(w.w > 0.01 && w.z >= 0.0 && w.z < 1.45){
          vec2 delta = vec2((sx.x - w.x) * aspect, sx.y - w.y);
          float d = length(delta);
          float rad = w.z * 0.62;
          float diffR = (d - rad) / 0.030;
          float band = exp(-diffR * diffR);
          float fade = (1.0 - smoothstep(0.32, 1.40, w.z)) * w.w;
          vec2 dir = delta / max(d, 0.001);
          waveDisp += dir * band * fade * 0.0095;
          waveGlow += band * fade;
        }
      }

      vec2 baseUv = coverUv(sx) + vec2(-pOff.x, -pOff.y);
      vec2 chroma = waveDisp * 1.15;
      vec2 uvR = clamp(baseUv + waveDisp + chroma * 0.15, vec2(0.001), vec2(0.999));
      vec2 uvG = clamp(baseUv + waveDisp, vec2(0.001), vec2(0.999));
      vec2 uvB = clamp(baseUv + waveDisp - chroma * 0.15, vec2(0.001), vec2(0.999));

      vec3 col = vec3(
        texture2D(uTex, uvR).r,
        texture2D(uTex, uvG).g,
        texture2D(uTex, uvB).b
      );

      // Subtle upper-sky winter aurora curtain
      float auroraBand = smoothstep(0.02, 0.14, sx.y) * (1.0 - smoothstep(0.24, 0.45, sx.y));
      float auroraSide = smoothstep(0.18, 0.62, sx.x);
      float w1 = 0.5 + 0.5 * sin(sx.x * 7.5 + uTime * 0.28 + sin(sx.y * 9.0 - uTime * 0.18));
      float w2 = 0.5 + 0.5 * cos(sx.x * 13.0 - uTime * 0.21 + w1 * 1.6);
      vec3 aurCol = mix(vec3(0.34, 0.86, 0.88), uAccent, 0.46 + 0.34 * w2);
      col += aurCol * (auroraBand * auroraSide * (0.045 + 0.085 * w1 * w2));

      // Diagonal volumetric sky god-rays descending softly from upper-right skyline
      float rayCoord = sx.x * 0.82 + sx.y * 0.48;
      float rays = pow(max(0.5 + 0.5 * sin(rayCoord * 22.0 + uTime * 0.14), 0.0001), 5.0);
      float rayMask = smoothstep(0.36, 0.72, sx.x) * (1.0 - smoothstep(0.0, 0.62, sx.y));
      col += mix(vec3(0.65, 0.88, 0.96), uAccent, 0.45) * (rays * rayMask * 0.055);

      // Wet rooftop puddle specular shimmer
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float wetZone = smoothstep(0.70, 0.88, sx.y) * smoothstep(0.24, 0.58, lum);
      float rip = 0.5 + 0.5 * sin(sx.x * 92.0 + uTime * 2.5 + sx.y * 36.0);
      float rip2 = 0.5 + 0.5 * cos(sx.x * 145.0 - uTime * 1.9);
      col += mix(uAccent, vec3(0.72, 0.94, 0.98), 0.4) * (wetZone * pow(max(rip * rip2, 0.0001), 1.8) * 0.15);

      // Soft interactive cursor rim haze + refractive wave ring tint
      float cd = length(vec2((sx.x - uPointer.x) * aspect, sx.y - uPointer.y));
      col += uAccent * (exp(-cd * cd * 11.0) * 0.065);
      col += mix(vec3(0.85, 0.96, 1.0), uAccent, 0.65) * (waveGlow * 0.22);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  const VS_SNOW=`
    attribute vec4 aSeed;
    attribute vec2 aExtra;
    uniform float uTime;
    uniform float uDpr;
    uniform vec2 uRes;
    uniform vec2 uPointer;
    varying float vDepth;
    varying float vPhase;
    varying float vGlint;

    void main(){
      float z = aSeed.z;
      float ph = aSeed.w;
      float fall = 0.042 + z * 0.125;
      float drift = (0.012 + z * 0.022);
      float y = fract(aSeed.y + uTime * fall);
      float x = fract(aSeed.x + uTime * drift + sin(uTime * (0.65 + z * 0.9) + ph) * (0.012 + 0.016 * z));

      float aspect = uRes.x / max(uRes.y, 1.0);
      vec2 delta = vec2((x - uPointer.x) * aspect, y - uPointer.y);
      float d = length(delta);
      if(d < 0.24 && d > 0.001){
        float k = (1.0 - d / 0.24);
        k = k * k * (0.018 + z * 0.042);
        vec2 rad = delta / d;
        vec2 tanV = vec2(-rad.y, rad.x);
        x += (rad.x * 0.65 + tanV.x * 0.75) * k / aspect;
        y += (rad.y * 0.65 + tanV.y * 0.75) * k;
      }

      gl_Position = vec4(x * 2.0 - 1.0, (1.0 - y) * 2.0 - 1.0, 0.0, 1.0);
      gl_PointSize = clamp((1.6 + pow(z, 1.55) * 9.0) * aExtra.x * uDpr, 1.5, 22.0);
      vDepth = z;
      vPhase = ph;
      vGlint = aExtra.y;
    }
  `;

  const FS_SNOW=`
    precision highp float;
    uniform float uTime;
    uniform vec3 uAccent;
    varying float vDepth;
    varying float vPhase;
    varying float vGlint;

    void main(){
      vec2 p = gl_PointCoord - 0.5;
      float r = length(p);
      if(r > 0.5) discard;
      float soft = 1.0 - smoothstep(0.10, 0.5, r);
      float bokeh = (1.0 - smoothstep(0.28, 0.5, r)) * (0.55 + 0.45 * smoothstep(0.18, 0.42, r));
      float shape = mix(soft * soft, bokeh, smoothstep(0.68, 0.98, vDepth));

      float twinkle = 0.76 + 0.24 * sin(uTime * 2.4 + vPhase * 3.0);
      if(vGlint > 0.72 && vDepth > 0.45){
        float star = max(exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 5.0),
                         exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 5.0));
        shape = max(shape, star * 0.85 * twinkle);
      }

      vec3 col = mix(vec3(0.90, 0.96, 1.0), uAccent, 0.16 * vDepth);
      float alpha = shape * mix(0.28, 0.70, vDepth) * (vDepth > 0.78 ? 0.62 : 1.0) * twinkle;
      gl_FragColor = vec4(col, alpha);
    }
  `;

  const VS_MESH=`
    attribute vec3 aPos;
    attribute vec3 aNorm;
    uniform mat4 uProj;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    void main(){
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize((uModel * vec4(aNorm, 0.0)).xyz);
      gl_Position = uProj * wp;
    }
  `;

  const FS_MESH=`
    precision highp float;
    uniform vec3 uBaseColor;
    uniform vec3 uRimColor;
    uniform vec3 uSpecColor;
    uniform float uShininess;
    uniform float uEmissive;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    void main(){
      vec3 N = normalize(vNorm);
      vec3 V = normalize(-vWorldPos);
      if(dot(N, V) < 0.0) N = -N;
      vec3 L1 = normalize(vec3(0.58, 0.74, 0.62));
      vec3 H1 = normalize(L1 + V);
      float diff1 = max(dot(N, L1), 0.0);
      float spec1 = pow(max(dot(N, H1), 0.0001), uShininess);

      vec3 L2 = normalize(vec3(-0.72, 0.35, -0.25));
      float diff2 = max(dot(N, L2), 0.0);

      float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.8);
      vec3 amb = uBaseColor * 0.24;
      vec3 key = uBaseColor * diff1 * 0.92 + uSpecColor * spec1 * 0.95;
      vec3 fill = mix(vec3(0.40, 0.78, 0.92), uRimColor, 0.35) * diff2 * 0.38;
      vec3 rim = uRimColor * fresnel * 1.15;
      vec3 col = amb + key + fill + rim + uBaseColor * uEmissive;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compile(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}
    return s;
  }
  function linkProg(vsSrc,fsSrc){
    const vs=compile(gl.VERTEX_SHADER,vsSrc);
    const fs=compile(gl.FRAGMENT_SHADER,fsSrc);
    if(!vs||!fs)return null;
    const p=gl.createProgram();
    gl.attachShader(p,vs);gl.attachShader(p,fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl.deleteProgram(p);return null;}
    return p;
  }
  function makeMeshBuf(data){
    const vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const verts=data.length/6;
    return {vbo,verts,tris:verts/3};
  }

  function initWebGL(){
    if(!glCanvas||!coverSrc||reduced())return false;
    try{
      const opts={alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'};
      gl=glCanvas.getContext('webgl2',opts);
      glVer=gl?'webgl2':'webgl';
      if(!gl)gl=glCanvas.getContext('webgl',opts)||glCanvas.getContext('experimental-webgl',opts);
      if(!gl)return false;

      progBg=linkProg(VS_BG,FS_BG);
      progSnow=linkProg(VS_SNOW,FS_SNOW);
      progMesh=linkProg(VS_MESH,FS_MESH);
      if(!progBg||!progSnow||!progMesh)return false;

      uBg={
        aPos:gl.getAttribLocation(progBg,'aPos'),
        uTex:gl.getUniformLocation(progBg,'uTex'),
        uRes:gl.getUniformLocation(progBg,'uRes'),
        uTexSize:gl.getUniformLocation(progBg,'uTexSize'),
        uPointer:gl.getUniformLocation(progBg,'uPointer'),
        uTime:gl.getUniformLocation(progBg,'uTime'),
        uAccent:gl.getUniformLocation(progBg,'uAccent'),
        uWaves:[0,1,2,3].map(i=>gl.getUniformLocation(progBg,`uWaves[${i}]`))
      };
      uSnow={
        aSeed:gl.getAttribLocation(progSnow,'aSeed'),
        aExtra:gl.getAttribLocation(progSnow,'aExtra'),
        uTime:gl.getUniformLocation(progSnow,'uTime'),
        uDpr:gl.getUniformLocation(progSnow,'uDpr'),
        uRes:gl.getUniformLocation(progSnow,'uRes'),
        uPointer:gl.getUniformLocation(progSnow,'uPointer'),
        uAccent:gl.getUniformLocation(progSnow,'uAccent')
      };
      uMesh={
        aPos:gl.getAttribLocation(progMesh,'aPos'),
        aNorm:gl.getAttribLocation(progMesh,'aNorm'),
        uProj:gl.getUniformLocation(progMesh,'uProj'),
        uModel:gl.getUniformLocation(progMesh,'uModel'),
        uBaseColor:gl.getUniformLocation(progMesh,'uBaseColor'),
        uRimColor:gl.getUniformLocation(progMesh,'uRimColor'),
        uSpecColor:gl.getUniformLocation(progMesh,'uSpecColor'),
        uShininess:gl.getUniformLocation(progMesh,'uShininess'),
        uEmissive:gl.getUniformLocation(progMesh,'uEmissive')
      };

      vboQuad=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,vboQuad);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);

      const snowData=new Float32Array(SNOW_COUNT*6);
      for(let i=0;i<SNOW_COUNT;i++){
        const off=i*6,z=Math.pow(Math.random(),1.45)*0.85+0.15;
        snowData[off]=Math.random();snowData[off+1]=Math.random();snowData[off+2]=z;
        snowData[off+3]=Math.random()*6.283;snowData[off+4]=0.75+Math.random()*0.65;snowData[off+5]=Math.random();
      }
      vboSnow=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,vboSnow);
      gl.bufferData(gl.ARRAY_BUFFER,snowData,gl.STATIC_DRAW);

      meshCore=makeMeshBuf(buildCrystalCatCore());
      meshRing1=makeMeshBuf(buildTorusMesh(0.76,0.036,44,12));
      meshRing2=makeMeshBuf(buildTorusMesh(0.56,0.025,44,12));
      meshGem=makeMeshBuf(buildFacetGem(0.088));
      totalTris=meshCore.tris+meshRing1.tris+meshRing2.tris+meshGem.tris*3;

      tex=gl.createTexture();
      const upload=()=>{
        if(reduced()||!gl||!coverImg||!coverImg.naturalWidth)return;
        texW=coverImg.naturalWidth;texH=coverImg.naturalHeight;
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,coverImg);
        glReady=true;
        window.__heroFxMode=glVer;
        window.__hero3dStats={mode:glVer,triangles:totalTris,particles:SNOW_COUNT};
        renderGL(performance.now()*0.001);
        cover.classList.add('has-gl');
      };

      if(coverImg&&coverImg.complete&&coverImg.naturalWidth){
        upload();
      }else{
        coverImg=new Image();
        coverImg.onload=upload;
        coverImg.onerror=()=>{
          glReady=false;cover.classList.remove('has-gl');
          window.__heroFxMode='2d';
          window.__hero3dStats={mode:'2d',triangles:0,particles:snow2d.length};
        };
        coverImg.src=coverSrc;
      }
      return true;
    }catch(_){
      glReady=false;cover.classList.remove('has-gl');
      window.__heroFxMode='2d';
      window.__hero3dStats={mode:'2d',triangles:0,particles:snow2d.length};
      return false;
    }
  }

  function drawMesh(mesh,model,baseRgb,rimRgb,specRgb,shininess,emissive){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vbo);
    gl.enableVertexAttribArray(uMesh.aPos);
    gl.vertexAttribPointer(uMesh.aPos,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(uMesh.aNorm);
    gl.vertexAttribPointer(uMesh.aNorm,3,gl.FLOAT,false,24,12);
    gl.uniformMatrix4fv(uMesh.uModel,false,model);
    gl.uniform3f(uMesh.uBaseColor,baseRgb[0],baseRgb[1],baseRgb[2]);
    gl.uniform3f(uMesh.uRimColor,rimRgb[0],rimRgb[1],rimRgb[2]);
    gl.uniform3f(uMesh.uSpecColor,specRgb[0],specRgb[1],specRgb[2]);
    gl.uniform1f(uMesh.uShininess,shininess);
    gl.uniform1f(uMesh.uEmissive,emissive);
    gl.drawArrays(gl.TRIANGLES,0,mesh.verts);
  }

  function sculptureAnchor(){
    const aspect=W/Math.max(1,H);
    const compact=H<480||aspect>1.9;
    return compact?{ndcX:-0.01,ndcY:0.68,sc:0.34,auraR:0.072}:{ndcX:0.00,ndcY:0.62,sc:0.42,auraR:0.085};
  }

  function renderGL(now){
    if(!gl||!glReady)return;
    const shaderT=now%3600;
    const pw=Math.max(1,glCanvas.width),ph=Math.max(1,glCanvas.height);
    gl.viewport(0,0,pw,ph);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);

    // Pass 1: Cover shader + aurora + god-rays + puddle shimmer + refractive shockwaves
    gl.useProgram(progBg);
    gl.bindBuffer(gl.ARRAY_BUFFER,vboQuad);
    gl.enableVertexAttribArray(uBg.aPos);
    gl.vertexAttribPointer(uBg.aPos,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(uBg.uTex,0);
    gl.uniform2f(uBg.uRes,W,H);
    gl.uniform2f(uBg.uTexSize,texW,texH);
    gl.uniform2f(uBg.uPointer,ptr.x,ptr.y);
    gl.uniform1f(uBg.uTime,shaderT);
    gl.uniform3f(uBg.uAccent,accentCur[0],accentCur[1],accentCur[2]);
    for(let i=waves.length-1;i>=0;i--)if(now-waves[i].start>1.45)waves.splice(i,1);
    for(let i=0;i<4;i++){
      const w=waves[i];
      if(w)gl.uniform4f(uBg.uWaves[i],w.x,w.y,now-w.start,w.amp);
      else gl.uniform4f(uBg.uWaves[i],0,0,-1,0);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);

    // Pass 2: GPU 3D bokeh/crystal snow point sprites
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    gl.useProgram(progSnow);
    gl.bindBuffer(gl.ARRAY_BUFFER,vboSnow);
    gl.enableVertexAttribArray(uSnow.aSeed);
    gl.vertexAttribPointer(uSnow.aSeed,4,gl.FLOAT,false,24,0);
    if(uSnow.aExtra>=0){
      gl.enableVertexAttribArray(uSnow.aExtra);
      gl.vertexAttribPointer(uSnow.aExtra,2,gl.FLOAT,false,24,16);
    }
    gl.uniform1f(uSnow.uTime,shaderT);
    gl.uniform1f(uSnow.uDpr,dpr);
    gl.uniform2f(uSnow.uRes,W,H);
    gl.uniform2f(uSnow.uPointer,ptr.x,ptr.y);
    gl.uniform3f(uSnow.uAccent,accentCur[0],accentCur[1],accentCur[2]);
    gl.drawArrays(gl.POINTS,0,SNOW_COUNT);
    gl.disableVertexAttribArray(uSnow.aSeed);
    if(uSnow.aExtra>=0)gl.disableVertexAttribArray(uSnow.aExtra);

    // Pass 3: Real depth-tested GPU 3D Lit Sculpture ("雪夜轨道星盘 · 猫耳信号仪")
    if(W>=560&&H>=360&&meshCore){
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(progMesh);

      const fov=0.66,aspect=W/Math.max(1,H),dist=5.4;
      const proj=mPersp(fov,aspect,0.5,25);
      gl.uniformMatrix4fv(uMesh.uProj,false,proj);

      // Anchor sculpture cleanly in pure open upper-center night sky above the cats
      const anc=sculptureAnchor();
      const halfH=dist*Math.tan(fov*0.5);
      const tx=anc.ndcX*halfH*aspect;
      const ty=anc.ndcY*halfH+Math.sin(shaderT*1.15)*0.04;
      const sc=anc.sc*(1+orbit.pulse*0.08);
      const baseTiltX=orbit.rx+(ptr.y-0.44)*0.45;
      const baseTiltY=orbit.ry+(ptr.x-0.5)*0.65;
      const root=mMul(mTrans(tx,ty,-dist),mScale(sc));

      // Core crystal + twin cat ears
      const mCore=mMul(root,mMul(mRotX(baseTiltX),mRotY(baseTiltY*1.15)));
      drawMesh(meshCore,mCore,
        [accentCur[0]*0.82+0.12,accentCur[1]*0.82+0.12,accentCur[2]*0.82+0.12],
        [Math.min(1,accentCur[0]+0.22),Math.min(1,accentCur[1]+0.22),Math.min(1,accentCur[2]+0.22)],
        [1.0,0.98,0.92],46,0.22+orbit.pulse*0.42
      );

      // Outer brass gyroscope torus ring
      const mR1=mMul(root,mMul(mRotX(baseTiltX+0.58+Math.sin(now*0.42)*0.12),mMul(mRotZ(0.32),mRotY(now*0.55+baseTiltY*0.6))));
      drawMesh(meshRing1,mR1,[0.84,0.68,0.38],[1.0,0.88,0.62],[1.0,0.96,0.84],58,0.08+orbit.pulse*0.18);

      // Inner ice-silver gyroscope torus ring
      const mR2=mMul(root,mMul(mRotX(baseTiltX-0.74),mMul(mRotZ(-0.55+now*0.24),mRotY(-now*0.78+baseTiltY*0.45))));
      drawMesh(meshRing2,mR2,[0.48,0.78,0.86],[0.78,0.98,1.0],[0.96,1.0,1.0],64,0.10+orbit.pulse*0.20);

      // Three orbiting faceted lantern gems for Goldie / Bailey / Boss
      const gemCols=[CREW['0'].rgb,CREW['1'].rgb,CREW['2'].rgb];
      for(let g=0;g<3;g++){
        const ang=now*0.95+g*(Math.PI*2/3);
        const rad=0.96;
        const gx=Math.cos(ang)*rad,gy=Math.sin(ang*2.0)*0.22,gz=Math.sin(ang)*rad;
        const gm=mMul(root,mMul(mRotX(baseTiltX*0.7),mMul(mTrans(gx,gy,gz),mRotY(now*2.2+g))));
        const on=String(g)===activeCat;
        drawMesh(meshGem,gm,gemCols[g],[1,1,1],[1,0.98,0.94],52,on?0.55+orbit.pulse*0.35:0.20);
      }

      gl.disableVertexAttribArray(uMesh.aPos);
      gl.disableVertexAttribArray(uMesh.aNorm);
      gl.disable(gl.DEPTH_TEST);
    }
  }

  function resize(){
    const r=cover.getBoundingClientRect();
    W=Math.max(1,r.width);H=Math.max(1,r.height);
    dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(glCanvas){
      glCanvas.width=Math.round(W*dpr);
      glCanvas.height=Math.round(H*dpr);
    }
  }

  function drawStringLights(now,anim){
    if(W<320)return;
    const bulbs=11,y0=Math.max(16,H*0.042),xStart=W*0.05,xEnd=W*0.76,acc=CREW[activeCat].hex;
    ctx.save();
    ctx.strokeStyle='rgba(128, 172, 188, 0.24)';ctx.lineWidth=1.1;ctx.beginPath();
    for(let i=0;i<=28;i++){
      const t=i/28,x=xStart+(xEnd-xStart)*t,sway=anim?Math.sin(now*1.1+t*4)*1.4:0;
      const y=y0+Math.sin(t*Math.PI)*11+sway;
      i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.stroke();
    for(let i=1;i<bulbs;i++){
      const t=i/bulbs,x=xStart+(xEnd-xStart)*t,sway=anim?Math.sin(now*1.1+t*4)*1.4:0;
      const y=y0+Math.sin(t*Math.PI)*11+sway,pulse=anim?(0.68+0.32*Math.sin(now*2.3+i*1.15)):0.82;
      const warm=i%3===1?acc:'#ffe09a';
      const g=ctx.createRadialGradient(x,y+2,0,x,y+2,16);
      g.addColorStop(0,warm);g.addColorStop(0.35,`rgba(255, 224, 154, ${(0.24*pulse).toFixed(3)})`);g.addColorStop(1,'rgba(255, 224, 154, 0)');
      ctx.globalAlpha=0.72*pulse;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y+2,16,0,6.283);ctx.fill();
      ctx.globalAlpha=0.9*pulse;ctx.fillStyle='#fff9e8';ctx.beginPath();ctx.arc(x,y+2,2.2,0,6.283);ctx.fill();
    }
    ctx.restore();
  }

  function drawSculptureAura(now){
    if(!glReady||W<560||H<360)return;
    const anc=sculptureAnchor();
    const cx=W*(0.5+anc.ndcX*0.5),cy=H*(0.5-anc.ndcY*0.5),rad=Math.min(W,H)*anc.auraR*(1+orbit.pulse*0.2);
    ctx.save();
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,rad);
    g.addColorStop(0,`rgba(${Math.round(accentCur[0]*255)},${Math.round(accentCur[1]*255)},${Math.round(accentCur[2]*255)},${(0.18+orbit.pulse*0.18).toFixed(3)})`);
    g.addColorStop(0.55,'rgba(125,229,234,0.06)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,rad,0,6.283);ctx.fill();
    ctx.restore();
  }

  function rot3(p,rx,ry,rz){
    let x=p[0],y=p[1],z=p[2];
    const cz=Math.cos(rz),sz=Math.sin(rz);let x1=x*cz-y*sz,y1=x*sz+y*cz;x=x1;y=y1;
    const cy=Math.cos(ry),sy=Math.sin(ry);let x2=x*cy+z*sy,z2=-x*sy+z*cy;x=x2;z=z2;
    const cx=Math.cos(rx),sx=Math.sin(rx);let y3=y*cx-z*sx,z3=y*sx+z*cx;y=y3;z=z3;
    return [x,y,z];
  }

  function draw3dSkillFx(now){
    if(!skillFx.length)return;
    ctx.save();
    for(let i=skillFx.length-1;i>=0;i--){
      const f=skillFx[i],u=(now-f.start)/f.dur;
      if(u>=1){skillFx.splice(i,1);continue;}
      const ease=1-Math.pow(1-u,2.4),alpha=(1-u)*0.82;
      const cx=f.x*W,cy=f.y*H,maxR=Math.min(W,H)*(f.cat==='2'?0.22:0.17)*ease+16;
      ctx.strokeStyle=f.hex;ctx.fillStyle=f.hex;
      if(f.cat==='0'){
        for(let k=0;k<2;k++){
          ctx.globalAlpha=alpha*(k?0.5:0.85);ctx.lineWidth=k?1.5:2.8;ctx.beginPath();
          for(let s=0;s<=22;s++){
            const th=-1.1+s/22*2.2+k*0.6+u*1.8;
            const p=rot3([Math.cos(th),Math.sin(th),0],0.75,0.4+k*0.8,u*1.4);
            const ps=3.2/(3.2-p[2]),x=cx+p[0]*maxR*ps,y=cy+p[1]*maxR*ps;
            s===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
      }else if(f.cat==='1'){
        for(let k=0;k<8;k++){
          const th=(k/8)*6.283+u*1.1;
          const p1=rot3([Math.cos(th)*0.45,Math.sin(th)*0.45,0],0.65,-0.5,u);
          const p2=rot3([Math.cos(th)*1.05,Math.sin(th)*1.05,0],0.65,-0.5,u);
          const s1=3.2/(3.2-p1[2]),s2=3.2/(3.2-p2[2]);
          ctx.globalAlpha=alpha*(p2[2]>0?0.9:0.45);ctx.lineWidth=1.9;
          ctx.beginPath();ctx.moveTo(cx+p1[0]*maxR*s1,cy+p1[1]*maxR*s1);ctx.lineTo(cx+p2[0]*maxR*s2,cy+p2[1]*maxR*s2);ctx.stroke();
        }
      }else{
        for(let k=0;k<3;k++){
          const rk=maxR*(0.52+k*0.24);
          ctx.globalAlpha=alpha*(1-k*0.24);ctx.lineWidth=2.1-k*0.4;ctx.beginPath();
          for(let s=0;s<=36;s++){
            const th=(s/36)*6.283,wob=1+0.08*Math.sin(th*6-now*10);
            const p=rot3([Math.cos(th)*wob,Math.sin(th)*wob,0],0.88,0.25,k*0.4);
            const ps=3.2/(3.2-p[2]),x=cx+p[0]*rk*ps,y=cy+p[1]*rk*ps;
            s===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function draw2dFallback(dt,now,anim){
    if(anim&&!glReady){
      ctx.save();
      for(const f of snow2d){
        f.x=(f.x+f.vx*dt+Math.sin(now*1.1+f.p)*0.0025+1)%1;
        f.y=(f.y+f.vy*dt)%1;
        ctx.globalAlpha=f.a;
        ctx.fillStyle=f.r>3?'rgba(214, 240, 250, 0.72)':'#eef8ff';
        ctx.beginPath();ctx.arc(f.x*W,f.y*H,f.r,0,6.283);ctx.fill();
      }
      ctx.restore();
    }
    if(bursts2d.length){
      ctx.save();
      for(let i=bursts2d.length-1;i>=0;i--){
        const b=bursts2d[i];b.life+=dt;
        if(b.life>=b.max){bursts2d.splice(i,1);continue;}
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=90*dt;
        ctx.globalAlpha=(1-b.life/b.max)*0.85;ctx.fillStyle=b.col;
        ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.283);ctx.fill();
      }
      ctx.restore();
    }
  }

  let raf=0,last=0;
  function frame(ts){
    raf=0;
    if(!homeActive()||reduced())return;
    const now=ts*0.001;
    const dt=last?Math.min(0.05,Math.max(0.001,now-last)):0.016;
    last=now;

    const s=1-Math.exp(-dt*7.5);
    ptr.x+=(ptr.tx-ptr.x)*s;
    ptr.y+=(ptr.ty-ptr.y)*s;
    const targetRgb=CREW[activeCat].rgb;
    for(let i=0;i<3;i++)accentCur[i]+=(targetRgb[i]-accentCur[i])*s;

    if(!orbit.dragging){
      const damp=Math.exp(-dt*2.8);
      orbit.ry+=(0.36+orbit.vrY)*dt;
      orbit.rx=Math.max(-1.05,Math.min(1.05,orbit.rx+orbit.vrX*dt));
      orbit.vrY*=damp;orbit.vrX*=damp;
    }
    orbit.pulse*=Math.exp(-dt*3.4);

    if(glReady)renderGL(now);

    ctx.clearRect(0,0,W,H);
    drawSculptureAura(now);
    drawStringLights(now,true);
    draw3dSkillFx(now);
    draw2dFallback(dt,now,true);

    raf=requestAnimationFrame(frame);
  }

  function renderStatic(){
    if(raf){cancelAnimationFrame(raf);raf=0;}
    last=0;
    cover.classList.remove('has-gl');
    window.__heroFxMode='2d';
    window.__hero3dStats={mode:'2d',triangles:0,particles:snow2d.length};
    ctx.clearRect(0,0,W,H);
    drawStringLights(0,false);
  }

  function syncLoop(){
    if(reduced()){renderStatic();return;}
    if(homeActive()){
      if(!gl&&glCanvas)initWebGL();
      if(glReady&&!cover.classList.contains('has-gl')){
        cover.classList.add('has-gl');
        window.__heroFxMode=glVer;
        window.__hero3dStats={mode:glVer,triangles:totalTris,particles:SNOW_COUNT};
      }
      if(!raf){last=0;raf=requestAnimationFrame(frame);}
    }else{
      if(raf){cancelAnimationFrame(raf);raf=0;}
      last=0;
    }
  }

  if(glCanvas){
    glCanvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();glReady=false;cover.classList.remove('has-gl');
      window.__heroFxMode='2d';
      window.__hero3dStats={mode:'2d',triangles:0,particles:snow2d.length};
    });
    glCanvas.addEventListener('webglcontextrestored',()=>{
      gl=null;progBg=null;progSnow=null;progMesh=null;meshCore=null;
      if(!reduced()&&homeActive())initWebGL();
    });
  }

  if(window.ResizeObserver)new ResizeObserver(()=>{resize();if(reduced())renderStatic();else if(homeActive()&&glReady)renderGL(performance.now()*0.001);}).observe(cover);
  window.addEventListener('resize',()=>{resize();if(reduced())renderStatic();});
  document.addEventListener('visibilitychange',syncLoop);
  if(mq&&mq.addEventListener)mq.addEventListener('change',syncLoop);
  if(window.MutationObserver){
    new MutationObserver(syncLoop).observe(document.body,{attributes:true,attributeFilter:['class']});
    new MutationObserver(syncLoop).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  }

  resize();
  selectCat(activeCat,{silent:true,updateTag:false});
  syncLoop();
})();
