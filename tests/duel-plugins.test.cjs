'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {Room} = require('../server/room.cjs');
const {World} = require('../server/world.cjs');
const {
  Duel, DuelRegistry, availableGamesMeta,
  BEATRUSH_GO_EXPIRE_MS, BEATRUSH_SUBROUND_PAUSE_MS, RECONNECT_MS
} = require('../server/duel.cjs');

function makeRng(seq) {
  let i = 0;
  return () => seq[i++ % seq.length];
}

function makeRoom(rngSeq = [0.5, 0.9, 0.5, 0.9]) {
  let now = 1_000_000;
  const room = new Room('PLUGINS', new World());
  const rng = makeRng(rngSeq);
  const peers = [0, 1, 2].map(() => {
    const p = {messages: [], send(m) { this.messages.push(structuredClone(m)); }};
    room.attach(p, undefined, now);
    return p;
  });
  const cmd = (seat, type, extra = {}) => {
    const p = peers[seat];
    room.command(p, {seq: p.seq + 1, type, ...extra}, now);
  };
  const duelCmd = (seat, type, extra = {}) => {
    cmd(seat, type, {id: room.duel.id, round: room.duel.round, ...extra});
  };
  const startDuel = (a = 0, b = 1) => {
    cmd(a, 'challenge', {target: b});
    room.duel.rng = rng;
    duelCmd(b, 'answer', {accept: true});
  };
  const advance = ms => { now += ms; room.maintain(now); };
  return {room, peers, cmd, duelCmd, startDuel, advance, get now() { return now; }};
}

test('DuelRegistry exposes ordered metadata and increments stateVersion monotonically', () => {
  const meta = availableGamesMeta();
  assert.deepEqual(meta.map(g => g.id), ['rps', 'gomoku', 'beatrush', 'connect4']);
  assert.ok(meta.every(g => typeof g.name === 'string' && typeof g.shortDesc === 'string' && g.name.length > 0));
  assert.ok(['rps', 'gomoku', 'beatrush', 'connect4'].every(id => typeof DuelRegistry.get(id).aiDecide === 'function'));

  const d = new Duel(0, 1, 10_000, makeRng([0.5, 0.9]));
  assert.equal(d.stateVersion, 0);
  d.answer(1, true, 10_100);
  assert.equal(d.stateVersion, 1);
  d.choose(1, 1, 'connect4', 10_200);
  assert.equal(d.stateVersion, 2);
  const v = d.view();
  assert.equal(v.stateVersion, 2);
  assert.equal(v.availableGames.length, 4);
  assert.equal(v.gameState.cols, 7);
  assert.equal(v.gameState.rows, 6);
  assert.equal(v.gameState.cells.length, 42);
});

