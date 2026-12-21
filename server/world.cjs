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
const catNames = ['Goldie', 'Bailey', 'Boss'];
const buttons = ['left', 'right', 'up', 'down', 'attack', 'interact'];
const actions = new Set(['jump', 'attack', 'brace', 'interact', 'dash']);
const paintFields = ['time', 'active', 'roomIndex', 'cats', 'chip', 'platforms', 'movers', 'crates',
  'plates', 'switches', 'hazards', 'giftPads', 'collectibles', 'banter', 'stats', 'effects',
  'gates', 'boss', 'gustState', 'checkpointId', 'damage', 'rescues', 'exitCount', 'firstTrain', 'trainBonus', 'trainLeft', 'reservation', 'route', 'cleared'];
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
      && count(r.damage) && count(r.rescues) && (r.firstTrain === false || (Boolean(RainLevels[i]?.firstTrainSeconds) && r.firstTrain === true))
      && (r.reservation === undefined || r.reservation === false || (Boolean(RainLevels[i]?.reservation) && r.reservation === true)));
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
    this.controlTarget = [0, 1, 2];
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
    if (RainLevels[index]?.firstTrainSeconds && index > 0 && this.results[index - 1]?.reservation) this.sim.setTrainBonus(9);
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

  activeCat(seat) {
    if (!seatValid(seat) || !this.humans.has(seat) || this.frozen.has(seat)) return seat;
    const target = this.controlTarget[seat];
    if (!seatValid(target) || target === seat) return seat;
    if (this.occupied.has(target) || this.frozen.has(target)) return seat;
    return target;
  }

  pilotOf(catId) {
    if (!seatValid(catId)) return -1;
    for (const s of this.humans) {
      if (!this.frozen.has(s) && this.activeCat(s) === catId) return s;
    }
    return -1;
  }

  humanCats() {
    const set = new Set();
    for (const s of this.humans) {
      if (!this.frozen.has(s)) set.add(this.activeCat(s));
    }
    return set;
  }

  _parkSwitchedCat(catId) {
    const cat = this.sim.cats[catId];
    if (!cat) return;
    this.sim._cancelCharge(cat);
    if (cat.mode === 'follow' && !cat.explicitFollow) cat.mode = 'wait';
  }

  canControl(seat, target) {
    if (!this.humans.has(seat) || this.frozen.has(seat) || this.completed || !seatValid(target)) return false;
    if (target === seat) return true;
    if (this.occupied.has(target) || this.frozen.has(target)) return false;
    const pilot = this.pilotOf(target);
    if (pilot === -1 || pilot === seat) return true;
    return seat === this.host;
  }

  switchControl(seat, target) {
    if (!this.canControl(seat, target)) return false;
    const prev = this.activeCat(seat);
    if (prev === target) return true;
    // If host preempts a guest piloting this AI cat, return that guest cleanly to their own primary cat.
    if (target !== seat) {
      const pilot = this.pilotOf(target);
      if (pilot !== -1 && pilot !== seat) {
        this.controlTarget[pilot] = pilot;
        this.neutralize(pilot);
        this.notice = `房主接管了 ${catNames[target]}，已为你切回 ${catNames[pilot]}。`;
      }
    }
    this.neutralize(seat);
    this._parkSwitchedCat(prev);
    this.controlTarget[seat] = target;
    this.aiOrders.delete(target);
    this.sim._cancelCharge(this.sim.cats[target]);
    return true;
  }

  neutralize(id) {
    if (!seatValid(id)) return;
    const catId = this.activeCat(id);
    this.held[id] = {};
    this.queue = this.queue.filter(entry => entry.seat !== id);
    this.sim._cancelCharge(this.sim.cats[id]);
    if (catId !== id) this.sim._cancelCharge(this.sim.cats[catId]);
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
    // Real friends joining or holding a seat always reclaim priority from any pilot override.
    for (const s of seats) {
      const target = this.controlTarget[s];
      if (target !== s && this.occupied.has(target)) {
        this.controlTarget[s] = s;
        this.held[s] = {};
        this.sim._cancelCharge(this.sim.cats[target]);
        if (this.humans.has(s)) {
          this.notice = `伙伴已接管 ${catNames[target]}，已切回你的 ${catNames[s]}。`;
        }
      }
    }
    for (const id of this.members) {
      if (requested.has(id)) continue;
      const piloted = this.controlTarget[id];
      this.neutralize(id);
      this.controlTarget[id] = id;
      this.humans.delete(id);
      const cat = this.sim.cats[id];
      if (!cat.parked && cat.hp > 0) cat.mode = 'follow';
      if (piloted !== id) {
        this.aiOrders.delete(piloted);
        const pCat = this.sim.cats[piloted];
        if (pCat && !pCat.parked && pCat.hp > 0) {
          this.sim._cancelCharge(pCat);
          if (pCat.mode !== 'brace') pCat.mode = 'follow';
        }
      }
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
    const pilot = this.pilotOf(id);
    const arg = action === 'interact' && argument === undefined ? (pilot >= 0 ? this.held[pilot] : {}) : argument;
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
      else if (this.actAs(id, 'command', order)) {
        if (order === 'follow') this.aiOrders.delete(id);
        else this.aiOrders.add(id);
      }
      return;
    }
    this.actAs(this.activeCat(seat), action);
  }

  assist(cat, controls) {
    const game = this.sim;
    if (cat.parked || cat.hp <= 0 || !cat.grounded || cat.stun) return;
    if (this.members.has(cat.id) && !this.humans.has(cat.id)) {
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
    // Always recover an un-ordered AI cat stranded on a safety net before bridge opens.
    const floorNow = game._floor(cat.x, cat.y);
    if (!game.gates.bridge && floorNow?.kind === 'net') {
      const escape = game.level.ladders
        .filter(l => (!l.gate || game.gates[l.gate]) && Math.abs(l.y - cat.y) < 28)
        .sort((a,b) => Math.abs(a.x - cat.x) - Math.abs(b.x - cat.x))[0];
      if (escape) {
        if (Math.abs(cat.x - escape.x) < 28) this.actAs(cat.id, 'interact');
        else controls.set(cat.id, {left: cat.x > escape.x, right: cat.x < escape.x});
        return;
      }
    }
    if (game.gates.bridge) return; // Ordinary followers already know how to board and climb.
    if (game.roomIndex === 0) {
      const goldie = game.cats[0], boss = game.cats[2];
      if (cat.id === 2) {
        if (cat.x < 300 && game._floor(cat.x + 18, cat.y)) {
          controls.set(2, {right: true});
        } else if (cat.x < 418 && cat.mode !== 'brace') {
          const order = (goldie && !goldie.parked && goldie.hp > 0 && goldie.x > cat.x + 12 && Math.abs(goldie.x - cat.x) < 150)
            ? 'braceRight' : 'braceLeft';
          this.actAs(2, 'command', order);
        }
      }
      if (cat.id === 0 && boss && !boss.parked && boss.hp > 0 && Math.abs(cat.y - boss.y) < 40) {
        if (game._inRange(cat, boss) && game._ready(cat, boss) && !cat.charging) {
          this.actAs(0, 'attack');
        } else if (boss.mode === 'brace' && Math.abs(boss.x - cat.x) > 12) {
          const goalX = boss.face < 0 ? boss.x - 62 : boss.x + 62;
          const dir = Math.sign(goalX - cat.x);
          if (Math.abs(goalX - cat.x) > 14 && game._floor(cat.x + dir * 18, cat.y)) {
            controls.set(0, {left: dir < 0, right: dir > 0});
          } else if (Math.sign(boss.x - cat.x) !== cat.face) {
            cat.face = Math.sign(boss.x - cat.x) || 1;
          }
        }
      }
    }
    if (game.roomIndex === 1 && cat.id === 1) {
      // Bailey pilots the canopy or service tunnel if its seat is empty, using normal movement and the lever.
      const canopy = game.switches[1];
      if (canopy && Math.abs(cat.y - canopy.y) < 20) {
        const dx = canopy.x - cat.x;
        controls.set(1, {left: dx < -12, right: dx > 12});
        if (Math.abs(dx) < 34) this.actAs(1, 'interact');
        return;
      }
      const lever = game.switches[0];
      controls.set(1, {left: cat.x > lever.x + 12, right: cat.x < lever.x - 12});
      if (Math.abs(cat.y - lever.y) < 12 && cat.x > 410 && cat.x < 486 && !cat.cooldown) {
        cat.face = 1;
        this.actAs(1, 'attack');
      }
      if (Math.abs(cat.y - lever.y) < 12 && Math.abs(cat.x - lever.x) < 34) this.actAs(1, 'interact');
    }
    if (game.roomIndex === 2) {
      const boss = game.cats[2];
      if (cat.id < 2 && boss && !boss.parked && boss.hp > 0 && Math.abs(cat.y - boss.y) < 35) {
        const dist = Math.abs(cat.x - boss.x);
        if (dist > 130 && dist < 280) {
          const goalX = cat.x < boss.x ? boss.x - 75 : boss.x + 75;
          const dir = Math.sign(goalX - cat.x);
          if (dir && game._floor(cat.x + dir * 18, cat.y)) {
            controls.set(cat.id, {left: dir < 0, right: dir > 0});
          }
        } else if (dist < 145 && cat.mode !== 'brace') {
          this.actAs(cat.id, 'command', cat.x < boss.x ? 'braceRight' : 'braceLeft');
        }
      }
      if (cat.id === 2) {
        const mates = game.cats.slice(0, 2);
        if (mates.every(other => game._inRange(cat, other) && game._ready(cat, other))) {
          this.actAs(2, 'attack');
        } else if (mates.every(other => !other.parked && other.hp > 0 && other.mode === 'brace' && Math.abs(other.y - cat.y) < 35)) {
          const mid = (mates[0].x + mates[1].x) / 2;
          const dir = Math.sign(mid - cat.x);
          if (Math.abs(mid - cat.x) > 16 && game._floor(cat.x + dir * 18, cat.y)) {
            controls.set(2, {left: dir < 0, right: dir > 0});
          }
        }
      }
    }
    // Assist on Stations 4-8 (gust bracing, Boss switch pull, shockwave hop & vulnerable strike).
    if (game.gustState && (game.gustState.phase === 'warn' || game.gustState.phase === 'blow') && cat.mode !== 'brace') {
      this.actAs(cat.id, 'brace');
      return;
    }
    if (game.boss && game.boss.state !== 'defeated') {
      const b = game.boss;
      if ((b.hazards || []).some(hz => hz.kind === 'shock' && Math.abs(hz.x - cat.x) < 70 && Math.abs(hz.y - cat.y) < 35)) {
        this.actAs(cat.id, 'jump');
        return;
      }
      if (b.shield) {
        const readySw = game.switches.find(sw => sw.kind === 'bossSwitch' && !(sw.cooldown > 0) && Math.abs(sw.x - cat.x) < 60 && Math.abs(sw.y - cat.y) < 38);
        if (readySw) { this.actAs(cat.id, 'interact'); return; }
      } else if (!cat.cooldown && Math.abs(b.x - cat.x) < 120 && Math.abs(b.y - cat.y) < 80) {
        cat.face = Math.sign(b.x - cat.x) || 1;
        this.actAs(cat.id, 'attack');
      }
    }
  }

  canDuel(ids) {
    return !this.completed && !this.frozen.size && ids.length === 2 && ids[0] !== ids[1] &&
      ids.every(id => this.humans.has(id) && this.sim.cats[id].hp > 0);
  }

  setFrozen(ids) {
    const next = new Set(ids.filter(seatValid));
    // Return any participant piloting an AI cat back to their primary body before parking for a duel.
    for (const id of next) {
      if (this.controlTarget[id] !== id) {
        const piloted = this.controlTarget[id];
        this.controlTarget[id] = id;
        this.neutralize(id);
        this.sim._cancelCharge(this.sim.cats[piloted]);
      }
    }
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
    const activeCats = this.humanCats();
    const participants = [...activeCats].filter(id => game.cats[id].hp > 0);
    if (participants.length) {
      // A teammate already at the exit can guide the unclaimed cat onto the same platform.
      game.active = participants.reduce((best,id)=>game.cats[id].x > game.cats[best].x ? id : best);
    }
    const controls = new Map();
    for (const seat of this.humans) {
      if (!this.frozen.has(seat)) controls.set(this.activeCat(seat), this.held[seat]);
    }
    const pending = this.queue;
    this.queue = [];
    for (const entry of pending) this.runAction(entry);
    if (!game.cleared) {
      const pilotedAfter = this.humanCats();
      for (const cat of game.cats) if (!pilotedAfter.has(cat.id)) this.assist(cat, controls);
      const seconds = Math.min(dt,.12);
      const steps = Math.ceil(seconds / (1/120));
      for (let i=0; i<steps; i++) game._world(seconds / steps,{},controls);
      game._hud();
    }
    // If no human can act and the pilot cannot reach them, reload this station's entry.
    // A concurrent duel owns its parked cats and chip until both players have returned.
    const allDown = this.members.size && !this.frozen.size && [...this.members].every(id => !game.cats[id].hp && !game.cats[this.activeCat(id)].hp);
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
      frozenSeatIds:[...this.frozen],
      controlMap:seats.map(id=>this.pilotOf(id)),
      activeControl:seats.map(id=>this.activeCat(id)),
      rewards:[...this.rewards.values()].filter(entry=>entry.expiresAt>nowMs),
    });
  }
}
module.exports = {World};
