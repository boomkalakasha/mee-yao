'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {requirePlay} = require('./duel.cjs');

// Load the same first-party physics and level definitions that the offline HTML bundles.
const runtime = vm.createContext({window: {}});
for (const name of ['levels.js', 'engine.js']) {
  const file = path.join(__dirname, '..', 'src', name);
  vm.runInContext(fs.readFileSync(file, 'utf8'), runtime, {filename: name});
}
const {RainLevels, RainGame} = runtime.window;
const seats = [0, 1, 2];
const buttons = ['left', 'right', 'up', 'down', 'attack', 'interact'];
const actions = new Set(['jump', 'attack', 'brace', 'interact', 'dash']);
const paintFields = ['time', 'active', 'roomIndex', 'cats', 'chip', 'platforms', 'crates',
  'plates', 'switches', 'hazards', 'giftPads', 'collectibles', 'banter', 'stats', 'effects',
  'gates', 'damage', 'rescues', 'exitCount', 'firstTrain', 'trainLeft', 'reservation', 'route', 'cleared'];
const rewardMs = 120_000;
const seatValid = n => Number.isInteger(n) && n >= 0 && n < seats.length;

function checkpointTicket(ticket) {
  return {time:ticket.time, damage:ticket.damage, rescues:ticket.rescues,
    firstTrain:ticket.firstTrain, reservation:ticket.reservation === true};
}

function readCheckpoint(data) {
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const count = n => Number.isInteger(n) && n >= 0 && n <= 10_000_000;
  const allowedTicket = ['time', 'damage', 'rescues', 'firstTrain', 'reservation'];
  const valid = plain(data) && Object.keys(data).every(key => ['version','room','results'].includes(key))
    && data.version === 1 && Number.isInteger(data.room) && data.room >= 0 && data.room < RainLevels.length
    && Array.isArray(data.results) && data.results.length === data.room
    && data.results.every((r,i) => plain(r) && Object.keys(r).every(key => allowedTicket.includes(key))
      && Number.isFinite(r.time) && r.time >= 0 && r.time <= 31_536_000
      && count(r.damage) && count(r.rescues) && r.firstTrain === false
      && (r.reservation === undefined || r.reservation === false || (i === 1 && r.reservation === true)));
  requirePlay(valid, 'bad-checkpoint', '房间检查点无效，请选择已有的站台入口或从第一站出发。');
  return {room:data.room, results:data.results.map(checkpointTicket)};
}

function createCampaignStats() {
  return {
    relays: 0, airRelays: 0, maxRelayChain: 0, maxLaunchSpeed: 0,
    friendlyHits: 0, falls: 0, perfectBeats: 0, collectibles: 0, collectiblesTotal: 0,
    perCat: [0, 1, 2].map(() => ({
      activeTime: 0, attacks: 0, relaysGiven: 0, relaysReceived: 0,
      friendlyHitsDealt: 0, falls: 0, rescuesGiven: 0, catches: 0, recoils: 0
    }))
  };
}

class World {
  constructor(checkpoint) {
    const start = checkpoint === undefined ? {room:0, results:[]} : readCheckpoint(checkpoint);
    this.members = new Set();
    this.humans = new Set();
    this.occupied = new Set();
    this.host = null;
    this.frozen = new Set();
    this.rewards = new Map();
    this.lastSettledOrdinal = 0;
    this.now = 0;
    this.results = start.results;
    this.completed = false;
    this.notice = '';
    this.duelWins = [0, 0, 0];
    this.campaignStats = createCampaignStats();
    this._cachedAwards = null;
    this.openStation(start.room);
  }

  openStation(index) {
    this.held = [{}, {}, {}];
    this.queue = [];
    this.aiOrders = new Set();
    this.interactAfter = [0, 0, 0];
    this.strandedSeconds = 0;
    this.finishedStation = null;
    this.sim = new RainGame(index, (event, value) => {
      if (event === 'clear') this.finishedStation = value;
      if (event === 'notice') this.notice = value;
      if (event === 'wipe') {
        this.queue = [];
        this.held = [{}, {}, {}];
        this.aiOrders.clear();
        this.interactAfter.fill(0);
        this.strandedSeconds = 0;
      }
    });
    this.sim.reflectFriendly = (loser, winner) => {
      const record = this.rewards.get(this.pairKey(loser, winner));
      return record?.winner === winner && this.now < record.expiresAt;
    };
    if (index === 2 && this.results[1]?.reservation) this.sim.setTrainBonus(9);
    this.claimSafeCats();
  }

