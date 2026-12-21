(() => {
  'use strict';

  const el = id => document.getElementById(id);
  const section = el('online');
  const canvas = el('net-game');
  const dialog = el('net-dialog');
  const panel = el('net-panel');
  const names = ['Goldie', 'Bailey', 'Boss'];
  const hands = {rock:'石头', paper:'布', scissors:'剪刀'};
  const handIcons = {rock:'rockI', paper:'paperI', scissors:'scissorsI'};
  const fallbackGames = [
    {id:'rps', name:'暗号猜拳', shortDesc:'暗中出拳同时揭晓，平局重打'},
    {id:'gomoku', name:'九路五子棋', shortDesc:'9×9 棋盘先连成五子获胜'}
  ];
  const defaultGameMeta = {
    rps:{name:'暗号猜拳', shortDesc:'暗中出拳同时揭晓，平局重打'},
    gomoku:{name:'九路五子棋', shortDesc:'9×9 棋盘先连成五子获胜'},
    beatrush:{name:'电台抢拍王', shortDesc:'紧盯圣诞铃亮起瞬间抢先拍键，抢跑犯规扣分'},
    connect4:{name:'重力四子棋', shortDesc:'7×6 重力落子，抢先连成四子获胜'}
  };
  const awardBadges = {
    shield:'反伤盾', spark:'火花', splash:'跳水', trophy:'单挑王',
    relay:'接力', beat:'节拍', heart:'急救', collar:'金项圈',
    glasses:'墨镜', phones:'电台'
  };
  const roomTitle = lvl => lvl?.snowTitle || lvl?.title || '';
  const storageKey = 'mee-yao.room.seat.v1';
  const keys = {ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
    ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', Space:'jump', KeyJ:'attack', KeyK:'brace',
    KeyE:'interact', ShiftLeft:'dash', ShiftRight:'dash'};
  const embedded = parent !== window;
  const sfx = name => window.RainSound?.play?.(name);
  const wakeAudio = () => window.RainSound?.wake?.();
  const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || RainSave.data.prefs.reduced;
  const displayTime = n => { const t = Math.max(0, Math.floor(n || 0)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const getKeyScheme = () => { try { return sessionStorage.getItem('mee-yao.keyScheme') === 'wasd' ? 'wasd' : 'arrows'; } catch { return 'arrows'; } };
  const adaptKeys = s => getKeyScheme() !== 'wasd' ? String(s) : String(s).replace(/←\s*→\s*或\s*A\s*D|←\s*→（或\s*A\s*D）|←\s*→|←\/→/g, m => m.includes('（') ? 'A D（或 ← →）' : m.includes('或') ? 'A D 或 ← →' : (m.includes('/') ? 'A/D' : 'A D'));
  const sources = new Map();
  let netJoy = null, finishTimer = 0, copyHeaderTimer = 0, headerCopied = false, lastCopySig = '';
  let session, socket, state, handshake, sequence = 0, retryCount = 0, connectAction = '';
  let retryTimer, connectTimer, generation = 0, lastStateAt = 0, latencyClock = 0, noticeUntil = 0, bannerUntil = 0, completedAt = 0, lastDrawAt = 0;
  let renderer, view, frameHandle, previousSim, currentSim, receiveAt = 0, interval = 70;
  let pane = '', previousSignature = '', autoPhase = '';
  let roomCheckpoint = null, proposedCopy = null;
  let boardSelection = -1, pendingMove = false, pendingRevision = '';
  let lastDuelKey = '', lastBoardSnapshot = null, lastStoneCell = -1;
  let recordedDuelId = '', recordedCoopClear = false, lastRecoilCounts = [0, 0, 0], lastBeatTapAt = 0, lastBeatTapSub = -1, lastMyCat = -1;
  const HOSHI = new Set([20, 24, 40, 56, 60]);
  const web = location.protocol === 'https:' || location.protocol === 'http:';

  function getAvailableGames(d) {
    const rawList = Array.isArray(d?.availableGames) && d.availableGames.length ? d.availableGames : fallbackGames;
    return rawList.map(g => {
      const id = typeof g === 'string' ? g : (g?.id || '');
      const base = defaultGameMeta[id] || {};
      return {
        id,
        name:(typeof g === 'object' && g?.name) || base.name || id,
        shortDesc:(typeof g === 'object' && g?.shortDesc) || base.shortDesc || ''
      };
    }).filter(g => g.id);
  }
  function gameTitle(id, d) {
    if (!id) return '';
    const match = getAvailableGames(d).find(g => g.id === id);
    return match?.name || defaultGameMeta[id]?.name || id;
  }

  function readSession() {
    try {
      const value = JSON.parse(sessionStorage.getItem(storageKey));
      return value && typeof value.code === 'string' && typeof value.token === 'string' ? value : null;
    } catch { return null; }
  }
  function remember(value) {
    session = value;
    try {
      if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
      else sessionStorage.removeItem(storageKey);
    } catch { /* Reconnect still works while the tab is open. */ }
  }
  session = readSession();

  window.addEventListener('message', event => {
    if (parent !== window && event.source === parent && event.data === 'mee-yao:ping'
        && /^https?:\/\//.test(event.origin)) parent.postMessage('mee-yao:ready', event.origin);
  });

  function label(id, value) {
    const target = el(id);
    if (target && target.textContent !== value) target.textContent = value;
  }
  function setStatus(value, kind = 'idle') {
    label('net-status', value);
    const st = el('net-status');
    if (st) st.dataset.state = kind;
  }
  function setCodeError(msg = '') {
    const field = el('net-code');
    const err = el('net-code-error');
    if (!field || !err) return;
    if (msg) {
      field.setAttribute('aria-invalid', 'true');
      err.textContent = msg;
      err.hidden = false;
    } else {
      field.removeAttribute('aria-invalid');
      err.textContent = '';
      err.hidden = true;
    }
  }
  function dialogMessage(value = '') {
    label('net-dlg-msg', value);
    el('net-dlg-msg').hidden = !value;
  }
  function message(value = '') {
    label('net-message', value);
    el('net-message').hidden = !value;
    dialogMessage(value);
  }
  async function copyText(str) {
    try {
      if (navigator.clipboard && window.isSecureContext !== false) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch { /* fallback below */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) return true;
    } catch { /* manual fallback */ }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch { /* ignore */ }
    return false;
  }
  function svgIcon(id) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#' + id);
    s.append(u);
    return s;
  }

  function refreshOrigins() {
    const select = el('net-origin'), old = select.value;
    const add = (value, title) => { const option = node('option', title); option.value = value; select.append(option); };
    const solo = RainSave.soloEntry(), coop = RainSave.readRoom();
    select.replaceChildren();
    add('new', '第一站 · 新行程');
    if (solo) add('solo', (RainSave.inCopy ? '当前单人副本' : '当前单人原档') + ' · ' + roomTitle(RainLevels[solo.room]));
    if (coop) add('coop', '最近联机' + (coop.finalTicket ? ' · 重游末站' : '') + ' · ' + roomTitle(RainLevels[coop.entry.room]));
    if ([...select.options].some(option => option.value === old)) select.value = old;
    el('net-origin-label').hidden = select.options.length === 1;
    el('net-import').hidden = !coop;
  }
  function copySummary(value) {
    const title = value.finalTicket ? (RainLevels.length + ' 站通关车票') : roomTitle(RainLevels[value.entry.room]) + '入口及此前车票';
    return '复制' + title + '到独立单人副本，保留单人原档。' + (RainSave.hasCopy ? '已有联机副本会被替换。' : '');
  }
  function beginCopy(value) {
    if (!value) return;
    proposedCopy = value;
    if (state) { showPanel('copy'); return; }
    label('net-copy-summary', copySummary(value));
    el('net-copy-confirm').hidden = false;
    el('net-copy-cancel').focus({preventScroll:true});
  }
  function acceptCopy() {
    if (!proposedCopy) return;
    try { RainSave.importRoomCopy(proposedCopy); }
    catch (e) { message(e.message); return; }
    proposedCopy = null;
    if (state) endSession(); else returnHome();
    window.dispatchEvent(new Event('mee-yao:copy-open'));
  }
  function createRoom() {
    wakeAudio();
    const source = el('net-origin').value;
    const checkpoint = source === 'solo' ? RainSave.soloEntry() : source === 'coop' ? RainSave.readRoom()?.entry : null;
    if (source !== 'new' && !checkpoint) { refreshOrigins(); message('这个检查点已改变，请重新选择。'); return; }
    if (window.RainMobile) RainMobile.autoFullscreen();
    connectAction = 'create';
    connect(checkpoint ? {type:'create', checkpoint} : {type:'create'});
  }
  function lobbyControls() {
    const busy = Boolean(socket || retryTimer);
    if (!busy) connectAction = '';
    el('net-create').disabled = busy || !web;
    el('net-create').textContent = busy && connectAction === 'create' ? '创建中…' : '创建好友房';
    el('net-join').disabled = busy || !web;
    el('net-join').textContent = busy && connectAction === 'join' ? '加入中…' : '加入房间';
    el('net-origin').disabled = busy || !web;
    el('net-import').disabled = busy;
    el('net-code').disabled = busy || !web;
    el('net-resume').hidden = !session || !web;
    el('net-resume').disabled = busy;
    el('net-resume').textContent = busy && connectAction === 'resume' ? '重连中…' : '重新连回上次的座位';
  }
  function syncCopyHeader(copied = false) {
    headerCopied = Boolean(copied && state);
    const btn = el('net-copy-code');
    if (!btn) return;
    const visible = Boolean(state);
    const sig = visible + ':' + headerCopied;
    if (lastCopySig === sig) return;
    lastCopySig = sig;
    btn.hidden = !visible;
    if (!visible) return;
    btn.classList.toggle('is-copied', headerCopied);
    btn.replaceChildren(svgIcon(headerCopied ? 'checkI' : 'copyI'), node('span', headerCopied ? '已复制' : '复制邀请码'));
  }
  function resetLocalSessionTrackers() {
    clearTimeout(finishTimer);
    clearTimeout(copyHeaderTimer);
    finishTimer = 0;
    copyHeaderTimer = 0;
    headerCopied = false;
    lastCopySig = '';
    lastDuelKey = '';
    lastBoardSnapshot = null;
    lastStoneCell = -1;
    recordedDuelId = '';
    recordedCoopClear = false;
    lastRecoilCounts = [0, 0, 0];
    lastBeatTapAt = 0;
    lastBeatTapSub = -1;
  }
  function enter() {
    resetLocalSessionTrackers();
    el('home').hidden = true;
    section.hidden = false;
    document.body.classList.add('in-room');
    document.body.classList.remove('in-live-room');
    el('net-lobby').hidden = false;
    proposedCopy = null;
    el('net-copy-confirm').hidden = true;
    syncCopyHeader(false);
    setCodeError('');
    refreshOrigins();
    el('net-room').hidden = true;
    label('net-title', '雪夜联机候车台');
    label('net-station', '雪夜私房');
    label('net-back', '返回主菜单');
    setStatus(web ? '未连接' : '离线文件', web ? 'idle' : 'err');
    message(web ? '' : '好友房需要房间服务。请从游戏站点打开，或返回主菜单继续离线单人行动。');
    lobbyControls();
    (web ? el('net-create') : el('net-back')).focus({preventScroll:true});
  }
  function clearTransport() {
    generation++;
    clearTimeout(connectTimer);
    clearTimeout(retryTimer);
    retryTimer = 0;
    const old = socket;
    socket = null;
    if (old && old.readyState < WebSocket.CLOSING) old.close();
  }
  function endSession() {
    if (state) send('leave');
    clearTransport();
    remember(null);
    returnHome();
  }
  function returnHome() {
    resetLocalSessionTrackers();
    clearTransport();
    sources.clear();
    if (netJoy) netJoy.reset();
    el('net-controls').querySelectorAll('.act-pad .is-on').forEach(b => b.classList.remove('is-on'));
    cancelAnimationFrame(frameHandle);
    frameHandle = 0;
    handshake = state = previousSim = currentSim = view = null;
    retryCount = 0;
    autoPhase = '';
    connectAction = '';
    syncCopyHeader(false);
    el('net-toast').hidden = true;
    el('net-banner').hidden = true;
    el('net-rhythm').hidden = true;
    el('net-trainbar').hidden = true;
    bannerUntil = completedAt = lastDrawAt = 0;
    proposedCopy = roomCheckpoint = null;
    el('net-copy-confirm').hidden = true;
    setCodeError('');
    closePanel(false);
    section.hidden = true;
    document.body.classList.remove('in-room', 'in-live-room');
    el('home').hidden = false;
    el('online-start').focus({preventScroll:true});
    window.dispatchEvent(new Event('mee-yao:home-refresh'));
  }
  function raw(packet) {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(packet));
    return true;
  }
  function send(type, fields = {}) {
    return Boolean(handshake && raw({type, seq:++sequence, ...fields}));
  }
  function connect(request) {
    if (!web) return;
    clearTransport();
    const epoch = generation;
    handshake = null;
    sources.clear();
    message('');
    setCodeError('');
    setStatus(request.type === 'resume' ? '正在找回座位…' : '正在连接…', 'busy');
    let ws;
    try {
      const endpoint = new URL('/rooms', location.origin);
      endpoint.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(endpoint);
      socket = ws;
    } catch {
      setStatus('连接失败', 'err');
      message('此浏览器无法连接房间。可返回主菜单离线游玩。');
      lobbyControls();
      return;
    }
    lobbyControls();
    let rejection = '';
    let verifyEntry = request.type === 'create' ? request.checkpoint : null;
    connectTimer = setTimeout(() => {
      if (generation === epoch && !handshake) ws.close();
    }, 8000);
    ws.onopen = () => { if (generation === epoch) raw(request); };
    ws.onmessage = event => {
      if (generation !== epoch) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (data.type === 'welcome') {
        clearTimeout(connectTimer);
        sequence = 0;
        handshake = data;
        lastStateAt = performance.now();
        remember({code:data.code, token:data.token});
        retryCount = 0;
        connectAction = '';
        recordedDuelId = '';
        recordedCoopClear = false;
        lastRecoilCounts = [0, 0, 0];
        message('');
        el('net-lobby').hidden = true;
        el('net-room').hidden = false;
        document.body.classList.add('in-live-room');
        label('net-back', '离开房间');
        setStatus('已连接', 'live');
        if (!dialog.open) canvas.focus({preventScroll:true});
        if (!frameHandle) frameHandle = requestAnimationFrame(draw);
      } else if (data.type === 'state' && handshake) {
        if (verifyEntry) {
          let matches = false;
          try {
            const actual = RainSave.fromWorld(data.world).entry;
            matches = actual.room === verifyEntry.room && JSON.stringify(actual.results) === JSON.stringify(verifyEntry.results);
          } catch { /* Older or incompatible service. */ }
          verifyEntry = null;
          if (!matches) {
            send('leave'); remember(null); clearTransport(); state = handshake = null;
            enter(); message('房间服务未恢复所选检查点。请更新房间服务，或从第一站建房。'); return;
          }
        }
        receive(data);
      } else if (data.type === 'error') {
        message(data.message || '本次操作未完成。');
        pendingMove = false;
        previousSignature = '';
        if (!handshake) {
          rejection = data.message || '无法进入该房间。';
          if (request.type === 'resume' && ['bad-resume', 'room-gone'].includes(data.code)) remember(null);
          ws.close();
        } else updatePanel();
      }
    };
    ws.onclose = () => {
      if (generation !== epoch) return;
      clearTimeout(connectTimer);
      socket = handshake = null;
      sources.clear();
      setStatus('已断线', 'err');
      if (rejection || retryCount >= 7 || !session || (!state && request.type !== 'resume')) {
        if (state) {
          resetLocalSessionTrackers();
          closePanel(false);
          state = previousSim = currentSim = view = null;
          el('net-lobby').hidden = false;
          el('net-room').hidden = true;
          syncCopyHeader(false);
          document.body.classList.remove('in-live-room');
          roomCheckpoint = null; refreshOrigins();
          label('net-title', '雪夜联机候车台');
          label('net-back', '返回主菜单');
        }
        message(rejection || '房间服务暂时无法连接。可重新连接，或返回主菜单离线游玩。');
      } else {
        const wait = Math.min(4000, 500 * 2 ** retryCount++);
        setStatus('重连中…', 'busy');
        message('连接中断，正在恢复自己的座位…');
        connectAction = 'resume';
        retryTimer = setTimeout(() => connect({type:'resume', ...session}), wait);
      }
      lobbyControls();
    };
  }

  function now() { return state ? state.now + Math.max(0, performance.now() - lastStateAt) : Date.now(); }
  function participants(d) { return d && d.players.includes(state.seat); }
  function activeDuel(d) { return d && (d.phase === 'choose' || d.phase === 'play'); }
  function myControlCat() {
    if (!state) return 0;
    const ac = state.world?.activeControl?.[state.seat];
    return Number.isInteger(ac) && ac >= 0 && ac < 3 ? ac : state.seat;
  }
  function canSwitchTo(target) {
    if (!state || state.world.completed || !Number.isInteger(target) || target < 0 || target > 2) return false;
    if (activeDuel(state.duel) && participants(state.duel)) return false;
    if (target === state.seat) return true;
    const seatInfo = state.seats[target];
    if (!seatInfo || seatInfo.occupied) return false;
    const pilot = state.world?.controlMap?.[target] ?? -1;
    return pilot === -1 || pilot === state.seat || state.host === state.seat;
  }
  function requestSwitchCat(target) {
    if (!state || target === myControlCat()) return;
    if (!canSwitchTo(target)) {
      const seatInfo = state.seats[target];
      if (seatInfo?.occupied) showNetToast(names[target] + ' 正由好友认领，不可抢占。', 2000);
      else showNetToast('当前无法切换到 ' + names[target] + '。', 2000);
      return;
    }
    resetInput();
    wakeAudio();
    send('control', {target});
  }
  function canMove() {
    const myCat = myControlCat();
    return Boolean(handshake && state && !state.world.completed && !dialog.open &&
      (myCat !== state.seat || !state.world.pendingSeatIds?.includes(state.seat)) &&
      !state.world.frozenSeatIds?.includes(state.seat) &&
      !(activeDuel(state.duel) && participants(state.duel)));
  }
  function heldPacket(actions = []) {
    const held = new Set(sources.values());
    send('input', {left:held.has('left'), right:held.has('right'), up:held.has('up'), down:held.has('down'),
      attack:held.has('attack'), interact:held.has('interact'), actions});
  }
  function resetInput() {
    const had = sources.size > 0;
    if (had) {
      sources.clear();
      heldPacket();
    }
    el('net-controls').querySelectorAll('.act-pad .is-on').forEach(b => b.classList.remove('is-on'));
    if (netJoy) netJoy.reset();
  }
  function press(key, source) {
    if (!canMove() || sources.has(source)) return;
    const first = !Array.from(sources.values()).includes(key);
    sources.set(source, key);
    const action = ['attack', 'brace', 'jump', 'dash', 'interact'].includes(key);
    heldPacket(first && action ? [key] : []);
  }
  function release(source) {
    if (sources.delete(source)) heldPacket();
  }
  window.addEventListener('keydown', event => {
    if (section.hidden || el('net-room').hidden || dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (embedded && document.activeElement !== canvas) return;
    if (!embedded && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(document.activeElement?.tagName || '')) return;
    if (event.key === 'Escape') { event.preventDefault(); showPanel('team'); return; }
    if (/^(Digit|Numpad)[123]$/.test(event.code)) {
      event.preventDefault();
      if (!event.repeat) requestSwitchCat(Number(event.code.slice(-1)) - 1);
      return;
    }
    const action = keys[event.code];
    if (!action || !canMove()) return;
    event.preventDefault();
    wakeAudio();
    if (!event.repeat) press(action, event.code);
  });
  window.addEventListener('keyup', event => release(event.code));
  window.addEventListener('blur', resetInput);
  canvas.addEventListener('blur', resetInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput(); });
  canvas.addEventListener('pointerdown', () => { wakeAudio(); canvas.focus({preventScroll:true}); });
  if (window.RainMobile) {
    netJoy = RainMobile.bindJoystick(el('net-joy'), {
      allowDown: true,
      onStart: () => { wakeAudio(); canvas.focus({preventScroll:true}); return canMove(); },
      onChange: (k, on) => (on ? press(k, 'joy-' + k) : release('joy-' + k))
    });
  }
  el('net-controls').querySelectorAll('.act-pad [data-control]').forEach(button => {
    const off = event => {
      button.classList.remove('is-on');
      release(event.pointerId);
    };
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      wakeAudio();
      canvas.focus({preventScroll:true});
      try { button.setPointerCapture(event.pointerId); } catch (_) {}
      button.classList.add('is-on');
      press(button.dataset.control, event.pointerId);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name =>
      button.addEventListener(name, off));
  });
  setInterval(() => {
    if (sources.size && canMove()) heldPacket();
    if (handshake && lastStateAt && performance.now() - lastStateAt > 6500 && document.visibilityState === 'visible') socket.close();
  }, 350);

  function showNetToast(msg, ms = 2700) {
    label('net-toast', msg);
    el('net-toast').hidden = false;
    noticeUntil = performance.now() + ms;
  }

  function trackIsolatedOnlineStats(data, oldState, changedStation) {
    const d = data.duel;
    if (d?.phase === 'finished' && participants(d) && d.id && d.id !== recordedDuelId) {
      recordedDuelId = d.id;
      RainSave.recordOnlineDuel({
        won:d.winner === data.seat,
        finalGame:d.last?.game || d.game || ''
      });
    }
    const perCat = data.world?.sim?.stats?.perCat;
    if (Array.isArray(perCat)) {
      if (!oldState || changedStation) {
        lastRecoilCounts = [0, 1, 2].map(i => Number(perCat[i]?.recoils || 0));
      } else {
        const nextRecoils = [0, 1, 2].map(i => Number(perCat[i]?.recoils || 0));
        if (nextRecoils[data.seat] > lastRecoilCounts[data.seat]) {
          for (let k = lastRecoilCounts[data.seat]; k < nextRecoils[data.seat]; k++) {
            RainSave.recordOnlineRecoil('self');
          }
        }
        const activeRewards = (data.world?.rewards || []).filter(r => r.winner === data.seat && r.expiresAt > data.now);
        for (const r of activeRewards) {
          const oid = r.loser;
          if (oid >= 0 && oid < 3 && nextRecoils[oid] > lastRecoilCounts[oid]) {
            for (let k = lastRecoilCounts[oid]; k < nextRecoils[oid]; k++) {
              RainSave.recordOnlineRecoil('shield');
            }
          }
        }
        lastRecoilCounts = nextRecoils;
      }
    }
    if (data.world?.completed && !oldState?.world?.completed && !recordedCoopClear) {
      recordedCoopClear = true;
      const myAward = Array.isArray(data.world.awards) ? data.world.awards.find(a => a.catId === data.seat) : null;
      RainSave.recordOnlineClear(myAward?.title || '');
    }
  }

  function receive(data) {
    const changedStation = !state || state.world.roomIndex !== data.world.roomIndex;
    const oldState = state;
    state = data;
    if (changedStation || data.world.completed !== oldState?.world.completed) {
      try {
        roomCheckpoint = RainSave.fromWorld(data.world);
        if (!RainSave.saveRoom(roomCheckpoint)) message('联机检查点暂存在本页，关闭页面后会丢失。');
      } catch { roomCheckpoint = null; message('当前房间未提供可保存的站台检查点。'); }
    }
    const t = performance.now();
    const prevSim = currentSim;
    interval = Math.max(35, Math.min(140, t - receiveAt));
    receiveAt = lastStateAt = t;
    previousSim = changedStation ? null : currentSim;
    currentSim = data.world.sim;
    if (changedStation) view = {};
    if (oldState && data.world.completed && !oldState.world.completed) {
      completedAt = t;
      sfx('celebrate');
      label('net-banner', '★ 全线雪夜广播送达 · 圣诞猫条礼盒到手！★');
      el('net-banner').hidden = false;
      bannerUntil = t + 3200;
    } else if (oldState && changedStation && data.world.roomIndex > oldState.world.roomIndex) {
      sfx('celebrate');
      label('net-banner', '★ 圣诞猫条到手 · 进入第' + nums[data.world.roomIndex] + '站 · ' + roomTitle(RainLevels[data.world.roomIndex]) + ' ★');
      el('net-banner').hidden = false;
      bannerUntil = t + 2800;
    } else if (!changedStation && prevSim && currentSim) {
      if (!prevSim.gates?.bridge && currentSim.gates?.bridge) sfx('gate');
      else if ((currentSim.damage || 0) > (prevSim.damage || 0)) sfx('hit');
      else if ((currentSim.rescues || 0) > (prevSim.rescues || 0)) sfx('rescue');
      else if (prevSim.chip?.carrier !== currentSim.chip?.carrier && currentSim.chip?.carrier >= 0) sfx('chip');
      else if (currentSim.cats?.some((c, i) => prevSim.cats[i] && c.flight > 0.9 && prevSim.cats[i].flight <= 0)) sfx('relay');
      else if (currentSim.cats?.some((c, i) => prevSim.cats[i] && c.attackTime > 0.15 && prevSim.cats[i].attackTime <= 0)) sfx('swipe');
    }
    if (data.duel?.phase === 'finished' && oldState?.duel?.phase !== 'finished') sfx('celebrate');
    else if (data.duel?.phase === 'invite' && oldState?.duel?.id !== data.duel.id) sfx('step');
    if (data.world.notice && data.world.notice !== oldState?.world.notice) {
      showNetToast(data.world.notice, 2700);
    }
    trackIsolatedOnlineStats(data, oldState, changedStation);
    const nowCat = myControlCat();
    if (lastMyCat !== -1 && lastMyCat !== nowCat) {
      resetInput();
      sfx('switch');
    }
    lastMyCat = changedStation ? nowCat : nowCat;
    if (!canMove()) resetInput();
    const d = state.duel;
    // Track newest stone locally without modifying protocol
    if (d?.phase === 'play' && d.game === 'gomoku' && Array.isArray(d.board)) {
      const roundKey = d.id + '/' + d.round;
      if (lastDuelKey !== roundKey || !Array.isArray(lastBoardSnapshot)) {
        lastDuelKey = roundKey;
        const stones = [];
        for (let idx = 0; idx < d.board.length; idx++) if (d.board[idx] !== -1) stones.push(idx);
        lastStoneCell = stones.length === 1 ? stones[0] : -1;
      } else {
        const diff = d.board.findIndex((v, idx) => v !== -1 && lastBoardSnapshot[idx] === -1);
        if (diff >= 0) lastStoneCell = diff;
      }
      lastBoardSnapshot = d.board.slice();
    } else {
      lastDuelKey = '';
      lastBoardSnapshot = null;
      lastStoneCell = -1;
    }

    const key = d ? [d.id, d.phase, d.round].join('/') : '';
    if (key !== autoPhase) {
      autoPhase = key;
      pendingMove = false;
      boardSelection = -1;
      if (d && participants(d) && pane !== 'leave') {
        showPanel('duel');
      } else if (!d && pane === 'duel') closePanel();
    }
    if (key && !participants(d) && d.phase === 'invite' && pane === 'duel') closePanel();
    if (data.world.completed && !oldState?.world.completed && pane !== 'leave') {
      clearTimeout(finishTimer);
      if (isReduced()) showPanel('finish');
      else finishTimer = setTimeout(() => {
        finishTimer = 0;
        if (state?.world.completed && pane !== 'leave' && !dialog.open) showPanel('finish');
      }, 1400);
    }
    if (dialog.open) updatePanel();
    updateHud();
  }

  function draw(t) {
    frameHandle = 0;
    if (section.hidden) return;
    const drawDt = Math.max(0, Math.min(0.1, (t - (lastDrawAt || t)) / 1000));
    lastDrawAt = t;
    const audioActive = Boolean(currentSim && state && !document.hidden && !state.world.completed);
    window.RainSound?.tick?.(drawDt, audioActive);
    if (currentSim && state && !document.hidden) {
      const world = state.world;
      const id = myControlCat();
      if (!renderer) renderer = new RainRenderer(canvas);
      Object.assign(view, currentSim, currentSim.hints?.[id] || {}, {
        level:RainLevels[world.roomIndex], roomIndex:world.roomIndex, active:id
      });
      const alpha = Math.min(1, (t - receiveAt) / interval);
      if (previousSim && alpha < 1) {
        view.cats = currentSim.cats.map((cat, i) => {
          const prev = previousSim.cats[i];
          if (!prev || Math.hypot(cat.x - prev.x, cat.y - prev.y) > 96) return cat;
          return {...cat, x:prev.x + (cat.x - prev.x) * alpha, y:prev.y + (cat.y - prev.y) * alpha};
        });
      }
      const celebrating = Boolean(world.completed && completedAt);
      renderer.draw(view, currentSim.time + Math.min(.075, Math.max(0, (t - receiveAt) / 1000)),
        {reducedMotion:isReduced(), celebrating, celebrateTime: celebrating ? Math.max(0, (t - completedAt) / 1000) : 0});
      if (t - latencyClock > 200) {
        updateClocks(); latencyClock = t;
        if (t >= noticeUntil) el('net-toast').hidden = true;
        if (t >= bannerUntil) el('net-banner').hidden = true;
      }
    }
    frameHandle = requestAnimationFrame(draw);
  }
  const nums = ['一', '二', '三', '四', '五', '六', '七', '八'];
  const KEY_RE = /(\[[^\]]+\]|←\s*→|←\/→|A\s*D|A\/D|空格|Shift|Tab|「(?:[123]\s+(?:Goldie|Bailey|Boss)|[^」]{1,4})」|\b(?:Goldie|Bailey|Boss)\b|(?<!\d)(?:[123](?=\s*(?:选|切|→)|、(?=[23])|\/(?=[23]))|(?<=1\/2\/)3|(?<=1\/)2(?=\/3)|(?<=1、2、)3)|(?<=[\s，。、：；/（(]|^)(?:J|K|E)(?=[\s，。！：；/）)]|$))/g;
  function renderNetObjective(objEl, mission) {
    const adapted = adaptKeys(mission);
    const sig = adapted;
    if (objEl.dataset.sig === sig) return;
    objEl.dataset.sig = sig;
    objEl.replaceChildren();
    KEY_RE.lastIndex = 0;
    let lastIdx = 0, m;
    while ((m = KEY_RE.exec(adapted)) !== null) {
      if (m.index > lastIdx) objEl.append(document.createTextNode(adapted.slice(lastIdx, m.index)));
      const tok = m[0];
      if (/^(Goldie|Bailey|Boss)$/.test(tok)) {
        const b = document.createElement('strong');
        b.textContent = tok;
        objEl.append(b);
      } else {
        const k = document.createElement('kbd');
        k.className = 'sb-key';
        k.textContent = tok.replace(/^\[|\]$/g, '');
        objEl.append(k);
      }
      lastIdx = KEY_RE.lastIndex;
    }
    if (lastIdx < adapted.length) objEl.append(document.createTextNode(adapted.slice(lastIdx)));
    objEl.classList.remove('is-pop');
    void objEl.offsetWidth;
    objEl.classList.add('is-pop');
  }
  function updateHud() {
    if (!state) return;
    const {world, seat, code} = state;
    label('net-station', '雪夜私房 ' + code);
    syncCopyHeader(headerCopied);
    label('net-title', '第' + nums[world.roomIndex] + '站 · ' + roomTitle(RainLevels[world.roomIndex]));
    const myCat = myControlCat();
    const waiting = myCat === seat && world.pendingSeatIds?.includes(seat);
    const hint = currentSim.hints?.[myCat];
    const mission = world.completed ? '三猫与芯片已登雪夜末班车' : (waiting ? '等待猫咪到达安全点接管' : hint?.prompt || hint?.goalText || currentSim.goalText || RainLevels[world.roomIndex].objective);
    const objEl = el('net-objective');
    renderNetObjective(objEl, mission);
    objEl.classList.toggle('is-ready', Boolean(currentSim?.gates?.bridge) && !world.completed);

    const crewEl = el('net-crew');
    const cMap = world.controlMap || [0, 1, 2].map(i => state.seats[i]?.occupied ? i : -1);
    const crewSig = JSON.stringify(state.seats.map(s => [
      s.id, s.occupied, s.connected, cMap[s.id] ?? -1, currentSim.cats[s.id]?.hp ?? 0, currentSim.cats[s.id]?.parked,
      currentSim.cats[s.id]?.mode, currentSim.chip?.carrier === s.id
    ])) + ':' + seat + ':' + myCat + ':' + (state.host === seat ? 1 : 0) + ':' + (world.completed ? 1 : 0);
    if (crewEl.dataset.sig !== crewSig) {
      crewEl.dataset.sig = crewSig;
      crewEl.replaceChildren();
      state.seats.forEach(s => {
        const cat = currentSim.cats[s.id];
        const isCurrent = s.id === myCat;
        const isOwn = s.id === seat;
        const pilot = cMap[s.id] ?? -1;
        const switchable = !isCurrent && canSwitchTo(s.id);
        const cls = 'net-seat-pill' +
          (isCurrent ? ' is-me' : '') +
          (isCurrent && !isOwn ? ' is-pilot' : '') +
          (isOwn && !isCurrent ? ' is-home' : '') +
          (!s.occupied && pilot === -1 ? ' is-ai' : '') +
          (switchable ? ' is-switchable' : '');
        const pill = node('button', undefined, cls);
        pill.type = 'button';
        pill.setAttribute('aria-pressed', String(isCurrent));
        pill.disabled = !isCurrent && !switchable;
        const prefix = isCurrent ? (isOwn ? '你 · ' : '代控 · ') : (isOwn ? '本猫 · ' : '');
        pill.append(document.createTextNode(prefix + names[s.id] + ' '));
        pill.append(node('span', (cat?.hp ?? 0) + '♥', 'hearts'));
        if (cat?.parked) pill.append(document.createTextNode(' · 对决'));
        else if (cat?.mode === 'brace') pill.append(document.createTextNode(' · 接招'));
        if (currentSim.chip?.carrier === s.id) {
          pill.append(document.createTextNode(' '));
          pill.append(node('span', '◆', 'chip-dot'));
        }
        if (isOwn && !isCurrent) pill.append(document.createTextNode(' · 切回'));
        else if (!s.occupied && pilot === -1) pill.append(document.createTextNode(switchable ? ' · AI可切' : ' · AI'));
        else if (!s.occupied && pilot >= 0 && pilot !== seat) pill.append(document.createTextNode(' · P' + (pilot + 1) + '控'));
        else if (s.occupied && !s.connected) pill.append(document.createTextNode(' · 断线AI'));
        if (switchable) {
          pill.title = '按 ' + (s.id + 1) + ' 或点击切换到 ' + names[s.id];
          pill.addEventListener('click', () => {
            requestSwitchCat(s.id);
            if (!el('net-room').hidden && !dialog.open) canvas.focus({preventScroll:true});
          });
        } else if (isCurrent) {
          pill.title = isOwn ? '当前操控的猫咪' : '当前接管的 AI 猫咪（按 ' + (seat + 1) + ' 切回自己）';
        }
        crewEl.append(pill);
      });
    }

    el('net-trainbar').hidden = !RainLevels[world.roomIndex]?.firstTrainSeconds || world.completed;
    if (!el('net-trainbar').hidden) {
      label('net-trainbar', currentSim.firstTrain ? '首班发车 ' + displayTime(Math.ceil(currentSim.trainLeft)) : '下一班 · 等候登车');
    }
    label('net-clock', displayTime(currentSim.time));
    const rEl = el('net-rhythm');
    rEl.hidden = myCat !== 2 || world.completed;
    if (!rEl.hidden) rEl.dataset.beat = String(Math.floor((currentSim.time || 0) / 0.56) % 3);
    const d = state.duel;
    label('net-tools-btn', d ? (participants(d) ? '我的对决' : '旁观对决') + ' / 队伍' : '队伍 / 挑战');
    updateClocks();
  }
  function updateClocks() {
    if (!state) return;
    const time = now(), me = state.seat;
    const related = (state.world.rewards || []).filter(r => r.expiresAt > time && (r.winner === me || r.loser === me));
    const perkEl = el('net-perk');
    perkEl.hidden = !related.length;
    if (related.length) {
      const hasWin = related.some(r => r.winner === me);
      const hasLose = related.some(r => r.loser === me);
      perkEl.classList.toggle('is-win', hasWin && !hasLose);
      perkEl.classList.toggle('is-warn', hasLose);
    }
    label('net-perk', related.map(r => (r.winner === me ? '免伤 · ' + names[r.loser] + ' 的攻击' : '反扣 · 攻击 ' + names[r.winner] + ' 自损一心') +
      ' ' + Math.ceil((r.expiresAt - time) / 1000) + ' 秒').join(' / '));
    const timer = panel.querySelector('[data-clock]');
    if (timer && state.duel) timer.textContent = Math.max(0, Math.ceil((state.duel.deadline - time) / 1000)) + ' 秒';
  }

  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function btn(text, run, primary = false) {
    const b = node('button', text, 'online-btn' + (primary ? ' net-primary' : ''));
    b.type = 'button';
    b.addEventListener('click', run);
    return b;
  }
  function dlgFoot(leftNodes, rightNodes) {
    const foot = node('div', undefined, 'net-dlg-foot');
    if (leftNodes.length) {
      const left = node('div', undefined, 'net-actions');
      left.append(...leftNodes);
      foot.append(left);
    }
    if (rightNodes.length) {
      const right = node('div', undefined, 'net-dlg-foot-nav');
      right.append(...rightNodes);
      foot.append(right);
    }
    return foot;
  }
  function showPanel(which) {
    if (!state && which !== 'leave') return;
    resetInput();
    pane = which;
    previousSignature = '';
    const wasOpen = dialog.open;
    if (!wasOpen) dialog.showModal();
    el('net-tools-btn').setAttribute('aria-expanded', 'true');
    updatePanel();
    if (!wasOpen) {
      const f = panel.querySelector('button:not(:disabled), input, [tabindex="0"]') || el('net-close');
      f?.focus({preventScroll:true});
    }
  }
  function closePanel(focus = true) {
    pane = '';
    previousSignature = '';
    dialogMessage('');
    if (!retryTimer && socket?.readyState === WebSocket.OPEN) {
      label('net-message', '');
      el('net-message').hidden = true;
    }
    if (dialog.open) dialog.close();
    el('net-tools-btn').setAttribute('aria-expanded', 'false');
    if (focus && !el('net-room').hidden) canvas.focus({preventScroll:true});
  }
  const showBoard = d => Boolean(d && !d.paused && d.phase === 'play' && (d.game === 'gomoku' || d.game === 'connect4'));
  function teamPanel() {
    label('net-dlg-title', '雪夜小队');
    const inviteCard = node('div', undefined, 'net-invite-card');
    const codeGroup = node('div', undefined, 'net-actions');
    const codeSpan = node('strong', '邀请码　' + state.code, 'net-invite-code');
    codeSpan.setAttribute('data-allow-select', 'true');
    const onlineCount = state.seats.filter(s => s.connected).length;
    const occPill = node('span', '在线 ' + onlineCount + '/3', 'net-occ-pill');
    codeGroup.append(codeSpan, occPill);
    const copy = btn('复制邀请码', async () => {
      const code = state?.code;
      if (!code) return;
      const ok = await copyText(code);
      if (state?.code !== code) return;
      if (ok) {
        copy.textContent = '已复制 ✓';
        dialogMessage('邀请码 ' + code + ' 已复制，发给好友即可同房协作。');
        setTimeout(() => { if (copy.isConnected) copy.textContent = '复制邀请码'; }, 1600);
      } else {
        dialogMessage('把邀请码 ' + code + ' 发给朋友即可。');
      }
    });
    inviteCard.append(codeGroup, copy);
    panel.append(inviteCard);

    const list = node('ul', undefined, 'net-seats');
    const cMap = state.world.controlMap || [0, 1, 2].map(i => state.seats[i]?.occupied ? i : -1);
    const myCat = myControlCat();
    for (const s of state.seats) {
      const line = node('li'), info = node('div');
      const pilot = cMap[s.id] ?? -1;
      const tags = [
        s.id === state.seat ? '你的主位' : '',
        s.id === myCat ? '当前操控' : '',
        s.id === state.host ? '房主' : '',
        s.connected ? (s.ready === false ? '等待安全点' : '已连接') : (s.occupied ? '断线 · AI 接管' : (pilot >= 0 && pilot !== s.id ? 'AI 空位 · P' + (pilot + 1) + ' 操控中' : 'AI 同伴'))
      ].filter(Boolean).join(' · ');
      info.append(node('b', names[s.id] + '　'), node('small', tags));
      line.append(info);
      const seatBtns = node('div', undefined, 'net-seat-actions');
      if (s.id !== myCat && canSwitchTo(s.id)) {
        seatBtns.append(btn(s.id === state.seat ? '切回本猫' : '接管操控', () => { requestSwitchCat(s.id); closePanel(); }));
      }
      if (s.connected && s.id !== state.seat && !state.duel && !state.world.completed && s.ready !== false
          && (currentSim.cats[s.id]?.hp ?? 0) > 0 && (currentSim.cats[state.seat]?.hp ?? 0) > 0) {
        seatBtns.append(btn('挑战 ' + names[s.id], () => send('challenge', {target:s.id})));
      }
      if (state.host === state.seat && !s.occupied && !state.world.completed && !activeDuel(state.duel)) {
        const orders = node('div', undefined, 'net-orders');
        for (const [order, action] of [['跟随', 'follow'], ['留守', 'wait'], ['向左接', 'braceLeft'], ['向右接', 'braceRight'], ['出招', 'attack'], ['互动', 'interact']]) {
          orders.append(btn(order, () => { heldPacket(['ai:' + s.id + ':' + action]); closePanel(); }));
        }
        seatBtns.append(orders);
      }
      if (seatBtns.children.length) line.append(seatBtns);
      list.append(line);
    }
    panel.append(list);
    if (state.duel && (state.duel.phase === 'finished' || state.duel.phase === 'cancelled')) {
      panel.append(node('p', '上场对决已结束，数秒后可发起新挑战。'));
    }
    panel.append(node('p', '◆ 表示芯片。空位 AI 可按 1–3 或点下方猫卡直接切换接管；好友加入将自动切回本猫。'));
    const rightBtns = [];
    if (state.duel) rightBtns.push(btn('查看对决', () => showPanel('duel')));
    rightBtns.push(btn('继续协作', () => closePanel(), true));
    panel.append(dlgFoot([], rightBtns));
  }
  function hintPanel() {
    const lvl = RainLevels[state.world.roomIndex];
    label('net-dlg-title', roomTitle(lvl) + ' · 通关提示');
    const gateOpen = Boolean(currentSim?.gates?.bridge);
    const steps = lvl.walkthrough || [];
    const box = node('div', undefined, 'controls-box');
    let firstPending = true;
    steps.forEach((w, idx) => {
      const done = w.id === 'exit' ? Boolean(state.world.completed) : gateOpen;
      const cur = !done && firstPending;
      if (cur) firstPending = false;
      const rowEl = node('div', undefined, 'brief-step hint-step' + (done ? ' is-done' : cur ? ' is-cur' : ''));
      const badge = node('b', done ? '✓' : String(idx + 1), done ? 'done' : cur ? 'cur' : '');
      rowEl.append(badge, node('span', adaptKeys(w.text)));
      box.append(rowEl);
    });
    panel.append(box, node('p', adaptKeys(lvl.hint)), dlgFoot([], [btn('返回协作', () => closePanel(), true)]));
  }
  function finishPanel() {
    label('net-dlg-title', '雪夜全线广播已送达');
    panel.append(node('p', '三只猫和电台录音芯片搭上了雪夜末班车，全部 ' + RainLevels.length + ' 站（含双 Boss 战）协作通关。'));
    if (state.world.results?.length) {
      const list = node('ol', undefined, 'net-finish-list' + (state.world.results.length > 4 ? ' is-grid' : ''));
      state.world.results.forEach((r, i) => list.append(node('li', roomTitle(RainLevels[i]) + ' · ' + displayTime(r.time || 0) + '（受伤 ' + (r.damage | 0) + '）')));
      panel.append(list);
    }
    if (Array.isArray(state.world.awards) && state.world.awards.length) {
      const sec = node('div', undefined, 'net-awards-section');
      sec.append(node('small', '三猫雪夜 MVP 颁奖', 'eyebrow'));
      const grid = node('div', undefined, 'net-awards-grid');
      for (const aw of state.world.awards) {
        const card = node('div', undefined, 'net-award-card' + (aw.catId === state.seat ? ' is-me' : ''));
        const head = node('div', undefined, 'net-award-head');
        head.append(node('b', names[aw.catId] || ('猫咪 ' + ((aw.catId | 0) + 1))));
        if (aw.badge) head.append(node('span', awardBadges[aw.badge] || String(aw.badge), 'net-award-badge'));
        card.append(head, node('strong', aw.title || '', 'net-award-title'));
        if (aw.detail) card.append(node('small', aw.detail, 'net-award-detail'));
        grid.append(card);
      }
      sec.append(grid);
      panel.append(sec);
    }
    const leftBtns = roomCheckpoint ? [btn('复制通关车票到单人', () => beginCopy(roomCheckpoint))] : [];
    panel.append(dlgFoot(leftBtns, [btn('返回主菜单', endSession, true)]));
  }

  function formatBeatEvent(ev) {
    if (!ev) return '';
    if (typeof ev === 'string') return ev;
    if (typeof ev !== 'object') return '';
    if (ev.text || ev.message) return String(ev.text || ev.message);
    const ms = Number.isFinite(ev.reactionMs) ? ev.reactionMs : (Number.isFinite(ev.ms) ? ev.ms : (Number.isFinite(ev.diffMs) ? ev.diffMs : null));
    const whoId = ev.seat ?? ev.actor ?? ev.winner;
    const loserId = ev.loser ?? ev.seat ?? ev.actor;
    if (ev.foul || ev.type === 'foul' || ev.kind === 'foul' || ev.kind === 'false-start') {
      return (names[loserId] || '选手') + ' 抢跑犯规！对手获得 1 小分';
    }
    if (ev.type === 'timeout' || ev.kind === 'timeout' || ev.winner === null) {
      return '超时未按 · 本拍平局继续';
    }
    const base = (names[whoId] || '选手') + ' 抢拍得分';
    return ms !== null ? base + ' · 反应 ' + Math.round(ms) + ' ms' : base;
  }

  function beatrushPanel(d, command) {
    const gs = d.gameState || {};
    const phase = gs.phase || 'wait';
    const subround = Number.isInteger(gs.subround) ? gs.subround : 1;
    const subScore = Array.isArray(gs.subScore) ? gs.subScore : [0, 0];
    const lit = phase === 'go' || gs.signalLive === true;
    const playing = participants(d);

    const wrap = node('div', undefined, 'net-beat-wrap');
    const subbar = node('div', undefined, 'net-beat-subbar');
    const pLeft = node('div', undefined, 'net-beat-side');
    pLeft.append(node('b', names[d.players[0]]));
    const pipsL = node('span', undefined, 'net-beat-pips');
    for (let k = 0; k < 2; k++) pipsL.append(node('i', undefined, k < (subScore[0] | 0) ? 'is-on' : ''));
    pLeft.append(pipsL);

    const pRight = node('div', undefined, 'net-beat-side is-right');
    const pipsR = node('span', undefined, 'net-beat-pips');
    for (let k = 0; k < 2; k++) pipsR.append(node('i', undefined, k < (subScore[1] | 0) ? 'is-on' : ''));
    pRight.append(pipsR, node('b', names[d.players[1]]));

    subbar.append(pLeft, node('span', '第 ' + subround + ' 拍 · 先赢 2 拍', 'net-beat-round'), pRight);
    wrap.append(subbar);

    const lampPhase = phase === 'decoy' ? 'decoy' : phase === 'subround_end' ? 'subround_end' : lit ? 'go' : 'wait';
    const lamp = node('div', undefined, 'net-beat-lamp');
    lamp.dataset.phase = lampPhase;
    const lampCopy = {
      wait:['静候圣诞铃亮起…', '未亮灯前抢按将直接判犯规失分'],
      decoy:['小心！这是虚晃闪光！', '屏住别按，真圣诞铃马上亮起'],
      go:['圣诞铃亮了！立刻抢拍！', '以服务端先收到指令的一方获胜'],
      subround_end:['本拍已结算', '马上进入下一拍或公布结果']
    }[lampPhase] || ['静候铃响…', ''];
    const bellBox = node('span', undefined, 'net-beat-bell');
    bellBox.append(svgIcon('bellI'));
    const lampTxt = node('div', undefined, 'net-beat-copy');
    lampTxt.append(node('strong', lampCopy[0]), node('small', lampCopy[1]));
    lamp.append(bellBox, lampTxt);
    wrap.append(lamp);

    const evText = formatBeatEvent(gs.lastEvent);
    if (evText) wrap.append(node('p', evText, 'net-beat-event'));

    if (playing) {
      const labelTxt = lampPhase === 'go' ? '⚡ 立刻抢拍！' : lampPhase === 'subround_end' ? '本拍结算中…' : '按下圣诞铃（防抢跑）';
      const trigger = btn(labelTxt, () => {
        if (d.paused || lampPhase === 'subround_end') return;
        const nowMs = performance.now();
        if (lastBeatTapSub === subround && nowMs - lastBeatTapAt < 220) return;
        lastBeatTapAt = nowMs;
        lastBeatTapSub = subround;
        command('move', {move:{subround}});
      }, true);
      trigger.classList.add('net-beat-btn');
      trigger.dataset.beatTrigger = 'true';
      trigger.disabled = Boolean(d.paused || lampPhase === 'subround_end');
      wrap.append(trigger);
    } else {
      wrap.append(node('p', '观战中 · 双方正在抢拍第 ' + subround + ' 拍', 'net-board-key'));
    }
    return wrap;
  }

  function connect4Panel(d, command) {
    const gs = d.gameState || {};
    const cells = Array.isArray(gs.cells) && gs.cells.length === 42 ? gs.cells : Array(42).fill(-1);
    const myTurn = d.turn === state.seat;
    const canDrop = myTurn && !pendingMove && !d.paused;
    const lastIdx = Number.isInteger(gs.lastCol) && Number.isInteger(gs.lastRow) && gs.lastCol >= 0 && gs.lastCol < 7 && gs.lastRow >= 0 && gs.lastRow < 6
      ? gs.lastRow * 7 + gs.lastCol : -1;
    const winSet = new Set();
    if (Array.isArray(gs.winCells)) {
      for (const w of gs.winCells) {
        if (Number.isInteger(w) && w >= 0 && w < 42) winSet.add(w);
        else if (Array.isArray(w) && w.length >= 2) winSet.add(w[1] * 7 + w[0]);
        else if (w && Number.isInteger(w.col) && Number.isInteger(w.row)) winSet.add(w.row * 7 + w.col);
      }
    }
    const isEmpty = v => v === -1 || v === null || v === undefined;
    const colFull = c => !isEmpty(cells[c]);
    const seatOf = owner => (owner === 0 || owner === 1) && Array.isArray(d.players) && d.players[owner] !== undefined ? d.players[owner] : owner;
    const discColor = seatId => (seatId === d.chooser ? 'gold' : 'red');
    const myDiscLabel = d.turn === d.chooser ? '金铃' : '红果';

    const dropCol = c => {
      if (!canDrop || colFull(c)) return;
      pendingMove = command('move', {move:{col:c}});
      previousSignature = '';
      updatePanel();
    };

    const area = node('div', undefined, 'net-board-area is-c4');
    const wrap = node('div', undefined, 'net-c4-wrap');
    const colsBar = node('div', undefined, 'net-c4-cols');
    colsBar.setAttribute('role', 'group');
    colsBar.setAttribute('aria-label', '选择落子列（1至7列）');
    for (let c = 0; c < 7; c++) {
      const b = node('button', '▼' + (c + 1), 'net-c4-drop');
      b.type = 'button';
      b.dataset.c4Col = String(c);
      b.disabled = !canDrop || colFull(c);
      b.setAttribute('aria-label', '投入第 ' + (c + 1) + ' 列' + (colFull(c) ? '（已满）' : ''));
      b.addEventListener('click', () => dropCol(c));
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const step = e.key === 'ArrowRight' ? 1 : -1;
        for (let nextC = c + step; nextC >= 0 && nextC < 7; nextC += step) {
          const target = colsBar.children[nextC];
          if (target && !target.disabled) {
            target.focus({preventScroll:true});
            break;
          }
        }
      });
      colsBar.append(b);
    }

    const grid = node('div', undefined, 'net-c4-grid');
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', '重力四子棋棋盘');
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 7; c++) {
        const idx = r * 7 + c;
        const owner = cells[idx];
        const seatOwner = isEmpty(owner) ? -1 : seatOf(owner);
        const cell = node('button', undefined, 'net-c4-cell' + (idx === lastIdx && !isEmpty(owner) ? ' is-last' : '') + (winSet.has(idx) ? ' is-win' : ''));
        cell.type = 'button';
        cell.tabIndex = -1;
        cell.dataset.c4Row = String(r);
        cell.dataset.c4ColCell = String(c);
        if (!isEmpty(owner)) cell.dataset.disc = discColor(seatOwner);
        cell.disabled = !canDrop || colFull(c);
        cell.setAttribute('aria-label', (c + 1) + ' 列 ' + (r + 1) + ' 行，' + (isEmpty(owner) ? '空位' : names[seatOwner] || '已占'));
        cell.addEventListener('click', () => dropCol(c));
        grid.append(cell);
      }
    }
    wrap.append(colsBar, grid);

    const info = node('div', undefined, 'net-board-info');
    const turnBanner = node('div', (myTurn ? '轮到你执' + myDiscLabel + '落子' : '等待 ' + names[d.turn] + '（执' + myDiscLabel + '）落子') + ' · 四连获胜',
      'net-board-turn' + (myTurn ? ' is-my-turn' : ''));
    const legend = node('div', undefined, 'net-c4-legend');
    for (const pid of d.players) {
      const chip = node('span', undefined, 'net-c4-chip');
      const dot = node('i');
      dot.dataset.disc = discColor(pid);
      chip.append(dot, document.createTextNode(names[pid]));
      legend.append(chip);
    }
    const deadline = node('p', d.paused ? '重连保留时间' : '剩余时间', 'net-timer-line');
    const clockVal = node('strong'); clockVal.dataset.clock = ''; deadline.append(clockVal);
    info.append(turnBanner, legend, node('p', '点击顶部列按钮或棋格立即从上方滑落。', 'net-board-key'), deadline);
    area.append(wrap, info);
    return area;
  }

  function duelPanel(d) {
    if (!d) { teamPanel(); return; }
    label('net-dlg-title', d.phase === 'invite' ? '雪夜挑战' : d.phase === 'finished' ? '对决结束' : d.phase === 'cancelled' ? '对决取消' : '站台 PK 游乐厅');
    const sb = node('div', undefined, 'net-scoreboard');
    sb.append(node('p', names[d.players[0]] + '　' + d.score[0] + ' : ' + d.score[1] + '　' + names[d.players[1]], 'net-score'));
    const roundBadge = d.phase === 'invite' ? '三局两胜 · 待应战' : d.phase === 'finished' ? '已决胜负' : d.phase === 'cancelled' ? '已取消' : '第 ' + d.round + ' 局 · 三局两胜';
    sb.append(node('span', roundBadge, 'net-round-badge'));
    panel.append(sb);

    const playing = participants(d), myId = state.seat;
    const command = (type, other = {}) => send(type, {id:d.id, round:d.round, ...other});
    const actions = node('div', undefined, 'net-actions');
    const footLeft = [];
    const footRight = [];

    if (d.paused) {
      panel.append(node('p', '等待掉线选手重连，双方席位暂时保留。'));
    } else if (d.phase === 'invite') {
      panel.append(node('p', names[d.players[0]] + ' 邀请 ' + names[d.players[1]] + ' 进行三局两胜的对决。被挑战者先选项目，之后由上一局败者选择。'));
      if (myId === d.players[1]) actions.append(btn('接受挑战', () => command('answer', {accept:true}), true), btn('拒绝挑战', () => command('answer', {accept:false})));
      if (myId === d.players[0]) actions.append(btn('撤回挑战', () => command('cancel')));
    } else if (d.phase === 'choose') {
      appendLast(d);
      panel.append(node('p', '第 ' + d.round + ' 局 · ' + names[d.chooser] + ' 选择 PK 项目。'));
      if (myId === d.chooser) {
        const grid = node('div', undefined, 'net-game-grid');
        for (const g of getAvailableGames(d)) {
          const card = node('div', undefined, 'net-game-card');
          const b = btn(g.name, () => command('choose', {game:g.id}), true);
          b.dataset.game = g.id;
          card.append(b);
          if (g.shortDesc) card.append(node('small', g.shortDesc, 'net-game-desc'));
          grid.append(card);
        }
        panel.append(grid);
      }
    } else if (d.phase === 'play') {
      appendLast(d);
      if (d.game === 'rps') {
        panel.append(node('p', '第 ' + d.round + ' 局 · ' + gameTitle(d.game, d)));
        const submitted = d.submitted.includes(myId);
        panel.append(node('p', submitted ? '你已锁定手势，等待对手亮拳。' : '双方暗中选择手势，同时揭晓。平局继续本项目。'));
        if (playing) for (const [move, title] of Object.entries(hands)) {
          const b = btn('', () => { pendingMove = command('move', {move}); previousSignature = ''; updatePanel(); }, true);
          b.replaceChildren(svgIcon(handIcons[move]), node('span', title));
          b.disabled = submitted || pendingMove;
          b.classList.add('net-hand');
          actions.append(b);
        }
      } else if (d.game === 'gomoku') {
        panel.append(boardPanel(d, command));
      } else if (d.game === 'beatrush') {
        panel.append(beatrushPanel(d, command));
      } else if (d.game === 'connect4') {
        panel.append(connect4Panel(d, command));
      } else {
        panel.append(node('p', '正在进行项目：' + gameTitle(d.game, d)));
      }
    } else if (d.phase === 'finished') {
      appendLast(d);
      panel.append(node('p', names[d.winner] + ' 赢得对决。接下来 120 秒内，败方攻击胜方时会自己失去一颗心。'));
      footRight.push(btn('返回协作', () => closePanel(), true));
    } else {
      panel.append(node('p', d.reason || '本次对决已取消，队伍继续原行程。'));
      footRight.push(btn('返回协作', () => closePanel(), true));
    }

    if (activeDuel(d) && playing) {
      const other = d.players.find(id => id !== myId);
      const iVoted = d.cancelVotes?.includes(myId);
      const theyVoted = d.cancelVotes?.includes(other);
      if (theyVoted) {
        panel.append(node('p', names[other] + ' 提议取消本场对决（取消后双方无赛后权益）。'));
        footLeft.push(btn('同意取消本场', () => send('cancel', {id: d.id})));
      } else if (iVoted) {
        const waitBtn = btn('已提议取消（等待对方同意）', () => {});
        waitBtn.disabled = true;
        footLeft.push(waitBtn);
      } else {
        footLeft.push(btn('取消本场', () => showPanel('cancel')));
      }
    }

    if (!showBoard(d) && (d.phase === 'invite' || activeDuel(d))) {
      const deadline = node('p', d.paused ? '重连保留时间' : '剩余时间', 'net-timer-line');
      const value = node('strong'); value.dataset.clock = ''; deadline.append(value); panel.append(deadline);
    }
    if (actions.children.length) panel.append(actions);
    footRight.push(btn('查看队伍', () => showPanel('team')));
    if (!playing || d.phase === 'invite') footRight.push(btn('返回协作画面', () => closePanel()));
    panel.append(dlgFoot(footLeft, footRight));
  }
  function appendLast(d) {
    if (!d.last) return;
    const {winner, moves, game} = d.last;
    const gTitle = gameTitle(game, d);
    const result = winner == null ? '平局，胜场不变' : names[winner] + ' 获胜';
    const reveal = game === 'rps' && Array.isArray(moves) ? ' · ' + moves.map(m => hands[m]).join(' / ') : '';
    panel.append(node('p', '上局' + (gTitle ? '（' + gTitle + '）' : '') + '：' + result + reveal, 'net-last-line'));
  }
  function boardPanel(d, command) {
    const area = node('div', undefined, 'net-board-area'), board = node('div', undefined, 'net-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', '九路五子棋棋盘');
    const info = node('div', undefined, 'net-board-info');
    const myTurn = d.turn === state.seat;
    const turn = myTurn && !pendingMove && !d.paused;
    const stoneColor = d.turn === d.chooser ? '黑' : '白';
    const turnBanner = node('div', (myTurn ? '轮到你执' + stoneColor + '落子' : '等待 ' + names[d.turn] + '（执' + stoneColor + '）落子') + ' · 连成五子获胜',
      'net-board-turn' + (myTurn ? ' is-my-turn' : ''));
    const choice = node('p', undefined, 'net-board-key');
    const put = btn('确认落子', () => {
      if (!turn || boardSelection < 0 || d.board[boardSelection] !== -1) return;
      pendingMove = command('move', {move:{x:boardSelection % 9, y:Math.floor(boardSelection / 9)}});
      previousSignature = ''; updatePanel();
    }, true);
    const deadline = node('p', d.paused ? '重连保留时间' : '剩余时间', 'net-timer-line');
    const clockVal = node('strong'); clockVal.dataset.clock = ''; deadline.append(clockVal);

    const updateSelection = () => {
      for (let i = 0; i < board.children.length; i++) board.children[i].setAttribute('aria-pressed', String(i === boardSelection));
      choice.textContent = boardSelection < 0 ? '先选择交点，再确认落子。' : '已选 ' + (boardSelection % 9 + 1) + ' 列 ' + (Math.floor(boardSelection / 9) + 1) + ' 行';
      put.disabled = !turn || boardSelection < 0 || d.board[boardSelection] !== -1;
    };
    d.board.forEach((owner, i) => {
      const b = node('button', undefined, 'net-stone' + (i === lastStoneCell && owner !== -1 ? ' is-last' : ''));
      b.type = 'button';
      b.tabIndex = i === (boardSelection >= 0 ? boardSelection : 0) ? 0 : -1;
      b.dataset.cell = String(i);
      if (HOSHI.has(i)) b.dataset.hoshi = 'true';
      if (owner !== -1) b.dataset.color = owner === d.chooser ? 'black' : 'white';
      b.setAttribute('aria-label', (i % 9 + 1) + ' 列 ' + (Math.floor(i / 9) + 1) + ' 行，' + (owner === -1 ? '空位' : names[owner]));
      b.addEventListener('click', () => {
        if (!turn || owner !== -1) return;
        boardSelection = i;
        Array.from(board.children).forEach((cell, idx) => cell.tabIndex = idx === i ? 0 : -1);
        updateSelection();
      });
      b.addEventListener('keydown', event => {
        const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-9, ArrowDown:9}[event.key];
        if (!delta) return;
        event.preventDefault();
        const other = board.children[Math.max(0, Math.min(80, i + delta))];
        b.tabIndex = -1; other.tabIndex = 0; other.focus({preventScroll:true});
      });
      board.append(b);
    });
    updateSelection();
    info.append(turnBanner, choice, put, deadline);
    area.append(board, info);
    return area;
  }
  function updatePanel() {
    if (!dialog.open || !pane || !state) return;
    const d = state.duel;
    const gsCells = Array.isArray(d?.gameState?.cells) ? d.gameState.cells.join(',') : '';
    const revision = d ? [d.id, d.phase, d.round, d.turn, d.stateVersion ?? '', d.gameState?.phase ?? '', d.gameState?.subround ?? '', d.board?.join(','), gsCells, d.submitted?.join(',')].join('/') : '';
    if (pendingRevision !== revision) {
      pendingRevision = revision; pendingMove = false; boardSelection = -1;
    }
    const signature = JSON.stringify([pane, state.seats, state.host, state.world.completed, state.world.awards || null, d, pendingMove, lastStoneCell]);
    if (signature === previousSignature) return;
    previousSignature = signature;

    const wasInPanel = panel.contains(document.activeElement);
    const activeEl = wasInPanel ? document.activeElement : null;
    const focusedCell = activeEl?.closest?.('#net-panel [data-cell]')?.dataset?.cell || '';
    const focusedC4Col = activeEl?.closest?.('#net-panel [data-c4-col]')?.dataset?.c4Col || '';
    const focusedBeat = Boolean(activeEl?.closest?.('#net-panel [data-beat-trigger]'));
    const focusedGame = activeEl?.closest?.('#net-panel [data-game]')?.dataset?.game || '';
    const focusedBtn = wasInPanel && !focusedCell && !focusedC4Col && !focusedBeat && !focusedGame ? activeEl?.closest?.('#net-panel button') : null;
    const focusedLabel = focusedBtn ? focusedBtn.textContent : '';
    panel.replaceChildren();
    dialog.dataset.board = String(pane === 'duel' && showBoard(d));
    if (pane === 'leave') {
      label('net-dlg-title', '离开这个房间？');
      panel.append(node('p', '离开将释放你的座位，其他队员可以继续行程。'));
      const leftBtns = roomCheckpoint ? [btn('从联机检查点转入单人', () => beginCopy(roomCheckpoint))] : [];
      panel.append(dlgFoot(leftBtns, [btn('继续留在房间', () => closePanel(), true), btn('确认离开', endSession)]));
    } else if (pane === 'copy' && proposedCopy) {
      label('net-dlg-title', '复制到单人副本？');
      panel.append(node('p', copySummary(proposedCopy) + ' 确认后离开当前房间。'),
        dlgFoot([], [btn('取消', () => showPanel('leave')), btn('确认复制并进入单人', acceptCopy, true)]));
    } else if (pane === 'cancel') {
      if (!activeDuel(d)) { showPanel(d ? 'duel' : 'team'); return; }
      label('net-dlg-title', '取消本场对决？');
      const other = d.players.find(id => id !== state.seat);
      const theyVoted = d.cancelVotes?.includes(other);
      const desc = theyVoted ? names[other] + ' 已提议取消，确认后立即回到协作，未分胜负的对决没有赛后权益。' : '确认后将向对方发出取消提议；双方同意后回到协作，未分胜负的对决没有赛后权益。';
      panel.append(node('p', desc), dlgFoot([], [btn('继续比赛', () => showPanel('duel'), true), btn('确认取消', () => { send('cancel', {id:d.id}); showPanel('duel'); })]));
    } else if (pane === 'hint') hintPanel();
    else if (pane === 'team') teamPanel();
    else if (pane === 'finish') finishPanel();
    else duelPanel(d);

    if (focusedCell) {
      panel.querySelector('[data-cell="' + focusedCell + '"]')?.focus({preventScroll:true});
    } else if (focusedC4Col) {
      (panel.querySelector('[data-c4-col="' + focusedC4Col + '"]:not(:disabled)') || panel.querySelector('[data-c4-col]:not(:disabled)'))?.focus({preventScroll:true});
    } else if (focusedBeat) {
      const beatBtn = panel.querySelector('[data-beat-trigger]:not(:disabled)');
      (beatBtn || panel.querySelector('button:not(:disabled)') || el('net-close') || dialog)?.focus({preventScroll:true});
    } else if (focusedGame) {
      panel.querySelector('[data-game="' + focusedGame + '"]')?.focus({preventScroll:true});
    } else if (wasInPanel) {
      const matchBtn = focusedLabel ? Array.from(panel.querySelectorAll('button:not(:disabled)')).find(b => b.textContent === focusedLabel) : null;
      (matchBtn || panel.querySelector('button:not(:disabled), input, [tabindex="0"]') || el('net-close'))?.focus({preventScroll:true});
    }
    updateClocks();
  }

  el('online-start').addEventListener('click', enter);
  el('net-create').addEventListener('click', createRoom);
  el('net-import').addEventListener('click', () => beginCopy(RainSave.readRoom()));
  el('net-copy-cancel').addEventListener('click', () => { proposedCopy = null; el('net-copy-confirm').hidden = true; el('net-import').focus(); });
  el('net-copy-accept').addEventListener('click', acceptCopy);
  el('net-resume').addEventListener('click', () => {
    if (session) {
      wakeAudio();
      if (window.RainMobile) RainMobile.autoFullscreen();
      connectAction = 'resume';
      connect({type:'resume', ...session});
    }
  });
  el('net-copy-code').addEventListener('click', async () => {
    const code = state?.code;
    if (!code) return;
    const ok = await copyText(code);
    if (state?.code !== code) return;
    if (ok) {
      syncCopyHeader(true);
      clearTimeout(copyHeaderTimer);
      copyHeaderTimer = setTimeout(() => {
        if (state?.code === code) syncCopyHeader(false);
      }, 1800);
      showNetToast('邀请码 ' + code + ' 已复制', 2000);
    } else {
      showNetToast('邀请码：' + code, 2600);
    }
    if (!el('net-room').hidden && !dialog.open) canvas.focus({preventScroll:true});
  });
  function joinByCode() {
    wakeAudio();
    const field = el('net-code');
    const code = field.value.replace(/[\s-]+/g, '').toUpperCase();
    field.value = code;
    if (el('net-join').disabled) return;
    if (!code) {
      setCodeError('请输入朋友发给你的房间邀请码。');
      field.focus({preventScroll:true});
      return;
    }
    setCodeError('');
    field.blur();
    if (window.RainMobile) RainMobile.autoFullscreen();
    connectAction = 'join';
    connect({type:'join', code});
  }
  el('net-code').addEventListener('input', () => setCodeError(''));
  el('net-join').addEventListener('click', joinByCode);
  el('net-code').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      joinByCode();
    }
  });
  el('net-back').addEventListener('click', () => state ? showPanel('leave') : returnHome());
  el('net-hint-btn').addEventListener('click', () => showPanel('hint'));
  el('net-tools-btn').addEventListener('click', () => showPanel(state?.duel ? 'duel' : state?.world.completed ? 'finish' : 'team'));
  el('net-close').addEventListener('click', () => closePanel());
  dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
  window.addEventListener('mee-yao:key-scheme', () => { if (state) updateHud(); });
})();
