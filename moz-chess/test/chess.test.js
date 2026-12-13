const assert = require('assert');
const Chess = require('../public/chess.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };
const play = (s, uci) => { const m = Chess.findMove(s, Chess.parseSq(uci.slice(0,2)), Chess.parseSq(uci.slice(2,4)), uci[4]); assert(m, 'legal ' + uci); return Chess.applyMove(s, m); };

ok('start position has 20 moves', () => assert.strictEqual(Chess.legalMoves(Chess.fromFEN(Chess.START_FEN)).length, 20));
ok('fools mate is checkmate', () => { let s = Chess.fromFEN(Chess.START_FEN); for (const u of ['f2f3','e7e5','g2g4','d8h4']) s = play(s, u); const st = Chess.status(s); assert(st.over && st.reason === 'checkmate' && st.result === '0-1'); });
ok('castling kingside', () => { let s = Chess.fromFEN('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'); s = play(s, 'e1g1'); assert.strictEqual(s.board[Chess.parseSq('g1')], 'K'); assert.strictEqual(s.board[Chess.parseSq('f1')], 'R'); });
ok('castling through check forbidden', () => { const s = Chess.fromFEN('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1'); assert(!Chess.legalMoves(s).some(m => m.castle === 'K')); });
ok('en passant', () => { let s = Chess.fromFEN(Chess.START_FEN); for (const u of ['e2e4','a7a6','e4e5','d7d5']) s = play(s, u); s = play(s, 'e5d6'); assert.strictEqual(s.board[Chess.parseSq('d6')], 'P'); assert.strictEqual(s.board[Chess.parseSq('d5')], null); });
ok('promotion to queen', () => { let s = Chess.fromFEN('8/P7/8/8/8/8/k6K/8 w - - 0 1'); s = play(s, 'a7a8q'); assert.strictEqual(s.board[Chess.parseSq('a8')], 'Q'); });
ok('stalemate', () => { const s = Chess.fromFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); const st = Chess.status(s); assert(st.over && st.reason === 'stalemate'); });
ok('pinned piece cannot move', () => { const s = Chess.fromFEN('4k3/8/8/8/4r3/8/4N3/4K3 w - - 0 1'); assert(!Chess.legalMoves(s).some(m => m.from === Chess.parseSq('e2'))); });
ok('FEN roundtrip', () => { const f = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'; assert.strictEqual(Chess.toFEN(Chess.fromFEN(f)), f); });
ok('SAN + opening name', () => { let s = Chess.fromFEN(Chess.START_FEN); const sans = []; for (const u of ['e2e4','c7c5']) { const m = Chess.findMove(s, Chess.parseSq(u.slice(0,2)), Chess.parseSq(u.slice(2,4))); sans.push(Chess.moveToSAN(s, m)); s = Chess.applyMove(s, m); } assert.deepStrictEqual(sans, ['e4','c5']); assert.strictEqual(Chess.openingName(sans), 'Sicilian Defense'); });
ok('AI returns legal move and finds mate in 1', () => { const s = Chess.fromFEN('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1'); const r = Chess.bestMove(s, 2); assert(r && r.move); const s2 = Chess.fromFEN('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1'); const r2 = Chess.bestMove(s2, 2); assert(r2.san.includes('#'), r2.san); });
ok('AI captures free queen', () => { const s = Chess.fromFEN('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1'); const r = Chess.bestMove(s, 2); assert.strictEqual(r.san, 'Rxd5'); });
console.log(`\n${n} tests passed`);
