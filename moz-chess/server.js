// Moz Chess server — zero dependencies (built-in http only).
const http = require('http');
const fs = require('fs');
const path = require('path');
const Chess = require('./public/chess.js');
const PORT = process.env.PORT || 3000;
const rooms = new Map(); // code -> {fen, sans, players:{w,b}, chat:[], result}

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readBody(req) { return new Promise(resolve => { let d = ''; req.on('data', c => { d += c; if (d.length > 1e6) req.destroy(); }); req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } }); }); }
function roomView(r) { return { fen: r.fen, sans: r.sans, players: r.players, chat: r.chat.slice(-50), result: r.result, spectators: r.spectators }; }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, app: 'moz-chess', rooms: rooms.size });
    if (url.pathname === '/api/room/create' && req.method === 'POST') {
      const b = await readBody(req);
      let code; do { code = Math.random().toString(36).slice(2, 8).toUpperCase(); } while (rooms.has(code));
      const color = b.color === 'b' ? 'b' : 'w';
      rooms.set(code, { fen: Chess.START_FEN, sans: [], players: { [color]: String(b.name || 'Player').slice(0, 24) }, chat: [], result: null, spectators: 0, created: Date.now() });
      return send(res, 200, { code, color, ...roomView(rooms.get(code)) });
    }
    if (url.pathname === '/api/room/join' && req.method === 'POST') {
      const b = await readBody(req); const r = rooms.get(String(b.code || '').toUpperCase());
      if (!r) return send(res, 404, { error: 'room not found' });
      const free = !r.players.w ? 'w' : !r.players.b ? 'b' : null;
      if (free && !b.spectate) r.players[free] = String(b.name || 'Player').slice(0, 24); else r.spectators++;
      return send(res, 200, { code: String(b.code).toUpperCase(), color: free && !b.spectate ? free : 'spectator', ...roomView(r) });
    }
    if (url.pathname === '/api/room/state') {
      const r = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
      if (!r) return send(res, 404, { error: 'room not found' });
      return send(res, 200, roomView(r));
    }
    if (url.pathname === '/api/room/move' && req.method === 'POST') {
      const b = await readBody(req); const r = rooms.get(String(b.code || '').toUpperCase());
      if (!r) return send(res, 404, { error: 'room not found' });
      const s = Chess.fromFEN(r.fen);
      if (s.turn !== b.color) return send(res, 400, { error: 'not your turn' });
      const m = Chess.findMove(s, b.from, b.to, b.promotion);
      if (!m) return send(res, 400, { error: 'illegal move' });
      r.sans.push(Chess.moveToSAN(s, m));
      const n = Chess.applyMove(s, m); r.fen = Chess.toFEN(n);
      const st = Chess.status(n); if (st.over) r.result = st.result + ' ' + st.reason;
      return send(res, 200, roomView(r));
    }
    if (url.pathname === '/api/room/chat' && req.method === 'POST') {
      const b = await readBody(req); const r = rooms.get(String(b.code || '').toUpperCase());
      if (!r) return send(res, 404, { error: 'room not found' });
      r.chat.push({ name: String(b.name || 'Player').slice(0, 24), text: String(b.text || '').slice(0, 200), t: Date.now() });
      return send(res, 200, roomView(r));
    }
    if (url.pathname === '/api/room/resign' && req.method === 'POST') {
      const b = await readBody(req); const r = rooms.get(String(b.code || '').toUpperCase());
      if (!r) return send(res, 404, { error: 'room not found' });
      r.result = (b.color === 'w' ? '0-1' : '1-0') + ' resign';
      return send(res, 200, roomView(r));
    }
    // static
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!/^[a-zA-Z0-9._-]+$/.test(file)) return send(res, 404, { error: 'not found' });
    const fp = path.join(__dirname, 'public', file);
    fs.readFile(fp, (err, data) => {
      if (err) return send(res, 404, { error: 'not found' });
      const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/plain; charset=utf-8';
      send(res, 200, data.toString(), type);
    });
  } catch (e) { send(res, 500, { error: String(e && e.message || e) }); }
});
if (require.main === module) server.listen(PORT, () => console.log(`♟️ Moz Chess: http://localhost:${PORT}`));
module.exports = server;
