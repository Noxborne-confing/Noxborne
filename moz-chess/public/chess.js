// Moz Chess engine — shared by browser, server and tests. No dependencies.
(function (root, factory) { const api = factory(); if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Chess = api; })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const FILES = 'abcdefgh';
const idx = (x, y) => y * 8 + x;
const xy = i => [i % 8, Math.floor(i / 8)];
const sqName = i => FILES[i % 8] + (8 - Math.floor(i / 8));
const parseSq = s => idx(FILES.indexOf(s[0]), 8 - Number(s[1]));
const colorOf = p => !p ? null : (p === p.toUpperCase() ? 'w' : 'b');
const opp = c => c === 'w' ? 'b' : 'w';
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function fromFEN(fen) {
  const parts = String(fen || START_FEN).trim().split(/\s+/);
  const board = new Array(64).fill(null);
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('Bad FEN');
  rows.forEach((row, y) => { let x = 0; for (const ch of row) { if (/\d/.test(ch)) x += Number(ch); else { board[idx(x, y)] = ch; x++; } } if (x !== 8) throw new Error('Bad FEN row'); });
  const cast = parts[2] || '-';
  return { board, turn: parts[1] === 'b' ? 'b' : 'w',
    castling: { K: cast.includes('K'), Q: cast.includes('Q'), k: cast.includes('k'), q: cast.includes('q') },
    ep: parts[3] && parts[3] !== '-' ? parseSq(parts[3]) : null,
    half: Number(parts[4] || 0), full: Number(parts[5] || 1) };
}
function toFEN(s) {
  let out = '';
  for (let y = 0; y < 8; y++) { let empty = 0; for (let x = 0; x < 8; x++) { const p = s.board[idx(x, y)]; if (!p) empty++; else { if (empty) { out += empty; empty = 0; } out += p; } } if (empty) out += empty; if (y < 7) out += '/'; }
  const cast = ['K','Q','k','q'].filter(k => s.castling[k]).join('') || '-';
  return `${out} ${s.turn} ${cast} ${s.ep == null ? '-' : sqName(s.ep)} ${s.half} ${s.full}`;
}
function clone(s) { return { board: s.board.slice(), turn: s.turn, castling: { ...s.castling }, ep: s.ep, half: s.half, full: s.full }; }

function isAttacked(s, target, by) {
  const [tx, ty] = xy(target);
  // pawns
  const py = by === 'w' ? ty + 1 : ty - 1;
  for (const dx of [-1, 1]) { const x = tx + dx; if (x >= 0 && x < 8 && py >= 0 && py < 8 && s.board[idx(x, py)] === (by === 'w' ? 'P' : 'p')) return true; }
  for (const [dx, dy] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]) {
    const x = tx + dx, y = ty + dy; if (x >= 0 && x < 8 && y >= 0 && y < 8 && s.board[idx(x, y)] === (by === 'w' ? 'N' : 'n')) return true; }
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const x = tx + dx, y = ty + dy;
    if (x >= 0 && x < 8 && y >= 0 && y < 8 && s.board[idx(x, y)] === (by === 'w' ? 'K' : 'k')) return true; }
  const slide = (dirs, types) => { for (const [dx, dy] of dirs) { let x = tx + dx, y = ty + dy;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) { const p = s.board[idx(x, y)];
      if (p) { if (colorOf(p) === by && types.includes(p.toUpperCase())) return true; break; } x += dx; y += dy; } } return false; };
  if (slide([[1,0],[-1,0],[0,1],[0,-1]], ['R','Q'])) return true;
  if (slide([[1,1],[1,-1],[-1,1],[-1,-1]], ['B','Q'])) return true;
  return false;
}
function kingPos(s, c) { return s.board.indexOf(c === 'w' ? 'K' : 'k'); }
function inCheck(s, c) { const k = kingPos(s, c); return k >= 0 && isAttacked(s, k, opp(c)); }