test('beatrush conceals timestamps, resolves decoy/false-start/go/late-tap-ignore/timeout and shifts timers on reconnect', () => {
  // With rng: delay=1400 + 0.5*2200 = 2500ms; decoyCheck=0.2 (<0.45); decoyOffset=700 + 0.2*(2500-1500)=900ms.
  const f = makeRoom([0.5, 0.2, 0.2, 0.5, 0.9, 0.5, 0.9]);
  f.startDuel(0, 1);
  f.duelCmd(1, 'choose', {game: 'beatrush'});

  // Secrecy: view must never expose signalAt / decoyAt / goExpireAt / rng.
  const view1 = f.room.duel.view();
  const rawJson = JSON.stringify(view1);
  assert.ok(!rawJson.includes('signalAt'));
  assert.ok(!rawJson.includes('decoyAt'));
  assert.equal(view1.gameState.phase, 'wait');
  assert.equal(view1.gameState.signalLive, false);
  assert.deepEqual(view1.gameState.subScore, [0, 0]);

  // Advance to decoy window (+900ms) -> room marks dirty and flips phase to decoy.
  const prevVer = view1.stateVersion;
  f.advance(900);
  assert.equal(f.room.dirty, true);
  assert.equal(f.room.duel.view().gameState.phase, 'decoy');
  assert.ok(f.room.duel.stateVersion > prevVer);

  // Player 0 taps during decoy -> foul, player 1 gets subScore[1] = 1.
  f.duelCmd(0, 'move', {move: {subround: 1}});
  const afterFoul = f.room.duel.view();
  assert.deepEqual(afterFoul.gameState.subScore, [0, 1]);
  assert.equal(afterFoul.gameState.phase, 'subround_end');
  assert.equal(afterFoul.gameState.lastEvent.kind, 'foul');
  assert.equal(afterFoul.gameState.lastEvent.actor, 0);
  assert.equal(afterFoul.gameState.lastEvent.winner, 1);

  // Late tap from player 1 in subround 1 during subround_end is silently absorbed (no throw, no error, no state change).
  const beforeLateVer = f.room.duel.stateVersion;
  f.duelCmd(1, 'move', {move: {subround: 1}});
  assert.equal(f.room.duel.stateVersion, beforeLateVer);
  assert.equal(f.peers[1].messages.filter(m => m.type === 'error').length, 0);

  // Advance past subround_end (1200ms) -> subround 2 starts (rng: 0.5 -> delay 2500ms, 0.9 -> no decoy).
  f.advance(BEATRUSH_SUBROUND_PAUSE_MS);
  assert.equal(f.room.duel.view().gameState.subround, 2);
  assert.equal(f.room.duel.view().gameState.phase, 'wait');

  // Disconnect seat 1 for 4000ms mid-wait and reconnect -> timers shift by 4000ms so signal doesn't fire early!
  const token1 = f.room.seats[1].token;
  f.room.disconnect(f.peers[1], f.now);
  assert.equal(f.room.duel.paused, true);
  f.advance(4000);
  const res1 = {messages: [], send(m) { this.messages.push(structuredClone(m)); }};
  f.room.attach(res1, token1, f.now);
  f.peers[1] = res1;
  assert.equal(f.room.duel.paused, false);
  assert.equal(f.room.duel.view().gameState.signalLive, false);

  // Advance 2499ms -> still wait; advance +1ms (total 2500ms active) -> 'go' and signalLive === true!
  f.advance(2499);
  assert.equal(f.room.duel.view().gameState.signalLive, false);
  f.advance(1);
  assert.equal(f.room.duel.view().gameState.phase, 'go');
  assert.equal(f.room.duel.view().gameState.signalLive, true);

  // Neither player taps for 5000ms -> subround times out, subScore stays [0, 1], subround_end -> subround 3.
  f.advance(BEATRUSH_GO_EXPIRE_MS);
  assert.equal(f.room.duel.view().gameState.lastEvent.kind, 'timeout');
  assert.deepEqual(f.room.duel.view().gameState.subScore, [0, 1]);
  f.advance(BEATRUSH_SUBROUND_PAUSE_MS);
  assert.equal(f.room.duel.view().gameState.subround, 3);

  // Subround 3: wait 2500ms, then wait 35ms after 'go', player 1 taps -> wins round 1!
  f.advance(2535);
  f.duelCmd(1, 'move', {move: {subround: 3}});
  assert.deepEqual(f.room.duel.score, [0, 1]);
  assert.equal(f.room.duel.phase, 'choose');
  assert.equal(f.room.duel.chooser, 0);
  assert.equal(f.room.duel.last.winner, 1);
});