  isSafe(cat) {
    // The last recorded foothold excludes nets, ledge edges and scanning zones.
    return cat.grounded && cat.hp > 0 && !cat.hang && !cat.stun && !cat.slide && !cat.dash &&
      !cat.flight && Math.abs(cat.x - cat.safe.x) <= 2 && Math.abs(cat.y - cat.safe.y) <= 2;
  }

  claimSafeCats() {
    for (const id of this.members) {
      if (this.humans.has(id)) continue;
      const cat = this.sim.cats[id];
      const underfoot = this.sim._floor(cat.x, cat.y);
      const onNet = underfoot?.kind === 'net' && cat.grounded && !cat.stun && !cat.flight;
      // A downed body is already at its safe point. The guest can rejoin to request a rescue.
      if (this.isSafe(cat) || cat.parked || cat.hp === 0 || onNet) {
        this.humans.add(id);
        this.aiOrders.delete(id);
        this.held[id] = {};
        this.sim._cancelCharge(cat);
      }
    }
  }

  neutralize(id) {
    if (!seatValid(id)) return;
    this.held[id] = {};
    this.queue = this.queue.filter(entry => entry.seat !== id);
    this.sim._cancelCharge(this.sim.cats[id]);
  }

  setHumans(ids, host = ids[0] ?? null, occupied = ids) {
    const requested = new Set(ids.filter(seatValid));
    if (host !== this.host) {
      for (const id of this.aiOrders) {
        const cat = this.sim.cats[id];
        if (!cat.parked && cat.hp > 0) cat.mode = 'follow';
      }
      this.aiOrders.clear();
    }
    this.host = host;
    this.occupied = new Set(occupied);
    for (const id of this.members) {
      if (requested.has(id)) continue;
      this.humans.delete(id);
      this.neutralize(id);
      const cat = this.sim.cats[id];
      if (!cat.parked && cat.hp > 0) cat.mode = 'follow';
    }
    this.members = requested;
    this.claimSafeCats();
  }

  forgetSeat(id) {
    // A new guest inheriting this body must never inherit a previous guest's duel.
    for (const [key, entry] of this.rewards) {
      if (entry.winner === id || entry.loser === id) this.rewards.delete(key);
    }
  }

  input(seat, input) {
    if (!this.humans.has(seat) || this.frozen.has(seat) || this.completed || !input) return false;
    const before = this.held[seat];
    const next = Object.fromEntries(buttons.map(button => [button, input[button] === true]));
    this.held[seat] = next;
    const requested = new Set(Array.isArray(input.actions) ? input.actions.slice(0, 8) : []);
    for (const button of ['attack','interact']) if (next[button] && !before[button]) requested.add(button);
    for (const action of requested) {
      if (this.queue.length >= 48) break;
      if (typeof action === 'string' && (actions.has(action) || /^ai:[012]:(follow|wait|braceLeft|braceRight|attack|interact)$/.test(action))) {
        this.queue.push({seat, action});
      }
    }
    return true;
  }

  actAs(id, action, argument) {
    const previous = this.sim.active;
    const game = this.sim;
    const previousLock = game.holdLock;
    game.active = id;
    if (action === 'interact') game.holdLock = Math.max(0, this.interactAfter[id] - game.time);
    const arg = action === 'interact' && argument === undefined ? this.held[id] : argument;
    try { return game.action(action, arg); }
    finally {
      if (action === 'interact') this.interactAfter[id] = game.time + game.holdLock;
      game.holdLock = previousLock;
      game.active = previous;
    }
  }

  canDirectAI(seat, target) {
    return seat === this.host && this.humans.has(seat) && !this.frozen.has(seat)
      && seatValid(target) && !this.occupied.has(target) && !this.frozen.has(target);
  }

