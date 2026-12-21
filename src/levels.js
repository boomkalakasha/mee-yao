/* All positions are in world pixels. Entity y anchors are at the pads/feet. */
(() => {
  'use strict';
  const deck = (x, y, w, kind = 'stone', gate, surface) => ({ x, y, w, h: kind === 'net' ? 10 : 20, kind, gate, ...(surface ? { surface } : {}) });
  const plate = (id, x, y, w, label, auxiliary = false, opens, group) => ({ id, x, y, w, label, auxiliary, ...(opens ? { opens } : {}), ...(group ? { group } : {}) });
  const ladder = (x, y, topX, topY, gate) => ({ x, y, topX, topY, gate });
  const pad = (id, x, y, w = 38) => ({ id, x, y, w });
  const gift = (id, x, y, label) => ({ id, x, y, label });
  window.RainTutorial = {
    id: 'warmup', title: '启程教学站', snowTitle: '启程雪夜教学站', snowEn: 'SNOWY TRAINING DOCK', stationName: '教学站', isTutorial: true, width: 1260, height: 540, wind: -0.20,
    objective: '按指引完成移动、跳跃、换猫、接招放桥，带领全员到出口领取圣诞猫条。',
    hint: '按 ←/→ 移动并按空格跳跃 → 按 3 切 Boss → 按 K 接招 → 按 1 切 Goldie 按 J 送它过桥 → 右侧出口按 E 领猫条！',
    walkthrough: [
      { id: 'move', text: '1/5 先用 ← →（或 A D）移动，再按 空格 跳一下热身' },
      { id: 'switch', text: '2/5 按 3 切换操控戴驯鹿角红耳机的 Boss' },
      { id: 'brace', text: '3/5 确认 Boss 面朝左侧（←），按 K 压低身体进入接招姿态' },
      { id: 'relay', text: '4/5 按 1 切回 Goldie，站到 Boss 左侧面对它按 J，一爪送它踩下黄铜踏板' },
      { id: 'treat', text: '5/5 断桥落下！带齐三只猫与芯片走到右侧出口，按 E 领取圣诞猫条正式出发' }
    ],
    spawns: [[270, 412, 1], [200, 412, 1], [346, 412, -1]],
    platforms: [deck(0, 412, 430), deck(610, 412, 650), deck(429, 412, 183, 'bridge', 'bridge'), deck(416, 503, 210, 'net')],
    plates: [plate('signal', 620, 412, 195, '教学放桥踏板')],
    giftPads: [],
    collectibles: [gift('w-gift1', 520, 295, '初雪礼盒')],
    crates: [{ x: 118, y: 412, w: 32, h: 27 }],
    ladders: [ladder(438, 503, 398, 412), ladder(592, 503, 398, 412)],
    switches: [], hazards: [], exit: { x: 1000, y: 412, w: 220 },
    signs: [{x:263,y:337,text:'接招教学线'},{x:715,y:330,text:'放桥踏板'},{x:1110,y:327,text:'圣诞猫条 · 出口'}]
  };
  window.RainLevels = [
    {
      id: 'raindock', title: '雨棚候车台', snowTitle: '落雪候车台', snowEn: 'SNOWFALL PLATFORM', stationName: '候车台', width: 1260, height: 540, wind: -0.28,
      objective: '送一只猫跃上黄铜踏板，放下断桥，全员到达检票门。',
      hint: '按 3 选 Boss，面向左按 K 接招；按 1 切回 Goldie，按 J 把它送过沟。',
      walkthrough: [
        { id: 'brace', text: '按 3 选 Boss，站在左岸边缘面朝左侧，按 K 进入接招姿态' },
        { id: 'launch', text: '按 1 切回 Goldie，站在 Boss 左侧轻按 J 横扫，将 Boss 送过断桥踩下黄铜踏板' },
        { id: 'exit', text: '断桥落下后，确保 3 只猫和发光录音芯片齐聚右侧出口，按 E 领取圣诞猫条' }
      ],
      spawns: [[270, 412, 1], [201, 412, 1], [346, 412, -1]],
      platforms: [deck(0, 412, 418), deck(623, 412, 637), deck(417, 412, 207, 'bridge', 'bridge'), deck(404, 503, 234, 'net'), deck(855, 310, 145, 'ledge', undefined, 'ice')],
      plates: [plate('signal', 626, 412, 191, '放桥踏板')],
      giftPads: [pad('r-pad1', 845, 412, 38)],
      collectibles: [gift('r-gift1', 520, 288, '断桥雪星'), gift('r-gift2', 928, 278, '冰檐礼盒')],
      crates: [{ x: 118, y: 412, w: 32, h: 27 }],
      ladders: [ladder(429, 503, 395, 412), ladder(604, 503, 395, 412)],
      switches: [], hazards: [], exit: { x: 1020, y: 412, w: 220 },
      signs: [{x:263,y:337,text:'接力起跳线'},{x:710,y:330,text:'放桥踏板'},{x:1135,y:327,text:'圣诞猫条 · 检票口'}]
    },
    {
      id: 'ticketbay', title: '检票夹层', snowTitle: '暖灯检票夹层', snowEn: 'LANTERN TICKET BAY', stationName: '检票槽', width: 1280, height: 540, wind: -0.18,
      objective: '由 Bailey 穿过低槽拉闸，或借力抓上雨棚打开捷径。',
      hint: '按 2 选 Bailey。从左台向右走下夹层，在低槽口朝右按 J 滑铲；到绿手闸旁按 E。',
      walkthrough: [
        { id: 'route', text: '按 2 选 Bailey 走下中间夹层，在铁栅低槽前按住 → 连按 J 滑铲穿过（或用 Goldie 送接招的 Bailey 抓上白檐雨棚）' },
        { id: 'lever', text: '到维修手闸（或雨棚手闸）旁按 E 拉闸开桥，再借维修梯返回上层平台' },
        { id: 'exit', text: '避开黄色扫描闸（熄灭时通过或按 Shift 短扑），带芯片与全员到右侧出口按 E 领猫条' }
      ],
      spawns: [[205,370,1],[259,370,1],[139,370,1]],
      platforms: [deck(0,370,375),deck(745,370,535),deck(293,466,511,'tunnel'),deck(375,370,370,'bridge','bridge'),deck(489,278,205,'ledge'),deck(755,250,140,'ledge',undefined,'ice')],
      wall: {x:480,y:280,w:99,h:161,kind:'grille'},
      switches: [{id:'service',x:639,y:466,label:'维修手闸'},{id:'canopy',x:582,y:278,label:'雨棚手闸'}],
      ladders: [ladder(322,466,329,370),ladder(685,466,687,370,'bridge'),ladder(663,370,660,278,'bridge')],
      giftPads: [pad('t-pad1', 645, 278, 36)],
      collectibles: [gift('t-gift1', 825, 218, '高檐暖灯盒'), gift('t-gift2', 530, 432, '夹层暗箱盒')],
      crates: [], plates: [], hazards: [{type:'scanner',x:823,y:370,w:86,travel:74,period:4.5}],
      reservation:{x:970,y:370},exit:{x:1040,y:370,w:225},
      signs: [{x:304,y:298,text:'夹层入口 ↓'},{x:525,y:222,text:'雨棚捷径'},{x:633,y:422,text:'检修闸'},{x:970,y:295,text:'加时检票线'}]
    },
    {
      id:'lastcar',title:'双月台 · 末班车',snowTitle:'双月台 · 雪夜末班车',snowEn:'MIDNIGHT LAST CAR',stationName:'双月台',width:1520,height:540,wind:-0.42,
      objective:'两只猫分别落上左右踏板，锁定登车桥。三猫带芯片登车。',
      hint:'Boss 居中：Goldie 朝右接招，Bailey 朝左接招，然后切 Boss 按 J 发声浪。',
      walkthrough: [
        { id: 'duet', text: '保持 Boss 居中：按 1 选 Goldie 朝右按 K 接招，按 2 选 Bailey 朝左按 K 接招' },
        { id: 'wave', text: '按 3 切回 Boss 按 J 发出双向声浪，送两人同时落上左右踏板（或推下层两箱上黄铜配重轨）' },
        { id: 'exit', text: '登车桥锁定后，携带录音芯片，全员到右侧末班维修车前按 E 领取圣诞猫条大餐' }
      ],
      spawns:[[635,392,1],[765,392,-1],[700,392,1]],
      platforms:[deck(0,392,408),deck(570,392,260),deck(992,392,528),deck(0,504,1244,'tunnel'),deck(1332,504,188,'tunnel'),deck(408,392,162,'bridge','bridge'),deck(830,392,162,'bridge','bridge'),deck(640,264,120,'ledge',undefined,'ice')],
      plates:[plate('left',250,392,155,'左踏板'),plate('right',995,392,155,'右踏板'),plate('auxL',354,504,130,'左配重轨',true),plate('auxR',982,504,134,'右配重轨',true)],
      ladders:[ladder(340,504,350,392),ladder(623,504,640,392),ladder(790,504,790,392),ladder(1180,504,1190,392)],
      giftPads:[pad('l-pad1',165,392,38),pad('l-pad2',700,504,38)],
      collectibles:[gift('l-gift1',700,228,'零点钟楼礼'),gift('l-gift2',110,356,'冰台星礼'),gift('l-gift3',1410,468,'检修藏礼')],
      crates:[{x:534,y:504,w:38,h:33},{x:921,y:504,w:38,h:33}],switches:[],
      hazards:[{type:'scanner',x:1182,y:392,w:72,travel:46,period:4.2}],
      exit:{x:1283,y:392,w:222},firstTrainSeconds:65,
      signs:[{x:327,y:322,text:'左侧锁扣'},{x:705,y:308,text:'声浪接力位'},{x:1057,y:323,text:'右侧锁扣'},{x:1370,y:309,text:'圣诞猫条 · 末班车'},{x:1220,y:474,text:'↓ 检修缺口'}]
    },
    {
      id:'viaduct',title:'冰桥高架',snowTitle:'冰桥高架 · 风雪调车场',snowEn:'FROST VIADUCT',stationName:'冰桥高架',width:2120,height:540,wind:-0.34,
      initialGates:{gate1:false,bridge:false},
      objective:'先拉高架闸门放通前桥，再由 Bailey 滑穿低槽开总闸，闯过扫描闸登车。',
      hint:'借左台弹簧礼盒跃上高架冰檐拉闸开前桥；到调车中继桩后走下低槽，让 Bailey 连按 J 滑穿铁栅拉总闸。',
      walkthrough:[
        {id:'gate1',text:'在左台弹簧礼盒按 空格 跃上高架冰檐，任意猫按 E 拉开高架闸门'},
        {id:'checkpoint',text:'通过前桥踩亮调车中继桩，随后走入右侧低槽冰道'},
        {id:'lever',text:'换 Bailey 在铁栅前按住 → 按 J 滑铲穿过，到冰桥总闸旁按 E 锁定上层桥'},
        {id:'exit',text:'乘检修梯上桥，避开巡逻扫描闸，全员带芯片到右侧出口按 E'}
      ],
      spawns:[[160,412,1],[110,412,1],[215,412,1]],
      platforms:[
        deck(0,412,520,'stone',undefined,'ice'),
        deck(555,305,195,'ledge',undefined,'ice'),
        deck(505,504,220,'net'),
        deck(520,412,190,'bridge','gate1'),
        deck(710,412,340),
        deck(1050,468,560,'tunnel',undefined,'ice'),
        deck(1050,392,560,'bridge','bridge'),
        deck(1610,392,510)
      ],
      walls:[{x:1230,y:290,w:96,h:158,kind:'grille',blockGate:'bridge'}],
      switches:[
        {id:'viaduct1',x:650,y:305,label:'高架闸门',opens:'gate1',onlyCat:-1},
        {id:'viaduct2',x:1470,y:468,label:'冰桥总闸',opens:'bridge',onlyCat:1}
      ],
      checkpoints:[{id:'v-cp1',x:930,y:412,label:'调车中继桩'}],
      ladders:[
        ladder(530,504,490,412),
        ladder(700,504,730,412),
        ladder(1080,468,1020,412),
        ladder(1545,468,1550,392,'bridge')
      ],
      giftPads:[pad('v-pad1',475,412,38),pad('v-pad2',735,412,38),pad('v-pad3',1665,392,38)],
      collectibles:[gift('v-gift1',645,255,'冰檐星徽'),gift('v-gift2',1278,435,'槽道暖铃'),gift('v-gift3',1780,295,'调车雪灯')],
      crates:[],plates:[],hazards:[{type:'scanner',x:1715,y:392,w:74,travel:90,period:4.0}],
      exit:{x:1890,y:392,w:210},
      signs:[{x:650,y:245,text:'高架闸门'},{x:930,y:345,text:'中继检查桩'},{x:1278,y:412,text:'低槽滑铲'},{x:1995,y:316,text:'圣诞猫条 · 出口'}]
    },
    {
      id:'depotboss',title:'铁匣车库 · 机甲',snowTitle:'【Boss】铁匣车库 · 蒸汽机甲',snowEn:'STEAM MECH DEPOT',stationName:'铁匣车库',width:1860,height:540,wind:-0.26,
      bossSpec:{kind:'mech',name:'铁匣蒸汽检票机甲',x:960,y:412,w:108,h:112,maxHp:3,minX:600,maxX:1260},
      objective:'击败铁匣蒸汽检票机甲！拉动两侧蒸汽泄压阀破盾，或用接力飞猫直接撞破核心。',
      hint:'跳跃躲开地面震波，或按 E 钻入地下检修道躲避低空光束；跃上左右高台拉阀破盾后按 J 攻击，也可接力飞撞机甲直扣一核。',
      walkthrough:[
        {id:'dodge',text:'观察机甲预警：低空光束可跳上高台或借检修梯躲入地下道，地面震波及时按 空格 跃过'},
        {id:'boss',text:'趁护盾开启时上左右高台按 E 拉动蒸汽泄压阀，或直接用 J/K 接力飞猫撞破机甲核心（共 3 核）'},
        {id:'exit',text:'击破机甲后胜利桥自动放下，带三只猫与芯片前往右侧出口按 E 领取圣诞猫条'}
      ],
      spawns:[[230,412,1],[170,412,1],[290,412,1]],
      platforms:[
        deck(0,412,1460),
        deck(360,305,220,'ledge'),
        deck(1080,305,220,'ledge'),
        deck(740,302,180,'ledge',undefined,'ice'),
        deck(480,496,680,'tunnel'),
        deck(1460,412,400,'bridge','bridge')
      ],
      switches:[
        {id:'ventL',x:470,y:305,label:'左蒸汽泄压阀',kind:'bossSwitch',side:'left',onlyCat:-1},
        {id:'ventR',x:1190,y:305,label:'右蒸汽泄压阀',kind:'bossSwitch',side:'right',onlyCat:-1}
      ],
      ladders:[ladder(510,496,510,412),ladder(1130,496,1130,412)],
      giftPads:[pad('m-padL',310,412,38),pad('m-padC',705,412,38),pad('m-padR',1350,412,38)],
      collectibles:[gift('m-gift1',830,268,'机甲齿轮礼'),gift('m-gift2',820,464,'检修暗盒')],
      crates:[],plates:[],hazards:[],
      exit:{x:1620,y:412,w:220},
      signs:[{x:470,y:248,text:'左泄压阀'},{x:1190,y:248,text:'右泄压阀'},{x:820,y:446,text:'地下检修道'},{x:1730,y:334,text:'胜利出口'}]
    },
    {
      id:'clocktower',title:'钟楼升降廊',snowTitle:'钟楼升降廊 · 冰晶回廊',snowEn:'CLOCKTOWER CORRIDOR',stationName:'钟楼升降廊',width:2260,height:540,wind:-0.28,
      initialGates:{gate1:false,bridge:false},
      objective:'乘雪夜缆车与垂直电梯拉下钟摆锁扣，再同时踩下左右双钟铃板开启终桥。',
      hint:'乘水平缆车进入中庭点亮检查桩，搭垂直电梯到上层阳台按 E 开锁门；后段用两只猫分别跃上左右高台同时踩住双钟铃板。',
      walkthrough:[
        {id:'gate1',text:'搭乘水平缆车到达中庭，再乘垂直电梯登上阳台按 E 拉开钟摆锁扣'},
        {id:'checkpoint',text:'确认钟楼中庭桩已点亮，穿过打开的电闸门进入冰晶回廊'},
        {id:'twin',text:'分别让两只猫借弹簧礼盒跃上左右高台，同时踩住双钟铃板锁定终桥'},
        {id:'exit',text:'三只猫带齐录音芯片到达右侧出口按 E 领猫条'}
      ],
      spawns:[[160,420,1],[105,420,1],[215,420,1]],
      platforms:[
        deck(0,420,400),
        deck(400,506,400,'net'),
        deck(790,420,330),
        deck(720,265,210,'ledge'),
        deck(1120,420,740,'stone',undefined,'ice'),
        deck(1320,315,185,'ledge'),
        deck(1660,315,185,'ledge'),
        deck(1860,420,150,'bridge','bridge'),
        deck(2010,420,250)
      ],
      movers:[
        {id:'lift1',x:430,y:420,w:120,dx:220,dy:0,period:5.5,phase:0},
        {id:'lift2',x:940,y:400,w:110,dx:0,dy:-135,period:5.0,phase:0.25}
      ],
      walls:[{x:1110,y:270,w:28,h:150,kind:'gateWall',blockGate:'gate1'}],
      switches:[{id:'clock1',x:785,y:265,label:'钟摆锁扣',opens:'gate1',onlyCat:-1}],
      checkpoints:[{id:'c-cp1',x:950,y:420,label:'钟楼中庭桩'}],
      plates:[
        plate('c-plL',1350,315,130,'左钟铃板',false,'bridge','twin'),
        plate('c-plR',1690,315,130,'右钟铃板',false,'bridge','twin')
      ],
      ladders:[ladder(425,506,385,420),ladder(770,506,810,420)],
      giftPads:[pad('c-pad1',1300,420,38),pad('c-pad2',1820,420,38)],
      collectibles:[gift('c-gift1',585,340,'缆车雪星'),gift('c-gift2',825,225,'钟摆金铃'),gift('c-gift3',1580,240,'冰晶吊坠'),gift('c-gift4',1935,360,'廊桥礼盒')],
      crates:[],hazards:[{type:'scanner',x:1270,y:420,w:72,travel:95,period:4.2}],
      exit:{x:2030,y:420,w:210},
      signs:[{x:785,y:215,text:'钟摆锁扣'},{x:950,y:355,text:'中庭检查桩'},{x:1415,y:260,text:'左钟铃板'},{x:1755,y:260,text:'右钟铃板'},{x:2135,y:342,text:'圣诞猫条 · 出口'}]
    },
    {
      id:'signalridge',title:'寒星信号塔',snowTitle:'寒星信号塔 · 冰岚天桥',snowEn:'FROST SIGNAL RIDGE',stationName:'寒星信号塔',width:2340,height:540,wind:-0.45,
      initialGates:{gate1:false,bridge:false},
      gusts:{period:7.5,warnStart:0.52,activeStart:0.68,activeEnd:0.90,force:-420},
      objective:'顶着暴风雪乘缆车过桥，开风挡信号闸，再推箱压板或上高檐开启终桥。',
      hint:'狂风预警时按 K 进入接招稳姿即可顶风站稳！低槽由 Bailey 滑穿铁栅开风挡闸；后段推冰箱压住配重锁扣，或跃上高檐拉直通闸。',
      walkthrough:[
        {id:'gate1',text:'狂风来袭前按 K 稳住身位；乘缆车到信号中继桩后走入低槽，Bailey 滑铲拉风挡信号闸'},
        {id:'checkpoint',text:'穿过打开的门墙踏上冰岚天桥，留意两道错相巡逻扫描闸'},
        {id:'bridge',text:'在冰面推动配重箱压住锁扣（或借弹簧礼盒跃上高空直通闸）解锁终桥'},
        {id:'exit',text:'芯片擦过加时检票线可为终局末班车争取 +9 秒；全员到右侧出口按 E'}
      ],
      spawns:[[150,404,1],[95,404,1],[210,404,1]],
      platforms:[
        deck(0,404,460),
        deck(450,502,410,'net'),
        deck(850,404,420),
        deck(890,496,480,'tunnel'),
        deck(1270,404,610,'stone',undefined,'ice'),
        deck(1500,298,165,'ledge'),
        deck(1880,404,150,'bridge','bridge'),
        deck(2030,404,310)
      ],
      movers:[{id:'ridgeLift',x:480,y:404,w:125,dx:210,dy:0,period:6.0,phase:0}],
      walls:[
        {x:1080,y:318,w:94,h:158,kind:'grille',blockGate:'gate1'},
        {x:1260,y:254,w:28,h:150,kind:'gateWall',blockGate:'gate1'}
      ],
      switches:[
        {id:'ridge1',x:1295,y:496,label:'风挡信号闸',opens:'gate1',onlyCat:1},
        {id:'ridgeAlt',x:1580,y:298,label:'高空直通闸',opens:'bridge',onlyCat:-1}
      ],
      checkpoints:[{id:'s-cp1',x:960,y:404,label:'信号中继桩'}],
      plates:[plate('s-crate',1735,404,125,'配重锁扣',true,'bridge')],
      ladders:[
        ladder(475,502,435,404),
        ladder(830,502,870,404),
        ladder(920,496,920,404),
        ladder(1335,496,1345,404,'gate1')
      ],
      giftPads:[pad('s-pad1',1465,404,38)],
      collectibles:[gift('s-gift1',640,310,'冰岚信号盒'),gift('s-gift2',1130,462,'低槽风铃'),gift('s-gift3',1580,250,'高空星灯'),gift('s-gift4',1955,325,'检票前礼')],
      crates:[{x:1365,y:404,w:36,h:32,minX:1300,maxX:1840}],
      hazards:[
        {type:'scanner',x:1410,y:404,w:72,travel:78,period:4.0},
        {type:'scanner',x:1660,y:404,w:72,travel:78,period:4.8}
      ],
      reservation:{x:2055,y:404},
      exit:{x:2110,y:404,w:210},
      signs:[{x:960,y:340,text:'信号中继桩'},{x:1127,y:436,text:'低槽风挡闸'},{x:1580,y:240,text:'高空直通闸'},{x:2055,y:322,text:'加时检票线'},{x:2215,y:326,text:'圣诞猫条 · 出口'}]
    },
    {
      id:'finalboss',title:'零点总站 · 除雪巨兽',snowTitle:'【终极Boss】霜岚除雪巨兽 · 零点总站',snowEn:'FROST PLOW FINALE',stationName:'零点总站',width:2080,height:540,wind:-0.48,
      bossSpec:{kind:'plow',name:'霜岚除雪巨兽',x:1120,y:412,w:136,h:118,maxHp:4,minX:520,maxX:1380},
      gusts:{period:9.0,warnStart:0.62,activeStart:0.76,activeEnd:0.94,force:-340,bossPhaseMin:3},
      firstTrainSeconds:150,
      objective:'击败 4 核霜岚除雪巨兽！利用制动阀与接力飞猫破核，并在末班车离站前全员登车。',
      hint:'巨兽冲锋撞边会过热破盾！也可以上左右栈道按 E 拉紧急制动阀强制破盾，或用接力飞猫直撞巨兽。第 3 阶段狂风吹起时按 K 稳住！',
      walkthrough:[
        {id:'dodge',text:'预警亮光后迅速跳上栈道避开冲锋，地面红圈为落雪冰雷预告，狂风阶段按 K 稳姿'},
        {id:'boss',text:'等待冲锋撞边过热、拉动左右紧急制动阀破盾后按 J 进攻，或直接接力飞猫撞破 4 颗核心'},
        {id:'exit',text:'巨兽瘫痪后终局桥放下，带齐三只猫与芯片登上右侧雪夜末班车按 E 领终极猫条'}
      ],
      spawns:[[230,412,1],[170,412,1],[290,412,1]],
      platforms:[
        deck(0,412,1620),
        deck(310,302,230,'ledge'),
        deck(760,304,220,'ledge',undefined,'ice'),
        deck(1220,302,230,'ledge'),
        deck(1620,412,160,'bridge','bridge'),
        deck(1780,412,300)
      ],
      switches:[
        {id:'brakeL',x:425,y:302,label:'左紧急制动阀',kind:'bossSwitch',side:'left',onlyCat:-1},
        {id:'brakeR',x:1335,y:302,label:'右紧急制动阀',kind:'bossSwitch',side:'right',onlyCat:-1}
      ],
      ladders:[],
      giftPads:[pad('f-padL',260,412,38),pad('f-padC',870,412,38),pad('f-padR',1500,412,38)],
      collectibles:[gift('f-gift1',425,255,'左栈道金礼'),gift('f-gift2',870,256,'零点冰心礼'),gift('f-gift3',1335,255,'右栈道金礼')],
      crates:[],plates:[],hazards:[],
      exit:{x:1825,y:412,w:235},
      signs:[{x:425,y:245,text:'左制动阀'},{x:1335,y:245,text:'右制动阀'},{x:1940,y:326,text:'雪夜末班车 · 终点'}]
    }
  ];
})();