test('connect4 gravity, column-full error, diagonal 4-in-a-row winCells, full-board draw, aiDecide and mixed 2:1 120s reward', () => {
  const f = makeRoom([0.5, 0.9]);
  f.startDuel(1, 2); // players = [1, 2], chooser = 2
  f.duelCmd(2, 'choose', {game: 'connect4'});
  assert.equal(f.room.duel.turn, 2);

  // Build diagonal four-in-a-row for seat 2 (player index 1) across cols 0..3:
  // (0,5), (1,4), (2,3), (3,2).
  // Col 0: seat 2 -> row 5
  f.duelCmd(2, 'move', {move: {col: 0}});
  assert.equal(f.room.duel.view().gameState.cells[5 * 7 + 0], 1);
  // Col 1: seat 1 -> row 5, seat 2 -> row 4
  f.duelCmd(1, 'move', {move: {col: 1}});
  f.duelCmd(2, 'move', {move: {col: 1}});
  assert.equal(f.room.duel.view().gameState.cells[4 * 7 + 1], 1);
  // Fill col 2 to row 3 for seat 2: seat 1 (r5), seat 2 (r4), seat 1 (r3 -> oops!), so plan filler carefully:
  // Let's put seat 1 in col 2 (r5), seat 2 in col 6 (r5), seat 1 in col 2 (r4), seat 2 in col 2 (r3)!
  f.duelCmd(1, 'move', {move: {col: 2}});
  f.duelCmd(2, 'move', {move: {col: 6}});
  f.duelCmd(1, 'move', {move: {col: 2}});
  f.duelCmd(2, 'move', {move: {col: 2}});
  assert.equal(f.room.duel.view().gameState.cells[3 * 7 + 2], 1);
  // Fill col 3 up to row 2 for seat 2: seat 1 (r5), seat 2 (r4), seat 1 (r3), seat 2 -> (r2) WINS!
  f.duelCmd(1, 'move', {move: {col: 3}});
  f.duelCmd(2, 'move', {move: {col: 3}});
  f.duelCmd(1, 'move', {move: {col: 3}});
  f.duelCmd(2, 'move', {move: {col: 3}});
  assert.deepEqual(f.room.duel.score, [0, 1]);
  assert.equal(f.room.duel.chooser, 1);

  // Round 2: chooser 1 picks connect4 -> test column-full rejection and aiDecide blocking/winning.
  f.duelCmd(1, 'choose', {game: 'connect4'});
  const c4Plugin = DuelRegistry.get('connect4');
  // Test aiDecide immediately wins & blocks.
  const aiWinState = c4Plugin.init([1, 2], 1);
  aiWinState.cells[5 * 7 + 0] = 0; aiWinState.cells[5 * 7 + 1] = 0; aiWinState.cells[5 * 7 + 2] = 0;
  assert.equal(c4Plugin.aiDecide(aiWinState, 1).col, 3);
  const aiBlockState = c4Plugin.init([1, 2], 1);
  aiBlockState.cells[5 * 7 + 4] = 1; aiBlockState.cells[4 * 7 + 4] = 1; aiBlockState.cells[3 * 7 + 4] = 1;
  assert.equal(c4Plugin.aiDecide(aiBlockState, 1).col, 4);

  // Fill col 0 completely in live duel (6 moves), 7th move in col 0 must throw column-full.
  for (let i = 0; i < 6; i++) {
    const mover = i % 2 === 0 ? 1 : 2;
    f.duelCmd(mover, 'move', {move: {col: 0}});
  }
  assert.throws(() => f.duelCmd(1, 'move', {move: {col: 0}}), err => err.code === 'column-full');

  // Let seat 1 win round 2 vertically in col 1 -> score 1:1.
  f.duelCmd(1, 'move', {move: {col: 1}}); // r5
  f.duelCmd(2, 'move', {move: {col: 2}});
  f.duelCmd(1, 'move', {move: {col: 1}}); // r4
  f.duelCmd(2, 'move', {move: {col: 2}});
  f.duelCmd(1, 'move', {move: {col: 1}}); // r3
  f.duelCmd(2, 'move', {move: {col: 6}});
  // Verify winCells populates when game finishes in round 3 via connect4 too; here round 2 transitions to choose.
  f.duelCmd(1, 'move', {move: {col: 1}}); // r2 -> seat 1 wins round 2!
  assert.deepEqual(f.room.duel.score, [1, 1]);
  assert.equal(f.room.duel.chooser, 2);

  // Also test connect4 finishing winCells directly on Duel:
  const c4fin = new Duel(0, 1, 1000);
  c4fin.answer(1, true, 1100);
  c4fin.score = [0, 1];
  c4fin.choose(1, 1, 'connect4', 1200);
  for (let col = 0; col < 4; col++) {
    c4fin.move(1, 1, {col}, 1300 + col * 20);
    if (col < 3) c4fin.move(0, 1, {col}, 1310 + col * 20);
  }
  assert.equal(c4fin.phase, 'finished');
  assert.deepEqual(c4fin.view().gameState.winCells, [35, 36, 37, 38]);

  // Round 3: chooser 2 picks beatrush and wins -> 2:1 finish, 120s reward granted to seat 2 over seat 1, seat 0 unaffected!
  f.duelCmd(2, 'choose', {game: 'beatrush'});
  f.advance(2520);
  f.duelCmd(2, 'move', {move: {subround: 1}});
  f.advance(BEATRUSH_SUBROUND_PAUSE_MS);
  f.advance(2520);
  f.duelCmd(2, 'move', {move: {subround: 2}});
  assert.equal(f.room.duel.phase, 'finished');
  assert.equal(f.room.duel.winner, 2);
  const snap = f.room.world.snapshot(f.now);
  assert.deepEqual(snap.frozenSeatIds, []);
  assert.equal(snap.rewards.length, 1);
  assert.equal(snap.rewards[0].winner, 2);
  assert.equal(snap.rewards[0].loser, 1);
  assert.equal(snap.rewards[0].expiresAt, f.now + 120_000);
});