  runAction({seat, action}) {
    if (!this.humans.has(seat) || this.frozen.has(seat)) return;
    if (action.startsWith('ai:')) {
      const [,index,order] = action.split(':');
      const id = Number(index);
      if (!this.canDirectAI(seat, id)) return;
      if (order === 'attack' || order === 'interact') this.actAs(id, order);
      else if (this.actAs(id, 'command', order)) this.aiOrders.add(id);
      return;
    }
    this.actAs(seat, action);
  }

  assist(cat, controls) {
    const game = this.sim;
    if (cat.parked || cat.hp <= 0 || !cat.grounded || cat.stun) return;
    if (this.members.has(cat.id)) {
      // A disconnected cat may have stopped braced on a lip or next to a scanner.
      // Walk it to a valid foothold before transferring controls to a waiting guest.
      const deck = game._floor(cat.x, cat.y);
      if (deck && !this.isSafe(cat)) {
        const left = deck.x + 20, right = deck.x + deck.w - 20;
        const safe = [Math.max(left, Math.min(right, cat.x)), cat.safe.x, left, right]
          .filter(x => x >= left && x <= right && !game.hazards.some(h =>
            Math.abs(h.y - cat.y) < 20 && Math.abs(h.x - x) < h.w / 2 + 24))
          .sort((a,b) => Math.abs(a-cat.x) - Math.abs(b-cat.x));
        if (safe.length) {
          cat.mode = 'follow';
          controls.set(cat.id, {left:cat.x > safe[0], right:cat.x < safe[0]});
        }
      }
      return;
    }
    if (this.aiOrders.has(cat.id)) return;
    const fallen = game.cats.find(other => !other.parked && other.hp === 0 && Math.abs(other.y - cat.y) < 35);
    if (fallen) {
      const dx = fallen.x - cat.x;
      if (Math.abs(dx) <= 67) {
        controls.set(cat.id, {interact:true});
        return;
      }
      if (game._floor(cat.x + Math.sign(dx) * 19,cat.y)) {
        controls.set(cat.id, {left: dx < 0, right: dx > 0});
        return;
      }
    }
    if (game.gates.bridge) return; // Ordinary followers already know how to board and climb.
    if (game.roomIndex === 0) {
      if (cat.id === 2 && cat.x < 418 && cat.mode !== 'brace') this.actAs(2,'command','braceLeft');
      if (cat.id === 0 && game._inRange(cat,game.cats[2]) && game._ready(cat,game.cats[2]) && !cat.charging) this.actAs(0,'attack');
    }
    if (game.roomIndex === 1 && cat.id === 1) {
      // Bailey pilots the service tunnel if its seat is empty, using normal movement and the lever.
      const lever = game.switches[0];
      controls.set(1, {right: cat.x < lever.x - 12});
      if (cat.y === lever.y && cat.x > 438 && cat.x < 482 && !cat.cooldown) this.actAs(1,'attack');
      if (cat.y === lever.y && Math.abs(cat.x - lever.x) < 30) this.actAs(1,'interact');
    }
    if (game.roomIndex === 2) {
      const boss = game.cats[2];
      if (cat.id < 2 && Math.abs(cat.x-boss.x)<145 && cat.mode !== 'brace')
        this.actAs(cat.id, 'command', cat.x < boss.x ? 'braceRight' : 'braceLeft');
      if (cat.id === 2 && game.cats.slice(0,2).every(other => game._inRange(cat,other) && game._ready(cat,other)))
        this.actAs(2, 'attack');
    }
  }

  canDuel(ids) {
    return !this.completed && !this.frozen.size && ids.length === 2 && ids[0] !== ids[1] &&
      ids.every(id => this.humans.has(id) && this.sim.cats[id].hp > 0);
  }

  setFrozen(ids) {
    const next = new Set(ids.filter(seatValid));
    for (const cat of this.sim.cats) {
      if (next.has(cat.id) === this.frozen.has(cat.id)) continue;
      this.neutralize(cat.id);
      if (next.has(cat.id)) {
        if (!this.isSafe(cat)) Object.assign(cat,cat.safe);
        Object.assign(cat,{parked:true,grounded:true,vx:0,vy:0,dash:0,slide:0,stun:0,flight:0,
          jumpBuffer:0,attackTime:0,hang:null,state:'idle',mode:'wait'});
      } else {
        cat.parked=false;
        cat.mode=this.members.has(cat.id)?'wait':'follow';
      }
    }
    this.frozen = next;
    const carrier=this.sim.cats[this.sim.chip.carrier];
    if(carrier)Object.assign(this.sim.chip,{x:carrier.x,y:carrier.y-26});
  }

