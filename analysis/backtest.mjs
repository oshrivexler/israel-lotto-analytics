/**
 * בק-טסט שקוף: לכל אחת מההגרלות האחרונות משחזר מה המנוע היה מנבא על סמך
 * הנתונים שעד אותה נקודה בלבד, ומשווה לתוצאה שבאמת יצאה — ספירת פגיעות אמיתית.
 * קורא src/data/draws.json, כותב src/data/backtest.json.
 *
 * הערה: לוגיקת יצירת הצירופים כאן משקפת את מודלי analyze.mjs (מודלים דטרמיניסטיים).
 * הרצה:  node analysis/backtest.mjs   (אחרי analyze.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DRAWS = path.join(ROOT, 'src', 'data', 'draws.json');
const OUT = path.join(ROOT, 'src', 'data', 'backtest.json');

const MAIN_MAX = 37, PICK = 6;
const NUMBERS = Array.from({ length: MAIN_MAX }, (_, i) => i + 1);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => sum(a) / a.length;
const sstd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const jsRound = (x) => Math.floor(x + 0.5);
const imul = (a, b) => (a * b) & 0xffffffff;
function mulberry32(seed) { let t = seed & 0xffffffff; return () => { t = (t + 0x6d2b79f5) & 0xffffffff; let r = imul(t ^ (t >>> 15), 1 | t); r = (r ^ ((r + imul(r ^ (r >>> 7), 61 | r)) & 0xffffffff)) & 0xffffffff; r ^= r >>> 14; return (r >>> 0) / 4294967296; }; }
const norm = (arr) => { const v = arr.map((o) => o.v); const lo = Math.min(...v), hi = Math.max(...v), sp = (hi - lo) || 1; const m = {}; arr.forEach((o) => { m[o.n] = (o.v - lo) / sp; }); return m; };

function buildTickets(rows) {
  const last = rows[rows.length - 1];
  const oneY = new Date(last.dt); oneY.setUTCFullYear(oneY.getUTCFullYear() - 1);
  const freq = (pred) => { const c = new Array(MAIN_MAX + 1).fill(0); let d = 0; for (const r of rows) { if (pred && !pred(r)) continue; d++; for (const n of r.nums) c[n]++; } return { c, d }; };
  const all = freq(null), y1 = freq((r) => r.dt >= oneY);
  const lastSeen = new Array(MAIN_MAX + 1).fill(-1); rows.forEach((r, i) => r.nums.forEach((n) => { lastSeen[n] = i; }));
  const total = rows.length;
  const gaps = NUMBERS.map((n) => ({ n, gap: lastSeen[n] === -1 ? total : total - 1 - lastSeen[n] }));
  const sums = rows.map((r) => sum(r.nums));
  const sm = mean(sums), sd = sstd(sums), sweet = { lo: jsRound(sm - sd), hi: jsRound(sm + sd) };
  const eo = new Array(PICK + 1).fill(0); rows.forEach((r) => { eo[r.nums.filter((n) => n % 2 === 0).length]++; });
  const eoArr = eo.map((c, e) => ({ e, c })).sort((a, b) => b.c - a.c); let acc = 0; const sw = new Set();
  for (const s of eoArr) { sw.add(s.e); acc += s.c / rows.length; if (acc >= 0.8) break; }
  const co = Array.from({ length: MAIN_MAX + 1 }, () => new Array(MAIN_MAX + 1).fill(0));
  for (const r of rows) for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { co[r.nums[i]][r.nums[j]]++; co[r.nums[j]][r.nums[i]]++; }
  const compCent = NUMBERS.map((n) => ({ n, v: NUMBERS.reduce((s, m) => s + (m !== n ? co[n][m] : 0), 0) }));
  const T = Array.from({ length: MAIN_MAX + 1 }, () => new Array(MAIN_MAX + 1).fill(0));
  const yc = new Array(MAIN_MAX + 1).fill(0);
  for (let i = 0; i < rows.length - 1; i++) { for (const y of rows[i].nums) { yc[y]++; for (const x of rows[i + 1].nums) T[y][x]++; } }
  const tScore = NUMBERS.map((x) => { let s = 0, u = 0; for (const y of last.nums) if (yc[y] > 0) { s += T[y][x] / yc[y]; u++; } return { n: x, v: u ? s / u : 0 }; });
  const transRank = [...tScore].sort((a, b) => b.v - a.v);
  const hotRaw = NUMBERS.map((n) => ({ n, v: 0.5 * all.c[n] / all.d + 0.5 * (y1.d ? y1.c[n] / y1.d : 0) }));
  const hotN = norm(hotRaw), overN = norm(gaps.map((g) => ({ n: g.n, v: g.gap }))), transN = norm(tScore), compN = norm(compCent);
  const ens = {}; NUMBERS.forEach((n) => { ens[n] = 0.35 * hotN[n] + 0.25 * overN[n] + 0.20 * transN[n] + 0.20 * compN[n]; });
  const rng = mulberry32(0x10770 ^ last.id);
  const wFor = (w) => { const m = {}; NUMBERS.forEach((n) => { m[n] = w.hot * hotN[n] + w.over * overN[n] + w.trans * transN[n] + 0.02; }); return m; };
  const pick = (w, ex) => { const pool = NUMBERS.filter((n) => !ex.has(n)); const tot = pool.reduce((s, n) => s + w[n], 0); let r = rng() * tot; for (const n of pool) { r -= w[n]; if (r <= 0) return n; } return pool[pool.length - 1]; };
  const sumOk = (c) => sum(c) >= sweet.lo && sum(c) <= sweet.hi, evenOk = (c) => sw.has(c.filter((n) => n % 2 === 0).length);
  const gen = (w) => { for (let a = 0; a < 4000; a++) { const ch = new Set(); while (ch.size < PICK) ch.add(pick(w, ch)); const c = [...ch].sort((x, y) => x - y); if (sumOk(c) && evenOk(c)) return c; } const ch = new Set(); while (ch.size < PICK) ch.add(pick(w, ch)); return [...ch].sort((x, y) => x - y); };
  const genComp = () => { let best = null, bc = -1; for (const a of NUMBERS) for (let b = a + 1; b <= MAIN_MAX; b++) if (co[a][b] > bc) { bc = co[a][b]; best = [a, b]; } const ch = [best[0], best[1]]; while (ch.length < PICK) { let cd = -1, cs = -1; for (const m of NUMBERS) { if (ch.includes(m)) continue; const sc = ch.reduce((s, c) => s + co[m][c], 0); if (sc > cs) { cs = sc; cd = m; } } ch.push(cd); } return [...ch].sort((x, y) => x - y); };
  const genSpread = () => { const bands = [[1, 9], [10, 18], [19, 27], [28, 37]]; const ch = []; for (const [lo, hi] of bands) { let cd = -1, be = -Infinity; for (let n = lo; n <= hi; n++) if (!ch.includes(n) && ens[n] > be) { be = ens[n]; cd = n; } ch.push(cd); } const rest = NUMBERS.filter((n) => !ch.includes(n)).sort((a, b) => ens[b] - ens[a] || a - b); while (ch.length < PICK) ch.push(rest.shift()); return [...ch].sort((x, y) => x - y); };
  const strategies = [
    { k: 'איזון מלא', w: { hot: 0.34, over: 0.33, trans: 0.33 } },
    { k: 'חמים', w: { hot: 0.60, over: 0.15, trans: 0.25 } },
    { k: 'באיחור', w: { hot: 0.15, over: 0.60, trans: 0.25 } },
    { k: 'מרקוב', w: { hot: 0.20, over: 0.20, trans: 0.60 } },
    { k: 'צמדים', t: 'comp' }, { k: 'פיזור', t: 'spread' },
  ];
  const tickets = []; const seen = new Set();
  for (const st of strategies) {
    let c;
    if (st.t === 'comp') c = genComp();
    else if (st.t === 'spread') c = genSpread();
    else { const w = wFor(st.w); for (let tr = 0; tr < 50; tr++) { c = gen(w); if (!seen.has(c.join('-'))) { seen.add(c.join('-')); break; } } }
    seen.add(c.join('-'));
    tickets.push({ k: st.k, nums: c });
  }
  return tickets;
}

// ---------- ריצה ----------
const draws = JSON.parse(fs.readFileSync(DRAWS, 'utf8')).draws
  .filter((d) => d.era === 'modern')
  .map((d) => { const [dd, mm, yy] = d.date.split('/').map(Number); return { id: d.id, date: d.date, dt: new Date(Date.UTC(yy, mm - 1, dd)), nums: d.n }; })
  .sort((a, b) => a.dt - b.dt || a.id - b.id);

const N = Math.min(20, draws.length - 50);
const perDraw = [];
let totalBest = 0, best3 = 0, maxEver = 0;
const stratTotals = {};
for (let k = draws.length - N; k < draws.length; k++) {
  const tickets = buildTickets(draws.slice(0, k));
  const actual = draws[k];
  const actSet = new Set(actual.nums);
  let bestHit = 0, bestK = '';
  const union = new Set();
  for (const t of tickets) {
    const h = t.nums.filter((n) => actSet.has(n)).length;
    stratTotals[t.k] = (stratTotals[t.k] || 0) + h;
    if (h > bestHit) { bestHit = h; bestK = t.k; }
    t.nums.forEach((n) => { if (actSet.has(n)) union.add(n); });
  }
  totalBest += bestHit; if (bestHit >= 3) best3++; if (bestHit > maxEver) maxEver = bestHit;
  perDraw.push({ id: actual.id, date: actual.date, result: actual.nums, bestHit, bestStrategy: bestK, unionHit: union.size });
}

const chancePerTicket = (PICK * PICK) / MAIN_MAX; // תוחלת פגיעות לטור אקראי בודד ≈ 0.97
const out = {
  generatedAt: new Date().toISOString(),
  window: N,
  perDraw,
  summary: {
    avgBest: totalBest / N,
    best3plus: best3,
    maxEver,
    chancePerTicket,
    perStrategyAvg: Object.fromEntries(Object.entries(stratTotals).map(([k, v]) => [k, v / N])),
  },
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
console.log(`✓ בק-טסט נכתב (${N} הגרלות): ממוצע-הטוב-ביותר ${out.summary.avgBest.toFixed(2)}/6, מקס' ${maxEver}/6, מקריות ${chancePerTicket.toFixed(2)}`);
