'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const {randomInt} = require('node:crypto');
const {performance} = require('node:perf_hooks');
const {WebSocket, WebSocketServer} = require('ws');
const {Room} = require('./room.cjs');
const {GameError, requirePlay} = require('./duel.cjs');

const files = new Map([['/', 'index.html'], ['/index.html', 'index.html'], ['/sw.js', 'sw.js']]);
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const wallTime = () => Math.trunc(performance.timeOrigin + performance.now());
function exactOrigin(value) {
  const u = new URL(value);
  if (!['https:', 'http:'].includes(u.protocol) || u.origin !== value || /[\s*;]/.test(value)) {
    throw Error('Expected a complete HTTP(S) origin without a path.');
  }
  return u.origin;
}
function config(env = process.env) {
  const host = env.HOST || '127.0.0.1';
  const port = Number(env.PORT || 18982);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT.');
  if (!!env.TLS_CERT !== !!env.TLS_KEY) throw Error('Set TLS_CERT and TLS_KEY together.');
  const tls = env.TLS_CERT ? {cert:fs.readFileSync(env.TLS_CERT), key:fs.readFileSync(env.TLS_KEY)} : undefined;
  if (!env.GAME_ORIGIN && !['127.0.0.1','localhost','::1'].includes(host)) throw Error('Set GAME_ORIGIN for a public listener.');
  const origin = exactOrigin(env.GAME_ORIGIN || ((tls ? 'https://' : 'http://') + (host === '::1' ? '[::1]' : host) + ':' + port));
  const extraOrigins = (env.EXTRA_ORIGINS || '').trim().split(/\s+/).filter(Boolean).map(exactOrigin);
  const ancestors = (env.FRAME_ANCESTORS || '').trim().split(/\s+/).filter(Boolean).map(exactOrigin);
  let trustProxyHops = 0;
  if (env.TRUST_PROXY_HOPS !== undefined && env.TRUST_PROXY_HOPS !== '') {
    if (!/^[0-5]$/.test(String(env.TRUST_PROXY_HOPS).trim())) throw Error('Invalid TRUST_PROXY_HOPS.');
    trustProxyHops = Number(env.TRUST_PROXY_HOPS);
  }
  return {host, port, tls, origin, extraOrigins, ancestors, trustProxyHops};
}
function clientKey(req, hops) {
  const remote = req.socket.remoteAddress || 'unknown';
  if (!hops) return remote;
  const raw = req.headers['x-forwarded-for'];
  const header = Array.isArray(raw) ? raw.join(',') : (raw || '');
  const chain = header.split(',').map(part => part.trim()).filter(Boolean);
  chain.push(remote);
  return chain[Math.max(0, chain.length - 1 - hops)] || remote;
}
function rate(limit, windowMs) {
  let start = -Infinity, count = 0;
  return now => {
    if (now - start >= windowMs) { start = now; count = 0; }
    return ++count <= limit;
  };
}
function createRoomServer(options = {}) {
  const root = options.root || path.resolve(__dirname,'..');
  const now = options.now || wallTime;
  const worldFactory = options.worldFactory || (checkpoint => new (require('./world.cjs').World)(checkpoint));
  const rooms = new Map();
  const peers = new Set();
  const addresses = new Map();
  const maxRooms = options.maxRooms || 64;
  const trustProxyHops = options.trustProxyHops ?? 0;
  if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 5) {
    throw Error('Invalid TRUST_PROXY_HOPS.');
  }
  const wsServer = new WebSocketServer({noServer:true, maxPayload:4096, perMessageDeflate:false});
  const origin = () => options.origin || 'http://127.0.0.1:' + server.address().port;
  const extraOrigins = (options.extraOrigins || []).map(exactOrigin);
  const allowedOrigins = () => new Set([origin(), ...extraOrigins]);
  const ancestors = (options.ancestors || []).map(exactOrigin);
  if (options.origin) exactOrigin(options.origin);
  const handleHttp = (req,res) => {
    const pathname = (req.url || '/').split('?')[0];
    const wsSources = [...allowedOrigins()].map(u => u.replace(/^http/, 'ws'));
    const policy = ["default-src 'self'", "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' data: blob:",
      ["connect-src", "'self'", ...wsSources].join(' '), "object-src 'none'",
      "base-uri 'none'", ["frame-ancestors", "'self'", ...ancestors].join(' ')].join('; ');
    res.setHeader('Content-Security-Policy', policy);
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405, {Allow:'GET, HEAD'}).end(); return; }
    if (pathname === '/health') { res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}).end(req.method === 'HEAD' ? undefined : '{"ok":true}'); return; }
    if (!files.has(pathname)) { res.writeHead(404).end(); return; }
    const filename = files.get(pathname);
    fs.readFile(path.join(root, filename), (err,data) => {
      if (err) { res.writeHead(503).end('Build the game first.'); return; }
      res.writeHead(200, {'Content-Type':filename.endsWith('.js') ? 'application/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control':filename === 'sw.js' ? 'no-cache, no-store, must-revalidate' : 'no-cache'});
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  };
  const server = options.tls ? https.createServer(options.tls, handleHttp) : http.createServer(handleHttp);
  server.headersTimeout = 15_000;
  server.requestTimeout = 20_000;
  function addrBudget(key, at) {
    let entry = addresses.get(key);
    if (!entry) {
      entry = {handshakes:rate(180,60_000), creates:rate(18,60_000), joins:rate(90,60_000), last:at, count:0};
      addresses.set(key,entry);
    }
    entry.last = at;
    return entry;
  }
  server.on('upgrade', (req,socket,head) => {
    if (req.url !== '/rooms' || !allowedOrigins().has(req.headers.origin)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return;
    }
    const key = clientKey(req, trustProxyHops);
    const at = now();
    if (peers.size >= 3 * maxRooms + 32 || (!addresses.has(key) && addresses.size >= 2048)) {
      socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return;
    }
    const budget = addrBudget(key, at);
    if (budget.count >= 48 || !budget.handshakes(at)) {
      socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n'); return;
    }
    wsServer.handleUpgrade(req,socket,head, ws => accept(ws,budget));
  });
  function join(peer, msg, at, budget) {
    if (msg.type === 'create') {
      requirePlay(budget.creates(at) && rooms.size < maxRooms,'capacity','房间暂满或开房过于频繁，请稍后再试。');
      let code;
      do { code = Array.from({length:7}, () => alphabet[randomInt(alphabet.length)]).join(''); } while (rooms.has(code));
      const room = new Room(code,worldFactory(msg.checkpoint));
      rooms.set(code,room);
      room.attach(peer,undefined,at);
      return;
    }
    requirePlay((msg.type === 'join' || msg.type === 'resume') && typeof msg.code === 'string' && budget.joins(at),
      'join-required','请创建房间或输入有效邀请码。');
    const room = rooms.get(msg.code.trim().toUpperCase());
    requirePlay(room,'room-gone','房间不存在或已关闭。');
    if (msg.type === 'resume') requirePlay(typeof msg.token === 'string','bad-resume','席位恢复凭证无效。');
    room.attach(peer,msg.type === 'resume' ? msg.token : undefined,at);
  }
  function accept(ws,budget) {
    budget.count++;
    const peer = {ws, room:null, seat:null, seq:0, idleSince:now(), pongAt:now(), acceptMessage:rate(160,1000),
      send(message) {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (ws.bufferedAmount > 256 * 1024) { ws.close(1013,'Slow connection'); return; }
        ws.send(JSON.stringify(message));
      }};
    peers.add(peer);
    ws.on('pong', () => { peer.pongAt = now(); });
    ws.on('error', () => ws.terminate());
    ws.on('message', (data,binary) => {
      const at = now();
      if (binary || !peer.acceptMessage(at)) { ws.close(1008,'Unsupported input'); return; }
      try {
        let msg;
        try { msg = JSON.parse(data.toString('utf8')); } catch { ws.close(1007,'Invalid JSON'); return; }
        requirePlay(msg && !Array.isArray(msg) && typeof msg === 'object' && typeof msg.type === 'string','invalid','无法识别消息。');
        if (peer.room) peer.room.command(peer,msg,at);
        else join(peer,msg,at,budget);
      } catch (err) {
        if (err instanceof GameError) peer.send({type:'error', code:err.code, message:err.message});
        else {
          console.error('Room command failed:', err.name);
          ws.close(1011,'Room unavailable');
        }
      }
    });
    ws.on('close', () => {
      peers.delete(peer);
      budget.count--;
      budget.last = now();
      peer.room?.disconnect(peer, now());
    });
  }
  let previous = now(), debt = 0, nextSend = previous, nextPing = previous + 10_000;
  const timer = setInterval(() => {
    const at = now();
    debt = Math.min(0.12, debt + Math.max(0, at - previous) / 1000);
    previous = at;
    let steps = Math.floor((debt + Number.EPSILON) * 60);
    debt -= steps / 60;
    const send = at >= nextSend;
    if (send) nextSend = at + 65;
    for (const [code,room] of rooms) {
      if (steps === 0) room.maintain(at);
      for (let i=0; i<steps; i++) room.tick(1/60, at);
      if (room.seats.every(entry => !entry)) rooms.delete(code);
      else if (send || room.dirty) room.broadcast(at);
    }
    if (at < nextPing) return;
    nextPing = at + 10_000;
    for (const peer of peers) {
      if ((!peer.room && at - peer.idleSince > 10_000) || at - peer.pongAt > 25_000) peer.ws.terminate();
      else if (peer.ws.readyState === WebSocket.OPEN) peer.ws.ping();
    }
    for (const [key,budget] of addresses) if (!budget.count && at - budget.last > 65_000) addresses.delete(key);
  }, 1000/60);
  timer.unref();
  async function close() {
    clearInterval(timer);
    for (const peer of peers) peer.ws.terminate();
    wsServer.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
  }
  return {server, close};
}
if (require.main === module) {
  const settings = config();
  const app = createRoomServer(settings);
  app.server.on('error', err => { console.error('Room server:',err.message); process.exitCode = 1; });
  app.server.listen(settings.port,settings.host, () => console.log('Mee-Yao rooms: '+settings.origin));
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,() => { void app.close(); });
}
module.exports = {createRoomServer,config};