  pairKey(a, b) { return Math.min(a,b) * 3 + Math.max(a,b); }

  reward(winner, loser, nowMs, ordinal) {
    if (!seatValid(winner) || !seatValid(loser) || winner === loser || !Number.isFinite(nowMs)) return false;
    // One duel runs at a time. A server-assigned ordinal survives every rematch and station.
    if (!Number.isSafeInteger(ordinal) || ordinal <= this.lastSettledOrdinal) return false;
    this.lastSettledOrdinal = ordinal;
    this.now = Math.max(this.now, nowMs);
    this.rewards.set(this.pairKey(winner, loser), {winner, loser, expiresAt: this.now + rewardMs});
    this.duelWins[winner]++;
    return true;
  }

  _recordStationStats(station) {
    const st = station?.stats;
    if (!st) return;
    const c = this.campaignStats;
    for (const k of ['relays', 'airRelays', 'friendlyHits', 'falls', 'perfectBeats', 'collectibles', 'collectiblesTotal']) {
      c[k] += st[k] || 0;
    }
    c.maxRelayChain = Math.max(c.maxRelayChain, st.maxRelayChain || 0);
    c.maxLaunchSpeed = Math.max(c.maxLaunchSpeed, st.maxLaunchSpeed || 0);
    if (Array.isArray(st.perCat)) {
      for (let i = 0; i < 3; i++) {
        const src = st.perCat[i];
        if (!src) continue;
        for (const key of Object.keys(c.perCat[i])) c.perCat[i][key] += src[key] || 0;
      }
    }
  }

  computeAwards() {
    if (this._cachedAwards) return this._cachedAwards;
    const c = this.campaignStats;
    const bestOf = fn => {
      let bestId = -1, bestVal = 0;
      for (let id = 0; id < 3; id++) {
        const v = fn(id);
        if (v > bestVal) { bestVal = v; bestId = id; }
      }
      return {id: bestId, val: bestVal};
    };
    const candidates = [];
    const recoilTop = bestOf(id => c.perCat[id].recoils);
    if (recoilTop.id >= 0) candidates.push({catId: recoilTop.id, badge: 'shield', title: '头铁硬汉', detail: `触发对决保护反伤 ${recoilTop.val} 次`});
    const ffTop = bestOf(id => c.perCat[id].friendlyHitsDealt);
    if (ffTop.id >= 0) candidates.push({catId: ffTop.id, badge: 'spark', title: '合法内鬼', detail: `友伤队友 ${ffTop.val} 次，聚会笑点担当`});
    const fallTop = bestOf(id => c.perCat[id].falls);
    if (fallTop.id >= 0) candidates.push({catId: fallTop.id, badge: 'splash', title: '雪夜跳水王', detail: `落坑 ${fallTop.val} 次依然坚持归队`});
    const duelTop = bestOf(id => this.duelWins[id]);
    if (duelTop.id >= 0) candidates.push({catId: duelTop.id, badge: 'trophy', title: '站台单挑王', detail: `1v1 站台对决获胜 ${duelTop.val} 场`});
    const relayTop = bestOf(id => c.perCat[id].relaysGiven + c.perCat[id].relaysReceived);
    if (relayTop.id >= 0) candidates.push({catId: relayTop.id, badge: 'relay', title: '黄金接力爪', detail: `参与接力配合 ${relayTop.val} 次`});
    if (c.perfectBeats > 0) candidates.push({catId: 2, badge: 'beat', title: '节拍指挥官', detail: `踩准第 2 拍声浪 ${c.perfectBeats} 次`});
    const rescueTop = bestOf(id => c.perCat[id].rescuesGiven + c.perCat[id].catches);
    if (rescueTop.id >= 0) candidates.push({catId: rescueTop.id, badge: 'heart', title: '雪夜急救员', detail: `救援及拉起同伴 ${rescueTop.val} 次`});

    const chosen = new Map();
    for (const item of candidates) {
      if (!chosen.has(item.catId)) chosen.set(item.catId, item);
    }
    const fallbacks = [
      {catId: 0, badge: 'collar', title: '金项圈领航员', detail: '挥爪开路，全程带队准点进站'},
      {catId: 1, badge: 'glasses', title: '墨镜潜行手', detail: '滑铲钻槽、飞檐拉闸干脆利落'},
      {catId: 2, badge: 'phones', title: '驯鹿电台音浪师', detail: '稳控全队雪夜三拍节奏'}
    ];
    for (let id = 0; id < 3; id++) if (!chosen.has(id)) chosen.set(id, fallbacks[id]);
    this._cachedAwards = [0, 1, 2].map(id => chosen.get(id));
    return this._cachedAwards;
  }