function pseudoMoves(s, color) {
  const moves = [];
  const add = (from, to, extra) => moves.push(Object.assign({ from, to }, extra || {}));
  for (let i = 0; i < 64; i++) {
    const p = s.board[i]; if (!p || colorOf(p) !== color) continue;
    const [x, y] = xy(i), t = p.toUpperCase();
    if (t === 'P') {
      const dir = color === 'w' ? -1 : 1, startY = color === 'w' ? 6 : 1, promoY = color === 'w' ? 0 : 7;
      const one = idx(x, y + dir);
      const pushPawn = to => { if (xy(to)[1] === promoY) for (const pr of ['Q','R','B','N']) add(i, to, { promotion: color === 'w' ? pr : pr.toLowerCase() }); else add(i, to); };
      if (y + dir >= 0 && y + dir < 8 && !s.board[one]) { pushPawn(one);
        const two = idx(x, y + 2 * dir); if (y === startY && !s.board[two]) add(i, two, { double: true }); }
      for (const dx of [-1, 1]) { const nx = x + dx, ny = y + dir; if (nx < 0 || nx > 7 || ny < 0 || ny > 7) continue;
        const to = idx(nx, ny), q = s.board[to];
        if (q && colorOf(q) !== color) pushPawn(to);
        else if (s.ep === to) add(i, to, { ep: true }); }
    } else if (t === 'N' || t === 'K') {
      const dirs = t === 'N' ? [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]
                             : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for (const [dx, dy] of dirs) { const nx = x + dx, ny = y + dy; if (nx < 0 || nx > 7 || ny < 0 || ny > 7) continue;
        const to = idx(nx, ny), q = s.board[to]; if (!q || colorOf(q) !== color) add(i, to); }
      if (t === 'K') { // castling
        const home = color === 'w' ? 7 : 0;
        if (y === home && x === 4 && !inCheck(s, color)) {
          const rights = color === 'w' ? ['K','Q'] : ['k','q'];
          if (s.castling[rights[0]] && s.board[idx(7, home)] === (color === 'w' ? 'R' : 'r') &&
              !s.board[idx(5, home)] && !s.board[idx(6, home)] &&
              !isAttacked(s, idx(5, home), opp(color)) && !isAttacked(s, idx(6, home), opp(color)))
            add(i, idx(6, home), { castle: 'K' });
          if (s.castling[rights[1]] && s.board[idx(0, home)] === (color === 'w' ? 'R' : 'r') &&
              !s.board[idx(1, home)] && !s.board[idx(2, home)] && !s.board[idx(3, home)] &&
              !isAttacked(s, idx(3, home), opp(color)) && !isAttacked(s, idx(2, home), opp(color)))
            add(i, idx(2, home), { castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'R' ? [[1,0],[-1,0],[0,1],[0,-1]] : t === 'B' ? [[1,1],[1,-1],[-1,1],[-1,-1]]
                             : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      for (const [dx, dy] of dirs) { let nx = x + dx, ny = y + dy;
        while (nx >= 0 && nx < 8 && ny >= 0 && ny < 8) { const to = idx(nx, ny), q = s.board[to];
          if (!q) add(i, to); else { if (colorOf(q) !== color) add(i, to); break; } nx += dx; ny += dy; } }
    }
  }
  return moves;
}
function applyMove(s, m) {
  const n = clone(s), p = n.board[m.from], color = colorOf(p);
  const captured = m.ep ? n.board[idx(xy(m.to)[0], xy(m.from)[1])] : n.board[m.to];
  n.board[m.from] = null;
  if (m.ep) n.board[idx(xy(m.to)[0], xy(m.from)[1])] = null;
  n.board[m.to] = m.promotion || p;
  if (m.castle) { const home = color === 'w' ? 7 : 0;
    if (m.castle === 'K') { n.board[idx(5, home)] = n.board[idx(7, home)]; n.board[idx(7, home)] = null; }
    else { n.board[idx(3, home)] = n.board[idx(0, home)]; n.board[idx(0, home)] = null; } }
  if (p === 'K') { n.castling.K = n.castling.Q = false; }
  if (p === 'k') { n.castling.k = n.castling.q = false; }
  const rookHomes = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  if (rookHomes[m.from]) n.castling[rookHomes[m.from]] = false;
  if (rookHomes[m.to]) n.castling[rookHomes[m.to]] = false;
  n.ep = m.double ? idx(xy(m.from)[0], (xy(m.from)[1] + xy(m.to)[1]) / 2) : null;
  n.half = (p.toUpperCase() === 'P' || captured) ? 0 : n.half + 1;
  if (color === 'b') n.full++;
  n.turn = opp(color);
  n.capturedPiece = captured || null;
  return n;
}
function legalMoves(s, color) {
  color = color || s.turn;
  return pseudoMoves(s, color).filter(m => !inCheck(applyMove(s, m), color));
}
function status(s) {
  const moves = legalMoves(s, s.turn), check = inCheck(s, s.turn);
  if (!moves.length) return check ? { over: true, result: s.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate', check }
                                  : { over: true, result: '1/2-1/2', reason: 'stalemate', check };
  const pieces = s.board.filter(Boolean);
  if (pieces.length === 2) return { over: true, result: '1/2-1/2', reason: 'insufficient', check };
  if (s.half >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty', check };
  return { over: false, check, moves: moves.length };
}
function moveToSAN(s, m) {
  if (m.castle) { const base = m.castle === 'K' ? 'O-O' : 'O-O-O'; const n = applyMove(s, m); const st = status(n);
    return base + (st.reason === 'checkmate' ? '#' : st.check ? '+' : ''); }
  const p = s.board[m.from], t = p.toUpperCase(), capture = !!(s.board[m.to] || m.ep);
  let san = '';
  if (t === 'P') san = (capture ? FILES[xy(m.from)[0]] + 'x' : '') + sqName(m.to) + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
  else {
    const others = legalMoves(s, s.turn).filter(o => o.to === m.to && o.from !== m.from && s.board[o.from] === p);
    let dis = '';
    if (others.length) dis = others.some(o => xy(o.from)[0] === xy(m.from)[0]) ? String(8 - xy(m.from)[1]) : FILES[xy(m.from)[0]];
    san = t + dis + (capture ? 'x' : '') + sqName(m.to);
  }
  const n = applyMove(s, m), st = status(n);
  return san + (st.reason === 'checkmate' ? '#' : st.check ? '+' : '');
}
function findMove(s, from, to, promotion) {
  const cands = legalMoves(s, s.turn).filter(m => m.from === from && m.to === to);
  if (!cands.length) return null;
  if (cands[0].promotion) return cands.find(m => m.promotion.toUpperCase() === (promotion || 'Q').toUpperCase()) || cands[0];
  return cands[0];
}
// ---------- AI ----------
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
const PST = {
  P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};
function evaluate(s) { // centipawns, positive = white better
  let score = 0;
  for (let i = 0; i < 64; i++) { const p = s.board[i]; if (!p) continue; const t = p.toUpperCase();
    const pstIdx = colorOf(p) === 'w' ? i : idx(xy(i)[0], 7 - xy(i)[1]);
    const v = VAL[t] + (PST[t] ? PST[t][pstIdx] : 0);
    score += colorOf(p) === 'w' ? v : -v; }
  return score;
}
function ordered(s, moves) {
  return moves.map(m => { const cap = s.board[m.to]; let sc = cap ? 10 * VAL[cap.toUpperCase()] - VAL[s.board[m.from].toUpperCase()] / 10 : 0;
    if (m.promotion) sc += 900; return [sc, m]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
function search(s, depth, alpha, beta) {
  const st = status(s);
  if (st.over) { if (st.reason === 'checkmate') return s.turn === 'w' ? -100000 - depth : 100000 + depth; return 0; }
  if (depth === 0) return evaluate(s);
  const moves = ordered(s, legalMoves(s, s.turn));
  if (s.turn === 'w') { let best = -Infinity; for (const m of moves) { best = Math.max(best, search(applyMove(s, m), depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (beta <= alpha) break; } return best; }
  let best = Infinity; for (const m of moves) { best = Math.min(best, search(applyMove(s, m), depth - 1, alpha, beta)); beta = Math.min(beta, best); if (beta <= alpha) break; } return best;
}
function bestMove(s, depth, randomness) {
  depth = depth || 2; randomness = randomness || 0;
  const moves = ordered(s, legalMoves(s, s.turn)); if (!moves.length) return null;
  const scored = moves.map(m => ({ m, score: search(applyMove(s, m), depth - 1, -Infinity, Infinity) + (randomness ? (Math.random() * 2 - 1) * randomness : 0) }));
  scored.sort((a, b) => s.turn === 'w' ? b.score - a.score : a.score - b.score);
  return { move: scored[0].m, score: scored[0].score, san: moveToSAN(s, scored[0].m), alternatives: scored.slice(0, 3).map(x => ({ san: moveToSAN(s, x.m), score: Math.round(x.score) })) };
}
const OPENINGS = [
  ['e4 e5 Nf3 Nc6 Bb5', 'Ruy Lopez'], ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game'], ['e4 c5', 'Sicilian Defense'],
  ['e4 e6', 'French Defense'], ['e4 c6', 'Caro-Kann'], ['d4 d5 c4', "Queen's Gambit"], ['d4 Nf6', 'Indian Defense'],
  ['e4 e5', "King's Pawn Opening"], ['d4 d5', "Queen's Pawn Game"], ['c4', 'English Opening'], ['Nf3', 'Reti Opening'], ['e4', "King's Pawn"], ['d4', "Queen's Pawn"]
];
function openingName(sans) { const seq = sans.map(x => x.replace(/[+#]$/, '')).join(' ');
  let best = null; for (const [line, name] of OPENINGS) if (seq === line || seq.startsWith(line + ' ')) if (!best || line.length > best[0].length) best = [line, name];
  return best ? best[1] : null; }
return { START_FEN, fromFEN, toFEN, clone, legalMoves, applyMove, status, inCheck, moveToSAN, findMove,
         evaluate, bestMove, openingName, sqName, parseSq, colorOf, VAL };
});