test('connect4 full 42-cell board with no four-in-a-row draws and restarts round without scoring', () => {
  const d = new Duel(0, 1, 50_000);
  d.answer(1, true, 50_100);
  d.choose(1, 1, 'connect4', 50_200);
  // Pattern per row (period 4 horizontally shifts every row or alternating pairs) with no 4-in-a-row:
  // Col 0..6 pattern on rows 5..0 so neither player connects 4 anywhere:
  // Row 5 (bottom): 1, 1, 0, 1, 1, 0, 0
  // Wait - simpler guaranteed 7x6 no-4 pattern by pairs:
  // cols 0,1,2,3,4,5,6 filled bottom-to-top:
  // r5: A B A B A B A  (1,0,1,0,1,0,1)
  // r4: A B A B A B A
  // r3: B A B A B A B  -> Notice vertical max is 2 (r5,r4 same, r3 flips; wait r2 same as r3, r1 flips, r0 same!)
  // Let's check vertical and diagonal:
  // r5: 1 0 1 0 1 0 1
  // r4: 1 0 1 0 1 0 1
  // r3: 0 1 0 1 0 1 0
  // r2: 0 1 0 1 0 1 0
  // r1: 1 0 1 0 1 0 1
  // r0: 1 0 1 0 1 0 1
  // Check ALL directions for 4 in a row:
  // Horizontal: alternating 1,0,1,0... -> max 1!
  // Vertical: 1,1,0,0,1,1 -> max 2!
  // Diagonals: check (0,5)=1, (1,4)=0, (2,3)=0, (3,2)=1 -> max 2! Check (0,3)=0,(1,2)=1,(2,1)=1,(3,0)=0 -> max 2!
  // Total 1s: 4 rows * 4 + 2 rows * 3 -> wait: r5(4 ones,3 zeros), r4(4,3), r3(3,4), r2(3,4), r1(4,3), r0(4,3) => wait 4*4 + 2*3 = 22 ones, 20 zeros -> wait! Play alternates 21 moves each!
  // Swap col 6 on r5,r4 vs r1,r0 to balance 21/21! Actually:
  // Row 5: 1 0 1 0 1 0 1 (4 ones, 3 zeros) -> flip col 6 on r1: (0,1,0,1,0,1,0)? Wait:
  // Make rows symmetric 3.5 -> use pattern of alternating col pairs:
  // r5: 1, 1, 0, 0, 1, 1, 0 (4 ones, 3 zeros)
  // r4: 0, 0, 1, 1, 0, 0, 1 (3 ones, 4 zeros)
  // r3: 1, 1, 0, 0, 1, 1, 0 (4 ones, 3 zeros)
  // r2: 0, 0, 1, 1, 0, 0, 1 (3 ones, 4 zeros)
  // r1: 1, 1, 0, 0, 1, 1, 0 (4 ones, 3 zeros)
  // r0: 0, 0, 1, 1, 0, 0, 1 (3 ones, 4 zeros)
  // Check counts: 3*(4+3) = 21 ones (first player seat 1) and 21 zeros (second player seat 0)!
  // Horizontal: max 2! Vertical: alternating 1,0,1,0,1,0 -> max 1!
  // Main diag (+1,-1): from (0,5)=1, (1,4)=0, (2,3)=0, (3,2)=1 -> max 2! From (0,4)=0,(1,3)=1,(2,2)=1,(3,1)=0 -> max 2!
  // Anti diag (+1,+1): same -> max 2! ZERO 4-in-a-row anywhere!
  const queues = {1: [], 0: []};
  for (let r = 5; r >= 0; r--) {
    const flip = (5 - r) % 2;
    for (let c = 0; c < 7; c++) {
      const bit = Math.floor(c / 2) % 2 === 0 ? 1 : 0;
      const pIdx = flip ? 1 - bit : bit; // 1 = seat 1 (chooser), 0 = seat 0
      queues[pIdx].push(c);
    }
  }
  assert.equal(queues[1].length, 21);
  assert.equal(queues[0].length, 21);
  for (let i = 0; i < 21; i++) {
    d.move(1, d.round, {col: queues[1][i]}, 50_300 + i * 20);
    d.move(0, d.round, {col: queues[0][i]}, 50_310 + i * 20);
  }
  assert.deepEqual(d.score, [0, 0]);
  assert.equal(d.round, 2);
  assert.equal(d.phase, 'play');
  assert.equal(d.game, 'connect4');
  assert.equal(d.last.winner, null);
  assert.ok(d.view().gameState.cells.every(v => v === -1));
});

test('gomoku.aiDecide blocks opponent threat when state.turn === seat and pausedAt === 0 shifts timers on resume', () => {
  const gomoku = DuelRegistry.get('gomoku');
  const st = gomoku.init([0, 1], 0);
  st.turn = 0;
  for (let x = 1; x <= 4; x++) st.board[4 * 9 + x] = 1;
  const blockMove = gomoku.aiDecide(st, 0, 'normal');
  assert.ok((blockMove.x === 0 || blockMove.x === 5) && blockMove.y === 4);

  const d0 = new Duel(0, 1, 0, makeRng([0.5, 0.9, 0.5, 0.9]));
  d0.answer(1, true, 0);
  d0.choose(1, 1, 'beatrush', 0);
  const sigBefore = d0.gameState.signalAt;
  assert.equal(sigBefore, 2500);
  d0.maintain(0, seat => seat === 0);
  assert.equal(d0.paused, true);
  assert.equal(d0.pausedAt, 0);
  d0.maintain(4000, () => true);
  assert.equal(d0.paused, false);
  assert.equal(d0.gameState.signalAt, sigBefore + 4000);
});