  tick(dt, nowMs) {
    if (!Number.isFinite(dt) || dt <= 0 || !Number.isFinite(nowMs)) return;
    this.now = Math.max(this.now, nowMs);
    for (const [key,entry] of this.rewards) if (this.now >= entry.expiresAt) this.rewards.delete(key);
    if (this.completed || ![...this.members].some(id=>!this.frozen.has(id))) return;
    this.claimSafeCats();
    const game = this.sim;
    const participants = [...this.humans].filter(id=>!this.frozen.has(id) && game.cats[id].hp > 0);
    if (participants.length) {
      // A teammate already at the exit can guide the unclaimed cat onto the same platform.
      game.active = participants.reduce((best,id)=>game.cats[id].x > game.cats[best].x ? id : best);
    }
    const controls = new Map([...this.humans].filter(id=>!this.frozen.has(id)).map(id=>[id,this.held[id]]));
    const pending = this.queue;
    this.queue = [];
    for (const entry of pending) this.runAction(entry);
    if (!game.cleared) {
      for (const cat of game.cats) if (!this.humans.has(cat.id)) this.assist(cat, controls);
      const seconds = Math.min(dt,.12);
      const steps = Math.ceil(seconds / (1/120));
      for (let i=0; i<steps; i++) game._world(seconds / steps,{},controls);
      game._hud();
    }
    // If no human can act and the pilot cannot reach them, reload this station's entry.
    // A concurrent duel owns its parked cats and chip until both players have returned.
    const allDown = this.members.size && !this.frozen.size && [...this.members].every(id => !game.cats[id].hp);
    this.strandedSeconds = allDown ? this.strandedSeconds + Math.min(dt, .12) : 0;
    if (this.strandedSeconds >= 8) {
      this.openStation(game.roomIndex);
      this.notice = '伙伴未能抵达救援点，小队已返回本站入口。';
      return;
    }
    if (this.finishedStation) {
      this._recordStationStats(this.finishedStation);
      this.results.push({...this.finishedStation});
      this.finishedStation = null;
      if (game.roomIndex + 1 < RainLevels.length) this.openStation(game.roomIndex + 1);
      else this.completed = true;
    }
    this.claimSafeCats();
  }

  snapshot(nowMs=this.now) {
    const game=this.sim;
    const paint=Object.fromEntries(paintFields.map(field=>[field,game[field]]));
    const active=game.active;
    paint.hints=seats.map(id=>{
      game.active=id;
      game._hud();
      return {prompt:game.prompt,goalText:game.goalText,trajectory:game.trajectory,risk:game.risk};
    });
    game.active=active;
    game._hud();
    Object.assign(paint,paint.hints[active]);
    return structuredClone({
      roomIndex:game.roomIndex, completed:this.completed, checkpoint:game.roomIndex, results:this.results,
      entryCheckpoint:{version:1,room:game.roomIndex,results:this.results.slice(0,game.roomIndex).map(checkpointTicket)},
      notice:this.notice, sim:paint, stats:game.stats,
      ...(this.completed ? {awards: this.computeAwards()} : {}),
      humanSeatIds:[...this.humans], pendingSeatIds:[...this.members].filter(id=>!this.humans.has(id)),
      frozenSeatIds:[...this.frozen],rewards:[...this.rewards.values()].filter(entry=>entry.expiresAt>nowMs),
    });
  }
}
module.exports = {World};
