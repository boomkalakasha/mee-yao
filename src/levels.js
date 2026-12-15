/* All positions are in world pixels. Entity y anchors are at the pads/feet. */
(() => {
  'use strict';
  const deck = (x, y, w, kind = 'stone', gate, surface) => ({ x, y, w, h: kind === 'net' ? 10 : 20, kind, gate, ...(surface ? { surface } : {}) });
  const plate = (id, x, y, w, label, auxiliary = false) => ({ id, x, y, w, label, auxiliary });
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
    }
  ];
})();
