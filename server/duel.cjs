'use strict';
const {randomUUID} = require('node:crypto');

const BOARD_SIZE = 9;
const C4_COLS = 7;
const C4_ROWS = 6;
const INVITE_MS = 20_000;
const TURN_MS = 45_000;
const BEATRUSH_ROUND_MS = 25_000;
const BEATRUSH_GO_EXPIRE_MS = 5_000;
const BEATRUSH_SUBROUND_PAUSE_MS = 1_200;
const RECONNECT_MS = 15_000;
const RESULT_MS = 6_000;
const hands = ['rock', 'paper', 'scissors'];
const terminal = duel => duel.phase === 'finished' || duel.phase === 'cancelled';

class GameError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
function requirePlay(condition, code, message) {
  if (!condition) throw new GameError(code, message);
}

function lineOfFive(board, x, y, seat) {
  for (const [dx, dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
    let length = 1;
    for (const sign of [-1,1]) {
      let col = x + sign * dx, row = y + sign * dy;
      while (col >= 0 && row >= 0 && col < BOARD_SIZE && row < BOARD_SIZE &&
             board[row * BOARD_SIZE + col] === seat) {
        length++;
        col += sign * dx;
        row += sign * dy;
      }
    }
    if (length >= 5) return true;
  }
  return false;
}

function findFour(cells, col, row, pIdx) {
  for (const [dx, dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
    const line = [row * C4_COLS + col];
    for (const sign of [-1, 1]) {
      let c = col + sign * dx, r = row + sign * dy;
      while (c >= 0 && r >= 0 && c < C4_COLS && r < C4_ROWS && cells[r * C4_COLS + c] === pIdx) {
        line.push(r * C4_COLS + c);
        c += sign * dx;
        r += sign * dy;
      }
    }
    if (line.length >= 4) return line.sort((a, b) => a - b);
  }
  return null;
}

function dropRow(cells, col) {
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (cells[r * C4_COLS + col] === -1) return r;
  }
  return -1;
}

function scheduleBeatSubround(state, now, rng) {
  const delay = 1400 + Math.floor(rng() * 2200);
  const hasDecoy = rng() < 0.45 && delay >= 2200;
  let decoyAt = null, decoyEndAt = null;
  if (hasDecoy) {
    const span = Math.max(100, delay - 1500);
    decoyAt = now + 700 + Math.floor(rng() * span);
    decoyEndAt = decoyAt + 450;
  }
  state.phase = 'wait';
  state.signalLive = false;
  state.decoyAt = decoyAt;
  state.decoyEndAt = decoyEndAt;
  state.signalAt = now + delay;
  state.goExpireAt = state.signalAt + BEATRUSH_GO_EXPIRE_MS;
  state.nextSubroundAt = null;
}

const DuelRegistry = new Map([
  ['rps', {
    id: 'rps',
    name: '暗号猜拳',
    shortDesc: '双方暗中选择石头/布/剪刀同时揭晓，平局继续本项目。',
    roundLimitMs: TURN_MS,
    init() {
      return {hands: new Map(), moves: null};
    },
    maskView(state) {
      return {submitted: [...state.hands.keys()]};
    },
    applyMove(state, seat, move, now, players) {
      requirePlay(hands.includes(move) && !state.hands.has(seat), 'bad-hand', '本轮每人只能锁定一次出拳。');
      state.hands.set(seat, move);
      if (state.hands.size === 2) {
        const moves = players.map(id => state.hands.get(id));
        state.moves = moves;
        const [a, b] = moves.map(m => hands.indexOf(m));
        const winner = a === b ? null : players[(a - b + 3) % 3 === 1 ? 0 : 1];
        return {done: true, winner, extraLast: {moves}};
      }
      return {done: false};
    },
    aiDecide(state, seat, difficulty, rng = Math.random) {
      return hands[Math.floor(rng() * hands.length) % hands.length];
    }
  }],
  ['gomoku', {
    id: 'gomoku',
    name: '九路五子棋',
    shortDesc: '9×9 棋盘交替落子，横、竖或斜向连成五子获胜。',
    roundLimitMs: TURN_MS,
    init(players, chooser) {
      return {players: [...players], board: Array(BOARD_SIZE ** 2).fill(-1), turn: chooser};
    },
    maskView(state) {
      return {board: [...state.board], turn: state.turn};
    },
    applyMove(state, seat, move, now, players) {
      requirePlay(state.turn === seat && Number.isInteger(move?.x) && Number.isInteger(move?.y) &&
        move.x >= 0 && move.x < BOARD_SIZE && move.y >= 0 && move.y < BOARD_SIZE,
        'bad-stone', '请在自己的回合选择棋盘中的空格。');
      const pos = move.y * BOARD_SIZE + move.x;
      requirePlay(state.board[pos] === -1, 'occupied', '此处已有棋子。');
      state.board[pos] = seat;
      if (lineOfFive(state.board, move.x, move.y, seat)) return {done: true, winner: seat};
      if (!state.board.includes(-1)) return {done: true, winner: null};
      const nextTurn = players.find(id => id !== seat);
      state.turn = nextTurn;
      return {done: false, nextTurn, resetDeadlineMs: TURN_MS};
    },
    aiDecide(state, seat, difficulty, rng = Math.random) {
      const players = Array.isArray(state.players) ? state.players : [];
      const oppFromPlayers = players.find(p => p !== seat);
      const oppFromBoard = state.board.find(cell => cell !== -1 && cell !== seat);
      const opp = oppFromPlayers !== undefined ? oppFromPlayers : (oppFromBoard !== undefined ? oppFromBoard : null);
      const empties = [];
      for (let i = 0; i < BOARD_SIZE ** 2; i++) if (state.board[i] === -1) empties.push({x: i % BOARD_SIZE, y: Math.floor(i / BOARD_SIZE)});
      for (const cell of empties) {
        const idx = cell.y * BOARD_SIZE + cell.x;
        state.board[idx] = seat;
        const win = lineOfFive(state.board, cell.x, cell.y, seat);
        state.board[idx] = -1;
        if (win) return cell;
      }
      if (opp !== null) {
        for (const cell of empties) {
          const idx = cell.y * BOARD_SIZE + cell.x;
          state.board[idx] = opp;
          const threat = lineOfFive(state.board, cell.x, cell.y, opp);
          state.board[idx] = -1;
          if (threat) return cell;
        }
      }
      empties.sort((a, b) => (Math.abs(a.x - 4) + Math.abs(a.y - 4)) - (Math.abs(b.x - 4) + Math.abs(b.y - 4)));
      return empties[0] || {x: 4, y: 4};
    }
  }],
  ['beatrush', {
    id: 'beatrush',
    name: '电台抢拍王',
    shortDesc: '盯紧圣诞铃亮起瞬间抢先拍键，抢跑犯规直接送分。',
    roundLimitMs: BEATRUSH_ROUND_MS,
    init(players, chooser, now, rng = Math.random) {
      const state = {
        subround: 1,
        subScore: [0, 0],
        phase: 'wait',
        signalLive: false,
        lastEvent: null,
        decoyAt: null,
        decoyEndAt: null,
        signalAt: 0,
        goExpireAt: 0,
        nextSubroundAt: null,
        rng
      };
      scheduleBeatSubround(state, now, rng);
      return state;
    },
    maintain(state, now) {
      if (state.phase === 'subround_end') {
        if (state.nextSubroundAt !== null && now >= state.nextSubroundAt) {
          state.subround++;
          scheduleBeatSubround(state, now, state.rng);
          return true;
        }
        return false;
      }
      if (state.phase === 'wait' || state.phase === 'decoy') {
        if (now >= state.signalAt) {
          state.phase = 'go';
          state.signalLive = true;
          state.decoyAt = null;
          state.decoyEndAt = null;
          return true;
        }
        if (state.decoyAt !== null) {
          if (state.phase === 'wait' && now >= state.decoyAt && now < state.decoyEndAt) {
            state.phase = 'decoy';
            return true;
          }
          if (state.phase === 'decoy' && now >= state.decoyEndAt) {
            state.phase = 'wait';
            state.decoyAt = null;
            state.decoyEndAt = null;
            return true;
          }
        }
        return false;
      }
      if (state.phase === 'go' && now >= state.goExpireAt) {
        state.phase = 'subround_end';
        state.signalLive = false;
        state.lastEvent = {kind: 'timeout', actor: null, winner: null};
        state.nextSubroundAt = now + BEATRUSH_SUBROUND_PAUSE_MS;
        return true;
      }
      return false;
    },
    onResume(state, pausedMs) {
      for (const field of ['decoyAt', 'decoyEndAt', 'signalAt', 'goExpireAt', 'nextSubroundAt']) {
        if (state[field] !== null && Number.isFinite(state[field])) state[field] += pausedMs;
      }
    },
    maskView(state) {
      // Never expose signalAt or decoyAt timestamps to clients before they fire.
      return {
        subround: state.subround,
        subScore: [...state.subScore],
        phase: state.phase,
        signalLive: state.signalLive,
        lastEvent: state.lastEvent ? {...state.lastEvent} : null
      };
    },
    applyMove(state, seat, move, now, players) {
      this.maintain(state, now);
      requirePlay(move && Number.isInteger(move.subround) && move.subround >= 1,
        'bad-move', '请点击当前抢拍回合。');
      if (move.subround !== state.subround || state.phase === 'subround_end') {
        return {done: false, ignored: true};
      }
      const idx = players.indexOf(seat);
      const oppIdx = 1 - idx;
      const oppSeat = players[oppIdx];
      state.signalLive = false;
      state.phase = 'subround_end';
      state.nextSubroundAt = now + BEATRUSH_SUBROUND_PAUSE_MS;
      if (now < state.signalAt) {
        state.subScore[oppIdx]++;
        state.lastEvent = {kind: 'foul', actor: seat, winner: oppSeat};
        if (state.subScore[oppIdx] >= 2) return {done: true, winner: oppSeat};
        return {done: false};
      }
      state.subScore[idx]++;
      const reactionMs = Math.max(0, Math.round(now - state.signalAt));
      state.lastEvent = {kind: 'win', actor: seat, winner: seat, reactionMs};
      if (state.subScore[idx] >= 2) return {done: true, winner: seat};
      return {done: false};
    },
    aiDecide(state) {
      return state.signalLive ? {subround: state.subround} : null;
    }
  }],
  ['connect4', {
    id: 'connect4',
    name: '重力四子棋',
    shortDesc: '7×6 棋格选列重力落子，横竖斜先连四子获胜。',
    roundLimitMs: TURN_MS,
    init(players, chooser) {
      return {
        players: [...players],
        cols: C4_COLS,
        rows: C4_ROWS,
        cells: Array(C4_COLS * C4_ROWS).fill(-1),
        turn: chooser,
        lastCol: -1,
        lastRow: -1,
        winCells: []
      };
    },
    maskView(state) {
      return {
        cols: state.cols,
        rows: state.rows,
        cells: [...state.cells],
        lastCol: state.lastCol,
        lastRow: state.lastRow,
        winCells: [...state.winCells]
      };
    },
    applyMove(state, seat, move, now, players) {
      requirePlay(state.turn === seat && Number.isInteger(move?.col) && move.col >= 0 && move.col < C4_COLS,
        'bad-move', '请在自己的回合选择 1–7 列落子。');
      const row = dropRow(state.cells, move.col);
      requirePlay(row >= 0, 'column-full', '该列已满，请选择其他列。');
      const pIdx = players.indexOf(seat);
      state.cells[row * C4_COLS + move.col] = pIdx;
      state.lastCol = move.col;
      state.lastRow = row;
      const win = findFour(state.cells, move.col, row, pIdx);
      if (win) {
        state.winCells = win;
        return {done: true, winner: seat};
      }
      if (!state.cells.includes(-1)) return {done: true, winner: null};
      const nextTurn = players.find(id => id !== seat);
      state.turn = nextTurn;
      return {done: false, nextTurn, resetDeadlineMs: TURN_MS};
    },
    aiDecide(state, seat, difficulty = 'normal', rng = Math.random) {
      const players = state.players || [0, 1];
      const pIdx = players.indexOf(seat);
      const myIdx = pIdx >= 0 ? pIdx : 0;
      const oppIdx = 1 - myIdx;
      const legal = [];
      for (let c = 0; c < C4_COLS; c++) {
        const r = dropRow(state.cells, c);
        if (r >= 0) legal.push({col: c, row: r});
      }
      if (!legal.length) return {col: 0};
      for (const m of legal) {
        const pos = m.row * C4_COLS + m.col;
        state.cells[pos] = myIdx;
        const win = findFour(state.cells, m.col, m.row, myIdx);
        state.cells[pos] = -1;
        if (win) return {col: m.col};
      }
      for (const m of legal) {
        const pos = m.row * C4_COLS + m.col;
        state.cells[pos] = oppIdx;
        const threat = findFour(state.cells, m.col, m.row, oppIdx);
        state.cells[pos] = -1;
        if (threat) return {col: m.col};
      }
      let bestCol = legal[0].col, bestScore = -Infinity;
      for (const m of legal) {
        const pos = m.row * C4_COLS + m.col;
        let score = (3 - Math.abs(m.col - 3)) * 4;
        state.cells[pos] = myIdx;
        const aboveRow = m.row - 1;
        if (aboveRow >= 0) {
          const abovePos = aboveRow * C4_COLS + m.col;
          state.cells[abovePos] = oppIdx;
          if (findFour(state.cells, m.col, aboveRow, oppIdx)) score -= 50;
          state.cells[abovePos] = -1;
        }
        state.cells[pos] = -1;
        if (score > bestScore) { bestScore = score; bestCol = m.col; }
      }
      return {col: bestCol};
    }
  }]
]);

function availableGamesMeta() {
  return [...DuelRegistry.values()].map(({id, name, shortDesc}) => ({id, name, shortDesc}));
}

class Duel {
  constructor(challenger, challenged, now, rng = Math.random) {
    this.id = randomUUID();
    this.players = [challenger, challenged];
    this.phase = 'invite';
    this.chooser = challenged;
    this.score = [0, 0];
    this.round = 1;
    this.game = null;
    this.board = null;
    this.turn = null;
    this.hands = new Map();
    this.gameState = null;
    this.stateVersion = 0;
    this.last = null;
    this.winner = null;
    this.reason = '';
    this.deadline = now + INVITE_MS;
    this.paused = false;
    this.pausedAt = null;
    this.remaining = 0;
    this.awayDeadline = 0;
    this.reconnectBudget = RECONNECT_MS;
    this.cancelVotes = new Set();
    this.rng = rng;
    this.lastNow = now;
  }
  get active() { return this.phase === 'choose' || this.phase === 'play'; }
  view(now = this.lastNow) {
    const plugin = this.game ? DuelRegistry.get(this.game) : null;
    return {
      id: this.id,
      phase: this.phase,
      players: this.players,
      score: this.score,
      chooser: this.chooser,
      round: this.round,
      game: this.game,
      turn: this.turn,
      board: this.board,
      submitted: [...this.hands.keys()],
      cancelVotes: [...this.cancelVotes],
      deadline: this.deadline,
      paused: this.paused,
      last: this.last,
      winner: this.winner,
      reason: this.reason,
      stateVersion: this.stateVersion,
      availableGames: availableGamesMeta(),
      gameState: plugin && this.gameState ? plugin.maskView(this.gameState, null, now) : null
    };
  }
  cancel(reason, now) {
    if (terminal(this)) return;
    this.lastNow = now;
    this.phase = 'cancelled';
    this.reason = reason;
    this.deadline = now + RESULT_MS;
    this.paused = false;
    this.pausedAt = null;
    this.hands.clear();
    this.cancelVotes.clear();
    this.stateVersion++;
  }
  requestCancel(seat, now) {
    this.lastNow = now;
    if (this.phase === 'invite') {
      requirePlay(seat === this.players[0], 'bad-cancel', '只有发起挑战的队友可以撤回邀请。');
      this.cancel('发起方撤回了挑战', now);
      return;
    }
    requirePlay(this.active && this.players.includes(seat), 'stale-duel', '该挑战已结束或不属于你。');
    this.cancelVotes.add(seat);
    this.stateVersion++;
    if (this.cancelVotes.size === 2) this.cancel('双方同意取消本场对决', now);
  }
  maintain(now, connected) {
    this.lastNow = now;
    if (terminal(this)) return;
    if (this.paused) {
      if (now >= this.awayDeadline) { this.cancel('重连超时', now); return; }
      if (this.players.every(seat => connected(seat))) {
        const pausedMs = this.pausedAt !== null ? Math.max(0, now - this.pausedAt) : 0;
        this.paused = false;
        this.pausedAt = null;
        this.reconnectBudget = this.awayDeadline - now;
        this.deadline = now + this.remaining;
        if (this.game && this.gameState) {
          DuelRegistry.get(this.game)?.onResume?.(this.gameState, pausedMs);
        }
        this.stateVersion++;
      }
      return;
    }
    if (this.phase === 'play' && this.game && this.gameState && this.players.every(seat => connected(seat))) {
      const plugin = DuelRegistry.get(this.game);
      if (plugin?.maintain?.(this.gameState, now)) {
        this.stateVersion++;
      }
    }
    if (now >= this.deadline) { this.cancel(this.phase === 'invite' ? '邀请已过期' : '回合超时', now); return; }
    if (!this.players.every(seat => connected(seat))) {
      if (this.phase === 'invite') { this.cancel('队友离线', now); return; }
      this.remaining = this.deadline - now;
      this.paused = true;
      this.pausedAt = now;
      this.awayDeadline = now + this.reconnectBudget;
      this.deadline = this.awayDeadline;
      this.stateVersion++;
      return;
    }
  }
  answer(seat, accept, now) {
    this.lastNow = now;
    requirePlay(this.phase === 'invite' && seat === this.players[1] && typeof accept === 'boolean',
      'bad-invite', '邀请已失效或不属于你。');
    if (!accept) { this.cancel('对方婉拒了挑战', now); return; }
    this.phase = 'choose';
    this.deadline = now + TURN_MS;
    this.stateVersion++;
  }
  choose(seat, round, game, now) {
    this.lastNow = now;
    requirePlay(!this.paused && this.phase === 'choose' && seat === this.chooser && round === this.round &&
      DuelRegistry.has(game), 'bad-choice', '请等待轮到你选择项目。');
    this.game = game;
    this.beginRound(now);
  }
  beginRound(now) {
    this.lastNow = now;
    const plugin = DuelRegistry.get(this.game);
    this.phase = 'play';
    this.deadline = now + (plugin?.roundLimitMs || TURN_MS);
    this.hands.clear();
    this.gameState = plugin.init(this.players, this.chooser, now, this.rng);
    this.board = this.game === 'gomoku' ? this.gameState.board : null;
    this.turn = this.gameState.turn ?? null;
    this.stateVersion++;
  }
  endRound(winner, now, extraLast = {}) {
    this.lastNow = now;
    this.last = {round: this.round, game: this.game, winner, ...extraLast};
    this.hands.clear();
    this.cancelVotes.clear();
    this.turn = null;
    if (winner === null) {
      this.round++;
      this.beginRound(now);
      return;
    }
    const index = this.players.indexOf(winner);
    this.score[index]++;
    if (this.score[index] === 2) {
      this.winner = winner;
      this.phase = 'finished';
      this.deadline = now + RESULT_MS;
      this.stateVersion++;
      return;
    }
    this.chooser = this.players[1 - index];
    this.round++;
    this.phase = 'choose';
    this.game = null;
    this.board = null;
    this.gameState = null;
    this.deadline = now + TURN_MS;
    this.stateVersion++;
  }
  move(seat, round, move, now) {
    this.lastNow = now;
    requirePlay(this.players.includes(seat) && !this.paused && this.phase === 'play' && round === this.round,
      'bad-round', '这手操作对应的回合已经结束。');
    const plugin = DuelRegistry.get(this.game);
    const result = plugin.applyMove(this.gameState, seat, move, now, this.players);
    if (result?.ignored) return {ignored: true};
    if (this.game === 'rps' && !result.done) {
      this.hands = this.gameState.hands;
    }
    if (result.done) {
      this.endRound(result.winner, now, result.extraLast || {});
      return;
    }
    if (result.nextTurn !== undefined) this.turn = result.nextTurn;
    if (result.resetDeadlineMs) this.deadline = now + result.resetDeadlineMs;
    this.stateVersion++;
  }
}

module.exports = {
  Duel, DuelRegistry, availableGamesMeta, GameError, requirePlay, terminal,
  BOARD_SIZE, C4_COLS, C4_ROWS, RECONNECT_MS, RESULT_MS, TURN_MS, INVITE_MS,
  BEATRUSH_ROUND_MS, BEATRUSH_GO_EXPIRE_MS, BEATRUSH_SUBROUND_PAUSE_MS
};
