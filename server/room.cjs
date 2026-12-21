'use strict';
const {randomBytes} = require('node:crypto');
const {Duel, requirePlay, terminal} = require('./duel.cjs');

const RESERVATION_MS = 45_000;
const INPUT_LEASE_MS = 1_200;
const actions = new Set(['jump', 'attack', 'brace', 'interact', 'dash']);
const aiAction = /^ai:[0-2]:(follow|wait|braceLeft|braceRight|attack|interact)$/;
function playerInput(message) {
  const input = {};
  for (const key of ['left','right','up','down','attack','interact']) input[key] = message[key] === true;
  input.actions = Array.isArray(message.actions) ? message.actions.slice(0, 8).filter(action =>
    typeof action === 'string' && (actions.has(action) || aiAction.test(action))) : [];
  return input;
}

class Room {
  constructor(code, world) {
    this.code = code;
    this.world = world;
    this.seats = [null, null, null];
    this.host = null;
    this.duel = null;
    this.revision = 0;
    this.duelSequence = 0;
    this.challengeAt = [0, 0, 0];
    this.dirty = true;
  }
  connected(id) { return !!this.seats[id]?.peer; }
  syncSeats() {
    if (this.host === null || !this.connected(this.host)) {
      const next = this.seats.findIndex(entry => entry?.peer);
      this.host = next < 0 ? null : next;
    }
    const connected = this.seats.flatMap((entry,id) => entry?.peer ? [id] : []);
    const occupied = this.seats.flatMap((entry,id) => entry ? [id] : []);
    this.world.setHumans(connected, this.host, occupied);
    this.dirty = true;
  }
  attach(peer, resume, now) {
    this.maintain(now);
    let seat;
    if (resume !== undefined) {
      requirePlay(typeof resume === 'string' && resume.length === 43, 'bad-resume', '席位恢复凭证无效。');
      seat = this.seats.findIndex(entry => entry && entry.token === resume);
      requirePlay(seat !== -1, 'bad-resume', '席位已释放，请重新加入。');
      requirePlay(!this.connected(seat), 'seat-in-use', '原窗口仍连接着这只猫。');
    } else {
      seat = this.seats.indexOf(null);
      requirePlay(seat !== -1, 'full', '房间席位已满，离线伙伴的预留席也会保留片刻。');
      // A replacement guest has a new identity even if it uses the same cat.
      if (this.duel && terminal(this.duel) && this.duel.players.includes(seat)) this.duel = null;
      this.seats[seat] = {token:randomBytes(32).toString('base64url'), peer:null, until:0, inputUntil:0};
    }
    const entry = this.seats[seat];
    Object.assign(entry, {peer, until:0, inputUntil:0});
    Object.assign(peer, {room:this, seat, seq:0});
    this.syncSeats();
    this.maintain(now);
    peer.send({type:'welcome', code:this.code, seat, token:entry.token});
    this.broadcast(now);
  }
  settleChange(previous, now) {
    const duel = this.duel;
    if (!duel || previous === duel.phase) return;
    if (previous === 'invite' && duel.active) this.world.setFrozen(duel.players);
    if ((previous === 'choose' || previous === 'play') && terminal(duel)) {
      this.world.setFrozen([]);
      if (duel.phase === 'finished') {
        const loser = duel.players.find(seat => seat !== duel.winner);
        this.world.reward(duel.winner, loser, now, this.duelSequence);
      }
    }
    this.dirty = true;
  }
  release(id, now) {
    if (this.duel && !terminal(this.duel) && this.duel.players.includes(id)) {
      const old = this.duel.phase;
      this.duel.cancel('队友离开了房间', now);
      this.settleChange(old, now);
    }
    this.world.forgetSeat(id);
    this.seats[id] = null;
    this.challengeAt[id] = 0;
    this.dirty = true;
  }
  disconnect(peer, now, leave = false) {
    if (this.seats[peer.seat]?.peer !== peer) return;
    const seat = peer.seat;
    this.seats[seat].peer = null;
    this.seats[seat].until = now + RESERVATION_MS;
    this.world.neutralize(seat);
    if (leave) this.release(seat, now);
    Object.assign(peer, {room:null, seat:null});
    this.syncSeats();
    this.maintain(now);
    this.broadcast(now);
  }
  maintain(now) {
    let seatsReleased = false;
    for (let id = 0; id < 3; id++) {
      const entry = this.seats[id];
      if (entry && !entry.peer && entry.until <= now) {
        this.release(id, now);
        seatsReleased = true;
      } else if (entry?.inputUntil && now >= entry.inputUntil) {
        entry.inputUntil = 0;
        this.world.neutralize(id);
      }
    }
    if (seatsReleased) this.syncSeats();
    if (!this.duel) return;
    const old = this.duel.phase;
    const oldVersion = this.duel.stateVersion;
    this.duel.maintain(now, seat => this.connected(seat));
    this.settleChange(old, now);
    if (this.duel && this.duel.stateVersion !== oldVersion) this.dirty = true;
    if (terminal(this.duel) && this.duel.deadline <= now) {
      this.duel = null;
      this.dirty = true;
    }
  }
  command(peer, m, now) {
    requirePlay(this.seats[peer.seat]?.peer === peer && Number.isSafeInteger(m.seq) && m.seq > 0,
      'bad-command', '操作序号无效。');
    if (m.seq <= peer.seq) return;
    peer.seq = m.seq;
    this.maintain(now);
    const seat = peer.seat;
    if (m.type === 'leave') {
      this.disconnect(peer, now, true);
      peer.send({type:'left'});
      return;
    }
    if (m.type === 'control') {
      requirePlay(Number.isInteger(m.target) && m.target >= 0 && m.target < 3, 'bad-control', '无效的角色编号。');
      requirePlay(!(this.duel?.active && this.duel.players.includes(seat)), 'control-unavailable', '对决进行中暂时不能切换角色。');
      requirePlay(this.world.switchControl(seat, m.target), 'control-unavailable',
        m.target !== seat && this.world.occupied.has(m.target) ? '该角色已由好友认领，不能抢占。' : '当前无法接管该角色（可能正由房主操控或正在对决）。');
      this.seats[seat].inputUntil = 0;
      this.dirty = true;
      this.broadcast(now);
      return;
    }
    if (m.type === 'input') {
      if (!(this.duel?.active && this.duel.players.includes(seat))) {
        const input = playerInput(m);
        for (const action of input.actions) {
          if (action.startsWith('ai:')) {
            requirePlay(this.world.canDirectAI(seat, Number(action.split(':')[1])), 'ai-unavailable',
              '只有房主可以指挥未被认领的 AI 伙伴。');
          }
        }
        this.world.input(seat, input);
        this.seats[seat].inputUntil = Object.values(input).includes(true) ? now + INPUT_LEASE_MS : 0;
      }
      return;
    }
    if (m.type === 'challenge') {
      requirePlay(Number.isInteger(m.target) && m.target !== seat && this.connected(m.target) &&
        !this.duel && now >= this.challengeAt[seat] && this.world.canDuel([seat, m.target]),
        'unavailable', '两名伙伴都需已接管角色并在站台可行动时发起挑战。');
      this.duelSequence++;
      this.duel = new Duel(seat, m.target, now);
      this.challengeAt[seat] = now + 3_000;
    } else {
      const duel = this.duel;
      requirePlay(duel && !terminal(duel) && m.id === duel.id && duel.players.includes(seat),
        'stale-duel', '该挑战已结束或不属于你。');
      const old = duel.phase;
      if (m.type === 'answer') {
        if (duel.phase === 'invite' && seat === duel.players[1] && m.accept === true && !this.world.canDuel(duel.players)) {
          duel.cancel('当前站台暂不能安全接招', now);
        } else duel.answer(seat, m.accept, now);
      } else if (m.type === 'choose') duel.choose(seat, m.round, m.game, now);
      else if (m.type === 'move') duel.move(seat, m.round, m.move, now);
      else if (m.type === 'cancel') duel.requestCancel(seat, now);
      else requirePlay(false, 'unknown-command', '无法识别的房间操作。');
      this.settleChange(old, now);
    }
    this.broadcast(now);
  }
  tick(dt, now) {
    this.maintain(now);
    if (this.seats.some(entry => entry?.peer)) this.world.tick(dt, now);
  }
  broadcast(now) {
    this.dirty = false;
    if (!this.seats.some(entry => entry?.peer)) return;
    const world = this.world.snapshot(now);
    const ready = world.humanSeatIds || [];
    const seats = this.seats.map((entry, id) => ({id, occupied:!!entry, connected:!!entry?.peer, ready:ready.includes(id)}));
    const shared = {type:'state', revision:++this.revision, code:this.code, host:this.host, now, seats, world, duel:this.duel?.view() ?? null};
    for (const [seat, entry] of this.seats.entries()) entry?.peer?.send({...shared, seat});
  }
}

module.exports = {Room, RESERVATION_MS, INPUT_LEASE_MS};
